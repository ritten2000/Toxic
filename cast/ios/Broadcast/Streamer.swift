import CastProtocol
import CoreMedia
import Foundation
import Network
import os
import WebRTC

/// Runs one broadcast: finds the Chromecast, starts the receiver page and sends
/// it the screen. Everything happens on `queue`.
final class Streamer {
    private let queue = DispatchQueue(label: "nl.tvcast.streamer")
    private let onFailure: (String) -> Void
    private var finder: DeviceFinder?
    private var connection: CastConnection?
    private var session: CastSession?
    private var media: MediaPeer?
    private var offer: String?
    private var receiverReady = false
    private var connected = false
    private var ended = false
    private var heartbeat: DispatchSourceTimer?
    private var lowestFreeMemory = Int.max

    init(onFailure: @escaping (String) -> Void) {
        self.onFailure = onFailure
    }

    func start() {
        queue.async { [self] in
            SharedStore.lowestFreeMemory = nil
            guard SharedStore.hasCastAppID else { return fail("CAST_APP_ID ontbreekt in Config.xcconfig.") }
            report("Chromecast zoeken…")
            media = MediaPeer(queue: queue, onOffer: { [weak self] sdp in
                self?.offer = sdp
                self?.sendOffer()
            }, onConnected: { [weak self] in
                self?.connected = true
                self?.report("Je scherm staat op tv")
            }, onFailure: { [weak self] in self?.fail($0) })
            findDevice()
            startHeartbeat()
            queue.asyncAfter(deadline: .now() + 30) { [weak self] in
                guard let self, !self.connected else { return }
                self.fail("Verbinden duurde te lang. Zitten je iPhone en Chromecast op hetzelfde wifi-netwerk?")
            }
        }
    }

    /// Blocks shortly, because iOS ends the process as soon as this returns.
    func stop() {
        let closed = DispatchSemaphore(value: 0)
        queue.sync {
            if !ended { report("Gestopt") }
            ended = true
            heartbeat?.cancel()
            finder = nil
            session?.stop()
            media?.close()
            media = nil
            if let connection { connection.close { closed.signal() } } else { closed.signal() }
        }
        _ = closed.wait(timeout: .now() + 1)
    }

    func video(_ sample: CMSampleBuffer) {
        queue.sync { media?.video(sample) }
    }

    func audio(_ sample: CMSampleBuffer) {
        queue.sync { media?.audio(sample) }
    }

    // MARK: - Steps

    private func findDevice() {
        let wanted = SharedStore.deviceID
        var found: [CastDevice] = []
        finder = DeviceFinder(queue: queue, onChange: { [weak self] devices in
            found = devices
            if let device = devices.first(where: { $0.id == wanted }) { self?.connect(to: device) }
        }, onProblem: { [weak self] in self?.fail($0) })
        // Without a choice from the app, give all Chromecasts a moment to show up.
        queue.asyncAfter(deadline: .now() + (wanted == nil ? 3 : 10)) { [weak self] in
            guard let self, self.connection == nil else { return }
            guard wanted == nil, let device = found.first else {
                return self.fail("Je Chromecast is niet gevonden op dit wifi-netwerk.")
            }
            self.connect(to: device)
        }
    }

    private func connect(to device: CastDevice) {
        guard connection == nil, !ended else { return }
        finder = nil
        report("Verbinden met \(device.name)…")
        let session = CastSession(appID: SharedStore.castAppID, send: { [weak self] in self?.connection?.send($0) },
                                  onEvent: { [weak self] in self?.handle($0) })
        self.session = session
        connection = CastConnection(to: device.endpoint, queue: queue, onReady: { session.start() },
                                    onMessage: { session.receive($0) }, onFailure: { [weak self] in self?.fail($0) })
    }

    private func handle(_ event: CastSession.Event) {
        switch event {
        case .ready:
            receiverReady = true
            sendOffer()
        case .failed(let reason):
            fail(reason)
        case .message(let text):
            guard let json = try? JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String: Any] else { return }
            if json["type"] as? String == "answer", let sdp = json["sdp"] as? String {
                media?.accept(answer: sdp)
            } else if json["type"] as? String == "error" {
                fail("De ontvanger meldt: \(json["message"] as? String ?? "onbekende fout")")
            }
        }
    }

    private func sendOffer() {
        guard receiverReady, let offer else { return }
        session?.sendToReceiver(["type": "offer", "sdp": offer])
    }

    private func startHeartbeat() {
        let timer = DispatchSource.makeTimerSource(queue: queue)
        var seconds = 0
        timer.schedule(deadline: .now() + 1, repeating: 1)
        timer.setEventHandler { [weak self] in
            guard let self else { return }
            seconds += 1
            self.media?.repeatFrameIfStill()
            let free = Int(os_proc_available_memory() / 1_048_576)
            if free < self.lowestFreeMemory {
                self.lowestFreeMemory = free
                SharedStore.lowestFreeMemory = free
            }
            if seconds % 5 == 0, self.receiverReady { self.session?.tick() }
        }
        timer.resume()
        heartbeat = timer
    }

    private func report(_ status: String) {
        SharedStore.status = status
    }

    private func fail(_ reason: String) {
        guard !ended else { return }
        ended = true
        report(reason)
        // Not on `queue`: ending the broadcast makes iOS call stop(), which waits for it.
        DispatchQueue.global().async { [onFailure] in onFailure(reason) }
    }
}

import Foundation

/// The conversation with a Chromecast: start our receiver page, keep the
/// connection alive, pass messages to the page. Knows nothing about sockets.
/// Not thread safe: use it from one queue.
public final class CastSession {
    public enum Event: Equatable {
        /// The receiver page runs and listens.
        case ready
        /// JSON text from the receiver page.
        case message(String)
        case failed(String)
    }

    public static let customNamespace = "urn:x-cast:tvcast.signal"
    private static let connectionNamespace = "urn:x-cast:com.google.cast.tp.connection"
    private static let heartbeatNamespace = "urn:x-cast:com.google.cast.tp.heartbeat"
    private static let receiverNamespace = "urn:x-cast:com.google.cast.receiver"
    private static let sender = "sender-tvcast"
    private static let platform = "receiver-0"

    private let appID: String
    private let send: (CastMessage) -> Void
    private let onEvent: (Event) -> Void

    private var transportID: String?
    private var sessionID: String?
    private var requestID = 0
    private var silentTicks = 0
    private var ended = false

    public init(appID: String, send: @escaping (CastMessage) -> Void, onEvent: @escaping (Event) -> Void) {
        self.appID = appID
        self.send = send
        self.onEvent = onEvent
    }

    public func start() {
        post(Self.connectionNamespace, ["type": "CONNECT"])
        request(["type": "LAUNCH", "appId": appID])
    }

    /// Call every 5 seconds.
    public func tick() {
        guard !ended else { return }
        silentTicks += 1
        if silentTicks > 3 { return fail("De Chromecast antwoordt niet meer.") }
        post(Self.heartbeatNamespace, ["type": "PING"])
    }

    public func sendToReceiver(_ json: [String: Any]) {
        guard let transportID, !ended else { return }
        post(Self.customNamespace, json, to: transportID)
    }

    /// Closes the receiver page, so the TV returns to its home screen.
    public func stop() {
        guard !ended else { return }
        ended = true
        if let sessionID { request(["type": "STOP", "sessionId": sessionID]) }
        post(Self.connectionNamespace, ["type": "CLOSE"])
    }

    public func receive(_ message: CastMessage) {
        guard !ended else { return }
        silentTicks = 0

        if message.namespace == Self.customNamespace {
            if message.source == transportID { onEvent(.message(message.payload)) }
            return
        }
        guard let json = try? JSONSerialization.jsonObject(with: Data(message.payload.utf8)) as? [String: Any],
              let type = json["type"] as? String else { return }

        switch (message.namespace, type) {
        case (Self.heartbeatNamespace, "PING"):
            post(Self.heartbeatNamespace, ["type": "PONG"], to: message.source)
        case (Self.connectionNamespace, "CLOSE"):
            if message.source == Self.platform || message.source == transportID {
                fail("De Chromecast heeft de verbinding gesloten.")
            }
        case (Self.receiverNamespace, "LAUNCH_ERROR"):
            fail("De Chromecast kan de ontvanger niet starten (\(json["reason"] as? String ?? "onbekend")). "
                + "Klopt CAST_APP_ID en is de Chromecast geregistreerd?")
        case (Self.receiverNamespace, "RECEIVER_STATUS"):
            receiverStatus(json)
        default:
            break
        }
    }

    private func receiverStatus(_ json: [String: Any]) {
        let status = json["status"] as? [String: Any]
        let applications = status?["applications"] as? [[String: Any]] ?? []
        guard let app = applications.first(where: { $0["appId"] as? String == appID }) else {
            if transportID != nil { fail("Het casten is op de tv gestopt.") }
            return
        }
        // The page is listed before it listens: wait for its namespace.
        let names = (app["namespaces"] as? [[String: Any]] ?? []).compactMap { $0["name"] as? String }
        guard names.contains(Self.customNamespace),
              let transport = app["transportId"] as? String, transport != transportID else { return }
        transportID = transport
        sessionID = app["sessionId"] as? String
        post(Self.connectionNamespace, ["type": "CONNECT"], to: transport)
        onEvent(.ready)
    }

    private func fail(_ reason: String) {
        ended = true
        onEvent(.failed(reason))
    }

    private func request(_ json: [String: Any]) {
        requestID += 1
        post(Self.receiverNamespace, json.merging(["requestId": requestID]) { $1 })
    }

    private func post(_ namespace: String, _ json: [String: Any], to destination: String = CastSession.platform) {
        guard let data = try? JSONSerialization.data(withJSONObject: json, options: .sortedKeys) else { return }
        send(CastMessage(source: Self.sender, destination: destination, namespace: namespace,
                         payload: String(decoding: data, as: UTF8.self)))
    }
}

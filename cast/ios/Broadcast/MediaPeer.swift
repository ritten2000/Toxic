import AVFoundation
import CoreMedia
import Foundation
import ReplayKit
import WebRTC

/// The WebRTC side: one H.264 video track and a data channel with sound.
/// Use it from `queue`; its callbacks come there too.
final class MediaPeer: NSObject {
    /// Keeps the picture within H.264 level 3.1, which every Chromecast can play.
    private static let longestSide = 1280.0
    private static let framesPerSecond: Int32 = 30
    private static let maximumBitrate = 6_000_000

    private let queue: DispatchQueue
    private let onOffer: (String) -> Void
    private let onConnected: () -> Void
    private let onFailure: (String) -> Void
    private let factory: RTCPeerConnectionFactory
    private let source: RTCVideoSource
    private let capturer: RTCVideoCapturer
    private var peer: RTCPeerConnection?
    private var soundChannel: RTCDataChannel?
    private var offered = false
    private var inputSize = CGSize.zero
    private var lastFrame: (buffer: RTCCVPixelBuffer, rotation: RTCVideoRotation, time: CFTimeInterval)?
    private var converter: AVAudioConverter?

    init(queue: DispatchQueue, onOffer: @escaping (String) -> Void, onConnected: @escaping () -> Void,
         onFailure: @escaping (String) -> Void) {
        self.queue = queue
        self.onOffer = onOffer
        self.onConnected = onConnected
        self.onFailure = onFailure
        // H.264 only: the iPhone encodes it in hardware, which saves scarce memory.
        factory = RTCPeerConnectionFactory(encoderFactory: RTCVideoEncoderFactoryH264(),
                                           decoderFactory: RTCVideoDecoderFactoryH264())
        source = factory.videoSource(forScreenCast: true)
        capturer = RTCVideoCapturer(delegate: source)
        super.init()
        makeOffer()
    }

    func accept(answer sdp: String) {
        peer?.setRemoteDescription(RTCSessionDescription(type: .answer, sdp: sdp)) { [weak self] error in
            if let error { self?.fail(error) }
        }
    }

    func close() {
        peer?.close()
        peer = nil
        lastFrame = nil
    }

    // MARK: - Video

    func video(_ sample: CMSampleBuffer) {
        guard let pixels = CMSampleBufferGetImageBuffer(sample) else { return }
        let size = CGSize(width: CVPixelBufferGetWidth(pixels), height: CVPixelBufferGetHeight(pixels))
        if size != inputSize {
            inputSize = size
            let scale = min(1, Self.longestSide / max(size.width, size.height))
            source.adaptOutputFormat(toWidth: Int32(size.width * scale) & ~1, height: Int32(size.height * scale) & ~1,
                                     fps: Self.framesPerSecond)
        }
        let attachment = CMGetAttachment(sample, key: RPVideoSampleOrientationKey as CFString, attachmentModeOut: nil)
        let orientation = (attachment as? NSNumber).flatMap { CGImagePropertyOrientation(rawValue: $0.uint32Value) }
        let rotation: RTCVideoRotation
        switch orientation {
        case .down: rotation = ._180
        case .left: rotation = ._270
        case .right: rotation = ._90
        default: rotation = ._0
        }
        push(RTCCVPixelBuffer(pixelBuffer: pixels), rotation)
    }

    /// iOS sends no frames while the screen stands still. The TV needs one now
    /// and then, or a picture that starts still would never appear.
    func repeatFrameIfStill() {
        guard let lastFrame, CACurrentMediaTime() - lastFrame.time > 0.5 else { return }
        push(lastFrame.buffer, lastFrame.rotation)
    }

    private func push(_ buffer: RTCCVPixelBuffer, _ rotation: RTCVideoRotation) {
        let now = CACurrentMediaTime()
        lastFrame = (buffer, rotation, now)
        source.capturer(capturer, didCapture: RTCVideoFrame(buffer: buffer, rotation: rotation,
                                                            timeStampNs: Int64(now * 1_000_000_000)))
    }

    // MARK: - Sound

    /// Sends 4 bytes sample rate, then 16-bit stereo, little endian.
    func audio(_ sample: CMSampleBuffer) {
        guard let soundChannel, soundChannel.readyState == .open, soundChannel.bufferedAmount < 65536,
              let description = CMSampleBufferGetFormatDescription(sample) else { return }
        let input = AVAudioFormat(cmAudioFormatDescription: description)
        let frames = AVAudioFrameCount(CMSampleBufferGetNumSamples(sample))
        guard frames > 0,
              let output = AVAudioFormat(commonFormat: .pcmFormatInt16, sampleRate: input.sampleRate,
                                         channels: 2, interleaved: true),
              let raw = AVAudioPCMBuffer(pcmFormat: input, frameCapacity: frames),
              let converted = AVAudioPCMBuffer(pcmFormat: output, frameCapacity: frames) else { return }
        raw.frameLength = frames
        guard CMSampleBufferCopyPCMDataIntoAudioBufferList(sample, at: 0, frameCount: Int32(frames),
                                                           into: raw.mutableAudioBufferList) == noErr else { return }
        if converter?.inputFormat != input { converter = AVAudioConverter(from: input, to: output) }
        guard let converter, (try? converter.convert(to: converted, from: raw)) != nil,
              let samples = converted.int16ChannelData else { return }
        var packet = withUnsafeBytes(of: UInt32(input.sampleRate).littleEndian) { Data($0) }
        packet.append(UnsafeBufferPointer(start: samples[0], count: Int(converted.frameLength) * 2))
        soundChannel.sendData(RTCDataBuffer(data: packet, isBinary: true))
    }

    // MARK: - Connecting

    private func makeOffer() {
        let configuration = RTCConfiguration() // no STUN server: both are on the same wifi
        configuration.sdpSemantics = .unifiedPlan
        let constraints = RTCMediaConstraints(mandatoryConstraints: nil, optionalConstraints: nil)
        guard let peer = factory.peerConnection(with: configuration, constraints: constraints, delegate: self) else {
            return queue.async { [onFailure] in onFailure("WebRTC kan niet starten.") }
        }
        self.peer = peer

        let options = RTCRtpTransceiverInit()
        options.direction = .sendOnly
        let encoding = RTCRtpEncodingParameters()
        encoding.maxBitrateBps = NSNumber(value: Self.maximumBitrate)
        options.sendEncodings = [encoding]
        peer.addTransceiver(with: factory.videoTrack(with: source, trackId: "screen"), init: options)

        let sound = RTCDataChannelConfiguration()
        sound.maxRetransmits = 0 // late sound is useless
        soundChannel = peer.dataChannel(forLabel: "sound", configuration: sound)

        peer.offer(for: constraints) { [weak self] offer, error in
            guard let offer else { return self?.fail(error) ?? () }
            peer.setLocalDescription(offer) { error in
                if let error { self?.fail(error) }
            }
        }
        // Normally all addresses are known within a second; do not wait forever.
        queue.asyncAfter(deadline: .now() + 5) { [weak self] in self?.offerNow() }
    }

    private func offerNow() {
        guard !offered, let sdp = peer?.localDescription?.sdp else { return }
        offered = true
        onOffer(sdp)
    }

    private func fail(_ error: Error?) {
        queue.async { [onFailure] in onFailure("WebRTC-fout: \(error?.localizedDescription ?? "onbekend")") }
    }
}

extension MediaPeer: RTCPeerConnectionDelegate {
    func peerConnection(_ peerConnection: RTCPeerConnection, didChange newState: RTCIceGatheringState) {
        if newState == .complete { queue.async { [weak self] in self?.offerNow() } }
    }

    func peerConnection(_ peerConnection: RTCPeerConnection, didChange newState: RTCPeerConnectionState) {
        queue.async { [weak self] in
            if newState == .connected { self?.onConnected() }
            if newState == .failed { self?.onFailure("De videoverbinding met de Chromecast is weggevallen.") }
        }
    }

    func peerConnection(_ peerConnection: RTCPeerConnection, didChange stateChanged: RTCSignalingState) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didAdd stream: RTCMediaStream) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didRemove stream: RTCMediaStream) {}
    func peerConnectionShouldNegotiate(_ peerConnection: RTCPeerConnection) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didChange newState: RTCIceConnectionState) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didGenerate candidate: RTCIceCandidate) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didRemove candidates: [RTCIceCandidate]) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didOpen dataChannel: RTCDataChannel) {}
}

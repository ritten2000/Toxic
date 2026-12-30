import ReplayKit

/// iOS starts this in its own process when the user starts the broadcast.
final class SampleHandler: RPBroadcastSampleHandler {
    private var streamer: Streamer?

    override func broadcastStarted(withSetupInfo setupInfo: [String: NSObject]?) {
        let streamer = Streamer { [weak self] reason in
            // Ends the broadcast and shows the reason in a system alert.
            self?.finishBroadcastWithError(NSError(domain: "TVCast", code: 1,
                                                   userInfo: [NSLocalizedDescriptionKey: reason]))
        }
        self.streamer = streamer
        streamer.start()
    }

    override func processSampleBuffer(_ sampleBuffer: CMSampleBuffer, with type: RPSampleBufferType) {
        switch type {
        case .video: streamer?.video(sampleBuffer)
        case .audioApp: streamer?.audio(sampleBuffer)
        default: break // the microphone is not sent to the TV
        }
    }

    override func broadcastFinished() {
        streamer?.stop()
    }
}

import CastProtocol
import Foundation
import Network

/// The encrypted socket to the Chromecast. All callbacks come on `queue`.
final class CastConnection {
    private let connection: NWConnection
    private var reader = CastFrameReader()
    private let onMessage: (CastMessage) -> Void
    private let onFailure: (String) -> Void

    init(to endpoint: NWEndpoint, queue: DispatchQueue, onReady: @escaping () -> Void,
         onMessage: @escaping (CastMessage) -> Void, onFailure: @escaping (String) -> Void) {
        self.onMessage = onMessage
        self.onFailure = onFailure
        let tls = NWProtocolTLS.Options()
        // Chromecasts use a self-signed certificate, so there is nothing to check it against.
        sec_protocol_options_set_verify_block(tls.securityProtocolOptions, { _, _, done in done(true) }, queue)
        connection = NWConnection(to: endpoint, using: NWParameters(tls: tls))
        connection.stateUpdateHandler = { [weak self] state in
            switch state {
            case .ready:
                self?.receive()
                onReady()
            case .failed(let error):
                onFailure("Verbinding met de Chromecast mislukt: \(error.localizedDescription)")
            default:
                break
            }
        }
        connection.start(queue: queue)
    }

    func send(_ message: CastMessage) {
        connection.send(content: message.framed(), completion: .contentProcessed { _ in })
    }

    /// Sends what is still waiting, then closes.
    func close(then done: @escaping () -> Void) {
        connection.stateUpdateHandler = nil
        connection.send(content: nil, contentContext: .finalMessage, isComplete: true,
                        completion: .contentProcessed { [connection] _ in
            connection.cancel()
            done()
        })
    }

    private func receive() {
        connection.receive(minimumIncompleteLength: 1, maximumLength: 65536) { [weak self] data, _, isComplete, error in
            guard let self else { return }
            if let data {
                guard let messages = self.reader.append(data) else {
                    return self.onFailure("Onverwacht antwoord van de Chromecast.")
                }
                messages.forEach(self.onMessage)
            }
            if isComplete || error != nil { return self.onFailure("De verbinding met de Chromecast is weggevallen.") }
            self.receive()
        }
    }
}

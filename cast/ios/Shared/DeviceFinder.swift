import Foundation
import Network

struct CastDevice: Identifiable, Equatable {
    /// The Bonjour name, which stays the same between runs.
    let id: String
    let name: String
    let endpoint: NWEndpoint
}

/// Finds the Chromecasts with a screen on the local network.
final class DeviceFinder {
    private let browser: NWBrowser

    init(queue: DispatchQueue, onChange: @escaping ([CastDevice]) -> Void, onProblem: @escaping (String) -> Void) {
        browser = NWBrowser(for: .bonjourWithTXTRecord(type: "_googlecast._tcp", domain: nil), using: .tcp)
        browser.browseResultsChangedHandler = { results, _ in
            onChange(results.compactMap(Self.device).sorted { $0.name < $1.name })
        }
        browser.stateUpdateHandler = { state in
            switch state {
            case .waiting, .failed:
                onProblem("Geen toegang tot het lokale netwerk. Zet dit aan bij Instellingen → Privacy → Lokaal netwerk.")
            default:
                break
            }
        }
        browser.start(queue: queue)
    }

    deinit { browser.cancel() }

    private static func device(_ result: NWBrowser.Result) -> CastDevice? {
        guard case .service(let id, _, _, _) = result.endpoint else { return nil }
        var name = id
        if case .bonjour(let record) = result.metadata {
            // "ca" holds capability bits; bit 0 means it can show video.
            if let capabilities = record["ca"].flatMap({ Int($0) }), capabilities & 1 == 0 { return nil }
            name = record["fn"] ?? id
        }
        return CastDevice(id: id, name: name, endpoint: result.endpoint)
    }
}

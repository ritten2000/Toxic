import ReplayKit
import SwiftUI

@main
struct TVCastApp: App {
    var body: some Scene {
        WindowGroup { ContentView() }
    }
}

final class AppModel: ObservableObject {
    @Published var devices: [CastDevice] = []
    @Published var problem: String?
    @Published var status = SharedStore.status
    @Published var lowestFreeMemory = SharedStore.lowestFreeMemory
    @Published var selected = SharedStore.deviceID {
        didSet { SharedStore.deviceID = selected }
    }
    private var finder: DeviceFinder?
    private var timer: Timer?

    init() {
        finder = DeviceFinder(queue: .main, onChange: { [weak self] devices in
            guard let self else { return }
            self.devices = devices
            if !devices.isEmpty { self.problem = nil }
            if self.selected == nil { self.selected = devices.first?.id }
        }, onProblem: { [weak self] in self?.problem = $0 })
        timer = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in
            self?.status = SharedStore.status
            self?.lowestFreeMemory = SharedStore.lowestFreeMemory
        }
    }
}

struct ContentView: View {
    @StateObject private var model = AppModel()

    var body: some View {
        NavigationStack {
            List {
                if !SharedStore.hasCastAppID {
                    Label("CAST_APP_ID ontbreekt in Config.xcconfig. Vul die in en bouw de app opnieuw.",
                          systemImage: "exclamationmark.triangle")
                }
                if !SharedStore.isAvailable {
                    Label("App en opname kunnen geen gegevens delen. De opname kiest zelf de eerste Chromecast.",
                          systemImage: "exclamationmark.triangle")
                }
                Section("1. Kies je Chromecast") {
                    if let problem = model.problem { Text(problem) }
                    if model.devices.isEmpty { Text("Zoeken op je wifi…").foregroundStyle(.secondary) }
                    ForEach(model.devices) { device in
                        Button { model.selected = device.id } label: {
                            HStack {
                                Text(device.name).foregroundStyle(.primary)
                                Spacer()
                                if model.selected == device.id { Image(systemName: "checkmark") }
                            }
                        }
                    }
                }
                Section("2. Start de uitzending") {
                    HStack {
                        Text("Tik op de knop en kies “Start uitzending”")
                        Spacer()
                        BroadcastButton().frame(width: 50, height: 50)
                    }
                }
                Section("Status") {
                    Text(model.status ?? "Nog niet gestart")
                    if let memory = model.lowestFreeMemory {
                        Text("Laagste vrije geheugen van de opname: \(memory) MB").foregroundStyle(.secondary)
                    }
                }
            }
            .navigationTitle("TV Cast")
        }
    }
}

/// Apple's own button: only this can start recording the whole screen.
struct BroadcastButton: UIViewRepresentable {
    func makeUIView(context: Context) -> RPSystemBroadcastPickerView {
        let view = RPSystemBroadcastPickerView(frame: CGRect(x: 0, y: 0, width: 50, height: 50))
        view.showsMicrophoneButton = false
        view.preferredExtension = Self.extensionID
        return view
    }

    func updateUIView(_ view: RPSystemBroadcastPickerView, context: Context) {}

    /// Read from the installed extension, because signing tools change bundle IDs.
    private static var extensionID: String? {
        guard let folder = Bundle.main.builtInPlugInsURL,
              let files = try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)
        else { return nil }
        return files.first { $0.pathExtension == "appex" }.flatMap(Bundle.init(url:))?.bundleIdentifier
    }
}

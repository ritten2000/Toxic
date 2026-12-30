import Foundation

/// What the app and the recording extension tell each other. Both run as
/// separate processes, so this goes through an App Group.
enum SharedStore {
    private static let groupID: String? = {
        let info = Bundle.main.infoDictionary
        // AltStore renames the group when it signs the app and leaves the new name here.
        let group = (info?["ALTAppGroups"] as? [String])?.first ?? info?["AppGroup"] as? String
        guard let group,
              FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) != nil else { return nil }
        return group
    }()
    private static let defaults = groupID.flatMap(UserDefaults.init(suiteName:))

    /// False when the signing tool dropped the App Group. Casting still works,
    /// but the extension then takes the first Chromecast it finds.
    static var isAvailable: Bool { defaults != nil }

    static var castAppID: String { Bundle.main.object(forInfoDictionaryKey: "CastAppID") as? String ?? "" }
    static var hasCastAppID: Bool { castAppID.range(of: "^[0-9A-F]{8}$", options: .regularExpression) != nil }

    static var deviceID: String? {
        get { defaults?.string(forKey: "deviceID") }
        set { defaults?.set(newValue, forKey: "deviceID") }
    }

    static var status: String? {
        get { defaults?.string(forKey: "status") }
        set { defaults?.set(newValue, forKey: "status") }
    }

    /// Least memory, in MB, the extension had left. iOS kills it at zero.
    static var lowestFreeMemory: Int? {
        get { defaults?.object(forKey: "lowestFreeMemory") as? Int }
        set { defaults?.set(newValue, forKey: "lowestFreeMemory") }
    }
}

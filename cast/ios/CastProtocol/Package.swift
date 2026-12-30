// swift-tools-version:5.9
import PackageDescription

let package = Package(
    name: "CastProtocol",
    platforms: [.iOS(.v16), .macOS(.v13)],
    products: [.library(name: "CastProtocol", targets: ["CastProtocol"])],
    targets: [
        .target(name: "CastProtocol"),
        .testTarget(name: "CastProtocolTests", dependencies: ["CastProtocol"]),
    ]
)

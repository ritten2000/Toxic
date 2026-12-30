import XCTest
@testable import CastProtocol

final class CastMessageTests: XCTestCase {
    /// Bytes made with Google's own protobuf definition (through pychromecast).
    private let reference = "000000fe0800120873656e6465722d301a0a72656365697665722d30220f75726e3a782d636173743a74657374280032d0017b226e223a22c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9c3a9227d"
    private let message = CastMessage(source: "sender-0", destination: "receiver-0", namespace: "urn:x-cast:test",
                                      payload: "{\"n\":\"" + String(repeating: "é", count: 100) + "\"}")

    func testEncodingMatchesReference() {
        XCTAssertEqual(message.framed().map { String(format: "%02x", $0) }.joined(), reference)
    }

    func testReaderHandlesSplitAndJoinedMessages() {
        var reader = CastFrameReader()
        var received: [CastMessage] = []
        for byte in message.framed() { received += reader.append(Data([byte]))! }
        received += reader.append(message.framed() + message.framed())!
        XCTAssertEqual(received, [message, message, message])
    }

    func testReaderRejectsGarbage() {
        var reader = CastFrameReader()
        XCTAssertNil(reader.append(Data("HTTP/1.1 400".utf8)))
        reader = CastFrameReader()
        XCTAssertNil(reader.append(Data([0, 0, 0, 2, 0x12, 0x7f]))) // length past the end
    }
}

final class CastSessionTests: XCTestCase {
    private var sent: [CastMessage] = []
    private var events: [CastSession.Event] = []
    private lazy var session = CastSession(appID: "ABCD1234", send: { [unowned self] in sent.append($0) },
                                           onEvent: { [unowned self] in events.append($0) })

    private func receive(_ namespace: String, _ payload: String, from source: String = "receiver-0") {
        session.receive(CastMessage(source: source, destination: "*", namespace: namespace, payload: payload))
    }

    private func status(_ applications: String) {
        receive("urn:x-cast:com.google.cast.receiver",
                "{\"type\":\"RECEIVER_STATUS\",\"requestId\":1,\"status\":{\"applications\":[\(applications)]}}")
    }

    private func app(namespaces: String) -> String {
        "{\"appId\":\"ABCD1234\",\"sessionId\":\"s1\",\"transportId\":\"t1\",\"namespaces\":[\(namespaces)]}"
    }

    private func launch() {
        session.start()
        status(app(namespaces: "{\"name\":\"\(CastSession.customNamespace)\"}"))
    }

    func testLaunchWaitsForThePageToListen() {
        session.start()
        XCTAssertEqual(sent.map(\.payload), ["{\"type\":\"CONNECT\"}",
                                             "{\"appId\":\"ABCD1234\",\"requestId\":1,\"type\":\"LAUNCH\"}"])
        status("{\"appId\":\"OTHER\"}")
        status(app(namespaces: ""))
        XCTAssertEqual(events, [])
        status(app(namespaces: "{\"name\":\"\(CastSession.customNamespace)\"}"))
        XCTAssertEqual(events, [.ready])
        XCTAssertEqual(sent.last?.destination, "t1")
        session.sendToReceiver(["type": "offer"])
        XCTAssertEqual(sent.last?.namespace, CastSession.customNamespace)
        receive(CastSession.customNamespace, "{\"type\":\"answer\"}", from: "t1")
        XCTAssertEqual(events.last, .message("{\"type\":\"answer\"}"))
    }

    func testStopClosesTheReceiver() {
        launch()
        session.stop()
        XCTAssertEqual(sent.suffix(2).map(\.payload), ["{\"requestId\":2,\"sessionId\":\"s1\",\"type\":\"STOP\"}",
                                                       "{\"type\":\"CLOSE\"}"])
    }

    func testAnswersPing() {
        receive("urn:x-cast:com.google.cast.tp.heartbeat", "{\"type\":\"PING\"}")
        XCTAssertEqual(sent.last?.payload, "{\"type\":\"PONG\"}")
    }

    func testFailures() {
        launch()
        status("")
        XCTAssertEqual(events.last, .failed("Het casten is op de tv gestopt."))
    }

    func testLaunchErrorFails() {
        session.start()
        receive("urn:x-cast:com.google.cast.receiver", "{\"type\":\"LAUNCH_ERROR\",\"reason\":\"NOT_FOUND\"}")
        guard case .failed(let reason)? = events.last else { return XCTFail("no failure") }
        XCTAssertTrue(reason.contains("NOT_FOUND"))
    }

    func testSilenceFails() {
        launch()
        for _ in 0..<3 { session.tick() }
        XCTAssertEqual(events, [.ready])
        session.tick()
        XCTAssertEqual(events.last, .failed("De Chromecast antwoordt niet meer."))
    }
}

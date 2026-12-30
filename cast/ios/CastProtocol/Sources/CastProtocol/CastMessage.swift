import Foundation

/// One message of the Cast v2 protocol. On the wire: a 4-byte big-endian
/// length, then a small protobuf message. Only text payloads are used here.
public struct CastMessage: Equatable {
    public var source: String
    public var destination: String
    public var namespace: String
    public var payload: String

    public init(source: String, destination: String, namespace: String, payload: String) {
        self.source = source
        self.destination = destination
        self.namespace = namespace
        self.payload = payload
    }

    public func framed() -> Data {
        var body = Data([0x08, 0x00]) // field 1: protocol version 0
        body.appendField(2, source)
        body.appendField(3, destination)
        body.appendField(4, namespace)
        body.append(contentsOf: [0x28, 0x00]) // field 5: payload type "string"
        body.appendField(6, payload)

        let length = UInt32(body.count)
        var out = Data([24, 16, 8, 0].map { UInt8(truncatingIfNeeded: length >> UInt32($0)) })
        out.append(body)
        return out
    }

    /// Decodes a message without its length prefix. Unknown fields are skipped.
    public init?(body: Data) {
        let bytes = [UInt8](body)
        var position = 0

        func varint() -> UInt64? {
            var value: UInt64 = 0
            var shift: UInt64 = 0
            while position < bytes.count, shift < 64 {
                let byte = bytes[position]
                position += 1
                value |= UInt64(byte & 0x7f) << shift
                if byte & 0x80 == 0 { return value }
                shift += 7
            }
            return nil
        }

        var text: [UInt64: String] = [:]
        while position < bytes.count {
            guard let key = varint() else { return nil }
            switch key & 7 {
            case 0:
                guard varint() != nil else { return nil }
            case 2:
                guard let length = varint(), length <= UInt64(bytes.count - position) else { return nil }
                let end = position + Int(length)
                text[key >> 3] = String(decoding: bytes[position..<end], as: UTF8.self)
                position = end
            default:
                return nil
            }
        }
        guard let source = text[2], let destination = text[3], let namespace = text[4] else { return nil }
        self.init(source: source, destination: destination, namespace: namespace, payload: text[6] ?? "")
    }
}

/// Collects received bytes and cuts them into messages.
public struct CastFrameReader {
    /// The protocol's own limit is 64 KB; anything far above it is not Cast.
    static let maximumLength = 1 << 20
    private var buffer: [UInt8] = []

    public init() {}

    /// Returns nil if the stream is not valid Cast traffic.
    public mutating func append(_ data: Data) -> [CastMessage]? {
        buffer.append(contentsOf: data)
        var messages: [CastMessage] = []
        while buffer.count >= 4 {
            let length = buffer[0..<4].reduce(0) { $0 << 8 | Int($1) }
            guard length <= Self.maximumLength else { return nil }
            guard buffer.count >= 4 + length else { break }
            guard let message = CastMessage(body: Data(buffer[4..<(4 + length)])) else { return nil }
            messages.append(message)
            buffer.removeFirst(4 + length)
        }
        return messages
    }
}

private extension Data {
    mutating func appendField(_ number: UInt8, _ text: String) {
        let utf8 = Array(text.utf8)
        append(number << 3 | 2)
        var length = utf8.count
        while length > 0x7f {
            append(UInt8(length & 0x7f) | 0x80)
            length >>= 7
        }
        append(UInt8(length))
        append(contentsOf: utf8)
    }
}

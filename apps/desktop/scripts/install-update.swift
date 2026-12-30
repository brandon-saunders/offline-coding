// The app passes the digest from a verified, machine-local release manifest.
// Wait for the running app to exit before swapping bundles on the same volume.
import Foundation
import AppKit

enum UpdateError: Error { case failed }

func run(_ command: String, _ arguments: [String]) throws -> String {
    let task = Process()
    let output = Pipe()
    task.executableURL = URL(fileURLWithPath: command)
    task.arguments = arguments
    task.standardOutput = output
    task.standardError = output
    try task.run()
    let data = output.fileHandleForReading.readDataToEndOfFile()
    task.waitUntilExit()
    guard task.terminationStatus == 0 else { throw UpdateError.failed }
    return String(decoding: data, as: UTF8.self)
}

// Foundation rewrites /private/var to /var. Match the POSIX paths passed by Node.
func physical(_ path: String) -> String? {
    guard let pointer = realpath(path, nil) else { return nil }
    defer { free(pointer) }
    return String(cString: pointer)
}

func verify(_ path: String, version: String, digest: String) throws {
    let url = URL(fileURLWithPath: path)
    let info = NSDictionary(contentsOf: url.appendingPathComponent("Contents/Info.plist"))
    guard physical(path) == path,
          info?["CFBundleIdentifier"] as? String == "com.brandonsaunders.offlinecoding",
          info?["CFBundleShortVersionString"] as? String == version else { throw UpdateError.failed }
    _ = try run("/usr/bin/codesign", ["--verify", "--strict", "--deep", path])
    let details = try run("/usr/bin/codesign", ["-dvvv", path])
    guard details.components(separatedBy: "\n").contains("CandidateCDHashFull sha256=" + digest)
    else { throw UpdateError.failed }
}

func install() throws {
    let args = CommandLine.arguments
    if args.count == 5 && args[1] == "verify" {
        try verify(args[2], version: args[3], digest: args[4])
        return
    }
    guard args.count == 8, let pid = Int32(args[1]), pid > 0 else { throw UpdateError.failed }
    let (current, next, version, digest) = (args[2], args[3], args[4], args[5])
    let profile = args[6]
    let previousVersion = args[7]
    for _ in 0..<300 {
        if kill(pid, 0) != 0 { break }
        usleep(100000)
    }
    guard kill(pid, 0) != 0 else { throw UpdateError.failed }
    try verify(next, version: version, digest: digest)
    let url = URL(fileURLWithPath: current)
    let info = NSDictionary(contentsOf: url.appendingPathComponent("Contents/Info.plist"))
    guard physical(current) == current,
          info?["CFBundleIdentifier"] as? String == "com.brandonsaunders.offlinecoding",
          info?["CFBundleShortVersionString"] as? String == previousVersion,
          version.compare(previousVersion, options: .numeric) == .orderedDescending,
          !NSRunningApplication.runningApplications(withBundleIdentifier: "com.brandonsaunders.offlinecoding")
              .contains(where: { physical($0.bundleURL?.path ?? "") == current }),
          renamex_np(current, next, UInt32(RENAME_SWAP)) == 0 else { throw UpdateError.failed }
    do {
        try verify(current, version: version, digest: digest)
        _ = try run("/usr/bin/open", ["-n", current, "--args", "--user-data-dir=" + profile])
    } catch {
        _ = renamex_np(current, next, UInt32(RENAME_SWAP))
        throw error
    }
}

do {
    try install()
} catch {
    if CommandLine.arguments.count == 8 {
        let folder = URL(fileURLWithPath: CommandLine.arguments[3]).deletingLastPathComponent()
        try? Data().write(to: folder.appendingPathComponent("failed"), options: .atomic)
    }
    exit(1)
}

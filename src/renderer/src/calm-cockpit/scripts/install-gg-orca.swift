import AppKit
import Darwin
import Foundation

let bundleID = "com.golfergeek.orca"
let destination = "/Applications/GG-Orca.app"
let staged = CommandLine.arguments[1]

func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data("GG-Orca: \(message)\n".utf8))
    exit(EXIT_FAILURE)
}

func checkBundle(_ path: String, optional: Bool = false) -> Bool {
    var info = stat()
    if lstat(path, &info) != 0 {
        if optional && errno == ENOENT { return false }
        fail("Cannot inspect \(path)")
    }
    guard (info.st_mode & mode_t(S_IFMT)) == mode_t(S_IFDIR),
          Bundle(path: path)?.bundleIdentifier == bundleID else {
        fail("Unexpected bundle at \(path)")
    }
    return true
}

_ = checkBundle(staged)
let replacing = checkBundle(destination, optional: true)
let running = NSRunningApplication.runningApplications(withBundleIdentifier: bundleID)
for application in running where !application.isTerminated {
    if !application.terminate() && !application.isTerminated {
        fail("Could not request a graceful quit")
    }
}
let deadline = Date().addingTimeInterval(60)
while running.contains(where: { !$0.isTerminated }) {
    guard Date() < deadline else { fail("Timed out waiting for GG-Orca to quit") }
    RunLoop.current.run(until: Date().addingTimeInterval(0.2))
}

// Swap names on the same filesystem, so an interrupted update always leaves a complete app.
let flags = replacing ? UInt32(RENAME_SWAP) : UInt32(RENAME_EXCL)
if renameatx_np(AT_FDCWD, staged, AT_FDCWD, destination, flags) != 0 {
    fail("Could not install the bundle: \(String(cString: strerror(errno)))")
}

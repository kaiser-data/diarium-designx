// Diarium for Mac: a window around the hosted app, so live voice (ElevenLabs via Cloudflare) works.
// Falls back to the copy bundled in the app when there is no network.
import Cocoa
import WebKit

let remote = URL(string: "https://diarium-61d.pages.dev/")!

final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate {
    var window: NSWindow!
    var web: WKWebView!
    var triedLocal = false

    func applicationDidFinishLaunching(_ note: Notification) {
        let cfg = WKWebViewConfiguration()
        cfg.mediaTypesRequiringUserActionForPlayback = []
        web = WKWebView(frame: .zero, configuration: cfg)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.setValue(false, forKey: "drawsBackground")

        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1440, height: 900),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                          backing: .buffered, defer: false)
        window.title = "Diarium"
        window.titlebarAppearsTransparent = true
        window.titleVisibility = .hidden
        window.backgroundColor = NSColor(red: 0.078, green: 0.067, blue: 0.059, alpha: 1)
        window.minSize = NSSize(width: 1180, height: 740)
        window.contentView = web
        window.center()
        window.setFrameAutosaveName("DiariumMain")
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)

        var req = URLRequest(url: remote)
        req.timeoutInterval = 8
        web.load(req)
    }

    // Grant the microphone to our own page (macOS still asks the user once via TCC).
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
                 decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(origin.host.hasSuffix("pages.dev") ? .grant : .prompt)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { loadLocal() }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { loadLocal() }

    func loadLocal() {
        guard !triedLocal, let file = Bundle.main.url(forResource: "index", withExtension: "html") else { return }
        triedLocal = true
        web.loadFileURL(file, allowingReadAccessTo: file.deletingLastPathComponent())
    }

    // Links to other sites (photo credits) open in the browser.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = action.request.url, action.navigationType == .linkActivated, url.host != remote.host {
            NSWorkspace.shared.open(url); decisionHandler(.cancel); return
        }
        decisionHandler(.allow)
    }

    // Story "Save image" uses a download link.
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
}

extension AppDelegate: WKDownloadDelegate {
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let dir = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask)[0]
        completionHandler(dir.appendingPathComponent(suggestedFilename))
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
let menu = NSMenu(); let item = NSMenuItem(); menu.addItem(item)
let sub = NSMenu(); sub.addItem(withTitle: "Quit Diarium", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
item.submenu = sub; app.mainMenu = menu
let editItem = NSMenuItem(); menu.addItem(editItem)
let edit = NSMenu(title: "Edit")
for (t, s, k) in [("Cut", "cut:", "x"), ("Copy", "copy:", "c"), ("Paste", "paste:", "v"), ("Select All", "selectAll:", "a")] {
    edit.addItem(withTitle: t, action: Selector(s), keyEquivalent: k)
}
editItem.submenu = edit
app.run()

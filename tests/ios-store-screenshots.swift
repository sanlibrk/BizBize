import XCTest

final class StoreScreenshotTests: XCTestCase {
    private var app: XCUIApplication!

    private func node(_ id: String) -> XCUIElement {
        app.descendants(matching: .any).matching(identifier: id).firstMatch
    }
    private func visit(_ id: String, from start: Bool = false) {
        let target = node(id)
        XCTAssertTrue(target.waitForExistence(timeout: start ? 30 : 15), id)
        XCTAssertTrue(target.isHittable, id)
        target.tap()
    }
    private func see(_ text: String) {
        let element = app.staticTexts.containing(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
        XCTAssertTrue(element.waitForExistence(timeout: 15), text)
    }
    private func save(_ name: String) {
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = "store-\(name)"
        shot.lifetime = .keepAlways
        add(shot)
    }

    private func launch() {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launchArguments = ["-AppleLanguages", "(tr)", "-AppleLocale", "tr_TR"]
        XCUIDevice.shared.orientation = .portrait
        app.launch()
    }

    func test01Pairing() {
        launch()
        // This fixture is installed only in an unsigned simulator build, never in the App Store binary.
        visit("store-capture-pairing", from: true)
        see("Birbirinizi bulun")
        XCTAssertTrue(app.buttons["Davet kodu oluştur"].exists)
        XCTAssertTrue(app.textFields.firstMatch.exists)
        save("01-pairing")
    }

    private func openPreviewIfNeeded() {
        if node("home-tab-chat").waitForExistence(timeout: 6) { return }
        let preview = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label BEGINSWITH %@", "Örnek dünyayı keşfet")).firstMatch
        XCTAssertTrue(preview.waitForExistence(timeout: 30))
        for _ in 0..<4 {
            if preview.isHittable { break }
            app.swipeUp()
        }
        XCTAssertTrue(preview.isHittable)
        preview.tap()
    }

    func test02Conversation() {
        launch()
        openPreviewIfNeeded()
        XCTAssertTrue(node("home-tab-chat").waitForExistence(timeout: 20))
        see("Bir sonraki kahve yerimizi sen seç")

        let message = app.descendants(matching: .any).matching(NSPredicate(
            format: "label CONTAINS %@", "Bugün birlikte küçük bir mola verelim mi?")).firstMatch
        XCTAssertTrue(message.waitForExistence(timeout: 6))
        XCTAssertTrue(message.isHittable)
        let start = message.coordinate(withNormalizedOffset: CGVector(dx: 0.28, dy: 0.5))
        start.press(forDuration: 0.04, thenDragTo: start.withOffset(CGVector(dx: 65, dy: 0)))
        XCTAssertTrue(node("chat-reply-preview").waitForExistence(timeout: 8), "Swipe should open the reply composer")
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 7), "Reply should focus the keyboard")
        save("02-chat-reply")

        // Restart on local preview data so the keyboard/unsent reply no longer obscures the task.
        app.terminate()
        app.launch()
        openPreviewIfNeeded()
        see("Bir sonraki kahve yerimizi sen seç")
        let pinned = app.buttons.containing(NSPredicate(format: "label BEGINSWITH %@", "Sabitlenen görev")).firstMatch
        XCTAssertTrue(pinned.waitForExistence(timeout: 8))
        pinned.tap()
        XCTAssertTrue(app.buttons["Görev ayrıntısını kapat"].waitForExistence(timeout: 8))
        save("03-tasks")

        visit("home-tab-album")
        XCTAssertTrue(app.buttons["Anı notu yaz"].waitForExistence(timeout: 12))
        see("Yağmur dinene kadar")
        save("04-memories")

        visit("home-tab-map")
        see("Örnek konum")
        save("05-map")
    }
}

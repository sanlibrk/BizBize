import XCTest

final class SettingsScreenshotTests: XCTestCase {
    private var app: XCUIApplication!

    private func node(_ id: String) -> XCUIElement {
        app.descendants(matching: .any).matching(identifier: id).firstMatch
    }
    private func visit(_ element: XCUIElement, _ message: String) {
        XCTAssertTrue(element.waitForExistence(timeout: 15), message)
        XCTAssertTrue(element.isHittable, message)
        element.tap()
    }
    private func save(_ name: String) {
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = "store-\(name)"
        shot.lifetime = .keepAlways
        add(shot)
    }
    private func awaitSelected(_ element: XCUIElement) {
        let state = XCTNSPredicateExpectation(predicate: NSPredicate { object, _ in
            (object as? XCUIElement)?.isSelected == true
        }, object: element)
        XCTAssertEqual(XCTWaiter.wait(for: [state], timeout: 6), .completed)
    }
    private func awaitGone(_ element: XCUIElement, _ message: String) {
        let absent = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: element)
        XCTAssertEqual(XCTWaiter.wait(for: [absent], timeout: 8), .completed, message)
    }
    func testSeparateSettingsAndWallpaperOnThisDevice() {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launchArguments = ["-AppleLanguages", "(tr)", "-AppleLocale", "tr_TR"]
        XCUIDevice.shared.orientation = .portrait
        app.launch()

        let chat = node("home-tab-chat")
        if !chat.waitForExistence(timeout: 3) {
            let preview = app.descendants(matching: .any)
                .matching(NSPredicate(format: "label BEGINSWITH %@", "Örnek dünyayı keşfet")).firstMatch
            XCTAssertTrue(preview.waitForExistence(timeout: 30))
            for _ in 0..<3 where !preview.isHittable { app.swipeUp() }
            visit(preview, "Open only the actual local preview, without a user account")
        }
        visit(chat, "Chat tab should open")
        let compose = node("chat-compose-input")
        XCTAssertTrue(compose.waitForExistence(timeout: 10))
        let settings = app.buttons["Profil ve ayarlar"].firstMatch
        visit(settings, "Open the Settings menu")
        let appearance = node("settings-row-appearance")
        XCTAssertTrue(appearance.waitForExistence(timeout: 8))
        XCTAssertTrue(node("settings-row-language").isHittable)
        XCTAssertTrue(node("settings-row-privacy").exists)
        XCTAssertFalse(node("theme-dark").exists, "Theme controls belong inside the Appearance pane")
        save("01-settings")

        // A separate settings pane must return to exactly the same settings menu.
        visit(node("settings-row-language"), "Open the separate Language pane")
        awaitGone(appearance, "Language belongs in a different pane")
        let back = app.buttons["Geri"].firstMatch
        visit(back, "Language returns to Settings")

        visit(appearance, "Appearance should be its own pane")
        awaitGone(node("settings-row-language"), "Only the Appearance pane should remain")
        let dark = node("theme-dark")
        visit(dark, "Dark theme is a tappable option")
        awaitSelected(dark)
        let wallpapers = node("settings-row-wallpaper")
        XCTAssertTrue(wallpapers.isHittable)
        XCTAssertFalse(node("background-peach").exists, "The wallpaper grid belongs in its own pane")
        save("02-appearance")

        visit(wallpapers, "Wallpaper catalogue should be its own pane")
        awaitGone(dark, "Theme controls are not in the wallpaper catalogue")
        let cards = app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH %@", "background-"))
        XCTAssertTrue(cards.firstMatch.waitForExistence(timeout: 8))
        XCTAssertEqual(cards.count, 11)
        let selected = node("background-peach")
        if !selected.isHittable {
            let a = app.coordinate(withNormalizedOffset: CGVector(dx: 0.82, dy: 0.77))
            let b = app.coordinate(withNormalizedOffset: CGVector(dx: 0.82, dy: 0.58))
            a.press(forDuration: 0.05, thenDragTo: b)
        }
        visit(selected, "Choose the Rex & Teddy wallpaper")
        awaitSelected(selected)
        save("03-wallpaper")

        visit(back, "Wallpaper returns to Appearance")
        XCTAssertTrue(wallpapers.waitForExistence(timeout: 8))
        visit(back, "Appearance returns to Settings")
        XCTAssertTrue(appearance.waitForExistence(timeout: 8))
        visit(app.buttons["Kapat"].firstMatch, "Close Settings and return to chat")
        XCTAssertTrue(compose.waitForExistence(timeout: 8))
        XCTAssertTrue(node("chat-wallpaper-mascots").waitForExistence(timeout: 8))
        XCTAssertFalse(app.keyboards.firstMatch.exists)
        save("04-chat-with-wallpaper")
    }
}

import XCTest

final class StoreScreenshotTests: XCTestCase {
    private var app: XCUIApplication!

    private func node(_ id: String) -> XCUIElement {
        app.descendants(matching: .any).matching(identifier: id).firstMatch
    }

    private func visit(_ id: String, reveal: (() -> Void)? = nil) {
        let target = node(id)
        for _ in 0..<3 {
            if target.isHittable { break }
            reveal?()
        }
        XCTAssertTrue(target.waitForExistence(timeout: 12), id)
        XCTAssertTrue(target.isHittable, id)
        target.tap()
    }

    private func see(_ text: String) {
        let node = app.staticTexts.containing(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
        XCTAssertTrue(node.waitForExistence(timeout: 12), text)
    }

    private func save(_ name: String) {
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = "store-\(name)"
        shot.lifetime = .keepAlways
        add(shot)
    }

    private func preview() {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launchArguments = ["-AppleLanguages", "(tr)", "-AppleLocale", "tr_TR"]
        XCUIDevice.shared.orientation = .portrait
        app.launch()
        if node("home-tab-chat").waitForExistence(timeout: 3) { return }
        let preview = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label BEGINSWITH %@", "Örnek dünyayı keşfet")).firstMatch
        XCTAssertTrue(preview.waitForExistence(timeout: 30))
        for _ in 0..<4 {
            if preview.isHittable { break }
            app.swipeUp()
        }
        XCTAssertTrue(preview.isHittable)
        preview.tap()
        XCTAssertTrue(node("home-tab-chat").waitForExistence(timeout: 15))
    }

    func test01ConversationAndVoice() {
        preview()
        XCTAssertTrue(node("chat-partner-name").waitForExistence(timeout: 8))
        see("Duru")
        for id in ["chat-sent-receipt", "chat-delivered-receipt", "chat-read-receipt", "chat-voice-play"] {
            XCTAssertTrue(node(id).waitForExistence(timeout: 8), id)
        }
        XCTAssertFalse(app.keyboards.firstMatch.exists)
        save("01-chat-and-voice")
    }

    func test02Stickers() {
        preview()
        visit("chat-sticker-toggle")
        XCTAssertTrue(node("chat-sticker-panel").waitForExistence(timeout: 8))
        XCTAssertTrue(node("chat-sticker-search").exists)
        let art = app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH %@", "chat-sticker-rt-")).firstMatch
        XCTAssertTrue(art.waitForExistence(timeout: 8))
        save("02-stickers")
    }

    func test03Photo() {
        preview()
        visit("private-photo-open", reveal: { self.app.swipeDown() })
        let photo = node("store-capture-open-photo-image")
        XCTAssertTrue(photo.waitForExistence(timeout: 8))
        XCTAssertGreaterThan(photo.frame.height, 80)
        save("03-photo")
    }

    func test04SharedTask() {
        preview()
        visit("chat-task-board-open")
        XCTAssertTrue(node("chat-task-board").waitForExistence(timeout: 8))
        see("Cumartesi gezisi")
        see("1/2 onay")
        XCTAssertTrue(app.buttons["Görevi onayla"].waitForExistence(timeout: 8))
        save("04-shared-task")
    }

    func test05Memory() {
        preview()
        visit("home-tab-album")
        XCTAssertTrue(node("memory-photo-card").waitForExistence(timeout: 8))
        see("Yağmur dinene kadar")
        let voice = node("chat-voice-play")
        for _ in 0..<2 {
            if voice.isHittable { break }
            app.swipeUp(velocity: .slow)
        }
        XCTAssertTrue(voice.waitForExistence(timeout: 8))
        XCTAssertTrue(voice.isHittable)
        save("05-memory")
    }

    func test06Location() {
        preview()
        visit("home-tab-map")
        see("Örnek konum")
        XCTAssertTrue(node("map-focus-partner").waitForExistence(timeout: 8))
        XCTAssertTrue(node("map-focus-own").waitForExistence(timeout: 8))
        save("06-map")
    }

    func test07Wallpaper() {
        preview()
        let settings = app.buttons["Profil ve ayarlar"].firstMatch
        XCTAssertTrue(settings.waitForExistence(timeout: 10))
        XCTAssertTrue(settings.isHittable)
        settings.tap()
        visit("settings-row-appearance")
        visit("settings-row-wallpaper")
        XCTAssertTrue(node("appearance-settings").waitForExistence(timeout: 8))
        XCTAssertTrue(node("background-default").waitForExistence(timeout: 8))
        XCTAssertGreaterThan(app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH %@", "background-")).count, 3)
        save("07-wallpaper")
    }
}

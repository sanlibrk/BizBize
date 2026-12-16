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
        XCTAssertFalse(node("home-tab-chat").exists, "Cold start must not show a paired conversation without an authenticated or preview session.")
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
        see("Cumartesi gezisi")

        let message = app.descendants(matching: .any).matching(NSPredicate(
            format: "label CONTAINS %@", "Bugün birlikte küçük bir mola verelim mi?")).firstMatch
        XCTAssertTrue(message.waitForExistence(timeout: 6))
        if !message.isHittable { app.swipeDown() }
        XCTAssertTrue(message.isHittable)
        let start = message.coordinate(withNormalizedOffset: CGVector(dx: 0.28, dy: 0.5))
        start.press(forDuration: 0.04, thenDragTo: start.withOffset(CGVector(dx: 65, dy: 0)))
        XCTAssertTrue(node("chat-reply-preview").waitForExistence(timeout: 8), "Swipe should open the reply composer")
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 7), "Reply should focus the keyboard")
        // Keep the real keyboard/focus assertion; exclude QuickPath tutorials from storefront.

        // Restart on local preview data so the keyboard/unsent reply no longer obscures the task.
        app.terminate()
        app.launch()
        openPreviewIfNeeded()
        see("Cumartesi gezisi")
        XCTAssertFalse(node("chat-task-board").exists)
        XCTAssertFalse(app.buttons.containing(NSPredicate(format: "label BEGINSWITH %@", "Sabitlenen görev")).firstMatch.exists)
        let taskButton = node("chat-task-board-open")
        XCTAssertTrue(taskButton.waitForExistence(timeout: 8))
        XCTAssertTrue(taskButton.label.contains("açık"), "The compact control exposes the active count")
        XCTAssertTrue(taskButton.label.contains("Oluşturan:"), "The compact control identifies task creators")
        visit("chat-task-board-open")
        XCTAssertTrue(node("chat-task-board").waitForExistence(timeout: 8))
        see("Senin sıran")
        see("1/2 onay")
        see("Partnerin onayladı")
        XCTAssertTrue(app.buttons["Görevi onayla"].waitForExistence(timeout: 8))
        save("03-shared-task")
        app.buttons["Kapat"].tap()
        XCTAssertTrue(node("chat-compose-input").waitForExistence(timeout: 8))

        // Voice fixture is real codec data rendered by the real playback button; no microphone access.
        let voice = node("chat-voice-play")
        if !voice.isHittable { app.swipeUp() }
        XCTAssertTrue(voice.waitForExistence(timeout: 8))
        XCTAssertTrue(voice.isHittable)
        XCTAssertFalse(app.keyboards.firstMatch.exists)
        save("04-voice")

        // Verify that the production picker offers both choices without requesting camera
        // permission. A physical test, not this simulator, verifies actual camera capture.
        visit("private-photo-pick")
        XCTAssertTrue(node("private-photo-gallery").waitForExistence(timeout: 5))
        XCTAssertTrue(node("private-photo-camera").isHittable)
        app.buttons["Vazgeç"].tap()
        visit("private-photo-open")
        let viewerImage = node("store-capture-open-photo-image")
        XCTAssertTrue(viewerImage.waitForExistence(timeout: 8))
        XCTAssertTrue(viewerImage.frame.height > 80)
        save("05-chat-photo")
        app.buttons["Kapat"].tap()

        visit("home-tab-album")
        XCTAssertTrue(app.buttons["Anı notu yaz"].waitForExistence(timeout: 12))
        let card = node("memory-photo-card")
        XCTAssertTrue(card.waitForExistence(timeout: 8))
        // React Native may hoist accessible image/date leaves out of the card subtree.
        // Their ordering and horizontal intersection below still verify the postcard.
        let thumbnail = node("memory-photo-thumbnail")
        let date = node("memory-photo-date")
        let note = app.staticTexts.containing(NSPredicate(format: "label CONTAINS %@", "Yağmur dinene kadar")).firstMatch
        let memoryVoice = node("chat-voice-play")
        XCTAssertTrue(thumbnail.waitForExistence(timeout: 8))
        XCTAssertTrue(date.exists && note.exists && memoryVoice.exists)
        XCTAssertEqual(memoryVoice.label, "Sesli mesajı oynat")
        if !memoryVoice.isHittable {
            let a = app.coordinate(withNormalizedOffset: CGVector(dx: 0.85, dy: 0.78))
            let b = app.coordinate(withNormalizedOffset: CGVector(dx: 0.85, dy: 0.63))
            a.press(forDuration: 0.05, thenDragTo: b)
        }
        let imageY = thumbnail.frame, dateY = date.frame, noteY = note.frame, audioY = memoryVoice.frame
        XCTAssertGreaterThan(imageY.height, 100)
        XCTAssertGreaterThan(imageY.intersection(card.frame).width, 60)
        XCTAssertLessThanOrEqual(imageY.maxY, dateY.minY + 2)
        XCTAssertLessThanOrEqual(dateY.maxY, noteY.minY + 2)
        XCTAssertLessThanOrEqual(noteY.maxY, audioY.minY + 2)
        XCTAssertGreaterThanOrEqual(imageY.minY, app.frame.minY)
        XCTAssertLessThanOrEqual(audioY.maxY, node("home-tab-album").frame.minY + 2)
        XCTAssertTrue(memoryVoice.isHittable)
        // No audio playback, microphone access, or live account used for this shot.
        save("06-memories-postcard")


    }

    func test03StickerPanel() {
        launch()
        openPreviewIfNeeded()
        visit("home-tab-chat")
        visit("chat-sticker-toggle")
        XCTAssertTrue(node("chat-sticker-panel").waitForExistence(timeout: 8))
        XCTAssertTrue(node("chat-sticker-search").exists)
        XCTAssertTrue(app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH %@", "chat-sticker-rt-")).firstMatch.waitForExistence(timeout: 8))
        save("07-stickers")
    }

    func test04Appearance() {
        launch()
        openPreviewIfNeeded()
        let settings = app.buttons["Profil ve ayarlar"]
        XCTAssertTrue(settings.waitForExistence(timeout: 15))
        settings.tap()
        let appearance = app.buttons["Görünüm"].firstMatch
        XCTAssertTrue(appearance.waitForExistence(timeout: 10))
        appearance.tap()
        XCTAssertTrue(node("appearance-settings").waitForExistence(timeout: 10))
        let backgrounds = app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH %@", "background-"))
        XCTAssertEqual(backgrounds.count, 11)
        let dark = node("theme-dark")
        XCTAssertTrue(dark.isHittable)
        dark.tap()
        save("08-appearance")
        let system = node("theme-system")
        if system.isHittable { system.tap() }
    }
}

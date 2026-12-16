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
        save("02-chat-reply")

        // Restart on local preview data so the keyboard/unsent reply no longer obscures the task.
        app.terminate()
        app.launch()
        openPreviewIfNeeded()
        see("Cumartesi gezisi")
        let pinned = app.buttons.containing(NSPredicate(format: "label BEGINSWITH %@", "Sabitlenen görev")).firstMatch
        XCTAssertTrue(pinned.waitForExistence(timeout: 8))
        pinned.tap()
        // The pin scrolls to an existing visible task instead of opening a separate drawer.
        see("Partnerin onayladı")
        XCTAssertTrue(app.buttons["Görevi onayla"].waitForExistence(timeout: 8))
        save("03-shared-task")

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
        // Pressable groups its UIImageView under an accessible button on iOS.
        // Check the postcard's interactive image slot and validate the actual rendered
        // thumbnail in the exported native screenshot, not an accessibility-only child.
        let photo = app.buttons.matching(identifier: "private-photo-open").firstMatch
        let date = node("memory-photo-date")
        let note = app.staticTexts.containing(NSPredicate(format: "label CONTAINS %@", "Yağmur dinene kadar")).firstMatch
        let memoryVoice = node("chat-voice-play")
        XCTAssertTrue(photo.waitForExistence(timeout: 8), "Postcard's photo button missing")
        XCTAssertTrue(date.exists && note.exists && memoryVoice.exists, "Postcard date, note or voice player missing")
        XCTAssertEqual(memoryVoice.label, "Sesli mesajı oynat")
        if !memoryVoice.isHittable {
            let a = app.coordinate(withNormalizedOffset: CGVector(dx: 0.85, dy: 0.78))
            let b = app.coordinate(withNormalizedOffset: CGVector(dx: 0.85, dy: 0.63))
            a.press(forDuration: 0.05, thenDragTo: b)
        }
        let imageY = photo.frame, dateY = date.frame, noteY = note.frame, audioY = memoryVoice.frame
        XCTAssertTrue(card.frame.insetBy(dx: -2, dy: -2).contains(imageY))
        XCTAssertTrue(card.frame.insetBy(dx: -2, dy: -2).contains(audioY))
        XCTAssertTrue(photo.isHittable)
        XCTAssertGreaterThan(imageY.height, 100)
        XCTAssertLessThanOrEqual(imageY.maxY, dateY.minY + 2)
        XCTAssertLessThanOrEqual(dateY.maxY, noteY.minY + 2)
        XCTAssertLessThanOrEqual(noteY.maxY, audioY.minY + 2)
        XCTAssertGreaterThanOrEqual(imageY.minY, app.frame.minY)
        XCTAssertLessThanOrEqual(audioY.maxY, node("home-tab-album").frame.minY + 2)
        XCTAssertTrue(memoryVoice.isHittable)
        // No audio playback, microphone access, or live account used for this shot.
        save("06-memories-postcard")
        photo.tap()
        XCTAssertTrue(node("store-capture-open-photo-image").waitForExistence(timeout: 8))
        app.buttons["Kapat"].tap()

        visit("home-tab-map")
        see("Örnek konum")
        save("07-map")
    }
}

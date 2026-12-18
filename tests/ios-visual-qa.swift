import XCTest

final class VisualQATests: XCTestCase {
    private let app = XCUIApplication()

    private func find(_ id: String) -> XCUIElement {
        app.descendants(matching: .any).matching(identifier: id).firstMatch
    }
    private func button(_ title: String) -> XCUIElement { app.buttons[title].firstMatch }
    private func visit(_ element: XCUIElement, scroll: Bool = false) {
        XCTAssertTrue(element.waitForExistence(timeout: 20), "Missing: \(element)")
        if scroll {
            for _ in 0..<3 where !element.isHittable { app.swipeUp() }
        }
        XCTAssertTrue(element.isHittable, "Not visible: \(element)")
        element.tap()
    }
    private func awaitGone(_ element: XCUIElement) {
        let gone = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: element)
        XCTAssertEqual(XCTWaiter.wait(for: [gone], timeout: 10), .completed)
    }
    private func visibleText(_ text: String) -> XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", text)).firstMatch
    }
    private func editor(_ name: String, sticker: Bool = false) {
        let root = find(sticker ? "personal-sticker-editor" : "chat-photo-editor")
        XCTAssertTrue(root.waitForExistence(timeout: 18), "Real editor did not open for \(name)")
        XCTAssertTrue(find("photo-editor-crop").isHittable)
        XCTAssertTrue(find("photo-editor-stickers").isHittable)
        XCTAssertTrue(find("photo-editor-text").isHittable)
        XCTAssertTrue(find("photo-editor-draw").isHittable)
        XCTAssertTrue(find("photo-editor-confirm").exists)
        XCTAssertTrue(find("chat-photo-drawing-surface").exists)
        XCTAssertFalse(app.keyboards.firstMatch.exists)
        visit(find("photo-editor-close"))
        awaitGone(root)
        let cameraClose = find("chat-camera-close")
        if cameraClose.waitForExistence(timeout: 3) { visit(cameraClose) }
    }
    func testLocationAndSharedMediaFromFourRealRoutes() {
        continueAfterFailure = false
        app.launchArguments = ["-AppleLanguages", "(tr)", "-AppleLocale", "tr_TR"]
        XCUIDevice.shared.orientation = .portrait
        app.launch()
        visit(button("Zaten hesabım var"), scroll: true)
        let email = app.textFields["E-posta"].firstMatch
        XCTAssertTrue(email.waitForExistence(timeout: 10))
        XCTAssertEqual(email.value as? String, "viewer@example.test", "The loopback fixture must populate the exact email")
        XCTAssertFalse(app.keyboards.firstMatch.exists)
        visit(button("Giriş yap"), scroll: true)
        let chat = find("home-tab-chat")
        if !chat.waitForExistence(timeout: 12) {
            let retry = button("Eşleşme durumunu yenile")
            if retry.exists && retry.isHittable { retry.tap() }
        }
        XCTAssertTrue(chat.waitForExistence(timeout: 25), "Fixture sign-in did not open Home. UI: \(app.debugDescription)")
        XCTAssertTrue(visibleText("Bugün kahveye ne dersin?").waitForExistence(timeout: 12))

        let composer = find("chat-compose-input")
        visit(composer)
        composer.typeText("BizBize QA hello")
        visit(find("chat-send"))
        XCTAssertTrue(visibleText("BizBize QA hello").waitForExistence(timeout: 12))
        XCTAssertTrue(find("chat-sent-receipt").waitForExistence(timeout: 12))
        app.terminate()
        app.launch()
        XCTAssertTrue(visibleText("BizBize QA hello").waitForExistence(timeout: 25))
        visit(find("home-tab-map"))
        XCTAssertTrue(visibleText("Ekin").waitForExistence(timeout: 15))
        XCTAssertTrue(visibleText("Deniz").waitForExistence(timeout: 15))

        visit(chat)
        visit(find("private-photo-pick"))
        visit(find("chat-camera-gallery"))
        editor("02-chat-media-editor")

        visit(find("home-tab-album"))
        visit(button("Anı notu yaz"), scroll: true)
        visit(find("private-photo-pick"), scroll: true)
        visit(find("chat-camera-gallery"))
        editor("03-memory-media-editor")
        visit(button("Vazgeç"), scroll: true)

        visit(chat)
        visit(button("Profil ve ayarlar"))
        visit(find("settings-profile"))
        visit(button("Profilini düzenle"), scroll: true)
        let profilePick = find("private-photo-pick")
        if profilePick.exists { visit(profilePick, scroll: true) }
        else { visit(button("Fotoğraf seç"), scroll: true) }
        visit(find("chat-camera-gallery"))
        editor("04-profile-media-editor")
        for _ in 0..<3 where !button("Geri").isHittable { app.swipeDown() }
        visit(button("Geri"))
        visit(button("Kapat"))

        let toggle = find("chat-sticker-toggle")
        visit(toggle)
        let panel = find("chat-sticker-panel")
        XCTAssertTrue(panel.waitForExistence(timeout: 8))
        XCTAssertFalse(find("chat-sticker-drag-handle").exists)
        XCTAssertTrue(find("chat-sticker-top-edge").exists)
        XCTAssertTrue(find("chat-sticker-search").exists)
        XCTAssertGreaterThan(panel.frame.height, 120)
        XCTAssertLessThan(panel.frame.height, app.frame.height * 0.53)
        XCTAssertFalse(app.keyboards.firstMatch.exists)

        let create = find("chat-sticker-create-shortcut")
        if create.exists { visit(create) }
        else { visit(find("personal-sticker-create")) }
        visit(find("chat-camera-gallery"))
        editor("05-sticker-media-editor", sticker: true)
    }
}

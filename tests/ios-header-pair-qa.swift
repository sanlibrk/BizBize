import XCTest

final class ChatHeaderQATests: XCTestCase {
    private let app = XCUIApplication()
    private func find(_ id: String) -> XCUIElement {
        app.descendants(matching: .any).matching(identifier: id).firstMatch
    }
    private func visit(_ element: XCUIElement) {
        XCTAssertTrue(element.waitForExistence(timeout: 20))
        for _ in 0..<3 where !element.isHittable { app.swipeUp() }
        XCTAssertTrue(element.isHittable, "Not visible: \(element)")
        element.tap()
    }
    private func label(_ element: XCUIElement, _ value: String, maxWait: TimeInterval = 20) {
        let expectation = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == true AND label BEGINSWITH %@", value), object: element)
        XCTAssertEqual(XCTWaiter.wait(for: [expectation], timeout: maxWait), .completed)
    }
    private func save(_ name: String) {
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = "store-\(name)"
        shot.lifetime = .keepAlways
        add(shot)
    }
    private func openProfiles() {
        visit(app.buttons["Profil ve ayarlar"].firstMatch)
        visit(find("settings-profile"))
    }
    private func closeProfiles() {
        let back = app.buttons["Geri"].firstMatch
        for _ in 0..<3 where !back.isHittable { app.swipeDown() }
        visit(back)
        visit(app.buttons["Kapat"].firstMatch)
    }
    func testProfileNameNicknameAndPresence() {
        continueAfterFailure = false
        app.launchArguments = ["-AppleLanguages", "(tr)", "-AppleLocale", "tr_TR"]
        XCUIDevice.shared.orientation = .portrait
        app.launch()
        visit(app.buttons["Zaten hesabım var"].firstMatch)
        let email = app.textFields["E-posta"].firstMatch
        visit(email); email.typeText("viewer@example.test")
        let password = app.secureTextFields["Şifre"].firstMatch
        visit(password); password.typeText("LocalQa12345")
        visit(app.buttons["Giriş yap"].firstMatch)
        visit(find("home-tab-chat"))
        let header = find("chat-partner-name"), status = find("chat-partner-status")
        label(header, "Deniz")
        label(status, "Çevrimiçi")
        save("01-profile-online")

        openProfiles()
        let nickname = find("profile-private-partner-nickname")
        visit(nickname); nickname.typeText("Canim")
        visit(app.buttons["Takma adı kaydet"].firstMatch)
        let remove = app.buttons["Takma adı kaldır"].firstMatch
        XCTAssertTrue(remove.waitForExistence(timeout: 10))
        closeProfiles()
        label(header, "Canim")
        save("02-private-nickname")

        openProfiles()
        visit(remove)
        XCTAssertTrue(XCTWaiter.wait(for: [XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: remove)], timeout: 10) == .completed)
        closeProfiles()
        label(header, "Deniz")
        // The seeded peer has no running client; once the genuine presence lease expires
        // the paired viewer must switch from online to the real last-seen state.
        label(status, "Son görülme:", maxWait: 175)
        save("03-profile-restored-last-seen")
    }
}

import XCTest

final class PreviewKeyboardTests: XCTestCase {
    func testSwipeDownDismissesAndReopensWithoutLosingDraft() {
        let app = XCUIApplication()
        app.launchArguments += ["-AppleLanguages", "(tr)", "-AppleLocale", "tr_TR"]
        app.launch()

        let preview = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label BEGINSWITH %@", "Örnek dünyayı keşfet")).firstMatch
        XCTAssertTrue(preview.waitForExistence(timeout: 30))
        preview.tap()
        let chat = app.descendants(matching: .any).matching(identifier: "Sohbet").firstMatch
        XCTAssertTrue(chat.waitForExistence(timeout: 15))
        chat.tap()

        let field = app.textViews.matching(identifier: "Mesaj").firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 10))
        let mic = app.descendants(matching: .any).matching(identifier: "chat-voice-preview").firstMatch
        let send = app.descendants(matching: .any).matching(identifier: "chat-send").firstMatch
        let read = app.descendants(matching: .any).matching(identifier: "chat-read-receipt").firstMatch
        XCTAssertTrue(mic.waitForExistence(timeout: 5))
        XCTAssertTrue(read.exists)
        XCTAssertFalse(send.exists)
        let keyboard = app.keyboards.firstMatch
        for chunk in ["Taslak", "\nIkinci satir"] {
            field.tap()
            XCTAssertTrue(keyboard.waitForExistence(timeout: 6))
            field.typeText(chunk)
            XCTAssertTrue(send.waitForExistence(timeout: 5))
            XCTAssertFalse(mic.exists)
            let before = field.value as? String
            XCTAssertTrue(before?.contains("Taslak") == true)
            XCTAssertLessThanOrEqual(keyboard.frame.minY - field.frame.maxY, 24,
                                     "The keyboard must meet the existing composer padding.")
            let corner = app.coordinate(withNormalizedOffset: .zero)
            let x = min(app.frame.width - 20, field.frame.midX - app.frame.minX)
            let y = keyboard.frame.minY - app.frame.minY
            corner.withOffset(CGVector(dx: x, dy: y - 8))
                .press(forDuration: 0.05, thenDragTo: corner.withOffset(CGVector(dx: x, dy: y + 175)))
            let hidden = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: keyboard)
            XCTAssertEqual(XCTWaiter.wait(for: [hidden], timeout: 6), .completed)
            XCTAssertEqual(field.value as? String, before)
        }
        field.tap()
        XCTAssertTrue(keyboard.waitForExistence(timeout: 6))
        XCTAssertTrue((field.value as? String)?.contains("Ikinci satir") == true)
    }
}

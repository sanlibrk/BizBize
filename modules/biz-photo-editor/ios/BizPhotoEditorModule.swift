import ExpoModulesCore
import UIKit
import ImageIO

public final class BizPhotoEditorModule: Module {
  @MainActor private var onceAttempt: String?
  @MainActor private var cancelledOnceAttempts: [String] = []
  @MainActor private weak var onceViewer: OncePhotoViewer?
  public func definition() -> ModuleDefinition {
    Name("BizPhotoEditor")
    Function("supportsOncePhoto") { (origin: String) in OncePhotoTransport.available(origin) }
    AsyncFunction("sendTimedOncePhoto") { (origin: String, token: String, pair: String, id: String, encoded: String, seconds: Int) in
      guard encoded.utf8.count <= 160_000 else { throw OncePhotoTransport.Failure.unavailable }
      _ = try await OncePhotoTransport.request(origin, token: token, pair: pair, id: id, encoded: encoded, seconds: seconds)
    }
    AsyncFunction("openOncePhoto") { (origin: String, token: String, pair: String, id: String, attempt: String) in
      try await MainActor.run {
        guard !self.cancelledOnceAttempts.contains(attempt), UIApplication.shared.applicationState == .active
        else { throw OncePhotoTransport.Failure.unavailable }
        self.onceAttempt = attempt
      }
      let bytes = try await OncePhotoTransport.request(origin, token: token, pair: pair, id: id, encoded: nil)
      try await MainActor.run {
        guard self.onceAttempt == attempt, UIApplication.shared.applicationState == .active,
              let presenter = self.appContext?.utilities?.currentViewController(),
              presenter.presentedViewController == nil,
              bytes.starts(with: [255,216,255]),
              let source = CGImageSourceCreateWithData(bytes as CFData, nil),
              let properties = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any],
              let width = properties[kCGImagePropertyPixelWidth] as? Int,
              let height = properties[kCGImagePropertyPixelHeight] as? Int,
              (1...1024).contains(width), (1...1024).contains(height),
              let image = UIImage(data: bytes)
          else { throw OncePhotoTransport.Failure.unavailable }
        let viewer = OncePhotoViewer(image)
        self.onceViewer = viewer
        presenter.present(viewer, animated: false)
      }
    }
    Function("cancelOncePhoto") { (attempt: String) in
      Task { @MainActor in
        self.cancelledOnceAttempts = Array((self.cancelledOnceAttempts + [attempt]).suffix(24))
        if self.onceAttempt == attempt { self.onceAttempt = nil; self.onceViewer?.purgeAndDismiss() }
      }
    }
    AsyncFunction("render") { (input: String, ratio: Double, edge: Int, caption: String, placement: String, ink: String, stickers: String, zoom: Double) throws -> String in
      guard input.utf8.count <= 160_000,
            caption.utf16.count <= 120, ink.utf8.count <= 70_000,
            let strokes = try? JSONDecoder().decode([InkStroke].self, from: Data(ink.utf8)),
            stickers.utf8.count <= 1_710_000,
            let overlays = try? JSONDecoder().decode(StickerPayload.self, from: Data(stickers.utf8)),
            overlays.placements.count <= 8, overlays.placements.allSatisfy({ $0.valid }),
            overlays.arts.count <= 8,
            strokes.count <= 24, strokes.allSatisfy({ $0.valid }),
            [0.0, 0.75, 1.0, 4.0 / 3.0].contains(ratio),
            [1.0, 1.25, 1.6].contains(zoom),
            [192, 224, 320, 448, 480, 720, 1024].contains(edge),
            ["top", "center", "bottom"].contains(placement),
            let data = Data(base64Encoded: input), let image = UIImage(data: data),
            let source = image.cgImage, source.width <= 1024, source.height <= 1024 else {
        throw PhotoEditorError.invalidInput
      }
      var art = [String: UIImage]()
      for placed in overlays.placements where art[placed.art] == nil {
        guard let encoded = overlays.arts[placed.art], let bytes = Data(base64Encoded: encoded),
              bytes.count <= 160_000, bytes.starts(with: [137,80,78,71,13,10,26,10]),
              let sticker = UIImage(data: bytes), let bitmap = sticker.cgImage,
              bitmap.width <= 512, bitmap.height <= 512 else {
          throw PhotoEditorError.invalidInput
        }
        art[placed.art] = sticker
      }
      let sw = Double(source.width), sh = Double(source.height)
      let cw = (ratio == 0 ? sw : min(sw, sh * ratio)) / zoom
      let ch = (ratio == 0 ? sh : min(sh, sw / ratio)) / zoom
      let scale = min(1, Double(edge) / max(cw, ch))
      let width = max(1.0, (cw * scale).rounded(.down))
      let height = max(1.0, (ch * scale).rounded(.down))
      let size = CGSize(width: width, height: height)
      let format = UIGraphicsImageRendererFormat()
      format.scale = 1
      format.opaque = true
      format.preferredRange = .standard
      let renderer = UIGraphicsImageRenderer(size: size, format: format)
      let result = renderer.image { context in
        image.draw(in: CGRect(x: -(sw - cw) * scale / 2, y: -(sh - ch) * scale / 2,
                              width: sw * scale, height: sh * scale))
        if !caption.isEmpty {
          let paragraph = NSMutableParagraphStyle()
          paragraph.alignment = .center
          paragraph.lineBreakMode = .byTruncatingTail
          let font = UIFont.systemFont(ofSize: max(8, min(width, height) * 0.065), weight: .bold)
          let attributes: [NSAttributedString.Key: Any] = [
            .font: font, .foregroundColor: UIColor.white, .paragraphStyle: paragraph,
            .strokeColor: UIColor.black, .strokeWidth: -3
          ]
          let inset = width * 0.06
          let text = NSAttributedString(string: caption, attributes: attributes)
          let band = min(height * 0.4, ceil(text.boundingRect(with: CGSize(width: width - 2 * inset, height: height), options: [.usesLineFragmentOrigin, .usesFontLeading], context: nil).height) + 4)
          let top = placement == "top" ? height * 0.06 : placement == "center" ? (height - band) / 2 : height * 0.94 - band
          text.draw(with: CGRect(x: inset, y: top, width: width - 2 * inset, height: band),
                    options: [.usesLineFragmentOrigin, .truncatesLastVisibleLine], context: nil)
        }
        let penWidth = max(1, min(width, height) * 0.009)
        let cg = context.cgContext
        for stroke in strokes {
          let color = UIColor(inkHex: stroke.color)
          let points = stroke.points.map { CGPoint(x: $0.x * width, y: $0.y * height) }
          guard let first = points.first else { continue }
          cg.setStrokeColor(color.cgColor)
          cg.setFillColor(color.cgColor)
          cg.setLineWidth(penWidth)
          cg.setLineCap(.round)
          cg.setLineJoin(.round)
          if points.count == 1 {
            cg.fillEllipse(in: CGRect(x: first.x - penWidth / 2, y: first.y - penWidth / 2, width: penWidth, height: penWidth))
          } else {
            cg.beginPath()
            cg.addLines(between: points)
            cg.strokePath()
          }
        }
        for place in overlays.placements {
          guard let sticker = art[place.art] else { continue }
          let edge = max(1, min(width, height) * place.scale)
          let factor = edge / max(sticker.size.width, sticker.size.height)
          let w = sticker.size.width * factor, h = sticker.size.height * factor
          sticker.draw(in: CGRect(x: width * place.x - w / 2, y: height * place.y - h / 2, width: w, height: h))
        }
      }
      let qualities: [CGFloat] = [0.82, 0.68, 0.54, 0.4, 0.27, 0.15]
      for quality in qualities {
        if let jpeg = result.jpegData(compressionQuality: quality), jpeg.count <= (edge == 192 ? 40_000 : 120_000) {
          return jpeg.base64EncodedString()
        }
      }
      throw PhotoEditorError.outputTooLarge
    }.runOnQueue(.main)
  }
}

private enum PhotoEditorError: Error {
  case invalidInput
  case outputTooLarge
}


private struct InkPoint: Decodable {
  let x, y: Double
  var valid: Bool { x.isFinite && y.isFinite && (0...1).contains(x) && (0...1).contains(y) }
}

private struct InkStroke: Decodable {
  let color: String
  let points: [InkPoint]
  var valid: Bool {
    ["#000000", "#FFFFFF", "#FF416C", "#2D7DFF", "#23AD73", "#F5BE23"].contains(color)
      && (1...96).contains(points.count) && points.allSatisfy({ $0.valid })
  }
}

private extension UIColor {
  convenience init(inkHex: String) {
    let value = UInt32(inkHex.dropFirst(), radix: 16) ?? 0
    self.init(red: CGFloat((value >> 16) & 255) / 255, green: CGFloat((value >> 8) & 255) / 255,
              blue: CGFloat(value & 255) / 255, alpha: 1)
  }
}


private struct StickerPayload: Decodable {
  let placements: [PlacedSticker]
  let arts: [String: String]
}

private struct PlacedSticker: Decodable {
  let art: String
  let x, y, scale: Double
  var valid: Bool {
    let number = art.hasPrefix("rt-") && (5...6).contains(art.utf8.count) ? Int(art.dropFirst(3)) : nil
    let supported = ["rex","teddy"].contains(art) || (number.map { (1...112).contains($0) && String(format:"rt-%02d",$0) == art } ?? false)
    return supported && (0...1).contains(x) && (0...1).contains(y) && (0.12...0.55).contains(scale)
  }
}

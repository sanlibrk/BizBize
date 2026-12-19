import UIKit
import AVFoundation
import CoreMedia
import CoreVideo

enum OncePhotoTransport {
  // Deliberately empty until an owned, security-reviewed deployment is released.
  static let approvedOrigins: Set<String> = []
  static func available(_ origin: String) -> Bool { approvedOrigins.contains(origin) }
  enum Failure: Error { case unavailable }
  private final class NoRedirect: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
      completionHandler(nil)
    }
  }
  static func request(_ origin: String, token: String, pair: String, id: String, encoded: String?, seconds: Int? = nil) async throws -> Data {
    guard available(origin), let url = URL(string: origin + "/v1/view-once/" + (encoded == nil ? "open" : "send")),
          url.scheme == "https", !token.isEmpty, token.utf8.count <= 8192 else { throw Failure.unavailable }
    var fields: [String: Any] = ["pairId": pair, "messageId": id]
    if let encoded {
      guard let seconds, [15, 30, 60, 90, 120].contains(seconds) else { throw Failure.unavailable }
      fields["jpeg"] = encoded
      fields["seconds"] = seconds
    }
    var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 15)
    request.httpMethod = "POST"
    request.setValue("Bearer " + token, forHTTPHeaderField: "Authorization")
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    request.setValue("no-store", forHTTPHeaderField: "Cache-Control")
    request.httpBody = try JSONSerialization.data(withJSONObject: fields)
    let configuration = URLSessionConfiguration.ephemeral
    configuration.urlCache = nil
    configuration.httpCookieStorage = nil
    configuration.urlCredentialStorage = nil
    let session = URLSession(configuration: configuration, delegate: NoRedirect(), delegateQueue: nil)
    defer { session.invalidateAndCancel() }
    let (bytes, response) = try await session.bytes(for: request)
    guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode),
          http.url == url, http.value(forHTTPHeaderField: "Cache-Control")?.lowercased().contains("no-store") == true
      else { throw Failure.unavailable }
    let maximum = encoded == nil ? 120_000 : 1_024
    if response.expectedContentLength > Int64(maximum) { throw Failure.unavailable }
    if encoded == nil && response.mimeType != "image/jpeg" { throw Failure.unavailable }
    var result = Data()
    for try await byte in bytes {
      guard result.count < maximum else { throw Failure.unavailable }
      result.append(byte)
    }
    return result
  }
}

// Only the received one-time photo passes through this protected media layer.
@MainActor
private final class OncePhotoSurface: UIView {
  override class var layerClass: AnyClass { AVSampleBufferDisplayLayer.self }
  var display: AVSampleBufferDisplayLayer { layer as! AVSampleBufferDisplayLayer }

  static func makeFrame(_ image: UIImage) -> CMSampleBuffer? {
    guard let source = image.cgImage else { return nil }
    let swapsEdges: Bool
    switch image.imageOrientation {
    case .left, .leftMirrored, .right, .rightMirrored: swapsEdges = true
    default: swapsEdges = false
    }
    let width = swapsEdges ? source.height : source.width
    let height = swapsEdges ? source.width : source.height
    guard (1...1024).contains(width), (1...1024).contains(height) else { return nil }

    var buffer: CVPixelBuffer?
    let options = [kCVPixelBufferIOSurfacePropertiesKey as String: NSDictionary()] as CFDictionary
    guard CVPixelBufferCreate(kCFAllocatorDefault, width, height, kCVPixelFormatType_32BGRA,
                              options, &buffer) == kCVReturnSuccess, let buffer,
          CVPixelBufferLockBaseAddress(buffer, []) == kCVReturnSuccess else { return nil }
    do {
      defer { CVPixelBufferUnlockBaseAddress(buffer, []) }
      let color = CGColorSpace(name: CGColorSpace.sRGB) ?? CGColorSpaceCreateDeviceRGB()
      let bitmapInfo = CGBitmapInfo.byteOrder32Little.rawValue | CGImageAlphaInfo.premultipliedFirst.rawValue
      guard let address = CVPixelBufferGetBaseAddress(buffer),
            let context = CGContext(data: address, width: width, height: height, bitsPerComponent: 8,
                                    bytesPerRow: CVPixelBufferGetBytesPerRow(buffer), space: color,
                                    bitmapInfo: bitmapInfo) else { return nil }
      let rect = CGRect(x: 0, y: 0, width: CGFloat(width), height: CGFloat(height))
      context.setFillColor(UIColor.black.cgColor)
      context.fill(rect)
      context.translateBy(x: 0, y: CGFloat(height))
      context.scaleBy(x: 1, y: -1)
      UIGraphicsPushContext(context)
      image.draw(in: rect)
      UIGraphicsPopContext()
    }

    var description: CMVideoFormatDescription?
    guard CMVideoFormatDescriptionCreateForImageBuffer(allocator: kCFAllocatorDefault,
      imageBuffer: buffer, formatDescriptionOut: &description) == noErr, let description else { return nil }
    var timing = CMSampleTimingInfo(duration: .invalid, presentationTimeStamp: .zero, decodeTimeStamp: .invalid)
    var sample: CMSampleBuffer?
    guard CMSampleBufferCreateReadyWithImageBuffer(allocator: kCFAllocatorDefault,
      imageBuffer: buffer, formatDescription: description, sampleTiming: &timing,
      sampleBufferOut: &sample) == noErr else { return nil }
    return sample
  }
}

@MainActor
final class OncePhotoViewer: UIViewController {
  private var item: CMSampleBuffer?
  private let photoSurface = OncePhotoSurface()
  init?(_ image: UIImage) {
    guard let frame = OncePhotoSurface.makeFrame(image) else { return nil }
    var timebase: CMTimebase?
    guard CMTimebaseCreateWithSourceClock(allocator: kCFAllocatorDefault,
      sourceClock: CMClockGetHostTimeClock(), timebaseOut: &timebase) == noErr, let timebase,
      CMTimebaseSetTime(timebase, time: .zero) == noErr,
      CMTimebaseSetRate(timebase, rate: 1) == noErr else { return nil }
    item = frame
    super.init(nibName: nil, bundle: nil)
    photoSurface.display.preventsCapture = true
    photoSurface.display.controlTimebase = timebase
    photoSurface.display.videoGravity = .resizeAspect
    modalPresentationStyle = .fullScreen
  }
  required init?(coder: NSCoder) { nil }
  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = .black
    photoSurface.translatesAutoresizingMaskIntoConstraints = false
    view.addSubview(photoSurface)
    let close = UIButton(type: .close)
    close.accessibilityIdentifier = "dismiss-view-once-photo"
    close.accessibilityLabel = "Close photo"
    close.translatesAutoresizingMaskIntoConstraints = false
    close.addTarget(self, action: #selector(purgeAndDismiss), for: .touchUpInside)
    view.addSubview(close)
    NSLayoutConstraint.activate([
      close.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -12),
      close.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 12),
      close.widthAnchor.constraint(greaterThanOrEqualToConstant: 44),
      close.heightAnchor.constraint(greaterThanOrEqualToConstant: 44),
      photoSurface.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
      photoSurface.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor),
      photoSurface.topAnchor.constraint(equalTo: close.bottomAnchor),
      photoSurface.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),
    ])
    NotificationCenter.default.addObserver(self, selector: #selector(purgeAndDismiss), name: UIApplication.willResignActiveNotification, object: nil)
    if let item {
      if #available(iOS 17.0, *) {
        photoSurface.display.sampleBufferRenderer.enqueue(item)
      } else {
        photoSurface.display.enqueue(item)
      }
      self.item = nil
    }
  }
  override func viewWillDisappear(_ animated: Bool) {
    super.viewWillDisappear(animated)
    clearPhoto()
  }
  @objc func purgeAndDismiss() {
    clearPhoto()
    dismiss(animated: false)
  }
  private func clearPhoto() {
    item = nil
    photoSurface.isHidden = true
    if #available(iOS 17.0, *) {
      photoSurface.display.sampleBufferRenderer.flush(removingDisplayedImage: true, completionHandler: nil)
    } else {
      photoSurface.display.flushAndRemoveImage()
    }
  }
}

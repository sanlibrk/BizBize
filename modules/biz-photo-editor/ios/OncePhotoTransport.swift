import UIKit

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

@MainActor
final class OncePhotoViewer: UIViewController {
  private var item: UIImage?
  private let imageView = UIImageView()
  init(_ image: UIImage) {
    item = image
    super.init(nibName: nil, bundle: nil)
    modalPresentationStyle = .fullScreen
  }
  required init?(coder: NSCoder) { nil }
  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = .black
    imageView.image = item
    item = nil
    imageView.contentMode = .scaleAspectFit
    imageView.translatesAutoresizingMaskIntoConstraints = false
    view.addSubview(imageView)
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
      imageView.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
      imageView.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor),
      imageView.topAnchor.constraint(equalTo: close.bottomAnchor),
      imageView.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),
    ])
    NotificationCenter.default.addObserver(self, selector: #selector(purgeAndDismiss), name: UIApplication.willResignActiveNotification, object: nil)
  }
  override func viewWillDisappear(_ animated: Bool) {
    super.viewWillDisappear(animated)
    imageView.image = nil
    item = nil
  }
  @objc func purgeAndDismiss() {
    imageView.image = nil
    item = nil
    dismiss(animated: false)
  }
}

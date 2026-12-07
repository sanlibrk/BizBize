# App Store Connect giriş paketi · Firebase Spark

Hazırlanma tarihi: 2026-12-07. Bu belge kaynak koduna göre hazırlanmış giriş taslağıdır; App Store Connect'e kaydedildiğini, ekran görüntülerinin üretildiğini veya Apple'a başvuru yapıldığını göstermez. Gizli bilgiler bu depoya yazılmaz.

## Uygulama kaydı

| Alan | Giriş / doğrulama |
|---|---|
| Platform | iOS; iPhone; dikey ekran |
| Ad | Biz Bize |
| Birincil dil önerisi | Turkish; mevcut uygulama kaydı varsa onun birincil dilini koruyun |
| Yerelleştirmeler | Turkish, English (U.S.), German |
| Birincil kategori önerisi | Social Networking |
| İkincil kategori önerisi | Lifestyle; isteğe bağlı |
| Fiyat | Ücretsiz; uygulamada abonelik veya uygulama içi satın alma yok |
| Sürüm | Kaynaktaki pazarlama sürümü `0.1.0`; oluşturulan IPA ve App Store sürüm kaydıyla eşleştirin |
| Copyright | `2026 Burak Şanlı`; hak sahibi hesap bilgisiyle doğrulayın |
| Destek URL | https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/SUPPORT_SPARK.md |
| Gizlilik URL | https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/PRIVACY_SPARK.md |
| Pazarlama URL | İsteğe bağlı; ayrı bir site bilinmiyor, boş bırakılabilir |
| Bundle ID | Apple Developer'da kayıtlı gerçek kimlik bekleniyor; `com.example.bizbize` ile oluşturmayın |
| Apple ID / SKU / Team ID | Mevcut App Store Connect ve Apple Developer kaydından alınacak; tahmin edilmeyecek |

Kaydetmeden önce destek ve gizlilik bağlantılarını oturum gerektirmeden açın. Ülke/bölge dağıtımı, Apple sözleşmeleri, AB için trader beyanı ve iletişim adresi hesap sahibinin gerçek bilgileriyle tamamlanır. Kaynak kodu bu bilgileri doğrulamaz.

## Yerelleştirilmiş mağaza alanları

Ad, alt başlık, anahtar kelimeler, tanıtım metni ve açıklama alanlarını [üç dildeki mağaza metinlerinden](APP_STORE_METADATA.md) girin. Bu dosya tek metin kaynağıdır; aynı alanın ayrı taslaklarını karıştırmayın. Oradaki ad/alt başlıklar 30, anahtar kelimeler 100, tanıtım metinleri 170 karakter sınırının altındadır. İlk sürümde “What's New” alanı istenmezse boş bırakılır. English (U.S.) ve German yerelleştirmelerini mevcut ASC kaydının bölgesel dil kodlarıyla eşleştirin.

## Ekran görüntüsü çekim matrisi

Mağaza metni planındaki Sohbet, Anılar ve Konum akışlarını aşağıdaki beş sahneyle gösterebilirsiniz. Her dil için seçilen aynı sahneleri o dil açıkken yerel iOS uygulamasından çekin. Gerçek kullanıcı mesajı, e-posta, davet kodu veya gerçek ev/iş konumu kullanmayın. Kontrollü örnek içerik kullanın; web görünümünü, tasarım çizimini veya üretilmiş bir görseli iOS ekran görüntüsü olarak sunmayın. macOS iOS Simulator'da çalışan uygulama da çekim kaynağı olabilir; bu, fiziksel iPhone testi yapıldığı anlamına gelmez. Linux ortamı iOS Simulator çalıştırmaz.

| Sıra | Çekilecek gerçek uygulama ekranı | Türkçe başlık önerisi | English caption | Deutscher Titel |
|---|---|---|---|---|
| 1 | Eşleşmiş iki kontrollü hesabın sohbeti | İkinize özel sohbet | Your private conversation | Euer privater Chat |
| 2 | Sohbette paylaşılmış görev ve tamamlanma durumu | Birlikte yapacaklarınız | Share everyday tasks | Aufgaben gemeinsam teilen |
| 3 | Farklı tarihlere ait metin notları | Anılarınız tarihleriyle kalsın | Memories with a date | Erinnerungen mit Datum |
| 4 | Anılar içinden isteğe bağlı açılan takvim | İstediğiniz güne dönün | Revisit a special day | Besondere Tage wiederfinden |
| 5 | Konum ekranında paylaşım kapalı / açık kontrolü | Paylaşım senin seçimin | Sharing is your choice | Du entscheidest über die Freigabe |

Apple'ın 2026-12-07 tarihli [ekran görüntüsü koşullarına](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/) göre iPhone için en az bir Dynamic Island (medium display) ekran görüntüsü gerekir. Dikey `1206 × 2622` veya `1179 × 2556` bu grubun kabul edilen boyutlarıdır. App Store Connect'in o gün gösterdiği zorunlu grubu tekrar doğrulayın; gerekiyorsa large display grubuna da gerçek çekim ekleyin. Her boyut grubunda 1–10 PNG/JPEG kabul edilir; alfa kanalı/şeffaflık kullanmayın. Bu uygulamada `supportsTablet=false`; iPad desteği açılmadıkça iPad sahnesi hazırlamayın. Tüm dillerin yüklenen resimlerini, sırasını, boyutlarını ve dilini App Store Connect önizlemesinde kontrol edin.

Ekran görüntüsü dosyaları henüz yoktur. Üretildiğinde `docs/app-store/screenshots/{tr,en-US,de}/` altında sürüm/cihaz bilgisiyle saklayın. Yakalanan uygulamanın commit'ini ve build numarasını kayıt altına alın. Son konum özelliğini sürekli takip veya konum geçmişi gibi göstermeyin; fotoğraf yükleme ve bağımsız Takvim sekmesi göstermeyin.

## App Privacy giriş taslağı

Başlangıç sorusu için **Yes, we collect data from this app**. Kaynaktaki kullanım amacı **App Functionality**, hesapla ilişki **Linked to the user's identity**, reklam amaçlı takip **No** olarak hazırlanır. Veri sağlayıcıların üretim kullanımı ve imzalı paketteki SDK'lar denetlendikten sonra kaydedin. İzinli partner konum paylaşımı Apple'ın reklam amaçlı “Tracking” tanımıyla aynı değildir.

| Veri türü | Kaynaktaki karşılık | Taslak seçim |
|---|---|---|
| Contact Info → Email Address | Firebase Authentication e-postası | Toplanıyor; functionality; linked; tracking yok |
| Identifiers → User ID | Auth UID, çift üyeliği ve içerik sahibi kimliği | Toplanıyor; functionality; linked; tracking yok |
| Location → Precise Location | Kullanıcı seçerse son koordinat, zaman, doğruluk | Toplanıyor; functionality; linked; tracking yok |
| Location → Coarse Location | Kullanıcı yaklaşık konum izni verirse son ölçüm | Toplanıyor; functionality; linked; tracking yok |
| User Content → Emails or Text Messages | Özel sohbet mesajları | Toplanıyor; functionality; linked; tracking yok |
| User Content → Other User Content | Görev ve tarihli anı notları | Toplanıyor; functionality; linked; tracking yok |
| User Content → Customer Support | İçerik bildirimleri ve destek başvuruları | Toplanıyor; functionality; linked; tracking yok |

Kaynakta isim, telefon, fotoğraf yükleme, rehber, ödeme, reklam, Analytics veya Crashlytics entegrasyonu bulunmuyor. Bu alanlar için dağıtılmış SDK/hizmet denetimi tamamlanmadan ek veri türü seçmeyin veya kesin “toplanmıyor” beyanı vermeyin. Firebase, harita sağlayıcıları ve destek e-postası sağlayıcısının IP, günlük ve tanılama verilerini hangi amaçla tuttuğu ayrıca doğrulanacak. [Ayrıntılı veri eşleştirmesi](APP_PRIVACY.md) ve [gizlilik politikası](PRIVACY_SPARK.md) formun son hâliyle uyuşmalıdır.

## Yaş derecelendirmesi giriş taslağı

Apple'ın güncel anketini **App Information → Age Ratings** üzerinden doldurun. Sabit bir `4+`, `13+`, `16+` veya `18+` sonucu tahmin etmeyin; Apple yanıtlar ve bölgesel kurallardan hesaplar. Özel sohbet olması kullanıcı içeriğini ortadan kaldırmaz.

| Anket konusu | Kaynaktan bilinen cevap / kalan iş |
|---|---|
| Messaging and Chat | Var; davet koduyla eşleşmiş iki hesap arasında |
| User-Generated Content | Var; mesajlar, görevler ve metin notları |
| Shared Location | Var; kullanıcı seçerse gerçek kişiye son konum paylaşımı, ön planda veya arka planda, kesin ya da yaklaşık konum |
| Dating and Relationships | Mevcut partneri davetle bağlar; yabancı kişi keşfi veya flört eşleştirmesi yok. Apple'ın güncel alan tanımını okuyarak ilişki odaklı ürün için yanıtlayın; yalnızca yabancı kişi keşfi olmadığı için otomatik “No” işaretlemeyin |
| Content Controls | Temel istemci metin filtresi, bildirme ve partner engelleme var; sunucu tarafından kapsamlı otomatik moderasyon yok. Anketin tanımına göre yalnızca gerçekten sağlanan kontrolleri işaretleyin |
| Parental Controls / Age Assurance | Ebeveyn paneli ve doğrulanmış yaş kontrolü kaynakta yok |
| Unrestricted Web Access | Kaynakta genel amaçlı web tarayıcısı yok; dış gizlilik/destek bağlantıları var |
| Advertising / Paid Random Items / Gambling / Contests | Kaynakta yok |
| Health, Medical or Wellness Advice | Kaynakta yok; konum özelliği acil durum/güvenlik hizmeti değil |
| Şiddet, cinsellik, çıplaklık, küfür, uyuşturucu, korku ve diğer içerik sıklıkları | Uygulamanın sağladığı örnek içerik ile kullanıcı içeriği ve moderasyon politikasına göre işletmeci güncel anket tanımlarını okuyarak yanıtlayacak. Yalnızca temel filtreye dayanarak tümünü “None” işaretlemeyin |
| Kids category / yaş sınırı / yüksek yaşa geçersiz kılma | Çocuklara özel ürün olarak tasarlanmamış; hesap sahibinin hedef yaş ve EULA kararı bekleniyor. “Made for Kids” seçmeyin; gerçek karar varsa ayrıca belgelendirin |

[Apple yaş derecelendirmesi yönergesi](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating/) cevaplara göre küresel ve bölgesel sonuçların değişebileceğini belirtir. `Shared Location` ve `Dating and Relationships`, [Apple sürüm notlarına](https://developer.apple.com/help/app-store-connect/release-notes/) göre 19 Kasım 2026'da eklendi; [güncel alan tanımlarını](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions) kullanın. Son anket cevaplarını ve hesaplanan sonucu yayın kaydına ekleyin.

## İnceleme bilgileri · yalnızca özel alanlara

`Sign-in required` seçin. [İnceleme adımlarını](APP_REVIEW_NOTES.md) App Review Notes alanına girin. Hesaplar üretim Firebase projesinde e-postası doğrulanmış olmalıdır. Kullanıcı hesabını taklit eden parola veya test edilmiş gibi görünen sahte bilgi oluşturmayın.

| Özel App Store Connect alanı | Hazırlanacak bilgi |
|---|---|
| Kullanıcı adı / parola | Doğrulanmış, eşleşmiş inceleme hesabı A; parola yalnızca ASC özel alanında veya onaylı gizli depoda |
| Notes içindeki ikinci hesap | Doğrulanmış partner hesabı B ve erişim bilgileri; yalnızca özel inceleme notlarında |
| Silme testi | Ayrı, tek kullanımlık doğrulanmış hesap C; A/B'yi silmeden akışı deneyebilmek için |
| Contact first/last name, email, phone | İnceleme sorularına yanıt verecek gerçek kişi; telefon dahil eksik bilgiler bekleniyor |
| Safety operation | Sorumlu: Burak Şanlı. Destek: `sanlibrk13@gmail.com`. Kullanıcı günlük kuyruk kontrolü ve 24 saat hedef yanıt süresini doğruladı; Firebase IAM erişimi ve fiilî kuyruk kontrolü ayrıca doğrulanacak |

A/B'nin eşleşmesini ve örnek mesajlarını başvuru öncesinde kontrol edin. Engelleme testi ortak alanı kapatır; inceleme süresince gerektiğinde test eşleşmesini yenileyebilecek sorumlu hazır bulunmalıdır. E-posta doğrulaması veya davet kodu beklemeyi Apple'a bırakmayın. Konumu başlangıçta kapalı tutun. Geçerli hesapları ve Firebase hizmetlerini inceleme boyunca koruyun.

## İmzalı IPA denetimi

İndirilen **production App Store IPA** üzerinden aşağıdaki kanıtları kaydedin; yerel prebuild çıktısını imzalı paket kanıtı olarak kullanmayın.

- EAS build ID/URL, kaynak commit'i, SDK/Xcode sürümü, SHA-256, `CFBundleIdentifier`, `CFBundleShortVersionString`, `CFBundleVersion`; ASC uygulamasıyla aynı kimlik/sürüm.
- Gömülü provisioning profile ve imza: App Store dağıtımı, doğru Team ID ve application identifier, `get-task-allow=false`; Apple'ın yükleme doğrulamasını da takip edin.
- Ana `Info.plist`: yalnızca gerekli konum açıklamaları, `UIBackgroundModes=location`, desteklenen yön/iPhone aygıt ailesi; kamera, fotoğraf kitaplığı ve mikrofon izin açıklamaları yok.
- `tr.lproj`, `en.lproj`, `de.lproj` içindeki `InfoPlist.strings`: her iki konum açıklaması ve uygulama adı mevcut; metinler gerçek Spark özellikleriyle aynı. Konum izni anı notuna yer ekleme gibi bulunmayan bir özelliği vaat etmemeli.
- Uygulamanın `PrivacyInfo.xcprivacy` dosyası: `NSPrivacyTracking=false`, takip alanları boş, UserDefaults için `CA92.1`. Tüm gömülü SDK/bundle manifestlerini de listeleyin; required-reason API gerekçelerini ve Apple'ın gerekli SDK imzalarını kontrol edin. SDK dosyaları eksikse nedenini çözmeden formu tamamlanmış saymayın.
- Export compliance: standart TLS/işletim sistemi şifrelemesiyle `ITSAppUsesNonExemptEncryption=false` uyumunu son bağımlılıklarla doğrulayın; soruları actual binary'ye göre yanıtlayın.
- App Store Connect işlem sonucu, eksik manifest/SDK/izin uyarıları, build'in seçilebilir hâle gelmesi. Kaynak manifesti veya EAS build başarısı tek başına Apple doğrulaması değildir.

Fiziksel iPhone testi kullanıcı tercihiyle atlanıyor. Arka plan konumu, gerçek izin diyalogları, pil/askıya alınma ve cihaza özgü davranış bu tercihle doğrulanmış sayılmaz; sonuçları yayın kaydında açık tutun.

## Başvuru sırası ve kayıt

1. Gerçek Expo/EAS projesini, üretim ortamını, kayıtlı bundle ID'yi, Apple Team/imzalama yetkisini ve ASC uygulama kimliğini doğrulayın. Spark planını koruyun; faturalandırma yükseltmeyin. Firebase istemci yapılandırması, Auth e-posta/şifre, doğrulama/sıfırlama akışı, Spark kuralları/indeksleri, IAM ve üretimde kontrollü iki hesapla akışlar doğrulanır. Üçüncü hesabın ortak içeriğe erişimi reddedilmelidir.
2. Kontrolleri ve imzalı production build'i [yayın kontrol listesindeki](RELEASE_CHECKLIST.md) komutlarla çalıştırın. IPA denetimini bitirin. Başvuru öncesi fiziksel iPhone testi yapılmadığını kaydedin.
3. Üç dilin mağaza alanlarını ve gerçek iOS ekran görüntülerini girin. App Privacy, yaş anketi, şifreleme, içerik hakları, fiyat/ülkeler ve özel inceleme bilgilerini tamamlayın. Burak Şanlı'nın günlük `sparkReports` kontrolünü, 24 saat hedef yanıt süresini ve kuyruk erişimini doğrulayın.
4. Doğrulanmış IPA'yı EAS Submit ile yükleyin. Yükleme başarıyla bitse bile Apple'ın işleme durumunu ve uyarılarını kontrol edin. `eas submit`, App Review başvurusu değildir.
5. App Store sürümünde doğru build'i seçin. Eksik alanları giderin, **Add for Review** ve ardından mevcut arayüzdeki **Submit to App Review** adımını tamamlayın. Kullanıcı bu gönderimi istemiştir; gerçek engel yoksa ayrıca genel bir onay akışı icat etmeyin.
6. ASC sürüm/build kimliği, gönderim tarihi ve görünen inceleme durumunu kaydedin. Apple onayı ve mağaza erişimi ayrı sonuçlardır; App Review'a gönderildiğini yalnızca ASC doğruluyorsa belirtin.

Henüz doğrulanmamış hesap/üretim erişimleri, ekran görüntüleri ve inceleme hesapları eksik kabul edilir. Bu belgenin hazırlanması hiçbirini tamamlanmış işaretlemez.

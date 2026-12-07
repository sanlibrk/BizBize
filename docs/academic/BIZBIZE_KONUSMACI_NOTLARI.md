# BizBize Hasbihal · Konuşmacı notları

**Burak Şanlı · Mobil Uygulama Geliştirme**  
**Sürüm kesiti:** iOS 0.1.0 (2); 7 Aralık 2026’da App Review kuyruğuna girdi.

[Sunum PDF’si](BizBize_Sinif_Sunumu.pdf) · [Akademik rapor](BIZBIZE_AKADEMIK_RAPOR.md)

> Önerilen akış: 12–15 dakika anlatım, 3–5 dakika soru. Fiziksel iPhone videosu ya da Apple onayı varmış gibi sunmayın.

## 01. BizBize Hasbihal

**İki kişilik özel mobil iletişim alanı · Mobil Uygulama Geliştirme**

- Burak Şanlı | Ürün tasarımı, uygulama mimarisi, güvenlik ve App Store süreci
- Vaka: iOS 0.1.0 · Derleme 2 · 7 Aralık 2026 tarihinde App Review’a gönderildi
- Hedef: Bir fikrin test edilebilir bir ürüne ve denetlenebilir bir mağaza başvurusuna dönüşümünü göstermek

**Anlatım notu:** Bu vaka mağaza gönderiminin tamamlandığını gösterir. Mağazada kullanılabilirlik, Apple kararı ve manuel yayın birbirinden ayrıdır.

## 02. Problem tanımı ve araştırma sorusu

**Neden ayrı bir mobil alan?**

- Genel mesajlaşma araçları çok amaçlıdır; ürün iki kişinin iletişim, ortak görev ve tarihli anı ihtiyacını tek akışta toplar.
- Tasarım sorusu: Özel içeriği yalnız ilişkili kişilere açan, konumda açık rıza isteyen bir deneyim Spark’ın ücretsiz sınırlarıyla kurulabilir mi?
- Kabul ölçütleri: eşleşen iki kişi örnek içeriği görür; üçüncü kişi erişemez; konum rızası sonradan geri çekilebilir.

**Anlatım notu:** Yöntem bir mühendislik vaka çalışmasıdır: kaynak incelemesi, tekrarlanabilir senaryolar ve platform kayıtları bir arada değerlendirilir; kullanıcı çalışması yapılmış sayılmaz.

## 03. Kapsam ve ürün gereksinimleri

**Kritik akışları ayırma**

- Kayıt, e-posta doğrulama, parola sıfırlama, davet, eşleşme ve hesap silme.
- Özel sohbet, görev göndermek ve tamamlamak, tarihli anı notları ve isteğe bağlı takvim.
- Konum: isteğe bağlı son ölçüm; arka plan izni ayrı; paylaşımı durdurma.
- Kapsam dışı: herkese açık akış, fotoğraf yükleme, reklam, abonelik ve bu teslimde Android mağaza yayını.

**Anlatım notu:** 

## 04. Tasarım evrimi

**Maliyet, güvenlik ve deneyim birlikte ele alındı**

- Önceki sürümler ayrı depolama ve sunucu işlevleri içerebiliyordu; bunlar Spark yayın profilinin parçası değildir.
- Fotoğraflı albüm yerine gün bazlı metin notu; takvim ancak istenince gösteriliyor.
- Katalog görünümünden sohbet öncelikli gezinmeye geçildi; Konum ve Anılar bir adım uzağa alındı.
- Görsel: Eski yaklaşım → ürün kısıtları → güncel iPhone kapsamı; kronoloji kaynak kayıtlarıyla sınırlıdır.

**Anlatım notu:** 

## 05. Sistem mimarisi

**İstemci ve yönetilen hizmetler arasındaki sınır**

- İstemci: React Native + Expo, TypeScript, Expo Router; ortak ekranlar ve platforma özgü izinler.
- Kimlik: Firebase Authentication e-posta/şifre; erişim için doğrulama ve UID.
- Veri: Cloud Firestore koleksiyonları ve kural düzeyinde erişim denetimi; ayrı ürün sunucusu yok.
- Görsel: iPhone → Expo/RN → Auth ve Firestore; harita ve izinler ayrı platform dalında.

**Anlatım notu:** Expo’nun hedefi çapraz platform kod organizasyonu, EAS’in rolü iOS bulut derlemesidir. Firebase Auth kimlik, Firestore veri ve yetki katmanıdır.

## 06. Kod organizasyonu ve teknoloji seçimi

**Yeniden üretilebilir kaynak yapısı**

- `src/app/` rota; `src/screens/` ve `src/components/` ekran/ortak bileşen; `src/features/daily-memories/` takvim ve not.
- `src/i18n/` uygulama metni; `locales/` işletim sistemi izin metni; `firebase/` kurallar ve indeksler.
- `scripts/`, `tests/`, `docs/` doğrulama ve belgelendirme. Kaynak sürüm `104543f`; yayın günlüğü sonrası ayrı belge commit’leri.
- Yayın dalı sabitlenirken eski yollar korundu; depoda var olan eski bağımlılıkların Spark ürününde çalıştığı varsayılmaz.

**Anlatım notu:** 

## 07. Kullanıcı yolculuğu ve durum modeli

**Kimlik → eşleşme → üç özel alan**

- Karşılama: hesap akışları ya da hesap istemeyen yerel önizleme.
- Doğrulanmış hesap davet üretir veya mevcut daveti girer; doğrulanmamış hesap özel içeriğe geçmez.
- Davet `pending`; ikinci hesap eşleşmeyi tamamladığında `active`; uygulama Sohbet’e açılır.
- Görsel: durum makinesi ve başarısız adımlar; parola sıfırlama ile hesap silmeyi ayrı dallar olarak göster.

**Anlatım notu:** Hesapsız önizleme ekranı canlı Firebase’e gerçek kullanıcı mesajı yazmadan arayüzün gösterilmesine elverişlidir.

## 08. Firestore modeli

**Belge ve alt koleksiyonların sorumluluğu**

- `sparkUsers`: hesabın eşleşme referansı; `sparkPairs`: üyeler ve eşleşme durumu.
- Eşleşme altındaki mesaj, tarihli not, paylaşım rızası ve son konum belgeleri.
- `sparkReports` ve `sparkBlocks`: bildirim ve engel işlemleri; herkese açık veri alanı değildir.
- Görsel: kavramsal veri modeli; ilişki üyeliğini güven sınırı olarak renklendir.

**Anlatım notu:** Şema kavramsaldır. Güvenlik kararlarının yetkili kaynağı firebase/firestore.spark.rules; gizli anahtar, gerçek iletişim veya konum değerleri sunumda yoktur.

## 09. Güvenlik kuralları

**Arayüz kısıtı tek başına güvenlik değildir**

- Firestore kuralları doğrulanmış e-postayı ve hesabın UID’sini kontrol eder; etkin eşleşmede üyelik aranır.
- Süresi dolmamış tam davet koduna yönelik özel okuma, eşleşmiş sohbet içeriğini veya listeleme iznini açmaz.
- Günlük notlarda alan, sahiplik ve uzunluk biçimi doğrulanır; eşleşme ve kullanıcı referansı atomik işlem sonrası tutarlılıkla sınanır.
- Tasarım sınırı: özel erişim yetkilendirmesi uçtan uca şifreleme iddiası değildir.

**Anlatım notu:** Kimlik doğrulama ve yetkilendirme farklıdır. Bir kullanıcının e-posta doğrulaması tek başına başka bir eşleşmeyi okumasına izin vermez.

## 10. Konum, rıza ve iptal

**Kontrolün kullanıcıda olması**

- Konum paylaşımı varsayılan kapalı; uygulama ön ve arka plan seçeneklerini ayrı değerlendirir.
- Yalnız etkin eşleşmedeki partner izinli son ölçümü görür; canlı izleme geçmişi sunulmaz.
- Durdurma son sunucu ölçümünün kaldırılmasını hedefler; ağ/kota hatasında başarı ancak onayla gösterilir.
- Fiziksel cihazdaki GPS, izin diyalogları ve arka plan davranışı App Review derlemesi için doğrulanmış sayılmaz.

**Anlatım notu:** 

## 11. Spark maliyet modeli

**Ölçek sınırı bir tasarım girdisi**

- Üretim profili Authentication ve Firestore kullanır; fotoğraf, Cloud Functions, Firebase Storage ve ücretli faturalandırmaya dayanmıyor.
- Güncel sorgu kapsamı: son 120 mesaj ve son 200 not; daha eski veriler için sayfalama yok.
- Kota hatasında yazma aralığı uygulanır ve gönderilmemiş içerik korunur. Uygulama kapasite satın almaz.
- Ölçüm sınırı: Bu sayılar ürün limitidir; gerçek trafik performans benchmark’ı değildir.

**Anlatım notu:** 

## 12. Yerelleştirme

**Bir dil seçeneği, üç ayrı teslim katmanı**

- Türkçe, İngilizce ve Almanca arayüz; dil cihazda saklanır ve diğer hesabın tercihini değiştirmez.
- iOS `InfoPlist.strings` konum gerekçeleri; işletim sistemi dili uygulama seçiminden ayrıdır.
- App Store açıklaması, anahtar kelime, alt başlık, gizlilik bağlantısı ve ekran görüntüsü dil bazlı hazırlanır.
- Örnek mesaj ve kullanıcı verisi tercüme edilmez; mağaza görsellerinde Türkçe örnek içerik yabancı dillerde de değiştirilmeden görünür.

**Anlatım notu:** İngilizce ve Almanca görsellerdeki Türkçe sohbet içeriği demo verisidir, yerelleştirme hatası değildir. Başlıklar, alt menü, işlem metni ve tarihler dili takip eder.

## 13. Gizlilik beyanı

**Kaynak, ikili paket ve mağaza formunu ayrı inceleme**

- Uygulama işlevi için e-posta, UID, konum, özel mesajlar, görev/not ve destek içeriği beyan edildi.
- Sağlayıcı günlükleri (ör. Auth IP ve kullanıcı aracısı) nedeniyle ek veri alanı da dikkate alındı; reklam takibi yok.
- `PrivacyInfo.xcprivacy` native bildirimdir; App Store Connect App Privacy formunun yerine geçmez.
- Konum izninin isteğe bağlı olması veri akışını beyan dışı bırakmaz; kullanıcı içeriği herkese açık değildir.

**Anlatım notu:** 

## 14. Güven ve moderasyon işletimi

**Otomatik test ile insan sürecini ayırma**

- Uygulama içinden içerik bildirimi, partneri engelleme ve hesap silme erişimi.
- Kaynakta temel metin filtresi; her zararlı içeriği yakaladığı iddia edilemez.
- Günlük manuel kuyruk kontrolü ve 24 saat yanıt hedefi belgelendi; otomatik bildirim yok.
- Geliştirme metrikleri ile gerçek yanıt süresini karıştırmamak gerekir.

**Anlatım notu:** 

## 15. Doğrulama metodolojisi

**Dört ayrı kanıt katmanı**

- Statik: lint ve `tsc --noEmit`; sürüme yönelik testler ve native yapılandırma kontrolü.
- Emülatör: sentetik çoklu hesaplar, kural ve gizlilik senaryoları; gerçek üretim değildir.
- Üretim: geçici hesap oluşturma/giriş/silme; kimliksiz Firestore isteği 403; kontrollü iki hesapta eşleşme/mesaj.
- Sürüm: JS export, native paket, simülatör akışı ve Apple durumu ayrı ayrı raporlanır.

**Anlatım notu:** Ölçme birimi: test senaryosu, beklenen sonuç, gözlenen sonuç, ortam ve kaynak commit. 403 yalnız anonim erişim örneğinin gösterilmesidir.

## 16. Sonuçlar ve kanıt sınırları

**Sayısal sonuçları bağlamıyla okuma**

- Tarihsel yerel koşuda 15 test geçti, emülatör gerektiren 2 test atlandı; ayrı Spark kural senaryosu geçti.
- Yayın testleri 7/7; iOS JS dışa aktarımında 3421 modül; bu imzalı IPA değildir.
- Canlı Auth ve eşleşmiş iki hesap örnek akışı doğrulandı; bütün üretim güvenliği bu testlerden türetilemez.
- Fiziksel test ve kullanıcı yük testi sonucuna ait yeterli kanıt yok; geliştirme aşaması ve sorular ayrı belgelenir.

**Anlatım notu:** 15 + 2 ile 7 sürüm testi farklı test komutlarının çıktılarıdır; birleştirip toplam test sayısı veya yüzde başarı iddia edilmemelidir.

## 17. iOS üretim derlemesi

**Kaynak commit’ten imzalı IPA’ya**

- Gerçek `com.sanlibrk.bizbize` bundle kimliği, EAS proje bağlantısı ve Firebase production yapılandırması eşleştirildi.
- `104543f` kaynağından pazarlama sürümü `0.1.0`, Apple derleme numarası `2` üretildi.
- Dağıtım sertifikası ile yalnız uygulamaya ait App Store provisioning profili eşleştirildi.
- İmzalı pakette bundle/ekip, SDK, izin metinleri ve gizlilik bildirimi incelendi; anahtar ve parolalar depoda yer almaz.

**Anlatım notu:** Dağıtım sertifikası ile App Store profili imzalamaya, API anahtarı App Store Connect aktarımına hizmet eder; birbirine karıştırılmamalıdır.

## 18. App Store Connect hazırlığı

**Ürün kaydı ve metadata**

- Cihazdaki Biz Bize adından farklı olarak kullanıcının onayladığı mağaza adı **BizBize Hasbihal** kaydedildi.
- Ücretsiz fiyat, Sosyal Ağ kategorisi, anketle hesaplanan 18+ derece, manuel yayın.
- Üç mağaza dili, gizlilik ve destek bağlantıları, içerik hakları ve iki kontrollü inceleme hesabı.
- Çin ana karası hariç; seçili 174 bölge, hukuki uygunluk veya bugün indirilebilirlik anlamına gelmez.

**Anlatım notu:** Değerlendirme hesapları sentetiktir ve yalnız özel App Store Connect inceleme alanında paylaşılmıştır. 18+ Apple anketinin verdiği derecedir; sayısal araştırma sonucu değildir.

## 19. Gönderim işlemleri ve yetki

**Yükleme ile incelemeye gönderme aynı adım değil**

- EAS Submit, imzalı IPA’yı Apple’a aktardı; bir defalık API yükleme anahtarı iş sonrasında iptal edildi.
- Apple işlemesi tamamlanınca build 2 sürüme bağlandı. `Add for Review` eksik ekran görüntüsünü belirledi.
- Mağaza görselleri ve zorunlu alanlardan sonra `Add for Review` → `Submit for Review`.
- Görsel: Build → Upload → Processing → Build Attach → Review Queue → Review → Manual Release.

**Anlatım notu:** Düzeltme gerektiğinde önce nedenin kanıtı ve etkilenen sürüm kaydedilir; yeni ikili paket veya metadata değişikliği gerekip gerekmediği belirlenir.

## 20. iPhone ekran çekimi ve sorun çözümü

**Sahte tasarım yerine gerçek native çalışma**

- GitHub Actions macOS, iPhone 17 Pro simülatörü, Maestro ile yerel örnek akış ve `simctl io` ile görüntü alma.
- İlk denemelerde Xcode parametresi, simülatör ayarı, zaman aşımı ve Maestro çıktı yolu engelleri ayrıştırıldı.
- Nihai çalışmada 1206 × 2622 JPEG, üç arayüz dilinde ayrı dosya; Apple Dynamic Island orta ekran yuvası.
- Bu, fiziksel cihaz testi veya gerçek konum kanıtı değildir. [CI çalışması] görseli belgenin kanıt izine bağlar.

**Anlatım notu:** Ekran görüntülerinde gerçek uygulama, sentetik içerik ve orijinal boyut korunur. Ham görseller simülatör çıktısıdır; fiziksel cihaz iddiası yok.

## 21. Son durum, açıklar ve gelecek çalışma

**Başvuru tamamlandı; yayın kararı ayrı**

- 7 Aralık 2026 tarihinde Apple `Waiting for Review` ve `1 Item Submitted` verdi; yayımlandığı iddia edilmiyor.
- TestFlight iç daveti ile fiziksel kurulum ayrı: davet teslimi ve iPhone kurulumu bu sürüm için doğrulanmadı.
- Sonraki işler: fiziksel izin/konum testi, ölçülebilir yük ve kota ölçümü, moderasyon işletimini sınama, gerekirse Apple düzeltmesini belgeli sürümle ele alma.
- Yeni mağaza durumu yalnız Apple hesabı/e-postası doğrulanınca güncellenir.

**Anlatım notu:** Durum tarih anlık görüntüsüdür. Sonraki Apple inceleme sonucunu belge sonradan güncelleyebilir; mevcut cümle kesin onay sözü değildir.

## 22. Sınıf demosu ve kaynaklar

**Bir kullanım senaryosu ve kanıta geri dönüş**

- Demo: Dil seç → kayıt gerektirmeyen örnek dünyayı aç → Sohbet ve görev → Anılar ve takvim → Konum izin kontrolü.
- Canlı hesap, gerçek mesaj, adres veya GPS’i sınıfta göstermeyin; demo simülasyonunu üretim testinden ayırın.
- Birincil kaynaklar: GitHub yayın dalı, `RELEASE_PROGRESS_2026-12-07.md`, iOS Actions çekimi; Apple, Expo ve Firebase resmi belgeleri.
- Tartışma: Konumda mahremiyet, ücretsiz sınırda ürün seçimi ve gerçek cihazla simülatör kanıtı arasındaki fark.

**Anlatım notu:** Önerilen demo: iki dakikada önizleme ve sekmeler, iki dakikada veri akışı ve erişim kuralları, son bir dakikada dağıtım kanıtları.

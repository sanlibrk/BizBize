# BizBize Hasbihal: Bir çift uygulamasının tasarımı, doğrulanması ve App Store başvurusu

**Mobil Uygulama Geliştirme · Akademik Proje Raporu**  
**Hazırlayan:** Burak Şanlı  
**Rapor tarihi:** 7 Aralık 2026  
**İncelenen sürüm:** iOS 0.1.0, derleme 2 · kaynak commit: **104543f**  
**Durum:** Apple incelemesine gönderildi; son doğrulanan durum **Waiting for Review**. Uygulama henüz App Store’da yayımlanmadı.

## Öz

BizBize Hasbihal, iki kişinin davet koduyla eşleşerek özel sohbet, ortak görev, tarihli metin anıları ve isteğe bağlı son konum paylaşımı kullanabildiği bir mobil uygulamadır. Çalışma üç hedefi birlikte ele alır: ortak alanı yalnızca yetkili katılımcılara açık tutmak, iOS pilotunu ücretli bulut bileşenleri olmadan işletmek ve mağaza başvurusunu kaynak sürümünden Apple durumuna kadar izlenebilir kılmak. Expo, React Native, TypeScript ve Expo Router istemciyi; Firebase Authentication ve Cloud Firestore kimlik ile kalıcı veri katmanını oluşturur. Temel tasarım kararları fotoğraf yüklemenin kapsamdan çıkarılması, konum geçmişi yerine son ölçümün tutulması, hesap ile çift üyeliğinin ayrı denetlenmesi ve iOS izinlerinin üç dilde paketlenmesidir. Değerlendirme statik kontrol, otomatik test, Firestore emülatörü, sınırlı canlı servis denemeleri ve iPhone simülatöründe gerçek uygulama akışından alınan ekran görüntülerinden oluşur. İmzalı paket ve ürün sayfası Apple’a iletilmiştir; mağaza onayı, fiilî yayın ve fiziksel cihaz doğrulaması bu sonuçtan ayrıdır.

**Anahtar kelimeler:** mobil uygulama, React Native, Expo, Firebase Spark, erişim denetimi, mahremiyet, App Store Connect.

## 1. Problem, hedef ve kapsam

Çalışmanın çıkış noktası, iki kişinin konuşmalarını, yapılacak işlerini, belirli bir güne ait notlarını ve gerektiğinde son konum paylaşımını genel bir sosyal ağ yerine sadece kendilerine ayrılmış bir alanda yönetebilmesidir. Başka hesapları keşfetmek, kamusal profil, herkese açık akış ve kamusal sohbet kapsam dışıdır. Ürün yeni kişilerle tanışmak isteyenlerden çok birbirini bilen ve özel bir iletişim alanı açmak isteyen iki kişiyi hedefler. Ürün adı cihazda **Biz Bize**, App Store kaydında **BizBize Hasbihal** olarak ayrışır.

Araştırma sorusu şudur: *Bir çiftin paylaştığı içerikleri üyelik ve rıza koşullarına bağlayan iOS uygulaması, ücretsiz servis sınırları içinde üretilebilir ve hangi kanıtla mağaza incelemesine hazırlanabilir?* Bu çalışma nicel bir kullanıcı memnuniyeti deneyi değil, bir yazılım tasarım ve doğrulama vakasıdır. Yetki kurala karşı testle, derlenebilirlik kurulum ve çıktı kayıtlarıyla, mağaza süreci ise dış sistemin durum geçişleriyle değerlendirilmiştir. Ölçülmeyen kullanım, gecikme, ölçek, pil ömrü veya kabul oranı hakkında sonuç iddia edilmez.

| Gereksinim | Tasarım karşılığı | Başarı ölçütü |
|---|---|---|
| Özel ortak alan | Doğrulanmış e-posta, aktif çift üyeliği ve Firestore kuralları | Üye erişir; yabancı ve doğrulanmamış hesap erişemez. |
| Sohbet ve görev | Mesajlar, görev oluşturma ve tamamlanma | Çift üyesi aynı kayıtları görür; görev değişimi kural sınırındadır. |
| Tarihli anılar | Metin notları, gün seçimi ve isteğe bağlı takvim | Tarih korunur; düzenleme ve silme yazarla sınırlıdır. |
| Konum rızası | Son ölçüm ve ayrı ön/arka plan seçimi | Paylaşım kapalı başlar; kapatma son sunucu kaydını kaldırır. |
| Kullanıcı güvenliği | Bildirme, engelleme, ayrılma ve hesap silme | Olağan kullanıcı raporları okuyamaz; engelleme yeniden eşleşmeyi önler. |
| Maliyet disiplini | Spark üzerinde Auth ve Firestore; fotoğraf yok | Ücretli kapasite açılmaz; kota hatası görünür olur. |
| Yerelleştirme | Arayüz, iOS izinleri ve mağazada üç dil | Her katman kendi doğrulama yöntemiyle incelenir. |

## 2. Geliştirme yöntemi ve ürün kararları

İlk adım ortak alanın kişi ve ilişki sınırını belirlemekti. Kayıt, doğrulama ve davet akışı kurulduktan sonra eşleşme sonrası ilk ekran **Sohbet** seçildi. **Konum** ve **Anılar** alt menüde korunarak ürünün açılışta yalnızca bir harita ya da albüm gibi algılanması önlendi. Anılar varsayılan olarak not listesi sunar; takvim kullanıcı istediğinde açılır. Hesapsız örnek dünya, arayüzü değerlendirmek ve gerçek kullanıcı verisi olmadan mağaza görüntüsü almak için canlı veriden ayrıldı.

Önceki Firebase tasarımının fotoğraf, Storage ve Cloud Functions bileşenleri depoda izlenebilir. Ücretsiz Spark hedefi seçilince iPhone pilotu yeni bir ürün profiline taşındı. Üretim yolu Authentication ve Firestore ile sınırlandı; fotoğraf yükleme ve fotoğraf moderasyonu kapsam dışında bırakıldı. Tarihsel veri yollarını topluca silmek yerine yeni Spark koleksiyonları kullanıldı. Kendi sunucusunu işletme alternatifi bu sürümün seçimi değildir; önceki backend ve diğer dallardaki işlevler iOS mağaza paketinin çalışır özelliği gibi gösterilmez.

Bu kararların ödünleşimi işlev genişliği ile işletim yükü arasındadır. Fotoğrafın kaldırılması depolama ve moderasyonu sadeleştirir; görsel anı kullanımını azaltır. Cloud Functions kullanılmadığında güvenli erişimin yalnız arayüz kontrollerine emanet edilmemesi gerekir. Kimlik, üyelik, yazma biçimi ve bazı durum geçişleri Firestore kurallarında zorlanır. Uygulamadaki metin filtresi ilk savunma hattıdır; erişim denetimini veya insan moderasyonunu ikame etmez.

## 3. Mimari ve araçların işlevi

Sürümün kaynak bağımlılıkları Expo SDK 58, React 19.3, React Native 0.88.1, TypeScript 6.0 ve Firebase JavaScript SDK 12.19.0 kullanır. Expo Router dosya tabanlı gezinmeyi düzenler. Firebase Auth e-posta ve parola kimliğini, Firestore özel ortak alan ile kural uygulamasını sağlar. React Native Maps yerel harita görünümünü; Expo Location ve Expo TaskManager konum ölçümü/arka plan görevini; SecureStore yerel kimlik kalıcılığını karşılar. AsyncStorage dil tercihi ve konum görevinin teknik bağlamını saklayabilir; yönetici kimliği veya servis anahtarı yerine geçmez.

| Katman | Bileşen ve sorumluluk |
|---|---|
| Arayüz/rotalar | src/app, src/screens, src/components: karşılama, alt sekmeler ve işlev ekranları. |
| Uygulama durumu | Sağlayıcılar kimlik, ortak alan, dil, hata ve örnek dünya bağlamlarını taşır. |
| Servis işlemleri | src/lib/auth.ts, sparkNotes.ts ve location.ts: Auth, eşleşme, sohbet, anılar, konum ve hesap işlemleri. |
| Veri/güvenlik | src/lib/firebase.ts, firebase.spark.json ve firebase/firestore.spark.rules: ortam seçimi, veri ve istemci yetkileri. |
| Native/dağıtım | app.json, app.config.js, locales ve eas.json: uygulama kimliği, izinler, gizlilik manifesti ve derleme profilleri. |
| Doğrulama | scripts, tests, .github/workflows ve docs: statik kontrol, emülatör, iOS çekimi ve yayın kanıtları. |

**Veri yolu:** Arayüz olayı, uygulama işlemini başlatır; Firebase Auth kullanıcı kimliğini sağlar; Firestore isteğin yetkisini kuralla değerlendirir; izinli yanıt veya hata arayüze döner. Önizleme gerçek hesap ve GPS gerektirmez. Canlı sürüm, kullanıcıların yazdığı içerikleri ve paylaşım açıkken son konumu gerçek Firebase hizmetlerine yönlendirir.

**Kimlik kalıcılığı:** Native ortamda Firebase Auth kalıcılığı SecureStore uyarlamasını kullanır. Uzun değerler lokalde parçalara ayrılır; erişim seçeneği AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY’dır. Web kalıcılığı ayrı çalışır. Bu uygulamanın yerel kimlik saklama yöntemidir; sohbetin uçtan uca şifreli olduğunu göstermez.

**Ortam ayrımı:** Uygulama önizleme, emülatör veya canlı bulut arasında yapılandırmayla geçer. EXPO_PUBLIC_FIREBASE_PRODUCT=spark-notes, iPhone pilotunu seçer. EAS production ortamına Firebase Web istemci yapılandırmasının dört alanı, ürün seçimi ve emülatör bayrağı yazıldı. Üretimde emülatör kapalıdır. İstemci yapılandırması yönetici kimliği değildir; erişimin sınırı Auth ve Firestore kurallarıyla sağlanır. İmza özel anahtarı, erişim belirteci, servis hesabı ve inceleme parolaları rapora veya GitHub’a yazılmaz.

## 4. Veri modeli ve erişim kontrolü

| Birim | Veri ve yaşam döngüsü |
|---|---|
| sparkUsers/{uid} | Kullanıcının özel çift bağlantısı; olağan erişim yalnız hesap sahibine açıktır. |
| sparkPairs/{pairId} | Üyeler, davetin geçerliliği ve pending/active/closed durumu. |
| sparkPairs/{pairId}/messages | Yazar, tür, metin, oluşturulma ve görev tamamlanma bilgisi. |
| sparkPairs/{pairId}/notes | Yazar, gün, metin ve oluşturma/güncelleme zamanları. |
| sparkPairs/{pairId}/consents ile locations | Rıza ve rıza sürümü; kişi başına tek son konum belgesi. |
| sparkBlocks/{uid}/accounts/{other} | Yeniden eşleşmeyi önleyen engelleme ilişkisi. |
| sparkReports/{id} | Bildirilen içerik, gerekçe ve ilişkili kimlikler; istemciye açık bir liste değildir. |

### 4.1. Kayıt, doğrulama ve davet

Kayıt Auth kullanıcısını oluşturur ve doğrulama e-postası başlatır. Uygulama doğrulamadan sonra hesabı tekrar yükler, kimlik belirtecini zorla yeniler; Firestore kuralı email_verified durumunu arayüzden bağımsız kontrol eder. Şifre yenileme Firebase’in e-posta eylemini kullanır. Uygulama bizbize://auth şemasıyla doğrulama ve sıfırlama eylemlerini yönlendirebilir. Geçersiz veya süresi dolan işlem bağlantısı hata durumudur; e-posta şablonlarının ve dış işlem sayfalarının dili üretim ortamında ayrıca incelenmelidir.

Davet için Expo Crypto ile altı rastgele bayt üretilir ve 12 onaltılık karaktere dönüştürülür. Hedef süre yaklaşık 24 saattir; kaynakta 15 saniye güvenlik payı ayrılmıştır. Daveti kabul eden kişiyle üyelik değişikliği Firestore işlemi içinde yazılır. Süresi dolmamış bekleyen daveti okumak ile aktif çift içeriğini okumak aynı yetki değildir. Üçüncü bir hesabın kendi profilindeki bağlantı alanını değiştirmesi aktif çift üyeliğini sağlamaz. Çift alanı kapanırsa ortak erişim kesilir; yazarın kendi içeriğini temizleme durumu ayrı kuralla korunur.

### 4.2. Mesaj, görev ve anılar

Mesaj ve görev şeması tanımlı alanlarla sınırlıdır. Kurallar yazarı, aktif üyeliği, veri türü ve biçimini denetler. Açık görevde tamamlanma bilgisine verilen yazma yetkisi, tüm mesajları değiştirme yetkisi değildir. Tarihli anıdaki gün, konum kaydı değildir; notun sahibi düzenleyebilir veya silebilir, aktif çift üyesi okuyabilir. Dinleyiciler son 120 mesaj ve 200 anı notuyla sınırlanır. Bu sayılar toplam depolama veya saklama süresi değil, sorgu sonuç sınırıdır; daha eski veriler için sayfalama bu pilotta yoktur.

### 4.3. Konum rızası ve durdurma

Paylaşım varsayılan olarak kapalıdır. Ön plan paylaşımına geçmeden önce işletim sistemi izni ve gerçek ölçüm gerekir. Rıza açıldığında bir sürüm belirteci üretilir; yeni ölçümler bu belirteçle yazılır. Ön plan izleyicisi ve arka plan görevi ayrıdır. Arka plan izin verilmezse ön plan koşulları karşılandığı sürece ön plan kullanımı kalabilir. Durdurma, yerel bağlam/izleyiciyi kapatıp sunucuda son konum belgesini kaldırır. Firestore kurallarındaki işlem sonrasına bakış ve rıza sürümü, eski bir konum geri çağrısının paylaşımı tekrar açmasını engellemek için tasarlanmıştır. Bağlantı kesilirse başarılı kapatma onayı gelmeden arayüz sunucu kaydının silindiğini iddia etmez. Konum geçmişi tutulmaz.

### 4.4. İçerik güvenliği ve hesap silme

İstemcide temel metin filtresi, içerik bildirimi, engelleme, çift alanını kapatma ve hesap silme bulunur. Metin filtresi tüm dilleri ve bağlamları kapsayan bir sunucu mekanizması değildir. Bildirimin kaynak içerikle eşleşmesi kuralla denetlenir; konum rapora kopyalanmaz. Rapor kuyruğu olağan istemcilere okunabilir değildir. İşletim planı yetkili sorumlunun kuyruğu günlük elle kontrol etmesi ve 24 saatlik yanıt hedefidir; otomatik bildirim ve ölçülmüş hizmet seviyesi yoktur. Hesap silme Auth hesabı ve özel profil ile son eşleşmedeki kendi içeriklerini kapsar. Karşı tarafın her içeriğinin, tüm eski alanların veya sağlayıcı güvenlik günlüklerinin anında silindiği söylenemez.

Erişim kontrolü uçtan uca şifreleme değildir. Yetkili operatör bildirilen içeriği inceleyebilir. Firebase Auth, kötüye kullanım önleme amacıyla IP ve teknik istemci bilgisi işleyebilir; harita sağlayıcısı bağlantı bilgisi alabilir. Bu veri akışları gizlilik politikasında yer alır. Özel uygulama bildirimi, işletim sistemi izni ve mağaza gizlilik beyanı ayrı katmanlardır.

## 5. Yerelleştirme ve iOS üretimi

Türkçe başlangıç dilidir; İngilizce ve Almanca seçenekleri cihazda saklanır. Arayüz metni, erişilebilirlik etiketleri, bilinen hatalar ve tarihler yerelleştirilir. Kullanıcı mesajı/notu çevrilmez. Bu nedenle aynı sentetik Türkçe konuşmanın İngilizce ve Almanca ekran görüntüsünde kalması, arayüz etiketlerinin çevrilmediği anlamına gelmez. Üç ayrım yapılır: uygulama içi sözlükler, iOS izin metinleri ve App Store ürün sayfası.

Expo prebuild, native iOS projesini ve Info.plist, PrivacyInfo.xcprivacy, üç InfoPlist.strings dosyasını üretmiştir. Gereksiz kamera, fotoğraf, mikrofon, Face ID ve hareket açıklamaları kaldırılmıştır. Ön ve arka plan konum izinleri, partnerle isteğe bağlı son konum paylaşımını anlatır. Uygulama gizlilik manifestinde reklam amaçlı takip false, takip alanı listesi boş ve UserDefaults erişim gerekçesi CA92.1’dir. Firebase ile işlenen veriler olduğu için uygulama manifesti tek başına “veri toplanmıyor” sonucunu vermez; App Store Connect beyanı ayrı incelenir. Sürüm iPhone odaklıdır (supportsTablet=false).

## 6. Test yöntemi ve gözlenen sonuçlar

| Doğrulama | Gözlenen sonuç | Kanıtlamadığı konu |
|---|---|---|
| npm ci, lint, TypeScript | Kurulum, stil ve tip denetimleri geçti. | Üretim bağlantısı ve kullanıcı deneyimi. |
| npm run test:release | Yayın hazırlığında 7 kontrol geçti. | Fiziksel cihaz akışları. |
| npm test | Kayıtta 15 geçti, emülatöre bağlı 2 test atlandı. | Atlanan testlerin geçtiği. |
| Ayrı Spark emülatör testi | 1 senaryoda dört hesap; üçüncü/ doğrulanmamış hesap kısıtları, not sahipliği, rıza, konum kapatma, bildirim ve engelleme. | Üretim IAM’i ve tüm indeks dağıtımları. |
| iOS JavaScript export | Hermes paketi üretildi; kayıtta 3421 modül bildirildi. | İmzalı IPA ve Apple kabulü. |
| Canlı Firebase Auth | Geçici hesap oluşturma, giriş ve silme yapıldı; anonim Firestore listeleme reddedildi. | Tüm geçmiş içerik ve günlüklerin silinmesi. |
| Kontrollü canlı çift | İki sentetik inceleme hesabının oturumu, eşleşmesi ve ortak mesaj gözlendi. | Canlı sistemde bütün yetki yolları ve yük davranışı. |
| Native iPhone simülatörü | iPhone 17 Pro’da gerçek uygulama açıldı, üç arayüzden örnek sohbet çekildi. | Fiziksel GPS, arka plan sürekliliği, pil ve izin diyalogları. |
| Apple | Derleme 2 sürüme bağlandı; Waiting for Review ve 1 Item Submitted doğrulandı. | Apple onayı veya mağazada fiilî yayın. |

CI çalışması 47739502889 yalnız 980293a kaynağını kapsar; sonraki üretim kontrolleri ayrı kaydedilmiştir. Ekran görüntüsü çalışması 47771051566, uygulama kaynağını değiştirmeden ayrılan çekim dalıdır. ios:check, kaynak yapılandırması ön kontrolüdür; Apple hesabını, provisioning’i veya inceleme kararını doğrulayan bir araç değildir. Emülatör testinde üye, bağımsız doğrulanmış kişi ve doğrulanmamış kullanıcı farklı rollerde çalıştırılmıştır. Konum rızasından önce yazmanın reddi, atomik kapatma sonrası başkasının son ölçümü görememesi, eski yazmanın reddi, notu yazar dışındaki kişinin değiştirememesi ve bildirimlerin normal istemciden okunamaması kontrol edilmiştir.

## 7. App Store hazırlığı ve başvuru kronolojisi

1. **Yayın hedefi sabitlendi.** iOS Spark dalı seçildi, imzalı paketin kaynak commit’i 104543f olarak kaydedildi. Android işi ve önceki prototip bu başvuruya katılmadı.
2. **Kimlik ve üretim ortamı doğrulandı.** Mevcut Expo/EAS projesi bağlandı; Firebase production istemci alanları kaydedildi, emülatör kapalı kaldı. Bundle identifier com.sanlibrk.bizbize, Apple kaydı ve kaynak ile eşleştirildi.
3. **Dağıtım imzası hazırlandı.** Apple Distribution sertifikası ve BizBize’ye özel App Store provisioning profili oluşturulup eşleştirildi. Başka uygulamaların imzaları değiştirilmedi. Özel anahtar ve sertifika aynı öğe değildir.
4. **Üretim paketi oluşturuldu.** EAS, pazarlama sürümü 0.1.0 ve derleme sayısı 2 için imzalı IPA üretti. Ürünün kimliği, gömülü App Store profili, SDK ve gizlilik manifestleri ile izin yerelleştirmeleri incelendi. Ücretli plana geçilmedi.
5. **İmzalı paket yüklendi.** Onaylanan geçici Apple yükleme yetkisi Expo üzerinden kullanıldı ve aktarım başarılı olunca iptal edildi. Apple paketi işledi; App Store Connect sürüm taslağına derleme 2 bağlandı. Paketi yüklemek, başvuruyu göndermek değildir.
6. **Ürün sayfası hazırlandı.** Mağaza adı, kategori, telif, destek/gizlilik bağlantıları, alt başlıklar, açıklamalar ve diğer metinler Türkçe, English (U.S.) ve Almanca olarak kaydedildi. Sosyal Ağ kategorisi, ücretsiz fiyat, manuel yayın ve Çin ana karasının hariç tutulması ayarlandı. Seçili bölgeler fiilen yayımlanmış ya da her ülkenin hukuki gereksinimleri doğrulanmış demek değildir.
7. **App Privacy ve inceleme bilgileri girildi.** Gizlilik politikası, içerik hakları ve yaş anketi kaydedildi; 18+ Apple’ın anket sonucudur. Beyan; e-posta, hesap ID, mesaj ve diğer kullanıcı içerikleri, destek, izinli konum ve teknik güvenlik verilerini gerçek işlevlerine göre değerlendirir. Bu sürümde reklam, reklam amaçlı izleme ve uygulama içi satın alma yoktur; güvenlik amaçlı teknik kayıtlar bu durumu değiştirmez. Apple’a iki çalışan sentetik hesap ve adımları özel bölümde verildi; gizli giriş bilgileri belgelenmedi.
8. **Zorunlu ekran görüntüsü engeli kapatıldı.** App Store Connect ilk denemede Dynamic Island iPhone ekranı için uygun boyutta görsel istedi. GitHub macOS koşucusunda Expo prebuild, CocoaPods ve Xcode ile gerçek iOS uygulaması derlendi. Maestro kullanıcının dil seçimi ve örnek dünyaya girmesini yürüttü; simctl, arayüzü doğrudan yakaladı. Geçersiz kozmetik simülatör seçeneği, zaman aşımı ve Maestro’nun mutlak çıktı yolu kısıtlaması önceki denemelerde giderildi. 1206 × 2622 ölçüsünde üç JPEG, ilgili üç mağaza diline ayrı ayrı yüklendi. Örnek sohbet içerikleri kurgusaldır; görüntüler gerçek uygulamadandır ve fiziksel cihaz kanıtı değildir.
9. **Başvuru fiilen gönderildi.** Add for Review sürümü taslak gönderime ekledi. Ardından Submit for Review işlemi tamamlandı. Apple’da 1 Item Submitted ve 0.1.0 Waiting for Review görüldü. Bu, inceleme kuyruğudur; onay ve manuel yayın sonraki ayrı adımlardır.

Mağaza görseli ile fiziksel telefon kurulumu paralel yürütüldü. TestFlight iç daveti panelde Invited görünse de e-postanın teslimi doğrulanmadı. Alternatif Expo cihaz kaydı başlatıldı; fiziksel kurulum ve ekran videosunun tamamlandığına dair kanıt bulunmuyor. Bu durum, başvurunun gönderilmiş olmasıyla çelişmez.

## 8. Sınırlılıklar ve sonraki revizyonlar

Fiziksel iPhone’da farklı iki hesapla konum izinleri, arka plan görevi, uygulamayı tekrar açma, ağ kesintisi, paylaşımı durdurma ve hesap silme gözlenmelidir. Konum güncelleme sıklığı, eskimiş ölçüm uyarısı ve pil etkisi, belirli cihaz/iOS sürümü ve zaman damgalarıyla ölçülmelidir. Kurulum tamamlanırsa test kaydında build kimliği ve yöntem belirtilmeli; kişisel veri ve gerçek konum rapora eklenmemelidir.

Pratik işletim için yetkili moderatör erişimi, kayıt saklama kararı ve yedek işlem sorumlusu ayrıca doğrulanmalıdır. Sorgu sayfalamasından önce Firestore okuma hacmi ve kota senaryoları ölçülmelidir. Spark kotası sağlayıcının kuralıdır; uygulamadaki geçici yazma beklemesi yanlış başarı gösterilmesini önleyen bir önlemdir. Eşleşme, silme ve ağ kaybının birlikte denendiği testler eklenebilir. Apple bilgi isterse cevap gerçek kanıta göre hazırlanmalı; inceleme onayı olmadan yayın tarihi açıklanmamalıdır.

## Sonuç

BizBize Hasbihal, özel ortak alanı kimlik ve üyelikten türeten, ihtiyaç kadar veri tutan ve ücretsiz pilot tercihi altında uygulanabilen bir iOS sürümüdür. İncelenen kanıt, belirli erişim kurallarının ve test senaryolarının çalıştığını, imzalı üretim paketinin oluştuğunu ve Apple değerlendirme kuyruğuna alındığını destekler. Mağaza onayı, fiziksel cihazda tüm konum koşulları ve saha kullanım başarısı henüz doğrulanmamıştır. Eğitim bakımından temel kazanım, bir mobil uygulama tesliminin arayüzden ibaret olmamasıdır: veri erişimi, işletim sorumluluğu, izin gerekçeleri, test sınırları ve dış dağıtım kanıtları da sürümün parçasıdır.

## Kaynaklar ve tekrarlanabilirlik

1. [BizBize iOS dalı](https://github.com/sanlibrk/BizBize/tree/ios/firebase-spark-notes) ve [imzalı derleme kaynak commit’i](https://github.com/sanlibrk/BizBize/commit/104543f4b1488a21ef0f5a9e7128f846a6ea757c).
2. [GitHub doğrulaması 47739502889](https://github.com/sanlibrk/BizBize/actions/runs/47739502889) ve [yerelleştirilmiş iOS çekimleri 47771051566](https://github.com/sanlibrk/BizBize/actions/runs/47771051566).
3. Firebase: [Firestore Security Rules koşulları](https://firebase.google.com/docs/firestore/security/rules-conditions), [Firestore kotaları](https://firebase.google.com/docs/firestore/quotas), [Firebase gizliliği](https://firebase.google.com/support/privacy).
4. Expo: [Continuous Native Generation](https://docs.expo.dev/workflow/continuous-native-generation/), [EAS Build](https://docs.expo.dev/build/introduction/) ve [Apple gizlilik manifestleri](https://docs.expo.dev/guides/apple-privacy/).
5. Apple Developer: [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/), [App Review’a gönderim](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app), [ekran görüntüsü özellikleri](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/) ve [başvuru durumları](https://developer.apple.com/help/app-store-connect/reference/app-information/app-and-submission-statuses).
6. Depo içi: [Yayın günlüğü](https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/RELEASE_PROGRESS_2026-12-07.md), [Firebase Spark](https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/FIREBASE_SPARK.md), [Diller](https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/APP_LANGUAGES.md), [Gizlilik](https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/PRIVACY_SPARK.md), [Moderasyon](https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/MODERATION.md) ve [iOS doğrulama](https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/IOS_NATIVE_VERIFICATION.md).


## Ek A. Tasarım kararlarının karşılaştırmalı gerekçesi

| Karar | Elenen alternatif | Kazanım ve maliyet |
|---|---|---|
| Herkese açık hesap keşfi yerine davet | Arama/öneri üzerinden partner bulma | Az kişiyle veri paylaşımı, daha dar yetki yüzeyi; davetin kendi süresi, paylaşım akışı ve hatalı kod durumları ayrıca tasarlanır. |
| Fotoğraf yerine tarihli metin | Uzak fotoğraf depolama, indirme ve otomatik görüntü inceleme | Storage ve fotoğraf moderasyonu çıkar; kota ve izin yükü azalır. Buna karşılık görsel anı kapasitesi yoktur ve kısa metin, fotoğrafın eşdeğeri değildir. |
| İz geçmişi yerine yalnız son konumu tutma | Zaman damgalı GPS izi koleksiyonu | Veri minimizasyonu ve paylaşımı geri çekme basitleşir; hareket geçmişi ve yol izleme sunulmaz. |
| Yönetilen backend | Bağımsız HTTP API ve işletilen veritabanı | Öğrenci pilotunda bakım kapsamı daralır; Firestore okuma/yazma kotaları, kurallar ve belge modelinin sınırları belirleyici olur. |
| Uygulama içi önizleme | Ortak demo hesabı ile herkesi üretim test verisine bağlamak | Sınıf gösterimi, test ekranı ve mağaza görüntüsü hesap açmadan tekrarlanabilir; bu akış üretim servis testi sayılmaz. |
| Manuel mağaza yayını | Onaydan sonra otomatik yayın | Geliştirici yayımlama anını kontrol eder. Apple onayı tek başına son kullanıcı erişimi sağlamaz; ayrı bir işlem bekler. |

Kararlar bir kıyaslama puanı veya benchmark üzerinden verilmedi. Değerlendirme ölçütleri gereksinimi karşılayabilme, mahremiyet, işletim sorumluluğu, maliyet ve doğrulama imkânıydı. Bir alternatifin bu iOS pilotunda elenmesi, diğer kaynak dallarında araştırma değerini ortadan kaldırmaz.

## Ek B. Yeniden üretim ve kabul senaryoları

**Hazırlık.** Raporlanan Apple paketi için tam kaynak commit’ini esas alın. Daha sonraki belge commit’leri başvuru metnini güncelleyebilir ama Apple’a gönderilen ikili dosyanın kaynak SHA’sını değiştirmez. Komutları üretim hesabında rastgele çalıştırmak yerine önce örnek mod veya ayrı emülatör projesi seçin; gerçek inceleme hesapları, özel bağlantılar ve telefon bilgileri kullanılmamalıdır.

| Senaryo | Uygulama adımı | Beklenen sonuç ve kanıt |
|---|---|---|
| T1 · İlk açılış | Örnek dünyayı aç, sohbet/görev ve Anılar sekmesini göster | Sohbet ana akıştır; takvim isteğe bağlı görünür. Bu gösterim canlı kimlik veya depolama testi değildir. |
| T2 · Davet | İki ayrı sentetik doğrulanmış hesapla birinci hesaptan davet üret ve ikinciyle katıl | İkili üyelik oluşur. Kullanılmış veya süresi geçmiş davet tekrar üyelik oluşturmaz. Yerel/emülatör ve canlı kanıtlar ayrı kaydedilir. |
| T3 · Ortak veri | İki üyenin sohbet ve tarihli not görünümünü, üçüncü hesabın veri erişimini karşılaştır | Üyeler aynı uygun kayıtları görür; üçüncü hesap reddedilir; diğer üyenin notu düzenlenemez. Her rol için gözlenen sonucu ayrı yazın. |
| T4 · Konum rızası | İzin vermeme, izin verme, durdurma ve geç kalan yazıyı ayrı sınayarak kaydet | Rıza öncesi yazı reddedilir. Durdurmadan sonra son kayıt kalkar. Fiziksel GPS, arka plan ve iOS izin diyalogları için cihaz kanıtı istenir. |
| T5 · Hesap yaşam döngüsü | Sentetik hesapla parola sıfırla, yeniden gir, hesabı sil ve tekrar giriş dene | Yeni parola kabul edilir; silme sonrası giriş başarısız olur. Paylaşımlı ilişki verilerinin durumu ayrı senaryo olarak belgelenir. |
| T6 · Mağaza için görsel | Gerçek iOS uygulamasında dil seç, örnek konuşmayı aç ve ekranı yakala | Arayüz seçilen dile uygun, içerik sentetik, ölçü Apple yuvasına uygun. Fiziksel cihaz sonucu değildir. |

Her kayıt, test tarihi, kaynak SHA, ortam (yerel/emülatör/canlı/simülatör/fiziksel cihaz), başlangıç koşulu, adımlar, beklenen ve gözlenen sonuç, başarı/başarısızlık ile bilinen sınırlılığı içermelidir. Test başarıları ancak aynı koşullarla kıyaslanır. Öğrenci gösteriminde üretim verilerini ekrana açmak gerekmez.

## Ek C. Yayın aşamalarının kabul kapıları

| Aşama | Tamamlanma kanıtı | Çıkarılamayacak sonuç |
|---|---|---|
| Kaynak dondurma | GitHub commit’i, paket sürümü ve derleme numarası eşlenmiş | Testler veya imza tek başına tamamlanmış değildir. |
| İmzalı derleme | EAS üretim çıktısı ve kimlik/izin/manifest denetimi | Apple henüz paketi almış sayılmaz. |
| Yükleme ve işleme | Apple paketi görür, işleme biter ve sürüm kaydına derleme bağlanır | Uygulama henüz inceleme kuyruğunda değildir. |
| Ürün sayfası | Doğru sürümde üç dil, uygun gerçek görseller, gizlilik ve inceleme alanları kaydedilmiş | Ülke bazındaki tüm hukuki veya ticari önkoşullar çözülmüş sayılamaz. |
| İncelemeye gönderim | Submit for Review sonucu ve Waiting for Review gözlenir | Apple onayı veya kamusal indirme yoktur. |
| Onay ve yayın | Apple onayı, ardından ayrıca manuel yayın ve mağaza kontrolü | Onay, fiziksel cihaz veya kullanım ölçeği bakımından bağımsız test yerine geçmez. |

**Görsel hattı hata analizi.** Simülatörün açılması ve uygulamanın derlenmesi, ekran görüntüsü üretiminin başarılı olduğunu kanıtlamadı. İlk aksaklık komut satırı parametresindeydi. Daha sonraki çalışmada medya yakalama adımı, iş zaman sınırına yaklaşmışken çalıştı. Bir başka koşuda arayüz başarıyla açıldı ancak test aracının çıktı alanı kuralı bir mutlak yolu reddetti. Son iş akışında simülatör erken açıldı, gezinti ile görüntü alma ayrıldı ve her dilin çıktısı ilerleme sırasında kaydedildi. Türkçe, İngilizce ve Almanca arayüzler gerçekten görüntülendi; örnek konuşma gövdesinin Türkçe kalması kullanıcı içeriklerinin arayüz diline göre çevrilmediğini gösterir. Bu ayrım sunumda görünür bırakıldı.

**Yayın öncesi sorumluluk.** Yaş derecesi ürün ekibinin tahmini değil, kaydedilen anket cevaplarına Apple’ın verdiği sonuçtur. Gizlilik beyanı yalnız uygulama ekranlarını değil kullanılan hizmetlerin veri işleme biçimini de dikkate alır. Gerçek inceleme hesabı, şifre, erişim bağlantısı veya sertifika özel anahtarı GitHub belgelerine yazılmaz. Apple sonradan bilgi isterse o başvuruya ait yanıt hazırlanır; farklı bir uygulamanın inceleme talebi birbirine aktarılmaz.

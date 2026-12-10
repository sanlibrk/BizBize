# BizBize Hasbihal · Konuşmacı notları

**Burak Şanlı · Mobil Uygulama Geliştirme**

**10 Aralık 2026, 18.58 TSİ:** 0.1.0 (5) Apple inceleme sırasında. Onay ve kamuya açık yayın doğrulanmadı.

[Sunum PDF’si](BizBize_Sinif_Sunumu.pdf) · [iOS yayın durumu](../SPARK_IOS_STATUS.md)

> Sınıfta 15 dakika varsa 1, 2, 6, 7, 16, 23, 25, 31, 32 ve 33’ü öne çıkar. Tam anlatımda her bölümden geç; sınıf gösteriminde yerel örnek dünyayı kullan.

## 01. BizBize Hasbihal

**0.1.0 (5) App Store yolculuğu**

- Burak Şanlı
- Mobil Uygulama Geliştirme
- 10 Aralık 2026

**Anlatım notu:** Bugün BizBize fikrinin güvenli eşleşme tasarımından, farklı backend seçeneklerine, iOS imza hatasına ve 5 numaralı App Review başvurusuna kadar nasıl geliştiğini açıklıyorum. Kapanışta neyin doğrulandığını ve hangi çıkarımı yapmadığımızı ayırıyorum.

## 02. 0.1.0 (5) Apple inceleme sırasında

**10 Aralık 2026, 18.58 TSİ itibarıyla doğrulanan durum**

- 5 numaralı iPhone paketi Apple’a iletildi. App Store Connect durumunu Waiting for Review olarak gösterdi.
- Eski 2 numaralı başvuruyu geri çektim. Apple 5’i onaylarsa otomatik yayın başlayacak.
- Cloudflare bildirim sunucusu kuruldu ancak kapalı. Uygulama kapalıyken bildirimin iPhone’a ulaştığı doğrulanmadı.

**Anlatım notu:** Sunumu ‘yayında’ diye açmıyorum. Apple’ın yüklemeyi işlemesi, incelemeye alma kararı, onay ve Türkiye mağazasında indirilebilirlik ayrı kanıtlara karşılık geliyor. Bu tarihte doğrulanmış adım inceleme sırası; sonraki adımlar şartlı.

## 03. Problem tanımı ve araştırma sorusu

**Neden ayrı bir mobil alan?**

- Genel mesajlaşma araçları çok amaçlıdır; ürün iki kişinin iletişim, ortak görev ve tarihli anı ihtiyacını tek akışta toplar.
- Tasarım sorusu: Özel içeriği yalnız ilişkili kişilere açan, konumda açık rıza isteyen bir deneyim Spark’ın ücretsiz sınırlarıyla kurulabilir mi?
- Kabul ölçütleri: eşleşen iki kişi örnek içeriği görür; üçüncü kişi erişemez; konum rızası sonradan geri çekilebilir.

**Anlatım notu:** Yöntem bir mühendislik vaka çalışmasıdır: kaynak incelemesi, tekrarlanabilir senaryolar ve platform kayıtları bir arada değerlendirilir; kullanıcı çalışması yapılmış sayılmaz.

## 04. Kapsam ve ürün gereksinimleri

**Kritik akışları ayırma**

- Kayıt, e-posta doğrulama, parola sıfırlama, davet, eşleşme ve hesap silme.
- Özel sohbet, görev göndermek ve tamamlamak, tarihli anı notları ve isteğe bağlı takvim.
- Konum: isteğe bağlı son ölçüm; arka plan izni ayrı; paylaşımı durdurma.
- Kapsam dışı: herkese açık akış, fotoğraf yükleme, reklam, abonelik ve bu teslimde Android mağaza yayını.

**Anlatım notu:** Bu slaytta kritik akışları ayırma konusunu örnek üzerinden açıklıyorum. Kayıt, e-posta doğrulama, parola sıfırlama, davet, eşleşme ve hesap silme.

## 05. Tasarım evrimi

**Maliyet, güvenlik ve deneyim birlikte ele alındı**

- Önceki sürümler ayrı depolama ve sunucu işlevleri içerebiliyordu; bunlar Spark yayın profilinin parçası değildir.
- Fotoğraflı albüm yerine gün bazlı metin notu; takvim ancak istenince gösteriliyor.
- Katalog görünümünden sohbet öncelikli gezinmeye geçildi; Konum ve Anılar bir adım uzağa alındı.

**Anlatım notu:** Bu slaytta maliyet, güvenlik ve deneyim birlikte ele alındı konusunu örnek üzerinden açıklıyorum. Önceki sürümler ayrı depolama ve sunucu işlevleri içerebiliyordu; bunlar Spark yayın profilinin parçası değildir.

## 06. Aynı ürünün üç kaynak çizgisi

**Mağaza paketi ile geliştirme dalları aynı kapsamı taşımıyor**

- Tarihsel Firebase: fotoğraf, Storage ve çağrılabilir bulut işlevleri ürünün ilk tasarımlarında yer aldı.
- Ana dal: Fastify, PostgreSQL ve Expo; ayrı Flutter Android istemcisi aynı HTTP API’ye bağlanır.
- iPhone mağaza adayı: React Native + Firebase Spark, fotoğrafsız. Android APK kanıtı App Store gönderimi yerine geçmez.

**Anlatım notu:** Mimari karşılaştırmada yönetilen servislerin düşük kurulum yükü ile kendi sunucusunun daha ayrıntılı kontrolünü karşılaştırdım. İki backend’e aynı anda yazılmadı. Android deneme APK’sı ve yerel testleri üçüncü bir backend uygulaması veya Play yayını değildir.

## 07. Sistem mimarisi

**İstemci ve yönetilen hizmetler arasındaki sınır**

- İstemci: React Native + Expo, TypeScript, Expo Router; ortak ekranlar ve platforma özgü izinler.
- Kimlik: Firebase Authentication e-posta/şifre; erişim için doğrulama ve UID.
- Veri: Cloud Firestore koleksiyonları ve kural düzeyinde erişim denetimi; ayrı ürün sunucusu yok.

**Anlatım notu:** Expo’nun hedefi çapraz platform kod organizasyonu, EAS’in rolü iOS bulut derlemesidir. Firebase Auth kimlik, Firestore veri ve yetki katmanıdır.

## 08. Kod organizasyonu ve teknoloji seçimi

**Yeniden üretilebilir kaynak yapısı**

- Rotalar ve ekranlar: src/app, src/screens ve src/components.
- Kurallar, izinler ve yerelleştirme: firebase, locales, src/i18n.
- Doğrulama ve izlenebilirlik: tests, scripts, docs. İlk kaynak 104543f; 5 numaralı paket için native arşiv hattı ab8be44.

**Anlatım notu:** Bu slaytta yeniden üretilebilir kaynak yapısı konusunu örnek üzerinden açıklıyorum. Rotalar ve ekranlar: src/app, src/screens ve src/components.

## 09. Kullanıcı yolculuğu ve durum modeli

**Kimlik → eşleşme → üç özel alan**

- Karşılama: hesap akışları ya da hesap istemeyen yerel önizleme.
- Doğrulanmış hesap davet üretir veya mevcut daveti girer; doğrulanmamış hesap özel içeriğe geçmez.
- Davet `pending`; ikinci hesap eşleşmeyi tamamladığında `active`; uygulama Sohbet’e açılır.

**Anlatım notu:** Hesapsız önizleme ekranı canlı Firebase’e gerçek kullanıcı mesajı yazmadan arayüzün gösterilmesine elverişlidir.

## 10. Eşleşme kesinleşince sohbet açılır

**Kararsız ağ durumunu eşleşmemiş hesap gibi göstermemek gerekiyordu**

- E-posta doğrulaması tamamlanır; Firestore’daki çift üyeliği denetlenir.
- Üyelik henüz belirlenmediyse ayrı yükleme ekranı gösterilir.
- Çift aktifse Sohbet doğrudan açılır. Doğrulanmış eşleşme yoksa davet ekranı görünür.
- Sohbet satırlarındaki gereksiz yeniden çizimler azaltıldı. Bu değişikliği ölçülmüş hız artışı olarak sunmuyorum.

**Anlatım notu:** Bir cihazdaki eski eşleşme işareti yanıltıcı olabilir. Yönlendirme kararını yalnız doğrulanmış sunucu durumu taşıyacak şekilde ayırdım. Böylece ağ yanıtı gecikince aktif bir çiftin davet ekranını kısa süre görmesi engelleniyor. Kaynak: 80ad9f5, değişiklik işlem hattında görünür; pil veya FPS ölçümü yok.

## 11. Firestore modeli

**Belge ve alt koleksiyonların sorumluluğu**

- `sparkUsers`: hesabın eşleşme referansı; `sparkPairs`: üyeler ve eşleşme durumu.
- Eşleşme altındaki mesaj, tarihli not, paylaşım rızası ve son konum belgeleri.
- `sparkReports` ve `sparkBlocks`: bildirim ve engel işlemleri; herkese açık veri alanı değildir.

**Anlatım notu:** Şema kavramsaldır. Güvenlik kararlarının yetkili kaynağı firebase/firestore.spark.rules; gizli anahtar, gerçek iletişim veya konum değerleri sunumda yoktur.

## 12. Güvenlik kuralları

**Arayüz kısıtı tek başına güvenlik değildir**

- Firestore kuralları doğrulanmış e-postayı ve hesabın UID’sini kontrol eder; etkin eşleşmede üyelik aranır.
- Süresi dolmamış tam davet koduna yönelik özel okuma, eşleşmiş sohbet içeriğini veya listeleme iznini açmaz.
- Günlük notlarda alan, sahiplik ve uzunluk biçimi doğrulanır; eşleşme ve kullanıcı referansı atomik işlem sonrası tutarlılıkla sınanır.
- Tasarım sınırı: özel erişim yetkilendirmesi uçtan uca şifreleme iddiası değildir.

**Anlatım notu:** Kimlik doğrulama ve yetkilendirme farklıdır. Bir kullanıcının e-posta doğrulaması tek başına başka bir eşleşmeyi okumasına izin vermez.

## 13. Konum, rıza ve iptal

**Kontrolün kullanıcıda olması**

- Konum paylaşımı varsayılan kapalı; uygulama ön ve arka plan seçeneklerini ayrı değerlendirir.
- Yalnız etkin eşleşmedeki partner izinli son ölçümü görür; canlı izleme geçmişi sunulmaz.
- Durdurma son sunucu ölçümünün kaldırılmasını hedefler; ağ/kota hatasında başarı ancak onayla gösterilir.
- Fiziksel cihazdaki GPS, izin diyalogları ve arka plan davranışı App Review derlemesi için doğrulanmış sayılmaz.

**Anlatım notu:** Bu slaytta kontrolün kullanıcıda olması konusunu örnek üzerinden açıklıyorum. Konum paylaşımı varsayılan kapalı; uygulama ön ve arka plan seçeneklerini ayrı değerlendirir.

## 14. Küçük arayüz kararları günlük akışı etkiledi

**Sohbet, görev görünürlüğü ve konum seçimi yeniden ele alındı**

- Sohbet: yazışma alanı korunurken yerel kaydırma hareketiyle klavye kapanışı ele alındı; gerçek cihaz kanıtı ayrı tutuldu.
- Görev: bitmemiş işler üstte görünür. Tamamlama yazımı sonuçlanana kadar görev kaybolmaz ve yinelenmez.
- Konum: hangi izin seçeneğinin gerçekten etkin olduğu doğrulanmış durumla gösterilir. Tarihli anılarda takvim, istenince açılır.

**Anlatım notu:** Bu işler ürünün temel akışlarını sadeleştirir. Görevi üstte tutmak, sohbet geçmişinin sırasını değiştirmek anlamına gelmez. Konum sekmesindeki vurgu daha önceki bir değeri değil, izin ve paylaşımın onaylanan durumunu gösterir. İncelenen güncellemelerin kaynak kurulumu ve gerçek telefondaki deneyim kanıtını ayırdım.

## 15. Spark maliyet modeli

**Ölçek sınırı bir tasarım girdisi**

- Üretim profili Authentication ve Firestore kullanır; fotoğraf, Cloud Functions, Firebase Storage ve ücretli faturalandırmaya dayanmıyor.
- Güncel sorgu kapsamı: son 120 mesaj ve son 200 not; daha eski veriler için sayfalama yok.
- Kota hatasında yazma aralığı uygulanır ve gönderilmemiş içerik korunur. Uygulama kapasite satın almaz.
- Ölçüm sınırı: Bu sayılar ürün limitidir; gerçek trafik performans benchmark’ı değildir.

**Anlatım notu:** Bu slaytta ölçek sınırı bir tasarım girdisi konusunu örnek üzerinden açıklıyorum. Üretim profili Authentication ve Firestore kullanır; fotoğraf, Cloud Functions, Firebase Storage ve ücretli faturalandırmaya dayanmıyor.

## 16. Bildirim için ayrı bir gönderici tasarlandı

**Ücretli Firebase bileşenlerini açmadan arka plan bildirimi hedeflendi**

- Eşleşen kişi metin gönderir. Uygun olay kuyruğuna mesaj kimliği, taraflar ve zaman yazılır; metin ve konum yazılmaz.
- Cloudflare Worker sınırlı Firebase kimliğiyle olayı değerlendirir; etkin eşleşme, engel, cihaz izni ve tazelik kontrol edilir.
- İzin koşulları sağlanırsa Expo gönderiyi Apple Push Notification service’e (APNs) iletir. Kilit ekranında genel uyarı hedeflenir.

**Anlatım notu:** İstemcinin Firestore’a mesaj yazabilmesi cihaz uyurken bildirim gönderebilmesi anlamına gelmez. Bu yüzden işletim sistemine ulaşan ayrı bir gönderici tasarlandı. Durable Object ve zamanlanmış kontrol mekanizması yanlış tetikleri ve tekrarları sınırlamak için tasarlandı. Apple’ın APNs anahtarı Expo’ya bağlandı, Worker Cloudflare’a kapalı olarak kuruldu. Servis bağlantıları ve fiziksel teslim uçtan uca tamamlanmadı; bu diyagram hedef akışı gösteriyor.

## 17. Gizlilik, bildirimin içeriğini de sınırlar

**Alıcıya bildirim göndermek sohbet verisine genel okuma yetkisi gerektirmez**

- Hesap kısıtları: genel erişim veya yönetici anahtarı yerine ayrı, dar işlevli Firebase Auth kimliği tasarlandı.
- Gönderim kısıtları: güncel yetki ve aynı alıcıya ait taze rezervasyon olmadıkça cihaz belirteci okunmaz.
- İçerik kısıtları: bildirimde mesaj, gönderen adı ve konum gösterilmez. Kurulumun herkese açık adresi yoktur.

**Anlatım notu:** Aynı olayın tekrar iletilmesini azaltmak için taze kayıt ve rezervasyon tasarımı kullandım. Kural testleri bu izin kararlarını emülatörde sınadı. Cloudflare kurulumu kapalıydı ve herkese açık Worker URL’si kullanılmadı. Sağlayıcının gönderi bileti alıcının kilit ekranında bildirimi gördüğünü kanıtlamaz.

## 18. Yerelleştirme

**Bir dil seçeneği, üç ayrı teslim katmanı**

- Türkçe, İngilizce ve Almanca arayüz; dil cihazda saklanır ve diğer hesabın tercihini değiştirmez.
- iOS `InfoPlist.strings` konum gerekçeleri; işletim sistemi dili uygulama seçiminden ayrıdır.
- App Store açıklaması, anahtar kelime, alt başlık, gizlilik bağlantısı ve ekran görüntüsü dil bazlı hazırlanır.
- Örnek mesaj ve kullanıcı verisi tercüme edilmez; mağaza görsellerinde Türkçe örnek içerik yabancı dillerde de değiştirilmeden görünür.

**Anlatım notu:** İngilizce ve Almanca görsellerdeki Türkçe sohbet içeriği demo verisidir, yerelleştirme hatası değildir. Başlıklar, alt menü, işlem metni ve tarihler dili takip eder.

## 19. Gizlilik beyanı

**Kaynak, ikili paket ve mağaza formunu ayrı inceleme**

- Uygulama işlevi için e-posta, UID, konum, özel mesajlar, görev/not ve destek içeriği beyan edildi.
- Sağlayıcı günlükleri (ör. Auth IP ve kullanıcı aracısı) nedeniyle ek veri alanı da dikkate alındı; reklam takibi yok.
- `PrivacyInfo.xcprivacy` native bildirimdir; App Store Connect App Privacy formunun yerine geçmez.
- Konum izninin isteğe bağlı olması veri akışını beyan dışı bırakmaz; kullanıcı içeriği herkese açık değildir.

**Anlatım notu:** Bu slaytta kaynak, ikili paket ve mağaza formunu ayrı inceleme konusunu örnek üzerinden açıklıyorum. Uygulama işlevi için e-posta, UID, konum, özel mesajlar, görev/not ve destek içeriği beyan edildi.

## 20. Güven ve moderasyon işletimi

**Otomatik test ile insan sürecini ayırma**

- Uygulama içinden içerik bildirimi, partneri engelleme ve hesap silme erişimi.
- Kaynakta temel metin filtresi; her zararlı içeriği yakaladığı iddia edilemez.
- Günlük manuel kuyruk kontrolü ve 24 saat yanıt hedefi belgelendi; otomatik bildirim yok.
- Geliştirme metrikleri ile gerçek yanıt süresini karıştırmamak gerekir.

**Anlatım notu:** Bu slaytta otomatik test ile insan sürecini ayırma konusunu örnek üzerinden açıklıyorum. Uygulama içinden içerik bildirimi, partneri engelleme ve hesap silme erişimi.

## 21. Doğrulama metodolojisi

**Dört ayrı kanıt katmanı**

- Statik: lint ve `tsc --noEmit`; sürüme yönelik testler ve native yapılandırma kontrolü.
- Emülatör: sentetik çoklu hesaplar, kural ve gizlilik senaryoları; gerçek üretim değildir.
- Üretim: geçici hesap oluşturma/giriş/silme; kimliksiz Firestore isteği 403; kontrollü iki hesapta eşleşme/mesaj.
- Sürüm: JS export, native paket, simülatör akışı ve Apple durumu ayrı ayrı raporlanır.

**Anlatım notu:** Ölçme birimi: test senaryosu, beklenen sonuç, gözlenen sonuç, ortam ve kaynak commit. 403 yalnız anonim erişim örneğinin gösterilmesidir.

## 22. İlk koşular bir başlangıç çizgisi oluşturdu

**7 Aralık dosyası, 10 Aralık sonuçlarından önceki durumu belgeledi**

- 15 test geçti. Emülatör gerektiren iki test o yerel koşuda atlandı.
- 7 yayın testi geçti. 3421 modüllü JS dışa aktarımı oluşturuldu, fakat bu çıktı imzalı IPA değildi.
- Canlı Auth ve kontrollü iki hesapta eşleşme denendi. Gerçek cihaz ve kullanıcı yükü bu örnekten çıkarılamaz.

**Anlatım notu:** 15 + 2 ile 7 sürüm testi farklı test komutlarının çıktılarıdır; birleştirip toplam test sayısı veya yüzde başarı iddia edilmemelidir.

## 23. Güncel kontroller neyi doğruladı?

**10 Aralık derleme adayı için yazılım testleri ile gerçek teslimi ayırdım**

- 70 / 70 | Node tabanlı sürüm ve bildirim testleri
- 25 / 29 | TypeScript koşusunda 25 başarılı; 4 senaryo o koşuda atlandı
- 3 / 3 | Ayrı Firestore emülatör koşusunda erişim kuralları senaryoları geçti

**Anlatım notu:** Bunlar ayrı koşular, toplam başarı oranı diye toplanmaz. 70 test yerel yazılım davranışını, TypeScript koşusu uygulama mantığını, üç emülatör senaryosu Firestore erişimini sınadı. Simülatör ekran görüntüsü görsel kanıttır. Gerçek telefon, uçtan uca uzaktan bildirim ve kullanıcı trafiği için yeni ölçüm yok.

## 24. iOS üretim derlemesi

**Kaynak commit’ten imzalı IPA’ya**

- Uygulama kimliği, EAS projesi ve Firebase üretim yapılandırması birbiriyle eşleştirildi.
- İlk arşiv 0.1.0 (2), 104543f kaynak kesitinden üretildi. 5 numaralı paketin native arşiv iş akışı ab8be44 ile sabitlendi.
- Dağıtım sertifikası ve App Store provisioning profili paketin uygulama kimliği açısından kontrol edildi. İmza özel anahtarı depoda tutulmadı.

**Anlatım notu:** Aynı pazarlama sürümünde her teslimin derleme numarası ayrıdır. iOS uygulama kimliği, ekip, dağıtım profili ve imza birbirini tutmalıdır. İlk teslimde Expo/EAS hattı kullanıldı; düzeltme paketinde native Xcode dağıtım imzası esas alındı.

## 25. 4 imzada takıldı, 5 teknik kontrolden geçti

**Aynı sürüm etiketi altında derleme numarası hangi paketin incelendiğini gösterir**

- (2) 7 Aralık | İlk iPhone başvurusu. O gün doğrulanan durum Waiting for Review idi.
- (4) 10 Aralık | Paket üretildi; Apple yükleme sonrasında imza hatası bildirdi. Bu paket incelemeye gönderilmedi.
- (5) 10 Aralık | Native Xcode dağıtım imzasıyla yeni paket hazırlandı. Apple işlemeyi tamamladı ve paketi seçilebilir gösterdi.

**Anlatım notu:** Başarılı Expo derlemesi, Apple’ın çıktının imzasını kabul etmesi demek değildi. Bu ayrım görünür olunca yeni iOS arşivi doğru Apple Distribution sertifikası ve uygulamaya ait dağıtım profiliyle oluşturuldu. 5’in teknik kabulü ancak Apple panelinde paket işlendiğinde kanıtlandı. Kullandığım anahtar ve Apple inceleme girişleri bu sınıf belgesinde yer almıyor.

## 26. App Store Connect hazırlığı

**Ürün kaydı ve metadata**

- Apple kaydında “BizBize Hasbihal” mağaza adı kullanıldı; cihazdaki kısa ad ayrıdır.
- Sosyal Ağ kategorisi, ücretsiz fiyat ve ilk anketteki yaş derecesi mağaza hazırlığında kaydedildi.
- Üç dilde açıklama ve görseller, destek ve gizlilik bağlantıları ile inceleme hesabı akışı hazırlandı.

**Anlatım notu:** Apple başvurusu paketten ibaret değildir. Mağaza metadatası, cihaz boyutlarına uygun görseller, gizlilik ve destek sayfalarını ayrı kontrol ettim. İnceleme girişleri yalnız App Store Connect alanında tutuldu.

## 27. Dağıtım seçimi ile indirme durumu ayrıdır

**174 bölge seçildi; Çin ana karası listeye alınmadı**

- Mağaza: ücretsiz iPhone sürümü için bölge ayarı kaydedildi. Çin ana karası hariç 174 bölge seçili.
- AB: Apple panelinde bu uygulama için ticari olmayan geliştirici beyanı doğrulandı.
- İndirilebilirlik: 174 bölge seçimi, Apple onayının veya her mağazada dağıtımın başladığının kanıtı değildir.

**Anlatım notu:** Önceki ekranda AB ülkeleriyle ilgili durum değişikliği bekleniyordu. Daha sonraki panel kontrolünde ticari olmayan beyan ve bölge seçimi doğrulandı. Raporu hukuki statü tavsiyesi olarak kullanmıyorum. Geliştirici beyanının ayrıntıları ve kişisel belgeler sınıfa gösterilmez.

## 28. İlk başvuru, sonraki pakete ölçüt oldu

**Yükleme, işleme ve App Review adımları farklıdır**

- 7 Aralık: EAS Submit ile 2 numaralı imzalı IPA yüklendi. Geçici yükleme yetkisi iş sonrası kapatıldı.
- Apple işledikten sonra 2 sürüme bağlandı; ilk denemede mağaza ekran görüntülerindeki eksik tamamlandı.
- Add for Review taslağı oluşturdu. Submit for Review ise başvuruyu Apple’a gönderdi.

**Anlatım notu:** İlk başvuruyu tarihsel örnek olarak gösteriyorum: 2 numaralı paket 7 Aralık’ta incelemeye girdi, 10 Aralık’ta geri çekildi. Daha sonra 5 numara için aynı ayrımlar panel üzerinden tekrar doğrulandı.

## 29. TestFlight, App Review’dan ayrı ilerledi

**5 numaralı paket özel gruba eklendi; kurulum doğrulanmadı**

- 5 numaralı paket TestFlight’ta seçilebildi ve yalnız geliştiricinin bulunduğu iç test grubuna eklendi.
- Gruba erişim eklemek, davetin ulaştığını, uygulamanın yüklendiğini veya gerçek iPhone testinin geçtiğini göstermez.
- Mağaza başvurusu için artık ek test beklenmedi. Fiziksel cihaz kanıtı olmadığı açıkça kaydedildi.

**Anlatım notu:** Bir test daveti ile dağıtılmış uygulama birbirinden farklı. TestFlight çalışması geliştiriciye kapalı önizleme imkânı içindi. Son yönlendirme ek test yapmadan 5 numaralı ürünü incelemeye göndermekti. Başvuru notunda uzaktan bildirimin sunucuda etkin olmadığı belirtildi.

## 30. iPhone ekran çekimi ve sorun çözümü

**Sahte tasarım yerine gerçek native çalışma**

- GitHub Actions macOS, iPhone 17 Pro simülatörü, Maestro ile yerel örnek akış ve `simctl io` ile görüntü alma.
- İlk denemelerde Xcode parametresi, simülatör ayarı, zaman aşımı ve Maestro çıktı yolu engelleri ayrıştırıldı.
- Nihai çalışmada 1206 × 2622 JPEG, üç arayüz dilinde ayrı dosya; Apple Dynamic Island orta ekran yuvası.
- Bu, fiziksel cihaz testi veya gerçek konum kanıtı değildir. [CI çalışması] görseli belgenin kanıt izine bağlar.

**Anlatım notu:** Ekran görüntülerinde gerçek uygulama, sentetik içerik ve orijinal boyut korunur. Ham görseller simülatör çıktısıdır; fiziksel cihaz iddiası yok.

## 31. Eski başvuru çekildi, 5 numara gönderildi

**10 Aralık 2026 · App Store Connect işlem sırası**

- 5’in teknik işlemesi tamamlanınca eski 2’nin otomatik yayını kapatıldı ve başvurusu geri çekildi.
- Sürüme yalnız 0.1.0 (5) bağlandı. Apple onayından sonra otomatik yayın seçildi.
- App Store Connect 1 Item Submitted sonucunu ve 5 için Waiting for Review durumunu gösterdi.

**Anlatım notu:** Eski paketi otomatik olarak yayınlama riskini önce kapattım. 5’in hazır olduğu doğrulandıktan sonra aktif eski başvuru iptal edildi. Sürüm 5’e bağlanıp otomatik yayın kaydedildi, tek öğeli taslak Apple’a gönderildi ve başvuru ayrıntısında derleme numarası yeniden görüldü. Bu işlemler bir yayın kanıtı değil, inceleme başvurusu kanıtıdır.

## 32. Başvuru tamamlandı, yayın henüz doğrulanmadı

**Hazır olanlar ve açık kalanlar**

- 5 numara App Review sırasında. Apple onayı çıkarsa otomatik yayın başlayacak.
- TestFlight iç test erişimi oluşturuldu. Davetin teslimi ve fiziksel iPhone’da kurulum doğrulanmadı.
- Bildirim sunucusu kapalı. Uçtan uca bildirim, fiziksel konum ve üretim yükü bu raporun kanıtları arasında değil.

**Anlatım notu:** Temel sohbet ve mağaza gönderimi ile uzaktan bildirim aynı kilometre taşı değil. Sunumu yaparken son kontrol tarihi ve build numarasını söylerim; sonradan Apple yanıt verirse bu nottaki tarihi sonucu sessizce değiştirmem, yeni tarihli kayıt eklerim.

## 33. Sınıf demosu ve kaynaklar

**Bir kullanım senaryosu ve kanıta geri dönüş**

- Yerel örnek dünya: Dil seç, Sohbet ve görevi göster, Anılar takvimini aç, Konum iznini kontrol et.
- Gerçek mesaj, koordinat, kişi bilgisi ve giriş anahtarlarını sınıfta göstermem. Örnek dünya üretim testi değildir.
- Tartışma: Spark maliyet sınırı ürün kapsamını nasıl etkiledi? İmzalı paket, inceleme ve yayın neden ayrı?

**Anlatım notu:** Demo için giriş gerektirmeyen örnek dünya kullanılır. Birincil kaynaklar: BizBize GitHub kaynak dalları ve iOS simülatör çalışması, resmi Apple App Store Connect, Expo bildirim ve Firebase erişim kuralı dokümanları.

## 34. Kaynaklar ve kanıt izleri

**Sunumun teknik ve tarihsel dayanakları**

- BizBize GitHub · İlk Firebase Spark kaynak kesiti
- BizBize GitHub · 5 numaralı native arşiv kaynağı
- GitHub Actions · Üç dilde iPhone simülatörü ekranları
- Apple · App Review’a gönderim belgeleri
- Expo · Anlık bildirim hizmeti
- Firebase · Firestore güvenlik kuralları

**Anlatım notu:** Apple başvuru paneli ve özel inceleme hesabı öğretim paylaşımına açık bir kaynak değildir. Yalnız kamusal proje bağlantıları ve resmi belgeler eklenir.

## Açık kaynak bağlantıları

- [BizBize GitHub · İlk Firebase Spark kaynak kesiti](https://github.com/sanlibrk/BizBize/commit/104543f4b1488a21ef0f5a9e7128f846a6ea757c)
- [BizBize GitHub · 5 numaralı native arşiv kaynağı](https://github.com/sanlibrk/BizBize/commit/ab8be442ba1f9afdd260cde9de79596a1d0f520d)
- [GitHub Actions · Üç dilde iPhone simülatörü ekranları](https://github.com/sanlibrk/BizBize/actions/runs/47771051566)
- [Apple · App Review’a gönderim belgeleri](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app/)
- [Expo · Anlık bildirim hizmeti](https://docs.expo.dev/push-notifications/sending-notifications/)
- [Firebase · Firestore güvenlik kuralları](https://firebase.google.com/docs/firestore/security/get-started)

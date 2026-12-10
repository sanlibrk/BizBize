# BizBize Hasbihal: Konuşmacı notları

Burak Şanlı, Mobil Uygulama Geliştirme. 27 slayt. Durum kesiti: 10 Aralık 2026, 18.58 TSİ; 0.1.0 (5) Apple inceleme sırasında, otomatik yayın onaya bağlı. Bildirim sunucusu etkin değil.

[Etkileşimli sunum](BizBize_Sinif_Sunumu.html) · [PDF sunum](BizBize_Sinif_Sunumu.pdf) · [iOS yayın günlüğü](../SPARK_IOS_STATUS.md)

**15 dakikalık anlatım önerisi:** 1–6 ürün ve mimari, 7–12 kaynak kod, 15–19 bildirim ve test kanıtı, 21–25 App Store, 26–27 demo ve soru.

## 01. BizBize Hasbihal

**İki kişilik iletişim alanını iPhone mağaza başvurusuna taşımak**

Burak Şanlı, Mobil Uygulama Geliştirme. Bu sunum çalışan kaynakla, tasarlanan altyapıyla, Apple’a gönderilmiş paketle ve doğrulanmamış canlı yayınla ayrı ayrı ilgilenir.

## 02. 5 numara Apple inceleme sırasında

**10 Aralık 2026, 18.58 TSİ’de doğrulanan kesit**

2 geri çekildi. Kaynak ve mağaza paketi, onay ve fiilî yayın ayrı aşamalardır. Bu sunum güncel mağaza durumunu sorgulamaz; tarihli kanıtı gösterir.

## 03. Bir çift, tek özel alan

**Sohbet, yapılacak işler, tarihli anılar ve isteğe bağlı konum**

Kabul ölçütlerini kullanıcı hikâyesinden türettim: sadece üyeler özel alanı kullanmalı, konumu paylaşan kişi rızasını geri çekebilmeli. Fotoğraflı kapsam başka kaynak çizgisine aittir.

## 04. Aynı ürün, üç ayrı kaynak çizgisi

**iOS mağaza paketi Fastify/PostgreSQL ana daldan üretilmedi**

Ana daldaki PostgreSQL ve Android APK, iOS Build 5’in bileşeni değildir. Maliyet ve fotoğrafsız kapsam nedeniyle Auth ve Firestore ile ayrı yayın profili seçildi.

## 05. Ekranlar gerçek, sohbet örneği sentetik

**iPhone 17 Pro simülatöründen içe aktarılan üç yerelleştirme**

Görseller, GitHub Actions 47771051566’da çekilmiş özgün ürün ekranlarıdır ve ilk iOS tasarımının kanıtlarıdır. 5’in fiziksel cihaz ekranı ya da gerçek kullanıcı konuşması değildir. Dilde arayüz değişir, örnek mesajın metni çevrilmez.

## 06. iPhone’dan Firestore’a güven sınırı

**Expo Router ve React Native, kimlik ile veri erişimini farklı katmanlarda ele alır**

Kimliğe sahip olmanın özel çift verisine erişmek için tek başına yeterli olmadığını anlat. Firestore kuralları UID, doğrulanmış e-posta ve üyeliği kontrol eder. Ana dalın HTTP API’si bu diyagramda yoktur.

## 07. Eşleşme beklenirken yanlış ekran açılmaz

**Durum makinesi yalnız doğrulanmış çift ile sohbet rotasına geçer**

Gerçek koddan alıntı. Uygulamanın eski yerel çift işareti tek başına chat rotası açmaz; eksik veriyle davet ekranı da gösterilmez. Geciken veriyle kararsız yönlendirmeyi ayırdım.

[src/lib/pairStartup.ts kaynağı](https://github.com/sanlibrk/BizBize/blob/ab8be442ba1f9afdd260cde9de79596a1d0f520d/src/lib/pairStartup.ts#L15-L26)

## 08. Davet tek işlemle etkinleşir

**Eşzamanlı kabulde çift ve kullanıcı bağlantısı birlikte değişir**

İki istemci aynı daveti tüketmeye çalıştığında koşul işlem içinde yeniden okunur. Bu, kullanıcı kaydında ortak alanı olmayan bir çift üyeliği bırakmamayı amaçlar. Test kapsamını canlı yük iddiası olarak sunma.

[src/lib/sparkNotes.ts kaynağı](https://github.com/sanlibrk/BizBize/blob/ab8be442ba1f9afdd260cde9de79596a1d0f520d/src/lib/sparkNotes.ts#L178-L184)

## 09. Veri modelinde üyelik sınırdır

**Kullanıcı kaydı, çift alanına bir bağ tutar**

Hesap doğrulaması ve çift üyeliği aynı şey değildir. Engelleme ve bildirme ayrı güvenlik akışlarıdır. Kodda koleksiyon adları öğretim amaçlı gösteriliyor, gerçek kullanıcı kaydı yok.

## 10. İstemci kontrolü sunucu yetkisi değildir

**Cloud Firestore kuralları göndericiyi ve çiftin durumunu tekrar doğrular**

Kural katmanı kimliği ve üyeliği uygulamadan bağımsız değerlendirir. Bu erişim modeli, uçtan uca şifreleme iddiası değildir.

[firebase/firestore.spark.rules kaynağı](https://github.com/sanlibrk/BizBize/blob/ab8be442ba1f9afdd260cde9de79596a1d0f520d/firebase/firestore.spark.rules#L12-L16)

## 11. Rızayı kapatınca son kayıt silinir

**Onay değişikliği ve son ölçümün silinmesi tek işlemde yapılır**

Ön plan ve arka plan izni ayrıca yönetilir. Amaç daha sonra gelen eski ölçümü kabul etmemektir. Cihaz pil tüketimi veya fiziksel GPS doğrulaması yoktur.

[src/lib/sparkNotes.ts kaynağı](https://github.com/sanlibrk/BizBize/blob/ab8be442ba1f9afdd260cde9de79596a1d0f520d/src/lib/sparkNotes.ts#L192-L203)

## 12. Bitmemiş görev görünür kalır

**Görevleri ayırırken sohbet geçmişinin sırası korunur**

Fonksiyon, güncel mesajlar ile tamamlanması beklenenleri birleştirir. ID bazlı Map aynı kodun iki kez görünmesini engeller. Test yazım akışını sınayabilir; fiziksel cihaz onayı yerine geçmez.

[src/lib/pinnedTasks.ts kaynağı](https://github.com/sanlibrk/BizBize/blob/ab8be442ba1f9afdd260cde9de79596a1d0f520d/src/lib/pinnedTasks.ts#L4-L12)

## 13. Klavye, Anılar ve konum daha öngörülebilir

**Günlük kullanılan ekranlarda küçük ancak görünür değişiklikler**

Sohbet satırlarında gereksiz yeniden çizim de azaltıldı; cihaz hız iddiası yok. Kalıcı not metni arayüz dilinden bağımsızdır. İşletim sistemi tarafından sunulan izinlerin davranışı fiziksel testten ayrı kalır.

## 14. Cihaz kaydı süreli ve isteğe bağlı

**Bir kayıt, bir eşleşme ve bir etkin oturum**

Token kelimesi yapısal alan adıdır; örnek veya gerçek değer göstermiyoruz. Kurulan iOS altyapısının canlı teslimi doğrulanmadı.

[src/lib/chatPushDevice.ts kaynağı](https://github.com/sanlibrk/BizBize/blob/ab8be442ba1f9afdd260cde9de79596a1d0f520d/src/lib/chatPushDevice.ts#L40-L47)

## 15. Bildirim yolu sohbetten ayrı çalışır

**iOS kapalıyken uyarı için tasarlanan akış. Canlıya açılmadı.**

İstemcinin mesaj yazması iOS’a arka plan bildirimi gönderildiğini kanıtlamaz. Oluşturulan Worker kapalı; APNs anahtarı Expo’ya bağlı. Mesaj gövdesi, kullanıcı konumu ve gerçek belirteçler sunumda yok.

## 16. Bildirim kuyruğunu varsayılan olarak açmadım

**Üretim kuyruğu ayrı etkinleştirme koşuluna bağlı**

Gerçek kaynak kesitindeki release kural üreticisi. Etkinleştirme bildirim kuyruk yazımını yönetir; sohbet akışı bundan ayrı ele alındı. Deployment, Expo bağlantısı, teslimat ve sahadaki davranış birbirinden ayrılır.

[scripts/render-push-release-rules.mjs kaynağı](https://github.com/sanlibrk/BizBize/blob/ab8be442ba1f9afdd260cde9de79596a1d0f520d/scripts/render-push-release-rules.mjs#L16-L21)

## 17. Worker çalışmadan önce üç koşul arar

**Etkinleştirme, doğru proje ve gizli bağlantı tanımları**

Gizli değişkenlerin yalnız kaynakta görünen adları kullanılır, değerleri yoktur. Tekrarlı gönderi ve uygunsuz erişim için kurallar/kısa ömürlü hak tasarlandı. Expo bileti fiziksel telefon bildirimi kanıtı sayılmaz.

[services/chat-push/cloudflare-worker-release.mjs kaynağı](https://github.com/sanlibrk/BizBize/blob/ab8be442ba1f9afdd260cde9de79596a1d0f520d/services/chat-push/cloudflare-worker-release.mjs#L8-L16)

## 18. Az veri, daha dar işletim yükü

**Spark hedefi ve kullanıcı güveni, kapsam kararlarını belirledi**

Kotalar sıfır maliyetin süreceğini ya da üretim yükünün ölçüldüğünü göstermez. Bildirim genel metin kullanan bir tasarımdır. İçerik beyanı ve iOS gizlilik manifesti ayrı işlerdir.

## 19. Üç test koşusu, üç ayrı kanıt

**Sayıları tek başarı oranı olarak toplamıyorum**

Bu kayıttaki 70, 25 ve 3 birbirinden farklı kapsamları ölçer. Aynı kapsamı veya bütün sistemin doğruluğunu ispat etmez. Ek uygulama testi bu ders belgesi hazırlanırken yapılmadı.

## 20. Ne görsel, ne canlı kanıt?

**GitHub Actions çıktısı ile gerçek iPhone kabulünü ayırdım**

Simülatör Apple mağaza görselleri için kullanılabilir ancak gerçek cihazda alan koşullarını ölçmez. Gizli test verisini sınıfa taşımadan yalnız örnek görünümü gösteriyorum.

## 21. İmzalı paket yükleme ayrı, inceleme ayrı

**App Store Connect’te hangi adımın tamamlandığı ayırt edildi**

Paket yüklemenin anlamı Apple’ın dosyayı almasıdır. Sonraki teknik işleme hatası olabilir. Apple onayı ayrıca gözlenmeli ve Türkiye mağazasından indirilebilirlik ayrı doğrulanmalıdır.

## 22. 4 imzada takıldı, 5 teknik kontrolden geçti

**Bir iş akışının başarılı görünmesi Apple işlem garantisi değildir**

Düzeltme build 5 için Expo JS derlemesiyle Apple Distribution imzasını aynı adım saymamayı öğretir. Native iş akışı ab8be44 kesitinde görünür. 4’ün imzalı paket hatası, kodun çalışıp çalışmadığına ilişkin bir sonuç değildir.

## 23. Mağaza metinleri ve bölgeler ayrı işti

**Üç dil, ücretsiz fiyat, görünürlük ve AB bildirimi**

Metin ve görseller üç dilde kaydedildi. Mağaza sayfası, destek ve gizlilik bağlantıları ayrı kontrol listesine girer. Ülke seçimi veya AB durumunun biri bütün mağazalarda kullanılabilirlik garantisi değildir.

## 24. TestFlight dağıtım yolu, App Review değil

**5 yalnız geliştiricinin bulunduğu iç gruba eklendi**

TestFlight erişimi açmak, cihazda test yapıldığı sonucunu taşımaz. Kullanıcı yeni test beklemeden 5’i göndermeyi seçti. Başvuru notunda uzaktan bildirimin sunucuda etkin olmadığı belirtildi.

## 25. Eski 2 çekildi, yalnız 5 gönderildi

**Apple paneli tek öğeli başvuruyu inceleme sırasına aldı**

Apple panelinde sayısal derleme 5 ve Item Submitted sonucu ayrı doğrulandı. Üretim bildirim kapısı kapalı kalırken temel sohbet akışı ayrı çalışır. Bu tarihli kayıt canlı mağaza yayını değildir.

## 26. Sınıfta neyi gösterebilirim?

**Örnek dünya ile kullanım, gerçek kaynak ile teknik karar**

Demoyu hesap gerektirmeyen örnek dünya üzerinden yap. Yayın beklenirken mağazada varmış gibi anlatma. Gizli kişisel veriyi ve kullanıcı iletişimini paylaşma.

## 27. Kaynaklar ve tartışma

**Kod ve kanıtı izlenebilir bırakmak**

Teknik kaynakların bağlantıları HTML’de ilgili slaytta ve notlarda gösterilir. Ayrı iOS Spark dalı ile fotoğraflı Fastify/PostgreSQL ana dalını karıştırmıyorum.

## Birincil kaynaklar

- [Build 5 kaynak kesiti](https://github.com/sanlibrk/BizBize/commit/ab8be442ba1f9afdd260cde9de79596a1d0f520d)
- [Üç dilli simülatör görselleri](https://github.com/sanlibrk/BizBize/actions/runs/47771051566)
- [App Review’a gönderim](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app/)

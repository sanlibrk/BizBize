# Tek görünümlük fotoğraf temizliği

Gönderen **15 sn, 30 sn, 1 dk, 1 dk 30 sn veya 2 dk** seçer. Sunucu süreyi gönderim işlemi sırasında başlatır; cihazın saati ve temizliğin gerçekleşmesi, bu süreyi uzatamaz. Başarılı ilk açışta fotoğraf depodan silinir; süre aşılırsa içerik artık açılmaz, bir sonraki başarılı temizlikte depodan kaldırılır. Bu seçenek ekran görüntüsü alınmasını engellediği iddiası taşımaz.

## Test ve elle çalıştırma

Ayrı, yerel bir Firestore emülatörü başlatın. Üretim kimliği veya gerçek fotoğraflar kullanmayın:

```sh
npm --prefix firebase/functions ci
export FIRESTORE_EMULATOR_HOST=127.0.0.1:8185
node --test firebase/functions/view-once-expiry.emulator.test.mjs
BIZBIZE_VIEW_ONCE_EXPIRY_TARGET=emulator BIZBIZE_VIEW_ONCE_EXPIRY_PROJECT=demo-biz-expiry \
  node firebase/functions/run-view-once-expiry.mjs
```

Aynı tek seferlik komut, zamanlayıcının da giriş noktasıdır. Her çalışmada en fazla 16 aday okunur; silme öncesinde süre işlem içinde tekrar kontrol edilir. Sorgu ve işlem fotoğraf baytlarını seçmez. Çıktı sadece incelenen/silinen sayısı ve dolu sayfa uyarısıdır. Eşzamanlı veya tekrarlanan çalıştırma, silinmiş kaydı tekrar değiştirmez. Sonuç tam dolu ise kuyruk olabilir; arka arkaya dolu sonuç veya çalışmayan servis için uyarı tanımlayın.

## Üretime geçiş kapısı (henüz kurulmadı)

- Sahipliği ve veri işleme koşulları doğrulanmış, sürekli açık ve **ek maliyet getirmeyen** Linux ortamı; mevcut bildirim görevinin kimliği genişletilmez. Yeni kalıcı anahtar yerine mevcut, amaca özel doğrulanmış kimlik bilgisi (ADC); erişim ve ortam politikası ayrıca incelenir.
- Firestore Spark'ta yalnızca ilgili koleksiyon alanlarına ait indeks farkını gözden geçirip uygulayın. Diğer indeksleri koruyun. Firestore'un ücret gerektiren TTL politikasını etkinleştirmeyin. 5 dakikalık, sınırlı silmeler günlük Spark yazma/okuma/silme kotasına göre izlenir; üretim kullanımına kapasite garantisi değildir.
- Korunan ortam dosyasına hedef projeyi ve `BIZBIZE_VIEW_ONCE_EXPIRY_TARGET=production` değerini ekleyin. Ayrı canlı yetkilendirme ve doğrulama geçince `BIZBIZE_VIEW_ONCE_EXPIRY_ENABLED=true` ekleyin. Sanal veya gerçek kullanıcı içeriğini dış servise aktarmayın.
- Ünite ve zamanlayıcıyı bu ortamda kurun; bir sentetik kayıtla manuel/saatli silmeyi ve süresi dolmamış kaydın korunmasını doğrulayın. Servisi veya zamanlayıcıyı durdurmak, yeni fotoğrafların kabulünü durdurma alarmı tetiklemeli. Gecikmiş temizlikte bile açma süresi sunucuda korunur.
- [Gizlilik ve yayın kontrolleri](../../docs/app-store-0.1.3/privacy-and-rights-release-gates.md), hesap kapatma/engelleme, gerçek çiftli iPhone testi ve mağaza doğrulamaları ayrı yayın kapılarıdır. Bunlar tamamlanmadan medya gönderimi açılmaz.

## Canlı Firestore durumu

19 Aralık 2026: Canlı proje konsolunda `viewOncePayloads.expiresAt` için koleksiyon grubu artan sıralama indeksi kaydedildi (oluşturma işlemi başlatıldı); `viewOncePayloads.bytes` için koleksiyon indeksleri kapatıldı. Mevcut koleksiyonların ayarları, Firestore güvenlik kuralları ve faturalandırma değiştirilmedi. Yeni medya kabulü, çalışma ortamı ve zamanlayıcı doğrulanmadan açılmadı.

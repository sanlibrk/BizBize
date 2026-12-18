# Çıkartma gönderimi ve katalog

0.1.2 iPhone test paketi, Firestore'a çıkartma için `sticker_id` (özel çıkartmada `photo_sticker` ve görsel alanları) yazıyor. Paketin gönderdiği zaman ve teslim alanları da eski kurallar tarafından kabul edilmiyor. Tarihsel canlı kural kopyasında sorun tekrarlandı; bu kopya bugün canlıda ne olduğunu tek başına kanıtlamaz.

Dar kapsamlı kural adayı yalnız sohbet mesajı okuma ve oluşturma koşullarını değiştirir. Eşleşme, mesaj güncelleme ve bildirim kuyruğu kurallarının geri kalanı korunur. Çıkartma gönderimi için aktif eşleşme, doğrulanmış üyelik ve engel denetimi geçerlidir. Katalog değişikliği ve sunucu kuralı birbirinden bağımsızdır: kurallar düzeltilirse aynı pakette gönderim tekrar denenebilir; yeni kategori başlıkları için güncel istemci gerekir.

## Yerel doğrulama

```bash
git show 266727b:firebase/rules-candidates/ios-0.1.1-build7.release-candidate.rules > /tmp/biz-saved.rules
node scripts/prepare-sticker-hotfix.mjs /tmp/biz-saved.rules /tmp/biz-sticker.release-candidate.rules
firebase --config firebase.spark.json emulators:exec --only firestore --project demo-yanyana \
  'BIZBIZE_LIVE_RULES_SNAPSHOT=/tmp/biz-saved.rules BIZBIZE_TASK_RULES_CANDIDATE=/tmp/biz-sticker.release-candidate.rules node --import tsx --test tests/live-chat-rules-compat.test.ts tests/chat-stickers.test.ts'
```

Üretimden önce Firebase Console'daki **yayımlanmış** kuralı indirin; aynı üreticiyi bu dosyaya çalıştırın. Özet farklıysa dağıtmayın: canlı kuralı karşılaştırın ve farkı yeniden test edin. Geri dönüş için yayımlanmış kuralın kopyasını alın. Firebase'de uygulanırsa iPhone'daki iki eşleşmiş hesapta normal mesaj, hazır ve kişisel çıkartmayı iki yönde ve uygulamayı yeniden açtıktan sonra doğrulayın. Apple gönderimi bu düzeltmenin parçası değildir.

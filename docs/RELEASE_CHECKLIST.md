# TestFlight ve App Store yayın hazırlığı

## Kaynakta tamamlananlar

- [x] Sohbet açılışı, Konum ve Anılar sekmeleri, tarihli metin notları ve isteğe bağlı takvim.
- [x] Türkçe, İngilizce ve Almanca uygulama metinleri ve iOS konum izin açıklamaları.
- [x] Spark planında Authentication ve Firestore, fotoğrafsız yayın profili.
- [x] Uygulama içi şifre sıfırlama, içerik bildirme, engelleme ve hesap silme.
- [x] Mesaj, görev ve anı notları için temel istemci metin filtresi.
- [x] Spark veri beyanı taslağı, üç dilde mağaza metinleri, gizlilik ve destek adresleri, inceleme notları.

## Yerel iOS doğrulaması

Expo iOS prebuild, uygulamanın `PrivacyInfo.xcprivacy` dosyasını ve Türkçe, İngilizce, Almanca `InfoPlist.strings` dosyalarını üretti. İmzalı paketteki SDK manifestleri ve App Store Connect beyanları aşağıdaki adımlarda doğrulanır.

## Hesap ve dağıtım doğrulaması

- [ ] Gerçek Spark üretim ortamı ve EAS projesi bağlandı. Apple uygulama kimliği ve imzalama yetkisi doğrulandı.
- [ ] İçerik bildirimlerini kimin izleyeceği ve destek başvurularının yanıtlanması doğrulandı.
- [ ] İmzalı iOS paketinin gizlilik manifesti, SDK bildirimleri ve izin yerelleştirmeleri incelendi.
- [ ] App Store Connect’te üç dilin metadata ve ekran görüntüleri, yaş derecelendirmesi, App Privacy ve export compliance tamamlandı.
- [ ] İnceleme hesapları ve inceleme iletişim bilgileri özel alanlara girildi.
- [ ] Paket App Store Connect’e yüklendi ve App Review’a gönderildi.

## Komut sırası

```bash
npm ci
npm run lint
npm run typecheck
npm run test:release
npm test
npx firebase emulators:exec --config firebase.spark.json --project demo-biz-spark --only firestore "node --import tsx --test tests/spark-rules.test.ts"
npm run ios:check
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios --profile production
```

EAS production ortamında `EXPO_PUBLIC_FIREBASE_PRODUCT=spark-notes`, `EXPO_PUBLIC_FIREBASE_USE_EMULATORS=0`, gerçek Firebase istemci alanları, kayıtlı bundle identifier ve EAS proje kimliği kullanılır. Yapılandırma alanları için [Spark rehberine](FIREBASE_SPARK.md) bakın.

EAS Submit paketi App Store Connect’e iletir. Apple incelemesine gönderme ve mağaza yayını App Store Connect’te yönetilir.

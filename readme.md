# AgenticHero · Agent Vault

Hafif, tarayıcıda çalışan yerel sohbet arşivi ve OpenCode profili düzenleyicisi. Türkçe Liquid Glass arayüz. MongoDB, Docker, hesap açma veya model anahtarı gerekmez. **AgenticHero bir model değildir**: Hyper, Focus ve Review profilleri aynı model için farklı kurallar seçer; model ağırlıklarını değiştirmez.

## Çalıştır

Node.js 22+ ile `node server.mjs`, sonra `http://127.0.0.1:4317`. Önceden derlenmiş tarayıcı ayrıştırıcısı depoda; çalıştırmak için npm install gerekmez. Test: `npm test`. Ayrıştırıcıyı yeniden üretmek için `npm ci --ignore-scripts` ve `npm run build:parser`.

## Akışlar

- **Klasörü tara:** Yalnızca kullanıcının seçtiği klasör veya dosyalar. Tarama ad, boyut ve izin verilen biçimleri kontrol eder. Dosya içeriği, adayları işaretleyip **Seçilenleri içe al** dedikten sonra okunur. ChatGPT JSON dışa aktarımlarının etkin konuşma dalı, Codex ve Claude Code JSONL, Antigravity/Gemini’nin tanınan açık metin dışa aktarımları, OpenCode JSON ve düz metin desteklenir. Özel veritabanlarını açmaz; her sağlayıcının her dışa aktarım biçimi desteklenmez.
- **AgenticHero:** Modu aç, profil ve görev seç. Kuralları OpenCode sohbetine kopyala. İstersen ayrı onayla seçtiğin projede `.opencode/skills` altına özgün metin skill’lerini ekle; var olan dosyalar korunur. Hyper, OpenCode zaten yetki verdiğinde sınırlı alt ajan incelemesi önerebilir. Panel kendisi model çağırmaz, paralel ajan başlatmaz veya OpenCode’un izinlerini değiştirmez.
- **Obsidian:** Bir vault klasörü seç; üst düzey Markdown dosyalarını metin olarak oku. Seçili sohbeti yalnızca onaydan sonra **Agent Vault/** altında yeni bir not olarak yaz. Obsidian URI bağlantısı, uygulama kuruluysa ve vault adı kayıtlıysa açılır. Klasör yazma özelliği Chromium tabanlı, dosya erişimi destekleyen tarayıcılar içindir; Markdown indirme alternatifidir.
- **Skills Hub:** `skills.sh/sahip/depo/skill` bağlantısından açık GitHub deposunun commit’ini çöz, `SKILL.md` metnini önizle, onayla kitaplığa al. Üçüncü taraf komutları kurulmaz veya çalıştırılmaz; bunlar AgenticHero kurallarına otomatik katılmaz.
- **Yedek:** AES-256-GCM ve PBKDF2 ile şifrele; indir veya kullanıcının seçtiği bir eşitlenen klasöre yaz. Tarayıcı arşivi yaklaşık 3 MB metinle sınırlıdır. Yerel tarayıcı arşivi şifreli değildir; cihazı ve tarayıcı profilini paylaşıyorsan özel sohbet aktarma. 5 TB hesabına doğrudan bağlantı ve otomatik eşitleme yok.

## Vercel

GitHub’dan **New Project → Import**, framework **Other**. `vercel.json` statik `public/` çıktısını kullanır; API anahtarı veya özel env değeri yoktur. HTTPS üzerinde arşiv tarayıcıda kalır. Panel yerel desktop uygulamalarını kendi başına taramaz. Bu sürüm için canlı Vercel yayınını doğrulamadık.

## Git dalları ve güvenlik

`main` yayın, `develop` entegrasyon, `feat/*` özellik dalları. PR’lar önce `develop` dalına. Açık kaynak depoya kişisel sohbetler, anahtarlar, kullanıcı klasörleri, referans videoları veya dışarıdan alınmış özel sistem talimatları eklenmez.

Tarayıcı ayrıştırıcısı [agent-session-format](https://github.com/Atituiset/agent-session-format) 0.8.0 ve Zod 4.4.3 kaynaklarından paketlenmiştir; ayrı lisanslar `public/licenses` altında. Proje MIT.

Daha fazla sağlayıcı, canlı ajan çalıştırma ve gerçek model karşılaştırması için [yol haritası](docs/ROADMAP.md).

# AgenticHero · Agent Vault

Hafif, tarayıcıda çalışan yerel sohbet arşivi ve OpenCode profili düzenleyicisi. Türkçe Liquid Glass arayüz. MongoDB, Docker, hesap açma veya model anahtarı gerekmez. **AgenticHero bir model değildir**: Hyper, Focus ve Review profilleri aynı model için farklı kurallar seçer; model ağırlıklarını değiştirmez.

## Çalıştır

Node.js 22+ ile `node server.mjs`, sonra `http://127.0.0.1:4317`. Önceden derlenmiş tarayıcı ayrıştırıcısı depoda; çalıştırmak için npm install gerekmez. Test: `npm test`. Ayrıştırıcıyı yeniden üretmek için `npm ci --ignore-scripts` ve `npm run build:parser`.

## İlk deneme

1. Edge veya Chrome kullan. Sohbetler → Dışa aktarımları seç ile bir JSON dosyası seç. Örnek içerik `{"messages":[{"role":"user","content":"CSS düzenini kontrol et"}]}`. Adaylar ad, tahmini kaynak, boyut ve dosya tarihini gösterir. Yalnızca işaretleyip onayladığın dosyalar okunur.
2. Kontrol Merkezi’nde AgenticHero’yu aç. Model etiketi yalnızca önizlemedir. Hyper işin kapsamına göre plan, hata ayıklama, tasarım ve test seçer. Focus küçük değişiklik, Review salt okunur inceleme ister. Review bir metin talimatıdır, işletim sistemi erişimini kısıtlamaz.
3. Görevi ve kuralları incele. **Profili projeye uygula** ile proje kökünü seç ve onayla. Yeni [AGENTS.md](https://opencode.ai/docs/instructions/) görev dahil kalıcıdır, diğer uyumlu araçlar da okuyabilir. Gizli bilgi girme. Yeni [skill dosyaları](https://opencode.ai/docs/skills/) `.opencode/skills/<id>/SKILL.md` altında oluşturulur. Çakışma kurulumu durdurur. Bu durumda kuralları elle kopyalayabilirsin. OpenCode’u bu kökte yeni oturumla aç. Model ve izin ayarları korunur.
4. Obsidian’da Vault seç. Sohbetler’de kaydı açıp **Vault’a kaydet** ile yeni bir Markdown dosyası oluştur. Kısa not için Obsidian’daki metin alanını kullan. Yeni dosyalar `Agent Vault/` altına gider. Panel yalnızca üst dizindeki ilk 200 Markdown dosyasını listeler, tek not önizlemesi 256 KB ile sınırlıdır. Bağlam düğmesi yalnızca seçili notu panoya kopyalar. Klasör API’si yoksa sohbeti Markdown olarak indir.
5. Kapatırken aynı projeyi seçip geri almayı onayla. Bu işlem değişmiş dosyada durur, boş klasörler kalabilir. İptalde profil diskte kalır. Kayıt tek proje için aynı tarayıcı ve adreste tutulur. Önizleme değişiklikleri diske kendiliğinden yazılmaz. Tarayıcı verisini temizlemeden önce geri al. Kayıt kaybolursa oluşturulan dosyaları elle kontrol et. Aynı isimli klasörlerde tam yolu seçicide doğrula.

## Kapsam ve sınırlar

- ChatGPT JSON etkin dalı, Codex JSONL session_meta ve response_item, Claude Code JSONL message, OpenCode JSON info ve parts, Gemini CLI JSON messages için sentetik örnekler var. Görünür kullanıcı ve asistan metinleri, kaynakta varsa oturum kimliği ve zaman korunur. Ekler, araç çıktıları ve diğer dallar arşivlenmez. Antigravity ve Freebuff için TXT veya MD not aktarımı kullan. Özel veritabanları ve yerel oturumlar taranmaz.
- 200 aday, dosya başına 8 MiB, tarayıcıda 1000 sohbet, 200 skill ve toplam 3 milyon JSON karakteri üst sınırı var. Tarayıcı kotası daha düşük olabilir. Aynı oturumun yeni sürümü de yinelenen sayılır. Kaynağı sakla. Yalnızca paylaşılabilir metin seç, mesaj içindeki sırlar otomatik temizlenmez.
- Skills Hub, onayla GitHub’a açık depo sorgusu yapar. Sabit commit, ilk 50 dosya, varsa kök lisans yolu ve SKILL.md metni gösterilir. Lisans şartlarını ve içeriği kendin incele. Metni kitaplığa ekle, projeye ayrıca onayla. Betikler ve bağımlılıklar taşınmaz. Eski sürüme dönmek için kitaplıkta kurulu kaydı seçip kaldır, ardından önceki kaydı seçip kur. Dosya değiştirilmişse kaldırma durur.
- Patron paneli en fazla iki salt okunur yerel kontrol çalıştırır. Tarayıcı işçisi süre dolunca veya iptalde sonlandırılır. Sonuçlar sayfa yenilenene kadar görünür. Gerçek model veya alt ajan başlatılmaz.
- Yerel arşiv şifresizdir. Parolalı AES-256-GCM ve PBKDF2 yedeği yalnızca sohbetler ve skill kitaplığını kapsar. Geri yükleme mevcut kayıtları koruyarak birleştirir. İndir veya elle eşitlenen klasöre yaz. Bulut hesabı bağlı değil. Yerel silme, eski yedekleri, kaynak dosyayı ve Obsidian notlarını etkilemez.

## Doğrulama

`npm test` Node testlerini çalıştırır. Windows, Edge ve uv ile `uv run --with playwright test/browser.py` ayrı bir geçici tarayıcıda yerel sunucuyu 14317 portunda sınar. Klasör seçici tarayıcının geçici dosya alanına yönlendirilir. GitHub yanıtları sentetiktir. Gerçek OpenCode, masaüstü Obsidian ve bulut hesabı bu testin dışındadır.

[Ölçüm planı ve açık kaynak başvuru taslağı](docs/EVALUATION.md)

## Vercel

GitHub’da fork oluştur. Özellik main’e geçmediyse fork’a bu dalı da dahil et. Vercel’de **New Project → Import**, framework **Other**. Önizleme için feat/agentic-hero-vault, üretim için main dalını kullan. `vercel.json` statik `public/` çıktısını kullanır; API anahtarı veya özel env değeri yoktur. HTTPS üzerinde arşiv tarayıcıda kalır. Panel yerel desktop uygulamalarını kendi başına taramaz. Bu sürüm için canlı Vercel yayınını doğrulamadık.

## Git dalları ve güvenlik

`main` yayın, `develop` entegrasyon, `feat/*` özellik dalları. PR’lar önce `develop` dalına. Açık kaynak depoya kişisel sohbetler, anahtarlar, kullanıcı klasörleri, referans videoları veya dışarıdan alınmış özel sistem talimatları eklenmez.

Tarayıcı ayrıştırıcısı [agent-session-format](https://github.com/Atituiset/agent-session-format) 0.8.0 ve Zod 4.4.3 kaynaklarından paketlenmiştir; ayrı lisanslar `public/licenses` altında. Proje MIT.

Daha fazla sağlayıcı, canlı ajan çalıştırma ve gerçek model karşılaştırması için [yol haritası](docs/ROADMAP.md).

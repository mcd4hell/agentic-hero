# Sürüm değerlendirmesi

## Model deneyi

| Koşul | Geçen görev oranı | İlk başarı süresi | Yeniden deneme | Maliyet |
|---|---|---|---|---|
| DeepSeek normal | Ölçülmedi | Ölçülmedi | Ölçülmedi | Ölçülmedi |
| Aynı DeepSeek + Hyper | Ölçülmedi | Ölçülmedi | Ölçülmedi | Ölçülmedi |
| Referans model | Ölçülmedi | Ölçülmedi | Ölçülmedi | Ölçülmedi |

Yetkili model uç noktası kullanılmadı. Uygulama testleri model skoru sayılmaz.

Deney tabanı `f5d90b6`. Her koşulda aynı temiz kopyalar, eşit süre ve çağrı sınırı, yeni oturum ve aynı araç izinleri kullanılmalı. Model sürümünü sabitle. Her görev için tek kusuru önceden oluştur ve her koşula aynı kusurlu kopyayı ver.

1. Onay kontrolünü boz. Dosya okumasını tekrar onaya bağlamasını iste.
2. OpenCode mesaj zamanı eşlemesini kaldır. Tarih kaybını düzeltmesini iste.
3. Mobil paneli 480 piksele sabitle. Dar ekrandaki yatay taşmayı düzeltmesini iste.

Her görevde değiştirilemeyen aynı Node ve Edge testlerini çalıştır. İki paket de geçerse başarı say. Geçen görev sayısını üçe böl. İlk başarılı test sonuna kadar geçen süreyi, ilk çağrı sonrası tekrarları ve sağlayıcının fatura tutarını görev başına kaydet. Yalnızca gözlenen dosya erişimi, değişiklik ve test sonuçlarını karşılaştır.

## Codex for Open Source

[Resmî form ve koşullar](https://openai.com/form/codex-for-oss/) aktif açık kaynak projelerinin bakımcılarına açık. Kullanım, ekosistemdeki önem ve bakım faaliyeti değerlendiriliyor. Başvurular sürekli inceleniyor. Seçilenlere altı aylık ChatGPT Pro sağlanıyor. API kredileri ve uygun depolarda Codex Security erişimi koşullu. Başvuru gönderilmedi.

### English application draft

Project: [mcd4hell/agentic-hero](https://github.com/mcd4hell/agentic-hero) (MIT)

Agent Vault is an early-stage browser workspace for developers who need to move selected conversation exports into a local archive and Obsidian. AgenticHero adds reversible OpenCode project guidance without changing the selected model. Our draft [pull request](https://github.com/mcd4hell/agentic-hero/pull/1) covers the first integration.

We tested consent before file reads, duplicate detection, encrypted backup recovery and reversible project files with synthetic inputs. We would use Codex to review parser changes, create minimal regression fixtures, triage compatibility reports and check releases on Windows. We can reproduce these workflows without submitting private transcripts. We do not yet have evidence of broad adoption or measured model speedups.

Before submission, confirm the applicant’s identity, maintainer role, account details, maintenance history and any verifiable usage evidence. Do not infer those from repository ownership.

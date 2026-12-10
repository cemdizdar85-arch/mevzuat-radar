# Canlı tahta dersleri — 5 örnek soru sayfası (ornek-smmm.html · ornek-sgs.html)

Oynatıcı: `canli-tahta.js` (kök). Dersi olmayan, dosyası eksik ya da sesi bozuk soruda eski çözüm olduğu gibi görünür.

Bir soruya ders bağlamak için bu klasöre:

| Dosya | Ne |
|---|---|
| `liste.json` | `{ "<soru id>": "<ad>" }` — soru id sayfadaki `SORULAR[].id` (ör. `smmm-w3-fmuh-zor/kp-01`) |
| `<ad>.json` | ders: `oku`, `coz`, `kapx` + `cizim[]` (şema: `_yerel-veri-kasasi/konu-dersi/canli-tahta/_is/BICIM-SEMA-1012.md`) |
| `<ad>__oku.mp3` · `<ad>__coz.mp3` · `<ad>__kapx.mp3` | MERT v3 sesi; metni olan her bölüm için |
| `<ad>__oku-hizalama.json` · `__coz-` · `__kapx-` | ElevenLabs with-timestamps cevabı (`alignment` ya da düz `characters` + `character_start_times_seconds`) |

`<ad>` yalnız harf, rakam, `-`, `_`, `.` içerir. Hizalamada bulunamayan `ifade` konsola yazılır: `window.__canliTahta.eksik`.

- 10.12 ÖLÇÜLDÜ: ElevenLabs hizalama dosyası sesin kendisini de taşıyor (audio_base64, ders başına 1-2 MB) ve canlıda 12 sn indi. Yayına yalnız `{"alignment":{characters, character_start_times_seconds, character_end_times_seconds}}` konur (ders başına ~30-50 KB).

# Foto poklad – offline PWA (stav k 25. 12. 2026)
Hra na hľadanie pokladu: organizátor odfotí miesta s nápovedami, pošle súbor hra-poklad.json, každý hľadá na svojom telefóne v ľubovoľnom poradí.
- share.js: zverejnenie hry pod kódom (AES-GCM, kľúč aj id z kódu cez PBKDF2); qr.js: qrcode-generator 1.4.4 (MIT); jsqr.js: jsQR 1.4.0 (Apache-2.0) pre skener v appke.
- worker/: Cloudflare Worker + KV, zašifrované hry na 30 dní; nasadenie `cd worker && npx wrangler deploy`.
- Preklad nápovied: Worker `POST /t` (Workers AI, gpt-oss-120b, bezplatný denný limit); v hre `hint` (originál), `src`, `tr`, `trOf`. Hráč vidí nápovedu v jazyku appky. Prekladá sa samo po odfotení (`auto` v hre, predvolene zapnuté).
- i18n.js: texty sk/en/ru (rovnaké kľúče vo všetkých jazykoch), voľba jazyka v localStorage.
- index.html: UI, IndexedDB. Režim Vnútri: teplo/zima z fotiek (zábery pokladu + okolie), GPS sa neukladá. Režim Vonku: vyhladená GPS. Staré hry bez `mode` = Vonku.
- Moje hry: `games`, každá hra má v IndexedDB záznam `g:<id>`; `S` drží hranú hru a obrazovku. Opätovné zverejnenie použije ten istý kód.
- Späť: `UP` určuje nadradenú obrazovku, `sync()` podľa nej drží históriu prehliadača, takže swipe = tlačidlo späť. Novú obrazovku pridaj do `UP`.
- Poradie pokladov je na každom telefóne náhodné (`S.order`), zamieša sa pri otvorení hry.
- match.js: ORB + RANSAC, vracia počet zhodných bodov; PASS 15 = nájdené, NEAR 11 = blízko; `selfScore` pri tvorbe overí, či sa vec dá spoznať. Ladené na fotkách Middlebury stereo 2005/2006 (21 scén). sw.js: offline cache (pred každým nasadením spusti `scripts/bump-version.sh`; číslo vidno dole na úvode).
- Otestované len v headless Chromium na syntetických obrázkoch, nie na telefóne.
## Ďalšie kroky
1. Hotovo: nasadené na https://surikman.github.io/foto-poklad/ (GitHub Pages, main, root).
2. Vyskúšať na iPhone/Androide: foťák, poloha, zdieľanie súboru.
3. Na reálnych fotkách z telefónu doladiť PASS a NEAR v match.js.

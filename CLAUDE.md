# Foto poklad – offline PWA (stav k 25. 12. 2026)
Hra na hľadanie pokladu: organizátor odfotí miesta s nápovedami, pošle súbor hra-poklad.json, každý hľadá na svojom telefóne v ľubovoľnom poradí.
- share.js: zverejnenie hry pod kódom (AES-GCM, kľúč aj id z kódu cez PBKDF2); qr.js: qrcode-generator 1.4.4 (MIT).
- worker/: Cloudflare Worker + KV, zašifrované hry na 30 dní; nasadenie `cd worker && npx wrangler deploy`.
- i18n.js: texty sk/en/ru (rovnaké kľúče vo všetkých jazykoch), voľba jazyka v localStorage.
- index.html: UI, IndexedDB, GPS teplo/zima; match.js: ORB + RANSAC, limit 90 %; sw.js: offline cache (pri zmene súborov zvýš verziu V).
- Otestované len v headless Chromium na syntetických obrázkoch, nie na telefóne.
## Ďalšie kroky
1. Hotovo: nasadené na https://surikman.github.io/foto-poklad/ (GitHub Pages, main, root).
2. Vyskúšať na iPhone/Androide: foťák, poloha, zdieľanie súboru.
3. Na reálnych fotkách vonku doladiť percent() v match.js.

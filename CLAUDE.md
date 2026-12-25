# Foto poklad – offline PWA (stav k 25. 12. 2026)
Hra na hľadanie pokladu: organizátor odfotí miesta s nápovedami, pošle súbor hra-poklad.json, každý hľadá na svojom telefóne v ľubovoľnom poradí.
- share.js: zverejnenie hry pod kódom (AES-GCM, kľúč aj id z kódu cez PBKDF2); qr.js: qrcode-generator 1.4.4 (MIT); jsqr.js: jsQR 1.4.0 (Apache-2.0) pre skener v appke.
- worker/: Cloudflare Worker + KV, zašifrované hry na 30 dní; nasadenie `cd worker && npx wrangler deploy`.
- Preklad nápovied: Worker `POST /t` (Workers AI, gpt-oss-120b, bezplatný denný limit); v hre `hint` (originál), `src`, `tr`, `trOf`. Hráč vidí nápovedu v jazyku appky. Prekladá sa samo po odfotení (`auto` v hre, predvolene zapnuté).
- Účty: správca (heslo) a tvorcovia (16-znakový kód `#t-…`), hráči sa neprihlasujú. Bez účtu sa nedá zverejniť, zrušiť zverejnenie ani preložiť. `acc` je v IndexedDB, obrazovky v `accountScreen`. Pri zverejnení sa pribalí `X-Box` = kód a názov hry pre súkromný kľúč správcu, server ich neprečíta.
- Zabudnuté heslo správcu: `cd worker && npx wrangler kv key delete a:admin --binding GAMES --remote`, nový `npx wrangler secret put SETUP` (16 znakov z ABC v share.js) a otvoriť `…/foto-poklad/#s-<SETUP>`. Hry zverejnené predtým sa už nedajú otvoriť, len zmazať.
- i18n.js: texty sk/en/ru (rovnaké kľúče vo všetkých jazykoch), voľba jazyka v localStorage.
- index.html: UI, IndexedDB. Režim Vnútri: teplo/zima z fotiek (zábery pokladu + okolie), GPS sa neukladá. Režim Vonku: vyhladená GPS. Staré hry bez `mode` = Vonku.
- Moje hry: `games`, každá hra má v IndexedDB záznam `g:<id>`; `S` drží hranú hru a obrazovku. Opätovné zverejnenie použije ten istý kód.
- Späť: `UP` určuje nadradenú obrazovku, `sync()` podľa nej drží históriu prehliadača, takže swipe = tlačidlo späť. Novú obrazovku pridaj do `UP`.
- Poradie pokladov je na každom telefóne náhodné (`S.order`), zamieša sa pri otvorení hry.
- match.js: ORB + RANSAC, vracia počet zhodných bodov; PASS 15 = nájdené, NEAR 11 = blízko; `selfScore` pri tvorbe overí, či sa vec dá spoznať. Ladené na fotkách Middlebury stereo 2005/2006 (21 scén). sw.js: offline cache (pred každým nasadením spusti `scripts/bump-version.sh`; číslo vidno dole na úvode).
- Otestované len v headless Chromium na syntetických obrázkoch, nie na telefóne.
- Režim Rovnaká fotka (`kind:'same'` v hre, inak Poklad): hráč vidí fotku a čo najrýchlejšie odfotí to isté miesto. Stav: `S.t0`, `S.end`, `S.queue` (prvá je na rade, skip ju vráti náhodne neskôr), `S.shots`; obrazovka `race` (`raceScreen`). Hviezda = −10 s, po chybe 5 s zámok. Vonku GPS odmietne miesto ďalej ako 80 m.
- Vylepšiť (`S.redo`, `S.fix`, `improve`; pred fotením sa ukáže celý originál): uznaná fotka s 1–2 hviezdami sa dá odfotiť znova, kým hráč neodfotí alebo nepreskočí ďalšiu. Pri poslednej fotke hra čaká na Dokončiť a ráta sa čas ponechaného pokusu.
- match.js `compare` + `framing`: posun, priblíženie a natočenie záberu; SAME 28 = uznané. Ladené len na vygenerovaných miestnostiach, nie na skutočných fotkách. Obrazovka fotky ukazuje po skúške „Zhoda“ a „odchýlka“, podľa nich doladiť.
## Ďalšie kroky
1. Hotovo: nasadené na https://surikman.github.io/foto-poklad/ (GitHub Pages, main, root).
2. Vyskúšať na iPhone/Androide: foťák, poloha, zdieľanie súboru.
3. Na reálnych fotkách z telefónu doladiť PASS a NEAR v match.js.
4. Rovnaká fotka: skúška na telefónoch, potom spoločný štart a živé poradie (treba rozšíriť worker).

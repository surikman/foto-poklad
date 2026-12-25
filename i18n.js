// texty appky; nový jazyk = nový blok s rovnakými kľúčmi
const TEXT = {
  sk: {
    title: 'Foto poklad', loading: 'Pripravujem porovnávanie fotiek… (prvýkrát to chvíľu trvá)', loadFail: 'Nepodarilo sa načítať appku. Otvor ju raz s internetom.',
    busy: 'Pracujem…', retry: 'Nepodarilo sa, skús znova.', noGps: '📡 Poloha nie je k dispozícii',
    burning: '🔥 Horí!', warm: '♨️ Teplo', mild: '😐 Vlažno', cold: '🥶 Zima',
    fewDetails: 'Na fotke je málo detailov, telefón by ju nespoznal. Odfoť to zblízka aj s okolím.',
    hintPh: 'Nápoveda k pokladu', makeIntro: n => `Poklad č. ${n}: napíš nápovedu a odfoť ho.`, shootTreasure: '📷 Odfotiť poklad',
    noHintItem: '(bez nápovedy)', gpsSaved: '📍 poloha uložená', gpsNone: 'bez polohy', del: 'Zmazať', share: '📤 Poslať hru ostatným', playHere: 'Hrať na tomto telefóne', back: 'Späť',
    allFound: n => `🏆 Máš všetky! Body: ${n}`, score: (n, m) => `Body: ${n} z ${m}`, pick: 'Vyber si, ktorú nápovedu začneš:', treasure: n => `Poklad ${n}`, home: 'Domov',
    noHint: 'Bez nápovedy', found: '✅ Nájdený!', match: (p, l) => `Zhoda ${p} % (treba ${l} %)`, shootFind: '📷 Odfotiť nález', others: '⬅️ Ostatné poklady',
    search: '🔍 Hľadať poklady', openFile: '📥 Nahrať hru zo súboru', make: '🙈 Vytvoriť hru', clearDraft: 'Vymazať moju rozrobenú hru',
  },
  en: {
    title: 'Photo Treasure', loading: 'Getting photo matching ready… (the first time takes a while)', loadFail: 'The app could not load. Open it once with internet.',
    busy: 'Working…', retry: 'That did not work, try again.', noGps: '📡 Location is not available',
    burning: '🔥 Burning hot!', warm: '♨️ Warm', mild: '😐 Lukewarm', cold: '🥶 Cold',
    fewDetails: 'The photo has too few details for the phone to recognise. Take it close up, with some surroundings.',
    hintPh: 'Hint for the treasure', makeIntro: n => `Treasure no. ${n}: write a hint and take a photo.`, shootTreasure: '📷 Photograph the treasure',
    noHintItem: '(no hint)', gpsSaved: '📍 location saved', gpsNone: 'no location', del: 'Delete', share: '📤 Send the game to others', playHere: 'Play on this phone', back: 'Back',
    allFound: n => `🏆 You found them all! Points: ${n}`, score: (n, m) => `Points: ${n} of ${m}`, pick: 'Pick a hint to start with:', treasure: n => `Treasure ${n}`, home: 'Home',
    noHint: 'No hint', found: '✅ Found!', match: (p, l) => `Match ${p}% (${l}% needed)`, shootFind: '📷 Photograph your find', others: '⬅️ Other treasures',
    search: '🔍 Look for treasures', openFile: '📥 Load a game from a file', make: '🙈 Create a game', clearDraft: 'Delete my unfinished game',
  },
  ru: {
    title: 'Фотоклад', loading: 'Готовлю сравнение фотографий… (в первый раз это займёт время)', loadFail: 'Не удалось загрузить приложение. Откройте его один раз с интернетом.',
    busy: 'Работаю…', retry: 'Не получилось, попробуйте ещё раз.', noGps: '📡 Геолокация недоступна',
    burning: '🔥 Горячо!', warm: '♨️ Тепло', mild: '😐 Прохладно', cold: '🥶 Холодно',
    fewDetails: 'На фото мало деталей, телефон его не узнает. Снимите ближе и вместе с окружением.',
    hintPh: 'Подсказка к кладу', makeIntro: n => `Клад № ${n}: напишите подсказку и сфотографируйте его.`, shootTreasure: '📷 Сфотографировать клад',
    noHintItem: '(без подсказки)', gpsSaved: '📍 место сохранено', gpsNone: 'без геолокации', del: 'Удалить', share: '📤 Отправить игру другим', playHere: 'Играть на этом телефоне', back: 'Назад',
    allFound: n => `🏆 Все клады найдены! Очки: ${n}`, score: (n, m) => `Очки: ${n} из ${m}`, pick: 'Выберите, с какой подсказки начать:', treasure: n => `Клад ${n}`, home: 'Домой',
    noHint: 'Без подсказки', found: '✅ Найдено!', match: (p, l) => `Совпадение ${p}% (нужно ${l}%)`, shootFind: '📷 Сфотографировать находку', others: '⬅️ Другие клады',
    search: '🔍 Искать клады', openFile: '📥 Загрузить игру из файла', make: '🙈 Создать игру', clearDraft: 'Удалить мою незаконченную игру',
  },
};
const LANGS = { sk: 'Slovenčina', en: 'English', ru: 'Русский' };
let lang = 'en';
try { lang = localStorage.getItem('poklad-lang') || ''; } catch (e) {}
if (!TEXT[lang]) lang = (navigator.languages || [navigator.language]).map(l => l.slice(0, 2).replace('cs', 'sk')).find(l => TEXT[l]) || 'en';
const t_ = (k, ...a) => { const v = TEXT[lang][k]; return typeof v === 'function' ? v(...a) : v; };
function applyLang() { document.documentElement.lang = lang; document.title = t_('title'); document.querySelector('h1').textContent = '🗺️ ' + t_('title'); }
function setLang(l) { lang = l; try { localStorage.setItem('poklad-lang', l); } catch (e) {} applyLang(); }

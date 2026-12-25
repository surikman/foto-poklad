// zdieľanie hry: z kódu sa v telefóne odvodí id (vidí ho server) aj kľúč (server ho nevidí)
const API = location.hostname === '127.0.0.1' ? 'http://127.0.0.1:8787' : 'https://foto-poklad.surikman.workers.dev';
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // 32 znakov bez 0, 1, I, O
const newCode = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => ABC[b & 31]).join('');
const showCode = c => c.match(/.{4}/g).join('-');
// berie kód aj celý odkaz s kódom za #
const cleanCode = s => { const c = (s.match(/#([\w-]+)/)?.[1] || s).toUpperCase().replace(/[\s-]/g, ''); return c.length === 12 && [...c].every(x => ABC.includes(x)) ? c : null; };
const gameLink = c => location.origin + location.pathname.replace(/index\.html$/, '') + '#' + showCode(c);
async function derive(code) {
  const e = new TextEncoder(), base = await crypto.subtle.importKey('raw', e.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('foto-poklad-v1'), iterations: 300000 }, base, 384));
  return { key: await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), id: [...bits.slice(32)].map(b => b.toString(16).padStart(2, '0')).join('') };
}
// chyby nesú kľúč textu z i18n.js
const fail = k => Object.assign(new Error(k), { text: k });
async function call(id, opt, dir = '/g/') { try { return await fetch(API + dir + id, opt); } catch (e) { throw fail('needNet'); } }
// --- účty: tvorca má 16-znakový kód, správca heslo. Z oboch sa v telefóne odvodí token (posiela sa) a kľúč (ostáva tu).
let acc = null; // {role, name, token, pub, priv}; ukladá ho putAcc v index.html
const hex = u => [...u].map(b => b.toString(16).padStart(2, '0')).join('');
const b64 = u => btoa(String.fromCharCode(...u)), un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const EC = { name: 'ECDH', namedCurve: 'P-256' }, AES = { name: 'AES-GCM', length: 256 };
const newMaker = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => ABC[b & 31]).join('');
// berie kód tvorcu aj celý odkaz #t-… (alebo #s-… pri prvom nastavení správcu)
const cleanMaker = (s, k = 't') => { const c = (s.match(new RegExp('#' + k + '-([\\w-]+)', 'i'))?.[1] || s).toUpperCase().replace(/[\s-]/g, ''); return c.length === 16 && [...c].every(x => ABC.includes(x)) ? c : null; };
const makerLink = (c, k = 't') => location.origin + location.pathname.replace(/index\.html$/, '') + '#' + k + '-' + showCode(c);
async function secret(text) {
  const e = new TextEncoder(), base = await crypto.subtle.importKey('raw', e.encode(cleanMaker(text) || text.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('foto-poklad-ucet-v1'), iterations: 600000 }, base, 512));
  return { key: await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), token: hex(bits.slice(32)) };
}
const seal = async (key, data) => { const iv = crypto.getRandomValues(new Uint8Array(12)); return new Uint8Array([...iv, ...new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data))]); };
const unseal = (key, u) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12));
const shared = (pub, priv) => crypto.subtle.deriveKey({ name: 'ECDH', public: pub }, priv, AES, false, ['encrypt', 'decrypt']);
const rawPub = u => crypto.subtle.importKey('raw', u, EC, false, []);
// kód a názov hry pre správcu: otvorí ich len jeho súkromný kľúč
async function box(pub, o) {
  const k = await crypto.subtle.generateKey(EC, false, ['deriveKey']), key = await shared(await rawPub(un64(pub)), k.privateKey);
  return b64([...new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)), ...await seal(key, new TextEncoder().encode(JSON.stringify(o)))]);
}
async function unbox(priv, s) { const u = un64(s); return JSON.parse(new TextDecoder().decode(await unseal(await shared(await rawPub(u.slice(0, 65)), priv), u.slice(65)))); }
// požiadavka s prihlásením; zrušený prístup telefón odhlási
async function api(dir, id = '', opt = {}) {
  if (!acc) throw fail('needLogin');
  const r = await call(id, { ...opt, headers: { ...opt.headers, Authorization: 'Bearer ' + acc.token } }, dir);
  if (r.status === 401) { await putAcc(null); throw fail('needLogin'); }
  return r;
}
async function apiJson(dir, opt) { const r = await api(dir, '', opt); if (r.status === 429) throw fail('slow'); if (!r.ok) throw fail('retry'); return r.status === 204 ? null : r.json(); }
const post = o => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });
async function signIn(text) {
  const { key, token } = await secret(text), r = await call('', { method: 'POST', headers: { Authorization: 'Bearer ' + token } }, '/login');
  if (r.status === 401) throw fail('badLogin');
  if (r.status === 429) throw fail('slow');
  if (!r.ok) throw fail('retry');
  const a = await r.json();
  return { role: a.role, name: a.name, pub: a.pub, token, ...(a.priv ? { priv: await crypto.subtle.importKey('pkcs8', await unseal(key, un64(a.priv)), EC, false, ['deriveKey']) } : {}) };
}
async function setupAdmin(setup, password) {
  const { key, token } = await secret(password), k = await crypto.subtle.generateKey(EC, true, ['deriveKey']), p8 = await crypto.subtle.exportKey('pkcs8', k.privateKey);
  const pub = b64(new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)));
  const r = await call('', post({ setup, token, pub, priv: b64(await seal(key, p8)) }), '/setup');
  if (r.status === 409) throw fail('setupDone');
  if (r.status === 403) throw fail('setupBad');
  if (!r.ok) throw fail('retry');
  return { role: 'admin', name: '', pub, token, priv: await crypto.subtle.importKey('pkcs8', p8, EC, false, ['deriveKey']) };
}
async function allGames() {
  const l = await apiJson('/games');
  return (await Promise.all(l.map(async x => { try { return { ...x, ...await unbox(acc.priv, x.box) }; } catch (e) { return x; } }))).sort((a, b) => (b.t || 0) - (a.t || 0));
}
async function removeGame(id) { const r = await api('/g/', id, { method: 'DELETE' }); if (r.status === 409) throw fail('notYours'); if (r.status === 429) throw fail('slow'); if (!r.ok) throw fail('retry'); }
// s pôvodným kódom sa hra prepíše, QR aj odkaz ostanú rovnaké
async function upload(game, code = newCode()) {
  // overí prístup skôr, než sa pošlú megabajty, a vezme aktuálny kľúč správcu
  const { pub } = await apiJson('/login', { method: 'POST' });
  const { key, id } = await derive(code), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(game)));
  const r = await api('/g/', id, { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream', 'X-Box': await box(pub, { code, name: game.name, kind: game.kind, n: game.items.length }) }, body: new Blob([iv, data]) });
  if (r.status === 413) throw fail('tooBig');
  if (r.status === 409) throw fail('notYours');
  if (r.status === 429) throw fail('slow');
  if (!r.ok) throw fail('retry');
  return code;
}
// jediné miesto, kde text nápovedy opustí telefón nezašifrovaný; len pri automatickom preklade alebo po ťuknutí
async function translateHint(text) {
  const r = await api('/t', '', { ...post({ text }), signal: AbortSignal.timeout(20000) });
  if (r.status === 429) throw fail('trLimit');
  if (!r.ok) throw fail('trFail');
  return r.json();
}
async function download(code) {
  const { key, id } = await derive(code), r = await call(id);
  if (r.status === 404) throw fail('noGame');
  if (!r.ok) throw fail('retry');
  const b = await r.arrayBuffer();
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))));
}
function qrCanvas(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), k = 8, c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = c.height = (n + 8) * k; c.style.cssText = 'width:240px;display:block;margin:8px auto;border-radius:10px';
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + 4) * k, (y + 4) * k, k, k);
  return c;
}

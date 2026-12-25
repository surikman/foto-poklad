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
// s pôvodným kódom sa hra prepíše, QR aj odkaz ostanú rovnaké
async function upload(game, code = newCode()) {
  const { key, id } = await derive(code), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(game)));
  const r = await call(id, { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: new Blob([iv, data]) });
  if (r.status === 413) throw fail('tooBig');
  if (!r.ok) throw fail('retry');
  return code;
}
// jediné miesto, kde text nápovedy opustí telefón nezašifrovaný; len pri automatickom preklade alebo po ťuknutí
async function translateHint(text) {
  const r = await call('', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }), signal: AbortSignal.timeout(20000) }, '/t');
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

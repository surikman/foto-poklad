// porovnanie fotiek: ORB body + geometrická kontrola (RANSAC); výsledok = počet zhodných bodov
// namerané na domácich predmetoch (Middlebury 2005/2006): cudzie veci najviac 9, správne väčšinou cez 20
// selfScore: pod CLEAR sa vec nedá spoznať (prázdna stena), pod EASY to bude ťažké
const PASS = 15, NEAR = 11, CLEAR = 25, EASY = 60;
function features(cv, imageData) {
  const src = cv.matFromImageData(imageData), gray = new cv.Mat();
  cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
  src.delete();
  try { return Object.assign(describe(cv, gray), { w: imageData.width, h: imageData.height }); } finally { gray.delete(); }
}
// zosilnený kontrast a nízky prah: body nájde aj na jednofarebných a lesklých veciach
function describe(cv, input) {
  const gray = new cv.Mat(), mask = new cv.Mat(), clahe = new cv.CLAHE(3, new cv.Size(8, 8));
  clahe.apply(input, gray); clahe.delete();
  const kp = new cv.KeyPointVector(), des = new cv.Mat(), orb = new cv.ORB(2500);
  orb.setFastThreshold(3);
  orb.detectAndCompute(gray, mask, kp, des);
  const pts = [];
  for (let i = 0; i < kp.size(); i++) pts.push(kp.get(i).pt);
  gray.delete(); mask.delete(); kp.delete(); orb.delete();
  return { pts, des };
}
const inliers = (cv, a, b) => compare(cv, a, b).n;
// n = počet zhodných bodov, h = zobrazenie z fotky a do fotky b
function compare(cv, a, b) {
  const none = { n: 0, h: null };
  if (a.pts.length < 8 || b.pts.length < 8) return none;
  const bf = new cv.BFMatcher(cv.NORM_HAMMING, false), m = new cv.DMatchVectorVector();
  bf.knnMatch(a.des, b.des, m, 2);
  const best = new Map();
  for (let i = 0; i < m.size(); i++) {
    const v = m.get(i);
    if (v.size() > 1) {
      const x = v.get(0), y = v.get(1);
      if (x.distance < 0.78 * y.distance && (!best.has(x.trainIdx) || best.get(x.trainIdx).distance > x.distance)) best.set(x.trainIdx, x);
    }
    v.delete();
  }
  bf.delete(); m.delete();
  const good = [...best.values()];
  if (good.length < 8) return none;
  const p = [], q = [];
  good.forEach(g => { const s = a.pts[g.queryIdx], t = b.pts[g.trainIdx]; p.push(s.x, s.y); q.push(t.x, t.y); });
  const P = cv.matFromArray(good.length, 1, cv.CV_32FC2, p), Q = cv.matFromArray(good.length, 1, cv.CV_32FC2, q), mask = new cv.Mat();
  const H = cv.findHomography(P, Q, cv.RANSAC, 5, mask);
  let n = 0;
  // zrkadlené alebo skolabované zobrazenie nie je tá istá vec
  const h = H.empty() ? null : [...H.data64F], area = h ? (h[0] * h[4] - h[1] * h[3]) / (h[8] * h[8]) : 0;
  if (area > 0.03 && area < 30 && sane(h) && spread(p, mask) > 30 && spread(q, mask) > 30) for (let i = 0; i < mask.rows; i++) n += mask.data[i];
  P.delete(); Q.delete(); mask.delete(); H.delete();
  return { n, h: n ? h : null };
}
// rám fotky musí ostať po prenesení vypuklý štvoruholník
function sane(h) {
  const c = [[0, 0], [640, 0], [640, 640], [0, 640]].map(([x, y]) => { const w = h[6] * x + h[7] * y + h[8]; return [w, (h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; });
  return c.every((a, i) => { const b = c[(i + 1) % 4], e = c[(i + 2) % 4]; return a[0] * c[0][0] > 0 && (b[1] - a[1]) * (e[2] - b[2]) - (b[2] - a[2]) * (e[1] - b[1]) > 0; });
}
// zhodné body nesmú byť všetky na jednom mieste
function spread(v, mask) {
  const dev = o => { const z = []; for (let i = 0; i < mask.rows; i++) if (mask.data[i]) z.push(v[2 * i + o]); const m = z.reduce((a, b) => a + b, 0) / z.length; return Math.sqrt(z.reduce((a, b) => a + (b - m) ** 2, 0) / z.length); };
  return dev(0) + dev(1);
}
// Rovnaká fotka: ako presne sedí záber b s originálom a. err = priemerný posun stredu obrazu (podiel uhlopriečky),
// fit = je to ten istý záber, nie len tá istá vec z diaľky; tip = čo najviac nesedí
// SAME je prísnejšie ako PASS: rovnaká podlaha či dlažba v dvoch izbách dala pri skúške až 25 bodov, správne zábery cez 50
const SAME = 28, CLOSE = 15, LOOSE = 0.3, STAR2 = 0.14, STAR3 = 0.07;
function framing(h, a, b) {
  const da = Math.hypot(a.w, a.h), db = Math.hypot(b.w, b.h), k = db / da;
  const at = (dx, dy) => { const x = a.w / 2 + dx, y = a.h / 2 + dy, w = h[6] * x + h[7] * y + h[8]; return [(h[0] * x + h[1] * y + h[2]) / w - b.w / 2, (h[3] * x + h[4] * y + h[5]) / w - b.h / 2]; };
  const X = a.w / 4, Y = a.h / 4, c = [[-X, -Y], [X, -Y], [X, Y], [-X, Y]], q = c.map(p => at(...p));
  const err = q.reduce((z, p, i) => z + Math.hypot(p[0] - c[i][0] * k, p[1] - c[i][1] * k), 0) / 4 / db;
  const area = Math.abs(q.reduce((z, p, i) => { const n = q[(i + 1) % 4]; return z + p[0] * n[1] - n[0] * p[1]; }, 0)) / 2;
  const scale = Math.sqrt(area / (4 * X * Y)) / k, l = at(-X, 0), r = at(X, 0), [mx, my] = at(0, 0), rot = Math.atan2(r[1] - l[1], r[0] - l[0]) * 180 / Math.PI;
  const turned = (a.w > a.h) !== (b.w > b.h);
  const [tip, size] = [[scale < 1 ? 'closer' : 'farther', Math.abs(Math.log(scale)) / 0.18], [mx > 0 ? 'right' : 'left', Math.abs(mx) / db / 0.08], [my > 0 ? 'down' : 'up', Math.abs(my) / db / 0.08], ['level', Math.abs(rot) / 12]].sort((x, y) => y[1] - x[1])[0];
  return { err, scale, rot, fit: err < LOOSE && scale > 0.5 && scale < 2, stars: err < STAR3 && !turned && Math.abs(rot) < 12 ? 3 : err < STAR2 ? 2 : 1, tip: turned ? 'turn' : size > 1 ? tip : null };
}
// spoznal by telefón túto vec? skúsi ju nájsť na mierne otočenej, zmenšenej a rozostrenej kópii
function selfScore(cv, imageData, a) {
  const src = cv.matFromImageData(imageData), gray = new cv.Mat(), out = new cv.Mat();
  cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
  const w = gray.cols, h = gray.rows, c = Math.cos(0.17) * 0.5, s = Math.sin(0.17) * 0.5;
  const T = cv.matFromArray(2, 3, cv.CV_64F, [c, s, w / 2 - c * w / 2 - s * h / 2, -s, c, h / 2 + s * w / 2 - c * h / 2]);
  cv.warpAffine(gray, out, T, new cv.Size(w, h), cv.INTER_AREA, cv.BORDER_REPLICATE, new cv.Scalar());
  cv.GaussianBlur(out, out, new cv.Size(9, 9), 0);
  const b = describe(cv, out);
  try { return inliers(cv, a, b); } finally { b.des.delete(); [src, gray, out, T].forEach(m => m.delete()); }
}
if (typeof module !== 'undefined') module.exports = { SAME, CLOSE, features, inliers, compare, framing, selfScore, PASS, NEAR, CLEAR, EASY };

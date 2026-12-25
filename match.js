// porovnanie fotiek: ORB body + geometrická kontrola (RANSAC); výsledok = počet zhodných bodov
// namerané: cudzie fotky najviac 9, správne takmer vždy cez 20
const PASS = 20, NEAR = 12;
function features(cv, imageData) {
  const src = cv.matFromImageData(imageData), gray = new cv.Mat(), mask = new cv.Mat();
  const kp = new cv.KeyPointVector(), des = new cv.Mat(), orb = new cv.ORB(1200);
  cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
  orb.detectAndCompute(gray, mask, kp, des);
  const pts = [];
  for (let i = 0; i < kp.size(); i++) pts.push(kp.get(i).pt);
  src.delete(); gray.delete(); mask.delete(); kp.delete(); orb.delete();
  return { pts, des };
}
function inliers(cv, a, b) {
  if (a.pts.length < 8 || b.pts.length < 8) return 0;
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
  if (good.length < 8) return 0;
  const p = [], q = [];
  good.forEach(g => { const s = a.pts[g.queryIdx], t = b.pts[g.trainIdx]; p.push(s.x, s.y); q.push(t.x, t.y); });
  const P = cv.matFromArray(good.length, 1, cv.CV_32FC2, p), Q = cv.matFromArray(good.length, 1, cv.CV_32FC2, q), mask = new cv.Mat();
  const H = cv.findHomography(P, Q, cv.RANSAC, 5, mask);
  let n = 0;
  // zrkadlené alebo skolabované zobrazenie nie je tá istá vec
  const h = H.empty() ? null : H.data64F, area = h ? (h[0] * h[4] - h[1] * h[3]) / (h[8] * h[8]) : 0;
  if (area > 0.03 && area < 30) for (let i = 0; i < mask.rows; i++) n += mask.data[i];
  P.delete(); Q.delete(); mask.delete(); H.delete();
  return n;
}
if (typeof module !== 'undefined') module.exports = { features, inliers, PASS, NEAR };

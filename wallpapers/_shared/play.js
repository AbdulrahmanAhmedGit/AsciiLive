/* AsciiPlay – Spiele in 3D aus leuchtenden Zeichen (braucht rig.js).
 *
 *   P = AsciiPlay(s, { bg: "#04050f", tint: "#2a5cff" });
 *   P.cam(eye, target, fov);                     // Kamera; P.hit(mx, my, y) = Punkt unter der Maus in der Höhe y
 *   P.clear();
 *   P.caps.push(ax,ay,az,ar, bx,by,bz,br, r,g,b,k)               // runder Körper von A nach B
 *   P.box.push(x,y,z,0, hx,hy,hz,0, r,g,b,k, qx,qy,qz,qw)        // Quader mit halben Kantenlängen, gedreht per Quaternion
 *   P.dots.push(x,y,z,größe, r,g,b,a)            // Funken, große Punkte werden zu weichem Licht
 *   P.line(a, b, farbe, a, zeichen)              // Zeichenkette im Raum
 *   P.draw(t);
 *   k: 0..1 = Glanz, unter 0 = leuchtet selbst (bis -1)
 */
(function () {
  "use strict";
  const AW = window.AsciiLive, { sin, cos, tan, min, max, abs, sqrt, atan2, round, hypot } = Math;
  // Wörter für Spiele: Punkte, Bester, Klick zum Starten, Vorbei
  const WORDS = { de: ["PUNKTE", "BESTE", "KLICKEN ZUM SPIELEN", "VORBEI"], en: ["SCORE", "BEST", "CLICK TO PLAY", "GAME OVER"], tr: ["PUAN", "REKOR", "OYNAMAK İÇİN TIKLA", "BİTTİ"], es: ["PUNTOS", "RÉCORD", "HAZ CLIC PARA JUGAR", "FIN"], fr: ["SCORE", "RECORD", "CLIQUEZ POUR JOUER", "PERDU"], it: ["PUNTI", "RECORD", "CLICCA PER GIOCARE", "FINE"], pt: ["PONTOS", "RECORDE", "CLIQUE PARA JOGAR", "FIM"], nl: ["PUNTEN", "RECORD", "KLIK OM TE SPELEN", "AFGELOPEN"], pl: ["PUNKTY", "REKORD", "KLIKNIJ, ABY GRAĆ", "KONIEC"], ru: ["СЧЁТ", "РЕКОРД", "НАЖМИТЕ, ЧТОБЫ ИГРАТЬ", "КОНЕЦ"] };
  // Handy: tippen statt klicken
  const TAP = { de: "TIPPEN ZUM SPIELEN", en: "TAP TO PLAY", tr: "OYNAMAK İÇİN DOKUN", es: "TOCA PARA JUGAR", fr: "TOUCHEZ POUR JOUER", it: "TOCCA PER GIOCARE", pt: "TOQUE PARA JOGAR", nl: "TIK OM TE SPELEN", pl: "DOTKNIJ, ABY GRAĆ" };
  const norm = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); };

  window.AsciiPlay = function (s, opt) {
    opt = opt || {}; const R = AsciiRig(s, Object.assign({ loose: true, body: 16000, freeMax: 5000, lineMax: 10, still: 10, code: true }, opt)); if (!R.ok) return { ok: false };
    const far = opt.far || 40, sun = norm(opt.sun || [0.4, 0.8, 0.45]), step = (opt.step || 8.6) * R.small, HOT = [...R.HOT].map((c) => R.idx[c]), MID = [..."=+*xo%#"].map((c) => R.idx[c]), EDGE = R.idx["="], H1 = new Float32Array(1024).map((_, i) => { const x = sin(i * 91.7 + 3) * 43758.5; return x - Math.floor(x); }), dep = (z) => 0.02 + 0.9 * min(1, z / far); let seed = 0;
    const cap = (ax, ay, az, ar, bx, by, bz, br, r, g, b, k) => {
      const A = R.proj([ax, ay, az]), B = R.proj([bx, by, bz]); if (A[3] < 0.1 || B[3] < 0.1) return; const ra = ar * A[2], rb = br * B[2]; let dx = B[0] - A[0], dy = B[1] - A[1]; const L = hypot(dx, dy); if (L > 1e-3) { dx /= L; dy /= L; } else { dx = 1; dy = 0; } const rot = atan2(dy, dx), st = max(4.2, min(step, max(ra, rb) * 0.75)), rows = max(1, round((L + ra + rb) / st)), e = min(1, max(0, -k)), sz = st * 1.42; seed = (seed + 37) & 1023;
      for (let j = 0; j < rows; j++) { const pos = (j + 0.5) / rows * (L + ra + rb) - ra, u = L > 0.01 ? min(1, max(0, pos / L)) : 0.5, q = pos < 0 ? pos / ra : pos > L ? (pos - L) / rb : 0, rr = ra + (rb - ra) * u, w = sqrt(max(0, 1 - q * q)), n = max(1, round(2 * w * rr / st)), z = A[3] + (B[3] - A[3]) * u, wr = ar + (br - ar) * u;
        for (let m = 0; m < n; m++) { const v = n === 1 ? 0 : (m + 0.5) / n * 2 - 1, lat = v * w, up = sqrt(max(0, 1 - lat * lat - q * q)), X = A[0] + dx * (pos) - dy * lat * rr, Y = A[1] + dy * (pos) + dx * lat * rr, nx = -dy * lat + dx * q, ny = dx * lat + dy * q, f = max(0, nx * -0.42 + ny * -0.5 + (up + 0.2) * 0.72), sp = Math.pow(f, 12) * (0.4 + max(0, k) * 1.5), c = (0.16 + 1.15 * f * f) * (1 - e) + e * (0.55 + 0.75 * up), i = (seed + j * 13 + m * 7) & 1023, wh = sp + e * 0.55 * up * up; R.body(X, Y, dep(z - up * wr * 0.95), up > 0.6 ? HOT[(H1[i] * HOT.length) | 0] : MID[(H1[i] * MID.length) | 0], sz, rot, r * c + wh, g * c + wh, b * c + wh, 1); } }
    };
    const box = (x, y, z, _, hx, hy, hz, __, r, g, b, k, qx, qy, qz, qw) => {
      const rt = (a, c, d) => { if (qw === 1) return [a, c, d]; const ux = qy * d - qz * c + qw * a, uy = qz * a - qx * d + qw * c, uz = qx * c - qy * a + qw * d; return [a + 2 * (qy * uz - qz * uy), c + 2 * (qz * ux - qx * uz), d + 2 * (qx * uy - qy * ux)]; }, ax = [rt(hx, 0, 0), rt(0, hy, 0), rt(0, 0, hz)], hs = [hx, hy, hz], E = P.eye, C = [x, y, z], e = min(1, max(0, -k)); seed = (seed + 53) & 1023;
      for (let a = 0; a < 3; a++) { const N = ax[a], l = hs[a] || 1e-6, d = N[0] * (E[0] - x) + N[1] * (E[1] - y) + N[2] * (E[2] - z), sg = d > 0 ? 1 : -1; if (abs(d) <= l * l) continue; const U = ax[(a + 1) % 3], V = ax[(a + 2) % 3], O = C.map((c, i) => c + N[i] * sg), pt = (u, v) => R.proj([O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v, O[2] + U[2] * u + V[2] * v]);
        const p0 = pt(-1, -1), p1 = pt(1, -1), p2 = pt(1, 1), p3 = pt(-1, 1); if (min(p0[3], p1[3], p2[3], p3[3]) < 0.15) continue; const lu = max(hypot(p1[0] - p0[0], p1[1] - p0[1]), hypot(p2[0] - p3[0], p2[1] - p3[1])), lv = max(hypot(p3[0] - p0[0], p3[1] - p0[1]), hypot(p2[0] - p1[0], p2[1] - p1[1])); if (min(lu, lv) < 1.5) continue; const nu = max(1, min(90, round(lu / step))), nv = max(1, min(90, round(lv / step))), li = max(0, (N[0] * sun[0] + N[1] * sun[1] + N[2] * sun[2]) * sg / l), base = (opt.fill || 0.16) + 0.46 * li, wu = atan2(p1[1] - p0[1], p1[0] - p0[0]), wv = atan2(p3[1] - p0[1], p3[0] - p0[0]);
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const eu = nu > 2 && (i === 0 || i === nu - 1), ev = nv > 1 && (j === 0 || j === nv - 1), q = pt(nu > 1 ? i / (nu - 1) * 2 - 1 : 0, nv > 1 ? j / (nv - 1) * 2 - 1 : 0); if (q[0] < -20 || q[0] > R.W + 20 || q[1] < -20 || q[1] > 1020) continue; const h = (seed + i * 17 + j * 5) & 1023, ed = eu || ev || nv === 1, c = ed ? 1.0 + 0.35 * li : base * (0.7 + 0.6 * H1[h]) * (1 - e) + e * 0.85, wh = ed ? 0.10 + 0.30 * li + e * 0.3 : e * 0.25; R.body(q[0], q[1], dep(q[3]) - (ed ? 0.00006 : 0), ed ? EDGE : HOT[(H1[h] * HOT.length) | 0], step * 1.36, ed ? (ev || nv === 1 ? wu : wv) : 0, r * c + wh, g * c + wh, b * c + wh, 1); } }
    };
    const star = R.idx["*"], plus = R.idx["+"], dot = R.idx["."];
    const dots = (x, y, z, size, r, g, b, a) => { const p = R.proj([x, y, z]); if (p[3] < 0.2) return; const px = size * p[2]; if (px < 1) return; if (px > 34) R.glow(p[0], p[1], 0, R.soft, px * 1.5, 0, r, g, b, a * 0.8); else R.glow(p[0], p[1], 0, px > 15 ? star : px > 8 ? plus : dot, max(9, px * 1.5), 0, r, g, b, a * 1.15); };
    let eye0, list = [];
    const P = {
      ok: true, R, norm, W: R.W, eye: [0, 0, 1], caps: { push: cap }, box: { push: box }, dots: { push: dots }, cap: cap,
      cam(eye, target, fov, up) { let f = fov || 0.7; const need = opt.wide || 1.6, asp = R.W / 1000; if (asp < need) f = 2 * Math.atan(tan(f / 2) * need / asp); P.eye = eye0 = eye; R.cam(eye, target, f, up); },
      px(mx, my) { const k = 1000 / (innerHeight * (s.preview ? 1 : window.devicePixelRatio || 1)); return [mx * s.cw * k, my * s.ch * k]; },
      hit(mx, my, y) { const q = P.px(mx, my); return R.hit(q[0], q[1], y || 0); },
      /** Punkt unter der Maus auf der Ebene z = z */
      hitZ(mx, my, z) { const q = P.px(mx, my), a = R.hit(q[0], q[1], eye0[1] - 1), d = a.map((v, i) => v - eye0[i]), b = d[2] ? (z - eye0[2]) / d[2] : 1; if (isFinite(b) && b > 0 && abs(d[1]) > 1e-9) return [eye0[0] + d[0] * b, eye0[1] + d[1] * b, z]; return [eye0[0] - d[0] * abs(b), eye0[1] - d[1] * abs(b), z]; },
      line(a, b, c, al, ch, gap) { const p = R.proj(a), q = R.proj(b), n = max(1, round(hypot(p[0] - q[0], p[1] - q[1]) / (gap || step))), w = atan2(q[1] - p[1], q[0] - p[0]), g = R.idx[ch || "="]; if (p[3] < 0.2 || q[3] < 0.2) return; for (let i = 0; i <= n; i++) { const u = i / n, k = 1 / ((1 - u) / p[3] + u / q[3]); R.body(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, dep(k) + 0.0004, g, step * 1.36, w, c[0], c[1], c[2], al == null ? 1 : al); } },
      /** ein Zeichen flach auf dem Boden */
      mark(x, y, z, ch, size, c, al) { const p = R.proj([x, y, z]); if (p[3] > 0.2 && al > 0.01) R.glow(p[0], p[1], 0, R.idx[ch], size, 0, c[0], c[1], c[2], al); },
      clear() { seed = 0; }, begin(t) { R.begin(t); },
      quat(ax, ay, az, a) { const l = hypot(ax, ay, az) || 1, q = sin(a / 2) / l; return [ax * q, ay * q, az * q, cos(a / 2)]; },
      words: ((w) => (AW.mobile ? [w[0], w[1], TAP[AW.lang] || (w === WORDS.en ? TAP.en : w[2]), w[3]] : w))(WORDS[AW.lang] || WORDS.en),
      /** Bestwert merken (nur auf diesem PC) */
      best(id, v) { try { const k = "asciilive-best-" + id, o = +localStorage.getItem(k) || 0; if (v > o) { localStorage.setItem(k, v); return v; } return o; } catch (e) { return v || 0; } },
      /** true, solange jemand die Maus benutzt; sonst spielt das Wallpaper von allein */
      busy(t) { if (s.mouse.active || s.mouse.clicks.length) P._last = t; return P._last != null && t - P._last < 7; },
      text(str, x, y, size, c, a, align) { list.push([String(str), x * R.W, y * 1000, size * 1000 * min(1, R.W / 1350), c || [255, 255, 255], a == null ? 1 : a, align || "center"]); },
      draw() { for (const [str, x, y, f, c, a, al] of list) { const w = f * 0.60, n = [...str].length; let X = x + (al === "center" ? -(n - 1) * w / 2 : al === "right" ? -(n - 0.5) * w : w / 2); for (const z of str) { if (z !== " ") R.glow(X, y, 0, R.glyph(z), f / 0.86 / R.small * R.small, 0, c[0] / 255, c[1] / 255, c[2] / 255, a * 0.9); X += w; } } list = []; R.end(); },
    };

    /** Spielablauf: von allein (demo) → Klick → Spiel (play) → vorbei (over). begin(echt) baut die Runde auf */
    P.match = (id, begin) => {
      const G = { mode: "demo", score: 0, best: P.best(id, 0), at: 0, fresh: false,
        tick(t) { P.busy(t); const c = s.mouse.clicks.length, go = (m) => { G.mode = m; G.score = 0; G.at = t; G.fresh = false; begin(m === "play"); if (c) s.mouse.clicks = []; };
          if (G.mode === "demo" && c) go("play"); else if (G.mode === "play" && t - P._last > 25) go("demo"); else if (G.mode === "over") { if (c && t - G.at > 0.8) go("play"); else if (t - G.at > 8) go("demo"); } return G.mode; },
        over(t) { if (G.mode === "play") { const b = P.best(id, G.score); G.fresh = G.score > 0 && G.score >= b && G.score > G.best; G.best = b; G.mode = "over"; G.at = t; } else { G.score = 0; begin(false); } },
        hud(t, rgb) { const w = P.words, c = rgb || [255, 220, 130], q = [235, 240, 255];
          if (s.preview) return; if (G.mode !== "over") P.text(G.score, 0.5, 0.075, 0.085, c); if (G.best) P.text(w[1] + " " + G.best, 0.5, 0.15, 0.036, q, 0.7);
          if (G.mode === "demo") P.text(w[2], 0.5, 0.90, 0.044, q, sin(t * 3) > -0.4 ? 0.9 : 0.25); if (G.mode === "over") { P.text(w[3], 0.5, 0.36, 0.13, c); P.text(w[0] + " " + G.score, 0.5, 0.50, 0.07, q); if (t - G.at > 0.8) P.text(w[2], 0.5, 0.63, 0.048, q, sin(t * 3) > -0.4 ? 0.95 : 0.25); } },
      }; return G;
    };
    return P;
  };
  AsciiPlay.norm = norm;
})();

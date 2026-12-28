// Skorpion – ein leuchtendes Tier aus Zeichen, das dem Mauszeiger nachläuft. Klick: Der Stachel schlägt genau dort ein und reißt den Schirm auf.
(function () {
  "use strict";
  const AW = window.AsciiLive, { sin, cos, hypot, atan2, min, max, PI, abs, exp } = Math;
  const TONES = { violett: ["#5a3cff", [0.42, 0.26, 1.0], [0.72, 0.52, 1.0]], gift: ["#12c860", [0.06, 0.92, 0.34], [0.45, 1.0, 0.62]], eis: ["#1e7dff", [0.10, 0.52, 1.0], [0.50, 0.86, 1.0]], glut: ["#ff5a14", [1.0, 0.34, 0.06], [1.0, 0.72, 0.30]], rubin: ["#ff1e46", [1.0, 0.10, 0.24], [1.0, 0.50, 0.50]] };
  const BG = { violett: "#05041a", gift: "#020c08", eis: "#030a18", glut: "#0d0504", rubin: "#0e0307" };
  let R, S, tone;
  const lerp = (a, b, k) => a + (b - a) * k, wrap = (a) => atan2(sin(a), cos(a));

  function crack(p, t) { // Risse als Zeichenketten: Hauptäste, die sich verzweigen
    const r = R.rnd, k = 7 + (r() * 3 | 0), a0 = r() * 6, c = tone[2].map((v, i) => v * 0.55 + tone[1][i] * 0.45);
    const grow = (x, y, a, len, d, depth) => { const pts = [[x, y]], n = 5 + (r() * 4 | 0), kids = []; for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.85; const l = len / n * (0.6 + r() * 0.8); x += cos(a) * l; y += sin(a) * l; pts.push([x, y]); if (depth < 3 && r() < [0.62, 0.5, 0.34][depth]) kids.push([x, y, a + (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.8), len * (0.32 + r() * 0.25), (i + 1) / n]); } const d1 = min(1, d + 0.36); R.line(pts, { color: c, size: [11, 9.5, 8.5, 7.5][depth], life: 24, d0: d, d1, speed: 5, taper: 0.25, set: depth ? "-=~" : "=#+=", a: [1, 0.8, 0.62, 0.5][depth] }); for (const q of kids) grow(q[0], q[1], q[2], q[3], lerp(d, d1, q[4]), depth + 1); };
    for (let i = 0; i < k; i++) grow(p[0], p[1], a0 + i / k * PI * 2 + (r() - 0.5) * 0.5, 150 + r() * 170, 0, 0);
    for (let i = 0; i < 70; i++) { const a = r() * 6.3, v = 60 + r() * 460; S.bits.push({ x: p[0], y: p[1], vx: cos(a) * v, vy: sin(a) * v, l: 0.5 + r() * 1.0, r: r() * 6, w: (r() - 0.5) * 12, c: R.pick("*+#x%:/\\") }); }
    S.flash = 1; S.fp = p;
  }

  const LEGS = []; for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) LEGS.push({ sd, i, hip: [sd * 0.25, 0.34 - i * 0.18], rest: [sd * (1.22 + [0, 0.26, 0.26, 0.02][i]), 1.02 - i * 0.66 - (i === 3 ? 0.18 : 0)], g: (i + (sd > 0 ? 1 : 0)) & 1 });

  AW.run({
    colorMode: "rgb", props: { fontSize: 16, glow: 0.6, speed: 1, color: "violett", size: 1, auto: true, code: true },
    init(s) {
      const color = TONES[s.props.color] ? s.props.color : "violett"; tone = TONES[color]; R = AsciiRig(s, { bg: BG[color], tint: tone[0], step: 7.4, seed: 7 }); if (!R.ok) return;
      S = { x: 0.4, z: 0.1, a: -1.2, v: 0, w: 0, walk: 0, tx: -1.4, tz: 0.3, goal: 0, hits: [], st: null, snap: 0, next: 5, feet: LEGS.map(() => null), breath: 0, bits: [], flash: 0, fp: [0, 0], curl: 1, dust: Array.from({ length: 46 }, () => [R.rnd(), R.rnd(), R.rnd()]) };
    },
    frame(s, t, dt) {
      if (!R.ok) return; s.clear(); dt = min(dt, 0.08); const r = R.rnd, m = s.mouse, k = AW.clamp(+s.props.size || 1, 0.5, 1.6) * 1.12;
      R.cam([0, 10.2, 2.6], [0, 0, 0.06], 0.60); R.begin(t); const edge = R.hit(R.W * 0.9, 500, 0)[0];
      if (m.active || m.clicks.length) S.last = t; const user = S.last != null && t - S.last < 7, mp = R.mouse();
      if (user) { const h = R.hit(mp[0], mp[1], 0); S.tx = h[0]; S.tz = h[2]; if (m.clicks.length && S.hits.length < 3) S.hits.push([h[0], h[2]]); S.next = t + 7; }
      else if (s.props.auto !== false) { if (t > S.goal) { S.goal = t + 3 + r() * 4; S.tx = (r() * 2 - 1) * edge * 0.8; S.tz = (r() * 2 - 1) * 2.0; } if (t > S.next) { S.next = t + 9 + r() * 8; S.hits.push([S.x + sin(S.a + (r() - 0.5)) * 2.1 * k, S.z + cos(S.a + (r() - 0.5)) * 2.1 * k]); } }

      if (!S.st && S.hits.length) S.st = { p: S.hits.shift(), t: 0, hit: false, wait: 0 };
      const st = S.st, aim = st ? st.p : [S.tx, S.tz], dx = aim[0] - S.x, dz = aim[1] - S.z, dist = hypot(dx, dz), da = wrap(atan2(dx, dz) - S.a), near = (st ? 1.95 : 1.62) * k, striking = st && st.t > 0;
      const go = striking ? 0 : dist > near + 0.1 ? min(1, (dist - near) * 1.5) * max(0, cos(da)) : dist < near - 0.45 ? -min(0.7, (near - 0.45 - dist) * 1.5) : 0;
      S.v = lerp(S.v, go * (st ? 5.4 : 2.6) * k, min(1, dt * (st ? 9 : 5))); S.w = lerp(S.w, striking ? 0 : AW.clamp(da * (st ? 9 : 4.0), -7, 7), min(1, dt * 9));
      S.a += S.w * dt; S.x += sin(S.a) * S.v * dt; S.z += cos(S.a) * S.v * dt; S.walk += (abs(S.v) + abs(S.w) * 0.4) * dt; S.breath += dt; S.curl = lerp(S.curl, S.w > 0.6 ? -1 : S.w < -0.6 ? 1 : Math.sign(S.curl) || 1, min(1, dt * 1.6));
      const ca = cos(S.a), sa = sin(S.a), W = (x, y, z) => [S.x + (x * ca + z * sa) * k, y * k, S.z + (-x * sa + z * ca) * k], wag = sin(S.breath * 0.9) * 0.10;

      // Schwanz in Ruhe: seitlich eingerollt. Beim Stich schnellt er über den Rücken nach vorn
      const rest = W(S.curl * (0.98 + wag), 0.75, -1.02 + 0.10 * sin(S.breath * 0.7)); let tip = rest, bend = 0;
      if (st) {
        if (st.t === 0) { st.wait += dt; if ((dist < near + 0.45 && abs(da) < 0.35) || st.wait > 2.2) st.t = 1e-4; }
        if (st.t > 0) { st.t += dt; const a = st.t, hit = [st.p[0], 0, st.p[1]], back = W(S.curl * 0.25, 1.5, -1.9), mix = (u, v, e) => u.map((c, i) => lerp(c, v[i], e)), sm = (e) => e * e * (3 - 2 * e);
          if (a < 0.20) { tip = mix(rest, back, sm(a / 0.20)); bend = -0.4 * sm(a / 0.20); } else if (a < 0.29) { const e = (a - 0.20) / 0.09; tip = mix(back, hit, e * e); bend = e; } else if (a < 0.62) { tip = hit; bend = 1; } else if (a < 1.2) { const e = sm((a - 0.62) / 0.58); tip = mix(hit, rest, e); bend = 1 - e; } else S.st = null;
          if (a >= 0.29 && !st.hit) { st.hit = true; const q = R.proj(hit); crack([q[0], q[1]], t); } }
      }

      const c0 = tone[1], c1 = tone[2], deep = c0.map((v) => v * 0.62), y0 = 0.34 + sin(S.walk * 9) * 0.015, cap = (a, b, ra, rb, c, g, o) => R.cap(a, b, ra * k, rb * k, c, { k: g, ...o });
      const spine = (z) => sin(S.walk * 5 + z * 2) * 0.03 * min(1, abs(S.v)) + S.w * z * 0.012;
      // Kopfschild, sieben Rückenplatten
      cap(W(-0.09, y0, 0.44), W(0.09, y0, 0.44), 0.17, 0.17, c0, 0.8); cap(W(-0.12, y0 + 0.02, 0.26), W(0.12, y0 + 0.02, 0.26), 0.20, 0.20, c0, 0.9);
      for (let i = 0; i < 7; i++) { const z = 0.06 - i * 0.150, h = 0.17 + 0.075 * sin((i + 0.9) / 7.6 * PI) - i * 0.008, x = spine(z); cap(W(x - h, y0 + 0.04 + i * 0.002, z), W(x + h, y0 + 0.04 + i * 0.002, z), 0.092, 0.092, i & 1 ? deep : c0, 0.75); }
      cap(W(spine(0.3), y0 + 0.20, 0.42), W(spine(-0.8), y0 + 0.20, -0.86), 0.045, 0.030, c1, 0.9);
      for (const sd of [-1, 1]) { cap(W(sd * 0.05, y0 + 0.26, 0.40), W(sd * 0.05, y0 + 0.26, 0.42), 0.035, 0.035, [1, 1, 1], 1); cap(W(sd * 0.08, y0, 0.60), W(sd * 0.04, y0, 0.74), 0.055, 0.025, c1, 0.7); }

      const T0 = W(spine(-1), y0 + 0.02, -0.98), fx = tip[0] - T0[0], fz = tip[2] - T0[2], fl = hypot(fx, fz) || 1, b = max(0, bend), T1 = W(-S.curl * 0.10 * (1 - b), 0.55 + b * 0.9, -1.95 + b * 0.55), rs = W(S.curl * 1.62, 0.9, -1.95), st2 = [tip[0] - fx / fl * 0.7 * k, tip[1] + 1.5 * k, tip[2] - fz / fl * 0.7 * k], T2 = rs.map((v, i) => lerp(v, st2[i], min(1, abs(bend))));
      const bez = (u) => { const v = 1 - u; return [0, 1, 2].map((i) => v * v * v * T0[i] + 3 * v * v * u * T1[i] + 3 * v * u * u * T2[i] + u * u * u * tip[i]); }, N = 24, len = [0]; let last = T0; for (let i = 1; i <= N; i++) { const p = bez(i / N); len.push(len[i - 1] + hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2])); last = p; }
      const at = (f) => { const L = f * len[N]; let i = 1; while (i < N && len[i] < L) i++; return bez((i - 1 + (L - len[i - 1]) / max(1e-5, len[i] - len[i - 1])) / N); }, J = [0, 0.145, 0.29, 0.435, 0.58, 0.725, 0.86, 1].map(at);
      for (let i = 0; i < 6; i++) { const p = J[i], q = J[i + 1], a = p.map((v, j) => lerp(v, q[j], 0.10)), e = p.map((v, j) => lerp(v, q[j], 0.86)); cap(a, e, 0.115 - i * 0.006, 0.105 - i * 0.006, i & 1 ? c0 : c0, 0.95, { len: 60 * k }); }
      cap(J[6].map((v, j) => lerp(v, J[5][j], 0.25)), J[6].map((v, j) => lerp(v, J[7][j], 0.15)), 0.125, 0.09, c1, 1, { len: 26 * k }); cap(J[6].map((v, j) => lerp(v, J[7][j], 0.25)), J[7], 0.060, 0.010, [1, 1, 1], 1, { len: 46 * k });
      const tp = R.proj(J[7]); R.free(tp[0], tp[1], 34 + 14 * sin(t * 5) + b * 40, 0, "*", ...c1, 0.8 + b);

      // Scheren
      const close = !st && dist < 2.1 * k && user; S.snap += dt * (close ? 13 : 2.2); const open = striking ? 0.7 : 0.20 + 0.34 * (close ? abs(sin(S.snap)) : 0.5 + 0.5 * sin(S.snap)), ta = AW.clamp(da, -0.7, 0.7);
      for (const sd of [-1, 1]) {
        const sw = sin(S.breath * 1.1 + sd) * 0.05, A = W(sd * 0.22, y0, 0.48), B = W(sd * (0.66 + sw), y0 + 0.1, 0.66), hx = sd * 0.60 + sin(ta) * 0.45, hz = 1.16 + sw - abs(ta) * 0.12, E = W(hx, y0 + 0.05, hz), dir = ta * 0.9 - sd * 0.22, F = (a, l, o) => W(hx + sin(dir + a) * l + cos(dir) * o, y0 + 0.06, hz + cos(dir + a) * l - sin(dir) * o);
        cap(A, B, 0.070, 0.078, c0, 0.8); cap(B.map((v, j) => lerp(v, E[j], 0.12)), E, 0.082, 0.090, c0, 0.8); cap(F(0, 0.10, 0), F(0, 0.30, 0), 0.155, 0.185, c0, 0.9);
        for (const f of [-1, 1]) { const inner = f === -sd, w = f * (0.16 + open * (inner ? 0.62 : 0.20)), o = f * 0.12, K1 = F(w, 0.52, o), K2 = F(w * 0.72, 0.70, o * 0.9), K3 = F(w * 0.22, 0.86, o * 0.5); cap(F(w * 0.5, 0.36, o), K1, 0.085, 0.072, c1, 0.9); cap(K1, K2, 0.066, 0.050, c1, 0.9); cap(K2, K3, 0.046, 0.016, c1, 1); }
      }

      // Beine: feste Tritte, abwechselnd zwei Gruppen
      const fast = max(0.07, 0.17 - abs(S.v) * 0.022), moving = [0, 0]; LEGS.forEach((l, i) => { const f = S.feet[i]; if (f && f.u < 1) moving[l.g]++; });
      LEGS.forEach((l, i) => {
        const home = W(l.rest[0], 0, l.rest[1] + S.v * 0.13); let f = S.feet[i]; if (!f || hypot(home[0] - f.p[0], home[2] - f.p[2]) > 1.7 * k) f = S.feet[i] = { p: home.slice(), a: home, b: home, u: 1 };
        if (f.u >= 1 && !moving[1 - l.g] && hypot(home[0] - f.p[0], home[2] - f.p[2]) > 0.22 * k) { f.a = f.p.slice(); f.b = home; f.u = 0; moving[l.g]++; }
        if (f.u < 1) { f.u = min(1, f.u + dt / fast); f.b = home; for (let j = 0; j < 3; j++) f.p[j] = lerp(f.a[j], f.b[j], f.u); f.p[1] = sin(f.u * PI) * 0.25 * k; if (f.u === 1) f.p[1] = 0; }
        const H = W(l.hip[0], y0 - 0.05, l.hip[1]), F = f.p, ex = F[0] - H[0], ez = F[2] - H[2], el = hypot(ex, ez) || 1, bow = (l.i < 2 ? 1 : -1) * l.sd * 0.13 * k, P = (u, y, q) => [H[0] + ex * u + ez / el * bow * q, y, H[2] + ez * u - ex / el * bow * q], K0 = P(0.20, 0.45 * k, 0.5), K1 = P(0.52, 0.55 * k, 1.1), K2 = P(0.80, 0.30 * k, 0.75);
        cap(H, K0, 0.062, 0.058, deep, 0.6); cap(K0, K1, 0.062, 0.052, c0, 0.85); cap(K1.map((v, j) => lerp(v, K2[j], 0.06)), K2, 0.050, 0.040, c0, 0.85); cap(K2.map((v, j) => lerp(v, F[j], 0.08)), F, 0.036, 0.012, c1, 0.9);
      });

      S.bits = S.bits.filter((q) => (q.l -= dt) > 0).slice(-220); for (const q of S.bits) { const f = exp(-dt * 2.6); q.vx *= f; q.vy *= f; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.w * dt; const e = min(1, q.l * 2); R.free(q.x, q.y, 13, q.r, q.c, ...c1, e); }
      S.dust.forEach((d, i) => { const x = ((d[0] + t * 0.004 * (d[2] - 0.5)) % 1 + 1) % 1; R.free(x * R.W, ((d[1] + t * 0.006 * (0.3 + d[2])) % 1) * 1000, 6 + d[2] * 4, 0, i % 3 ? "." : "+", ...c1, 0.25 + 0.35 * sin(t * (0.5 + d[2]) + i) ** 2); });
      S.flash *= exp(-dt * 3.2); if (S.flash > 0.03) for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, q = 22 + (1 - S.flash) * 190; R.free(S.fp[0] + cos(a) * q, S.fp[1] + sin(a) * q, 15, a + 1.57, "=", 1, 1, 1, S.flash * 1.1); } const c = R.proj([S.x, 0, S.z]); R.spots = [[c[0], c[1], 330 * k, 0.55], [user ? mp[0] : -999, mp[1], 130, 0.8], [S.fp[0], S.fp[1], 260, S.flash]]; R.end();
    },
  });
})();

// Lichtfalter – ein großer Schmetterling aus Zeichen fliegt dem Mauszeiger nach und setzt sich, sobald er ruht. Klick: Dort wächst eine leuchtende Blume.
(function () {
  "use strict";
  const AW = window.AsciiLive, { sin, cos, hypot, atan2, min, max, PI, abs, exp } = Math;
  // Rand, Fläche außen, Fläche innen, Adern
  const TONES = { gold: ["#ff9a1e", "#090603", [1.0, 0.30, 0.02], [1.0, 0.62, 0.10], [1.0, 0.92, 0.55]], morpho: ["#1e8cff", "#030818", [0.06, 0.20, 1.0], [0.08, 0.66, 1.0], [0.72, 0.97, 1.0]], rose: ["#ff3ca0", "#0c0410", [0.72, 0.08, 0.95], [1.0, 0.26, 0.62], [1.0, 0.82, 0.92]], smaragd: ["#14e08c", "#020b09", [0.0, 0.52, 0.42], [0.12, 0.96, 0.50], [0.80, 1.0, 0.72]] };
  const PETAL = [[1.0, 0.22, 0.55], [0.55, 0.35, 1.0], [0.20, 0.75, 1.0], [1.0, 0.55, 0.15]];
  let R, S, tone, FORE, HIND, LEAF, HEART;
  const lerp = (a, b, k) => a + (b - a) * k, wrap = (a) => atan2(sin(a), cos(a)), mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

  function wing(pts, hinge, ends, spots, step) { // Umriss, Adern vom Gelenk zum Rand, helle Punkte am Saum
    const P = AsciiRig.poly(pts); return R.shape((u, v) => {
      if (!P.in(u, v)) return null; const d = P.d(u, v), r = hypot(u - hinge[0], v - hinge[1]); let vein = 9, dir = 0; for (const e of ends) { const m = [hinge[0] * 0.4 + e[0] * 0.6 + (e[1] - hinge[1]) * 0.05, hinge[1] * 0.4 + e[1] * 0.6 - (e[0] - hinge[0]) * 0.05]; const q = min(AsciiRig.seg(u, v, hinge, m), AsciiRig.seg(u, v, m, e)); if (q < vein) { vein = q; dir = atan2(e[0] - hinge[0], -(e[1] - hinge[1])); } }
      for (const q of spots) if (hypot(u - q[0], v - q[1]) < q[2]) return [1.5, 1.45, 1.3, 0, 1.1, R.idx["@"]];
      if (d < step * 0.8) return [...tone[4].map((c) => c * 1.05), dir + PI / 2, 1, R.pick("#%&8")]; if (d < 0.13 && r > 0.45) return [...tone[2].map((c) => c * 0.22), 0, 0.85];
      if (vein < step * 0.55) return [...tone[4].map((c) => c * (1.15 - r * 0.35)), dir, 1, R.pick("|=I|")]; const k = min(1, r / 1.15); return [...mix(tone[3], tone[2], k * k).map((c) => c * (0.46 + 0.42 * (1 - k) + min(0.3, vein * 2.2))), dir, 0.96];
    }, step);
  }

  AW.run({
    colorMode: "rgb", props: { fontSize: 16, glow: 0.6, speed: 1, color: "gold", size: 1, count: 3, code: true },
    init(s) {
      const color = TONES[s.props.color] ? s.props.color : "gold"; tone = TONES[color]; R = AsciiRig(s, { bg: tone[1], tint: tone[0], step: 7.5, seed: 11, freeMax: 1800, lineMax: 5000 }); if (!R.ok) return;
      FORE = wing([[0.02, -0.02], [0.30, -0.42], [0.68, -0.80], [1.05, -1.02], [1.26, -0.98], [1.22, -0.72], [1.08, -0.42], [1.02, -0.14], [0.80, 0.06], [0.42, 0.10], [0.06, 0.12]], [0, 0.02], [[1.16, -0.98], [1.20, -0.74], [1.07, -0.46], [1.0, -0.18], [0.80, 0.04]], [[1.14, -0.88, 0.035], [1.12, -0.70, 0.032], [1.02, -0.50, 0.032], [0.97, -0.30, 0.032], [0.92, -0.12, 0.030], [0.95, -0.90, 0.028]], 0.033);
      HIND = wing([[0.02, 0.02], [0.40, 0.08], [0.76, 0.10], [0.94, 0.28], [0.90, 0.56], [0.72, 0.78], [0.56, 0.86], [0.50, 1.10], [0.42, 1.16], [0.38, 0.92], [0.22, 0.72], [0.08, 0.36]], [0, 0.06], [[0.90, 0.30], [0.86, 0.56], [0.68, 0.78], [0.44, 0.96], [0.24, 0.70]], [[0.84, 0.32, 0.030], [0.80, 0.52, 0.030], [0.68, 0.68, 0.030], [0.52, 0.76, 0.030]], 0.033);
      const L = AsciiRig.poly([[0, -0.03], [0.35, -0.26], [0.75, -0.34], [1.0, 0], [0.75, 0.34], [0.35, 0.26], [0, 0.03]]); LEAF = R.shape((u, v) => { if (!L.in(u, v)) return null; const d = L.d(u, v), c = d < 0.07 ? 1.25 : abs(v) < 0.045 ? 1.1 : 0.28 + 0.55 * (1 - u); return [c, c, c, PI / 2 + v * 0.8, 1]; }, 0.115); LEAF.size = 10;
      HEART = R.shape((u, v) => { const r = hypot(u - 0.5, v); return r < 0.5 ? [1.3 - r, 1.1 - r, 0.55, 0, 1, R.pick("@O0*")] : null; }, 0.17); HEART.size = 10;
      const N = AW.clamp(Math.round(+s.props.count || 1), 1, 5), r = R.rnd, W = R.W; S = { b: [], fl: [], dust: [], n: 0, last: -99, next: 4, mt: 0 };
      for (let i = 0; i < N; i++) S.b.push({ x: W * (0.45 + 0.1 * i), y: 480 - i * 90, vx: 0, vy: 0, a: -0.9, ph: r() * 6, sit: 0, size: i ? 62 + r() * 40 : 205, dim: i ? 0.55 : 1, gx: i ? W * (i & 1 ? 0.24 : 0.78) : W * 0.5, gy: i ? 260 + i * 60 : 430, tg: 5 + i * 2, i });
      const T0 = -90; for (let i = 0; i < 9; i++) { const left = i & 1, q = (i >> 1) / 4; S.fl.push(flower(left ? W * (0.03 + 0.20 * q) + r() * 40 : W * (0.97 - 0.20 * q) - r() * 40, 1000 - (250 - q * 150) - r() * 90, T0, 44 + r() * 26 - q * 10, r() * 4 | 0, true)); } for (let i = 0; i < 5; i++) S.fl.push(null);
      for (let i = 0; i < 60; i++) S.grass = (S.grass || []).concat([[r() < 0.5 ? r() * r() * W * 0.36 : W - r() * r() * W * 0.36, 50 + r() * 130, (r() - 0.5) * 80]]);
      for (const g of S.grass) { const n = Math.round(g[1] / 8); for (let j = 0; j < n; j++) { const f = j / n; R.still(g[0] + g[2] * f * f, 1004 - g[1] * f, 10, atan2(-g[1], 2 * g[2] * f), R.pick("/|(~"), 0.10 + tone[3][0] * 0.12, 0.55 + 0.35 * f, 0.42, 0.75 * (0.35 + 0.65 * f), f * f * 5); } }
      for (const f of S.fl) if (f) stem(f, 0);
    },
    frame(s, t, dt) {
      if (!R.ok) return; s.clear(); dt = min(dt, 0.08); const r = R.rnd, m = s.mouse, W = R.W, big = AW.clamp(+s.props.size || 1, 0.5, 1.7); R.begin(t); const mp = R.mouse(); if (m.active || m.clicks.length) S.last = t; const user = t - S.last < 9, sp = hypot(m.vx, m.vy); S.mt = m.active && sp > 0.5 ? 0 : S.mt + dt;
      if (user && m.clicks.length) plant(mp[0], mp[1], t); else if (!user && t > S.next) { S.next = t + 11 + r() * 8; if (r() < 0.6) plant(W * (0.25 + r() * 0.5), 380 + r() * 260, t); }
      for (const f of S.fl) if (f && !f.stem) stem(f, t);
      R.wind[0] = 1 + min(3, sp * 0.02);

      // Blumen: sechs Blütenblätter und ein heller Kern
      for (let i = 0; i < S.fl.length; i++) { const f = S.fl[i], z = 0.9 + i * 0.004; const age = f ? t - f.t : 0, o = f ? min(1, max(0, (age - f.wait) / 1.3)) : 0, op = o * o * (3 - 2 * o) * (1 + 0.35 * sin(o * PI)), sw = f ? (sin(t * 0.9 + f.y * 0.004) * 0.6 + sin(t * 2.1 + f.x * 0.02)) * 5 * R.wind[0] : 0, a = f && !f.keep ? min(1, max(0, (42 - age) / 4)) : 1; if (f) { f.hx = f.x + sw; if (f.keep && user) f.near = lerp(f.near || 0, hypot(mp[0] - f.x, mp[1] - f.y) < 170 ? 1 : 0, dt * 4); }
        const c = f ? PETAL[f.c].map((v) => v * (1 + (f.near || 0) * 0.8)) : [0, 0, 0], q = f ? f.r * max(0.001, op) * (1 + (f.near || 0) * 0.18) : 0.001; for (let j = 0; j < 6; j++) { const w = j / 6 * PI * 2 + (f ? f.y : 0) + sin(t * 0.7 + i) * 0.06, tilt = 0.72; R.patch(f ? [f.hx, f.y] : [-9e3, 0], [cos(w) * q, sin(w) * q * tilt], [-sin(w) * q, cos(w) * q * tilt], z - 0.0002 * (sin(w) + 1), c, LEAF, a * min(1, op * 3)); }
        R.patch(f ? [f.hx - q * 0.26, f.y] : [-9e3, 0], [q * 0.52, 0], [0, q * 0.42], z - 0.001, [1, 0.9, 0.5], HEART, a * min(1, op * 3)); if (f && !f.keep && age > 42) S.fl[i] = null; }

      const rest = S.fl.filter((f) => f && t - f.t > f.wait + 0.6 && !f.busy);
      for (const b of S.b) {
        const lead = b.i === 0, sz = b.size * big; let tx, ty, seat = null;
        if (user && lead) { const pick = S.want && t - S.want.t < 8 ? S.want : null; tx = pick ? pick.hx || pick.x : mp[0]; ty = pick ? pick.y - 70 : mp[1]; if (pick ? t - pick.t > pick.wait * 0.6 : S.mt > 0.7) seat = [tx, ty]; }
        else if (user && !lead) { const a = t * (0.5 + b.i * 0.13) + b.i * 2.1; tx = S.b[0].x + cos(a) * (330 + b.i * 50); ty = S.b[0].y + sin(a * 1.3) * 200; }
        else { if (t > b.tg) { b.tg = t + 5 + r() * 6; const f = rest.length && r() < 0.6 ? rest[(r() * rest.length) | 0] : null; b.goal = f; b.gx = f ? f.x : W * (0.12 + r() * 0.76); b.gy = f ? f.y : 160 + r() * 500; } tx = b.gx; ty = b.gy; if (b.goal && t < b.tg - 1) seat = [b.goal.hx || tx, ty]; }
        const dx = tx - b.x, dy = ty - b.y, d = hypot(dx, dy); if (seat && d < 14) b.sit = min(1, b.sit + dt * 3); else if (!seat || d > 60) b.sit = max(0, b.sit - dt * 5);
        if (b.sit >= 1 && seat) { b.x = lerp(b.x, seat[0], 0.3); b.y = lerp(b.y, seat[1], 0.3); b.vx = b.vy = 0; }
        else { const v = min(lead ? 760 : 420, d * 2.6) * (seat ? 1 : 1), fl = min(1, d / 160) * 150; b.vx = lerp(b.vx, dx / (d || 1) * v + sin(t * 3.1 + b.ph) * fl, min(1, dt * 4)); b.vy = lerp(b.vy, dy / (d || 1) * v + sin(t * 4.3 + b.ph * 2) * fl, min(1, dt * 4)); b.x += b.vx * dt; b.y += b.vy * dt; }
        const sv = hypot(b.vx, b.vy); if (sv > 25) b.a += AW.clamp(wrap(atan2(b.vy, b.vx) - b.a), -3, 3) * min(1, dt * 3.2); else b.a += wrap(-1.15 + 0.3 * sin(t * 0.35 + b.ph) - b.a) * min(1, dt * 0.8);
        const rate = lerp(15 + min(8, sv * 0.012), 1.7, b.sit) * (lead ? 1 : 1.35); b.ph += dt * rate; const f = sin(b.ph), open = lerp(0.06 + 1.18 * (0.5 + 0.5 * f), 0.10 + 0.42 * (0.5 + 0.5 * f), b.sit), hop = (1 - b.sit) * f * -sz * 0.10;
        const fx = cos(b.a), fy = sin(b.a), nx = -fy, ny = fx, ox = b.x, oy = b.y + hop, z = lead ? 0.3 : 0.5 + b.i * 0.02, bright = b.dim * (0.92 + 0.5 * max(0, sin(open * 2.4)));
        for (const sd of [-1, 1]) { const k = cos(open) * sz, lift = sin(open) * sz * 0.34, X = [nx * sd * k + fx * 0.10 * sz, ny * sd * k + fy * 0.10 * sz - lift], Y = [-fx * sz, -fy * sz], at = (q) => [ox + fx * sz * q + nx * sd * sz * 0.03, oy + fy * sz * q + ny * sd * sz * 0.03], sh = (1 - 0.28 * sd * nx * sin(open)) * bright; FORE.size = HIND.size = max(5.5, sz * 0.045); R.patch(at(0.10), X, Y, z, [sh, sh, sh], FORE); R.patch(at(0.02), X.map((v) => v * 0.94), Y, z + 0.004, [sh * 0.94, sh * 0.94, sh * 0.94], HIND); }
        const P = (q, w) => [ox + fx * sz * q + nx * sz * (w || 0), oy + fy * sz * q + ny * sz * (w || 0)], bc = mix(tone[2], tone[4], 0.55); R.cap(P(-0.02), P(-0.44), sz * 0.048, sz * 0.018, bc, { k: 0.8, z: z - 0.01, step: lead ? 7 : 5, len: sz * 0.42 }); R.cap(P(0.22), P(0.02), sz * 0.062, sz * 0.056, bc, { k: 0.9, z: z - 0.011, step: lead ? 7 : 5, len: sz * 0.2 }); R.cap(P(0.31), P(0.32), sz * 0.045, sz * 0.045, tone[4], { k: 1, z: z - 0.012, step: lead ? 6 : 4, len: 1 });
        for (const sd of [-1, 1]) for (let j = 1; j <= 7; j++) { const q = j / 7, p = P(0.34 + q * 0.34, sd * (0.03 + q * q * 0.20 + 0.01 * sin(t * 2 + j))); R.free(p[0], p[1], j === 7 ? sz * 0.075 : sz * 0.045, b.a, j === 7 ? "@" : "-", ...tone[4], b.dim); }
        // Blütenstaub
        b.e = (b.e || 0) + dt * (b.sit < 1 ? 10 + sv * 0.09 : 3) * (lead ? 1 : 0.35); while (b.e > 1) { b.e--; const p = P(-0.3 + r() * 0.4, (r() - 0.5) * 1.1 * cos(open)); S.dust.push([p[0], p[1], -b.vx * 0.05 + (r() - 0.5) * 34, 14 + (r() - 0.5) * 30, 2 + r() * 2.6, r() * 6, r() < 0.25 ? tone[4] : tone[3], r() < 0.7 ? "." : "*", 9 + r() * 7]); }
      }
      if (S.dust.length > 620) S.dust.splice(0, S.dust.length - 620); S.dust = S.dust.filter((q) => (q[4] -= dt) > 0); for (const q of S.dust) { q[0] += (q[2] + sin(t * 1.4 + q[5]) * 16) * dt; q[1] += q[3] * dt; q[2] *= exp(-dt); const e = min(1, q[4]) * (0.55 + 0.45 * sin(t * 6 + q[5])); R.free(q[0], q[1], q[8] * (q[7] === "." ? 1.7 : 1), 0, q[7], ...q[6], e * 1.2); }
      const b = S.b[0]; R.spots = [[b.x, b.y, 280 * big, 0.8], [S.b[1] ? S.b[1].x : -999, S.b[1] ? S.b[1].y : 0, 130, 0.5], [user ? mp[0] : -999, mp[1], 110, 0.5]]; R.end();
    },
  });

  function flower(x, y, t, r, c, keep) { return { x, y, t, r, c, keep, wait: keep ? 0 : 0.55, near: 0 }; }
  function stem(f, t) { f.stem = true; const h = 1010 - f.y, pts = [], n = 14, bx = f.x + (R.rnd() - 0.5) * 90, q = (R.rnd() - 0.5) * 60; for (let i = 0; i <= n; i++) { const u = i / n; pts.push([lerp(bx, f.x, u) + sin(u * PI) * q, 1010 - h * u]); }
    if (f.keep) { let run = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < l; d += 7) { const u = (i - 1 + d / l) / n; R.still(lerp(a[0], b[0], d / l), lerp(a[1], b[1], d / l), 11, atan2(b[1] - a[1], b[0] - a[0]), R.pick("=-~"), 0.12, 0.85, 0.5, 0.5 + 0.4 * u, u * u * 5); } run += l; } }
    else { R.line(pts, { color: [0.14, 0.95, 0.55], size: 12, life: 42, speed: 5, set: "=-~=" }); for (const sd of [-1, 1]) { const i = 4 + (R.rnd() * 5 | 0), p = pts[i], L = 50 + R.rnd() * 40; R.line([p, [p[0] + sd * L * 0.5, p[1] - L * 0.45], [p[0] + sd * L, p[1] - L * 0.35]], { color: [0.12, 0.8, 0.5], size: 13, life: 42, speed: 4, d0: i / n, d1: 1, taper: 0.5, set: "%#=-" }); } } }
  function plant(x, y, t) { const f = flower(x, y, t, 52 + R.rnd() * 26, R.rnd() * 4 | 0, false); let k = S.fl.findIndex((q, i) => i >= 9 && !q); if (k < 0) { k = 9; for (let i = 9; i < S.fl.length; i++) if (S.fl[i].t < S.fl[k].t) k = i; } S.fl[k] = f; S.want = f; for (let i = 0; i < 46; i++) { const a = R.rnd() * 6.3, v = 40 + R.rnd() * 220; S.dust.push([x, y, cos(a) * v, sin(a) * v * 0.7, 1 + R.rnd() * 1.8, R.rnd() * 6, R.rnd() < 0.4 ? [1, 1, 0.85] : PETAL[f.c], R.rnd() < 0.5 ? "*" : "+", 9 + R.rnd() * 6]); } }
})();

// Lichtschlange – sie gleitet dem Mauszeiger hinterher, frisst leuchtende Früchte und wird immer länger. Ein Klick gibt Tempo.
(function () {
  "use strict";
  const AW = window.AsciiLive, M = AsciiPlay, { sin, cos, hypot, atan2, min, max, PI, abs, exp } = Math, lerp = (a, b, k) => a + (b - a) * k, wrap = (a) => atan2(sin(a), cos(a)), STEP = 0.13;
  const SKIN = { neon: [[0.10, 1.0, 0.70], [0.10, 0.45, 1.0]], feuer: [[1.0, 0.75, 0.15], [1.0, 0.18, 0.12]], galaxie: [[1.0, 0.40, 0.85], [0.35, 0.30, 1.0]], gold: [[1.0, 0.86, 0.45], [0.80, 0.42, 0.10]] };
  let P, S, G, sk;
  const START = () => ({ x: -1.5, z: 0.6, a: 0.3, len: 26, path: [], fruit: [], boost: 0, dead: 0, gold: 6, chew: [], turn: 0 });
  const reset = () => { Object.assign(S, START()); for (let i = 0; i < 400; i++) S.path.push([S.x - sin(S.a) * i * STEP * 0.6, S.z - cos(S.a) * i * STEP * 0.6]); for (let i = 0; i < 4; i++) S.fruit.push(fruit(0)); };
  const fruit = (k) => { for (let q = 0; ; q++) { const x = (S.rnd() * 2 - 1) * (S.bx - 0.7), z = (S.rnd() * 2 - 1) * (S.bz - 0.6); if (q > 60 || (hypot(x - S.x, z - S.z) > 1.4 && !S.path.slice(0, S.len).some((p, i) => i % 3 === 0 && hypot(x - p[0], z - p[1]) < 0.6))) return { x, z, k, t: 0, h: (S.rnd() * 3) | 0, s: S.rnd() * 6 }; } };

  AW.run({
    colorMode: "rgb", props: { fontSize: 16, glow: 0.6, speed: 1, color: "neon", level: "normal" },
    init(s) {
      sk = SKIN[s.props.color] || SKIN.neon; P = AsciiPlay(s, { bg: "#04030f", tint: "#6a3cff", far: 26, step: 8.2, codeAlpha: 0.6 }); if (!P.ok) return;
      const asp = max(1.6, min(2.4, P.W / 1000)); S = { rnd: AW.rng(14), fx: [], bz: 3.05, bx: 3.05 * asp * 0.90, shake: 0 }; reset(); G = P.match("schlange", reset);
    },
    frame(s, t, dt) {
      if (!P.ok) return; s.clear(); dt = min(dt, 0.06); const m = s.mouse, R = S.rnd, mode = G.tick(t), hard = { leicht: 0.8, normal: 1, schwer: 1.25 }[s.props.level] || 1; S.shake *= exp(-dt * 6);
      P.cam([sin(t * 88) * S.shake * 0.1, 8.2, 4.3 + cos(t * 73) * S.shake * 0.1], [0, 0, 0.22], 0.72);

      if (mode !== "over") {
        // Richtung: zur Maus oder von allein zur nächsten Frucht, dem eigenen Körper ausweichend
        let want; const near = (x, z, from) => { let d = 9; for (let i = from; i < S.len; i += 2) { const p = S.path[i]; d = min(d, hypot(p[0] - x, p[1] - z)); } return d; };
        if (mode === "play") { const h = P.hit(m.x, m.y, 0.1), dx = h[0] - S.x, dz = h[2] - S.z; const d = hypot(dx, dz); if (d < 0.45) S.past = true; else if (d > 1.5) S.past = false; want = S.past ? S.a : atan2(dx, dz); /* ruht die Maus, zieht sie weite Schleifen */ }
        else { const f = S.fruit.slice().sort((a, b) => hypot(a.x - S.x, a.z - S.z) - b.k * 2 - hypot(b.x - S.x, b.z - S.z) + a.k * 2)[0], g = atan2(f.x - S.x, f.z - S.z) + sin(t * 2.2) * 0.25; let best = -1e9; want = S.a; for (let q = -8; q <= 8; q++) { const a = S.a + q * 0.28, c = min(near(S.x + sin(a) * 0.7, S.z + cos(a) * 0.7, 9), near(S.x + sin(a) * 1.4, S.z + cos(a) * 1.4, 14) * 1.1), ox = max(0, abs(S.x + sin(a) * 1.1) - S.bx + 0.2), oz = max(0, abs(S.z + cos(a) * 1.1) - S.bz + 0.2), v = min(c, 0.6) * 9 - abs(wrap(a - g)) - abs(q) * 0.04 - (ox + oz) * 20; if (v > best) { best = v; want = a; } } }
        if (mode === "play" && m.clicks.length) S.boost = 0.7; S.boost = max(0, S.boost - dt); const v = (2.5 + min(1.6, S.len * 0.006)) * hard * (S.boost > 0 ? 1.8 : 1), da = AW.clamp(wrap(want - S.a), -1, 1) * 7.5; S.turn = lerp(S.turn, da, min(1, dt * 12)); S.a += S.turn * dt;
        S.x += sin(S.a) * v * dt; S.z += cos(S.a) * v * dt; if (abs(S.x) > S.bx - 0.12) { S.x = Math.sign(S.x) * (S.bx - 0.12); S.a = atan2(-sin(S.a), cos(S.a)); } if (abs(S.z) > S.bz - 0.12) { S.z = Math.sign(S.z) * (S.bz - 0.12); S.a = atan2(sin(S.a), -cos(S.a)); }
        // Körper: Punkte im festen Abstand hinter dem Kopf
        S.path[0] = [S.x, S.z]; for (let i = 1; i < S.path.length; i++) { const a = S.path[i - 1], b = S.path[i], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz); if (l > STEP) { S.path[i] = [a[0] + dx / l * STEP, a[1] + dz / l * STEP]; } }
        if (near(S.x + sin(S.a) * 0.1, S.z + cos(S.a) * 0.1, 12) < 0.20 && S.len > 16) { S.shake = 1.5; for (let i = 0; i < S.len; i += 1) { const p = S.path[i]; for (let q = 0; q < 2; q++) S.fx.push({ p: [p[0], 0.2, p[1]], v: [(R() - 0.5) * 4, 1 + R() * 3.5, (R() - 0.5) * 4], l: 0.6 + R() * 1.1, c: sk[i & 1] }); } if (mode === "play") G.over(t); else { G.score = 0; reset(); } }
        for (const f of S.fruit) { f.t += dt; if (hypot(f.x - S.x, f.z - S.z) < 0.38) { f.dead = true; const n = f.k ? 5 : 1; G.score += n; S.len = min(390, S.len + 3 + n); S.chew.push(0); const c = f.k ? [1, 0.85, 0.3] : [1, 0.35, 0.45]; for (let i = 0; i < 22 * (f.k ? 2 : 1); i++) { const a = R() * 6.3, u = 0.6 + R() * 2.4; S.fx.push({ p: [f.x, 0.25, f.z], v: [cos(a) * u, 1 + R() * 2.5, sin(a) * u], l: 0.4 + R() * 0.7, c }); } } if (f.k && f.t > 8) f.dead = true; }
        S.fruit = S.fruit.filter((f) => !f.dead); while (S.fruit.filter((f) => !f.k).length < 4) S.fruit.push(fruit(0)); S.gold -= dt; if (S.gold < 0) { S.gold = 12 + R() * 8; S.fruit.push(fruit(1)); }
      }
      S.chew = S.chew.map((c) => c + dt * 26).filter((c) => c < S.len);

      P.begin(t); P.clear(); const uL = new Float32Array(48), uLc = new Float32Array(36); let li = 0; const light = (x, z, w, c) => { if (li < 12) { uL.set([x, 0, z, w], li * 4); uLc.set(c, li * 3); li++; } };
      if (mode !== "over") {
        const n = S.len, w = (i) => { const u = i / n; let r = 0.195 * min(1, 0.62 + i * 0.05) * Math.pow(max(0, 1 - u), 0.42) + 0.018; for (const c of S.chew) r += 0.07 * exp(-((i - c) ** 2) * 0.12); return r; }, H = 0.20; light(S.x, S.z, 1.0 + (S.boost > 0 ? 0.7 : 0), sk[0]);
        for (let i = 1; i < n; i++) { const a = S.path[i - 1], b = S.path[i], u = i / n, c = sk[0].map((v, q) => lerp(v, sk[1][q], u)), st = (i % 6) < 2, r = w(i); P.caps.push(a[0], H * (1 - u * 0.5), a[1], w(i - 1), b[0], H * (1 - u * 0.5), b[1], r, ...(st ? c.map((v) => v * 0.45 + 0.02) : c), st ? 0.5 : -0.22, 0, 1, 0, 0.9); if (i % 24 === 12) light(b[0], b[1], 0.55 * (1 - u * 0.6), c); }
        const f = [sin(S.a), cos(S.a)], sd = [cos(S.a), -sin(S.a)], q = (a, b, y) => [S.x + f[0] * a + sd[0] * b, y, S.z + f[1] * a + sd[1] * b]; P.caps.push(...q(-0.02, 0, 0.20), 0.225, ...q(0.24, 0, 0.18), 0.155, ...sk[0], 0.6, 0, 1, 0, 0.78); for (const e of [-1, 1]) { P.caps.push(...q(0.14, e * 0.125, 0.31), 0.066, ...q(0.145, e * 0.125, 0.31), 0.066, 1, 1, 1, -0.9, 0, 1, 0, 1); P.caps.push(...q(0.185, e * 0.135, 0.335), 0.040, ...q(0.19, e * 0.135, 0.335), 0.040, 0.02, 0.02, 0.05, 0.5, 0, 1, 0, 1); }
        const tg = max(0, sin(t * 5.3)) * max(0, sin(t * 0.9)); if (tg > 0.05) { P.caps.push(...q(0.30, 0, 0.16), 0.016, ...q(0.30 + 0.18 * tg, 0, 0.15), 0.014, 1, 0.3, 0.4, -0.6, 0, 1, 0, 1); for (const e of [-1, 1]) P.caps.push(...q(0.30 + 0.18 * tg, 0, 0.15), 0.013, ...q(0.30 + 0.26 * tg, e * 0.06, 0.15), 0.010, 1, 0.3, 0.4, -0.6, 0, 1, 0, 1); }
        if (S.boost > 0) for (let i = 0; i < 3; i++) S.fx.push({ p: [S.x + (R() - 0.5) * 0.2, 0.15, S.z + (R() - 0.5) * 0.2], v: [(R() - 0.5), R(), (R() - 0.5)], l: 0.5, c: sk[0] });
      }
      for (const f of S.fruit) { const g = min(1, f.t * 3), k = g * (1 + 0.06 * sin(t * 3 + f.s)) * (f.k ? 1.25 : 1) * (f.k && f.t > 6 ? 0.6 + 0.4 * abs(sin(t * 9)) : 1), y = 0.24 + 0.05 * sin(t * 2.2 + f.s), c = f.k ? [1, 0.78, 0.18] : [[1, 0.18, 0.28], [1, 0.45, 0.10], [0.95, 0.20, 0.75]][f.h]; for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + f.s; P.caps.push(f.x + cos(a) * 0.05 * k, y, f.z + sin(a) * 0.05 * k, 0.135 * k, f.x + cos(a) * 0.05 * k, y + 0.02, f.z + sin(a) * 0.05 * k, 0.13 * k, ...c, f.k ? -0.4 : 0.7, 0, 1, 0, 1); } P.caps.push(f.x, y + 0.12 * k, f.z, 0.018, f.x + 0.05 * k, y + 0.24 * k, f.z, 0.014, 0.5, 0.35, 0.2, 0.1, 0, 0, 1, 1); P.caps.push(f.x + 0.05 * k, y + 0.21 * k, f.z, 0.03 * k, f.x + 0.17 * k, y + 0.24 * k, f.z - 0.03, 0.015 * k, 0.3, 0.95, 0.35, -0.2, 0, 1, 0, 0.35); P.dots.push(f.x, y, f.z, 1.0 * k, ...c, 0.30); light(f.x, f.z, 0.65 * g, c); }
      S.fx = S.fx.filter((f) => (f.l -= dt) > 0).slice(-380); for (const f of S.fx) { f.v[1] -= 6 * dt; for (let i = 0; i < 3; i++) f.p[i] += f.v[i] * dt; if (f.p[1] < 0.03) { f.p[1] = 0.03; f.v[1] *= -0.4; } P.dots.push(...f.p, 0.11, ...f.c, min(1, f.l * 2)); }

      G.hud(t, sk[0].map((v) => 60 + v * 195)); // Spielfeld: Rand aus Zeichen, der Boden leuchtet nur dort, wo Licht hinfällt
      for (const e of [-1, 1]) { P.line([-S.bx, 0, e * S.bz], [S.bx, 0, e * S.bz], [0.62, 0.22, 1.0], 0.95); P.line([e * S.bx, 0, -S.bz], [e * S.bx, 0, S.bz], [0.62, 0.22, 1.0], 0.95); }
      for (let z = -S.bz + 0.22, j = 0; z < S.bz; z += 0.235, j++) for (let x = -S.bx + 0.2 + (j & 1) * 0.12; x < S.bx; x += 0.235) { let r = 0.05, g = 0.05, b = 0.17; for (let i = 0; i < li; i++) { const d = (x - uL[i * 4]) ** 2 + (z - uL[i * 4 + 2]) ** 2; if (d < 3) { const e = exp(-d * 2.1) * uL[i * 4 + 3] * 0.62; r += uLc[i * 3] * e; g += uLc[i * 3 + 1] * e; b += uLc[i * 3 + 2] * e; } } P.mark(x, 0, z, r + g + b > 0.35 ? "+" : ".", 13, [r, g, b], 1); }
      P.draw();
    },
  });
})();

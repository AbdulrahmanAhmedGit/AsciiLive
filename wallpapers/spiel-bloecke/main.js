// Neonblöcke – der Ball räumt eine Wand aus leuchtenden Blöcken ab. Der Schläger folgt der Maus, ein Klick startet den Ball.
(function () {
  "use strict";
  const AW = window.AsciiLive, M = AsciiPlay, { sin, cos, hypot, min, max, PI, abs, exp } = Math, lerp = (a, b, k) => a + (b - a) * k;
  const W = 5.2, TOP = -4.4, PAD = 4.0, COL = 12, BW = 2 * W / COL, BD = 0.52;
  const HUE = [[1.0, 0.22, 0.32], [1.0, 0.52, 0.12], [1.0, 0.85, 0.20], [0.30, 0.95, 0.42], [0.15, 0.78, 1.0], [0.42, 0.40, 1.0], [0.85, 0.32, 1.0]];
  // Formen der Wände: 12 breit, Ziffer = Reihe/Farbe, h = braucht zwei Treffer
  const LEVEL = [
    ["111111111111", "222222222222", "333333333333", "444444444444", "555555555555"],
    ["..11....11..", ".1hh1..1hh1.", "111111111111", "111111111111", ".1111111111.", "..11111111..", "....1111....", ".....11....."],
    ["4..4..4..4..", ".44.44.44.44", "333333333333", "hh........hh", "55555..55555", "66666..66666"],
    [".....77.....", "....7777....", "...77hh77...", "..77hhhh77..", "...77hh77...", "....7777....", ".....77....."],
    ["1.2.3.4.5.6.", ".1.2.3.4.5.6", "1.2.3.4.5.6.", ".1.2.3.4.5.6", "hh..hhhh..hh", "7777.77.7777"],
  ];
  let P, S, G;
  const wall = (n) => { const L = LEVEL[n % LEVEL.length], o = []; L.forEach((r, j) => [...r].forEach((c, i) => { if (c !== ".") o.push({ x: -W + (i + 0.5) * BW, z: TOP + 0.75 + j * (BD + 0.06), hp: c === "h" ? 2 : 1, c: c === "h" ? [0.75, 0.80, 0.92] : HUE[(c - 1 + (n % LEVEL.length === 1 ? 0 : 0)) % 7], in: -(i * 0.03 + j * 0.06), f: 0 }); })); return o; };
  const START = (rnd, demo) => ({ lv: demo ? (rnd() * LEVEL.length) | 0 : 0, br: null, balls: [], life: 3, wide: 0, slow: 0, drop: [], stick: true, wait: 0, combo: 0, fl: 0 });

  AW.run({
    colorMode: "rgb", props: { fontSize: 16, glow: 0.6, speed: 1, level: "normal" },
    init(s) {
      P = AsciiPlay(s, { bg: "#030512", tint: "#2a60ff", far: 30, step: 8.2, codeAlpha: 0.5 }); if (!P.ok) return;
      const rnd = AW.rng(31); S = Object.assign({ rnd, x: 0, vx: 0, bits: [], fx: [], shake: 0, tilt: 0 }, START(rnd, true)); S.br = wall(S.lv);
      G = P.match("bloecke", (real) => { Object.assign(S, START(rnd, !real)); S.br = wall(S.lv); });
    },
    frame(s, t, dt) {
      if (!P.ok) return; s.clear(); dt = min(dt, 0.06); const m = s.mouse, R = S.rnd, mode = G.tick(t), hard = { leicht: 0.8, normal: 1, schwer: 1.25 }[s.props.level] || 1;
      S.shake *= exp(-dt * 7); S.tilt = lerp(S.tilt, S.x * 0.14, min(1, dt * 3)); P.cam([S.tilt + sin(t * 87) * S.shake * 0.08, 8.6 + cos(t * 79) * S.shake * 0.08, 9.3], [S.tilt * 0.5, 0, 0.55], 0.72);
      const pw = (S.wide > 0 ? 1.45 : 0.95); S.wide = max(0, S.wide - dt); S.slow = max(0, S.slow - dt); S.fl = max(0, S.fl - dt * 2);
      let want; if (mode === "demo") { const b = S.balls.filter((q) => q.v[1] > 0).sort((a, c) => c.z - a.z)[0] || S.balls[0]; let x = b ? b.x : 0; if (b && b.v[1] > 0) { x = b.x + b.v[0] * (PAD - b.z) / b.v[1]; const w = W - 0.16; x = ((x + w) % (4 * w) + 4 * w) % (4 * w); x = x > 2 * w ? 4 * w - x : x; x -= w; } want = x + sin(t * 1.3) * 0.55; } else want = P.hit(m.x, m.y, 0.2)[0];
      want = AW.clamp(want, -W + pw, W - pw); const ox = S.x; if (mode !== "over") S.x += (want - S.x) * min(1, dt * (mode === "demo" ? 9 : 22)); S.vx = lerp(S.vx, (S.x - ox) / max(dt, 1e-3), 0.4);
      const boom = (x, z, c, n) => { for (let i = 0; i < n; i++) { const a = R() * 6.3, v = 1 + R() * 4; S.fx.push({ p: [x, 0.3, z], v: [cos(a) * v, 1 + R() * 3.5, sin(a) * v], l: 0.4 + R() * 0.6, c }); } };

      if (S.stick && mode !== "over") { S.wait += dt; if (!S.balls.length) S.balls.push({ x: S.x, z: PAD - 0.32, v: [0, 0], tr: [] }); const b = S.balls[0]; b.x = S.x; b.z = PAD - 0.32; if ((mode === "demo" && S.wait > 1.2) || (mode === "play" && S.wait > 0.3 && m.clicks.length) || S.wait > 6) { S.stick = false; const a = (R() - 0.5) * 0.9; b.v = [sin(a), -cos(a)]; } }
      const speed = (6.4 + min(3.2, S.lv * 0.45) + min(1.6, S.combo * 0.03)) * hard * (S.slow > 0 ? 0.65 : 1);
      if (!S.stick) for (const b of S.balls) {
        const n = 4, e = speed * dt / n; for (let k = 0; k < n && !b.dead; k++) {
          b.x += b.v[0] * e; b.z += b.v[1] * e; if (abs(b.x) > W - 0.16) { b.x = Math.sign(b.x) * (W - 0.16); b.v[0] *= -1; } if (b.z < TOP + 0.16) { b.z = TOP + 0.16; b.v[1] = abs(b.v[1]); }
          for (const q of S.br) { const dx = b.x - q.x, dz = b.z - q.z, hx = BW / 2 + 0.13, hz = BD / 2 + 0.13; if (q.hp > 0 && abs(dx) < hx && abs(dz) < hz) { if (hx - abs(dx) < hz - abs(dz)) { b.v[0] = abs(b.v[0]) * Math.sign(dx || 1); b.x = q.x + Math.sign(dx || 1) * hx; } else { b.v[1] = abs(b.v[1]) * Math.sign(dz || 1); b.z = q.z + Math.sign(dz || 1) * hz; } q.hp--; q.f = 1; S.combo++; if (q.hp <= 0) { G.score += 10 * (1 + min(9, S.combo / 5 | 0)); S.shake = min(1.2, S.shake + 0.35); boom(q.x, q.z, q.c, 12); for (let i = 0; i < 5; i++) S.bits.push({ p: [q.x + (R() - 0.5) * BW * 0.8, 0.3, q.z + (R() - 0.5) * BD], v: [(R() - 0.5) * 4 + b.v[0] * 2, 2 + R() * 4, (R() - 0.5) * 3 - b.v[1]], r: 0.09 + R() * 0.12, a: R() * 6, w: R() * 12 - 6, l: 1.6, c: q.c }); if (R() < 0.13) S.drop.push({ x: q.x, z: q.z, k: (R() * 3) | 0 }); } break; } }
          if (b.v[1] > 0 && b.z > PAD - 0.30 && b.z < PAD + 0.15 && abs(b.x - S.x) < pw + 0.14) { const a = AW.clamp((b.x - S.x) / pw * 1.0 + S.vx * 0.02, -1.15, 1.15); b.v = [sin(a), -cos(a)]; b.z = PAD - 0.30; S.combo = 0; S.hit = 1; boom(b.x, b.z, [0.4, 0.9, 1], 6); }
          if (abs(b.v[1]) < 0.18) { b.v[1] = 0.18 * Math.sign(b.v[1] || 1); const l = hypot(...b.v); b.v[0] /= l; b.v[1] /= l; } if (b.z > 6.4) b.dead = true;
        }
        b.tr.unshift([b.x, b.z]); b.tr.length = min(b.tr.length, 12);
      }
      S.balls = S.balls.filter((b) => !b.dead);
      if (!S.balls.length && !S.stick && mode !== "over") { S.fl = 1; S.shake = 1.5; S.stick = true; S.wait = 0; S.combo = 0; if (mode === "play" && --S.life <= 0) G.over(t); }
      for (const d of S.drop) { d.z += 2.4 * dt; if (abs(d.z - PAD) < 0.3 && abs(d.x - S.x) < pw + 0.2) { d.dead = true; G.score += 50; boom(d.x, d.z, [1, 1, 0.6], 20); if (d.k === 0) S.wide = 12; else if (d.k === 1) S.slow = 8; else for (const b of S.balls.slice(0, 2)) for (const a of [-0.5, 0.5]) if (S.balls.length < 6 && !S.stick) S.balls.push({ x: b.x, z: b.z, v: [b.v[0] * cos(a) - b.v[1] * sin(a), b.v[0] * sin(a) + b.v[1] * cos(a)], tr: [] }); } } S.drop = S.drop.filter((d) => !d.dead && d.z < 6);
      if (S.br.length && !S.br.some((q) => q.hp > 0)) { S.lv++; S.br = wall(S.lv); S.balls = []; S.stick = true; S.wait = 0; G.score += 200; S.life = min(5, S.life + 1); }

      P.begin(t); P.clear(); for (const sd of [-1, 1]) P.box.push(sd * (W + 0.16), 0.18, 0.05, 0, 0.12, 0.20, 4.75, 0, 0.18, 0.40, 1.0, -0.55, 0, 0, 0, 1); P.box.push(0, 0.18, TOP - 0.18, 0, W + 0.28, 0.20, 0.12, 0, 0.18, 0.40, 1.0, -0.55, 0, 0, 0, 1);
      for (const q of S.br) { if (q.hp <= 0) continue; q.in = min(1, q.in + dt * 1.6); q.f = max(0, q.f - dt * 5); const e = max(0, q.in), k = e * e * (3 - 2 * e), y = 0.24 + (1 - k) * 5 + 0.05 * sin(t * 1.6 + q.x + q.z), c = q.c.map((v) => lerp(v, 1, q.f)); if (e > 0) P.box.push(q.x, y, q.z, 0, BW / 2 - 0.045, 0.20, BD / 2 - 0.02, 0, ...c, q.f > 0.1 ? -1 : 0.45, 0, 0, 0, 1); }
      if (mode !== "over") { S.hit = max(0, (S.hit || 0) - dt * 5); const g = 0.2 + S.hit * 0.10; P.caps.push(S.x - pw + 0.16, g, PAD, 0.17, S.x + pw - 0.16, g, PAD, 0.17, 0.75, 0.86, 1.0, 0.8, 0, 1, 0, 0.8); for (const sd of [-1, 1]) P.caps.push(S.x + sd * (pw - 0.38), g, PAD, 0.20, S.x + sd * (pw - 0.12), g, PAD, 0.19, ...(S.wide > 0 ? [1, 0.75, 0.2] : [0.1, 0.85, 1]), -0.8, 0, 1, 0, 0.9); for (let i = 0; i < 7; i++) P.dots.push(S.x + (i / 3 - 1) * pw * 0.8, 0.12, PAD + 0.1, 0.8, 0.1, 0.6, 1, 0.10); }
      const uB = new Float32Array(24); S.balls.slice(0, 6).forEach((b, i) => { uB.set([b.x, 0, b.z, 1], i * 4); P.caps.push(b.x, 0.22, b.z, 0.16, b.x, 0.221, b.z, 0.16, 1, 0.92, 0.72, -0.8, 0, 1, 0, 1); P.dots.push(b.x, 0.25, b.z, 0.85, 1, 0.75, 0.35, 0.6); b.tr.forEach((q, j) => P.dots.push(q[0], 0.22, q[1], 0.42 * (1 - j / 13), 1, 0.55, 0.2, 0.5 * (1 - j / 12))); });
      for (const d of S.drop) { const c = [[1, 0.75, 0.2], [0.35, 0.65, 1], [1, 0.3, 0.8]][d.k]; P.caps.push(d.x - 0.18, 0.28, d.z, 0.15, d.x + 0.18, 0.28, d.z, 0.15, ...c, -0.7, 0, 1, 0, 1); P.dots.push(d.x, 0.3, d.z, 0.95, ...c, 0.35); }
      S.bits = S.bits.filter((b) => (b.l -= dt) > 0).slice(-110); for (const b of S.bits) { b.v[1] -= 13 * dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; if (b.p[1] < b.r) { b.p[1] = b.r; b.v[1] *= -0.45; b.v[0] *= 0.7; b.v[2] *= 0.7; } b.a += b.w * dt; const k = min(1, b.l * 2); P.box.push(...b.p, 0, b.r * k, b.r * 0.7 * k, b.r * k, 0, ...b.c, 0.3, ...P.quat(1, 0.5, 0.3, b.a)); }
      S.fx = S.fx.filter((f) => (f.l -= dt) > 0).slice(-300); for (const f of S.fx) { f.v[1] -= 6 * dt; for (let i = 0; i < 3; i++) f.p[i] += f.v[i] * dt; P.dots.push(...f.p, 0.13, ...f.c, min(1, f.l * 2.5)); }

      G.hud(t, [255, 200, 110]); if (mode === "play") P.text("●".repeat(max(0, S.life)), 0.36, 0.075, 0.05, [120, 220, 255], 1, "right"); // Boden: Raster aus Punkten, hell unter den Bällen
      for (let z = TOP; z < 5; z += 0.36) for (let x = -W + 0.12; x < W; x += 0.36) { let l = 0; for (const b of S.balls) { const d = (x - b.x) ** 2 + (z - b.z) ** 2; if (d < 4) l += exp(-d * 1.8); } const fl = S.fl * max(0, (z - 1) / 4); P.mark(x, 0, z, l > 0.25 ? "+" : ".", 13, [0.05 + l * 0.9 + fl, 0.09 + l * 0.55, 0.26 + l * 0.2], 0.9); }
      P.draw();
    },
  });
})();

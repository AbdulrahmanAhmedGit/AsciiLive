// Kugellabyrinth – das Brett kippt mit der Maus. Die Kugel rollt durch die Gänge, sammelt Kristalle ein und darf in kein Loch fallen.
(function () {
  "use strict";
  const AW = window.AsciiLive, M = AsciiPlay, { sin, cos, hypot, min, max, PI, abs, exp, floor } = Math, lerp = (a, b, k) => a + (b - a) * k, NX = 11, NZ = 6, R0 = 0.23, T = 0.07;
  let P, S, G; const cx = (i) => i - (NX - 1) / 2, cz = (j) => j - (NZ - 1) / 2, id = (i, j) => j * NX + i;

  function maze(R, lv) { // Tiefensuche, danach ein paar Wände öffnen, damit es Rundwege gibt
    const E = Array.from({ length: NX * NZ }, () => [1, 1, 1, 1]), seen = new Uint8Array(NX * NZ), dir = [[1, 0], [0, 1], [-1, 0], [0, -1]], st = [[0, 0]]; seen[0] = 1;
    while (st.length) { const [i, j] = st[st.length - 1], o = dir.map((d, k) => [i + d[0], j + d[1], k]).filter(([a, b]) => a >= 0 && b >= 0 && a < NX && b < NZ && !seen[id(a, b)]); if (!o.length) { st.pop(); continue; } const [a, b, k] = o[(R() * o.length) | 0]; E[id(i, j)][k] = 0; E[id(a, b)][(k + 2) % 4] = 0; seen[id(a, b)] = 1; st.push([a, b]); }
    for (let q = 0; q < 20; q++) { const i = (R() * (NX - 1)) | 0, j = (R() * (NZ - 1)) | 0, k = (R() * 2) | 0; E[id(i, j)][k] = 0; E[id(i + dir[k][0], j + dir[k][1])][(k + 2) % 4] = 0; }
    const walls = []; // [x0, z0, x1, z1]
    for (let j = 0; j <= NZ; j++) { let a = -1; for (let i = 0; i <= NX; i++) { const w = i < NX && (j === 0 || j === NZ || E[id(i, j)][3]); if (w && a < 0) a = i; if (!w && a >= 0) { walls.push([a - NX / 2, j - NZ / 2, i - NX / 2, j - NZ / 2]); a = -1; } } }
    for (let i = 0; i <= NX; i++) { let a = -1; for (let j = 0; j <= NZ; j++) { const w = j < NZ && (i === 0 || i === NX || E[id(i, j)][2]); if (w && a < 0) a = j; if (!w && a >= 0) { walls.push([i - NX / 2, a - NZ / 2, i - NX / 2, j - NZ / 2]); a = -1; } } }
    const used = new Set([0, id(1, 0), id(0, 1)]), pick = () => { for (let k = 0; k < 400; k++) { const i = (R() * NX) | 0, j = (R() * NZ) | 0; if (!used.has(id(i, j))) { used.add(id(i, j)); return [i, j]; } } return [NX - 1, NZ - 1]; };
    const goal = [NX - 1, NZ - 1]; used.add(id(...goal)); const gems = Array.from({ length: 4 + min(4, lv) }, () => { const [i, j] = pick(); return { x: cx(i), z: cz(j), i, j, s: R() * 6 }; });
    // Löcher sitzen am Rand einer Zelle, vorbei kommt man immer
    const holes = []; for (let q = 0; q < min(9, 3 + lv); q++) { const [i, j] = pick(), c = (R() * 4) | 0; holes.push({ x: cx(i) + (c & 1 ? 0.24 : -0.24), z: cz(j) + (c & 2 ? 0.24 : -0.24), i, j, r: 0.22 }); }
    return { E, walls, gems, holes, goal };
  }
  const way = (a, b) => { // kürzester Weg von Zelle a nach b, Zellen mit Loch kosten mehr
    const dist = new Float32Array(NX * NZ).fill(1e9), from = new Int16Array(NX * NZ).fill(-1), open = [a]; dist[a] = 0; const bad = new Set(S.mz.holes.map((h) => id(h.i, h.j)));
    while (open.length) { open.sort((p, q) => dist[q] - dist[p]); const c = open.pop(), i = c % NX, j = (c / NX) | 0; if (c === b) break; [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach((d, k) => { if (S.mz.E[c][k]) return; const n = id(i + d[0], j + d[1]), w = dist[c] + (bad.has(n) ? 7 : 1); if (w < dist[n]) { dist[n] = w; from[n] = c; open.push(n); } }); }
    let c = b; while (from[c] !== a && from[c] >= 0) c = from[c]; return c; };

  AW.run({
    colorMode: "rgb", props: { fontSize: 16, glow: 0.6, speed: 1, level: "normal" },
    init(s) {
      P = AsciiPlay(s, { bg: "#03060f", tint: "#1e7aff", far: 30, step: 8.2, codeAlpha: 0.45, fill: 0.10 }); if (!P.ok) return;
      const rnd = AW.rng(8); S = { rnd, tx: 0, tz: 0, fx: [], fade: 0 }; const go = () => { S.lv = 0; S.life = 3; fresh(); }; G = P.match("labyrinth", go); go();
    },
    frame(s, t, dt) {
      if (!P.ok) return; s.clear(); dt = min(dt, 0.06); const m = s.mouse, R = S.rnd, mode = G.tick(t), mz = S.mz, hard = { leicht: 0.8, normal: 1, schwer: 1.25 }[s.props.level] || 1;
      let ax, az; if (mode === "demo" || !P.busy(t)) { const i = AW.clamp(Math.round(S.x + (NX - 1) / 2), 0, NX - 1), j = AW.clamp(Math.round(S.z + (NZ - 1) / 2), 0, NZ - 1), g = mz.gems.slice().sort((a, b) => hypot(a.x - S.x, a.z - S.z) - hypot(b.x - S.x, b.z - S.z)).find((q) => q === S.aim) || mz.gems[0]; S.aim = g; const to = g ? id(g.i, g.j) : id(...mz.goal), c = way(id(i, j), to); let gx = cx(c % NX), gz = cz((c / NX) | 0); if (c === id(i, j)) { gx = g ? g.x : gx; gz = g ? g.z : gz; } else { if (abs(gx - S.x) > 0.5 && abs(S.z - cz(j)) > 0.12) gx = cx(i); if (abs(gz - S.z) > 0.5 && abs(S.x - cx(i)) > 0.12) gz = cz(j); } for (const h of mz.holes) { const d = hypot(S.x - h.x, S.z - h.z); if (d < 0.75) { gx += (S.x - h.x) / d * 0.35; gz += (S.z - h.z) / d * 0.35; } } ax = AW.clamp((gx - S.x) * 1.5 - S.vx * 0.55, -1, 1); az = AW.clamp((gz - S.z) * 1.5 - S.vz * 0.55, -1, 1); if (mode === "play") ax = az = 0; }
      else { ax = AW.clamp((m.x / s.cols * 2 - 1) * 1.7, -1, 1); az = AW.clamp((m.y / s.rows * 2 - 1) * 1.6, -1, 1); }
      const k = min(1, dt * 9); S.tx = lerp(S.tx, ax, k); S.tz = lerp(S.tz, az, k);
      // Das Brett kippt, indem sich die Kamera um das Brett dreht: sieht gleich aus, die Rechnung bleibt eben
      const ex = -S.tx * 0.20, ez = 0.34 - S.tz * 0.17, r = 10.6; P.cam([sin(ex) * r, cos(ex) * cos(ez) * r, sin(ez) * cos(ex) * r], [0, 0, 0.12], 0.66, [0, 0, -1]);

      S.fade = min(1, S.fade + dt * 2);
      if (S.fall > 0) { S.fall += dt; S.y -= dt * 4 * S.fall * 3; S.x = lerp(S.x, S.hx, min(1, dt * 14)); S.z = lerp(S.z, S.hz, min(1, dt * 14)); if (S.fall > 0.9) { if (mode === "play" && --S.life <= 0) G.over(t); if (mode !== "over") { S.x = cx(0); S.z = cz(0); S.y = 0; S.vx = S.vz = 0; } S.fall = mode === "over" || G.mode === "over" ? -1 : 0; } }
      else if (S.fall === 0 && mode !== "over") {
        const n = 4, e = dt / n; for (let q = 0; q < n; q++) {
          S.vx += (S.tx * 6.2 * hard - S.vx * 0.75) * e; S.vz += (S.tz * 6.2 * hard - S.vz * 0.75) * e; const px = S.x, pz = S.z; S.x += S.vx * e; S.z += S.vz * e;
          for (const w of mz.walls) { const nx = AW.clamp(S.x, w[0], w[2]), nz = AW.clamp(S.z, w[1], w[3]), dx = S.x - nx, dz = S.z - nz, d = hypot(dx, dz), L = R0 + T; if (d < L && d > 1e-6) { const ux = dx / d, uz = dz / d; S.x = nx + ux * L; S.z = nz + uz * L; const v = S.vx * ux + S.vz * uz; if (v < 0) { S.vx -= 1.35 * v * ux; S.vz -= 1.35 * v * uz; } } }
          const dx = S.x - px, dz = S.z - pz, l = hypot(dx, dz); if (l > 1e-6) S.q = mulq(P.quat(dz, 0, -dx, l / R0), S.q);
          for (const h of mz.holes) if (hypot(S.x - h.x, S.z - h.z) < h.r * 0.80) { S.fall = 1e-3; S.hx = h.x; S.hz = h.z; }
        }
        mz.gems = mz.gems.filter((g) => { if (hypot(g.x - S.x, g.z - S.z) > 0.40) return true; G.score += 10 + S.lv * 5; for (let i = 0; i < 26; i++) { const a = R() * 6.3, v = 0.5 + R() * 2; S.fx.push({ p: [g.x, 0.3, g.z], v: [cos(a) * v, 1 + R() * 2, sin(a) * v], l: 0.5 + R() * 0.6, c: [1, 0.85, 0.3] }); } return false; });
        if (!mz.gems.length && hypot(S.x - cx(mz.goal[0]), S.z - cz(mz.goal[1])) < 0.30) { G.score += 100; S.lv++; if (S.lv % 3 === 0) S.life = min(5, S.life + 1); for (let i = 0; i < 90; i++) { const a = R() * 6.3, v = 0.5 + R() * 4; S.fx.push({ p: [S.x, 0.3, S.z], v: [cos(a) * v, 2 + R() * 4, sin(a) * v], l: 0.8 + R(), c: [[0.3, 1, 0.6], [1, 0.9, 0.4], [0.5, 0.8, 1]][(R() * 3) | 0] }); } fresh(); }
      }

      P.begin(t); P.clear(); const e = S.fade * S.fade * (3 - 2 * S.fade), wall = [0.10, 0.62, 1.0], mzz = S.mz;
      for (const w of mzz.walls) { const hx = (w[2] - w[0]) / 2 + T, hz = (w[3] - w[1]) / 2 + T, edge = abs(w[0]) > 5.4 && w[0] === w[2] || abs(w[1]) > 2.9 && w[1] === w[3], h = (edge ? 0.26 : 0.17) * e; P.box.push((w[0] + w[2]) / 2, h, (w[1] + w[3]) / 2, 0, hx + (edge ? 0.05 : 0), h, hz + (edge ? 0.05 : 0), 0, ...(edge ? [0.52, 0.28, 1.0] : wall), 0.25, 0, 0, 0, 1); }
      for (const g of mzz.gems) { const y = 0.30 + 0.06 * sin(t * 2.4 + g.s); P.box.push(g.x, y, g.z, 0, 0.12, 0.12, 0.12, 0, 1.0, 0.78, 0.20, -0.6, ...P.quat(1, 1, 0.4, t * 1.8 + g.s)); P.dots.push(g.x, y, g.z, 0.75, 1, 0.65, 0.15, 0.35); }
      if (S.fall >= 0 && S.y > -2.5) { const c = [1.0, 0.42, 0.75]; P.dots.push(S.x, 0.1, S.z, 1.3, 1, 0.3, 0.7, 0.5); P.caps.push(S.x, R0 + S.y, S.z, R0, S.x, R0 + S.y + 1e-3, S.z, R0, ...c, 1, 0, 1, 0, 1); const v = rotq(S.q, [0, 0, 1]); for (const sg of [-1, 1]) P.dots.push(S.x + v[0] * R0 * sg, R0 + S.y + v[1] * R0 * sg, S.z + v[2] * R0 * sg, 0.09, 0.2, 0.7, 1, 0.9); P.dots.push(S.x - 0.08, R0 + S.y + 0.19, S.z - 0.06, 0.16, 1, 1, 1, 0.9); }
      if (!mzz.gems.length) for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2 + t, h = ((i * 0.37 + t * 0.6) % 1); P.dots.push(cx(mzz.goal[0]) + cos(a) * 0.32, h * 1.0, cz(mzz.goal[1]) + sin(a) * 0.32, 0.13, 0.3, 1, 0.6, 1 - h); }
      S.fx = S.fx.filter((f) => (f.l -= dt) > 0).slice(-220); for (const f of S.fx) { f.v[1] -= 5 * dt; for (let i = 0; i < 3; i++) f.p[i] += f.v[i] * dt; P.dots.push(...f.p, 0.11, ...f.c, min(1, f.l * 2)); }

      // Boden: feine Punkte, die Kugel leuchtet ihn an. Löcher sind dunkel mit glühendem Rand, das Ziel pulsiert
      const gx0 = cx(mzz.goal[0]), gz0 = cz(mzz.goal[1]), open = !mzz.gems.length; for (let z = -2.9; z < 3; z += 0.2) for (let x = -5.4; x < 5.5; x += 0.2) { if (mzz.holes.some((h) => hypot(x - h.x, z - h.z) < h.r + 0.06) || hypot(x - gx0, z - gz0) < 0.38) continue; const l = exp(-((x - S.x) ** 2 + (z - S.z) ** 2) * 1.5) * 0.7; P.mark(x, 0, z, l > 0.2 ? "+" : ".", 13, [0.07 + l * 0.9, 0.16 + l * 0.5, 0.42 + l * 0.8], 0.9 * e); }
      for (const h of mzz.holes) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + t * 0.6; P.mark(h.x + cos(a) * h.r, 0, h.z + sin(a) * h.r, "x", 12, [1.0, 0.16, 0.22], e * (0.75 + 0.3 * sin(t * 4 + i))); }
      for (let r = 1; r < 4; r++) for (let i = 0; i < r * 7; i++) { const a = i / (r * 7) * 6.283 + (open ? t * (r & 1 ? 1.5 : -1.5) : 0); P.mark(gx0 + cos(a) * r * 0.115, 0, gz0 + sin(a) * r * 0.115, open ? "#" : ":", 11, open ? [0.2, 1.0, 0.5] : [0.12, 0.30, 0.22], e * (open ? 0.7 + 0.4 * sin(t * 5 - r) : 0.9)); } G.hud(t, [255, 210, 130]); if (mode === "play") P.text("●".repeat(max(0, S.life)), 0.36, 0.075, 0.05, [220, 228, 240], 1, "right");
      P.draw();
    },
  });
  function fresh() { S.mz = maze(S.rnd, S.lv); S.x = cx(0); S.z = cz(0); S.y = 0; S.vx = S.vz = 0; S.fall = 0; S.q = [0, 0, 0, 1]; S.fade = 0; S.aim = null; }
  function mulq(a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; }
  function rotq(q, v) { const u = [q[1] * v[2] - q[2] * v[1] + q[3] * v[0], q[2] * v[0] - q[0] * v[2] + q[3] * v[1], q[0] * v[1] - q[1] * v[0] + q[3] * v[2]]; return [v[0] + 2 * (q[1] * u[2] - q[2] * u[1]), v[1] + 2 * (q[2] * u[0] - q[0] * u[2]), v[2] + 2 * (q[0] * u[1] - q[1] * u[0])]; }
})();

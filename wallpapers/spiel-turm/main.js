// Turmbau – Platte auf Platte in den Himmel. Ein Klick lässt die Platte fallen, was übersteht, bricht ab.
(function () {
  "use strict";
  const AW = window.AsciiLive, M = AsciiPlay, { sin, cos, hypot, min, max, PI, abs, exp } = Math, lerp = (a, b, k) => a + (b - a) * k, H = 0.42, B = 1.35;
  let P, S, G; const hue = (h) => [0, 0.33, 0.67].map((o) => 0.5 + 0.5 * cos(PI * 2 * (h + o))), col = (i) => { const c = hue(S.h0 + i * 0.022); return c.map((v) => 0.16 + v * 0.80); };
  const START = (rnd) => ({ h0: rnd(), bl: [{ x: 0, z: 0, w: B, d: B }], cut: [], ring: [], cur: null, combo: 0, y: 0, dir: 0, out: 0 });
  const next = () => { const b = S.bl[S.bl.length - 1], ax = S.bl.length & 1; S.cur = { x: b.x, z: b.z, w: b.w, d: b.d, ax, t: 0, sd: (S.bl.length >> 1) & 1 ? 1 : -1, off: 9 }; };

  AW.run({
    colorMode: "rgb", props: { fontSize: 16, glow: 0.6, speed: 1, level: "normal" },
    init(s) {
      P = AsciiPlay(s, { bg: "#050412", tint: "#5a46ff", far: 60, step: 8.4, sun: [0.85, 0.95, 0.30], codeAlpha: 0.5, fill: 0.13 }); if (!P.ok) return;
      const rnd = AW.rng(17); S = Object.assign({ rnd, cy: 0, fx: [], zoom: 0, sky: Array.from({ length: 130 }, () => [rnd(), rnd() * 1040, rnd()]) }, START(rnd)); G = P.match("turm", () => { Object.assign(S, START(rnd)); next(); });
      for (let i = 0; i < 9; i++) S.bl.push({ x: (rnd() - 0.5) * 0.08, z: (rnd() - 0.5) * 0.08, w: B - i * 0.02, d: B - i * 0.02 }); S.cy = 9 * H; G.score = 9; next();
    },
    frame(s, t, dt) {
      if (!P.ok) return; s.clear(); dt = min(dt, 0.08); const m = s.mouse, R = S.rnd, mode = G.tick(t), hard = { leicht: 0.75, normal: 1, schwer: 1.3 }[s.props.level] || 1, n = S.bl.length, y = n * H, top = S.bl[n - 1];
      S.cy = lerp(S.cy, y, min(1, dt * 3)); S.zoom = lerp(S.zoom, mode === "over" ? min(1, n / 22) : 0, min(1, dt * 1.4)); const a = PI / 4 + sin(t * 0.10) * 0.10 + S.zoom * t * 0.0, r = 11.2 + S.zoom * 9, cy = S.cy - S.zoom * S.cy * 0.45; P.cam([sin(a) * r, cy + 7.2 + S.zoom * 2, cos(a) * r], [0, cy - 1.7, 0], 0.62);

      if (S.out > 0) { S.out -= dt; if (S.out <= 0) { G.over(t); if (G.mode !== "over") return; } }
      else if (mode !== "over" && S.cur) {
        const c = S.cur; c.t += dt; const sp = (1.55 + min(1.5, n * 0.028)) * hard, span = 3.0; c.off = c.sd * span * cos(c.t * sp); const lim = c.ax ? c.w : c.d, base = c.ax ? top.x : top.z, L = top[c.ax ? "w" : "d"];
        const go = mode === "play" ? c.t > 0.12 && m.clicks.length : c.t > 0.8 && abs(c.off) < (n > 26 ? 0.55 : 0.035 + 0.06 * abs(sin(n * 7.1)));
        if (go) {
          let d = c.off; const p = { x: top.x, z: top.z, w: top.w, d: top.d }; if (abs(d) < 0.085) { d = 0; S.combo++; S.ring.push({ y: y, x: top.x, z: top.z, w: top.w, d: top.d, l: 1 }); if (S.combo >= 4) { p.w = min(B, p.w + 0.10); p.d = min(B, p.d + 0.10); } } else S.combo = 0;
          const left = 2 * L - abs(d);
          if (left <= 0.03) { S.cut.push({ x: top.x + (c.ax ? d : 0), z: top.z + (c.ax ? 0 : d), y: y + H / 2, w: top.w, d: top.d, c: col(n), v: [0, 0, 0], a: 0, w2: 1, ax: c.ax, sg: Math.sign(d) }); S.cur = null; S.out = 0.9; }
          else {
            if (d) { const k = c.ax ? "x" : "z", wk = c.ax ? "w" : "d", cut = abs(d) / 2; p[wk] = left / 2; p[k] = base + d / 2; const q = { x: p.x, z: p.z, w: p.w, d: p.d, y: y + H / 2, c: col(n), v: [0, 0, 0], a: 0, ax: c.ax, sg: Math.sign(d) }; q[wk] = cut; q[k] = base + d / 2 + Math.sign(d) * (left / 2 + cut); q.v[c.ax ? 0 : 2] = Math.sign(d) * 0.9; S.cut.push(q); }
            S.bl.push(p); if (mode === "play") G.score = n; else G.score = n; for (let i = 0; i < (d ? 10 : 34); i++) { const e = R() * 6.3; S.fx.push({ p: [p.x + cos(e) * p.w, y + 0.02, p.z + sin(e) * p.d], v: [cos(e) * (0.5 + R() * 1.6), R() * 1.2, sin(e) * (0.5 + R() * 1.6)], l: 0.5 + R() * 0.6, c: d ? col(n) : [1, 1, 0.9] }); } next();
          }
        }
      }

      P.begin(t); P.clear(); for (const q of S.sky) { const y2 = ((q[1] + S.cy * 9 * (0.4 + q[2])) % 1040 + 1040) % 1040 - 20; P.R.free(q[0] * P.W, y2, 8 + q[2] * 9, 0, q[2] > 0.6 ? "+" : ".", 0.7, 0.8, 1, 0.25 + 0.6 * sin(t * (0.5 + q[2]) + q[1]) ** 2); } const first = max(0, n - 40); for (let i = first; i < n; i++) { const b = S.bl[i]; P.box.push(b.x, i * H + H / 2, b.z, 0, b.w, H / 2, b.d, 0, ...col(i), 0.12, 0, 0, 0, 1); } if (first === 0) P.box.push(0, -6, 0, 0, B, 6, B, 0, ...col(0).map((v) => v * 0.8), 0.1, 0, 0, 0, 1);
      if (S.cur && mode !== "over") { const c = S.cur; P.box.push(top.x + (c.ax ? c.off : 0), y + H / 2, top.z + (c.ax ? 0 : c.off), 0, c.w, H / 2, c.d, 0, ...col(n), 0.12, 0, 0, 0, 1); }
      S.cut = S.cut.filter((c) => c.y > S.cy - 14); for (const c of S.cut) { c.v[1] -= 12 * dt; c.x += c.v[0] * dt; c.y += c.v[1] * dt; c.z += c.v[2] * dt; c.a += dt * 2.4 * c.sg; P.box.push(c.x, c.y, c.z, 0, c.w, H / 2, c.d, 0, ...c.c, 0.12, ...(c.ax ? P.quat(0, 0, 1, -c.a) : P.quat(1, 0, 0, c.a))); }
      S.ring = S.ring.filter((q) => (q.l -= dt * 1.5) > 0); for (const q of S.ring) { const k = 1 + (1 - q.l) * 0.7, W = q.w * k + 0.05, E = q.d * k + 0.05, c = [1, 1, 0.92].map((v) => v * q.l), h = 0.035 * q.l + 0.01; for (const sd of [-1, 1]) { P.box.push(q.x, q.y, q.z + sd * E, 0, W, h, h, 0, ...c, -1, 0, 0, 0, 1); P.box.push(q.x + sd * W, q.y, q.z, 0, h, h, E, 0, ...c, -1, 0, 0, 0, 1); } }
      S.fx = S.fx.filter((f) => (f.l -= dt) > 0).slice(-240); for (const f of S.fx) { f.v[1] -= 1.5 * dt; for (let i = 0; i < 3; i++) f.p[i] += f.v[i] * dt; P.dots.push(...f.p, 0.10, ...f.c, min(1, f.l * 2)); }

      G.hud(t, [255, 255, 255]); if (S.combo > 1 && mode !== "over") P.text("x" + S.combo, 0.5, 0.26, 0.05 + 0.02 * exp(-(S.cur ? S.cur.t : 0) * 4), [255, 230, 140]);
      P.draw();
    },
  });
})();

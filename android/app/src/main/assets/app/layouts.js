/* AsciiLive für Android – fertige Anordnungen für „Mein Desktop“ im Hochformat. */
(function () {
  "use strict";
  const W = "#e8e8ec", S = "#c8c8d0", Y = "#e9be43";
  const clock = (y, o) => Object.assign({ id: "c", type: "clock", x: 0.5, y, frame: "none", mode: "digital", font: "block", face: "classic", h24: true, seconds: false, blink: true, size: 1.4, color: W, accent: Y }, o);
  const date = (y, o) => Object.assign({ id: "d", type: "date", x: 0.5, y, frame: "none", format: "long", style: "normal", size: 1, color: S }, o);
  const progress = (y, o) => Object.assign({ id: "p", type: "progress", x: 0.5, y, frame: "none", day: true, week: false, month: false, year: true, bar: "blocks", size: 1, color: W, accent: Y }, o);
  const calendar = (y) => ({ id: "k", type: "calendar", x: 0.5, y, frame: "line", weekStart: "mo", size: 1, color: S, accent: Y });
  const weather = (y) => ({ id: "w", type: "weather", x: 0.5, y, frame: "none", autoPlace: false, place: "Berlin", unit: "c", forecast: true, icon: true, size: 1, color: W, accent: "#7ec8ff" });
  const system = (y) => ({ id: "s", type: "system", x: 0.5, y, frame: "line", cpu: false, ram: true, disk: true, battery: true, bar: "blocks", size: 1, color: W, accent: "#7ee08a" });
  const world = (y) => ({ id: "z", type: "worldclock", x: 0.5, y, frame: "line", city1: "America/New_York", city2: "Europe/London", city3: "Asia/Tokyo", city4: "", city5: "", h24: true, layout: "list", size: 1, color: W, accent: Y });
  const bg = (style, color1, color2, dim) => ({ style, color1, color2, dim, charset: "ascii" });
  window.LAYOUTS = [
    { id: "clock", layout: { v: 1, bg: bg("sterne", "#0a1428", "#3a4a7a", 0.6), tiles: [clock(0.24), date(0.33), progress(0.72)] } },
    { id: "weather", layout: { v: 1, bg: bg("sterne", "#0a1428", "#3a4a7a", 0.6), tiles: [clock(0.2), date(0.285), weather(0.5)] } },
    { id: "calendar", layout: { v: 1, bg: bg("leer", "#0d0f12", "#1c222b", 0.5), tiles: [clock(0.2), date(0.285), calendar(0.47), progress(0.68)] } },
    { id: "status", layout: { v: 1, bg: bg("matrix", "#0b2a14", "#37ff6b", 0.35), tiles: [clock(0.2, { accent: "#37ff6b" }), date(0.285), system(0.45), world(0.62)] } },
  ];
})();

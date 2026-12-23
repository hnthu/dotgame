"use strict";
// Chó Cỏ Quây Vịt: tranh, hạt, âm thanh và thao tác. Luật chơi nằm hết ở game.js, tệp này không tự quyết luật nào.
(function () {
  const Q = window.QuayVit, C = Q.C, DT = C.DT, PI = Math.PI, TAU = PI * 2;
  const $ = (id) => document.getElementById(id);
  const canvas = $("stage"), wrap = $("wrap"), ctx = canvas.getContext("2d");
  const KEY = "dotgame:cho-co-quay-vit:";
  const load = (k) => { try { return localStorage.getItem(KEY + k); } catch (e) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(KEY + k, String(v)); } catch (e) { /* máy chặn lưu thì thôi */ } };
  let reduce = load("motion") === null ? !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) : load("motion") === "1";
  let muted = load("mute") === "1", best = parseInt(load("best"), 10) || 0, bestBankEver = parseInt(load("bestBank"), 10) || 0, played = load("played") === "1";
  const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = Math.hypot, sin = Math.sin, cos = Math.cos;
  const rnd = (a, b) => a + Math.random() * (b - a), hash = (n) => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const easeOut = (u) => 1 - (1 - u) * (1 - u), angD = (a, b) => Math.atan2(sin(b - a), cos(b - a));

  // ---------- Màu ----------
  const hx = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const css = (c, a) => (a == null ? "rgb(" : "rgba(") + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + (a == null ? ")" : "," + a + ")");
  const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u), mul = (a, m) => a.map((v, i) => Math.min(255, v * m[i]));
  const INK = "#4a2f1b", CREAM = "#fffaea", GOLD = "#ffc328", RED = "#e5322d", ROPE = "#c8452e", ROPE_D = "#5a2a1c";
  const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif';
  const GLOW = [null, null, "#fff3c4", "#ffe14d", "#ff9a2e", "#ff5a2a"], STAKE = ["#fffaea", "#fffaea", "#fff0b0", "#ffd84a", "#ffa53a", "#ff8052"], MCOL = ["#a8321c", "#a8321c", "#a8321c", "#8f1010", "#7a0c0c", "#6b0a0a"]; // chữ ×n luôn tương phản từ 4,5 trở lên với nền
  // Bảy mốc sáng (sớm, sáng, trưa, xế, chiều vàng, chiều đỏ, chạng vạng) trong ngày theo p = giờ đã chơi / giờ mặt trời lặn. amb nhân lên đất và cây; over phủ mỏng lên cả cảnh.
  const DAY = [
    { p: 0, sky: ["#9fdbe2", "#ffe0a8"], water: ["#ffe6bd", "#8fdccd", "#45b4b4"], deep: "#2f9294", sh: "#2f7f82", sun: "#ffd45e", amb: [1, 0.96, 0.9], over: [255, 196, 140, 0.04], glint: 0.8, len: -1 },
    { p: 0.17, sky: ["#83d3ee", "#fff0cd"], water: ["#eaf5dc", "#74dad6", "#2ca8b4"], deep: "#1c8894", sh: "#1f7480", sun: "#ffde55", amb: [1, 0.99, 0.96], over: [255, 220, 160, 0.02], glint: 0.75, len: -0.5 },
    { p: 0.38, sky: ["#6fd0f0", "#e2f8ff"], water: ["#c4f4ef", "#5fced6", "#1c9ab0"], deep: "#0f7f93", sh: "#14697a", sun: "#ffe552", amb: [1, 1, 1], over: [255, 255, 255, 0], glint: 0.7, len: 0 },
    { p: 0.56, sky: ["#8cc8e2", "#ffe9a2"], water: ["#fff0b4", "#7fd3c4", "#279daa"], deep: "#1d838c", sh: "#26695f", sun: "#ffec7a", amb: [1.02, 0.97, 0.86], over: [255, 190, 90, 0.03], glint: 0.85, len: 0.4 },
    { p: 0.72, sky: ["#f2a04e", "#ffe08e"], water: ["#ffd07c", "#a5d2b0", "#3a9c9c"], deep: "#2f8480", sh: "#41685c", sun: "#fff0a0", amb: [1.04, 0.92, 0.7], over: [255, 150, 40, 0.07], glint: 1, len: 0.8 },
    { p: 0.87, sky: ["#c9655f", "#ffb562"], water: ["#ffb066", "#d08a86", "#47648f"], deep: "#3a527c", sh: "#38405e", sun: "#ff9a48", amb: [0.88, 0.7, 0.66], over: [255, 90, 60, 0.08], glint: 1, len: 1.1 },
    { p: 1, sky: ["#55407c", "#ff8a5c"], water: ["#ff9f6c", "#b4608a", "#463c7a"], deep: "#3a3068", sh: "#2f2856", sun: "#ff6a3c", amb: [0.66, 0.54, 0.72], over: [70, 40, 130, 0.13], glint: 1, len: 1.3 },
  ];
  for (const d of DAY) { d.sky = d.sky.map(hx); d.water = d.water.map(hx); d.deep = hx(d.deep); d.sh = hx(d.sh); d.sun = hx(d.sun); }
  function lightAt(p) {
    let i = 0; while (i < DAY.length - 2 && p > DAY[i + 1].p) i++; const a = DAY[i], b = DAY[i + 1], u = clamp((p - a.p) / (b.p - a.p), 0, 1), o = {};
    for (const k of ["deep", "sh", "sun", "amb", "over"]) o[k] = mix(a[k], b[k], u);
    for (const k of ["sky", "water"]) o[k] = a[k].map((c, n) => mix(c, b[k][n], u));
    o.glint = lerp(a.glint, b.glint, u); o.len = lerp(a.len, b.len, u); o.p = p; return o;
  }

  // ---------- Trạng thái ----------
  let W0 = 360, H0 = 546, dpr = 1, s = 1, ox = 0, oy = 42, strip = 42, foot = 24, land = false, bounds = [0, -42, 360, 504];
  let G = null, mode = "ready", paused = false; // mode: ready, play, ending, over
  let last = 0, time = 0, acc = 0, shake = 0, light = lightAt(0), shownP = 0, layerP = -9, layerT = -9;
  let back = null, trees = null, low = false, slowT = 0, frames = 0, frameSum = 0;
  let finger = null, pid = null;
  const keys = { l: 0, r: 0, u: 0, d: 0, s: 0 };
  let tow = [], ups = [], homes = [], snaps = [], cuts = [], pops = [], falls = [], buried = [], ends = [];
  let toast = null, nextToast = null, told = {}, stepT = -9, stepM = 0, coopT = -9, coopN = 0, home = 0, addT = -9, flashT = -9, endT = 0, overAt = -9, startT = 0;
  let shown = 0, scoreFrom = 0, scoreT = -9, hudKey = "", biggestLost = 0, lateBank = false, lastCount = 0, tickLen = 0, wob = 0, idleT = 0, beat3 = 9;
  const dv = { a: -PI / 2, sp: 0, vx: 0, px: 0, py: 0, ph: 0, lean: 0, leanV: 0, blink: 2, step: 0, bark: -9, happy: -9 };
  const gv = new Map();
  let hatNow = false, usedKeys = false;
  // Mũ Noel nhỏ chỉ là một nét vẽ thêm, theo ngày trên máy người chơi: 20 đến 26 tháng 12. Chỉ chó đội: ngỗng mà đỏ đầu thì lẫn với đỏ mặt.
  const hatDay = (d) => d.getMonth() === 11 && d.getDate() >= 20 && d.getDate() <= 26;

  // ---------- Hạt: tối đa 120, vòng nước tối đa 24 ----------
  const PMAX = 120, RMAX = 24, parts = [], rings = [];
  for (let i = 0; i < PMAX; i++) parts.push({ on: false });
  for (let i = 0; i < RMAX; i++) rings.push({ on: false });
  let pc = 0, rc = 0;
  const many = (n) => Math.ceil(n * (reduce ? 0.3 : low ? 0.5 : 1));
  function part(type, x, y, o) { const p = parts[pc]; pc = (pc + 1) % PMAX; Object.assign(p, { on: true, type, x, y, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 1, t: 0, max: 0.6, r: 2, c: "#fff", rot: rnd(0, TAU), vr: 0 }, o); }
  function ring(x, y, r, max, a, c) { const q = rings[rc]; rc = (rc + 1) % RMAX; Object.assign(q, { on: true, x, y, r, t: 0, max: max || 0.6, a: a || 0.6, c: c || "255,255,255" }); }
  function splash(x, y, n, v, up) { for (let i = many(n); i--;) { const a = rnd(0, TAU), u = v * rnd(0.3, 1); part("drop", x, y, { vx: cos(a) * u, vy: sin(a) * u * 0.6, z: 2, vz: rnd(0.5, 1) * (up || 120), g: 420, r: rnd(1.2, 2.8), max: 0.7, c: i % 3 ? "#e9fbff" : "#ffffff" }); } }
  function feathers(x, y, n) { for (let i = many(n); i--;) { const a = rnd(0, TAU), v = rnd(40, 150); part("feather", x, y, { vx: cos(a) * v, vy: sin(a) * v, z: 14, vz: rnd(40, 130), g: 90, drag: 3, r: rnd(3.4, 5.4), max: rnd(0.8, 1.5), vr: rnd(-5, 5), c: i % 4 ? "#fffaea" : "#ffe28a" }); } }
  function sparks(x, y, n, c) { for (let i = many(n); i--;) { const a = rnd(0, TAU), v = rnd(50, 190); part("spark", x, y, { vx: cos(a) * v, vy: sin(a) * v, drag: 4, r: rnd(2.4, 4.6), max: rnd(0.35, 0.7), c: c || GOLD }); } }

  // ---------- Âm thanh tự tổng hợp ----------
  let audio = null, master = null, noiseBuf = null, voices = 0, beatAt = 0, beatN = 0, duck = 0;
  const PENTA = [0, 2, 4, 7, 9], note = (i, base) => (base || 262) * Math.pow(2, (PENTA[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12);
  function ac() {
    if (!audio) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; audio = new A(); master = audio.createGain(); master.gain.value = 0.5; master.connect(audio.destination); }
    if (audio.state !== "running" && audio.state !== "closed" && audio.resume) { const q = audio.resume(); if (q && q.catch) q.catch(() => {}); }
    return audio;
  }
  // Điện thoại chỉ cho mở tiếng ở lúc nhấc tay hoặc bấm nút, không phải lúc vừa chạm: gọi ở mọi cử chỉ như vậy.
  const unlock = () => { if (muted || paused) return; try { ac(); } catch (e) { /* không có tiếng vẫn chơi được */ } };
  function voice(node, t, dur) { voices++; node.onended = () => { voices--; }; node.start(t); node.stop(t + dur); }
  function tone(f, dur, type, vol, to, delay, filt) {
    if (muted) return;
    try {
      const a = ac(); if (!a || a.state !== "running" || voices >= 10) return; // tiếng chưa mở thì bỏ luôn, không xếp hàng để rồi kêu dồn
      const t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      if (filt) { const b = a.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = filt; b.Q.value = 2.2; o.connect(b).connect(g); } else o.connect(g);
      g.connect(master); voice(o, t, dur + 0.03);
    } catch (e) { /* không có tiếng vẫn chơi được */ }
  }
  function noise(dur, vol, f, q, delay, to) {
    if (muted) return;
    try {
      const a = ac(); if (!a || a.state !== "running" || voices >= 10) return;
      if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const n = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + (delay || 0); n.buffer = noiseBuf; b.type = "bandpass"; b.Q.value = q || 1;
      b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      n.connect(b).connect(g).connect(master); voice(n, t, dur + 0.02);
    } catch (e) { /* bỏ qua */ }
  }
  const quack = (f, vol, delay) => tone(f, 0.11, "sawtooth", vol, f * 0.72, delay, 1100);
  const sfx = {
    tick: (n) => tone(note(Math.min(n, 9), 523), 0.05, "triangle", 0.05),
    snap(m, n) { tone(300, 0.09, "sawtooth", 0.1, 900); tone(70, 0.2, "sine", 0.5, 45); const f = note(m, 262); for (let i = 0; i < Math.min(3, n); i++) quack(f * [1, 1.25, 1.5][i], 0.45, 0.03 + i * 0.04); },
    hop: (i) => tone(note(i, 392), 0.08, "triangle", 0.09), home(i) { quack(note(i, 262), 0.35); noise(0.05, 0.12, 700, 3); },
    red() { tone(110, 0.32, "sawtooth", 0.4, 82, 0, 420); }, honk(v) { tone(277, 0.25, "square", v || 0.16, 250); tone(220, 0.25, "square", v || 0.16, 196); },
    charge() { noise(0.55, 0.35, 500, 0.8, 0, 2600); }, bust() { tone(600, 0.34, "sawtooth", 0.24, 80); noise(0.3, 0.35, 900, 0.7); for (let i = 0; i < 4; i++) quack(rnd(250, 460), 0.4, 0.05 + i * 0.05); tone(700, 0.4, "sine", 0.14, 330, 0.36); },
    snapRope() { tone(520, 0.2, "sawtooth", 0.16, 110); noise(0.12, 0.2, 1300, 1); }, near() { noise(0.25, 0.22, 2600, 1, 0, 700); tone(1568, 0.25, "triangle", 0.16, null, 0.14); }, nudge() { tone(300, 0.1, "square", 0.1, 260); tone(330, 0.1, "square", 0.1, 280, 0.12); },
    gold() { [0, 2, 4].forEach((i, k) => tone(note(i, 1047), 0.2, "triangle", 0.12, null, k * 0.07)); }, goldGet() { [0, 1, 2, 4].forEach((i, k) => tone(note(i, 1047), 0.18, "triangle", 0.13, null, k * 0.05)); },
    bury() { tone(98, 0.4, "sine", 0.5, 50); [0, 2, 3, 5].forEach((i, k) => tone(note(i, 523), 0.18, "triangle", 0.14, null, 0.1 + k * 0.07)); }, empty() { noise(0.12, 0.1, 500, 1); },
    gong() { [[98, 1.8, 0.4], [147, 1.4, 0.2], [233, 1, 0.12], [311, 0.7, 0.07]].forEach((q) => tone(q[0], q[1], "sine", q[2])); }, beep: (i) => tone(i ? 660 : 880, 0.12, "triangle", 0.18), sun: () => tone(784, 0.2, "sine", 0.12, 1175),
    bark() { tone(420, 0.07, "sawtooth", 0.3, 240, 0, 800); tone(460, 0.08, "sawtooth", 0.3, 250, 0.13, 800); }, start() { this.bark(); }, over() { [4, 2, 1, 0].forEach((i, k) => tone(note(i, 330), 0.3, "triangle", 0.14, null, k * 0.16)); }, record() { [0, 2, 4, 5, 7].forEach((i, k) => tone(note(i, 523), 0.18, "triangle", 0.14, null, 0.5 + k * 0.09)); },
  };
  // Nhạc nền: mõ và trầm 100 nhịp một phút; mỗi bậc nhân thêm một lớp, đứt dây là tắt hết các lớp thêm.
  function music() {
    if (muted || paused || mode !== "play" || !G.started || !audio || audio.state !== "running") return;
    const step = 60 / 100 / 2 / (G.finale ? 1.25 : 1), t = audio.currentTime; if (beatAt < t - 0.3) beatAt = t + 0.05;
    while (beatAt < t + 0.12) {
      const n = beatN++, d = beatAt - t, m = G.m, b = n % 16;
      if (b % 4 === 0) tone(b % 8 ? 880 : 1175, 0.04, "sine", 0.1, 600, d);
      if (b === 0 || b === 6 || b === 10) tone([98, 0, 0, 0, 0, 0, 131, 0, 0, 0, 110][b], 0.22, "triangle", 0.2, null, d);
      if ((m >= 2 || G.finale) && n % 2) noise(0.04, 0.07, 5200, 1.5, d);
      if (m >= 3 && b % 8 === 4) { noise(0.09, 0.14, 1700, 1, d); }
      if ((m >= 4 || G.finale) && b % 4 === 0) tone(90, 0.12, "sine", 0.32, 48, d);
      if (m >= 1 && m < 5 && [0, 3, 5, 8, 11, 13].includes(b)) tone(note([4, 2, 1, 3, 1, 0][[0, 3, 5, 8, 11, 13].indexOf(b)] + (n % 32 > 15 ? 1 : 0), 392), 0.14, "triangle", 0.035 + m * 0.01, null, d);
      if (m >= 5) tone(note([0, 2, 4, 5, 7, 5, 4, 2][n % 8], 523), 0.09, "triangle", 0.08, null, d);
      beatAt += step;
    }
  }
  function buzz(ms) { try { if (!muted && !reduce && typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* bỏ qua */ } }

  // ---------- Khung nhìn ----------
  function makeCanvas(w, h) { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function resize(fromUser) {
    const r = canvas.getBoundingClientRect(); W0 = Math.max(40, r.width || 360); H0 = Math.max(40, r.height || 546);
    let pl = 0, pr = 0; try { const q = window.getComputedStyle(wrap); pl = parseFloat(q.paddingLeft) || 0; pr = parseFloat(q.paddingRight) || 0; } catch (e) { /* bỏ qua */ }
    dpr = Math.min(low ? 1.5 : 2, window.devicePixelRatio || 1); canvas.width = Math.round(W0 * dpr); canvas.height = Math.round(H0 * dpr);
    const aw = W0 - pl - pr, wantLand = aw / H0 > 1.15;
    if (!G || (wantLand !== land && !G.started)) { land = wantLand; newGame(); } // đang chơi dở mà xoay máy thì giữ nguyên sân cũ, chỉ co lại cho vừa
    else if (wantLand !== land && fromUser && mode === "play") pause();
    strip = land ? 34 : 42; foot = land ? 14 : 24;
    s = Math.min(aw / G.W, H0 / (G.H + strip + foot), 2, 760 / (G.H + strip + foot));
    const extra = H0 - (G.H + strip + foot) * s; ox = pl + (aw - G.W * s) / 2; oy = strip * s + extra * 0.45;
    bounds = [-ox / s, -oy / s, (W0 - ox) / s, (H0 - oy) / s]; ducksCache.clear(); atlas = null; layerP = -9; paintLayers();
  }
  const fs = (n) => Math.max(n, 14 / s); // chữ trên sân không bao giờ nhỏ hơn 14 px

  // ---------- Cảnh nền: trời, hàng dừa, bờ ruộng, mặt nước ----------
  function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function palm(g, x, y, h, bend, i) {
    const tx = x + bend, ty = y - h; g.lineWidth = Math.max(1.4, h * 0.055); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + bend * 0.15, y - h * 0.55, tx, ty); g.stroke();
    g.beginPath(); for (let k = 0; k < 8; k++) { const a = -PI / 2 + (k - 3.5) * 0.62 + (hash(i + k) - 0.5) * 0.3, r = h * (0.36 + hash(i * 3 + k) * 0.12), ex = tx + cos(a) * r, ey = ty + sin(a) * r * 0.75 + r * 0.34, mx = tx + cos(a) * r * 0.55, my = ty + sin(a) * r * 0.8 - r * 0.08; g.moveTo(tx, ty); g.quadraticCurveTo(mx, my, ex, ey); g.quadraticCurveTo(mx + 0.5, my + r * 0.24, tx, ty + 1.4); } g.fill();
    g.beginPath(); g.arc(tx - 1.4, ty + 2, h * 0.035 + 0.7, 0, TAU); g.arc(tx + 1.6, ty + 2.4, h * 0.035 + 0.7, 0, TAU); g.fill();
  }
  function treeRow(g, x0, x1, y, k, seed) { // bụi cây và dừa nước nối nhau; k: độ cao
    g.beginPath(); g.moveTo(x0, y + 2); for (let x = x0, i = 0; x < x1 + 20; x += 13, i++) { const h = (5 + hash(i + seed) * 9) * k; g.quadraticCurveTo(x + 2, y - h - 3 * k, x + 7, y - h); g.quadraticCurveTo(x + 13, y - h + 1, x + 13, y - h * 0.45); } g.lineTo(x1 + 20, y + 2); g.closePath(); g.fill();
    for (let x = x0 + 12, i = 0; x < x1; x += 30 + hash(i + seed * 2) * 44, i++) palm(g, x, y, (17 + hash(i + seed + 5) * 13) * k, (hash(i + seed + 9) - 0.5) * 12 * k, i + seed);
  }
  const YH = -5; // chân trời
  function lens(g, x, y, w, h) { g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - h, x + w, y); g.quadraticCurveTo(x, y + h, x - w, y); g.fill(); } // vệt nước hai đầu nhọn
  function tuft(g, x, y, h) { g.moveTo(x, y); g.lineTo(x - 2.4, y - h * 0.8); g.moveTo(x + 0.6, y); g.lineTo(x + 0.6, y - h); g.moveTo(x + 1.2, y); g.lineTo(x + 3.4, y - h * 0.7); }
  function paintBack(g, L) {
    const [x0, y0, x1, y1] = bounds, W = G.W, H = G.H, dirt = mul(hx("#9a6d3e"), L.amb), grass = mul(hx("#6fae45"), L.amb), grassD = mul(hx("#3f7f3a"), L.amb);
    let gr = g.createLinearGradient(0, y0, 0, YH); gr.addColorStop(0, css(L.sky[0])); gr.addColorStop(1, css(L.sky[1])); g.fillStyle = gr; g.fillRect(x0 - 1, y0 - 1, x1 - x0 + 2, YH - y0 + 3);
    // mây dẹt bắt nắng
    const cl = mix(L.sun, [255, 255, 255], 0.5); g.fillStyle = css(cl, 0.42);
    for (let i = 0; i < 9; i++) { const x = x0 + hash(i + 2) * (x1 - x0), y = lerp(y0 + 6, YH - 18, hash(i + 31)), w = 16 + hash(i + 7) * 30; g.beginPath(); g.ellipse(x, y, w, 2.2 + hash(i) * 1.6, 0, 0, TAU); g.ellipse(x + w * 0.3, y - 2.4, w * 0.5, 2.6, 0, 0, TAU); g.fill(); }
    // đồng lúa hai bên và bờ cỏ phía dưới
    gr = g.createLinearGradient(0, YH, 0, y1); gr.addColorStop(0, css(mix(grass, L.sky[1], 0.35))); gr.addColorStop(0.25, css(grass)); gr.addColorStop(1, css(mix(grass, grassD, 0.55))); g.fillStyle = gr; g.fillRect(x0 - 1, YH, x1 - x0 + 2, y1 - YH + 2);
    if (ox / s > 24) for (const [a, b] of [[x0, -14], [W + 14, x1]]) { // lúa non cấy thẳng hàng, có rãnh nước
      g.fillStyle = css(mix(L.water[1], grassD, 0.35), 0.55); for (let y = 30, i = 0; y < y1; y += 34 + y * 0.03, i++) g.fillRect(a, y, b - a, 2.4 + y * 0.006); for (const [col, lw, dx, dy] of [[css(grassD, 0.6), 2.1, 0, 0], [css(mul(hx("#a6db5f"), L.amb), 0.75), 1.3, 0.8, -0.8]]) { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "round"; g.beginPath(); for (let y = 10, r = 0; y < y1; y += 11 + y * 0.012, r++) for (let x = a + 3 + (r & 1) * 5; x < b - 3; x += 10.5) tuft(g, x + dx + (hash(r + x) - 0.5) * 2, y + dy, 6 + y * 0.008 + hash(x + r) * 1.5); g.stroke(); }
    }
    // bờ đất quanh ruộng
    g.fillStyle = css(mul(dirt, [0.72, 0.72, 0.72])); rr(g, -9, YH - 2, W + 18, H + 16, 10); g.fill(); g.fillStyle = css(dirt); rr(g, -9, YH - 3, W + 18, H + 13, 10); g.fill();
    // mặt nước
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, css(L.water[0])); gr.addColorStop(0.38, css(L.water[1])); gr.addColorStop(1, css(L.water[2])); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = css(L.deep, 0.1); for (let i = 0; i < 8; i++) { const x = hash(i + 50) * W, y = H * (0.3 + hash(i + 70) * 0.7), w = 60 + hash(i) * 70; lens(g, x, y, w, 15 + hash(i + 9) * 14); lens(g, x + w * 0.2, y + 3, w * 0.7, 9 + hash(i + 9) * 8); }
    // cột sáng dưới chân mặt trời, rồi hàng cây và mây soi ngược
    const sx = sunPos()[0], col = mix(L.sun, [255, 255, 255], 0.3); g.save(); g.translate(sx, 0); g.scale(1, H / 84); gr = g.createRadialGradient(0, 0, 4, 0, 0, 84); for (const [q, a] of [[0, 0.62], [0.35, 0.34], [0.7, 0.1], [1, 0]]) gr.addColorStop(q, css(col, a * L.glint)); g.fillStyle = gr; g.fillRect(-84, 0, 168, 84); g.restore();
    g.save(); g.scale(1, -0.85); g.fillStyle = g.strokeStyle = css(mix(mul(hx("#2f6b4a"), L.amb), L.water[1], 0.35), 0.34); treeRow(g, -10, W + 10, 3, 1, 3); g.restore();
    g.fillStyle = css(mix(L.sky[1], [255, 255, 255], 0.5), 0.17); for (let i = 0; i < 9; i++) { const y = 44 + (i + hash(i + 20)) / 9 * (H - 60), w = 34 + hash(i + 40) * 56, x = hash(i + 90) * W, h = 3.4 + y * 0.012; lens(g, x, y, w, h); lens(g, x + w * 0.45, y + h * 1.1, w * 0.6, h * 0.7); lens(g, x - w * 0.5, y - h, w * 0.5, h * 0.6); }
    // gốc rạ sau mùa gặt, mọc từng vạt, chừa khoảng nước trống
    g.lineCap = "round"; const straw = [[], []]; g.fillStyle = css(L.deep, 0.22); g.beginPath();
    for (let y = 30, j = 0; y < H - 4; y += 13, j++) for (let x = (j & 1) * 9 + 4, i = 0; x < W; x += 18, i++) { const h = hash(i * 7.3 + j * 3.1), v = sin(x * 0.021 + 1.3) + sin(y * 0.027 + x * 0.008 + 0.6) + sin((x - y) * 0.013); if (v < 0.62 || h < 0.3) continue; const px = x + (h - 0.5) * 8, py = y + (hash(i + j * 11) - 0.5) * 5; straw[h > 0.66 ? 1 : 0].push([px, py, 3.2 + h * 2.6]); g.moveTo(px + 5, py + 1); g.ellipse(px + 0.6, py + 1, 4.4, 1.3, 0, 0, TAU); } g.fill();
    straw.forEach((T, k) => { g.strokeStyle = css(mul(hx(k ? "#e0c463" : "#a9a24a"), L.amb), 0.8); g.lineWidth = 1.25; g.beginPath(); for (const q of T) tuft(g, ...q); g.stroke(); });
    // lục bình dạt vào góc ruộng
    for (const [x, y, n] of [[4, H - 60, 5], [W - 6, H * 0.62, 4], [W * 0.3, H - 1, 4], [3, H * 0.36, 3], [W - 40, H, 4]]) for (let i = 0; i < n; i++) { const a = x + (hash(i + x) - 0.5) * 30, b = y + (hash(i * 3 + y) - 0.5) * 22; g.fillStyle = css(L.deep, 0.3); g.beginPath(); g.ellipse(a + 1, b + 2.4, 8, 4.4, 0, 0, TAU); g.fill(); g.fillStyle = css(mul(hx(i & 1 ? "#58a648" : "#79c257"), L.amb)); g.beginPath(); g.ellipse(a - 4, b, 5, 3.6, -0.5, 0, TAU); g.ellipse(a + 4, b - 1, 5, 3.6, 0.5, 0, TAU); g.ellipse(a, b - 4, 3.6, 4.6, 0, 0, TAU); g.fill(); g.strokeStyle = css(mul(hx("#2f6f35"), L.amb), 0.7); g.lineWidth = 0.9; g.beginPath(); g.moveTo(a - 7, b + 1); g.lineTo(a, b); g.lineTo(a + 7, b); g.moveTo(a, b); g.lineTo(a, b - 7); g.stroke(); if (i % 2 === 0) { g.fillStyle = css(mul(hx("#c59af0"), L.amb)); for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(a + (k % 2 ? 1.7 : -1.7), b - 7 - k * 1.5, 1.9, 0, TAU); g.fill(); } } }
    // mép nước: sẫm lại sát bờ, vệt bọt đứt quãng
    g.strokeStyle = css(L.deep, 0.3); g.lineWidth = 6; g.strokeRect(0, 0, W, H); g.strokeStyle = css(mix(L.sky[1], [255, 255, 255], 0.5), 0.7); g.lineWidth = 1.5; g.beginPath(); for (const [n, f] of [[W, (t, w) => [t, 4.4 + w]], [W, (t, w) => [t, H - 4.6 - w]], [H, (t, w) => [4 + w, t]], [H, (t, w) => [W - 4 - w, t]]]) for (let t = 6, i = 0; t < n - 20; i++) { const l = 14 + hash(i + n) * 30; for (let q = 0; q <= l; q += 4) { const p = f(t + q, sin((t + q) * 0.16) * 1.3); q ? g.lineTo(...p) : g.moveTo(...p); } t += l + 8 + hash(i * 3 + n) * 22; } g.stroke();
    g.restore();
    // cỏ mọc trên bờ
    g.strokeStyle = css(grassD); g.lineWidth = 1.8; g.beginPath(); for (let x = -8, i = 0; x < W + 8; x += 5.5, i++) { const h = 4 + hash(i + 3) * 5; g.moveTo(x, YH - 1); g.lineTo(x + (hash(i) - 0.5) * 5, YH - 1 - h); } g.stroke();
    g.strokeStyle = css(mul(hx("#8cc653"), L.amb)); g.lineWidth = 1.6; g.beginPath(); for (let x = x0, i = 0; x < x1; x += 7, i++) for (let y = H + 12, j = 0; y < y1; y += 11, j++) { const h = hash(i * 3.7 + j * 9.1); if (h < 0.45) continue; tuft(g, x + h * 6, y + h * 7, 5 + h * 3); } g.stroke();
    if (y1 - H > 60) { // máy cao: bờ ruộng rộng, có lối đất in dấu chân chó, nón lá để quên
      const y = H + 24 + (y1 - H - 24) * 0.4, w = Math.min(34, (y1 - H) * 0.26); g.strokeStyle = css(mul(hx("#c79a5e"), L.amb)); g.lineWidth = w; g.lineCap = "butt"; g.beginPath(); g.moveTo(x0 - 20, y + 14); g.bezierCurveTo(W * 0.25, y - 22, W * 0.6, y + 30, x1 + 20, y - 10); g.stroke(); g.strokeStyle = css(mul(hx("#dcb67a"), L.amb)); g.lineWidth = w * 0.62; g.stroke(); g.fillStyle = css(mul(hx("#a87b45"), L.amb), 0.8);
      for (let i = 0; i < 13; i++) { const u = (i + 0.5) / 13, v = 1 - u, px = v * v * v * (x0 - 20) + 3 * v * v * u * W * 0.25 + 3 * v * u * u * W * 0.6 + u * u * u * (x1 + 20), py = v * v * v * (y + 14) + 3 * v * v * u * (y - 22) + 3 * v * u * u * (y + 30) + u * u * u * (y - 10) + (i & 1 ? 4.5 : -4.5); g.beginPath(); g.ellipse(px, py, 3, 2.3, 0, 0, TAU); for (const k of [-1, 0, 1]) g.arc(px + 4.4 - Math.abs(k), py + k * 2.7, 1.2, 0, TAU); g.fill(); }
      const nx = W * 0.8, ny = y - w * 0.5 - 1; g.fillStyle = css(L.deep, 0.25); g.beginPath(); g.ellipse(nx + 4, ny + 2, 24, 6, 0, 0, TAU); g.fill(); g.fillStyle = css(mul(hx("#f3dfa6"), L.amb)); g.strokeStyle = css(mul(hx("#7a5a2c"), L.amb)); g.lineWidth = 1.8; g.lineJoin = "round"; g.beginPath(); g.moveTo(nx - 23, ny); g.quadraticCurveTo(nx - 8, ny - 9, nx + 1, ny - 21); g.quadraticCurveTo(nx + 9, ny - 8, nx + 23, ny); g.quadraticCurveTo(nx, ny + 8, nx - 23, ny); g.fill(); g.stroke(); g.lineWidth = 0.9; g.beginPath(); for (const k of [0.3, 0.58, 0.82]) { g.moveTo(nx - 22 * k, ny - 20 * (1 - k) + 1); g.quadraticCurveTo(nx, ny - 20 * (1 - k) + 7 * k, nx + 22 * k, ny - 20 * (1 - k) + 1); } g.stroke();
      for (const [c, h, lw] of [["#2f6d33", 30, 4.4], ["#4c9440", 21, 3.6]]) { g.strokeStyle = css(mul(hx(c), L.amb)); g.lineWidth = lw; g.lineCap = "round"; g.beginPath(); for (let x = x0 - 4, i = 0; x < x1 + 8; x += 7, i++) { const q = h * (0.55 + hash(i + h) * 0.7), b = (hash(i * 3 + h) - 0.5) * 20; g.moveTo(x, y1 + 3); g.quadraticCurveTo(x + b * 0.2, y1 - q * 0.6, x + b, y1 - q); } g.stroke(); }
    }
    for (let i = 0; i < 16; i++) { const x = x0 + hash(i + 5) * (x1 - x0), y = H + 12 + hash(i + 15) * (y1 - H - 14); if (y > y1 - 2) continue; g.fillStyle = css(mul(hx(i % 3 ? "#fff3d0" : "#f7a6c4"), L.amb)); g.beginPath(); for (let k = 0; k < 5; k++) g.arc(x + cos(k * 1.257) * 1.7, y + sin(k * 1.257) * 1.7, 1.3, 0, TAU); g.fill(); }
  }
  function paintTrees(g, L) {
    const [x0, , x1] = bounds; const far = mix(mul(hx("#5f9f7a"), L.amb), L.sky[1], 0.5), near = mix(mul(hx("#2f6b4a"), L.amb), L.sky[1], 0.14);
    g.fillStyle = g.strokeStyle = css(far); treeRow(g, x0 - 10, x1 + 10, YH, 0.72, 11); g.fillStyle = g.strokeStyle = css(near); treeRow(g, x0 - 10, x1 + 10, YH, 1, 3);
  }
  // Chuồng: chòi tre mái lá, cửa tròn tối, chiều thì treo đèn.
 
  function paintCoop(g, L) {
    const t = (c) => css(mul(hx(c), mix(L.amb, [1, 1, 1], 0.35))), ink = css(mul(hx(INK), mix(L.amb, [1, 1, 1], 0.5))), lit = clamp((L.p - 0.82) / 0.1, 0, 1);
    g.lineJoin = g.lineCap = "round"; g.strokeStyle = ink; g.lineWidth = 2;
    g.beginPath(); for (const x of [-22, -8, 8, 22]) { g.moveTo(x, -4); g.lineTo(x, 3); } g.lineWidth = 3.4; g.stroke(); // chân sàn
    g.fillStyle = t("#d9b268"); rr(g, -26, -27, 52, 24, 3); g.fill(); g.lineWidth = 2; g.stroke();
    g.strokeStyle = t("#a87f3c"); g.lineWidth = 1; g.beginPath(); for (let x = -21; x < 26; x += 5) { g.moveTo(x, -25); g.lineTo(x, -5); } g.stroke();
    g.fillStyle = lit ? css(mix(hx("#2a1a1a"), hx("#ffb94a"), lit)) : "#33211a"; g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.moveTo(-19, -4); g.lineTo(-19, -13); g.arc(-10, -13, 9, PI, 0); g.lineTo(-1, -4); g.closePath(); g.fill(); g.stroke();
    if (lit) { g.fillStyle = "rgba(255,240,170," + 0.8 * lit + ")"; g.beginPath(); g.ellipse(-10, -9, 4.5, 6, 0, 0, TAU); g.fill(); }
    g.fillStyle = t("#a97a3a"); g.beginPath(); g.moveTo(-22, -3); g.lineTo(1, -3); g.lineTo(4, 4); g.lineTo(-27, 4); g.closePath(); g.fill(); g.lineWidth = 1.6; g.stroke();
    // mái lá
    g.fillStyle = t("#c79a4b"); g.lineWidth = 2; g.beginPath(); g.moveTo(-33, -22); g.quadraticCurveTo(-16, -34, -9, -45); g.quadraticCurveTo(0, -47, 9, -45); g.quadraticCurveTo(16, -34, 33, -22); for (let i = 0; i < 9; i++) g.lineTo(33 - (i + 0.5) * 7.33, -22 + (i & 1 ? -1 : 3.4)); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = t("#8f6528"); g.lineWidth = 1.1; g.beginPath(); for (let i = -4; i <= 4; i++) { g.moveTo(i * 2, -43); g.quadraticCurveTo(i * 4, -33, i * 6.6, -23); } g.stroke(); g.strokeStyle = t("#ecc77c"); g.lineWidth = 2.2; g.beginPath(); g.moveTo(-9, -44.5); g.quadraticCurveTo(0, -47, 9, -44.5); g.stroke();
    if (lit) { g.fillStyle = "rgba(255,190,80," + 0.28 * lit + ")"; g.beginPath(); g.arc(28, -13, 11, 0, TAU); g.fill(); g.strokeStyle = ink; g.lineWidth = 1.2; g.beginPath(); g.moveTo(28, -22); g.lineTo(28, -18); g.stroke(); g.fillStyle = "#ffcf5a"; g.beginPath(); g.ellipse(28, -13, 4, 5, 0, 0, TAU); g.fill(); g.stroke(); }
  }
  let coopS = null, layerK = 0, layerY = 0; // sân đổi dọc sang ngang thì tỉ lệ đổi dù khung vẽ vẫn cỡ cũ, phải cắt lại các tờ vẽ sẵn
  function paintLayers() {
    layerP = shownP; layerT = time; const w = canvas.width, h = canvas.height, k = s * dpr, L = light;
    if (!back || back.width !== w || back.height !== h || layerK !== k || layerY !== oy) { layerK = k; layerY = oy; back = makeCanvas(w, h); trees = makeCanvas(w, Math.max(4, (oy + 6 * s) * dpr)); coopS = makeCanvas(76 * k, 58 * k); }
    let g = back.getContext("2d"); g.setTransform(k, 0, 0, k, ox * dpr, oy * dpr); paintBack(g, L);
    g = trees.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, trees.height); g.setTransform(k, 0, 0, k, ox * dpr, oy * dpr); paintTrees(g, L);
    g = coopS.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, coopS.width, coopS.height); g.setTransform(k, 0, 0, k, 38 * k, 50 * k); paintCoop(g, L);
    const sky = css(L.sky[0]); if (document.body && document.body.style && document.body.style.setProperty) document.body.style.setProperty("--sky", sky);
  }

  // ---------- Khung xương con vật ----------
  // Mỗi con là một chùm khối tròn và ống trong không gian ba chiều (f tới trước, d sang phải, h lên cao), chiếu xuống theo góc nhìn từ bờ ruộng.
  // Vẽ viền mực cho cả chùm trước, rồi tô từng khối từ xa tới gần, nên quay hướng nào cũng ra đúng dáng.
  const CP = 0.56, SP = 0.83;
  function rig(g, a, S, ink, ow) {
    const fx = cos(a), fz = sin(a), L = [], P = (f, d, h) => { const X = fx * f - fz * d, Z = fz * f + fx * d; return [X * S, (Z * CP - h * SP) * S, Z * SP + h * CP]; };
    const R = {
      P, S, fx, fz,
      ball(f, d, h, r, c, o) { const p = P(f, d, h); L.push({ z: p[2] + (o && o.dz || 0), k: 0, p, r: r * S, c, o }); },
      tube(A, B, w, c, o) { const p = P(...A), q = P(...B); L.push({ z: (p[2] + q[2]) / 2 + (o && o.dz || 0), k: 1, p, q, r: w * S / 2, c, o }); },
      poly(pts, c, o) { const q = pts.map((v) => P(...v)); L.push({ z: q.reduce((t, v) => t + v[2], 0) / q.length + (o && o.dz || 0), k: 2, q, c, o }); },
      extra(z, fn) { L.push({ z, k: 3, fn }); },
      flush() {
        const w = ow * S; g.lineJoin = g.lineCap = "round"; g.fillStyle = g.strokeStyle = ink;
        const body = (e, grow) => {
          if (e.k === 0) { g.beginPath(); g.arc(e.p[0], e.p[1], Math.max(0.1, e.r + grow), 0, TAU); g.fill(); }
          else if (e.k === 1) { g.lineWidth = Math.max(0.1, (e.r + grow) * 2); g.beginPath(); g.moveTo(e.p[0], e.p[1]); g.lineTo(e.q[0] + 0.01, e.q[1]); g.stroke(); }
          else if (e.k === 2) { g.beginPath(); e.q.forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath(); g.fill(); if (grow > 0) { g.lineWidth = grow * 2; g.stroke(); } }
        };
        for (const e of L) if (e.k < 3 && !(e.o && e.o.bare)) body(e, w);
        L.sort((p, q) => p.z - q.z);
        for (const e of L) { if (e.k === 3) { e.fn(); g.lineJoin = g.lineCap = "round"; continue; } if (e.o && e.o.edge) { g.fillStyle = g.strokeStyle = e.o.edge === true ? ink : e.o.edge; body(e, w * 0.8); } g.fillStyle = g.strokeStyle = e.c; body(e, 0); }
      },
    };
    return R;
  }
  const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, TAU); g.fill(); };
  function hat(R, f, d, h, k) { // mũ Noel nhỏ: vành bông, chóp ngả ra sau, chỏm bông
    const e = "#8c1d1d"; R.poly([[f + 3.4 * k, d - 3.6 * k, h], [f + 3.4 * k, d + 3.6 * k, h], [f - 3 * k, d + 3.4 * k, h], [f - 3.4 * k, d, h + 7.4 * k], [f - 3 * k, d - 3.4 * k, h]], "#e2362f", { edge: e, dz: 5 }); R.tube([f - 3 * k, d, h + 6.4 * k], [f - 7.4 * k, d + 1.4, h + 6 * k], 3.2 * k, "#e2362f", { edge: e, dz: 5 });
    R.ball(f - 8.8 * k, d + 1.8, h + 4.6 * k, 2 * k, "#fff", { edge: "#9aa3b5", dz: 5.4 }); R.tube([f + 1.6 * k, d - 3.4 * k, h - 0.4], [f + 1.6 * k, d + 3.4 * k, h - 0.4], 2.7 * k, "#fff", { edge: "#9aa3b5", dz: 9 });
  }

  // ---------- Vịt ----------
  const DUCK = [ // thân, cánh, đầu, bóng, viền
    { b: "#fffaf0", w: "#f0e2c4", h: "#fffaf0", sh: "rgba(190,150,110,.5)", ink: "#6b4a2b" },
    { b: "#ffe27a", w: "#f7c94e", h: "#ffe88f", sh: "rgba(200,120,20,.5)", ink: "#7a5218" },
    { b: "#c99a66", w: "#a3723f", h: "#4d7a55", sh: "rgba(90,45,20,.5)", ink: "#4f311b", collar: "#fffaf0" },
    { b: "#ffcf33", w: "#f5ac12", h: "#ffdb55", sh: "rgba(200,100,0,.5)", ink: "#8a5200" },
  ];
  // tư thế: 0, 1 bơi hai nhịp; 2 ngồi trên lưng; 3 ngồi, trợn mắt; 4 xoè cánh bay
  function drawDuck(g, a, col, pose, S) {
    const c = DUCK[col], R = rig(g, a, S, c.ink, 1.35), swim = pose < 2, fly = pose === 4, by = swim ? 0 : 2.4, rock = pose === 1 ? 0.7 : 0;
    R.tube([-5, 0, 5 + by], [4, 0, 5 + by - rock * 0.5], 15.4, c.b); R.ball(5.4, 0, 6 + by, 6.7, c.b); R.tube([-9, 0, 8 + by], [-13.4, 0, 12 + by + rock], 4.6, c.b); 
    for (const d of [-1, 1]) {
      if (fly) { R.poly([[3, d * 6, 10 + by], [-1, d * 17, 17 + by], [-7, d * 16, 14 + by], [-8, d * 7, 9 + by]], c.w, { edge: true, dz: 2 }); }
      else R.tube([1.4, d * 6.4, 8.4 + by], [-6.6, d * 5.8, 8.6 + by + rock], 7, c.w, { bare: true, dz: 1.5 });
      if (!swim) R.tube([2, d * 3.4, 1.6], [4.4, d * 3.6, 0.6], 2.6, "#ff9a2e", { edge: true });
    }
    const hf = 7.6 + (pose === 1 ? 0.7 : 0), hh = 17 + by; R.tube([6, 0, 9 + by], [hf, 0, hh - 2], 7, c.collar || c.h); R.ball(hf, 0, hh, 6.1, c.h, { dz: 1 });
    R.tube([hf + 4.2, 0, hh - 1.2], [hf + 9, 0, hh - 2], 4.6, "#ff9a2e", { edge: c.ink, dz: 2 });
    for (const d of [-1, 1]) {
      const e = R.P(hf + 3.3, d * 4.5, hh + 1.5); if ((R.fz * 3.3 + R.fx * d * 4.5) * SP + 1.5 * CP < 0.9) continue; // mắt khuất sau đầu thì thôi
      R.extra(e[2] + 9, () => { if (pose === 3) { dot(g, e[0], e[1], 2.9 * S, c.ink); dot(g, e[0], e[1], 2.2 * S, "#fff"); dot(g, e[0], e[1], 1 * S, "#231710"); } else { dot(g, e[0], e[1], 1.45 * S, "#231710"); dot(g, e[0] - 0.45 * S, e[1] - 0.5 * S, 0.5 * S, "#fff"); } });
      const k = R.P(hf + 3.2, d * 5, hh - 1.7); R.extra(k[2] + 8, () => dot(g, k[0], k[1], 1.35 * S, "rgba(255,120,80,.4)"));
    }
    R.flush();
  }
  const ducksCache = new Map(), DIRS = 16, DC = 24; // DC: nửa cạnh ô vẽ sẵn, tính theo ô sân
  function duckSprite(a, col, pose) {
    const i = ((Math.round(a / TAU * DIRS) % DIRS) + DIRS) % DIRS, key = i + col * 16 + pose * 64; let c = ducksCache.get(key); if (c) return c;
    const k = s * dpr, z = DC * 2; c = makeCanvas(z * k, z * k); const g = c.getContext("2d"); g.setTransform(k, 0, 0, k, DC * k, (DC + 8) * k); drawDuck(g, i / DIRS * TAU, col, pose, 0.98);
    const q = g.createLinearGradient(0, -22, 0, 4), sh = DUCK[col].sh; q.addColorStop(0, "rgba(255,255,255,.28)"); q.addColorStop(0.35, "rgba(255,255,255,0)"); q.addColorStop(0.55, sh.replace(/[\d.]+\)$/, "0)")); q.addColorStop(1, sh); g.globalCompositeOperation = "source-atop"; g.fillStyle = q; g.fillRect(-DC, -DC - 8, DC * 2, DC * 2); g.globalCompositeOperation = "source-over";
    ducksCache.set(key, c); return c;
  }
  function putDuck(g, x, y, a, col, pose, sx, sy, rot) { const c = duckSprite(a, col, pose); if (rot || sx !== 1 || sy !== 1) { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(sx, sy); g.drawImage(c, -DC, -DC - 8, DC * 2, DC * 2); g.restore(); } else g.drawImage(c, x - DC, y - DC - 8, DC * 2, DC * 2); }
  const duckCol = (d) => { if (d.gold) return 3; if (d._c == null) d._c = d.f && d.f.line ? (d.i ? 1 : 0) : [0, 0, 1, 2, 0, 1, 2, 0][d.id % 8]; return d._c; };

  // ---------- Chó cỏ ----------
  // o: a hướng, ph nhịp chạy, sp 0..1 mức chạy, heavy số vịt trên lưng, wag, tongue, blink, dizzy, look
  function drawDog(g, a, S, o) {
    const T = "#d0944f", TD = "#94602f", CR = "#fbe9c8", PINK = "#f4807a", R = rig(g, a, S, INK, 1.4), sp = o.sp, ph = o.ph, sit = o.sit || 0;
    const bow = o.heavy >= 8 ? 1 : 0, belly = o.heavy >= 14 ? 1 : 0, bh = 13.5 - bow * 2.5 - belly * 2 + Math.abs(sin(ph)) * 2 * sp, pitch = sin(ph * 1 + 0.6) * 2.2 * sp;
    // chân: so le chéo, chở nặng thì choãi ra
    [[8, 1, 0], [8, -1, PI * 0.8], [-8, 1, PI], [-8, -1, PI * 1.8]].forEach(([f, d, k]) => {
      const q = sin(ph + k) * 7.5 * sp, up = Math.max(0, cos(ph + k)) * 4.5 * sp, w = d * (4.4 + bow * 2.4), ff = f + q + (sit && f < 0 ? 5 : 0);
      R.tube([f, d * 4, bh - 2 - (sit && f < 0 ? 5 : 0)], [f + q * 0.45 - 0.8, w, bh * 0.45 + up * 0.6], 5.2, f > 0 && d > 0 ? T : TD); R.tube([f + q * 0.45 - 0.8, w, bh * 0.45 + up * 0.6], [ff, w, 1.2 + up], 4.3, CR); R.ball(ff + 1.2, w, 1.1 + up, 2.5, CR);
    });
    const rear = bh - sit * 4 + (sit ? 0 : -pitch * 0.5), fr = bh + pitch * 0.5 + sit * 2;
    R.tube([-8, 0, rear], [7, 0, fr], 13.4, T); R.ball(8, 0, fr + 0.4, 7.2, T); R.tube([-5, 0, rear - 2.6], [8, 0, fr - 2.8], 8.4, CR, { bare: true, dz: 1.5 });
    R.tube([-6, -0.6, rear + 4], [0, -1, bh + 4.4], 8, TD, { bare: true, dz: 4 });
    // đuôi roi: phe phẩy, chỏm trắng
    const w = o.wag, t1 = [-14, w * 2, rear + 5], t2 = [-17.5, w * 5, rear + 11], t3 = [-17, w * 8.5, rear + 16.5]; R.tube([-10, 0, rear + 2], t1, 4.4, T); R.tube(t1, t2, 3.8, T); R.tube(t2, t3, 3, CR);
    // cổ, khăn rằn
    const hx0 = 15 + pitch * 0.2, hh = fr + 12 + (o.nod || 0), hd = o.look || 0; R.tube([8, 0, fr + 3], [hx0 - 2, hd * 0.5, hh - 4], 9.5, T);
    { // khăn rằn quấn cổ, đuôi khăn bay ngược chiều chạy
      const fl = sin(ph * 0.9 + time * 9) * 1.6 * (0.3 + sp), N0 = [10, -5.6, fr + 5], N1 = [10, 5.6, fr + 5], K = [9, 6.4, fr + 3], E0 = [1.4 - sp * 6, 9 + fl, fr + 0.4 + sp * 4]; R.tube(K, E0, 5, "#f7f3ea", { edge: true, dz: 3 }); R.tube(N0, N1, 8.4, "#f7f3ea", { edge: true, dz: 3.4 });
      const stripe = (A, B, w) => { const p = R.P(...A), q = R.P(...B), l = hyp(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l; g.strokeStyle = "#35323d"; g.lineCap = "butt"; g.lineWidth = w / 3 * S; for (const e of [-1, 0, 1]) { g.setLineDash([2.1 * S, 2.1 * S]); g.lineDashOffset = e ? 0 : 2.1 * S; const m = e * w / 3 * S; g.beginPath(); g.moveTo(p[0] + nx * m, p[1] + ny * m); g.lineTo(q[0] + nx * m, q[1] + ny * m); g.stroke(); } g.setLineDash([]); };
      R.extra(R.P(9.6, 0, fr + 5)[2] + 3.6 + Math.abs(R.fx) * 4, () => { if (R.P(...K)[2] + 2 > R.P(10, 0, fr + 5)[2] - 4) stripe(K, E0, 4); stripe(N0, N1, 7); });
    }
    // đầu to, mõm móm
    const H = (f, d, h) => [hx0 + f, hd + d, hh + h];
    R.ball(...H(0, 0, 0), 9, T, { dz: 3, edge: "#7a4a22" }); R.ball(...H(6.4, 0, -4.6), 4.7, "#e9c99a", { dz: 3.4, edge: "#7a4a22" }); R.ball(...H(6.6, 0, -2), 5.2, CR, { dz: 4.2, edge: "#a87b4a" });
    R.ball(...H(11.2, 0, 0.4), 2.5, "#33221d", { dz: 5 });
    // tai: một vểnh, một cụp
    R.poly([H(-1, -7.6, 4.4), H(-3.6, -8.4, 15), H(-1.8, -2.4, 8)], TD, { edge: true, dz: 2.6 }); R.poly([H(-1.3, -6.6, 6), H(-3, -7.4, 12.4), H(-1.4, -4, 7.6)], PINK, { bare: true, dz: 3 });
    const flop = sin(ph + 1) * 2.4 * sp + (o.flop || 0); R.tube(H(-1.6, 6, 5.4), H(-1.8, 10.2, 4.4 + flop * 0.4), 5, TD, { edge: true, dz: 3.6 }); R.tube(H(-1.8, 10.2, 4.4 + flop * 0.4), H(-1, 11.4, -2.2 + flop), 5.6, TD, { edge: true, dz: 3.8 });
    // chỏm lông bù xù
    if (!hatNow) R.poly([H(1, -3.4, 7.4), H(4.6, -3, 13.4), H(2.6, -0.4, 8.8), H(3.6, 1.6, 13.8), H(1.4, 3.4, 7.6)], T, { edge: true, dz: 3.3 });
    // lưỡi thè, phất ngược khi chạy
    const tg = o.tongue; if (tg > 0.05) { const lx = sin(ph * 1.1) * 1.5; R.tube(H(8.4, 1.8, -5.6), H(8.6 - sp * 2.4, 4.4 + lx, -5.6 - 6 * tg), 3.7, PINK, { edge: true, dz: 4.6 }); }
    // răng móm, mắt
    { const t = R.P(...H(10, -1.8, -5)); if (R.fz * 10 - R.fx * 1.8 > -2) R.extra(t[2] + 7, () => { g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 0.7 * S; g.beginPath(); g.moveTo(t[0] - 1.3 * S, t[1] + 0.7 * S); g.lineTo(t[0], t[1] - 2 * S); g.lineTo(t[0] + 1.3 * S, t[1] + 0.7 * S); g.closePath(); g.fill(); g.stroke(); }); }
    for (const d of [-1, 1]) {
      if ((R.fz * 6.6 + R.fx * d * 4.4) * SP + 2.6 * CP < 1.6) continue; const e = R.P(...H(6.2, d * 4, 3)), b = R.P(...H(6, d * 4.4, 6.6));
      R.extra(e[2] + 8, () => {
        if (o.dizzy) { g.strokeStyle = INK; g.lineWidth = 1.3 * S; g.beginPath(); g.moveTo(e[0] - 1.9 * S, e[1] - 1.9 * S); g.lineTo(e[0] + 1.9 * S, e[1] + 1.9 * S); g.moveTo(e[0] + 1.9 * S, e[1] - 1.9 * S); g.lineTo(e[0] - 1.9 * S, e[1] + 1.9 * S); g.stroke(); return; }
        if (o.blink || o.happy) { g.strokeStyle = INK; g.lineWidth = 1.4 * S; g.beginPath(); if (o.happy) g.arc(e[0], e[1] + 0.8 * S, 2 * S, PI, 0); else { g.moveTo(e[0] - 2 * S, e[1]); g.lineTo(e[0] + 2 * S, e[1]); } g.stroke(); return; }
        dot(g, e[0], e[1], 3 * S, INK); dot(g, e[0], e[1], 2.3 * S, "#fff"); dot(g, e[0] + R.fx * 0.7 * S, e[1] + (0.2 + R.fz * 0.4) * S, 1.45 * S, "#231710"); dot(g, e[0] + (R.fx * 0.7 - 0.5) * S, e[1] - 0.6 * S, 0.55 * S, "#fff");
        g.strokeStyle = TD; g.lineWidth = 1.7 * S; const br = o.heavy >= 8 ? 1.3 : 0; g.beginPath(); g.moveTo(b[0] - 1.8 * S, b[1] + d * br * 0.6 * S); g.lineTo(b[0] + 1.8 * S, b[1] - d * br * 0.6 * S); g.stroke();
      });
    }
    if (hatNow) hat(R, ...H(-0.6, -1.4, 8.6), 1);
    R.flush();
  }

  // ---------- Ngỗng: nhìn dáng cổ là biết tâm trạng ----------
  const NECK = [ // điểm cổ và đầu theo tư thế: cong chữ S, vươn thẳng, chĩa tới trước, rũ xuống
    [[8, 20], [11.5, 25], [8, 30], [9, 35], [13, 37]], [[8, 21], [8.5, 28], [8.5, 35], [8.5, 42], [11.5, 46]], [[11, 17], [17, 17], [23, 16.6], [28, 16.4], [33, 16.4]], [[10, 17], [14, 16], [18, 12.5], [20, 8], [22, 5.6]],
  ];
  // o: a, w[4] trọng số tư thế, red 0..1, wing 0..1, ph nhịp chân, sp, tongue, lid, smug
  function drawGoose(g, a, S, o) {
    const inkC = "#3f4a5c", R = rig(g, a, S, inkC, 1.7), B = "#f1f5f9", D = "#c3cfdc", hot = css(mix(hx("#f1f5f9"), hx(RED), o.red)), hotD = css(mix(hx("#c3cfdc"), hx("#a81f22"), o.red)), OR = "#ee7a26";
    const N = [0, 1, 2, 3, 4].map((i) => { let f = 0, h = 0; for (let k = 0; k < 4; k++) { f += NECK[k][i][0] * o.w[k]; h += NECK[k][i][1] * o.w[k]; } return [f + (i > 1 ? o.jab || 0 : 0), (o.shake || 0) * i * 0.35, h]; });
    const bh = 14 - o.w[3] * 5 - o.w[2] * 1, st = sin(o.ph) * o.sp;
    for (const d of [-1, 1]) { const q = d * st * 6, up = Math.max(0, cos(o.ph) * d) * 5 * o.sp; R.tube([-1, d * 4.6, 8], [q, d * 5, 1 + up], 3.4, OR); R.tube([q - 1, d * 5, 0.8 + up], [q + 4.4, d * 6, 0.6 + up], 3.6, OR); }
    R.tube([-7, 0, bh + 1], [6, 0, bh], 21, B); R.ball(8, 0, bh + 1, 9, B); R.tube([-12, 0, bh + 4], [-19, 0, bh + 9], 7, B); R.tube([-16, 0, bh + 6], [-21, 0, bh + 11], 3.6, D, { bare: true });
    for (const d of [-1, 1]) {
      const w = o.wing; if (w < 0.12) { R.tube([3, d * 8.6, bh + 3], [-9, d * 7.6, bh + 5], 10, D, { bare: true, dz: 2 }); R.tube([-3, d * 9.4, bh + 5], [-13, d * 7, bh + 7], 5, "#a9b8c9", { bare: true, dz: 2.6 }); }
      else { const fl = sin(time * 26) * 2.4 * w; for (let k = 2; k >= 0; k--) R.poly([[4 - k * 3, d * 8, bh + 6], [3 - k * 7, d * (10 + 13 * w), bh + 8 + (19 - k * 4) * w + fl], [-4 - k * 7, d * (9 + 12 * w), bh + 6 + (15 - k * 5) * w + fl], [-5 - k * 3, d * 7, bh + 3]], k === 1 ? D : k ? "#aebccc" : B, { edge: true, dz: d * R.fx > 0 ? 3 : -2 }); }
    }
    let p = [5, 0, bh + 3]; N.forEach((q, i) => { if (i < 4) { R.tube(p, q, 9 - i * 0.8, i ? hot : B); } else R.tube(p, q, 6.6, hot); p = q; });
    const hp = N[4]; R.ball(hp[0], hp[1], hp[2], 5.7, hot, { dz: 2, edge: o.red > 0.4 ? "#7c1518" : "#8b9ab0" });
    const drop = 1.4 + o.w[3] * 1.2, op = o.open || 0; R.tube([hp[0] + 4, hp[1], hp[2] - 0.6 + op], [hp[0] + 11, hp[1], hp[2] - drop + op * 1.6], 4.6, OR, { edge: true, dz: 3 }); if (op > 0.1) R.tube([hp[0] + 4, hp[1], hp[2] - 2 - op], [hp[0] + 9.4, hp[1], hp[2] - drop - 1.6 - op * 2], 3, "#c9521a", { edge: true, dz: 2.6 });
    R.ball(hp[0] + 4.8, hp[1], hp[2] + 1.7, 2.1, "#d9601c", { dz: 3.2 });
    if (o.tongue > 0.1) R.tube([hp[0] + 8, hp[1] + 1.4, hp[2] - 2], [hp[0] + 9.6, hp[1] + 3.4, hp[2] - 7], 2.8, "#f4807a", { edge: true, dz: 3.4 });
    for (const d of [-1, 1]) {
      if ((R.fz * 3 + R.fx * d * 4.4) * SP + 1 * CP < 0.6) continue; const e = R.P(hp[0] + 2, hp[1] + d * 3.8, hp[2] + 1.8);
      R.extra(e[2] + 9, () => {
        g.lineWidth = 1.2 * S; g.strokeStyle = "#231a22";
        if (o.dizzy) { g.beginPath(); for (let i = 0; i < 14; i++) { const q = i * 0.8 + time * 6, r = i * 0.2 * S; i ? g.lineTo(e[0] + cos(q) * r, e[1] + sin(q) * r) : g.moveTo(e[0], e[1]); } g.stroke(); return; }
        if (o.smug) { g.beginPath(); g.arc(e[0], e[1] + 1 * S, 2 * S, PI, 0); g.stroke(); return; }
        dot(g, e[0], e[1], 2.5 * S, "#231a22"); dot(g, e[0], e[1], 1.9 * S, o.red > 0.4 ? "#fff2a8" : "#fff"); dot(g, e[0] + R.fx * 0.4 * S, e[1] + 0.2 * S, 1.05 * S, "#231a22");
        if (o.red > 0.4) { g.lineWidth = 1.9 * S; const q = Math.abs(R.fx) < 0.4 ? (R.fz > 0 ? -d * -1 : d) : Math.sign(R.fx); g.beginPath(); g.moveTo(e[0] - q * 2.6 * S, e[1] - 3.4 * S); g.lineTo(e[0] + q * 2.4 * S, e[1] - 1.2 * S); g.stroke(); }
        else { g.fillStyle = "#d3dce6"; g.beginPath(); g.arc(e[0], e[1], 2.5 * S, PI, 0); g.closePath(); g.fill(); g.lineWidth = 1 * S; g.beginPath(); g.moveTo(e[0] - 2.5 * S, e[1]); g.lineTo(e[0] + 2.5 * S, e[1]); g.stroke(); }
      });
    }
    R.flush();
  }

  // ---------- Chữ ----------
  function text(str, x, y, size, fill, line, lw, align, weight) {
    ctx.font = (weight || 800) + " " + size + "px " + FONT; ctx.textAlign = align || "center"; ctx.textBaseline = "middle";
    if (line) { ctx.lineJoin = "round"; ctx.strokeStyle = line; ctx.lineWidth = lw || size * 0.24; ctx.strokeText(str, x, y); } ctx.fillStyle = fill; ctx.fillText(str, x, y);
  }
  const widthOf = (str, size, weight) => { ctx.font = (weight || 800) + " " + size + "px " + FONT; return ctx.measureText(str).width; };
  function fit(str, size, max, weight) { const w = widthOf(str, size, weight); return w > max ? Math.max(fs(14) * 0.999, size * max / w) : size; }
  function pill(str, x, y, size, bg, fg, padX, bold) { const w = widthOf(str, size, bold || 700) + (padX || 11) * 2, h = size * 1.75; ctx.fillStyle = "rgba(40,25,50,.25)"; rr(ctx, x - w / 2, y - h / 2 + 2.4, w, h, h / 2); ctx.fill(); ctx.fillStyle = bg; rr(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill(); text(str, x, y + size * 0.05, size, fg, null, 0, "center", bold || 700); return w; }
  // Chữ nổi không bao giờ đè lên nhau: ô nào đến sau thì tự dạt ra.
  let boxes = [];
  function place(x, y, w, h, self, dir) {
    let dy = self ? self.dy || 0 : 0, tries = 0; const x0 = bounds[0] + w / 2 + 4, x1 = bounds[2] - w / 2 - 4; x = x0 > x1 ? (x0 + x1) / 2 : clamp(x, x0, x1);
    for (;;) { const b = boxes.find((q) => Math.abs(q.x - x) < (q.w + w) / 2 && Math.abs(q.y - y - dy) < (q.h + h) / 2); if (!b || tries++ > 14) break; const want = dir > 0 ? b.y + (b.h + h) / 2 + 0.5 : b.y - (b.h + h) / 2 - 0.5; dy = want - y; if (y + dy < bounds[1] + h / 2 + 2) { dir = 1; } }
    if (self) self.dy = dy; boxes.push({ x, y: y + dy, w, h, s: self ? self.s : "" }); return [x, y + dy];
  }
  function pop(str, x, y, size, o) { if (pops.length > 9) pops.shift(); pops.push(Object.assign({ s: str, x, y, size, t: time, dur: 0.9, c: CREAM, l: INK, rise: 22 }, o)); }
  // Câu dạy luật (keep) đang hiện thì câu sau chờ tới lượt, chờ quá 3 giây thì thôi.
  function say(key, str, dur, keep) { if (told[key]) return; told[key] = true; const q = { s: str, t: time, d: dur || 1.6, keep: !!keep }; if (toast && toast.keep && time - toast.t < toast.d) { nextToast = q; return; } show(q); }
  function show(q) { q.t = time; toast = q; $("toast").textContent = q.s; }

  // ---------- Vẽ mỗi khung ----------
  function sunPos() { const p = clamp(shownP, 0, 1), h = Math.min(-bounds[1] - 18, land ? 40 : 74), hop = time - addT < 0.5 && !reduce ? sin((time - addT) / 0.5 * PI) * 7 : 0; return [lerp(land ? 40 : 24, G.W - 92, p), YH - 1 + 9 * clamp((p - 0.9) / 0.1, 0, 1) - sin(PI * (0.17 + 0.83 * p)) * h - hop]; }
  function drawSky() {
    const [x, y] = sunPos(), g = ctx, sunC = light.sun; g.save(); g.beginPath(); g.rect(bounds[0], bounds[1], bounds[2] - bounds[0], YH - 2 - bounds[1]); g.clip();
    g.fillStyle = "rgba(255,250,234,.75)"; const h = Math.min(-bounds[1] - 18, land ? 40 : 74); for (let p = shownP + 0.06; p < 1; p += 0.045) dot(g, lerp(land ? 40 : 24, G.W - 92, p), YH - 1 - sin(PI * (0.17 + 0.83 * p)) * h, 1.15, "rgba(255,250,234,.8)");
    const hl = mix(sunC, [255, 255, 255], 0.55); dot(g, x, y, 25, css(hl, 0.2)); dot(g, x, y, 18.5, css(hl, 0.38)); dot(g, x, y, 13, css(mul(sunC, [1, 0.82, 0.6]))); dot(g, x, y, 11.6, css(sunC)); dot(g, x - 2.4, y - 2.6, 6.4, css(hl, 0.6));
    if (shownP > 0.84) { const u = clamp((shownP - 0.84) / 0.12, 0, 1); for (let i = 0; i < 7; i++) { const sx = lerp(bounds[0], bounds[2], hash(i + 61)), sy = lerp(bounds[1] + 5, YH - 26, hash(i + 77) * 0.8); if (hyp(sx - x, sy - y) < 26) continue; const r = (i ? 0.8 : 2) * u * (0.7 + 0.3 * sin(time * 3 + i * 2)); g.fillStyle = "#fff6d8"; g.beginPath(); g.moveTo(sx - r * 2, sy); g.quadraticCurveTo(sx, sy, sx, sy - r * 2); g.quadraticCurveTo(sx, sy, sx + r * 2, sy); g.quadraticCurveTo(sx, sy, sx, sy + r * 2); g.quadraticCurveTo(sx, sy, sx - r * 2, sy); g.fill(); } }
    g.restore();
    // cò trắng bay ngang
    const q = (time * 0.035) % 1.6; if (q < 1) { const bx = lerp(bounds[0] - 20, bounds[2] + 20, q), by = lerp(bounds[1] + 12, YH - 24, 0.45) + sin(time * 0.7) * 3; g.strokeStyle = css(mix([255, 255, 255], light.sky[0], 0.12)); g.lineWidth = 1.7; g.lineCap = "round"; g.beginPath(); for (let i = 0; i < 3; i++) { const f = sin(time * 7 + i) * 3, a = bx - i * 13, b = by + (i % 2) * 6; g.moveTo(a - 5, b - f); g.quadraticCurveTo(a - 2, b - 1, a, b); g.quadraticCurveTo(a + 2, b - 1, a + 5, b - f); } g.stroke(); }
    g.drawImage(trees, bounds[0], bounds[1], trees.width / (s * dpr), trees.height / (s * dpr));
  }
  function drawCount() {
    const [x, y] = sunPos();
    if (G.finale && mode === "play") { const left = Math.ceil(G.end - G.t), u = 1 - ((G.end - G.t) % 1), z = left <= 3 && !reduce ? 1 + 0.5 * Math.max(0, 1 - u * 5) : 1; if (left > 0) text(String(left), x, Math.min(y, YH - (left <= 3 ? 16 : 11)), fs(left <= 3 ? 36 : 19) * z, "#fff3c4", "#7c1d2c", left <= 3 ? 8 : 5); }
  }
  function coopXY() { return [G.W - 33, YH + 2]; }
  const doorXY = () => { const c = coopXY(); return [c[0] - 10, c[1] - 9]; };
  function drawCoop() {
    const [x, y] = coopXY(), u = time - coopT, k = u < 0.28 && !reduce ? sin(u / 0.28 * PI * 2) * 0.16 * (1 - u / 0.28) : 0; ctx.save(); ctx.translate(x, y); ctx.scale(1 + k, 1 - k); ctx.drawImage(coopS, -38, -50, 76, 58); ctx.restore();
    const str = String(coopN), z = fs(14), w = Math.max(20, widthOf(str, z) + 9); ctx.fillStyle = INK; rr(ctx, x + 13 - w / 2 - 1.3, y - 24.3 - 1, w + 2.6, z + 6.6, 4); ctx.fill(); ctx.fillStyle = "#fff0c4"; rr(ctx, x + 13 - w / 2, y - 24, w, z + 4, 3); ctx.fill(); text(str, x + 13, y - 24 + z / 2 + 2.6, z, INK);
  }
  function drawWater() {
    const g = ctx, W = G.W, H = G.H, t = reduce ? 0 : time;
    // vệt nắng dưới chân mặt trời: ông mặt trời đi tới đâu vệt sáng theo tới đó
    const sx = sunPos()[0]; for (let b = 0; b < 3; b++) { g.fillStyle = css(mix(light.sun, [255, 255, 255], 0.45), (0.32 + b * 0.24) * light.glint); g.beginPath(); for (let i = b; i < 45; i += 3) { const y = 5 + i * (H * 0.86 / 45), sp = 9 + y * 0.075, f = sin(t * (1.6 + hash(i) * 2) + i * 2.1); if (f < -0.35) continue; const x = sx + (hash(i + 7) - 0.5) * sp * 2 + sin(t * 0.8 + i) * 2, w = (4 + hash(i + 3) * 10 + y * 0.02) * (0.55 + 0.45 * f); if (x < 8 || x > W - 8) continue; g.moveTo(x + w, y); g.ellipse(x, y, w, 1.05 + y * 0.0026, 0, 0, TAU); } g.fill(); }
    // gợn nước
    g.lineCap = "round"; for (const [n0, col, w] of [[0, css(mix(light.sky[1], [255, 255, 255], 0.6), 0.5), 1.3], [1, css(light.deep, 0.28), 1.5]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = n0; i < 34; i += 2) { const x = 14 + ((hash(i + 13) * (W - 28) + t * (2 + hash(i) * 3)) % (W - 28)), y = 12 + hash(i + 29) * (H - 24) + sin(t * 0.7 + i) * 1.5, k = 5 + hash(i + 17) * 8; g.moveTo(x - k, y); g.quadraticCurveTo(x - k / 2, y - 2.6, x, y); g.quadraticCurveTo(x + k / 2, y + 2.2, x + k, y); } g.stroke(); }
    for (const q of rings) { if (!q.on) continue; const u = q.t / q.max, r = q.r * (0.25 + 0.75 * easeOut(u)); g.strokeStyle = "rgba(" + q.c + "," + (q.a * (1 - u)).toFixed(3) + ")"; g.lineWidth = 1.1 + 1.8 * (1 - u); g.beginPath(); g.ellipse(q.x, q.y, r, r * 0.62, 0, 0, TAU); g.stroke(); }
  }
  function ropePath(P, wobble) {
    const n = P.length, g = ctx; g.beginPath(); let lx = 0, ly = 0;
    for (let i = 0; i < n; i++) { const p = P[i]; let x = p.x, y = p.y; if (wobble) { const age = n - i, a = (reduce ? 0.6 : 2.2) * Math.exp(-age / 16); y += sin(i * 1.15 - time * 26) * a; x += cos(i * 1.3 - time * 23) * a * 0.6; } if (!i) g.moveTo(x, y); else if (i === n - 1) { g.quadraticCurveTo(lx, ly, x, y); } else if (i > 1) g.quadraticCurveTo(lx, ly, (lx + x) / 2, (ly + y) / 2); lx = x; ly = y; }
  }
  function strokeRope(alpha, glow) {
    const g = ctx; g.lineCap = g.lineJoin = "round"; g.globalAlpha = alpha * 0.4; g.translate(0, 3); g.strokeStyle = css(light.deep); g.lineWidth = 5; g.stroke(); g.translate(0, -3);
    if (glow) { g.globalAlpha = alpha * (0.42 + 0.12 * sin(time * 9)); g.strokeStyle = glow; g.lineWidth = 13; g.stroke(); }
    g.globalAlpha = alpha; g.strokeStyle = ROPE_D; g.lineWidth = 5.4; g.stroke(); g.strokeStyle = ROPE; g.lineWidth = 3.4; g.stroke(); g.translate(-0.4, -0.8); g.strokeStyle = "#f59a6f"; g.lineWidth = 1; g.stroke(); g.translate(0.4, 0.8); g.globalAlpha = 1;
  }
  function polyPath(P) { ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); }
  function centre(P) { let x = 0, y = 0; for (const p of P) { x += p.x; y += p.y; } return [x / P.length, y / P.length]; }
  let pv = null;
  function drawRopeStuff() {
    const g = ctx, d = G.dog, live = mode === "play" && G.roped(); pv = null;
    if (mode === "play" && live && G.state !== "reel") {
      pv = G.preview();
      if (pv && pv.n + pv.goose) { const bad = pv.goose && pv.n < C.BURY_N; polyPath(pv.L); g.fillStyle = bad ? "rgba(229,50,45,.2)" : "rgba(255,214,70," + (0.26 + Math.min(0.2, pv.n * 0.02)) + ")"; g.fill(); if (pv.gap > 5) { g.strokeStyle = "#fff3d0"; g.lineWidth = 2.2; g.setLineDash([5, 6]); g.lineDashOffset = -time * 40; g.beginPath(); g.moveTo(pv.to.x, pv.to.y); g.lineTo(pv.from.x, pv.from.y); g.stroke(); g.setLineDash([]); } }
      let dist = 0, x = d.x, y = d.y; for (const p of G.q) { dist += hyp(p.x - x, p.y - y); x = p.x; y = p.y; if (dist > 11) { dist = 0; dot(g, x, y, 2.7, "rgba(74,47,27,.35)"); dot(g, x, y - 0.4, 2, "#fff3d0"); } } // quãng chó còn phải chạy
    }
    if (mode === "play" && G.buf) { let dist = 9, l = null; for (const p of G.buf.q) { if (l) dist += hyp(p.x - l.x, p.y - l.y); l = p; if (dist > 11) { dist = 0; dot(g, p.x, p.y, 2.7, "rgba(74,47,27,.35)"); dot(g, p.x, p.y - 0.4, 2, "#fff3d0"); } } } // nét vẽ lúc chó đang bận hay đang choáng: vẫn được ghi lại
    if (finger && mode === "play") { g.strokeStyle = "rgba(255,250,234,.75)"; g.lineWidth = 2; g.beginPath(); g.arc(finger.x, finger.y, 9 + sin(time * 8) * 1.2, 0, TAU); g.stroke(); }
    if (live && G.rope.length > 1) {
      const P = G.rope.concat([{ x: d.x - cos(dv.a) * 7, y: d.y + 1 - sin(dv.a) * 4 }]); const full = clamp((G.ropeLen / G.ropeMax() - 0.78) / 0.2, 0, 1); let cut = 0; if (full > 0) for (let l = 0; cut < P.length - 3 && l < 190 * full; cut++) l += hyp(P[cut + 1].x - P[cut].x, P[cut + 1].y - P[cut].y);
      if (cut > 2) { ropePath(P.slice(0, cut + 1), false); g.lineCap = "butt"; g.setLineDash([7, 7]); g.globalAlpha = 0.5 + (reduce ? 0 : 0.3 * sin(time * 14)); g.strokeStyle = "#fff3d0"; g.lineWidth = 3; g.stroke(); g.setLineDash([]); g.globalAlpha = 1; } // dây sắp hết cỡ: đuôi bạc đi, tưa ra
      const R = cut > 2 ? P.slice(cut) : P; ropePath(R, true); strokeRope(1, GLOW[G.m]);
      const a = R[0]; dot(g, a.x, a.y, 4.4, ROPE_D); dot(g, a.x, a.y, 3, ROPE);
      for (const o of G.geese) if (o.s === "tell" || o.s === "charge") { const near = P.filter((p) => hyp(p.x - o.px, p.y - o.py) < 38); if (near.length > 2 && sin(time * 40) > 0) { g.beginPath(); near.forEach((p, i) => (i && hyp(p.x - near[i - 1].x, p.y - near[i - 1].y) < 20 ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.strokeStyle = "#fff"; g.lineWidth = 4.6; g.stroke(); } }
    }
    for (const c of cuts) { // dây đứt: hai đầu bật ngược, xoăn lại
      const u = (time - c.t) / 0.42, cut = (P) => { const n = Math.max(2, Math.ceil(P.length * (1 - easeOut(u) * 0.9))); return P.slice(0, n).map((p, i) => { const k = Math.pow(i / n, 2) * u * 22; return { x: p.x + sin(i * 0.55 + u * 9) * k, y: p.y + cos(i * 0.5 + u * 8) * k - k * 0.5 }; }); };
      for (const P of [c.a, c.b]) if (P.length > 2) { ropePath(cut(P), false); strokeRope(clamp(1.3 - u * 1.2, 0, 1), null); }
    }
    for (const q of snaps) { // vòng khép: loé vàng rồi dây quất lại thành vòng tròn siết quanh bầy
      const u = time - q.t; if (u < 0.13) { polyPath(q.L); g.fillStyle = "rgba(255,226,90," + (reduce ? 0.3 : 0.75 * (1 - u / 0.13)) + ")"; g.fill(); }
      const k = clamp(u / 0.16, 0, 1), e = easeOut(k), r = q.r * (1 - 0.45 * e); if (u < 0.34) { const P = q.L.map((p) => { const a = Math.atan2(p.y - q.y, p.x - q.x); return { x: lerp(p.x, q.x + cos(a) * r, e), y: lerp(p.y, q.y + sin(a) * r, e) }; }); P.push(P[0]); ropePath(P, false); strokeRope(clamp((0.34 - u) / 0.14, 0, 1), q.glow); }
    }
  }
  function drawTells(top) { // vạch chạy dưới chân các con vật, dấu X nổi trên hết
    const g = ctx; for (const o of G.geese) {
      if (o.s !== "tell" && o.s !== "charge") continue; const u = o.s === "tell" ? clamp(1 - o.time / o.tell, 0, 1) : 1, D = hyp(o.px - o.x, o.py - o.y), h = Math.min(30, D), x0 = o.x + cos(o.a) * h, y0 = o.y + sin(o.a) * h, x = lerp(x0, o.px, easeOut(u)), y = lerp(y0, o.py, easeOut(u)); g.lineCap = "round";
      if (!top) { if (o.s === "charge" && hyp(o.px - o.x, o.py - o.y) < 20) continue; for (const [c, w] of [["#fff3d0", 7], [RED, 3.8]]) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash([9, 9]); g.lineDashOffset = -time * 60; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke(); } g.setLineDash([]); g.fillStyle = "rgba(229,50,45,.2)"; g.beginPath(); g.arc(o.px, o.py, 13 + (1 - u) * 20, 0, TAU); g.fill(); continue; }
      const k = 7 + sin(time * 22) * 1.6; for (const [c, w] of [["#fff3d0", 7.4], [RED, 4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(o.px - k, o.py - k); g.lineTo(o.px + k, o.py + k); g.moveTo(o.px + k, o.py - k); g.lineTo(o.px - k, o.py + k); g.stroke(); } g.strokeStyle = RED; g.lineWidth = 2.2; g.beginPath(); g.arc(o.px, o.py, 13 + (1 - u) * 20, 0, TAU); g.stroke();
    }
  }
  // Tháp vịt trên lưng chó
  const TMAX = 10, dogLift = () => (tow.length >= 14 ? 14.5 : tow.length >= 8 ? 17 : 19.5);
  function towerPos(i) {
    const n = Math.min(TMAX, Math.max(tow.length, i + 1)), room = G.dog.y - bounds[1] - dogLift() - 34, gap = Math.min(9.4, Math.max(3, room / Math.max(1, n))), k = Math.min(i, TMAX - 1);
    const off = clamp(Math.pow(k, 1.3) * dv.lean, -16, 16) * (reduce ? 0.25 : 1); return [G.dog.x - cos(dv.a) * 4 + (k % 2 ? 2.4 : -2.4) + off, G.dog.y + 6 - sin(dv.a) * 2 - dogLift() - Math.abs(sin(dv.ph)) * 1.8 * dv.sp - k * gap];
  }
  function drawTower() {
    const g = ctx, n = Math.min(TMAX, tow.length); if (!n) return; const m = G.m, wide = m >= 4 || Math.abs(dv.lean) > 0.55;
    if (GLOW[m]) { const a = towerPos(0), b = towerPos(n - 1), c = towerPos(n >> 1); g.strokeStyle = GLOW[m]; g.lineCap = "round"; for (const [w, al] of [[46, 0.16], [34, 0.24]]) { g.globalAlpha = al + 0.05 * sin(time * 8); g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1] - 6); g.quadraticCurveTo(c[0], c[1] - 9, b[0] + 0.1, b[1] - 9); g.stroke(); } g.globalAlpha = 1; }
    for (let i = 0; i < n; i++) { const d = tow[i], p = towerPos(i), u = time - d.t, k = u < 0.22 ? 0.34 * (1 - u / 0.22) * cos(u * 26) : 0, sq = 1 - k + (reduce ? 0 : sin(dv.ph * 2 + i * 0.7) * 0.03 * dv.sp); putDuck(g, p[0], p[1] + 2, dv.a + (i % 2 ? 0.55 : -0.55) + sin(time * 0.9 + i * 2) * 0.35, d.c, wide ? 3 : 2, 2 - sq, sq, clamp(dv.lean * 0.05 * i, -0.3, 0.3)); }
    if (tow.length > TMAX) { const p = towerPos(n - 1), z = fs(16); text("+" + (tow.length - TMAX), p[0] + 24, p[1] - 14, z, CREAM, INK, 4.5); }
  }
  // Chó và ngỗng vẽ vào một tờ nháp chung, để in thêm bóng soi dưới nước mà không phải vẽ hai lần.
  const CW = 132, CH = 112, CX = 66, CY = 84; let atlas = null, atlasWho = "", atlasN = 0;
  function cell(i, fn) { const k = s * dpr, g = atlas.getContext("2d"); g.setTransform(k, 0, 0, k, (i * CW + CX) * k, CY * k); fn(g); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(90,60,120,.12)"; g.fillRect(-CX, -9, CW, 9 + CH - CY); g.globalCompositeOperation = "source-over"; }
  function putCell(i, x, y, sx, sy, rot) {
    const k = s * dpr, g = ctx, w = Math.floor(CW * k), h = Math.floor(CH * k), u = Math.floor(i * CW * k); if (!low) { g.save(); g.translate(x, y); g.scale(sx, -0.6); g.globalAlpha = 0.2; g.drawImage(atlas, u, 0, w, h, -CX, -CY - 2, CW, CH); g.restore(); }
    g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(sx, sy); g.drawImage(atlas, u, 0, w, h, -CX, -CY, CW, CH); g.restore();
  }
  function gooseView(o, dt) {
    let v = gv.get(o.id); if (!v) { v = { w: [1, 0, 0, 0], red: 0, wing: 0, ph: rnd(0, 6), a: o.a, sp: 0, x: o.x, y: o.y, smug: 0, steam: 0 }; gv.set(o.id, v); }
    const red = o.s === "tell" || o.s === "charge" || (o.s === "patrol" && o.rage >= C.RED), i = o.s === "tell" || o.s === "charge" ? 2 : o.s === "tired" ? (v.smug > 0 ? 1 : 3) : red ? 1 : 0, k = Math.min(1, dt * 14); v.smug = Math.max(0, v.smug - dt);
    for (let q = 0; q < 4; q++) v.w[q] += ((q === i ? 1 : 0) - v.w[q]) * k; v.red += ((o.s === "tired" ? (v.smug > 0 ? 0.6 : 0.15) : red ? 1 : clamp(o.rage * 0.7, 0, 0.35)) - v.red) * k; v.wing += ((o.s === "charge" ? 0.9 : v.smug > 0 ? 0.8 : o.s === "tell" ? 0.35 : red ? 0.75 : o.hop > 0 ? 0.6 : 0) - v.wing) * k;
    const sp = dt > 0 ? hyp(o.x - v.x, o.y - v.y) / dt : 0; v.x = o.x; v.y = o.y; v.sp += (clamp(sp / 60, 0, 1.2) - v.sp) * Math.min(1, dt * 10); v.ph += dt * (red && o.s === "patrol" ? 17 : 5 + Math.min(sp, 300) * 0.09); const wantA = o.s === "patrol" && red ? Math.atan2(G.dog.y - o.y, G.dog.x - o.x) : o.a; v.a += angD(v.a, wantA) * Math.min(1, dt * 9);
    if (red && o.s === "patrol" && (v.steam -= dt) < 0) { v.steam = 0.16; const d = Math.random() < 0.5 ? -1 : 1; part("puff", o.x + cos(v.a) * 9 + d * 11, o.y + 6, { z: 40, vx: d * 46, vz: 16, r: rnd(1.6, 2.6), max: 0.45, c: "#ffffff" }); }
    if (o.s === "charge") { for (let q = 0; q < (reduce ? 1 : 2); q++) { const d = q ? 1 : -1; part("drop", o.x, o.y + 2, { vx: cos(o.a + d * 2.3) * rnd(60, 150), vy: sin(o.a + d * 2.3) * rnd(40, 100), z: 2, vz: rnd(50, 130), g: 420, r: rnd(1.6, 3.2), max: 0.6 }); } if ((v.steam -= dt) < 0) { v.steam = 0.05; ring(o.x, o.y + 3, 20, 0.5, 0.7); } }
    return v;
  }
  // Vịt mới vào chui ra từ bụi cây rồi leo qua bờ; hai bầy phía trên lúc mở màn thì còn khuất trong sương.
  const veil = (d) => clamp(1 + Math.min(d.y, d.x + 10, G.W + 10 - d.x) / 16, 0, 1) * (G.started ? (d.y < G.H * 0.33 ? clamp((time - startT) * 2.2, 0, 1) : 1) : d.y < G.H * 0.33 && mode === "ready" ? 0 : 1);
  const things = [];
  function drawActors(dt) {
    const g = ctx, sh = light.sh, k = s * dpr; if (!atlas) atlas = makeCanvas(CW * 6 * k, CH * k);
    const flat = mode === "ending" || mode === "over" ? ends : G.ducks, geese = G.geese.filter((o) => o.s !== "gone"); things.length = 0;
    // Máy yếu: ngỗng vẽ lại mỗi hai khung hình, khung giữa dùng lại nét cũ (đủ mặt như khung trước mới được dùng lại).
    const who = geese.map((o) => o.id).join() + "|" + atlas.width, fresh = !low || who !== atlasWho || !(atlasN = (atlasN + 1) % 2), ag = atlas.getContext("2d"); atlasWho = who; ag.setTransform(1, 0, 0, 1, 0, 0); ag.clearRect(0, 0, fresh ? atlas.width : Math.floor(CW * k), atlas.height);
    // bóng đổ của cả bầy vẽ một lượt
    const L = light.len; g.fillStyle = css(sh, 0.32); g.beginPath(); for (const d of flat) { if (d.fade == null && veil(d) < 0.6) continue; const w = 12.5 + Math.abs(L) * 3; g.moveTo(d.x + L * 7 + w, d.y + 4); g.ellipse(d.x + L * 7, d.y + 4, w, 5.4, 0, 0, TAU); } g.fill();
    g.beginPath(); for (const o of geese) { g.moveTo(o.x + L * 9 + 21, o.y + 7); g.ellipse(o.x + L * 9, o.y + 7, 21, 8, 0, 0, TAU); } if (mode !== "over") { g.moveTo(G.dog.x + L * 9 + 21, G.dog.y + 7); g.ellipse(G.dog.x + L * 9, G.dog.y + 7, 21, 8, 0, 0, TAU); } g.fill();
    // sóng chữ V sau đuôi
    g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 1.2; g.lineCap = "round"; g.beginPath();
    for (const d of flat) { const v = hyp(d.vx || 0, d.vy || 0); if (v > 7) { const w = Math.atan2(d.vy, d.vx); if (d._a == null) d._a = w; d._a += angD(d._a, w) * Math.min(1, dt * 6); } else if (d._a == null) d._a = hash(d.id) * TAU; if (d.kick > 0 || v < 9 || d.y < 2 || d.x < 2 || d.x > G.W - 2) continue; const c = cos(d._a), q = sin(d._a), k = Math.min(1, v / 40); for (const [l, w] of [[14, 6], [19 + k * 3, 9]]) { const bx = d.x - c * l, by = d.y + 3 - q * l * 0.8; g.moveTo(bx - q * w - c * w * 0.6, by + c * w * 0.8 - q * w * 0.5); g.quadraticCurveTo(bx + c * w * 0.6, by + q * w * 0.5, bx + q * w - c * w * 0.6, by - c * w * 0.8 - q * w * 0.5); } } g.stroke();
    for (const d of flat) things.push(d); geese.forEach((o, i) => { o._i = i + 1; things.push(o); }); const dog = G.dog; if (mode !== "over") things.push(dog); things.sort((a, b) => a.y - b.y);
    for (const o of geese) { const v = gooseView(o, dt); if (fresh) cell(o._i, (q) => drawGoose(q, v.a, 0.98, { w: v.w, red: v.red, wing: v.wing, ph: v.ph, sp: o.s === "patrol" && v.red > 0.8 ? 0.8 : Math.min(1, v.sp), tongue: o.s === "tired" && v.smug <= 0 ? 1 : 0, dizzy: o.s === "tired" && v.smug <= 0, smug: v.smug > 0, open: o.s === "tell" || o.s === "charge" ? 1.6 + sin(time * 30) * 0.8 : v.smug > 0 ? 1 + sin(time * 20) : 0, shake: o.s === "tell" ? sin(time * 55) * 1.6 : 0, jab: o.s === "tell" ? -4 + sin(time * 40) * 1 : 0 })); }
    drawDogCell();
    if (!low) { g.globalAlpha = 0.17; for (const d of flat) { if (d.kick > 0 || d.y < 2 || (d.fade == null && veil(d) < 0.6)) continue; g.save(); g.translate(d.x, d.y + 4); g.scale(1, -0.62); g.drawImage(duckSprite(d._a, duckCol(d), 0), -DC, -DC - 8, DC * 2, DC * 2); g.restore(); } g.globalAlpha = 1; }
    const bob = reduce ? 0 : 1;
    for (const d of things) {
      if (d === dog) { putDogCell(); continue; }
      if (d.s) { const y = d.y + 7 + (d.hop > 0 ? -sin((1 - d.hop / C.HOP_T) * PI) * 16 : 0); putCell(d._i, d.x, y, 1, 1 + (d.s === "tell" ? sin(time * 30) * 0.03 : 0), 0); if (d.s === "tell" && time % 0.24 < 0.19) text("!", d.x, d.y - 34, fs(27), RED, "#fff3d0", 7); continue; }
      const c = duckCol(d), size = d.f && d.f.line ? (d.i ? 0.84 : 1.14) : 1, fade = d.fade == null ? 1 : d.fade; if (fade <= 0) continue; const hide = d.fade == null ? veil(d) : 1; if (hide <= 0.02) continue; g.globalAlpha = hide;
      if (d.kick > 0) { const u = clamp(1 - d.kick / 0.45, 0, 1), z = sin(u * PI) * 34; putDuck(g, d.x, d.y + 3 - z, d._a, c, 4, 1, 1, reduce ? 0 : (d.id % 2 ? 1 : -1) * u * TAU); if (d.kick < 0.05) { ring(d.x, d.y + 3, 17, 0.5, 0.7); splash(d.x, d.y, 2, 60, 90); } continue; }
      const y = Math.max(d.y, d.y * 0.2) + 3 + sin(time * 2.6 + d.id) * 0.8 * bob, sc = size * fade; putDuck(g, d.x, y, d._a, c, (time * (2.4 + Math.min(4, hyp(d.vx || 0, d.vy || 0) * 0.06)) + d.id * 0.37) % 1 < 0.5 ? 0 : 1, sc, sc, 0);
      if (d.gold) { const a = time * 3; for (let i = 0; i < 3; i++) star(d.x + cos(a + i * 2.1) * 18, y - 8 + sin(a + i * 2.1) * 11, 3.4 + sin(time * 9 + i * 2) * 1.4, "#fff6c0"); } g.globalAlpha = 1;
    }
  }
  function star(x, y, r, c) { const g = ctx; if (r <= 0.2) return; g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, q = i % 2 ? r * 0.34 : r; i ? g.lineTo(x + cos(a) * q, y + sin(a) * q) : g.moveTo(x + r, y); } g.closePath(); g.fill(); }
  function drawDogCell() {
    if (mode === "over") return; const dz = G.state === "dizzy" && G.timer > 0, idle = G.state === "idle" && dv.sp < 0.08, happy = time - dv.happy < 0.9;
    cell(0, (q) => drawDog(q, dv.a, 1.12, { ph: dv.ph, sp: dv.sp, heavy: tow.length, wag: sin(time * (happy ? 26 : idle ? 11 : 16)) * (idle || happy ? 1 : 0.5), tongue: dz ? 1.1 : clamp(0.35 + dv.sp * 0.7 + (idle ? 0.2 + 0.2 * sin(time * 9) : 0), 0, 1.1), blink: dv.blink < 0.12, dizzy: dz, happy: happy && !dz, sit: dz ? 1 : idle && idleT > 0.7 ? clamp((idleT - 0.7) * 5, 0, 1) : 0, nod: (idle ? sin(time * 2.2) * 0.5 : 0) + (time - dv.bark < 0.3 ? 2 : 0) - (dz ? 2 : 0), flop: time - dv.bark < 0.3 ? 4 : 0, look: idle ? sin(time * 0.9) * 1.6 : 0 }));
  }
  function putDogCell() {
    const d = G.dog, dz = G.state === "dizzy" ? G.timer : 0, big = dz > 0 && dv.big; const spin = big ? clamp((C.DIZZY - dz) / 0.32, 0, 1) : 1; putCell(0, d.x, d.y + 7 - sin(spin * PI) * 20 * (big ? 1 : 0), 1, 1, big && spin < 1 && !reduce ? spin * TAU : 0);
    drawTower(); if (dz > 0 && spin >= 1) for (let i = 0; i < 4; i++) { const a = time * 5 + i * TAU / 4; star(d.x + cos(a) * 17, d.y - 42 + sin(a) * 6, 4.6, i % 2 ? GOLD : "#fff3c4"); }
    if (light.p > 0.3 && light.p < 0.6 && mode === "play" && dv.sp > 0.3 && Math.random() < 0.1) part("drop", d.x, d.y - 20, { vx: rnd(-50, 50), vz: 60, z: 10, g: 300, r: 1.6, max: 0.5, c: "#d8f6ff" });
  }
  function flightAt(f) { const u = clamp((time - f.t) / f.dur, 0, 1), e = f.up ? u : u * u * (3 - 2 * u), [tx, ty] = f.up ? towerPos(f.i) : doorXY(); return [lerp(f.x, tx, e), lerp(f.y, ty, e) - sin(u * PI) * f.arc, u, Math.atan2(ty - f.y, tx - f.x)]; }
  function drawFlights() {
    for (const L of [ups, homes]) for (const f of L) { if (time < f.t) { if (f.up) { const w = clamp(1 - (f.t - time) / 0.1, 0, 1); putDuck(ctx, f.x, f.y + 3, f.a, f.c, 3, 1 + 0.25 * w, 1 - 0.3 * w, 0); } else putDuck(ctx, f.x, f.y, f.a, f.c, 2, 1, 1, 0); continue; } const [x, y, u, a] = flightAt(f), z = f.up ? 1 : lerp(1, 0.55, u); if (reduce) ctx.globalAlpha = 1 - u * 0.7; putDuck(ctx, x, y, a, f.c, 4, z, z * (1 + 0.12 * sin(u * PI)), f.up ? 0 : sin(u * PI * 2) * 0.25); ctx.globalAlpha = 1; }
    for (const b of buried) { const u = (time - b.t) / 0.62, k = u < 0.8 ? 1 : 1 - (u - 0.8) / 0.2, w = sin(time * 34) * 0.35 * (reduce ? 0.2 : 1); ctx.lineCap = "round"; for (const d of [-1, 1]) for (const [c, z] of [[INK, 6.4], ["#ee7a26", 3.8]]) { ctx.strokeStyle = c; ctx.lineWidth = z; const x = b.x + d * 6, q = 15 * k; ctx.beginPath(); ctx.moveTo(x, b.y); ctx.lineTo(x + w * 9 * d, b.y - q); ctx.moveTo(x + w * 9 * d - 5, b.y - q - 3); ctx.lineTo(x + w * 9 * d, b.y - q); ctx.lineTo(x + w * 9 * d + 5, b.y - q - 3); ctx.stroke(); } }
  }
  function drawParts() {
    const g = ctx; for (const p of parts) {
      if (!p.on) continue; const u = p.t / p.max, y = p.y - p.z;
      if (p.type === "drop") { g.globalAlpha = 0.95 * (1 - u * u); dot(g, p.x, y, p.r * (1 - u * 0.4), p.c); }
      else if (p.type === "puff") { g.globalAlpha = 0.85 * (1 - u); dot(g, p.x, y, p.r * (1 + u * 1.6), p.c); }
      else if (p.type === "spark") { g.globalAlpha = 1; star(p.x, y, p.r * (1 - u) * 1.6, p.c); }
      else if (p.type === "feather") { g.globalAlpha = clamp(2.4 - u * 2.4, 0, 1); g.save(); g.translate(p.x + sin(p.t * 7 + p.rot) * 4, y); g.rotate(p.rot); g.fillStyle = p.c; g.strokeStyle = "rgba(107,74,43,.7)"; g.lineWidth = 0.8; g.beginPath(); g.ellipse(0, 0, p.r, p.r * 0.4, 0, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-p.r * 1.4, 0); g.lineTo(p.r * 0.6, 0); g.stroke(); g.restore(); }
    } g.globalAlpha = 1;
  }
  function drawMood() { // sương sớm, gió chiều, đom đóm
    const g = ctx, W = G.W, H = G.H, p = light.p, t = reduce ? 0 : time;
    if (p < 0.2) { g.fillStyle = "rgba(255,252,244," + (mode === "ready" ? 0.2 : 0.16 * (1 - p / 0.2)) + ")"; g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(((hash(i + 4) + t * 0.008 * (i % 2 ? 1 : -1)) % 1 + 1) % 1 * W, 16 + i * 34, 120 + i * 22, 11 + i * 3, 0, 0, TAU); g.fill(); } g.restore(); }
    if (p > 0.5 && p < 0.9 && !low) { g.strokeStyle = "rgba(255,250,220,.4)"; g.lineWidth = 1.4; g.lineCap = "round"; g.beginPath(); for (let i = 0; i < 6; i++) { const x = ((hash(i) + t * 0.16) % 1.2) * W - 30, y = hash(i + 8) * H, l = 26 + hash(i + 2) * 34; g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.5, y - 4, x + l, y + 1); } g.stroke(); }
    if (p > 0.86) { const u = clamp((p - 0.86) / 0.1, 0, 1); for (let i = 0; i < 12; i++) { const f = 0.5 + 0.5 * sin(t * 2 + i * 1.9); if (f < 0.25) continue; const x = hash(i + 33) * W + sin(t * 0.6 + i) * 16, y = 20 + hash(i + 44) * (H - 40) + cos(t * 0.5 + i * 2) * 12 - 20; g.globalAlpha = u * f * 0.28; dot(g, x, y, 6, "#e9ff8a"); g.globalAlpha = u * f; dot(g, x, y, 1.7, "#fbffc9"); } g.globalAlpha = 1; }
  }
  function drawEdge() { // cỏ mọc sát mép nước, đung đưa trước mặt
    const g = ctx, W = G.W, H = G.H, t = reduce ? 0 : time, blade = (x, y, h, i) => { const w = sin(t * 1.5 + x * 0.05 + y * 0.03) * 1.8; g.moveTo(x, y); g.quadraticCurveTo(x + (hash(i) - 0.5) * 3, y - h * 0.6, x + (hash(i + 5) - 0.5) * 8 + w, y - h); };
    const col = [css(mul(hx("#3f7f3a"), light.amb)), css(mul(hx("#7dbb4c"), light.amb))]; g.lineCap = "round"; for (let c = 0; c < 2; c++) { g.strokeStyle = col[c]; g.lineWidth = 2.2 - c * 0.5; g.beginPath(); for (let q = 0; q < Math.ceil(W / 42); q++) { const x = 12 + q * 42 + hash(q + 3) * 18; for (let j = 0; j < 5; j++) blade(x + j * 2.6 - 6 + c, H + 3, 8 + hash(q + j) * 8 - c * 2, q * 7 + j + c); } for (let q = 0; q < Math.ceil(H / 70); q++) for (const e of [0, 1]) { const y = 40 + q * 70 + hash(q + e * 9) * 30; for (let j = 0; j < 4; j++) blade((e ? W + 1 : -1) + (j - 1.5) * 1.8, y + j, 9 + hash(q * 3 + j + e) * 6 - c * 2, q * 5 + j + e * 40); } g.stroke(); }
  }
  function drawTexts() {
    const g = ctx; boxes = [];
    if (toast) { const u = time - toast.t, D = toast.d; if (u > D || mode !== "play") { toast = null; if (nextToast && mode === "play" && time - nextToast.t < 3) show(nextToast); nextToast = null; } else { const z = fit(toast.s, fs(15.5), Math.min(G.W, bounds[2] - bounds[0]) - 34, 700), a = clamp(Math.min(u * 8, (D - u) * 6), 0, 1), w = widthOf(toast.s, z, 700) + 24; g.globalAlpha = a; pill(toast.s, G.W / 2, 26 - (1 - a) * 8, z, CREAM, INK, 12); g.globalAlpha = 1; boxes.push({ x: G.W / 2, y: 26, w, h: z * 1.9 }); } }
    if (mode === "play" && G.base > 0 && G.state !== "dizzy") { // tiền cược trên lưng: số gốc và bậc nhân
      const z = fs(17), str = fmt(G.base), mt = "×" + Math.max(1, G.m), u = time - stepT, k = u < 0.32 && !reduce ? 1 + 1.05 * Math.pow(1 - u / 0.32, 1.6) : 1, w1 = widthOf(str, z), z2 = z * (1.12 + G.m * 0.05), w2 = widthOf(mt, z2) * k, w = w1 + w2 + 25, h = z * 1.85, side = finger ? (finger.x > G.dog.x ? -1 : 1) : G.dog.x > G.W / 2 ? -1 : 1;
      let x = G.dog.x + side * (30 + w / 2), y = G.dog.y - 34 - Math.min(TMAX, tow.length) * 3; if (x - w / 2 < 4) x = G.dog.x + 30 + w / 2; if (x + w / 2 > G.W - 4) x = G.dog.x - 30 - w / 2; x = clamp(x, w / 2 + 4, G.W - w / 2 - 4); y = clamp(y, 58, G.H - 20); lab.x += (x - lab.x) * 0.28; lab.y += (y - lab.y) * 0.4; if (hyp(x - lab.x, y - lab.y) > 160) { lab.x = x; lab.y = y; }
      const [px, py] = place(lab.x, lab.y, w, h, null, 1); g.fillStyle = "rgba(40,25,50,.3)"; rr(g, px - w / 2, py - h / 2 + 2.6, w, h, h / 2); g.fill(); g.fillStyle = INK; rr(g, px - w / 2 - 1.8, py - h / 2 - 1.8, w + 3.6, h + 3.6, h / 2 + 2); g.fill(); g.fillStyle = STAKE[G.m]; rr(g, px - w / 2, py - h / 2, w, h, h / 2); g.fill();
      text(str, px - w / 2 + 9, py + 1, z, INK, null, 0, "left"); g.save(); g.translate(px + w / 2 - 9 - w2 / 2, py + 1); g.scale(k, k); if (k > 1.04) g.rotate(-0.16 * (k - 1)); text(mt, 0, 0, z2, MCOL[G.m], k > 1.1 ? CREAM : null, 5); g.restore();
    }
    if (pv && pv.n) { let [x, y] = centre(pv.L); if (finger && hyp(finger.x - x, finger.y - y) < 44) y -= 50; y = Math.max(58, y); const z = fs(28), bad = pv.goose && pv.n < C.BURY_N; [x, y] = place(x, y, z * 1.2, z, null, 1); text(String(pv.n), x, y, z * (1 + 0.25 * Math.max(0, 1 - (time - cntT) * 7)), bad ? "#ffd9d4" : "#fff3b0", bad ? "#a81f22" : INK, 6.5); }
    for (const f of falls) { const u = (time - f.t) / 1.25; g.globalAlpha = clamp((1 - u) * 3, 0, 1); const y = f.y + 190 * u * u - 34 * u, w = widthOf(f.s, fs(24)), x = clamp(f.x, w / 2 + 6, G.W - w / 2 - 6); boxes.push({ x, y: Math.max(24, y), w: w + 10, h: fs(24) * 1.3 }); g.save(); g.translate(x, Math.max(24, y)); g.rotate(f.r * u); text(f.s, 0, 0, fs(24), "#ffd2c9", "#8a1f24", 6.5); g.restore(); g.globalAlpha = 1; }
    for (const p of pops) { const u = (time - p.t) / p.dur; if (u < 0 || u > 1) continue; const k = reduce ? 1 : u < 0.08 ? 0.6 + u * 8 : u < 0.2 ? 1.24 - (u - 0.08) * 2 : 1, z = fit(p.s, fs(p.size), Math.min(G.W, bounds[2] - bounds[0]) - 30), w = widthOf(p.s, z) * Math.max(1, k) + z * 0.3, [x, y] = place(p.x, Math.max(bounds[1] + 14, p.y - p.rise * easeOut(u)), w, z * 1.2, p, p.dir || -1); g.globalAlpha = clamp((1 - u) * 4, 0, 1); g.save(); g.translate(x, y); g.scale(k, k); text(p.s, 0, 0, z, p.c, p.l, z * 0.26); g.restore(); } g.globalAlpha = 1;
  }
  const lab = { x: 0, y: 0 }; let cntT = -9;
  function paw(x, y, k) { const g = ctx; for (const [c, o] of [[INK, 1.7], [CREAM, 0]]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y + 2 * k, 6.4 * k + o, 5.2 * k + o, 0, 0, TAU); g.fill(); for (let i = 0; i < 4; i++) { const a = -PI / 2 + (i - 1.5) * 0.62; g.beginPath(); g.ellipse(x + cos(a) * 8.6 * k, y + 1.6 * k + sin(a) * 8.6 * k, 2.6 * k + o, 3.3 * k + o, a + PI / 2, 0, TAU); g.fill(); } } g.fillStyle = "#f2b8a0"; g.beginPath(); g.ellipse(x, y + 2.4 * k, 3.6 * k, 2.8 * k, 0, 0, TAU); g.fill(); }
  function drawGhost(cx, cy, r) { // bàn chân chó vẽ mẫu một vòng quanh năm con vịt
    const g = ctx, u = (time % 2.2) / 2.2, th = clamp(u / 0.72, 0, 1) * TAU, a0 = PI * 0.5; g.globalAlpha = u > 0.86 ? (1 - u) / 0.14 : 1;
    if (th >= TAU) { g.fillStyle = "rgba(255,220,80,.32)"; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); }
    for (const [c, w] of [["rgba(74,47,27,.45)", 6], ["#fff3d0", 3.4]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.setLineDash([0.1, 9]); g.beginPath(); g.arc(cx, cy, r, a0, a0 + Math.max(0.01, th)); g.stroke(); g.setLineDash([]); } paw(cx + cos(a0 + th) * r, cy + sin(a0 + th) * r + 4, 1.5); g.globalAlpha = 1;
  }
  let fine = false; try { fine = !!window.matchMedia("(any-pointer: fine)").matches; } catch (e) { /* bỏ qua */ }
  function wordmark(str, x, y, size, k0) { // tên game: từng chữ nhấp nhô như thả trên nước
    const g = ctx, ch = [...str]; g.font = "900 " + size + "px " + FONT; const w = ch.map((c) => g.measureText(c).width), tot = w.reduce((a, b) => a + b, 0); g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round"; const P = []; let u = x - tot / 2; ch.forEach((c, i) => { P.push([c, u + w[i] / 2, y + (reduce ? 0 : sin(time * 2.1 + (i + k0) * 0.62) * 2.6), sin((i + k0) * 1.7) * 0.05]); u += w[i]; });
    for (const [c, lw, dy] of [["#7a2718", size * 0.3, size * 0.07], [INK, size * 0.3, 0], [null, 0, 0]]) for (const p of P) { g.save(); g.translate(p[1], p[2] + dy); g.rotate(p[3]); if (c) { g.strokeStyle = c; g.lineWidth = lw; g.strokeText(p[0], 0, 0); } else { g.fillStyle = CREAM; g.fillText(p[0], 0, 0); } g.restore(); } return [P, tot];
  }
  function drawReady() {
    const W = G.W, H = G.H, still = [W / 2, H * 0.45], vw = Math.min(W, bounds[2] - bounds[0]);
    if (land) { const x = 122, z = 47; mist(x, 92, 150, 66); wordmark("Chó Cỏ", x, 78, z, 0); const [P] = wordmark("Quây Vịt", x, 78 + z * 1.12, z, 6), q = P[P.length - 1]; putDuck(ctx, q[1] + 4, q[2] - z * 0.72, 2.4, 1, 2, 1, 1, 0); text("Đồng nước miền Tây, vịt chạy đồng", 142, 18, fit("Đồng nước miền Tây, vịt chạy đồng", fs(15), 300, 700), INK, "rgba(255,250,234,.85)", 4, "center", 700); pill("Khoanh một vòng quanh bầy vịt", 134, 176, fs(15.5), CREAM, INK, 12); if (fine) { text("Bàn phím: mũi tên để chạy,", 134, 206, fs(14), INK, "rgba(255,250,234,.85)", 4, "center", 600); text("giữ phím cách để thả dây", 134, 224, fs(14), INK, "rgba(255,250,234,.85)", 4, "center", 600); } }
    else { const z = Math.min(56, vw * 0.151), y = 70; mist(W / 2, y + 14, W * 0.54, 82); text("Đồng nước miền Tây, vịt chạy đồng", W / 2, y - z * 1.06, fs(15), INK, "rgba(255,250,234,.85)", 4, "center", 700); wordmark("Chó Cỏ", W / 2, y, z, 0); const [P] = wordmark("Quây Vịt", W / 2, y + z * 1.12, z, 6), q = P[P.length - 1]; putDuck(ctx, q[1] + 6, q[2] - z * 0.7, 2.5, 1, 2, 1.15, 1.15, 0); pill("Khoanh một vòng quanh bầy vịt", W / 2, still[1] + 92, fs(17), CREAM, INK, 14); if (fine) { text("Bàn phím: mũi tên để chạy,", W / 2, G.dog.y + 34, fs(14), INK, "rgba(255,250,234,.85)", 4, "center", 600); text("giữ phím cách để thả dây", W / 2, G.dog.y + 52, fs(14), INK, "rgba(255,250,234,.85)", 4, "center", 600); } }
    drawGhost(still[0], still[1], land ? 54 : 58);
  }
  function mist(x, y, w, h) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, G.W, G.H); ctx.clip(); ctx.fillStyle = "rgba(255,252,242,.17)"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(x + sin(time * 0.4 + i) * 6, y, w * (1 - i * 0.12), h * (1 - i * 0.12), 0, 0, TAU); ctx.fill(); } ctx.restore(); }
  function render(dt) {
    const k = s * dpr, g = ctx, [x0, y0, x1, y1] = bounds; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(back, 0, 0); const j = shake > 0 && !reduce ? shake : 0; g.setTransform(k, 0, 0, k, (ox + sin(time * 71) * j) * dpr, (oy + cos(time * 83) * j) * dpr); if (j) g.drawImage(back, x0, y0, x1 - x0, y1 - y0);
    drawSky(); drawWater(); drawRopeStuff(); drawTells(false); drawActors(dt); drawTells(true); drawEdge(); drawCoop(); drawFlights(); drawParts(); drawCount();
    const o = light.over; if (o[3] > 0.005) { g.fillStyle = css(o, o[3].toFixed(3)); g.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4); } drawMood();
    if (G.m >= 4 && !reduce && mode === "play") { const a = (0.2 + 0.14 * Math.pow(Math.abs(sin(time * (G.m > 4 ? 6 : 4.4))), 3)) * (G.m > 4 ? 1.15 : 0.8); g.strokeStyle = G.m > 4 ? "#ff4a1c" : "#ff8a1c"; for (let i = 0; i < 4; i++) { g.globalAlpha = a * (0.55 - i * 0.11); g.lineWidth = 10 + i * 12; g.strokeRect(x0, y0, x1 - x0, y1 - y0); } g.globalAlpha = 1; } // viền tim đập khi cược cao
    if (time - flashT < 0.1 && !reduce) { g.fillStyle = "rgba(255,240,230," + 0.15 * (1 - (time - flashT) / 0.1) + ")"; g.fillRect(x0, y0, x1 - x0, y1 - y0); }
    if (!paused) drawTexts();
    if (mode === "ready") drawReady(); else if (mode === "play" && !G.started) { drawGhost(G.W / 2, G.H * 0.45, 56); }
    else if (mode === "play" && !played && !G.stat.loops && G.t > 1.5 && !G.roped()) drawGhost(G.W / 2, G.H * 0.45, 56);
    if (paused) { g.fillStyle = "rgba(38,30,60,.5)"; g.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4); text("Nghỉ tay chút", G.W / 2, G.H * 0.42, fit("Nghỉ tay chút", 44, G.W - 40, 900), CREAM, INK, 10, "center", 900); text("Chạm để chơi tiếp", G.W / 2, G.H * 0.42 + 44, fs(19), "#ffe9a8", INK, 5, "center", 700); }
  }

  // ---------- Phản ứng với sự kiện của luật ----------
  const doShake = (a) => { if (!reduce) shake = Math.max(shake, a); };
  function towerDucks() { const o = []; for (let i = 0; i < tow.length; i++) { const p = towerPos(i); o.push({ x: p[0], y: p[1], c: tow[i].c }); } for (const f of ups) { if (time < f.t) o.push({ x: f.x, y: f.y, c: f.c }); else { const q = flightAt(f); o.push({ x: q[0], y: q[1], c: f.c }); } } return o; }
  // Lần đứt dây đầu tiên trên máy này: nói rõ vì sao.
  const WHY = { charge: "Ngỗng lao trúng dây!", red: "Đụng ngỗng đỏ mặt!", inside: "Quây trúng ngỗng đỏ mặt!" };
  let busted = load("busted") === "1";
  function onEvent(e) {
    switch (e.k) {
      case "loop": {
        const [x, y] = centre(e.L), r = Math.sqrt(Q.area(e.L) / PI); snaps.push({ L: e.L, x, y, r, t: time, glow: GLOW[e.m] || "#fff3c4" }); if (snaps.length > 4) snaps.shift();
        ring(x, y, r * 1.5, 0.7, 0.9); ring(x, y, r * 1.05, 0.5, 0.7, "255,236,150"); splash(x, y, 7, 130, 130);
        e.D.forEach((d, i) => ups.push({ up: true, x: d.x, y: d.y, a: d._a == null ? 0 : d._a, c: duckCol(d), t: time + (reduce ? 0 : 0.07 + i * 0.035), dur: reduce ? 0.15 : 0.26 + Math.min(0.14, hyp(d.x - G.dog.x, d.y - G.dog.y) / 1500), arc: reduce ? 0 : 44 + (i % 3) * 9, i: tow.length + ups.length }));
        pops = pops.filter((p) => !p.cnt); pop(e.n + " con", x, y - r - 6, 21 + Math.min(9, e.n * 0.8), { c: "#fff0a0", dur: 0.75, rise: 12, cnt: true, dir: y - r < 74 ? 1 : -1 }); sfx.snap(e.m, e.n); buzz(12 + e.n); // vòng sau tới thì chữ của vòng trước nhường chỗ
        if (e.D.some((d) => d.gold)) { sfx.goldGet(); sparks(x, y, 14, GOLD); pop("+100", x, y + 26, 20, { c: GOLD, dir: 1 }); }
        if (e.goose) { buried.push({ x, y, t: time }); sfx.bury(); sparks(x, y, 22, GOLD); feathers(x, y, 8); ring(x, y, r * 2, 0.8, 1, "255,214,70"); doShake(4); pop("Úp sọt luôn ngỗng! +" + 200 * e.goose, x, y - 30, 21, { c: GOLD, dur: 1.4 }); }
        if (e.m > stepM) { stepM = e.m; if (e.m > 1) stepT = time; }
        if (e.n < C.STEP_N && G.stat.loops - G.stat.empty === 1) say("few", "Quây 3 con trở lên mới được nhân", 2.2); else if ((finger || keys.s) && e.n >= C.STEP_N) say("first", "Quây tiếp lên ×2, nhấc tay là về chuồng", played ? 1.6 : 2.8, !played);
        dv.happy = time; break;
      }
      case "empty": { const [x, y] = centre(e.L); snaps.push({ L: e.L, x, y, r: Math.sqrt(Q.area(e.L) / PI), t: time, glow: null }); ring(x, y, 20, 0.5, 0.5); for (let i = many(5); i--;) part("puff", x + rnd(-8, 8), y + rnd(-5, 5), { vz: 20, r: rnd(3, 6), max: 0.45 }); pop("Hụt!", x, y, 20, { dur: 0.6 }); sfx.empty(); break; }
      case "bank": {
        const L = towerDucks(), n = Math.min(14, L.length); tow = []; ups = []; for (let i = 0; i < n; i++) { const d = L[L.length - 1 - i]; homes.push({ x: d.x, y: d.y, a: 0, c: d.c, t: time + (reduce ? 0 : i * 0.045), dur: reduce ? 0.15 : 0.42, arc: reduce ? 0 : 46 + (i % 2) * 14, n: Math.floor((i + 1) * e.n / n) - Math.floor(i * e.n / n), k: i }); }
        home += e.n; if (!n) coopN = home; scoreFrom = shown; scoreT = time + (n ? 0.3 : 0); lateBank = !!e.late; stepM = 0; const [dx, dy] = doorXY();
        pop("+" + fmt(e.v), dx - 22, dy + 48, 22 + Math.min(12, e.v / 700), { c: GOLD, t: time + 0.3, dur: 1.3, rise: 14, dir: 1 }); if (e.m >= C.MULT_MAX) { pop("Hết sẩy!", G.dog.x, G.dog.y - 60, 36, { c: "#ffe14d", l: "#8f1010", dur: 1.2 }); sparks(G.dog.x, G.dog.y - 20, 20, GOLD); }
        if (e.add && G.end > lastEnd + 0.4) { addT = time; const p = sunPos(); pop("+" + Math.round(G.end - lastEnd) + " giây", p[0] + 30, YH + 24, 18, { c: "#fff6c9", dur: 1.2, rise: 6, dir: 1 }); sfx.sun(); } lastEnd = G.end; dv.happy = time; buzz(18); break;
      }
      case "bust": {
        const g = e.g, P = e.rope, big = e.lost > 0; dv.big = big; let b = 0, bd = 1e9; P.forEach((p, i) => { const d = g ? hyp(p.x - g.x, p.y - g.y) : 0; if (d < bd) { bd = d; b = i; } }); if (P.length > 2) cuts.push({ a: P.slice(0, b + 1), b: P.slice(b).reverse(), t: time }); if (cuts.length > 2) cuts.shift(); const at = P[b] || G.dog;
        ring(at.x, at.y, 40, 0.5, 1, "255,120,90"); splash(at.x, at.y, 8, 150, 150); if (big) { feathers(G.dog.x, G.dog.y - 20, 14); splash(G.dog.x, G.dog.y, 12, 170, 190); ring(G.dog.x, G.dog.y, 60, 0.7, 1); doShake(6); flashT = time; sfx.bust(); buzz(70); falls.push({ s: "−" + fmt(e.lost), x: G.dog.x + (g && g.x > G.dog.x ? -1 : 1) * (widthOf("−" + fmt(e.lost), fs(24)) / 2 + 26), y: G.dog.y + 6, t: time, r: rnd(-0.4, 0.4) }); biggestLost = Math.max(biggestLost, e.lost); } else sfx.snapRope();
        const gx = g ? g.x : at.x, gy = g ? g.y : at.y, why = busted ? "" : WHY[e.why] || "", low2 = gy < 112, y1 = low2 ? gy + 40 : gy - 62; // chữ nằm trên đầu con ngỗng (sát mép trên thì nằm dưới chân), không che nó
        if (why) { busted = true; save("busted", 1); pop(why, gx, y1, 17, { c: CREAM, l: "#a81f22", dur: 2.4, rise: 0, dir: low2 ? 1 : -1 }); $("toast").textContent = why; }
        pop("Đứt dây!", gx, y1 + (why ? (low2 ? 27 : -27) : 0), big ? 30 : 20, { c: "#ffd9d0", l: "#a81f22", dur: 1.1, rise: low2 ? -10 : 10, dir: low2 ? 1 : -1 }); if (g) { const v = gv.get(g.id); if (v) v.smug = big ? 1 : 0.5; } if (toast && toast.keep) toast = null; tow = []; ups = []; stepM = 0; dv.leanV = 0; dv.lean = 0; break;
      }
      case "nudge": splash(e.g.x, e.g.y, 5, 90, 90); sfx.nudge(); if (G.state !== "run") break; pop("!", e.g.x, e.g.y - 40, 20, { c: "#ffe9e4", l: RED, dur: 0.5 }); say("nudge", "Nó quạu rồi, né ra!"); break; // nhấc tay rồi thì nó chỉ nhảy né, không quạu
      case "long": if (time - longT > 10) { longT = time; told.long = false; say("long", "Dây hết cỡ rồi, quây nhỏ lại!", 2.2); } break;
      case "tell": sfx.honk(); break;
      case "charge": sfx.charge(); break;
      case "near": pop("Sát nút! +" + C.NEAR * e.n, G.dog.x, G.dog.y - 58, 22, { c: "#bff6ff", l: "#0f4a63", dur: 1.1 }); sfx.near(); sparks(G.dog.x, G.dog.y - 10, 10, "#d8fbff"); break;
      case "goose": sfx.honk(0.09); if (e.n === 1) say("goose", "Ngỗng kìa! Nó đỏ mặt là sắp lao đó", played ? 1.6 : 2.8, !played); break;
      case "gold": sfx.gold(); say("gold", "Vịt vàng, thêm 100!"); break;
      case "escort": say("escort", "Quây 6 con trở lên là úp được ngỗng", 2.2); break;
      case "finale": sfx.gong(); say("finale", "Chiều về! Điểm nhân đôi"); break;
      case "over": startEnding(); break;
    }
  }
  let lastEnd = C.SUN0, longT = -99;

  // ---------- Vòng lặp ----------
  function updateDog(dt) {
    const d = G.dog; if (dt <= 0) return; const vx = (d.x - dv.px) / dt, vy = (d.y - dv.py) / dt; dv.px = d.x; dv.py = d.y; const v = hyp(vx, vy), run = clamp(v / 260, 0, 1); dv.sp += (run - dv.sp) * Math.min(1, dt * 13);
    if (v > 25) dv.a += angD(dv.a, Math.atan2(vy, vx)) * Math.min(1, dt * 17); else if (idleT > 0.5 && !finger) dv.a += angD(dv.a, d.x < G.W / 2 ? 0.75 : PI - 0.75) * Math.min(1, dt * 4); // rảnh thì quay mặt ra cho người chơi thấy
    dv.ph += dt * (6 + Math.min(v, 640) * 0.043) * Math.max(dv.sp, 0.02); const sv = dv.vx + (vx - dv.vx) * Math.min(1, dt * 12), ax = clamp((sv - dv.vx) / dt, -2600, 2600) / 1000; dv.vx = sv; dv.leanV += (-60 * dv.lean - 6 * dv.leanV - 9 * ax) * dt; dv.lean = clamp(dv.lean + dv.leanV * dt, -1.4, 1.4);
    idleT = v > 25 || G.state !== "idle" ? 0 : idleT + dt; dv.blink -= dt; if (dv.blink < 0) dv.blink = rnd(1.6, 4.4);
    dv.step += v * dt; if (dv.step > 30 && v > 60) { dv.step = 0; const hv = tow.length >= 14 ? 3 : tow.length >= 8 ? 2 : 1; ring(d.x - cos(dv.a) * 8, d.y + 5, 13 + hv * 5, 0.55, 0.65); splash(d.x - cos(dv.a) * 9, d.y + 4, 1 + hv, 60 + hv * 22, 80 + hv * 25); }
  }
  let duckRip = 0;
  function updateFx(dt) {
    for (const p of parts) { if (!p.on) continue; p.t += dt; if (p.t >= p.max) { p.on = false; continue; } const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; p.vz = p.vz * (p.type === "feather" ? f : 1) - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt; if (p.z < 0) { p.z = 0; if (p.type === "drop") p.on = false; else { p.vz = 0; p.vr *= 0.9; } } }
    for (const q of rings) if (q.on && (q.t += dt) >= q.max) q.on = false;
    for (let i = ups.length - 1; i >= 0; i--) if (time >= ups[i].t + ups[i].dur) { tow.push({ c: ups[i].c, t: time }); sfx.hop(tow.length % 10); ups.splice(i, 1); }
    for (let i = homes.length - 1; i >= 0; i--) if (time >= homes[i].t + homes[i].dur) { coopN += homes[i].n; coopT = time; sfx.home(homes[i].k); homes.splice(i, 1); if (!homes.length) coopN = home; }
    snaps = snaps.filter((q) => time - q.t < 0.4); cuts = cuts.filter((q) => time - q.t < 0.42); pops = pops.filter((p) => time - p.t < p.dur); falls = falls.filter((f) => time - f.t < 1.25); buried = buried.filter((b) => time - b.t < 0.62);
    if ((duckRip -= dt) < 0) { duckRip = 0.4; const L = G.ducks; if (L.length && mode !== "over") { const d = L[(Math.random() * L.length) | 0]; ring(d.x, d.y + 4, 17, 0.9, 0.35); } }
    shake = Math.max(0, shake - dt * 27);
  }
  function targetP() { if (mode === "over" || mode === "ending") return 1; if (!G.started) return 0; if (G.finale) return 0.92 + 0.08 * clamp(1 - (G.end - G.t) / C.FINALE, 0, 1); return 0.84 * clamp(G.t / Math.max(1, G.end - C.FINALE), 0, 1); }
  function step() {
    const n = [keys.r - keys.l, keys.d - keys.u]; if (keys.on || n[0] || n[1] || keys.s) { G.key(n[0], n[1], !!keys.s); keys.on = !!(n[0] || n[1] || keys.s); }
    G.step(DT); if (G.ev.length) { const L = G.ev.splice(0); for (const e of L) onEvent(e); }
    if (G.state === "run") { if (G.ropeLen > tickLen + 40) { tickLen = G.ropeLen; sfx.tick(pv ? pv.n : 0); } else if (G.ropeLen < tickLen) tickLen = G.ropeLen; } else tickLen = 0;
    for (const o of G.geese) { const r = o.s === "patrol" && o.rage >= C.RED; if (r && !o._red) sfx.red(); o._red = r || o.s === "tell" || o.s === "charge"; }
  }
  function frame(now) {
    const raw = Math.max(0, (now - (last || now)) / 1000), dt = Math.min(0.05, raw); last = now;
    if (!paused) {
      time += dt;
      if (mode === "play") { acc += dt; let k = 0; while (acc >= DT && k++ < 5 && mode === "play") { acc -= DT; step(); } if (acc >= DT) acc = 0; }
      else if (mode === "ending") { endT += dt; for (const d of ends) { const u = clamp((endT - d.delay) / d.dur, 0, 1), e = u * u * (3 - 2 * u); d.x = lerp(d.x0, d.x1, e); d.y = lerp(d.y0, d.y1, e); d.fade = u > 0.86 ? Math.max(0, 1 - (u - 0.86) / 0.14) : 1; if (u >= 1 && !d.in2) { d.in2 = true; coopT = time; sfx.home(d.k % 8); } } const u = clamp(endT / 1.15, 0, 1); G.dog.x = lerp(endDog[0], doorXY()[0], u * u * (3 - 2 * u)); G.dog.y = lerp(endDog[1], 8, u * u * (3 - 2 * u)); if (endT >= 1.2) gameOver(); }
      else if (mode === "over" && $("again").disabled && time - overAt >= 0.35) { $("again").disabled = false; if (usedKeys && $("again").focus) $("again").focus({ preventScroll: true }); }
      const tp = targetP(); shownP += (tp - shownP) * (1 - Math.exp(-dt * 3.4)); if (Math.abs(tp - shownP) < 0.0004) shownP = tp; light = lightAt(shownP); const diff = Math.abs(shownP - layerP); if ((diff > 0.005 && time - layerT > (low ? 2 : 0.9)) || (diff > 0.025 && time - layerT > (low ? 2 : 0.09))) paintLayers();
      updateDog(dt); updateFx(dt); if (pv && pv.n !== lastCount) { if (pv.n > lastCount) { cntT = time; sfx.tick(pv.n + 2); } lastCount = pv.n; } else if (!pv) lastCount = 0; const left = Math.ceil(G.end - G.t); if (mode === "play" && G.finale && left <= 3 && left < beat3) { beat3 = left; sfx.beep(left - 1); }
      music(); watch(raw);
    }
    render(paused ? 0 : dt); hud(); requestAnimationFrame(frame);
  }
  function watch(raw) { // máy yếu: khung hình trung bình quá 22 ms suốt một giây thì giảm nét, bớt hạt
    if (low || mode !== "play" || raw > 0.25) return; slowT += raw; frames++; if (slowT < 1) return; if (slowT / frames > 0.022) { if (++frameSum >= 2) { low = true; resize(); } } else frameSum = 0; slowT = 0; frames = 0;
  }

  // ---------- Bảng số và nút ----------
  function hud(force) {
    const u = clamp((time - scoreT) / 0.4, 0, 1); shown = mode === "ready" ? 0 : u >= 1 || reduce ? (time >= scoreT ? G.score : shown) : time < scoreT ? shown : lerp(scoreFrom, G.score, easeOut(u)); const v = Math.round(shown), up = u > 0 && u < 1 && v > 0, key = v + "|" + up + "|" + best; if (!force && key === hudKey) return; hudKey = key;
    $("score").textContent = fmt(v); $("score").className = up ? "pop" : ""; $("best").textContent = fmt(Math.max(best, v));
  }
  function showButtons() {
    $("mute").setAttribute("data-off", muted ? "1" : "0"); $("mute").setAttribute("aria-label", muted ? "Bật âm" : "Tắt âm");
    $("pause").setAttribute("data-off", paused ? "1" : "0"); $("pause").setAttribute("aria-label", paused ? "Chơi tiếp" : "Tạm dừng"); $("pause").disabled = mode !== "play";
    $("motion").textContent = "Giảm chuyển động: " + (reduce ? "bật" : "tắt"); $("motion").hidden = !(mode === "ready" || paused);
  }

  // ---------- Bắt đầu, tạm dừng, kết thúc ----------
  function newGame() {
    const [W, H] = land ? C.LANDSCAPE : C.PORTRAIT; G = new Q.Game({ seed: Date.now() >>> 0, W, H }); hatNow = hatDay(new Date());
    tow = []; ups = []; homes = []; snaps = []; cuts = []; pops = []; falls = []; buried = []; ends = []; gv.clear(); for (const p of parts) p.on = false; for (const q of rings) q.on = false; toast = nextToast = null; told = {}; finger = null; pid = null; pv = null; acc = 0; shake = 0;
    stepT = coopT = addT = flashT = scoreT = -9; stepM = coopN = home = shown = scoreFrom = biggestLost = lastCount = tickLen = endT = 0; lateBank = false; beat3 = 9; lastEnd = C.SUN0; longT = -99; shownP = 0; light = lightAt(0); Object.assign(dv, { a: -PI / 2 + 1.2, sp: 0, vx: 0, px: G.dog.x, py: G.dog.y, lean: 0, leanV: 0, big: false }); idleT = 1; keys.l = keys.r = keys.u = keys.d = keys.s = 0; keys.on = false;
  }
  function start() { // từ màn chờ thì chơi luôn bầy đang thấy; từ thẻ kết thúc thì sang ván mới, hạt giống mới
    if (mode === "over") { G = null; mode = "play"; resize(); } mode = "play"; paused = false; startT = time; beatAt = 0; beatN = 0; $("over").hidden = true; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); showButtons(); hud(true); if (!muted) { try { ac(); } catch (e) { /* bỏ qua */ } } sfx.start(); dv.bark = time;
  }
  let endDog = [0, 0];
  function startEnding() {
    mode = "ending"; endT = 0; finger = null; pid = null; endDog = [G.dog.x, G.dog.y]; const [dx] = doorXY(); G.geese.forEach((o) => { o.s = "patrol"; o.rage = 0; o.hop = 0; });
    ends = G.ducks.map((d, i) => ({ x: d.x, y: d.y, x0: d.x, y0: d.y, x1: dx, y1: 4, delay: (i % 9) * 0.03, dur: 0.6 + Math.min(0.3, hyp(d.x - dx, d.y) / 1600), _a: Math.atan2(-d.y, dx - d.x), _c: duckCol(d), id: d.id, i: d.i, f: d.f, gold: d.gold, vx: dx - d.x, vy: -d.y, k: i })); sfx.over(); showButtons();
  }
  const RANK_AT = [2500, 6000, 10000, 16000], RANKS = ["Chó mới tập chăn vịt.", "Lùa vịt cũng có nghề.", "Cả xóm gửi vịt cho mà lùa.", "Ngỗng thấy mặt là né.", "Trùm chăn vịt miền Tây."]; // theo cú gom to nhất ván
  function rank(b) { return RANKS[RANK_AT.filter((v) => b >= v).length]; }
  function nearMiss(old) {
    const S = G.stat; if (old && G.score < old && G.score >= old * 0.7) return "Còn " + fmt(old - G.score) + " điểm nữa là phá kỷ lục."; if (biggestLost > S.bestBank) return "Hồi nãy rớt mất " + fmt(biggestLost) + " điểm, tiếc hùi hụi."; return S.bestM >= 3 && S.bestM < C.MULT_MAX ? "Thêm một vòng nữa là lên ×" + (S.bestM + 1) + "." : "";
  }
  function gameOver() {
    mode = "over"; overAt = time; ends = []; coopN = home; const old = best, S = G.stat, rec = G.score > best; if (rec) { best = G.score; save("best", best); } if (S.bestBank > bestBankEver) { bestBankEver = S.bestBank; save("bestBank", bestBankEver); } if (!played) { played = true; save("played", 1); }
    $("over-dare").textContent = home ? "Chó cỏ nhà tui quây " + fmt(home) + " con vịt, gom một phát " + fmt(S.bestBank) + " điểm. Dám giữ tay hơn không?" : "Vịt nó cười chó cỏ nhà tui rồi. Bạn ngon thì thử coi."; $("over-late").textContent = lateBank ? "Về không kịp, mớ vịt trên lưng chỉ tính ×1" : "";
    $("over-stats").textContent = home ? fmt(home) + " con vịt · nhân cao nhất ×" + S.bestM + " · gom to nhất " + fmt(S.bestBank) + " điểm" : ""; $("over-trophy").textContent = G.bestLoop ? "Mẻ to nhất: " + S.bestLoop + " con" : ""; $("over-rank").textContent = rank(S.bestBank); $("over-near").textContent = nearMiss(old);
    $("over-best").textContent = rec ? "Kỷ lục mới!" : best ? "Kỷ lục: " + fmt(best) : ""; $("over-best").className = rec ? "best record" : "best"; $("again").disabled = true; $("over").hidden = false; drawTrophy(); if (rec) sfx.record(); shown = G.score; showButtons(); hud(true);
  }
  function drawTrophy() { // cái vòng to nhất ván, vẽ lại đúng hình tay người chơi
    const c = $("trophy"), q = Math.min(2, window.devicePixelRatio || 1) * 1.25, g = c.getContext("2d"), w = 220, h = 120; c.width = w * q; c.height = h * q; g.setTransform(q, 0, 0, q, 0, 0); let gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#bfe9e4"); gr.addColorStop(1, "#54b3b4"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1.4; g.lineCap = "round"; g.beginPath(); for (let i = 0; i < 16; i++) { const x = 8 + hash(i + 3) * 200, y = 8 + hash(i + 23) * 106, k = 5 + hash(i) * 6; g.moveTo(x - k, y); g.quadraticCurveTo(x - k / 2, y - 2.6, x, y); g.quadraticCurveTo(x + k / 2, y + 2.2, x + k, y); } g.stroke();
    const B = G.bestLoop; if (!B) { g.save(); g.translate(110, 86); drawDog(g, 0.7, 1.9, { ph: 0, sp: 0, heavy: 0, wag: 0.5, tongue: 0.6, sit: 1 }); g.restore(); return; }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of B.L.concat(B.D)) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y - 6); y1 = Math.max(y1, p.y); } const k = Math.min((w - 36) / (x1 - x0), (h - 30) / (y1 - y0), 1.5), X = (x) => w / 2 + (x - (x0 + x1) / 2) * k, Y = (y) => h / 2 + 5 + (y - (y0 + y1) / 2) * k;
    const path = () => { g.beginPath(); B.L.forEach((p, i) => (i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y)))); g.closePath(); }; g.lineJoin = "round"; path(); g.fillStyle = "rgba(255,220,90,.5)"; g.fill(); path(); g.strokeStyle = ROPE_D; g.lineWidth = 6; g.stroke(); g.strokeStyle = ROPE; g.lineWidth = 3.8; g.stroke();
    B.D.slice().sort((a, b) => a.y - b.y).forEach((d, i) => { g.save(); g.translate(X(d.x), Y(d.y) + 4 * k); drawDuck(g, hash(i + 4) * TAU, d.gold ? 3 : [0, 1, 0, 2][i % 4], i % 2, clamp(k, 0.5, 1.15)); g.restore(); });
  }
  function letGo() { if (finger) { finger = null; G.up(); } pid = null; keys.l = keys.r = keys.u = keys.d = keys.s = 0; if (keys.on) { G.key(0, 0, false); } }
  function pause() { if (mode !== "play" || paused) return; letGo(); paused = true; showButtons(); $("toast").textContent = "Nghỉ tay chút. Chạm để chơi tiếp."; if (audio && audio.suspend) { try { audio.suspend(); } catch (e) { /* bỏ qua */ } } }
  function resume() { if (!paused) return; paused = false; $("toast").textContent = ""; last = 0; acc = 0; beatAt = 0; showButtons(); if (!muted) { try { ac(); } catch (e) { /* bỏ qua */ } } }

  // ---------- Thao tác ----------
  function toField(e) { const r = canvas.getBoundingClientRect(); return { x: clamp((e.clientX - r.left - ox) / s, 0, G.W), y: clamp((e.clientY - r.top - oy) / s, 0, G.H) }; }
  canvas.addEventListener("pointerdown", (e) => {
    usedKeys = false; if (e.button > 0) return; if (e.preventDefault) e.preventDefault(); if (paused) { resume(); return; } // chạm này chỉ để chơi tiếp, chưa phải nét vẽ
    if (mode === "ready") start(); if (mode !== "play" || pid !== null) return; // ngón thứ hai: bỏ qua tới khi ngón đầu nhấc lên
    pid = e.pointerId; try { canvas.setPointerCapture(pid); } catch (err) { /* bỏ qua */ } if (!muted) { try { ac(); } catch (err) { /* bỏ qua */ } } finger = toField(e); if (keys.on) { G.key(0, 0, false); keys.on = false; } G.down(finger.x, finger.y); drawn = 0;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (pid === null || e.pointerId !== pid || mode !== "play") return; let L = null; try { L = e.getCoalescedEvents && e.getCoalescedEvents(); } catch (err) { /* bỏ qua */ } if (!L || !L.length) L = [e]; for (const q of L) { const f = toField(q); drawn += hyp(f.x - finger.x, f.y - finger.y); finger = f; G.move(f.x, f.y); }
  });
  let drawn = 0; // chiều dài nét đang vẽ; chạm suông thì chó chạy lại sủa một tiếng
  const lift = (e) => { if (e.type !== "pointercancel") unlock(); if (pid === null || e.pointerId !== pid) return; pid = null; if (!finger) return; finger = null; if (mode !== "play") return; G.up(); if (drawn < 12 && !G.base) { dv.bark = time; sfx.bark(); } };
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(t, lift);
  for (const t of ["pointerup", "touchend", "click"]) document.addEventListener(t, unlock);
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  const MAP = { arrowleft: "l", a: "l", keya: "l", arrowright: "r", d: "r", keyd: "r", arrowup: "u", w: "u", keyw: "u", arrowdown: "d", s: "d", keys: "d", " ": "s", spacebar: "s", space: "s" };
  const keyOf = (e) => MAP[String(e.code || "").toLowerCase()] || MAP[String(e.key || "").toLowerCase()], is = (e, c) => String(e.key || "").toLowerCase() === c || String(e.code || "").toLowerCase() === "key" + c;
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const q = keyOf(e), enter = e.key === "Enter", tag = e.target && e.target.tagName; usedKeys = true;
    if (is(e, "m")) { if (!e.repeat) toggleMute(); return; } if (is(e, "p") || e.key === "Escape") { if (!e.repeat) { if (paused) resume(); else pause(); } return; }
    if ((tag === "BUTTON" || tag === "A") && (q === "s" || enter)) return; // để nút tự xử lý
    if (!q && !enter) return; e.preventDefault(); if (paused) { if (!e.repeat && (q === "s" || enter)) resume(); return; }
    if (mode === "over") { if (!e.repeat && (q === "s" || enter) && !$("again").disabled) start(); return; }
    if (mode === "ready" && !e.repeat) start(); if (mode !== "play" || !q || e.repeat || finger) return; keys[q] = 1; keys.on = true;
  });
  document.addEventListener("keyup", (e) => { const q = keyOf(e); if (q) keys[q] = 0; });
  function toggleMute() { muted = !muted; save("mute", muted ? "1" : "0"); showButtons(); if (!muted) tone(880, 0.08, "triangle", 0.1); }
  const unfocus = (e) => { if (e && e.detail > 0 && e.currentTarget && e.currentTarget.blur) e.currentTarget.blur(); };
  $("mute").addEventListener("click", (e) => { toggleMute(); unfocus(e); });
  $("pause").addEventListener("click", (e) => { if (paused) resume(); else pause(); unfocus(e); });
  $("motion").addEventListener("click", (e) => { reduce = !reduce; save("motion", reduce ? "1" : "0"); shake = 0; showButtons(); unfocus(e); });
  $("again").addEventListener("click", () => { if (mode === "over" && !$("again").disabled) start(); });
  window.addEventListener("blur", () => { letGo(); if (G.started) pause(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { letGo(); if (G.started) pause(); } });
  window.addEventListener("resize", () => resize(true));

  resize();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => { const r = canvas.getBoundingClientRect(); if (Math.abs(r.width - W0) > 0.5 || Math.abs(r.height - H0) > 0.5) resize(true); }).observe(canvas);
  showButtons(); hud(true); requestAnimationFrame(frame);
  // Cổng chỉ đọc cho kiểm thử giao diện và dựng ảnh thử.
  window.QuayVitUI = { state: () => G, mode: () => mode, paused: () => paused, reduced: () => reduce, muted: () => muted, low: () => low, finger: () => finger, view: () => ({ s, ox, oy, land, bounds }), toast: () => (toast ? toast.s : ""), pops: () => pops.map((p) => p.s), boxes: () => boxes, tower: () => tow.length + ups.length, home: () => home, p: () => shownP, hat: () => hatNow, hatDay, particles: () => parts.filter((p) => p.on).length, rings: () => rings.filter((p) => p.on).length, limits: [PMAX, RMAX], fmt, drawDog, drawGoose, drawDuck };
})();

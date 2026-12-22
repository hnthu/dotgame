"use strict";
// Dê Húc Niêu: vẽ canvas, hạt, âm thanh và thao tác. Luật chơi nằm ở game.js.
(function () {
  const R = window.DeHuc, C = R.C, DT = C.DT, PI = Math.PI, TAU = PI * 2;
  const $ = (id) => document.getElementById(id);
  const canvas = $("stage");
  const ctx = canvas.getContext("2d");
  const KEY = "dotgame:de-huc-nieu:";
  const load = (k) => { try { return localStorage.getItem(KEY + k); } catch (e) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(KEY + k, String(v)); } catch (e) { /* máy chặn lưu thì thôi */ } };
  const sysReduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  let reduce = sysReduce || load("motion") === "1";
  let muted = load("mute") === "1";
  let best = parseInt(load("best"), 10) || 0;

  // ---------- Bảng màu trưa nắng ----------
  const INK = "#3b1a10", PAPER = "#fff6df", MAI = "#ffc928", TEAL = "#4fb7a8", TEAL_D = "#2f958a", TEAL_L = "#8ed8ca";
  const SHADE = "rgba(112,44,16,.34)", FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  const SHARD = { nieu: ["#a8431f", "#cf6b39", "#7d2f16"], hu: ["#2f8f9a", "#7fd0cf", "#154a56"], giay: ["#ef4f7a", "#ffc928", "#2fa595", "#fff6df"], lu: ["#6f4a3a", "#96705a", "#4d3228"] };

  // Bốn màu nắng trong một ván: trưa, chiều vàng, hoàng hôn, chạng vạng. mul nhân lên nền (trên, dưới), wash phủ mỏng lên nền, wall phủ thêm lên tường hai bên,
  // over phủ rất nhẹ lên cả niêu, sh là bóng đổ: lệch ngang, lệch dọc, dài, dẹt, màu, độ đậm. Nắng càng xế bóng càng dài.
  const SKY = [
    { sh: [0.32, 0.62, 1.02, 0.6, 112, 44, 16, 0.34], over: [255, 200, 90, 0] },
    { mul: ["#fff4cc", "#ffe08c"], wash: "rgba(255,206,90,.14)", wall: "rgba(255,222,140,.24)", beam: "rgba(255,248,196,.3)", sh: [0.7, 0.56, 1.3, 0.52, 122, 52, 8, 0.36], over: [255, 190, 50, 0.05] },
    { mul: ["#ffc4d8", "#ffc6b2"], wash: "rgba(255,158,196,.3)", wall: "rgba(236,120,176,.3)", beam: "rgba(255,226,190,.26)", sh: [1.05, 0.5, 1.6, 0.44, 112, 26, 52, 0.36], over: [255, 90, 130, 0.05] },
    { mul: ["#b4b0f6", "#ccb2f0"], wash: "rgba(172,166,246,.36)", sh: [0.2, 0.62, 1.16, 0.62, 44, 28, 92, 0.36], over: [80, 70, 190, 0.07] },
  ];

  // ---------- Trạng thái ----------
  let W = 360, H = 590, dpr = 1, k = 1, ox = 0, oy = 0, land = false;
  let G = new R.Game(7), mode = "title", paused = false;   // mode: title, play, dying, over
  let last = 0, time = 0, acc = 0, slow = 1, freeze = 0, freezeUsed = 0, shake = 0, zoomT = 0, zoomX = 180, zoomY = 300;
  let press = null, kb = { on: false, a: -PI / 2, l: false, r: false, t: 0 };
  let aim = null;                       // { a, hit, path, ready } của khung hình này
  let bg = null, fg = null, warm = null, lit = {};
  let slowUsed = 0;                     // số giây đã làm chậm; thả tay thì hồi dần, không về 0 ngay
  let sun = SKY[0].sh, tired = -9, firstHit = null, warnT = -9, flies = [], popT = -9, goatSun = null;
  const sprites = {};
  const face = { a: PI / 2, squash: 0, dizzy: 0, proud: 0, glow: 0, blink: 2, run: 0, puff: 0, flash: 0, look: 0.6, grow: 0 };
  let chainFx = { n: 0, t: -9, end: -9 }, callout = null, banner = null, hint = null, seen = {};
  let bend = { x: 180, t: -9, amp: 0 }, jolt = -9, bars = 5, snapT = -9;
  let deadT = 0, overAt = -1, overTimer = 0, toastTimer = 0, hudKey = "", drumT = 0, drumN = 0;

  // ---------- Hạt: mảnh sành (tối đa 90, nằm lại trên gạch) và hạt nhẹ (tối đa 130) ----------
  const SHARDS = 90, BITS = 130;
  const shards = [], bits = [], rings = [];
  for (let i = 0; i < SHARDS; i++) shards.push({ on: false });
  for (let i = 0; i < BITS; i++) bits.push({ on: false });
  let shardCur = 0, bitCur = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function shard(x, y, k2, vx, vy) {
    const s = shards[shardCur]; shardCur = (shardCur + 1) % (reduce ? 27 : SHARDS);
    const a = rnd(0, TAU), v = rnd(60, 230), L = SHARD[k2];
    Object.assign(s, { on: true, x, y, z: rnd(4, 14), vx: Math.cos(a) * v + vx * 0.3, vy: Math.sin(a) * v * 0.8 + vy * 0.3, vz: rnd(80, 250), rot: a, vr: rnd(-14, 14),
      s: rnd(4.4, 8.8) * (k2 === "lu" ? 1.5 : k2 === "hu" ? 1.2 : 1), c: L[(Math.random() * L.length) | 0], cv: rnd(0.25, 0.6), life: 3, down: false });
  }
  function bit(type, x, y, o) {
    const p = bits[bitCur]; bitCur = (bitCur + 1) % (reduce ? 40 : BITS);
    Object.assign(p, { on: true, type, x, y, vx: 0, vy: 0, g: 0, drag: 3, life: 0, max: 0.5, s: 4, c: "#f6dcb0", rot: rnd(0, TAU), vr: 0 }, o);
  }
  const many = (n) => (reduce ? Math.ceil(n * 0.3) : n);
  function dust(x, y, n, a, spread, v) {
    for (let i = many(n); i--;) { const b = a + rnd(-spread, spread), u = v * rnd(0.4, 1.1); bit("dust", x + rnd(-6, 6), y + rnd(-3, 5), { vx: Math.cos(b) * u, vy: Math.sin(b) * u, s: rnd(3, 7), max: rnd(0.3, 0.6), drag: 4 }); }
  }
  function ring(x, y, r, c, dur, w) { if (rings.length > 11) rings.shift(); rings.push({ x, y, r, c, t: 0, dur: dur || 0.35, w: w || 5 }); }

  // ---------- Âm thanh tự tổng hợp ----------
  let audio = null, noiseBuf = null;
  const PENTA = [0, 2, 4, 7, 9];
  function ac() {
    if (!audio) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; audio = new A(); }
    if (audio.state === "suspended" && audio.resume) audio.resume();
    return audio;
  }
  function tone(f, dur, type, vol, to, delay) {
    if (muted) return;
    try {
      const a = ac(); if (!a) return;
      const t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.03);
    } catch (e) { /* không có tiếng vẫn chơi được */ }
  }
  function noise(dur, vol, f, q, delay) {
    if (muted) return;
    try {
      const a = ac(); if (!a) return;
      if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + (delay || 0);
      s.buffer = noiseBuf; b.type = "bandpass"; b.frequency.value = f; b.Q.value = q || 1;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(b).connect(g).connect(a.destination); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02);
    } catch (e) { /* bỏ qua */ }
  }
  function bleat(f, dur, vol, delay) { // tiếng dê: răng cưa rung nhanh, đi qua bộ lọc cho ra giọng mũi
    if (muted) return;
    try {
      const a = ac(); if (!a) return;
      const t = a.currentTime + (delay || 0), o = a.createOscillator(), l = a.createOscillator(), lg = a.createGain(), b = a.createBiquadFilter(), g = a.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.82, t + dur);
      l.type = "square"; l.frequency.value = 17; lg.gain.value = f * 0.07; l.connect(lg).connect(o.frequency);
      b.type = "bandpass"; b.frequency.value = 1150; b.Q.value = 1.6;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(b).connect(g).connect(a.destination); o.start(t); l.start(t); o.stop(t + dur + 0.05); l.stop(t + dur + 0.05);
    } catch (e) { /* bỏ qua */ }
  }
  const sfx = {
    launch() { noise(0.18, 0.12, 700, 0.8); tone(190, 0.14, "sine", 0.08, 420); },
    hit(k2) { if (k2 === "lu") { tone(92, 0.7, "sine", 0.32, 70); tone(231, 0.4, "triangle", 0.09, 215); noise(0.1, 0.2, 260, 1); } else { tone(k2 === "hu" ? 130 : 170, 0.12, "triangle", 0.2, 60); noise(0.05, 0.22, k2 === "hu" ? 900 : 1500, 1.2); } },
    clink(n, k2) { // mỗi niêu trong chuỗi cao hơn một nốt ngũ cung
      const i = Math.min(n - 1, 16), f = 392 * Math.pow(2, (PENTA[i % 5] + 12 * Math.floor(i / 5)) / 12);
      tone(f, 0.22, "triangle", 0.12); tone(f * 2.76, 0.1, "sine", 0.05); noise(0.09, 0.17, 2600 + i * 120, 1.5);
      if (k2 === "giay") { noise(0.3, 0.3, 500, 0.6); tone(150, 0.25, "sine", 0.25, 45); }
      if (k2 === "lu") { noise(0.6, 0.28, 900, 0.5); tone(80, 0.5, "sine", 0.3, 45); noise(0.5, 0.12, 2500, 0.8, 0.1); }
    },
    perfect() { tone(1568, 0.14, "triangle", 0.07); tone(2349, 0.22, "sine", 0.06, null, 0.05); },
    crack() { noise(0.07, 0.2, 1900, 3); },
    leak() { tone(150, 0.3, "sine", 0.3, 55); tone(300, 0.28, "sawtooth", 0.05, 120); noise(0.14, 0.2, 700, 1); },
    bell() { [[587, 1.6, 0.1], [1174, 1.1, 0.045], [1621, 0.7, 0.028], [2434, 0.4, 0.014]].forEach((q) => tone(q[0], q[1], "sine", q[2])); }, // chuông nhỏ lúc nắng đổi màu
    rattle() { for (let i = 0; i < 9; i++) { tone(250 + (i % 3) * 70, 0.06, "triangle", 0.03 + i * 0.008, 180, i * 0.14); noise(0.04, 0.03 + i * 0.01, 1500, 2, i * 0.14); } },
    rain() { noise(0.45, 0.16, 700, 0.6); [0, 1, 2, 3, 4].forEach((i) => tone(330 - i * 28, 0.1, "triangle", 0.09, 140, i * 0.05)); },
    bonus() { tone(1047, 0.1, "triangle", 0.07); tone(1568, 0.2, "triangle", 0.07, null, 0.06); },
    heal() { [0, 1, 2].forEach((i) => tone(523 * Math.pow(1.26, i), 0.14, "triangle", 0.09, null, i * 0.06)); },
    breath() { noise(0.12, 0.035, 1500, 1); },
    empty() { noise(0.1, 0.06, 900, 1); noise(0.1, 0.05, 700, 1, 0.14); },
    frenzy() { bleat(440, 0.55, 0.2); tone(70, 0.5, "sine", 0.35, 40); [0, 1, 2, 3].forEach((i) => tone(392 * Math.pow(1.335, i), 0.16, "triangle", 0.07, null, i * 0.07)); },
    drum(n) { if (n % 4 === 3) { noise(0.06, 0.09, 1800, 1); } else tone(n % 4 === 0 ? 110 : 150, 0.16, "sine", 0.2, 55); },
    start() { bleat(360, 0.42, 0.14); },
    over() { bleat(300, 0.8, 0.16, 0.15); tone(196, 0.5, "triangle", 0.08, 98, 0.2); },
    record() { [0, 1, 2, 3].forEach((i) => tone(523 * Math.pow(1.26, i), 0.16, "triangle", 0.08, null, 0.6 + i * 0.09)); },
  };

  // ---------- Kích thước và lớp vẽ sẵn ----------
  function makeCanvas(w, h) { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function resize() {
    const r = canvas.getBoundingClientRect();
    W = r.width || 360; H = r.height || 590;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    land = H < 480 && W > H;
    // Màn ngang thấp: chỉ hiện sân tới y = 600. Còn lại hiện đủ 360 × 640, phần cao dư chia 40% trên, 60% dưới cho ngón cái.
    k = Math.min(W / C.W, H / (land ? 600 : C.H));
    ox = (W - C.W * k) / 2;
    oy = land ? 0 : (H - C.H * k) * 0.4;
    buildLayers();
  }
  const PAD = 14; // lớp nền vẽ dư mỗi bên để lúc rung không hở mép
  function layer(draw) {
    const c = makeCanvas((W + PAD * 2) * dpr, (H + PAD * 2) * dpr), g = c.getContext("2d");
    g.scale(dpr, dpr); g.translate(PAD + ox, PAD + oy); g.scale(k, k);
    draw(g, -(ox + PAD) / k, -(oy + PAD) / k, (W - ox + PAD) / k, (H - oy + PAD) / k);
    return c;
  }
  function buildLayers() {
    bg = layer(drawYard); fg = layer(drawAwning); lit = {};
    warm = makeCanvas(64, 64);
    const g = warm.getContext("2d"), w = g.createRadialGradient(32, 32, 21, 32, 32, 46);
    w.addColorStop(0, "rgba(255,120,20,0)"); w.addColorStop(1, "rgba(255,84,10,.28)");
    g.fillStyle = w; g.fillRect(0, 0, 64, 64);
    const sk = k * dpr;
    for (const [name, kind, st] of [["nieu", "nieu", 0], ["hu0", "hu", 0], ["hu1", "hu", 1], ["giay", "giay", 0], ["lu0", "lu", 0], ["lu1", "lu", 1], ["lu2", "lu", 2]]) {
      const e = C.POT[kind].r * 1.5 + 6, c = makeCanvas(e * 2 * sk, e * 2 * sk), q = c.getContext("2d");
      q.scale(sk, sk); q.translate(e, e); q.lineJoin = q.lineCap = "round";
      POT[kind](q, st);
      sprites[name] = { c, e };
    }
  }
  // Nền và mái bạt nhuộm theo màu nắng. Chỉ giữ màu đang dùng và màu đang chuyển tới.
  function litLayer(n) {
    if (!n) return { bg, fg };
    if (lit[n]) return lit[n];
    for (const q of Object.keys(lit)) if (+q < n - 1) delete lit[q];
    const L = SKY[n], dye = (src, yard) => {
      const c = makeCanvas(src.width, src.height), g = c.getContext("2d"), w = src.width, h = src.height, m = g.createLinearGradient(w * 0.6, 0, w * 0.4, h);
      m.addColorStop(0, L.mul[0]); m.addColorStop(1, L.mul[1]);
      g.drawImage(src, 0, 0); g.globalCompositeOperation = "multiply"; g.fillStyle = m; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "source-over"; g.fillStyle = L.wash; g.fillRect(0, 0, w, h);
      if (yard && L.beam) { // vệt nắng xiên
        const f = k * dpr, x0 = (PAD + ox) * dpr, y0 = (PAD + oy) * dpr;
        g.fillStyle = L.wall; g.fillRect(0, 0, x0, h); g.fillRect(x0 + C.W * f, 0, w - x0 - C.W * f, h);
        g.fillStyle = L.beam;
        g.save(); g.beginPath(); g.rect(x0, 0, C.W * f, h); g.clip();
        for (const [a, b] of [[40, 62], [128, 26], [250, 74], [352, 30]]) { g.beginPath(); g.moveTo(x0 + (a + 150) * f, y0); g.lineTo(x0 + (a + 150 + b) * f, y0); g.lineTo(x0 + (a - 130 + b) * f, y0 + C.FENCE * f); g.lineTo(x0 + (a - 130) * f, y0 + C.FENCE * f); g.closePath(); g.fill(); }
        g.restore();
      }
      if (!yard) { g.globalCompositeOperation = "destination-in"; g.drawImage(src, 0, 0); }
      return c;
    };
    return (lit[n] = { bg: dye(bg, true), fg: dye(fg, false) });
  }
  const skyN = () => (mode === "title" ? 0 : G.light), skyU = () => { const n = skyN(); return n ? Math.max(0, Math.min(1, (G.t - C.LIGHT[n - 1]) / C.LIGHT_T)) : 1; };
  function drawLit(which, dx) {
    const n = skyN(), u = skyU();
    ctx.drawImage(litLayer(u < 1 ? n - 1 : n)[which], -PAD + dx, -PAD, W + PAD * 2, H + PAD * 2);
    if (u < 1 && u > 0) { ctx.globalAlpha = u; ctx.drawImage(litLayer(n)[which], -PAD + dx, -PAD, W + PAD * 2, H + PAD * 2); ctx.globalAlpha = 1; }
  }
  const mix = (key) => { const n = skyN(), u = skyU(), b = SKY[n][key], a = n ? SKY[n - 1][key] : b; return b.map((v, i) => a[i] + (v - a[i]) * u); };
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  function drawYard(g, x0, y0, x1, y1) {
    g.fillStyle = TEAL; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    // gạch tàu bạc nắng, lát chéo: nhìn ra ngay là mặt sân chứ không phải bức tường
    g.fillStyle = "#f3c48d"; g.fillRect(0, y0, C.W, y1 - y0);
    g.save(); g.beginPath(); g.rect(0, y0, C.W, y1 - y0); g.clip();
    const S = 60, tones = ["#eaa673", "#e79e6b", "#edac7b", "#e59a66", "#ecaa78"];
    for (let r = Math.floor(y0 / 24) - 2; r * 24 < y1 + 48; r++) for (let c = -1; c < 8; c++) {
      const h = hash(r * 17 + c * 3.7), x = c * S + (r & 1 ? S / 2 : 0), y = r * 24, a = S / 2 - 1.3, b = 24 - 1.1;
      g.fillStyle = tones[(h * 5) | 0]; g.beginPath(); g.moveTo(x - a, y); g.lineTo(x, y - b); g.lineTo(x + a, y); g.lineTo(x, y + b); g.closePath(); g.fill();
      g.strokeStyle = "rgba(255,238,200,.4)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - a + 1, y); g.lineTo(x, y - b + 1); g.lineTo(x + a - 1, y); g.stroke();
      if (h > 0.86) { g.strokeStyle = "rgba(150,66,28,.25)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - 9, y - 6); g.lineTo(x - 1, y + 1); g.lineTo(x - 3, y + 9); g.stroke(); }
    }
    g.restore();
    // bóng lá cây in xuống sân, cứng và ngắn vì đang trưa
    g.fillStyle = "rgba(134,58,24,.13)";
    for (let i = 0; i < 34; i++) { const t = i < 20, x = (t ? 300 : 26) + (hash(i) - 0.5) * (t ? 170 : 110), y = (t ? 120 : 400) + (hash(i + 60) - 0.5) * 130; if (x < 0 || x > C.W) continue; g.beginPath(); g.ellipse(x, y, 11, 5, hash(i + 9) * 3.1, 0, TAU); g.fill(); }
    // thềm sau rào: vôi vàng nhạt, chỗ để ngón cái và chữ nhắc
    g.fillStyle = "#fbe6b4"; g.fillRect(0, 588, C.W, y1 - 588);
    g.fillStyle = "#f1cf8c"; for (let i = 0; i < 26; i++) g.fillRect(hash(i + 3) * 350, 594 + hash(i + 40) * (y1 - 598), 5, 2);
    g.fillStyle = INK; g.fillRect(0, 586.5, C.W, 2.5);
    // tường vôi xanh hai bên, bóng tường đổ sang phải
    g.fillStyle = "rgba(112,44,16,.22)"; g.fillRect(0, y0, 7, 586 - y0);
    for (const s of [-1, 1]) {
      const e = s < 0 ? 0 : C.W;
      if (ox / k > 3) { g.fillStyle = TEAL_L; g.fillRect(s < 0 ? -9 : e, y0, 9, y1 - y0); g.fillStyle = INK; g.fillRect(s < 0 ? -11 : e + 9, y0, 2.2, y1 - y0); }
      g.fillStyle = INK; g.fillRect(e - 1.2, y0, 2.4, y1 - y0);
    }
    g.fillStyle = "rgba(255,255,255,.13)"; // vôi loang
    for (let i = 0; i < 40; i++) { const x = x0 + hash(i + 80) * (x1 - x0), y = y0 + hash(i + 120) * (y1 - y0), w = 14 + hash(i) * 40; if (x + w > -14 && x < C.W + 14) continue; g.fillRect(x, y, w, 3 + hash(i + 5) * 5); }
    // cửa sổ lá sách và chậu mai: đứng yên ngoài sân
    const side = ox / k;
    if (side > 70) for (const a of [x0, C.W + 11.2]) { // chân tường: nền xi măng cho chậu mai đứng
      const w = side - 11.2 + PAD / k, y = land ? 548 : 588; g.fillStyle = "#e8d3a2"; g.fillRect(a, y, w, y1 - y); g.fillStyle = "#23766c"; g.fillRect(a, y - 16, w, 16); g.fillStyle = INK; g.fillRect(a, y - 1, w, 2.4); g.fillRect(a, y - 17, w, 1.8);
    }
    if (side > 130) for (const s of [-1, 1]) drawWindow(g, s < 0 ? -side / 2 - 4 : C.W + side / 2 + 4, land ? 270 : 230, Math.min(1.6, side / 150));
    if (side > 70) { const m = Math.min(1.7, side / 90); for (const s of [-1, 1]) { g.save(); g.translate(s < 0 ? -side / 2 - 4 : C.W + side / 2 + 4, (land ? 560 : 600)); g.scale(m, m); drawMai(g, s < 0 ? 1 : 7); g.restore(); } }
    if (!land) for (const [x, sd] of [[22, 3], [338, 5]]) { g.save(); g.translate(x, 634); g.scale(0.56, 0.56); drawMai(g, sd); g.restore(); }
  }
  function drawWindow(g, x, y, m) { // cửa sổ gỗ hai cánh mở, song sắt, nắng hắt bóng cứng
    g.save(); g.translate(x, y); g.scale(m, m); g.lineJoin = "round"; g.strokeStyle = INK;
    const box = (a, b, w, h, c, lw) => { g.fillStyle = c; g.beginPath(); g.rect(a, b, w, h); g.fill(); g.lineWidth = lw; g.stroke(); };
    g.fillStyle = "rgba(20,84,76,.38)"; g.fillRect(-57, -34, 124, 86);
    box(-31, -42, 62, 84, PAPER, 3); box(-24, -35, 48, 70, "#2a4a4a", 2.4);
    g.strokeStyle = "#e9d9ae"; g.lineWidth = 2.6; g.beginPath(); for (const u of [-14, -5, 5, 14]) { g.moveTo(u, -34); g.lineTo(u, 34); } g.moveTo(-23, 0); g.lineTo(23, 0); g.stroke();
    for (const q of [-1, 1]) { const a = q < 0 ? -62 : 32; g.strokeStyle = INK; box(a, -40, 30, 80, "#e8a92c", 3); g.strokeStyle = "#a86a10"; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 9; i++) { g.moveTo(a + 5, -32 + i * 8); g.lineTo(a + 25, -32 + i * 8); } g.stroke(); }
    g.strokeStyle = INK; box(-36, 42, 72, 7, "#f3dcae", 2.6); g.restore();
  }
  function drawMai(g, seed) { // chậu mai vàng
    g.lineJoin = g.lineCap = "round";
    g.strokeStyle = INK; g.lineWidth = 7;
    const br = [[0, -20, 0, -42], [0, -34, -17, -58], [0, -38, 16, -62], [-9, -47, -26, -50], [9, -50, 25, -48], [0, -42, 2, -70]];
    g.beginPath(); for (const b of br) { g.moveTo(b[0], b[1]); g.lineTo(b[2], b[3]); } g.stroke();
    g.strokeStyle = "#8a5a36"; g.lineWidth = 3; g.stroke();
    for (let i = 0; i < 15; i++) {
      const b = br[(i % 5) + 1], t = 0.35 + hash(seed + i) * 0.75, x = b[0] + (b[2] - b[0]) * t + (hash(seed + i * 3) - 0.5) * 14, y = b[1] + (b[3] - b[1]) * t + (hash(seed + i * 5) - 0.5) * 12;
      if (i % 4 === 3) { g.fillStyle = "#4f9a3c"; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, 6, 3, hash(i) * 3, 0, TAU); g.fill(); g.stroke(); continue; }
      g.fillStyle = INK; for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(x + Math.cos(p * 1.257 + i) * 4, y + Math.sin(p * 1.257 + i) * 4, 4.3, 0, TAU); g.fill(); }
      g.fillStyle = MAI; for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(x + Math.cos(p * 1.257 + i) * 4, y + Math.sin(p * 1.257 + i) * 4, 3.1, 0, TAU); g.fill(); }
      g.fillStyle = "#e07a1c"; g.beginPath(); g.arc(x, y, 1.8, 0, TAU); g.fill();
    }
    g.beginPath(); g.moveTo(-17, -22); g.lineTo(17, -22); g.lineTo(12, 4); g.lineTo(-12, 4); g.closePath();
    g.fillStyle = "#2f79b5"; g.strokeStyle = INK; g.lineWidth = 3; g.fill(); g.stroke();
    g.strokeStyle = "#fff6df"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-12, -11); g.lineTo(-6, -7); g.lineTo(0, -11); g.lineTo(6, -7); g.lineTo(12, -11); g.stroke();
    g.fillStyle = "#e9f2ec"; g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.rect(-19, -26, 38, 6); g.fill(); g.stroke();
  }
  function drawAwning(g, x0, y0) { // mái bạt sọc: niêu lăn ra từ dưới bạt
    const N = 15, w = C.W / N, bot = 11;
    const edge = (dy) => { g.beginPath(); g.moveTo(0, y0); g.lineTo(0, bot + dy); for (let i = 0; i < N; i++) g.arc((i + 0.5) * w, bot + dy, w / 2, PI, 0, true); g.lineTo(C.W, y0); g.closePath(); };
    g.fillStyle = "rgba(112,44,16,.3)"; edge(9); g.fill();
    if (y0 < -16) { g.fillStyle = TEAL; g.fillRect(0, y0, C.W, -16 - y0); g.fillStyle = "rgba(255,255,255,.14)"; for (let i = 0; i < 9; i++) g.fillRect(hash(i + 2) * 330, y0 + hash(i + 7) * (-22 - y0), 30, 3); }
    const top = Math.max(y0, -16);
    for (let i = 0; i < N; i++) {
      g.fillStyle = i % 2 ? PAPER : TEAL_D;
      g.fillRect(i * w, top, w + 0.5, bot - top); g.beginPath(); g.arc((i + 0.5) * w, bot, w / 2, 0, PI); g.fill();
      g.fillStyle = "rgba(59,26,16,.1)"; g.fillRect(i * w, bot - 5, w + 0.5, 5);
    }
    g.strokeStyle = INK; g.lineWidth = 2.4; g.lineJoin = "round"; g.beginPath(); for (let i = 0; i < N; i++) g.arc((i + 0.5) * w, bot, w / 2, PI, 0, true); g.stroke();
    if (y0 < -16) { g.fillStyle = INK; g.fillRect(0, -18.5, C.W, 2.5); }
  }

  // ---------- Niêu, hũ, niêu giấy, lu: bốn dáng khác hẳn nhau ----------
  function zig(g, pts) { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); g.strokeStyle = "#ffe2b0"; g.lineWidth = 1; g.stroke(); }
  const POT = {
    nieu(g) { // tròn, có quai và nắp
      g.strokeStyle = INK; g.fillStyle = "#a8431f";
      g.lineWidth = 5.5; g.beginPath(); g.arc(-14.5, -2, 3.4, 1.4, 4.9); g.moveTo(14.5, -5.4); g.arc(14.5, -2, 3.4, -1.7, 1.7); g.stroke();
      g.strokeStyle = "#cf6b39"; g.lineWidth = 2; g.stroke();
      const body = () => { g.beginPath(); g.ellipse(0, 3, 15.5, 13, 0, 0, TAU); };
      body(); g.fill();
      g.save(); body(); g.clip();
      g.fillStyle = "#6b2812"; g.beginPath(); g.ellipse(0, 19, 19, 11, 0, 0, TAU); g.fill();
      g.fillStyle = "#d9733c"; g.beginPath(); g.ellipse(-7, 0, 5.5, 4, -0.6, 0, TAU); g.fill();
      g.restore();
      g.strokeStyle = INK; g.lineWidth = 2.8; body(); g.stroke();
      g.beginPath(); g.ellipse(0, -7, 12.5, 5, 0, 0, TAU); g.fillStyle = "#7d2f16"; g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-10.5, -8); g.quadraticCurveTo(-9, -15, 0, -15); g.quadraticCurveTo(9, -15, 10.5, -8); g.quadraticCurveTo(0, -4, -10.5, -8); g.closePath(); g.fillStyle = "#d9773f"; g.fill(); g.stroke();
      g.beginPath(); g.arc(0, -16, 3, 0, TAU); g.fillStyle = "#f0a264"; g.fill(); g.lineWidth = 2.2; g.stroke();
    },
    hu(g, st) { // cao, có cổ, men xanh ngọc, miệng men nâu chảy
      const body = () => { g.beginPath(); g.moveTo(-7, -17); g.bezierCurveTo(-9, -11, -18, -9, -18, 3); g.bezierCurveTo(-18, 14, -11, 21, 0, 21); g.bezierCurveTo(11, 21, 18, 14, 18, 3); g.bezierCurveTo(18, -9, 9, -11, 7, -17); g.closePath(); };
      g.strokeStyle = INK; g.lineWidth = 3; body(); g.fillStyle = "#2f8f9a"; g.fill();
      g.save(); body(); g.clip();
      g.fillStyle = "#6b3a12"; g.beginPath(); g.moveTo(-20, -20); g.lineTo(20, -20); g.lineTo(20, -1); g.quadraticCurveTo(15, 8, 11, 0); g.quadraticCurveTo(6, -4, 3, 5); g.quadraticCurveTo(-1, 11, -5, 1); g.quadraticCurveTo(-10, -5, -13, 4); g.quadraticCurveTo(-17, 8, -20, 0); g.closePath(); g.fill();
      g.fillStyle = "rgba(12,52,66,.5)"; g.beginPath(); g.ellipse(6, 24, 20, 9, -0.2, 0, TAU); g.fill();
      g.fillStyle = "#a9ece2"; g.beginPath(); g.ellipse(-11, 8, 2.6, 6, 0.25, 0, TAU); g.fill();
      g.restore(); body(); g.stroke();
      g.beginPath(); g.moveTo(-9, -13); g.lineTo(9, -13); g.strokeStyle = "#f3d9a0"; g.lineWidth = 3; g.stroke();
      g.strokeStyle = INK; g.beginPath(); g.ellipse(0, -20, 10.5, 4.8, 0, 0, TAU); g.fillStyle = "#c07a20"; g.fill(); g.stroke();
      g.beginPath(); g.ellipse(0, -20.5, 5.5, 2, 0, 0, TAU); g.fillStyle = INK; g.fill();
      if (st) { zig(g, [[-14, -4], [-7, 2], [-9, 8], [0, 11], [-2, 19]]); zig(g, [[0, 11], [8, 7], [15, 10]]); }
    },
    giay(g) { // niêu dán giấy sọc, chùm tua trên đầu
      const cols = ["#ef4f7a", "#fff6df", "#2fa595", "#fff6df", "#ef4f7a", "#fff6df", "#2fa595"];
      for (const [c, w] of [[INK, 6.6], [0, 3.4]]) for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.55, x = Math.sin(a) * 13, y = -13 - Math.cos(a) * 11; g.beginPath(); g.moveTo(0, -10); g.quadraticCurveTo(x * 0.3, y - 1, x, y + Math.abs(i - 2) * 2.5); g.strokeStyle = c || [MAI, "#ef4f7a", MAI, "#2fa595", MAI][i]; g.lineWidth = w; g.stroke(); }
      g.strokeStyle = INK;
      const body = () => { g.beginPath(); g.ellipse(0, 3, 16.5, 14, 0, 0, TAU); };
      g.save(); body(); g.clip(); g.fillStyle = PAPER; g.fillRect(-18, -14, 36, 34);
      for (let i = 0; i < 7; i++) { const u = (i - 3) * 5.2; g.fillStyle = cols[i]; g.beginPath(); g.moveTo(u * 0.35 - 1.4, -13); g.quadraticCurveTo((u - 2.6) * 1.35, 3, u * 0.4 - 1.5, 19); g.lineTo(u * 0.4 + 1.5, 19); g.quadraticCurveTo((u + 2.6) * 1.35, 3, u * 0.35 + 1.4, -13); g.closePath(); g.fill(); }
      g.fillStyle = "rgba(59,26,16,.16)"; g.beginPath(); g.ellipse(4, 18, 18, 7, -0.2, 0, TAU); g.fill();
      g.restore(); g.lineWidth = 2.8; body(); g.stroke();
      g.beginPath(); g.ellipse(0, -10, 5, 2.6, 0, 0, TAU); g.fillStyle = MAI; g.fill(); g.lineWidth = 2.2; g.stroke();
    },
    lu(g, st) { // to bè, miệng rộng đầy nước
      const body = () => { g.beginPath(); g.moveTo(-25, -14); g.bezierCurveTo(-36, -2, -35, 14, -20, 28); g.quadraticCurveTo(0, 35, 20, 28); g.bezierCurveTo(35, 14, 36, -2, 25, -14); g.closePath(); };
      g.strokeStyle = INK; g.lineWidth = 3.4; body(); g.fillStyle = "#8a6250"; g.fill();
      g.save(); body(); g.clip();
      g.fillStyle = "#5e4034"; g.beginPath(); g.ellipse(8, 34, 38, 15, -0.12, 0, TAU); g.fill();
      g.fillStyle = "#b58a72"; g.beginPath(); g.ellipse(-23, 5, 4, 10, 0.2, 0, TAU); g.fill();
      g.strokeStyle = "#e2b98f"; g.lineWidth = 2.6; g.beginPath(); for (let x = -32; x <= 32; x += 2) { const y = 7 + 5 * (1 - (x / 34) * (x / 34)) + Math.sin(x * 0.5) * 2; x > -32 ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      g.restore(); g.strokeStyle = INK; g.lineWidth = 3.4; body(); g.stroke();
      g.beginPath(); g.ellipse(0, -15, 28, 11, 0, 0, TAU); g.fillStyle = "#a47a64"; g.fill(); g.stroke();
      g.beginPath(); g.ellipse(0, -14.5, 22, 7.2, 0, 0, TAU); g.fillStyle = "#38b6cf"; g.fill(); g.lineWidth = 2.4; g.stroke();
      g.strokeStyle = "#d8f6f5"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-14, -15); g.quadraticCurveTo(-9, -18, -2, -17.5); g.moveTo(4, -11.5); g.lineTo(12, -13); g.stroke();
      if (st) zig(g, [[-24, -4], [-13, 4], [-16, 13], [-4, 18], [-7, 29]]);
      if (st > 1) { zig(g, [[22, -5], [12, 3], [17, 12], [6, 20], [10, 29]]); zig(g, [[-4, 18], [6, 20]]); }
    },
  };
  function sprite(name, x, y, rot, sx, sy) {
    const s = sprites[name]; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    ctx.drawImage(s.c, -s.e, -s.e, s.e * 2, s.e * 2); ctx.restore();
  }

  // ---------- Con dê ----------
  // Dựng từ những quả cầu nhỏ trong không gian 3 chiều rồi chiếu xuống nghiêng như nhìn từ trên hiên nhà,
  // nhờ vậy dê quay hướng nào cũng ra đúng dáng, không cần vẽ sẵn từng góc.
  const CP = 0.62, SP = 0.8;
  function drawGoat(g, x, y, o) {
    const fx = Math.cos(o.a), fz = Math.sin(o.a), sx = -fz, sz = fx, S = o.s;
    const st = o.stretch || 1, wd = o.wide || 1, up = o.lift || 0, hi = o.high || 1;
    const P = (f, s, h) => { f *= st; s *= wd; h = h * hi + up; const X = fx * f + sx * s, Z = fz * f + sz * s; return [X * S, (Z * CP - h * SP) * S, Z * SP + h * CP]; };
    g.save(); g.translate(x, y); g.lineJoin = g.lineCap = "round";
    // bóng nắng trưa: cứng, ngắn, lệch xuống phải
    const far = o.sun ? o.sun.len : 1;
    g.fillStyle = o.sun ? o.sun.c : SHADE; g.beginPath(); g.ellipse((5 + (far - 1) * 24) * S, 4 * S, (17 + Math.abs(fx) * 5) * (1 + (far - 1) * 0.6) * S * wd / (1 + up * 0.012), 10 * S / (1 + up * 0.012), 0, 0, TAU); g.fill();
    const disc = (p, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(p[0], p[1], Math.max(0.1, r * S), 0, TAU); g.fill(); };
    const blob = (list, ink, dark, light) => { // viền mực chung cho cả khối, rồi mảng tối, rồi mảng sáng
      for (const b of list) disc(b[0], b[1] + 2, ink);
      for (const b of list) disc(b[0], b[1], dark);
      for (const b of list) disc([b[0][0] - 1 * S, b[0][1] - 1.7 * S], Math.max(0.5, b[1] - 1.7), light);
    };
    const line = (a, b, w, c) => { g.strokeStyle = c; g.lineWidth = w * S; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
    const furD = o.hot ? "#f3b877" : "#e8c48d", furL = o.hot ? "#fff0cf" : "#fff8e6", ink = o.ink || INK;
    // chân
    const legs = [[8, 7], [8, -7], [-8, 7], [-8, -7]].map((l, i) => {
      const w = o.run ? Math.sin(o.run + (i % 3 ? PI : 0)) : 0, pawUp = o.paw && i === 0 ? o.paw : 0;
      return [P(l[0] * 0.9, l[1] * 0.9, 9), P(l[0] + w * 7 + pawUp * 4, l[1], Math.max(0, Math.abs(w) * 3) + pawUp * 5 - up * 0.2)];
    });
    if (!o.sit) { for (const l of legs) line(l[0], l[1], 8.4, ink); for (const l of legs) { line(l[0], l[1], 4.8, furD); const m = [(l[0][0] + l[1][0] * 5) / 6, (l[0][1] + l[1][1] * 5) / 6]; line(m, l[1], 4.8, "#7a4a34"); } }
    const parts = [];
    // thân bông xù
    const bh = o.sit ? 10 : 15, body = [[P(7, 0, bh), 10.5], [P(-1, 0, bh + 1), 12], [P(-9, 0, bh), 11], [P(-14, 5, bh + 3), 5], [P(-14, -5, bh + 3), 5], [P(-5, 9, bh + 5), 5.5], [P(-5, -9, bh + 5), 5.5], [P(4, 8, bh + 4), 5], [P(4, -8, bh + 4), 5], [P(-2, 0, bh + 9), 6]];
    parts.push([P(-2, 0, bh)[2], () => blob(body, ink, furD, furL)]);
    const wag = Math.sin(o.time * 9) * 3, tail = [[P(-18, wag * 0.4, bh + 3), 3.4], [P(-21, wag * 0.8, bh + 5), 3], [P(-24, wag * 1.3, bh + 8), 2.1]];
    parts.push([P(-20, 0, bh + 8)[2] + 4, () => blob(tail, ink, furD, furL)]);
    // đầu: hf ra trước bao xa, hh cao bao nhiêu
    const hf = 13 + (o.hf || 0), hh = (o.sit ? 25 : 29) + (o.hh || 0), rollX = o.roll || 0;
    const Hd = (f, s, h) => P(hf + f, s + rollX * (h + 6) * 0.5, hh + h);
    const HR = 12.6;
    const onHead = (az, el, rr) => { const c = Math.cos(el) * rr; return [Math.cos(az) * c, Math.sin(az) * c, Math.sin(el) * rr]; };
    const vis = (v) => { const Z = fz * v[0] + sz * v[1]; return (Z * SP + v[2] * CP) / Math.hypot(v[0], v[1], v[2]); };
    // khăn đỏ
    if (o.scarf) {
      const nk = P(8, 0, 21), dir = o.trail || [0, 1];
      parts.push([P(8, 0, 21)[2] + 1, () => {
        for (const [w, c] of [[8.5, ink], [5.2, "#e2382b"]]) for (const v of [0, 1]) {
          g.strokeStyle = c; g.lineWidth = w * S; g.beginPath(); g.moveTo(nk[0], nk[1]);
          for (let i = 1; i <= 6; i++) { const wv = Math.sin(o.time * 17 - i * 1.1 + v * 1.4) * i * 1.2 + (v ? 3 : -3) * i * 0.35; g.lineTo(nk[0] + (dir[0] * i * 5.6 - dir[1] * wv) * S, nk[1] + (dir[1] * i * 5 + dir[0] * wv) * S); } g.stroke();
        }
        blob([[P(7, 7, 19), 4], [P(9, 0, 18), 4.5], [P(7, -7, 19), 4]], ink, "#b92317", "#ee4a3a");
      }]);
    }
    // sừng xoắn quá khổ: vàng, gân nâu, ngấn đỏ, chót ngọc
    for (const s of [-1, 1]) {
      const pts = [], N = 19;
      for (let i = 0; i <= N; i++) {
        const u = i / N, ph = 2.75 - u * 6.1, ro = 11.5 - u * 7.3, out = Math.cos(ph) * ro, hh2 = Math.sin(ph) * ro;
        pts.push([Hd(-4 - out * 0.4 + u * 3, s * (16 + out * 0.86 + u * 3), 9 + hh2), 6 - u * 4, u]);
      }
      parts.push([Hd(-3, s * 15, 8)[2] + (vis([-0.2, s, 0.5]) > 0 ? 7 : -3), () => {
        if (o.glow > 0.02) { g.globalAlpha = Math.min(0.75, o.glow * 0.75); for (const p of pts) disc(p[0], p[1] + 5, "#fff2a8"); g.globalAlpha = 1; }
        for (const p of pts) disc(p[0], p[1] + 2, ink);
        pts.forEach((p, i) => {
          disc(p[0], p[1] + 0.2, p[2] > 0.8 ? "#1f7a6d" : p[2] > 0.2 && p[2] < 0.3 ? "#9c2417" : "#9a5a12");
          const lit = o.flash ? "#fffbe0" : p[2] > 0.8 ? "#54c9b2" : p[2] > 0.2 && p[2] < 0.3 ? "#e2482f" : i % 2 ? "#f7bd36" : "#eda520";
          disc([p[0][0] - 0.5 * S, p[0][1] - 0.7 * S], p[1] - 1, lit);
        });
      }]);
    }
    // tai
    for (const s of [-1, 1]) {
      const e0 = Hd(-1, s * 9, 0), e1 = Hd(-3 + (o.ear || 0), s * 19, -5 + (o.ear || 0)), e = [(e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2];
      parts.push([Hd(0, s * 9, 0)[2] + 1, () => { line(e0, e1, 11, ink); line(e0, e1, 7, furD); line([e[0] - 0.3, e[1] - 0.3], e1, 3, "#f19a86"); }]);
    }
    parts.push([Hd(0, 0, 0)[2] + 6, () => {
      const away = vis([1, 0, -0.1]) < -0.15;
      const beard = () => blob([[Hd(9, 0, -12), 3], [Hd(9.5, 0, -15.5), 1.9]], ink, furD, furL);
      const mz = () => { blob([[Hd(9, 2.6, -6), 4.7], [Hd(9, -2.6, -6), 4.7]], ink, "#efb98d", "#ffe3c4"); };
      if (away) { beard(); mz(); }
      blob([[Hd(0, 0, 0), HR], [Hd(-1, 4, 9.5), 4.4], [Hd(1, -3, 10), 4.4], [Hd(4, 1, 10), 4]], ink, furD, furL);
      if (!away) { beard(); mz(); }
      if (!away) { // mũi, miệng
        const n1 = Hd(13, 0, -3.6);
        g.fillStyle = "#d9705c"; g.strokeStyle = ink; g.lineWidth = 1.3 * S; g.beginPath(); g.ellipse(n1[0], n1[1], 2.9 * S, 2 * S, 0, 0, TAU); g.fill(); g.stroke();
        const m0 = Hd(13.5, 0, -6.8), m1 = Hd(12, 3, -8), m2 = Hd(12, -3, -8);
        if (vis([1, 0, -0.2]) > 0.1) {
          g.lineWidth = 1.5 * S; g.beginPath(); g.moveTo(m1[0], m1[1]); g.quadraticCurveTo(m0[0], m0[1] + 2.4 * S, m2[0], m2[1]); g.stroke();
          if (o.tongue) { g.fillStyle = "#f0697a"; g.beginPath(); g.ellipse(m0[0] + 1.6 * S, m0[1] + 3.4 * S, 2.1 * S, 3.2 * S, 0.1, 0, TAU); g.fill(); g.stroke(); }
        }
      }
      for (const s of [-1, 1]) { // má hồng và mắt nằm trên mặt cầu, khuất thì không vẽ
        const ck = onHead(s * 0.98, -0.14, HR), cv = vis(ck);
        if (cv > 0.2) { const c = Hd(ck[0], ck[1], ck[2]); g.fillStyle = "rgba(244,120,96,.55)"; g.beginPath(); g.ellipse(c[0], c[1], 2.8 * S * Math.min(1, cv + 0.2), 1.8 * S, 0, 0, TAU); g.fill(); }
        const ev = onHead(s * 0.62, 0.36, HR), v = vis(ev);
        if (v < 0.12) continue;
        const e = Hd(ev[0], ev[1], ev[2]), w = Math.min(1, v * 1.15 + 0.25);
        g.strokeStyle = g.fillStyle = ink;
        if (o.eyes === "dizzy") { g.fillStyle = "#fffdf4"; g.lineWidth = 1.3 * S; g.beginPath(); g.arc(e[0], e[1], 4 * S, 0, TAU); g.fill(); g.stroke(); g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i * 0.75 + o.time * 9 * s, q = i * 0.21 * S; g.lineTo(e[0] + Math.cos(a) * q, e[1] + Math.sin(a) * q); } g.stroke(); }
        else if (o.eyes === "happy" || o.eyes === "blink") { g.lineWidth = 2 * S; g.beginPath(); if (o.eyes === "happy") g.arc(e[0], e[1] + 1.5 * S, 3 * S * w, PI * 1.1, PI * 1.9); else { g.moveTo(e[0] - 3 * S * w, e[1]); g.lineTo(e[0] + 3 * S * w, e[1]); } g.stroke(); }
        else {
          g.beginPath(); g.ellipse(e[0], e[1], 3 * S * w, 3.9 * S, 0, 0, TAU); g.fill();
          g.fillStyle = "#fff"; g.beginPath(); g.arc(e[0] - 0.9 * S * w, e[1] - 1.5 * S, 1.25 * S, 0, TAU); g.fill(); g.beginPath(); g.arc(e[0] + 0.9 * S * w, e[1] + 1.3 * S, 0.6 * S, 0, TAU); g.fill();
          if (o.eyes === "angry") { g.lineWidth = 2.2 * S; g.beginPath(); g.moveTo(e[0] - 4 * S * w, e[1] - (s > 0 ? 6 : 3.6) * S * 1); g.lineTo(e[0] + 4 * S * w, e[1] - (s > 0 ? 3.6 : 6) * S); g.stroke(); }
        }
      }
    }]);
    parts.sort((a, b) => a[0] - b[0]);
    for (const p of parts) p[1]();
    g.restore();
  }

  // Dê đang làm gì thì ra dáng ấy.
  function goatPose() {
    const g = G.goat, fz = G.frenzy > 0, t = time;
    const o = { a: face.a, s: 1.12 * (1 + face.grow * 0.45), sun: goatSun, time: t, glow: face.glow, flash: face.flash > 0, eyes: "open", hot: fz, scarf: fz, trail: [0, 1] };
    if (fz) { o.eyes = "angry"; if (G.frenzy < 1 && !reduce && Math.sin(t * 26) > 0) { o.scarf = false; o.hot = false; } }
    const v = Math.hypot(g.vx, g.vy);
    if (mode === "dying" || mode === "over") {
      return Object.assign(o, { sit: true, eyes: "dizzy", tongue: true, scarf: false, hot: false, a: PI / 2, s: 1.15, roll: reduce ? 0 : Math.sin(t * 3) * 0.16 });
    }
    if (g.state === "ram") {
      const q = Math.min(1, v / 900);
      o.stretch = 1 + 0.24 * q; o.high = 1 - 0.1 * q; o.hf = 5 * q; o.hh = -9 * q; o.run = t * 42; o.ear = -3; o.trail = [-g.vx / (v || 1), -g.vy / (v || 1)];
      if (face.dizzy > 0) o.eyes = "dizzy";
    } else if (g.state === "hop") {
      const h = reduce ? 0 : Math.abs(Math.sin(t * 13)); o.lift = h * 11; o.high = 0.94 + h * 0.1; o.wide = 1.05 - h * 0.08; o.run = h > 0.3 ? 1.2 : 0; o.ear = h * 5; o.trail = [0, -1]; o.eyes = face.dizzy > 0 ? "dizzy" : fz ? "angry" : "happy";
    } else {
      const br = reduce ? 0 : Math.sin(t * (G.breath < 1 ? 11 : 3.2)); o.high = 1 + br * 0.025; o.hh = br * 0.8; o.trail = [0.9, -0.25];
      if (aim && (press || kb.on)) { o.hf = -3; o.hh = -3; o.high = 0.93; o.paw = reduce ? 0 : Math.max(0, Math.sin(t * 15)); o.ear = -2; }
      else if (G.breath < 1) { o.tongue = true; }
      if (face.dizzy > 0) { o.eyes = "dizzy"; o.roll = reduce ? 0 : Math.sin(t * 8) * 0.2; }
      else if (face.proud > 0) { o.eyes = "happy"; o.roll = reduce ? 0 : Math.sin(t * 16) * 0.24; o.hh = 2; }
      else if (face.blink < 0.12 && o.eyes === "open") o.eyes = "blink";
    }
    if (face.squash > 0) { const q = face.squash / 0.16; o.stretch = (o.stretch || 1) * (1 - 0.3 * q); o.wide = (o.wide || 1) * (1 + 0.25 * q); }
    return o;
  }
  function updateFace(dt) {
    const g = G.goat, m = C;
    let to = null, rate = 10;
    if (g.state === "ram") { const v = Math.hypot(g.vx, g.vy); if (v > 1) to = Math.atan2(g.vy, g.vx); rate = 40; }
    else if (g.state === "hop") { to = PI / 2 + 0.25; rate = 12; }
    else if (aim && (press || kb.on)) { to = aim.a; rate = 16; }
    else { face.look = (Math.floor(time / 2.6) % 2 ? 1 : -1) * 0.55; to = PI / 2 + face.look; rate = 5; } // rảnh thì nhìn người chơi
    const d = Math.atan2(Math.sin(to - face.a), Math.cos(to - face.a));
    face.a += d * Math.min(1, rate * dt);
    const big = G.frenzy > 0 && mode === "play" ? 1 : 0; // lớn lên và co lại đều mất 0,25 giây
    face.grow += Math.max(-dt * 4, Math.min(dt * 4, big - face.grow));
    face.squash = Math.max(0, face.squash - dt); face.dizzy = Math.max(0, face.dizzy - dt); face.proud = Math.max(0, face.proud - dt); face.flash = Math.max(0, face.flash - dt);
    const gl = aim && (press || kb.on) ? (aim.hit && aim.hit.perfect ? 1 : 0.55) : 0; face.glow += (gl - face.glow) * Math.min(1, dt * 14);
    face.blink -= dt; if (face.blink < 0) face.blink = 1.6 + Math.random() * 2.4;
  }

  // ---------- Vẽ một khung hình ----------
  function text(s, x, y, size, fill, stroke, lw, align) {
    ctx.font = "900 " + size + "px " + FONT; ctx.textAlign = align || "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeText(s, x, y); }
    ctx.fillStyle = fill; ctx.fillText(s, x, y);
  }
  function shadow(p, z) {
    ctx.beginPath();
    ctx.ellipse(p.x + p.r * sun[0] + z * 0.4, p.y + p.r * sun[1] + z * 0.5, p.r * sun[2], p.r * sun[3], 0, 0, TAU); ctx.fill();
  }
  function drawPot(p) {
    const fly = p.armed > 0, name = p.k === "hu" ? "hu" + (p.hp < 2 ? 1 : 0) : p.k === "lu" ? "lu" + Math.max(0, Math.min(2, 3 - p.hp)) : p.k;
    let x = p.x, y = p.y, rot = 0, sx = 1, sy = 1;
    if (fly) { const v = Math.hypot(p.vx, p.vy); rot = (reduce ? 0 : 1) * (p.vx >= 0 ? 1 : -1) * p.armed * 17; x += p.vx * acc; y += p.vy * acc; sy = 1 + Math.min(0.1, v / 9000); }
    else if (p.k !== "lu") { const w = p.y * 0.16 + p.id * 1.7; rot = reduce ? 0 : Math.sin(w) * 0.13; y -= reduce ? 0 : Math.abs(Math.cos(w)) * (p.rain ? 1.6 + 8 * Math.max(0, 1 - Math.max(0, p.y - 20) / 110) : 1.6); } // niêu mưa nảy tưng tưng lúc mới rơi xuống
    else rot = p.wob > time ? Math.sin(time * 34) * 0.09 * (p.wob - time) / 0.5 : 0;
    if (p.pend && !reduce) { x += rnd(-1.5, 1.5); }
    const danger = !fly && p.y > 430 && mode === "play";
    if (danger) {
      const u = (p.y - 430) / 130; if (!reduce) x += Math.sin(time * 38 + p.id) * (0.8 + u * 1.2);
      ctx.strokeStyle = PAPER; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 5, 0, TAU); ctx.stroke();
      ctx.strokeStyle = "#d3180c"; ctx.lineWidth = 3.4; ctx.stroke();
    }
    sprite(name, x, y, rot, sx, sy);
  }
  function drawAim() {
    if (!aim) return;
    const h = aim.hit, gold = !!(h && h.perfect), pts = aim.path, off = reduce ? 0 : (time * 2.4) % 1;
    ctx.globalAlpha = aim.ready ? 1 : 0.5;
    for (let pass = 0; pass < 2; pass++) for (let i = 1; i < pts.length - 1; i++) {
      const j = i + 1, x = pts[i][0] + (pts[j][0] - pts[i][0]) * off, y = pts[i][1] + (pts[j][1] - pts[i][1]) * off;
      ctx.fillStyle = pass ? (gold ? MAI : "#ffffff") : INK;
      ctx.beginPath(); ctx.arc(x, y, (gold ? 5.2 : 3.4) + (pass ? 0 : 1.8), 0, TAU); ctx.fill();
    }
    if (h) {
      const c = gold ? MAI : "#ffffff", w = gold ? 6 : 4;
      // vòng quanh niêu sẽ trúng và mũi tên 60 ô chỉ hướng niêu văng
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      const r = h.p.r + 6, ax = h.p.x + h.dx * (r + 2), ay = h.p.y + h.dy * (r + 2), bx = h.p.x + h.dx * (r + 60), by = h.p.y + h.dy * (r + 60), nx = -h.dy, ny = h.dx;
      for (const [cc, lw] of [[INK, w + 4], [c, w]]) {
        ctx.strokeStyle = cc; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(h.p.x, h.p.y, r, 0, TAU); ctx.stroke();
        if (h.p.k !== "lu") { ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.moveTo(bx - h.dx * 13 + nx * 10, by - h.dy * 13 + ny * 10); ctx.lineTo(bx, by); ctx.lineTo(bx - h.dx * 13 - nx * 10, by - h.dy * 13 - ny * 10); ctx.stroke(); }
      }
    }
    ctx.globalAlpha = 1;
  }
  function drawFence() {
    const n = bars, N = 26, e = time - bend.t, sp = e < 0.9 ? Math.exp(-e * 5) * Math.cos(e * 30) * bend.amp : 0;
    const lastBar = n === 1 && mode === "play", tr = lastBar && !reduce ? Math.sin(time * 40) * 1 : 0, drop = Math.max(0, 1 - (time - snapT) / 0.25) * 5;
    ctx.fillStyle = "rgba(112,44,16,.26)"; if (n) ctx.fillRect(0, 563, C.W, n * 4.8 + 5);
    ctx.lineCap = "butt"; ctx.lineJoin = "round";
    for (let i = n - 1; i >= 0; i--) {
      const y = 562.5 + i * 4.9 + drop, path = () => { ctx.beginPath(); for (let j = 0; j <= N; j++) { const x = (j / N) * C.W, b = Math.exp(-Math.pow((x - bend.x) / 62, 2)) * sp * (1 - i * 0.12); ctx.lineTo(x, y + b + (j % 2 ? tr : -tr)); } };
      path(); ctx.strokeStyle = INK; ctx.lineWidth = 7.4; ctx.stroke();
      ctx.strokeStyle = lastBar ? "#f0562f" : i % 2 ? "#a9b83a" : "#c8cc4c"; ctx.lineWidth = 3.8; ctx.stroke();
      ctx.fillStyle = INK; for (let j = 0; j < 7; j++) { const x = 22 + j * 52 + (i % 2) * 26, b = Math.exp(-Math.pow((x - bend.x) / 62, 2)) * sp * (1 - i * 0.12); if (x < C.W) ctx.fillRect(x, y + b - 2.4, 1.8, 4.8); }
    }
    if (n) for (const x of [7, 122, 238, 353]) { // cọc
      const b = Math.exp(-Math.pow((x - bend.x) / 62, 2)) * sp * 0.5;
      ctx.fillStyle = INK; ctx.fillRect(x - 5.4, 553 + b, 10.8, 37); ctx.fillStyle = "#8f9d2f"; ctx.fillRect(x - 3, 555.4 + b, 6, 32.4); ctx.fillStyle = "#dfe07a"; ctx.fillRect(x - 3, 555.4 + b, 2, 32.4);
    }
  }
  // Hai chấm hơi dưới chân dê, vẽ sau niêu và rào nên không bao giờ bị che. Đầy xanh là húc được, đang hồi thì dâng dần từ dưới lên.
  function drawBreath() {
    const g = G.goat, fz = G.frenzy > 0, need = fz ? C.FRENZY_BREATH : C.BREATH_T, r = 6, e = time - tired;
    const jx = e < 0.2 && !reduce ? Math.sin(e * 95) * 3.5 : 0, y = g.y + 26 + face.grow * 10;
    for (let i = 0; i < 2; i++) {
      const u = G.breath > i ? 1 : G.breath === i ? Math.min(1, G.bt / need) : 0, x = Math.max(18, Math.min(C.W - 18, g.x)) + (i ? 8 : -8) + jx;
      ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(x, y, r + 2, 0, TAU); ctx.fill();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, r + 0.6, 0, TAU); ctx.fill();
      if (u <= 0.04) continue;
      const a = Math.asin(1 - 2 * u); ctx.fillStyle = u < 1 ? "#58bccd" : fz ? MAI : "#8ff0ff";
      ctx.beginPath(); ctx.arc(x, y, r - 0.8, a, PI - a); ctx.closePath(); ctx.fill();
    }
  }
  function drawShards() {
    for (const s of shards) {
      if (!s.on) continue;
      const air = !s.down;
      if (air) { ctx.fillStyle = "rgba(112,44,16,.22)"; ctx.beginPath(); ctx.ellipse(s.x + 2 + s.z * 0.3, s.y + 2 + s.z * 0.3, s.s * 0.8, s.s * 0.4, 0, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = air ? 0.85 : 0.45 * Math.min(1, s.life / 2.4);
      ctx.save(); ctx.translate(s.x, s.y - s.z); ctx.rotate(s.rot); if (!air) ctx.scale(1, 0.7);
      ctx.fillStyle = s.c; ctx.beginPath(); ctx.moveTo(-s.s, 0); ctx.quadraticCurveTo(0, -s.s * (0.7 + s.cv), s.s, 0); ctx.lineTo(s.s * 0.55, s.s * 0.45); ctx.quadraticCurveTo(0, -s.s * s.cv * 0.4, -s.s * 0.7, s.s * 0.5); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  function drawBits(under) {
    for (const p of bits) {
      if (!p.on || (p.type === "dust" || p.type === "burst") !== under) continue;
      const u = p.life / p.max;
      if (p.type === "dust") { ctx.globalAlpha = 0.7 * (1 - u); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (0.6 + u * 1.1), 0, TAU); ctx.fill(); }
      else if (p.type === "burst") { // chớp nổ hình sao, chỉ thoáng qua
        ctx.globalAlpha = 1; ctx.fillStyle = "#fffbe8"; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = p.rot + (i * PI) / 8, q = p.s * (0.75 + u * 0.45) * (i % 2 ? 0.5 : 1); ctx.lineTo(p.x + Math.cos(a) * q, p.y + Math.sin(a) * q); } ctx.closePath(); ctx.fill();
      } else if (p.type === "drop") { ctx.globalAlpha = 1 - u * u; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (1 - u * 0.6), 0, TAU); ctx.fill(); }
      else { ctx.globalAlpha = Math.min(1, (1 - u) * 2.5); ctx.fillStyle = p.c; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.s, -p.s * 0.35, p.s * 2, p.s * 0.7 * Math.max(0.2, Math.abs(Math.cos(p.life * 14)))); ctx.restore(); }
    }
    ctx.globalAlpha = 1;
  }
  function drawRings() {
    for (const r of rings) {
      const u = r.t / r.dur, e = 1 - Math.pow(1 - u, 3); ctx.globalAlpha = 1 - u * u; ctx.strokeStyle = r.c; ctx.lineWidth = Math.max(0.5, r.w * (1 - u * 0.7));
      ctx.beginPath(); ctx.ellipse(r.x, r.y, Math.max(1, r.r * e), Math.max(1, r.r * e * 0.86), 0, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const measure = (s) => (ctx.measureText(s) || {}).width || 0;
  function pill(s, x, y, size, danger, maxW, oneLine, gold) {
    ctx.font = "800 " + size + "px " + FONT;
    if (oneLine) { if (measure(s) > maxW) { size = 14; ctx.font = "800 " + size + "px " + FONT; } else maxW = 1e9; } // câu dài thì xuống hai dòng
    const all = measure(s); if (all > maxW) maxW = Math.min(maxW, (all / Math.ceil(all / maxW)) * 1.2); // chia dòng cho đều, không để rớt một chữ lẻ
    const words = s.split(" "), lines = [""];
    for (const w of words) { const t = lines[lines.length - 1]; if (t && measure(t + " " + w) > maxW) lines.push(w); else lines[lines.length - 1] = t ? t + " " + w : w; }
    let w = 0; for (const l of lines) w = Math.max(w, measure(l) || l.length * size * 0.55);
    const lh = size * 1.3, hh = lh * lines.length + size * 0.7, bw = w + size * 1.6, r = Math.min(hh / 2, 15);
    ctx.beginPath(); ctx.moveTo(x - bw / 2 + r, y - hh / 2); ctx.arcTo(x + bw / 2, y - hh / 2, x + bw / 2, y + hh / 2, r); ctx.arcTo(x + bw / 2, y + hh / 2, x - bw / 2, y + hh / 2, r); ctx.arcTo(x - bw / 2, y + hh / 2, x - bw / 2, y - hh / 2, r); ctx.arcTo(x - bw / 2, y - hh / 2, x + bw / 2, y - hh / 2, r); ctx.closePath();
    ctx.fillStyle = danger ? "#b3200f" : gold ? MAI : PAPER; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = size * 0.16; ctx.stroke();
    ctx.fillStyle = danger ? "#fff6df" : INK; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "800 " + size + "px " + FONT;
    lines.forEach((l, i) => ctx.fillText(l, x, y + (i - (lines.length - 1) / 2) * lh));
  }
  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = TEAL; ctx.fillRect(0, 0, W, H);
    const jx = shake && !reduce ? Math.sin(time * 91) * shake : 0, jy = shake && !reduce ? Math.cos(time * 77) * shake : 0;
    ctx.translate(jx, jy);
    if (zoomT > 0 && !reduce) { const z = 1 + 0.06 * Math.sin(Math.min(1, zoomT / 0.3) * PI), cx = ox + zoomX * k, cy = oy + zoomY * k; ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy); }
    drawLit("bg", 0);
    ctx.save(); ctx.translate(ox, oy); ctx.scale(k, k);
    sun = mix("sh"); const shade = "rgba(" + sun.slice(4, 7).map(Math.round).join() + "," + sun[7].toFixed(3) + ")"; goatSun = { len: sun[2] / 1.02, c: shade };
    drawShards(); drawFloorWords();
    ctx.fillStyle = shade;
    for (const p of G.pots) if (p.y > -60) shadow(p, p.armed > 0 ? 9 : 0);
    drawBits(true); drawRings();
    const g = G.goat, gx = Math.max(12, Math.min(C.W - 12, g.x + (g.state === "ram" ? g.vx * acc : 0))), gy = Math.max(12, g.y + (g.state === "ram" ? g.vy * acc : 0));
    const list = G.pots.filter((p) => p.y > -60).sort((a, b) => a.y - b.y);
    const top = g.y < 75 && g.state !== "home";
    let done = top;
    if (mode === "dying" || mode === "over") { for (const p of list) drawPot(p); list.length = 0; } // thua rồi: niêu lăn phía sau, vẫn thấy mặt dê
    for (const p of list) { if (!done && p.y > g.y) { drawGoat(ctx, gx, gy + 8, goatPose()); done = true; } drawPot(p); }
    if (!done) drawGoat(ctx, gx, gy + 8, goatPose());
    if (mode === "play" && !paused) drawAim();
    drawFence();
    const haze = mix("over");
    if (haze[3] > 0.005) { ctx.fillStyle = "rgba(" + haze.slice(0, 3).map(Math.round).join() + "," + haze[3].toFixed(3) + ")"; ctx.fillRect(0, -oy / k - PAD, C.W, H / k + PAD * 2); }
    if (mode === "play" || mode === "title") drawBreath();
    drawFlies(true);
    drawBits(false);
    ctx.restore();
    const warn = time - warnT; // sắp mưa niêu: mái bạt rung lên
    drawLit("fg", warn < C.RAIN_WARN && !reduce ? Math.sin(time * 70) * (0.6 + warn * 1.4) : 0);
    if (top) { ctx.save(); ctx.translate(ox, oy); ctx.scale(k, k); drawGoat(ctx, gx, gy + 8, goatPose()); ctx.restore(); }
    if (G.frenzy > 0 && mode === "play") { ctx.globalAlpha = Math.min(1, (C.FRENZY_T - G.frenzy) / 0.25, G.frenzy / 0.3); ctx.drawImage(warm, Math.max(-PAD, ox), -PAD, Math.min(W + PAD * 2, C.W * k), H + PAD * 2); ctx.globalAlpha = 1; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.translate(ox, oy); ctx.scale(k, k);
    drawWords();
  }
  // Số chuỗi và điểm thưởng nằm trên mặt gạch, dưới lớp niêu, còn lời khen nằm sau rào, nên không chữ nào che niêu đang sống.
  const FLOOR_Y = 330;
  function floorText(s, y, size, c, a) {
    ctx.globalAlpha = a * 0.6; text(s, 180, y, size, "#6b2812", "#6b2812", size * 0.13); ctx.globalAlpha = a; text(s, 180, y, size, c); ctx.globalAlpha = 1;
  }
  function drawFloorWords() {
    if (mode === "title") return;
    const n = chainFx.n, since = time - chainFx.t, gone = time - chainFx.end;
    if (n >= 2 && gone < 0.9 && mode !== "over" && !banner) { // đúng bằng số niêu vừa vỡ
      const size = Math.min(150, 74 + (n - 2) * 9), pop = reduce ? 1 : 1 + Math.max(0, 0.18 - since) * 1.6;
      floorText("x" + n, FLOOR_Y, size * pop, n >= 5 ? "#ffd84a" : PAPER, 0.7 * Math.min(1, (0.9 - gone) * 3));
    }
    drawFlies(false);
  }
  // "+N" đứng lại một nhịp ngay trên thân rào rồi chui dưới lớp niêu bay lên ô điểm.
  function drawFlies(still) {
    for (const f of flies) {
      const u = Math.min(1, (time - f.t) / f.dur), q = reduce ? 0 : Math.pow(Math.max(0, (u - 0.4) / 0.6), 2), size = (land ? 42 : 34) * (1 - q * 0.4);
      if ((q === 0) === still) text("+" + R.fmt(f.n), 180 + (f.x - 180) * q, 575 + (f.y - 575) * q, size * (reduce ? 1 : Math.min(1, 0.5 + u * 6)), MAI, INK, size * 0.22);
    }
  }
  function drawWords() {
    if (mode === "title") return;
    if (banner) {
      const u = (time - banner.t) / 0.5;
      if (u >= 1) banner = null;
      else { const s = reduce ? 1 : u < 0.2 ? 0.5 + u * 3.1 : 1.12 - Math.min(0.12, (u - 0.2)); ctx.save(); ctx.translate(180, FLOOR_Y); ctx.rotate(-0.06); ctx.scale(s, s); ctx.globalAlpha = Math.min(1, (1 - u) * 4); text(banner.s, 0, 0, 46, MAI, "#8c1c0c", 12); ctx.restore(); ctx.globalAlpha = 1; }
    }
    if (mode !== "play") return;
    if (callout && time - callout.t >= callout.dur) callout = null;
    const h = currentHint();
    if (callout && !(hint && h === hint)) { // lời khen được chen lên câu nhắc thường trực, nhưng nhường câu nhắc vừa hiện
      const u = (time - callout.t) / callout.dur, z = (land ? 34 : 25) * (reduce ? 1 : Math.min(1, 0.6 + u * 5));
      ctx.globalAlpha = Math.min(1, (1 - u) * 4); text(callout.s, land ? -ox / k / 2 - 4 : 180, land ? 412 : 613, z, callout.gold ? MAI : PAPER, INK, z * 0.24); ctx.globalAlpha = 1;
    } else if (h) { if (land) pill(h.s, -ox / k / 2 - 4, 412, 25, h.danger, Math.max(130, ox / k - 60), false, h.gold); else pill(h.s, 180, 613, 16, h.danger, 238, true, h.gold); }
  }
  // Điểm thưởng bay về ô "Điểm" trên bảng số; chỗ ô đó tính theo ô sân.
  function flyBonus(n) {
    const a = canvas.getBoundingClientRect(), b = $("score").getBoundingClientRect();
    flies.push({ n, t: time, dur: 0.95, x: (b.left + b.width / 2 - a.left - ox) / k, y: (b.top + b.height / 2 - a.top - oy) / k });
  }

  // ---------- Chữ nhắc: từng câu một, mỗi câu chỉ hiện một lần mỗi ván ----------
  // o.danger: nền đỏ. o.gold: tin về trời đất (nắng đổi, mưa niêu), nền vàng, câu nhắc thường không được chen ngang.
  function say(key, s, dur, o = {}) {
    if (!o.always && seen[key]) return;
    if (hint && hint.gold && time < hint.until && !o.gold && !o.danger) return;
    seen[key] = true; hint = { s, until: time + (dur || 2.6), danger: !!o.danger, gold: !!o.gold };
  }
  function currentHint() {
    if (!G.launches) return { s: "Chạm vào niêu, hoặc vuốt lên từ dưới" };
    if (hint && time < hint.until) return hint;
    if (G.bars === 1) return { s: "Rào sắp đổ!", danger: true };
    const left = G.frenzyGoal - G.frenzyCount;
    if (G.frenzy <= 0 && left <= 5) return { s: "Còn " + left + " niêu nữa là Dê Hăng" };
    return null;
  }

  // ---------- Phản ứng với sự kiện trong game ----------
  function hitStop(ms) { if (reduce) return; const d = Math.min(ms / 1000, 0.18 - freezeUsed); if (d > 0) { freeze += d; freezeUsed += d; } }
  function onEvent(e) {
    switch (e.type) {
      case "launch":
        freezeUsed = 0; firstHit = null; chainFx = { n: 0, t: -9, end: -9 }; face.dizzy = 0; face.proud = 0; face.a = e.a;
        dust(e.x, e.y + 12, 9, e.a + PI, 0.6, 150); sfx.launch(); buzz(8);
        break;
      case "ram":
        if (firstHit === null) firstHit = e.perfect && G.frenzy <= 0;
        face.squash = 0.16; sfx.hit(e.k);
        hitStop(e.perfect ? 70 : e.k === "lu" ? 90 : e.k === "hu" ? 50 : 30);
        if (e.perfect && G.frenzy <= 0) { ring(e.x, e.y, 46, MAI, 0.4, 9); face.flash = 0.14; sfx.perfect(); }
        else ring(e.x - e.nx * 14, e.y - e.ny * 14, 24, "#fff6df", 0.22, 5);
        dust(e.x - e.nx * 12, e.y - e.ny * 12, 6, Math.atan2(e.ny, e.nx), 1, 130);
        if (e.k === "lu") { if (G.frenzy <= 0) face.dizzy = 1.1; doShake(5); for (const p of G.pots) if (p.k === "lu" && p.x === e.x) p.wob = time + 0.5; }
        break;
      case "crack":
        sfx.crack(); for (let i = many(4); i--;) shard(e.x, e.y, e.k, 0, 0);
        break;
      case "break": onBreak(e); break;
      case "chainend":
        chainFx.end = time;
        if (e.n >= 4) callout = { s: "Vỡ cả dây " + e.n + "!", t: time, dur: 0.9, gold: e.n >= 5 };
        if (e.bonus) { if (mode === "play") flyBonus(e.bonus); sfx.bonus(); }
        if (e.n >= 8) face.proud = 1;
        if (e.n >= 1) say("first", "Một cú vỡ " + e.n + " niêu!", 2);
        break;
      case "heal": bars = G.bars; snapT = time; sfx.heal(); say("heal", "Rào thêm 1 cây!", 1.6, { always: true }); break;
      case "refund": case "breath": if (G.frenzy <= 0) sfx.breath(); break;
      case "nobreath": sfx.empty(); tired = time;
        if (!seen.breath) say("breath", "Dê có 2 hơi, chờ chấm xanh đầy lại", 2.4); else if (!hint || time > hint.until || hint.s === "Dê đang thở...") say("tired", "Dê đang thở...", 0.8, { always: true });
        break;
      case "light": sfx.bell(); say("light" + e.n, ["Chiều vàng rồi!", "Hoàng hôn rồi!", "Chạng vạng rồi, lì ghê!"][e.n - 1], 2.2, { gold: true }); paintPage(); break;
      case "rainwarn": warnT = time; sfx.rattle(); say("rain", "Sắp mưa niêu!", C.RAIN_WARN, { gold: true, always: true }); for (let i = many(24); i--;) bit("dust", rnd(12, 348), rnd(20, 26), { vy: rnd(20, 70), s: rnd(2.5, 5), max: rnd(0.5, 1.4), drag: 1 }); break;
      case "rain": sfx.rain(); doShake(5); buzz(30); say("rain", "Mưa niêu! Nhắm niêu giấy", 2.4, { gold: true, always: true }); break;
      case "kind": if (e.k !== "hu") say(e.k, e.k === "giay" ? "Niêu giấy nổ, vỡ cả cụm" : "Lu dày lắm, húc ba lần", 3.2); break;
      case "wall": dust(e.x, e.y, 5, e.wall === "l" ? 0 : e.wall === "r" ? PI : e.wall === "t" ? PI / 2 : -PI / 2, 1, 90); tone(120, 0.08, "sine", 0.1, 70); break;
      case "home": dust(G.goat.x, G.goat.y + 12, 5, -PI / 2, 1.6, 60); break;
      case "frenzy":
        banner = { s: "DÊ HĂNG!", t: time }; doShake(9); ring(e.x, e.y, 150, "#ff7a1c", 0.55, 12); ring(e.x, e.y, 95, MAI, 0.4, 8); dust(e.x, e.y + 10, 16, -PI / 2, PI, 210);
        face.dizzy = 0; drumT = 0; drumN = 0; sfx.frenzy(); buzz(40); if (!reduce) freeze += 0.1;
        break;
      case "frenzyend": dust(G.goat.x, G.goat.y, 8, -PI / 2, PI, 90); break;
      case "leak":
        bars = e.bars; bend = { x: e.x, t: time, amp: reduce ? 5 : 26 }; snapT = time; jolt = time; doShake(8); sfx.leak(); buzz(60);
        for (let i = many(e.k === "lu" ? 12 : 8); i--;) shard(e.x, e.y, e.k, 0, -160);
        for (let i = many(12); i--;) bit("dust", 15 + i * 30, 552, { vx: rnd(-20, 20), vy: rnd(-190, -110), s: rnd(5, 9), max: 0.5 });
        for (let i = many(6); i--;) bit("chip", e.x + rnd(-30, 30), 566, { vx: rnd(-120, 120), vy: rnd(-60, 160), g: 200, s: rnd(5, 9), c: "#c8cc4c", vr: rnd(-12, 12), max: 0.7 });
        if (e.bars === 1) say("last", "Rào sắp đổ!", 2.4, { danger: true, always: true }); else if (e.bars > 0) say("leak" + e.bars, "Rào còn " + e.bars + " cây", 1.8, { danger: true, always: true });
        break;
      case "over": startDying(); break;
    }
  }
  function onBreak(e) {
    chainFx.n = e.n; chainFx.t = time; chainFx.end = 1e9;
    if (e.n === 3 && firstHit) callout = { s: "Trúng tim!", t: time, dur: 0.75, gold: true }; // chỉ khen khi niêu đầu tiên trúng tim và cú đó ra chuỗi
    for (let i = many(e.k === "lu" ? 12 : 8 + ((Math.random() * 3) | 0)); i--;) shard(e.x, e.y, e.k, e.vx, e.vy);
    bit("burst", e.x, e.y, { s: e.k === "nieu" ? 25 : e.k === "lu" ? 48 : 32, max: 0.11, drag: 0 });
    dust(e.x, e.y, 5, 0, PI, 90); sfx.clink(e.n, e.k);
    if (e.k === "giay") {
      ring(e.x, e.y, C.POT.giay.blast + 12, "#ef4f7a", 0.36, 9); doShake(4);
      for (let i = many(20); i--;) { const a = rnd(0, TAU), v = rnd(90, 300); bit("chip", e.x, e.y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 120, s: rnd(2.6, 4.6), c: SHARD.giay[i % 4], vr: rnd(-10, 10), max: rnd(0.5, 0.95) }); }
    }
    if (e.k === "lu") {
      ring(e.x, e.y, C.POT.lu.blast + 14, "#38b6cf", 0.5, 16); ring(e.x, e.y, C.POT.lu.blast - 14, "#d8f6f5", 0.42, 7); doShake(6);
      for (let i = many(18); i--;) { const a = rnd(0, TAU), v = rnd(110, 280); bit("drop", e.x, e.y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rnd(3, 6), c: i % 3 ? "#38b6cf" : "#d8f6f5", max: rnd(0.35, 0.65) }); }
    }
    if (e.n >= 6 && zoomT <= 0) { zoomT = 0.3; zoomX = e.x; zoomY = e.y; }
    if (e.n >= 3) doShake(Math.min(5, 1 + e.n * 0.4));
  }
  function doShake(a) { if (!reduce) shake = Math.max(shake, a); }
  function buzz(ms) { try { if (!muted && !reduce && typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* bỏ qua */ } }

  // ---------- Vòng lặp ----------
  function shotOf(p) { return { sx: p.sx, sy: p.sy, x: p.x, y: p.y, dragged: p.dragged, kind: p.kind, held: p.held, pot: p.pot }; }
  function updateAim() {
    aim = null;
    if (mode !== "play" || paused) return;
    const raw = press ? G.shotAngle(shotOf(press)) : kb.on ? kb.a : null;
    if (raw === null) return;
    const a = G.assist(raw), v = G.preview(a);
    aim = { a, hit: v.hit, path: v.path, ready: G.breath >= 1 };
    if (v.hit && v.hit.perfect && G.launches && G.frenzy <= 0 && (!hint || time > hint.until)) say("gold", "Vạch vàng là trúng tim", 2.4);
  }
  function timeScale(rdt) { // chỉ chậm khi giữ ngắm lâu hơn 0,12 giây; quỹ chậm 0,5 giây, thả tay thì hồi 0,4 giây mỗi giây; chạm nhẹ không bao giờ chậm
    let want = 1;
    const h = press || (kb.l || kb.r ? kb : null);
    if (h && G.launches) { h.t += rdt; if (h.t > C.SLOW_AFTER && slowUsed < C.SLOW_MAX && aim) { want = C.SLOW; slowUsed += rdt; } }
    else if (!h) slowUsed = Math.max(0, slowUsed - C.SLOW_REFILL * rdt);
    slow += (want - slow) * Math.min(1, (rdt / C.SLOW_EASE) * 2);
    if (Math.abs(want - slow) < 0.02) slow = want;
    return slow;
  }
  function frame(now) {
    const raw = Math.max(0, (now - (last || now)) / 1000), rdt = Math.min(0.05, raw);
    last = now;
    if (!paused) {
      time += rdt;
      if (press) press.held += Math.min(0.25, raw); // chỉ tăng theo khung hình, nên thả tay ra đúng cái vạch vừa thấy
      if (mode === "play") {
        if (kb.l !== kb.r) { kb.on = true; kb.a += (kb.r ? 1 : -1) * ((120 * PI) / 180) * rdt; }
        const sc = timeScale(rdt);
        let dt = rdt;
        if (freeze > 0) { const f = Math.min(freeze, dt); freeze -= f; dt -= f; }
        acc += dt * sc;
        while (acc >= DT && mode === "play") {
          acc -= DT; G.step(DT);
          for (const e of G.take()) onEvent(e);
          if (freeze > 0) { acc = 0; break; }
        }
        for (const p of G.pots) if (p.armed > 0 && Math.random() < rdt * sc * 40 && !reduce) bit("dust", p.x, p.y + 6, { s: 4.5, max: 0.35 });
        if (G.goat.state === "ram" && Math.random() < rdt * sc * 45) dust(G.goat.x, G.goat.y + 12, 1, 0, PI, 20);
        if (G.frenzy > 0) { drumT -= rdt; if (drumT <= 0) { drumT += 0.17; sfx.drum(drumN++); } }
      } else if (mode === "dying" || mode === "over") { // rào đổ, niêu tràn qua rồi thôi
        deadT += rdt; acc = 0;
        for (const p of G.pots) { p.armed = 0; if (p.y < 900) p.y += Math.min(220, 60 + deadT * 160) * rdt; }
        G.goat.x += (180 - G.goat.x) * Math.min(1, rdt * 3); G.goat.y += (505 - G.goat.y) * Math.min(1, rdt * 5);
      }
      updateAim(); updateFace(rdt * (freeze > 0 ? 0.2 : 1)); updateParts(rdt * (freeze > 0 ? 0.25 : slow));
      shake = Math.max(0, shake - rdt * 26); zoomT = Math.max(0, zoomT - rdt);
    }
    render();
    if (mode === "play") hud();
    requestAnimationFrame(frame);
  }
  function updateParts(dt) {
    for (const s of shards) {
      if (!s.on) continue;
      if (s.down) { s.life -= dt; if (s.life <= 0) s.on = false; continue; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.vz -= 900 * dt; s.rot += s.vr * dt;
      if (s.x < 3 || s.x > C.W - 3) { s.vx *= -0.5; s.x = Math.max(3, Math.min(C.W - 3, s.x)); }
      if (s.z <= 0) { s.z = 0; if (s.vz < -120) { s.vz *= -0.35; s.vx *= 0.5; s.vy *= 0.5; } else s.down = true; }
    }
    for (const p of bits) { if (!p.on) continue; p.life += dt; if (p.life >= p.max) { p.on = false; continue; } const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy = p.vy * f + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
    for (let i = rings.length - 1; i >= 0; i--) { rings[i].t += dt; if (rings[i].t >= rings[i].dur) rings.splice(i, 1); }
  }

  // ---------- Bảng số ----------
  function hud(force) {
    const fz = G.frenzy > 0, u = fz ? G.frenzy / C.FRENZY_T : G.frenzyCount / G.frenzyGoal, w = Math.round(u * 54);
    while (flies.length && time - flies[0].t >= flies[0].dur) { flies.shift(); popT = time; }
    let shown = G.score; if (mode === "play" && !reduce) for (const f of flies) shown -= f.n; // điểm thưởng chỉ cộng lên bảng lúc bay tới nơi
    const pop = time - popT < 0.3;
    const key = shown + "|" + pop + "|" + w + "|" + fz + "|" + (G.frenzyGoal - G.frenzyCount <= 5);
    if (!force && key === hudKey) return;
    hudKey = key;
    $("score").textContent = R.fmt(shown); $("score").className = pop ? "pop" : ""; $("best").textContent = R.fmt(Math.max(best, shown));
    $("hornfill").setAttribute("width", String(w)); $("hornfill").setAttribute("fill", fz ? "#e2482f" : "#f2a51a");
    $("horn").setAttribute("class", "horn" + (fz || G.frenzyGoal - G.frenzyCount <= 5 ? " near" : ""));
  }
  function showButtons() {
    $("mute").setAttribute("aria-pressed", muted ? "true" : "false"); $("mute").setAttribute("aria-label", muted ? "Bật âm" : "Tắt âm");
    $("pause").setAttribute("aria-pressed", paused ? "true" : "false"); $("pause").setAttribute("aria-label", paused ? "Chơi tiếp" : "Tạm dừng"); $("pause").disabled = mode !== "play";
    $("motion").textContent = "Giảm chuyển động: " + (reduce ? "bật" : "tắt"); $("motion").setAttribute("aria-pressed", reduce ? "true" : "false");
  }

  // Dải nền dưới canvas (chỗ chừa cho thao tác vuốt về màn hình chính) đổi màu theo nắng.
  function paintPage() { if (document.body) document.body.className = skyN() ? "sky" + skyN() : ""; }

  // ---------- Bắt đầu, tạm dừng, kết thúc ----------
  function start() {
    G = new R.Game((Math.random() * 4294967296) >>> 0);
    mode = "play"; paused = false; press = null; acc = 0; slow = 1; freeze = 0; freezeUsed = 0; shake = 0; zoomT = 0; deadT = 0;
    kb = { on: false, a: -PI / 2, l: false, r: false, t: 0 };
    chainFx = { n: 0, t: -9, end: -9 }; callout = banner = hint = firstHit = null; seen = {}; flies = []; slowUsed = 0; tired = warnT = popT = -9; paintPage(); bars = C.BARS; bend.t = snapT = -9;
    Object.assign(face, { squash: 0, dizzy: 0, proud: 0, glow: 0, flash: 0, grow: 0 });
    for (const s of shards) s.on = false; for (const b of bits) b.on = false; rings.length = 0;
    clearTimeout(overTimer);
    $("title").hidden = true; $("over").hidden = true; $("toast").className = ""; $("toast").textContent = "";
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    showButtons(); hud(true); sfx.start();
  }
  function startDying() {
    mode = "dying"; press = null; kb.on = kb.l = kb.r = false; deadT = 0; aim = null; freeze = 0; slow = 1; banner = null; flies = [];
    doShake(12); sfx.over(); buzz(120);
    for (let i = many(26); i--;) bit("chip", rnd(10, 350), 566, { vx: rnd(-160, 160), vy: rnd(-220, 60), g: 420, s: rnd(5, 10), c: i % 2 ? "#c8cc4c" : "#a9b83a", vr: rnd(-12, 12), max: rnd(0.7, 1.2) });
    overAt = performance.now(); showButtons(); hud(true);
    overTimer = setTimeout(gameOver, 850);
  }
  function gameOver() {
    mode = "over";
    const old = best, rec = G.score > best;
    if (rec) { best = G.score; save("best", best); }
    $("over-dare").textContent = R.dareLine(G);
    $("over-stats").textContent = R.fmt(G.score) + " điểm · " + G.broken + " niêu vỡ · trụ " + Math.floor(G.t) + " giây";
    $("over-rank").textContent = R.rankLine(G.maxChain);
    $("over-near").textContent = R.nearMiss(G, old);
    $("over-best").textContent = rec && old ? "Kỷ lục mới!" : "Kỷ lục: " + R.fmt(best); // ván đầu tiên thì chưa có gì để phá
    $("over-best").className = rec && old ? "best record" : "best";
    $("over").hidden = false; $("best").textContent = R.fmt(best);
    overAt = performance.now();
    const b = $("again"); b.disabled = true;
    setTimeout(() => { b.disabled = false; if (usedKeys && b.focus) b.focus({ preventScroll: true }); }, 700);
    if (rec && old) sfx.record();
    showButtons();
  }
  function pause() {
    if (mode !== "play" || paused) return;
    paused = true; press = null; kb.l = kb.r = false; aim = null;
    $("toast").textContent = "Tạm nghỉ. Chạm để chơi tiếp."; $("toast").className = "show"; showButtons();
  }
  function resume() { if (!paused) return; paused = false; last = 0; slow = 1; $("toast").className = ""; $("toast").textContent = ""; showButtons(); }

  // ---------- Thao tác: ngón tay ở bất kỳ đâu ngoài các nút ----------
  function toField(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left - ox) / k, y: (e.clientY - r.top - oy) / k }; }
  const onButton = (e) => !!(e.target && e.target.closest && e.target.closest("button,a,.card"));
  document.addEventListener("pointerdown", (e) => {
    usedKeys = false;
    if (onButton(e) || mode !== "play") return;
    if (e.button > 0) return;
    if (e.preventDefault) e.preventDefault();
    if (paused) { resume(); return; }           // chạm này chỉ để chơi tiếp, không húc
    // Ngón mới luôn thay ngón cũ: gõ hai ngón cái được, mà lỡ mất một pointerup cũng không bị kẹt.
    if (!muted) { try { ac(); } catch (err) { /* bỏ qua */ } }
    const p = toField(e);
    press = { id: e.pointerId, sx: p.x, sy: p.y, x: p.x, y: p.y, dragged: false, kind: R.touchKind(G, p.x, p.y), pot: (R.potAt(G, p.x, p.y) || {}).id, held: 0, t: 0 };
    kb.on = false;
  });
  document.addEventListener("pointermove", (e) => {
    if (!press || e.pointerId !== press.id) return;
    const p = toField(e); press.x = p.x; press.y = p.y;
    if (Math.hypot(p.x - press.sx, p.y - press.sy) >= C.DRAG_MIN) press.dragged = true;
  });
  document.addEventListener("pointerup", (e) => {
    if (!press || e.pointerId !== press.id) return;
    const p = toField(e); press.x = p.x; press.y = p.y;
    if (Math.hypot(p.x - press.sx, p.y - press.sy) >= C.DRAG_MIN) press.dragged = true;
    const s = shotOf(press); press = null; aim = null;
    if (mode === "play" && !paused) { G.request(s); for (const ev of G.take()) onEvent(ev); }
  });
  document.addEventListener("pointercancel", (e) => { if (press && e.pointerId === press.id) { press = null; aim = null; } });
  document.addEventListener("contextmenu", (e) => { if (!onButton(e)) e.preventDefault(); });

  // Bàn phím. Phím đã giữ từ trước lúc thua không được bấm "Chan đê!" giùm người chơi.
  const downAt = {};
  let swallow = false, usedKeys = false;
  const isGo = (q) => q === " " || q === "Spacebar" || q === "Enter";
  document.addEventListener("keydown", (e) => {
    usedKeys = true;
    const q = e.key;
    if (!e.repeat) downAt[q] = performance.now();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (q === "m" || q === "M") { if (!e.repeat) toggleMute(); return; }
    if (q === "p" || q === "P") { if (!e.repeat) { if (paused) resume(); else pause(); } return; }
    const btn = e.target && e.target.tagName === "BUTTON";
    if (mode !== "play") {
      if (!isGo(q)) return;
      if (e.repeat || (mode !== "title" && !(downAt[q] > overAt))) { e.preventDefault(); return; }
      if (btn || (e.target && e.target.tagName === "A")) return; // để nút tự xử lý
      e.preventDefault();
      if (mode === "title") start(); else if (mode === "over" && !$("again").disabled) start();
      return;
    }
    if (btn && isGo(q)) return;
    if (q === "ArrowLeft" || q === "a" || q === "A") { e.preventDefault(); if (!kb.l) { kb.t = 0; } if (!paused) { kb.l = true; kb.on = true; } }
    else if (q === "ArrowRight" || q === "d" || q === "D") { e.preventDefault(); if (!kb.r) { kb.t = 0; } if (!paused) { kb.r = true; kb.on = true; } }
    else if (isGo(q)) {
      e.preventDefault(); if (e.repeat) return;
      if (paused) { resume(); return; }
      kb.on = true; G.request(kb.a); for (const ev of G.take()) onEvent(ev);
    }
  });
  document.addEventListener("keyup", (e) => {
    const q = e.key;
    if (q === "ArrowLeft" || q === "a" || q === "A") kb.l = false;
    if (q === "ArrowRight" || q === "d" || q === "D") kb.r = false;
    if (isGo(q) && overAt >= 0 && mode !== "play" && !(downAt[q] > overAt)) { swallow = true; e.preventDefault(); setTimeout(() => { swallow = false; }, 0); }
  });
  function toggleMute() { muted = !muted; save("mute", muted ? "1" : "0"); showButtons(); if (!muted) tone(880, 0.08, "triangle", 0.06); }
  const unfocus = (e) => { if (e && e.detail > 0 && e.currentTarget && e.currentTarget.blur) e.currentTarget.blur(); };
  $("mute").addEventListener("click", (e) => { toggleMute(); unfocus(e); });
  $("pause").addEventListener("click", (e) => { if (paused) resume(); else pause(); unfocus(e); });
  $("motion").addEventListener("click", (e) => { reduce = !reduce; save("motion", reduce ? "1" : "0"); shake = freeze = zoomT = 0; showButtons(); unfocus(e); });
  $("start").addEventListener("click", () => { if (mode === "title") start(); });
  $("again").addEventListener("click", () => { if (mode === "over" && !$("again").disabled && !swallow) start(); });
  window.addEventListener("blur", () => { press = null; kb.l = kb.r = false; pause(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { press = null; kb.l = kb.r = false; pause(); } });
  window.addEventListener("resize", resize);

  resize();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => { const r = canvas.getBoundingClientRect(); if (Math.abs(r.width - W) > 0.5 || Math.abs(r.height - H) > 0.5) resize(); }).observe(canvas);
  showButtons(); hud(true);
  requestAnimationFrame(frame);
  // Cổng chỉ đọc cho kiểm thử giao diện và dựng ảnh thử.
  window.DeHucUI = {
    state: () => G, mode: () => mode, paused: () => paused, reduced: () => reduce, aim: () => aim, press: () => press, kb: () => kb, slow: () => slow,
    view: () => ({ k, ox, oy, land }), hint: () => { const h = mode === "play" ? currentHint() : null; return h ? h.s : ""; }, fmt: R.fmt, frozen: () => freeze, light: () => [skyN(), skyU()], grow: () => face.grow, flies: () => flies.length, callout: () => (callout ? callout.s : ""),
    particles: () => shards.filter((s) => s.on).length + bits.filter((b) => b.on).length + rings.length, drawGoat,
  };
})();

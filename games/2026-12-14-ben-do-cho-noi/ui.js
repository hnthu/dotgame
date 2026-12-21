"use strict";
// Bến Đò Chợ Nổi: vẽ canvas, hoạt họa, hạt, âm thanh và thao tác.
(function () {
  const G = window.BenDo;
  const $ = (id) => document.getElementById(id);
  const canvas = $("stage");
  const ctx = canvas.getContext("2d");
  const BEST_KEY = "dotgame:ben-do-cho-noi:best";
  const reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  // Màu và hình riêng cho từng loại hàng, để không chỉ dựa vào màu.
  const LOOK = [
    { body: "#5cb85c", dark: "#2f7a33", glyph: "leaf" },
    { body: "#4aa3df", dark: "#22618f", glyph: "fish" },
    { body: "#f2994a", dark: "#a95a17", glyph: "fruit" },
    { body: "#e8c547", dark: "#977c16", glyph: "banh" },
    { body: "#b27b4f", dark: "#6c4325", glyph: "jar" },
    { body: "#f3e7c9", dark: "#a8946a", glyph: "basket" },
    { body: "#f3e7c9", dark: "#a8946a", glyph: "coin" },
  ];

  let W = 360, H = 640, dpr = 1;
  const L = { riverTop: 180, riverBot: 460, cs: 54, sw: 64, x0: 20, gaugeX: 22, boatW: 200, boatH: 46, bx: 190 };
  let s = null, running = false, last = 0, time = 0;
  let best = readBest();
  const MUTE_KEY = "dotgame:ben-do-cho-noi:mute";
  let muted = readFlag(MUTE_KEY), audio = null;
  const vis = new Map();       // id hàng → vị trí đang vẽ
  const parts = [];
  const MAX_PARTS = reduce ? 60 : 170;
  const floats = [], ghosts = [], ripples = [], boats = [];
  let shake = 0, flash = 0, flashColor = "255,207,107", boatJolt = 0, levelGlow = 0;
  let hintStage = 0, crossLabel = "", frameDt = 0;

  // ---------- Kích thước ----------
  function resize() {
    const rect = canvas.getBoundingClientRect();
    W = Math.max(200, rect.width || 360);
    H = Math.max(240, rect.height || 640);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    L.sw = Math.min(78, (W - 16) / G.SLOTS);
    L.cs = Math.max(30, Math.min(L.sw - 8, 62, H * 0.1));
    L.x0 = (W - L.sw * G.SLOTS) / 2;
    const bank = L.cs + 34;                    // chỗ cho thùng, thanh hạn và mép bờ
    L.riverTop = Math.max(bank + 8, H * 0.24);
    L.riverBot = Math.min(H - bank - 4, H * 0.78);
    if (L.riverBot - L.riverTop < 120) { L.riverTop = H / 2 - 60; L.riverBot = H / 2 + 60; }
    L.gaugeX = 18;
    L.boatW = Math.min(W * 0.6, 230, (L.riverBot - L.riverTop) * 1.8);
    L.boatH = Math.max(24, Math.min(52, L.boatW * 0.24, (L.riverBot - L.riverTop) * 0.3));
    L.bx = W / 2 + 12;
    if (!boats.length) for (let i = 0; i < 3; i++) boats.push({ x: Math.random() * W, k: Math.random(), v: (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 10) });
  }

  // ---------- Âm thanh tự tổng hợp ----------
  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended" && audio.resume) audio.resume();
      const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(vol || 0.1, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audio.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* không có âm thanh vẫn chơi được */ }
  }
  const sfx = {
    load: (k) => tone(420 + k * 90, 0.09, "triangle", 0.09, 560 + k * 110),
    unload: () => tone(500, 0.08, "triangle", 0.06, 330),
    reserve: () => tone(880, 0.07, "sine", 0.05, 1100),
    no: () => tone(200, 0.16, "square", 0.04, 150),
    depart: () => { tone(150, 0.35, "sawtooth", 0.035, 260); tone(330, 0.2, "sine", 0.04, 440); },
    deliver: (k, m) => setTimeout(() => tone(620 + m * 50 + k * 120, 0.13, "triangle", 0.09, 900 + m * 60 + k * 140), k * 80),
    full: () => [784, 988, 1175].forEach((f, i) => setTimeout(() => tone(f, 0.12, "sine", 0.06), 260 + i * 60)),
    ret: () => { tone(990, 0.1, "sine", 0.06); setTimeout(() => tone(1320, 0.12, "sine", 0.05), 80); },
    two: () => [660, 880, 1320].forEach((f, i) => setTimeout(() => tone(f, 0.14, "triangle", 0.08), i * 70)),
    late: () => { tone(180, 0.32, "sawtooth", 0.07, 70); tone(110, 0.3, "square", 0.04, 60); },
    tideUp: () => tone(523, 0.12, "sine", 0.05, 784),
    level: () => [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.2, "triangle", 0.08), i * 75)),
    over: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.28, "triangle", 0.08), i * 160)),
  };

  // ---------- Hạt và chữ bay ----------
  function addPart(p) { if (parts.length >= MAX_PARTS) parts.shift(); parts.push(p); }
  function burst(x, y, n, color, speed, kind, g) {
    const k = reduce ? Math.ceil(n / 3) : n;
    for (let i = 0; i < k; i++) {
      const a = Math.random() * 6.283, v = speed * (0.4 + Math.random() * 0.8);
      addPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3, life: 0, max: 0.5 + Math.random() * 0.5,
        size: 1.5 + Math.random() * 3, color, kind: kind || "dot", g: g == null ? 260 : g });
    }
  }
  function splash(x, y, n) {
    const k = reduce ? Math.ceil(n / 3) : n;
    for (let i = 0; i < k; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 60 + Math.random() * 90;
      addPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.45 + Math.random() * 0.3,
        size: 1.5 + Math.random() * 2.5, color: "200,240,235", kind: "dot", g: 320 });
    }
  }
  function floatText(x, y, text, color, size) { floats.push({ x, y, text, color, size: size || 17, life: 0, max: 1.15 }); }
  function doShake(a) { if (!reduce) shake = Math.max(shake, a); }
  function doFlash(a, color) { if (!reduce) { flash = Math.max(flash, a); flashColor = color || "255,207,107"; } }
  function toast(msg, danger, ms) {
    const el = $("toast");
    el.textContent = msg;
    el.className = "show" + (danger ? " danger" : "");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { el.className = ""; }, ms || 1500);
  }

  // ---------- Vị trí ----------
  function slotPos(side, i) {
    const x = L.x0 + L.sw * (i + 0.5);
    const y = side === 0 ? L.riverTop - L.cs / 2 - 18 : L.riverBot + L.cs / 2 + 8;
    return { x, y };
  }
  function seatCrate() { return Math.min(L.cs, seatW() * 0.95) * 0.82; }
  function dockY(side) {
    return side === 0 ? L.riverTop + L.boatH * 0.42 + seatCrate() * 0.5 + 16 : L.riverBot - L.boatH * 0.4 - 10;
  }
  function boatPos() {
    if (!s) return { x: L.bx, y: dockY(0) + Math.sin(time * 1.6) * 2 };
    let y;
    if (s.boat.moving) {
      const p = Math.min(1, s.boat.p), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      y = dockY(s.boat.from) + (dockY(s.boat.to) - dockY(s.boat.from)) * e;
    } else y = dockY(s.side);
    return { x: L.bx + Math.sin(time * 0.9) * 2, y: y + Math.sin(time * 1.6) * 2 + boatJolt * Math.sin(time * 40) * 3 };
  }
  function seatW() { return L.boatW * 0.25; }
  function seatPos(start, size) {
    const b = boatPos(), w = seatW();
    const c = start + size / 2 - G.BOAT_CAP / 2;
    return { x: b.x + c * w * 1.05, y: b.y - L.boatH * 0.42 };
  }
  function cargoSeats() {
    const out = [];
    let k = 0;
    for (const it of s.cargo) { out.push({ it, start: k }); k += it.size; }
    return out;
  }

  // ---------- Sự kiện từ luật chơi ----------
  function handleEvents() {
    for (const ev of s.events) {
      const it = ev.item;
      if (ev.kind === "spawn" || ev.kind === "return") {
        const p = slotPos(it.side, it.slot);
        vis.set(it.id, { x: p.x, y: p.y - 30, born: time });
        if (ev.kind === "return") {
          burst(p.x, p.y, 16, "127,224,208", 140, "spark");
          floatText(p.x, p.y - L.cs * 0.7, "↩ Đơn chở về ×2", "#7fe0d0", 15);
          sfx.ret();
          if (hintStage < 3) { hintStage = 3; toast("Đơn chở về được ×2 điểm. Chở ngay chuyến sau để được Hai chiều!", false, 2600); }
        } else burst(p.x, p.y, 6, "255,240,200", 60);
      } else if (ev.kind === "load") {
        const p = vis.get(it.id);
        if (p) splash(p.x, p.y + 10, 4);
        sfx.load(ev.seat || 0);
        if (hintStage < 1) { hintStage = 1; toast("Giờ bấm Qua sông", false, 1600); }
      } else if (ev.kind === "unload") {
        sfx.unload();
      } else if (ev.kind === "reserve") {
        const p = slotPos(it.side, it.slot);
        floatText(p.x, p.y - L.cs * 0.7, "Hẹn đón", "#ffcf6b", 14);
        sfx.reserve();
      } else if (ev.kind === "unreserve") {
        sfx.unload();
      } else if (ev.kind === "full") {
        const p = slotPos(it.side, it.slot);
        floatText(p.x, p.y - L.cs * 0.7, "Đò hết chỗ", "#ffb3a6", 15);
        sfx.no();
      } else if (ev.kind === "heavy") {
        const b = boatPos();
        boatJolt = 0.6;
        floatText(b.x, b.y - L.boatH, "Nước ròng: chở tối đa " + ev.lim + " ô", "#ffb3a6", 16);
        sfx.no();
      } else if (ev.kind === "stuck") {
        const b = boatPos();
        boatJolt = 0.6;
        floatText(b.x, b.y - L.boatH, "Nước cạn, đò mắc cạn. Đợi nước lên", "#ffb3a6", 15);
        sfx.no();
      } else if (ev.kind === "depart") {
        const b = boatPos();
        splash(b.x - L.boatW * 0.45, b.y + 6, 8);
        ripples.push({ x: b.x, y: b.y, r: 10, life: 0 });
        sfx.depart();
        if (hintStage < 2) { hintStage = 2; setTimeout(() => { if (running) toast("Mẹo: chạm hàng bờ bên kia để hẹn đón", false, 2200); }, 1600); }
      } else if (ev.kind === "arrive") onArrive(ev);
      else if (ev.kind === "late") {
        const p = slotPos(ev.where, it.slot);
        const c = LOOK[it.kind];
        burst(p.x, p.y, 18, hexRgb(c.body), 200);
        floatText(p.x, p.y - L.cs * 0.7, "Trễ hẹn!", "#ff7a66", 20);
        ghosts.push({ it, x: p.x, y: p.y, life: 0, max: 0.8, sink: true });
        vis.delete(it.id);
        doShake(9); doFlash(0.22, "255,90,70");
        sfx.late();
        if (ev.lives === 1) toast("Còn một nón cuối!", true);
      } else if (ev.kind === "tide") {
        if (ev.to > ev.from) {
          sfx.tideUp();
          ripples.push({ x: L.gaugeX, y: gaugeWaterY(), r: 4, life: 0 });
        }
      } else if (ev.kind === "level") {
        levelGlow = 1;
        burst(W / 2, L.riverTop + 30, 40, "255,207,107", 260, "spark");
        doFlash(0.25);
        toast("Con nước " + (ev.level + 1) + (ev.life ? " · trả lại một nón" : "") + (ev.level === 3 ? " · có lúc nước cạn hẳn" : ""), false, 2000);
        sfx.level();
      } else if (ev.kind === "over") {
        setTimeout(gameOver, 800);
      }
    }
    s.events.length = 0;
    updateHud();
  }

  function onArrive(ev) {
    const b = boatPos();
    splash(b.x + L.boatW * 0.45, b.y + 6, 10);
    ripples.push({ x: b.x, y: b.y, r: 14, life: 0 });
    let k = 0;
    for (const d of ev.items) {
      const p = vis.get(d.item.id) || b;
      const to = { x: p.x + (Math.random() - 0.5) * 30, y: ev.side === 0 ? L.riverTop - L.cs * 0.9 : L.riverBot + L.cs * 1.1 };
      ghosts.push({ it: d.item, x: p.x, y: p.y, tx: to.x, ty: to.y, life: 0, max: 0.6 });
      vis.delete(d.item.id);
      burst(p.x, p.y, d.two ? 26 : 12, "255,214,90", 180, "spark");
      floatText(p.x, p.y - 20 - k * 4, "+" + d.points, d.item.ret ? "#7fe0d0" : "#fff1c2", 17);
      if (d.two) { floatText(p.x, p.y - 44, "Hai chiều!", "#7fe0d0", 18); sfx.two(); }
      sfx.deliver(k, ev.mult);
      k++;
    }
    if (ev.full) { floatText(b.x, b.y - L.boatH * 1.6, "Đò đầy +" + G.FULL_BOAT, "#ffcf6b", 18); sfx.full(); }
    if (!ev.empty && ev.mult >= 2) {
      floatText(b.x + L.boatW * 0.35, b.y + L.boatH * 0.2, "×" + ev.mult, "#ffcf6b", 20 + ev.mult * 2);
      if (ev.mult >= 4) doShake(3);
    }
    if (ev.empty && s.trips > 1 && ev.chain === 0 && s.bestChain > 1) floatText(b.x, b.y - L.boatH, "Chuyến trống, mất chuỗi", "#cfe6de", 14);
  }

  function hexRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255);
  }

  // ---------- Vẽ ----------
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  function tideH() { return s ? G.tideHeight(s) : 0.5 + 0.5 * Math.sin(time * 0.6); }

  function drawRiver() {
    const top = L.riverTop, bot = L.riverBot, h = tideH();
    const g = ctx.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, "#2f8f86"); g.addColorStop(0.5, "#1f6f6a"); g.addColorStop(1, "#2a8178");
    ctx.fillStyle = g;
    ctx.fillRect(0, top - 10, W, bot - top + 20);
    // sóng chạy ngang
    ctx.strokeStyle = "rgba(220,255,250,.16)"; ctx.lineWidth = 1.5;
    const rows = 7;
    for (let r = 0; r < rows; r++) {
      const y = top + 18 + (r / (rows - 1)) * (bot - top - 36);
      ctx.beginPath();
      for (let x = 0; x <= W; x += 12) {
        const yy = y + Math.sin(x * 0.05 + time * (1.2 + r * 0.1) + r) * 2.5;
        x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
      }
      ctx.stroke();
    }
    // ghe bẹo trôi xa xa
    for (const o of boats) {
      if (!reduce) o.x += o.v * frameDt;
      if (o.x < -60) o.x = W + 50; if (o.x > W + 60) o.x = -50;
      const y = top + 30 + o.k * (bot - top - 60);
      ctx.fillStyle = "rgba(10,40,38,.35)";
      ctx.beginPath(); ctx.ellipse(o.x, y, 26, 5, 0, 0, 6.283); ctx.fill();
      ctx.strokeStyle = "rgba(10,40,38,.35)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(o.x + 6, y); ctx.lineTo(o.x + 6, y - 26); ctx.stroke();
      ctx.fillStyle = "rgba(10,40,38,.35)";
      ctx.beginPath(); ctx.arc(o.x + 6, y - 28, 4, 0, 6.283); ctx.fill();
    }
    // bãi bùn lộ ra khi nước ròng, ở mép hai bờ
    const mud = (1 - h) * 14;
    ctx.fillStyle = "rgba(122,92,58,.55)";
    ctx.fillRect(0, top - 2, W, mud);
    ctx.fillRect(0, bot + 2 - mud, W, mud);
    // gợn tròn
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      ctx.strokeStyle = "rgba(220,255,250," + (0.5 * (1 - rp.life)) + ")"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(rp.x, rp.y, rp.r + rp.life * 70, (rp.r + rp.life * 70) * 0.35, 0, 0, 6.283); ctx.stroke();
    }
  }

  function drawBanks() {
    // Bến Chợ phía trên: sàn gỗ, mái sạp sọc
    const top = L.riverTop;
    let g = ctx.createLinearGradient(0, 0, 0, top);
    g.addColorStop(0, "#f7c98b"); g.addColorStop(0.45, "#e9a865"); g.addColorStop(1, "#8b5a34");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, top);
    const awnY = Math.max(4, top - L.cs - 58);
    for (let x = 0, k = 0; x < W; x += 72, k++) {
      for (let st = 0; st < 6; st++) {
        ctx.fillStyle = st % 2 ? "#fff3dc" : (k % 2 ? "#d94b3b" : "#2c8f7e");
        ctx.fillRect(x + st * 11, awnY, 11, 16);
      }
      ctx.fillStyle = "rgba(60,30,15,.35)"; ctx.fillRect(x, awnY + 16, 66, 4);
    }
    // cây bẹo treo trái cây, dấu hiệu chợ nổi
    const px = W - 26;
    ctx.strokeStyle = "#5b3a22"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px, top); ctx.lineTo(px, Math.max(2, awnY - 8)); ctx.stroke();
    ctx.fillStyle = "#f2994a"; ctx.beginPath(); ctx.arc(px - 6, awnY + 2, 5, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#5cb85c"; ctx.beginPath(); ctx.arc(px + 6, awnY + 8, 5, 0, 6.283); ctx.fill();
    // sàn gỗ
    ctx.fillStyle = "#7a4b2b"; ctx.fillRect(0, top - 12, W, 12);
    ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 22) { ctx.beginPath(); ctx.moveTo(x, top - 12); ctx.lineTo(x, top); ctx.stroke(); }
    label(L.x0 + 4, awnY + 32, "BẾN CHỢ", s && !s.boat.moving && s.side === 0);

    // Bến Cồn phía dưới: cỏ, dừa
    const bot = L.riverBot;
    g = ctx.createLinearGradient(0, bot, 0, H);
    g.addColorStop(0, "#5f8f3e"); g.addColorStop(1, "#2f5a2a");
    ctx.fillStyle = g;
    ctx.fillRect(0, bot, W, H - bot);
    ctx.fillStyle = "#7a4b2b"; ctx.fillRect(0, bot, W, 6);
    for (let i = 0; i < 3; i++) {
      const tx = (i + 0.5) * (W / 3) + (i - 1) * 18, ty = H + 10;
      ctx.strokeStyle = "rgba(30,50,25,.5)"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + 10, ty - 40, tx + 4, ty - 70); ctx.stroke();
      ctx.fillStyle = "rgba(30,60,25,.55)";
      for (let f = 0; f < 5; f++) {
        const a = -Math.PI / 2 + (f - 2) * 0.6 + Math.sin(time + i) * 0.05;
        ctx.beginPath(); ctx.ellipse(tx + 4 + Math.cos(a) * 18, ty - 70 + Math.sin(a) * 10, 18, 4, a, 0, 6.283); ctx.fill();
      }
    }
    label(L.x0 + 4, Math.min(H - 8, bot + L.cs + 46), "BẾN CỒN", s && !s.boat.moving && s.side === 1);
  }

  function label(x, y, text, on) {
    ctx.font = "800 11px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillStyle = on ? "#fff7d6" : "rgba(255,247,214,.6)";
    ctx.fillText(text + (on ? " · đò đang đậu" : ""), x, y);
  }

  function gaugeTop() { return L.riverTop + 16; }
  function gaugeBot() { return L.riverBot - 16; }
  function gaugeWaterY() { return gaugeBot() - tideH() * (gaugeBot() - gaugeTop()); }

  function drawGauge() {
    const x = L.gaugeX, t = gaugeTop(), b = gaugeBot(), hgt = b - t;
    ctx.fillStyle = "#e9dcc0"; rr(x - 7, t - 6, 14, hgt + 12, 4); ctx.fill();
    const dry = s ? G.params(s.level).dry : false;
    const marks = [[0.08, "1"], [0.42, "2"], [0.75, "3"]];
    // vùng giới hạn chở: số to, vạch đậm
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let i = 0; i < marks.length; i++) {
      const y0 = b - marks[i][0] * hgt, y1 = i < 2 ? b - marks[i + 1][0] * hgt : t;
      ctx.strokeStyle = "#4b3420"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 7, y0); ctx.lineTo(x + 7, y0); ctx.stroke();
      ctx.fillStyle = "#4b3420"; ctx.font = "900 12px system-ui,sans-serif";
      ctx.fillText(marks[i][1], x, (y0 + y1) / 2);
    }
    if (dry) {
      ctx.fillStyle = "#b5462f"; ctx.font = "900 10px system-ui,sans-serif";
      ctx.fillText("0", x, b - 0.04 * hgt);
    }
    // mặt nước trên cọc
    const wy = gaugeWaterY();
    ctx.fillStyle = "rgba(60,170,160,.45)";
    ctx.fillRect(x - 7, wy, 14, b + 6 - wy);
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 11, wy); ctx.lineTo(x + 11, wy); ctx.stroke();
    // mũi tên lên / xuống
    const up = s ? G.rising(s) : Math.cos(time * 0.6) > 0;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    if (up) { ctx.moveTo(x + 13, wy - 2); ctx.lineTo(x + 19, wy - 2); ctx.lineTo(x + 16, wy - 9); }
    else { ctx.moveTo(x + 13, wy + 2); ctx.lineTo(x + 19, wy + 2); ctx.lineTo(x + 16, wy + 9); }
    ctx.fill();
  }

  function drawBoat() {
    const b = boatPos(), w = L.boatW, h = L.boatH;
    // vệt nước sau đò
    if (s && s.boat.moving && Math.random() < 0.7) {
      const dir = s.boat.to === 1 ? -1 : 1;
      addPart({ x: b.x + (Math.random() - 0.5) * w * 0.8, y: b.y + dir * h * 0.4, vx: (Math.random() - 0.5) * 30, vy: dir * 20,
        life: 0, max: 0.6, size: 2 + Math.random() * 2, color: "220,255,250", kind: "dot", g: 0 });
    }
    ctx.fillStyle = "rgba(0,30,30,.25)";
    ctx.beginPath(); ctx.ellipse(b.x, b.y + h * 0.35, w * 0.52, h * 0.22, 0, 0, 6.283); ctx.fill();
    // thân đò gỗ, mũi cong, có mắt ghe
    ctx.fillStyle = "#8a4f2b";
    ctx.beginPath();
    ctx.moveTo(b.x - w / 2, b.y - h * 0.15);
    ctx.quadraticCurveTo(b.x - w / 2 + 4, b.y + h * 0.35, b.x - w * 0.36, b.y + h * 0.35);
    ctx.lineTo(b.x + w * 0.36, b.y + h * 0.35);
    ctx.quadraticCurveTo(b.x + w / 2 - 4, b.y + h * 0.35, b.x + w / 2, b.y - h * 0.15);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#b5462f"; ctx.fillRect(b.x - w * 0.46, b.y - h * 0.15, w * 0.92, h * 0.12);
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(b.x - w * 0.4, b.y + h * 0.08, 4, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(b.x - w * 0.4, b.y + h * 0.08, 2, 0, 6.283); ctx.fill();
    // ba ô chở; ô vượt giới hạn nước hiện gạch chéo
    const lim = s ? G.limit(s) : 3, sw = seatW();
    for (let k = 0; k < G.BOAT_CAP; k++) {
      const p = seatPos(k, 1);
      const x = p.x - sw / 2, y = p.y - sw * 0.35;
      ctx.fillStyle = "rgba(60,30,15,.45)"; rr(x + 2, y + 4, sw - 4, sw * 0.7, 6); ctx.fill();
      if (s && !s.boat.moving && k >= lim) {
        ctx.save(); rr(x + 2, y + 4, sw - 4, sw * 0.7, 6); ctx.clip();
        ctx.strokeStyle = "rgba(255,120,100,.75)"; ctx.lineWidth = 2;
        for (let d = -sw; d < sw * 2; d += 8) { ctx.beginPath(); ctx.moveTo(x + d, y + 4); ctx.lineTo(x + d - sw * 0.7, y + 4 + sw * 0.7); ctx.stroke(); }
        ctx.restore();
      }
    }
    // người chèo đò, nón lá
    const rx = b.x + w * 0.44, ry = b.y - h * 0.3;
    ctx.fillStyle = "#3b5b8c"; ctx.fillRect(rx - 4, ry - 14, 8, 14);
    ctx.fillStyle = "#f1c27d"; ctx.beginPath(); ctx.arc(rx, ry - 18, 4.5, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#f0dca0"; ctx.beginPath(); ctx.moveTo(rx - 11, ry - 18); ctx.lineTo(rx + 11, ry - 18); ctx.lineTo(rx, ry - 29); ctx.closePath(); ctx.fill();
    const row = s && s.boat.moving ? Math.sin(time * 9) * 0.5 : 0.2;
    ctx.strokeStyle = "#5b3a22"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(rx - 2, ry - 10); ctx.lineTo(rx + 16 + Math.cos(row) * 6, ry + 18 + Math.sin(row) * 6); ctx.stroke();
    // chuỗi
    if (s && s.chain >= 2) {
      ctx.fillStyle = "#ffcf6b"; ctx.font = "900 13px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("×" + Math.min(5, s.chain), b.x - w * 0.4, b.y - h * 0.55);
    }
  }

  function glyph(kind, x, y, r) {
    const c = LOOK[kind];
    ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.strokeStyle = c.dark; ctx.lineWidth = Math.max(1.5, r * 0.14);
    switch (c.glyph) {
      case "leaf":
        ctx.beginPath(); ctx.ellipse(x, y, r * 0.75, r * 0.38, -0.6, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - r * 0.5, y + r * 0.35); ctx.lineTo(x + r * 0.5, y - r * 0.35); ctx.stroke(); break;
      case "fish":
        ctx.beginPath(); ctx.ellipse(x - r * 0.1, y, r * 0.6, r * 0.35, 0, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + r * 0.45, y); ctx.lineTo(x + r * 0.85, y - r * 0.32); ctx.lineTo(x + r * 0.85, y + r * 0.32); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
      case "fruit":
        ctx.beginPath(); ctx.arc(x, y + r * 0.08, r * 0.5, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y - r * 0.4); ctx.lineTo(x + r * 0.2, y - r * 0.7); ctx.stroke(); break;
      case "banh":
        ctx.beginPath(); ctx.rect(x - r * 0.48, y - r * 0.48, r * 0.96, r * 0.96); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y - r * 0.48); ctx.lineTo(x, y + r * 0.48); ctx.moveTo(x - r * 0.48, y); ctx.lineTo(x + r * 0.48, y); ctx.stroke(); break;
      case "jar":
        rr(x - r * 0.42, y - r * 0.35, r * 0.84, r * 0.85, r * 0.2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.rect(x - r * 0.25, y - r * 0.6, r * 0.5, r * 0.22); ctx.fill(); ctx.stroke(); break;
      case "basket":
        ctx.beginPath(); ctx.moveTo(x - r * 0.6, y - r * 0.1); ctx.lineTo(x + r * 0.6, y - r * 0.1); ctx.lineTo(x + r * 0.4, y + r * 0.5); ctx.lineTo(x - r * 0.4, y + r * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y - r * 0.1, r * 0.45, Math.PI, 0); ctx.stroke(); break;
      default:
        ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.rect(x - r * 0.15, y - r * 0.15, r * 0.3, r * 0.3); ctx.stroke();
    }
  }

  // Một thùng hàng: hình theo loại, thanh hạn, dấu ↩, dấu hẹn đón.
  function drawCrate(it, x, y, size, alpha) {
    const c = LOOK[it.kind];
    const w = size, h = size * (it.size === 2 ? 1 : 0.86);
    const left = it.deadline - (s ? s.t : 0), frac = Math.max(0, Math.min(1, left / it.life));
    let jx = 0;
    if (frac < 0.2 && s && !(s.boat.moving && it.onBoat) && !reduce) jx = Math.sin(time * 38 + it.id) * 1.6;
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.fillStyle = "rgba(0,0,0,.25)"; rr(x - w / 2 + 2 + jx, y - h / 2 + 3, w, h, 8); ctx.fill();
    ctx.fillStyle = c.body; rr(x - w / 2 + jx, y - h / 2, w, h, 8); ctx.fill();
    ctx.strokeStyle = c.dark; ctx.lineWidth = 2; rr(x - w / 2 + jx, y - h / 2, w, h, 8); ctx.stroke();
    if (it.size === 2) {
      ctx.strokeStyle = c.dark; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x - w / 2 + 4 + jx, y); ctx.lineTo(x + w / 2 - 4 + jx, y); ctx.stroke();
      glyph(it.kind, x + jx, y - h * 0.24, size * 0.3);
      glyph(it.kind, x + jx, y + h * 0.24, size * 0.3);
      badge(x + w / 2 - 2 + jx, y - h / 2 + 2, "2 ô", "#1d3b37", "#fff1c2");
    } else {
      glyph(it.kind, x + jx, y - h * 0.08, size * 0.42);
      ctx.fillStyle = "#1b2a28"; ctx.font = "800 " + Math.max(9, Math.round(size * 0.2)) + "px system-ui,sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(G.KINDS[it.kind].short, x + jx, y + h * 0.33);
    }
    if (it.ret) badge(x - w / 2 + 2 + jx, y - h / 2 + 2, "về ×2", "#0f5a52", "#bff5ea", true);
    else if (it.makesReturn) badge(x - w / 2 + 2 + jx, y - h / 2 + 2, "↩", "#0f5a52", "#bff5ea", true);
    // thanh hạn giao
    if (!(s && s.boat.moving && it.onBoat)) {
      const bw = w, by = y + h / 2 + 5;
      ctx.fillStyle = "rgba(0,0,0,.35)"; rr(x - bw / 2, by, bw, 6, 3); ctx.fill();
      ctx.fillStyle = frac > 0.5 ? "#7ed957" : frac > 0.25 ? "#ffcf3f" : "#ff6b5b";
      if (frac > 0) { rr(x - bw / 2, by, Math.max(4, bw * frac), 6, 3); ctx.fill(); }
      if (left < 5) {
        ctx.font = "900 12px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
        ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,.6)";
        const t = Math.max(0, Math.ceil(left)) + " giây";
        ctx.strokeText(t, x, by + 8); ctx.fillStyle = "#ffd1ca"; ctx.fillText(t, x, by + 8);
      }
    }
    if (it.reserved) {
      ctx.setLineDash([5, 4]); ctx.strokeStyle = "#ffcf6b"; ctx.lineWidth = 2.5;
      rr(x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8, 10); ctx.stroke(); ctx.setLineDash([]);
      badge(x + w / 2 + 2, y + h / 2 - 12, "hẹn", "#ffcf6b", "#3a1a06");
    }
    ctx.globalAlpha = 1;
  }

  function badge(x, y, text, bg, fg, left) {
    ctx.font = "800 10px system-ui,sans-serif";
    const m = ctx.measureText(text);
    const tw = (m && m.width) || text.length * 6;
    const w = tw + 8, bx = left ? x - 4 : x - w + 4, by = y - 8;
    ctx.fillStyle = bg; rr(bx, by, w, 15, 7); ctx.fill();
    ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, bx + w / 2, by + 8);
  }

  function drawSlots() {
    for (let side = 0; side < 2; side++) {
      const here = s && !s.boat.moving && s.side === side;
      for (let i = 0; i < G.SLOTS; i++) {
        const p = slotPos(side, i);
        ctx.strokeStyle = here ? "rgba(255,247,214,.35)" : "rgba(255,247,214,.15)"; ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]); rr(p.x - L.cs / 2, p.y - L.cs * 0.43, L.cs, L.cs * 0.86, 8); ctx.stroke(); ctx.setLineDash([]);
        if (here && W > 300) {
          ctx.fillStyle = "rgba(255,247,214,.28)"; ctx.font = "700 10px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(String(i + 1), p.x, p.y);
        }
      }
    }
  }

  function drawItems(dt) {
    if (!s) return;
    const seats = new Map(cargoSeats().map((c) => [c.it.id, c]));
    const sz = seatCrate() / 0.82;
    const draw = [];
    for (let side = 0; side < 2; side++) for (const it of s.banks[side]) if (it) draw.push(it);
    for (const it of s.cargo) if (!draw.includes(it)) draw.push(it);
    // hàng dưới bến trước, hàng trên đò sau
    draw.sort((a, b) => Number(a.onBoat) - Number(b.onBoat));
    for (const it of draw) {
      let target, size = L.cs;
      if (it.onBoat && seats.has(it.id)) {
        const c = seats.get(it.id);
        target = seatPos(c.start, it.size);
        size = it.size === 2 ? sz * 1.15 : sz * 0.82;
      } else target = slotPos(it.side, it.slot);
      let v = vis.get(it.id);
      if (!v) { v = { x: target.x, y: target.y, born: time }; vis.set(it.id, v); }
      const k = reduce ? 1 : 1 - Math.exp(-dt * 16);
      const dx = target.x - v.x, dy = target.y - v.y, d = Math.hypot(dx, dy);
      v.x += dx * k; v.y += dy * k;
      const hop = d > 4 && !reduce ? Math.min(18, d * 0.15) : 0;
      if (d < 0.5) { v.x = target.x; v.y = target.y; }
      v.size = v.size == null ? size : v.size + (size - v.size) * 0.25;
      const age = time - v.born;
      const pop = age < 0.3 && !reduce ? 0.6 + 0.4 * (1 - Math.pow(1 - age / 0.3, 3)) + Math.sin(age * 20) * 0.06 : 1;
      if (it.onBoat && !s.boat.moving) {
        // chỗ cũ dưới bến hiện viền mờ: chạm lại để dỡ xuống
        const p = slotPos(it.side, it.slot);
        ctx.strokeStyle = "rgba(255,207,107,.45)"; ctx.lineWidth = 1.5; ctx.setLineDash([3, 4]);
        rr(p.x - L.cs / 2, p.y - L.cs * 0.43, L.cs, L.cs * 0.86, 8); ctx.stroke(); ctx.setLineDash([]);
      }
      drawCrate(it, v.x, v.y - hop, v.size * pop);
    }
  }

  function drawFx(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      if (p.life >= p.max) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = 1 - p.life / p.max;
      ctx.fillStyle = "rgba(" + p.color + "," + a + ")";
      const sz = p.kind === "spark" ? p.size * (0.6 + a) : p.size;
      if (p.kind === "spark") { ctx.beginPath(); ctx.arc(p.x, p.y, sz / 2 + 0.5, 0, 6.283); ctx.fill(); }
      else ctx.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
    }
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const g = ghosts[i];
      g.life += dt;
      if (g.life >= g.max) { ghosts.splice(i, 1); continue; }
      const k = g.life / g.max;
      if (g.sink) drawCrate(g.it, g.x, g.y + k * 20, L.cs * (1 - 0.4 * k), 1 - k);
      else {
        const e = 1 - Math.pow(1 - k, 3);
        drawCrate(g.it, g.x + (g.tx - g.x) * e, g.y + (g.ty - g.y) * e - Math.sin(k * Math.PI) * 30, L.cs * 0.8 * (1 - 0.5 * k), 1 - k * k);
      }
    }
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.life += dt;
      if (f.life >= f.max) { floats.splice(i, 1); continue; }
      const k = f.life / f.max;
      ctx.globalAlpha = 1 - k * k;
      ctx.font = "800 " + Math.round(f.size * (1 + (k < 0.15 ? (0.15 - k) * 3 : 0))) + "px system-ui,sans-serif";
      const x = Math.max(60, Math.min(W - 60, f.x));
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(5,25,25,.8)";
      ctx.strokeText(f.text, x, f.y - k * 36);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, x, f.y - k * 36);
    }
    ctx.globalAlpha = 1;
    for (let i = ripples.length - 1; i >= 0; i--) { ripples[i].life += dt * 1.4; if (ripples[i].life >= 1) ripples.splice(i, 1); }
  }

  // ---------- Vòng lặp ----------
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000 || 0));
    last = now;
    time += dt;
    frameDt = dt;
    if (running && s && !s.over) {
      G.update(s, dt);
      handleEvents();
    }
    boatJolt = Math.max(0, boatJolt - dt * 2);
    levelGlow = Math.max(0, levelGlow - dt * 0.8);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      shake = Math.max(0, shake - dt * 30);
    }
    drawRiver();
    drawBanks();
    drawGauge();
    drawSlots();
    drawBoat();
    drawItems(dt);
    drawFx(dt);
    if (levelGlow > 0 && !reduce) {
      ctx.fillStyle = "rgba(255,207,107," + (0.12 * levelGlow) + ")";
      ctx.fillRect(0, L.riverTop, W, L.riverBot - L.riverTop);
    }
    if (flash > 0) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "rgba(" + flashColor + "," + flash + ")";
      ctx.fillRect(0, 0, W, H);
      flash = Math.max(0, flash - dt * 1.2);
    }
    updateBar();
    requestAnimationFrame(frame);
  }

  // ---------- Thao tác ----------
  function tapAt(x, y) {
    if (!running || !s || s.over) return;
    // ô trên đò trước: chạm để dỡ xuống
    if (!s.boat.moving) {
      for (const c of cargoSeats()) {
        const p = seatPos(c.start, c.it.size), half = seatW() * c.it.size * 0.55;
        if (Math.abs(x - p.x) <= half && Math.abs(y - p.y) <= seatW() * 0.7) { G.unloadSeat(s, s.cargo.indexOf(c.it)); handleEvents(); return; }
      }
    }
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < G.SLOTS; i++) {
        const p = slotPos(side, i);
        if (Math.abs(x - p.x) <= L.sw / 2 && Math.abs(y - p.y) <= L.cs * 0.75) {
          if (s.banks[side][i]) { G.tap(s, side, i); handleEvents(); }
          return;
        }
      }
    }
  }

  function cross() {
    if (!running || !s || s.over) return;
    G.depart(s);
    handleEvents();
  }

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    tapAt(e.clientX - r.left, e.clientY - r.top);
  });
  $("cross").addEventListener("click", cross);
  document.addEventListener("keydown", (e) => {
    if (!running || !s) return;
    const n = parseInt(e.key, 10);
    const near = s.boat.moving ? s.boat.to : s.side;
    const other = "qwert".indexOf((e.key || "").toLowerCase());
    if (n >= 1 && n <= G.SLOTS) { G.tap(s, near, n - 1); handleEvents(); }
    else if (other >= 0 && !s.boat.moving) { G.tap(s, 1 - s.side, other); handleEvents(); }
    else if (e.key === " " || e.key === "Enter" || e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); cross(); }
  });

  // ---------- HUD, thanh dưới và màn hình ----------
  function updateHud() {
    if (!s) return;
    $("score").textContent = s.score;
    $("best").textContent = Math.max(best, s.score);
    const h = $("lives");
    let html = "";
    for (let i = 0; i < G.MAX_LIVES; i++) html += '<i class="' + (i < s.lives ? "on" : "") + '"></i>';
    if (h.innerHTML !== html) h.innerHTML = html;
    h.setAttribute("aria-label", "Còn " + s.lives + " nón");
    const toNext = G.PER_LEVEL - (s.delivered % G.PER_LEVEL);
    $("level").textContent = "Con nước " + (s.level + 1) + " · còn " + toNext + " đơn" + (s.chain > 1 ? " · Chuỗi ×" + Math.min(5, s.chain) : "");
  }

  const NAMES = ["Nước cạn", "Nước ròng", "Nước lưng", "Nước lớn"];
  function updateBar() {
    const btn = $("cross"), txt = $("tide-text");
    let label = "Qua sông", html = "", dis = true, wait = false;
    if (s && running && !s.over) {
      const lim = G.limit(s), ld = G.load(s);
      const arrow = (s.boat.moving ? s.boat.to : 1 - s.side) === 1 ? "↓" : "↑";
      if (s.boat.moving) { label = "Đò đang qua…"; html = "Chạm hàng bờ sắp tới để <b>hẹn đón</b>."; }
      else {
        dis = false;
        if (lim === 0) { label = "Mắc cạn"; wait = true; html = "<b>Nước cạn</b>, đò mắc cạn. Nước lên sau " + secs(G.waitFor(s, 1)) + "."; }
        else if (ld > lim) { label = "Quá tải " + ld + "/" + lim; wait = true; html = "<b>" + NAMES[lim] + "</b>: chở " + lim + " ô. Bớt hàng hoặc đợi " + secs(G.waitFor(s, ld)) + "."; }
        else {
          label = ld ? "Chở " + ld + " ô " + arrow : "Đi đò trống " + arrow;
          html = "<b>" + NAMES[lim] + "</b> · chở " + lim + " ô" + (lim < 3 ? (G.rising(s) ? ". Nước đang lên" : ". Nước đang rút") : "") + ".";
        }
      }
    }
    if (label !== crossLabel) { btn.textContent = label; crossLabel = label; }
    btn.disabled = dis;
    btn.className = "cross" + (wait ? " wait" : "");
    if (txt._h !== html) { txt.innerHTML = "<span>" + html + "</span>"; txt._h = html; }
  }
  function secs(t) { return !isFinite(t) ? "một lúc" : t < 0.5 ? "chút xíu" : Math.ceil(t) + " giây"; }

  function readFlag(k) { try { return localStorage.getItem(k) === "1"; } catch (e) { return false; } }
  function readBest() {
    try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; }
  }
  function saveBest(v) { try { localStorage.setItem(BEST_KEY, String(v)); } catch (e) { /* bỏ qua */ } }

  function start() {
    s = G.newGame();
    vis.clear(); ghosts.length = 0; floats.length = 0; parts.length = 0; ripples.length = 0;
    shake = 0; flash = 0; boatJolt = 0; levelGlow = 0;
    $("title").hidden = true; $("over").hidden = true;
    running = true;
    if (hintStage < 1) toast("Chạm thùng Rau để xếp lên đò", false, 2200);
    handleEvents();
  }

  function gameOver() {
    running = false;
    const isBest = s.score > best;
    if (isBest) { best = s.score; saveBest(best); }
    $("over-score").textContent = s.score;
    $("over-stats").textContent = "Giao " + s.delivered + " đơn (" + s.returnsDone + " đơn chở về, " + s.twoWays + " lần Hai chiều) · " + s.trips + " chuyến đò · chuỗi dài nhất ×" + Math.min(5, s.bestChain) + " (" + s.bestChain + " chuyến) · tới con nước " + (s.level + 1);
    $("over-best").textContent = isBest ? "Kỷ lục mới!" : "Kỷ lục: " + best;
    $("over-best").className = isBest ? "record" : "";
    $("over").hidden = false;
    sfx.over();
    updateHud();
    $("again").focus();
  }

  $("start").addEventListener("click", start);
  $("again").addEventListener("click", start);
  $("mute").addEventListener("click", () => {
    muted = !muted;
    showMute();
    try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) { /* bỏ qua */ }
  });
  function showMute() {
    $("mute").textContent = muted ? "Bật âm" : "Tắt âm";
    $("mute").setAttribute("aria-pressed", String(muted));
  }
  showMute();
  // Rời tab thì sông đứng lại, không ai trễ hẹn oan.
  const resume = { need: false };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && running) { running = false; resume.need = true; }
    else if (!document.hidden && resume.need) { resume.need = false; running = !!(s && !s.over); last = performance.now(); }
  });
  window.addEventListener("resize", resize);
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(canvas);

  $("best").textContent = best;
  resize();
  requestAnimationFrame((t) => { last = t; frame(t); });
})();

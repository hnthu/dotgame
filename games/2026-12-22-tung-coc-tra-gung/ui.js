"use strict";
// Tung Cốc Trà Gừng: vẽ canvas, hoạt họa, hạt, âm thanh và thao tác.
(function () {
  const G = window.TungCoc;
  const $ = (id) => document.getElementById(id);
  const canvas = $("stage");
  const ctx = canvas.getContext("2d");
  const BEST_KEY = "dotgame:tung-coc-tra-gung:best";
  const MUTE_KEY = "dotgame:tung-coc-tra-gung:mute";
  const reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  const WH = 600;               // chiều cao thế giới
  const GROUND = 500;           // mặt vỉa hè
  const STOOL_H = 34;           // chiều cao một tầng ghế đẩu
  const CUP_W = 16, CUP_H = 26;
  const HAND = { x: 44, y: 486 }; // chỗ cốc rời tay
  const GAUGE = { x: 18, y: 566, w: 168, h: 12 };
  const JACKETS = ["#3d6fb6", "#2f8f72", "#8a4fb0", "#c2593a", "#4a5568", "#b8862e"];
  const HATS = ["#e8553f", "#ffd23f", "#f3ecd9", "#4fb3d9", "#e07bb5", "#7ed957"];

  let W = 360, H = 640, dpr = 1, k = 1, ox = 0, oy = 0;
  let s = null, running = false, last = 0, time = 0;
  let best = readBest();
  let muted = false, audio = null, noiseBuf = null;
  const parts = [];
  const MAX_PARTS = reduce ? 45 : 150;
  const floats = [], fallen = [], rain = [];
  const looks = new Map();       // id khách → dáng vẽ
  const landed = new Map();      // id khách → cốc đã đứng trên ghế
  const squash = new Map();      // id khách → thời điểm ghế nảy
  const leaving = [];            // khách đang đi khỏi (hoạt họa)
  let shake = 0, flash = 0, flashColor = "255,210,63", handBack = 0, handEmpty = 0, windShow = 0;
  let warnedLast = false, paused = false;

  // ---------- Kích thước ----------
  function resize() {
    const rect = canvas.getBoundingClientRect();
    W = rect.width || 360;
    H = rect.height || 640;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    // Màn ngang thấp: cắt bớt phần trang trí phía trên để sân chơi to hơn.
    k = Math.min(W / G.WORLD_W, H / (W > H ? 440 : WH));
    ox = (W - G.WORLD_W * k) / 2;
    oy = H - WH * k;
    if (!rain.length) for (let i = 0; i < (reduce ? 0 : 50); i++) rain.push(newDrop(true));
  }
  function newDrop(anywhere) {
    return { x: Math.random() * (W + 120) - 60, y: anywhere ? Math.random() * H : -20, v: 380 + Math.random() * 220, l: 8 + Math.random() * 10 };
  }

  // ---------- Âm thanh tự tổng hợp ----------
  function ac() {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended" && audio.resume) audio.resume();
    return audio;
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted) return;
    try {
      const a = ac(), t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(a.destination);
      o.start(t); o.stop(t + dur + 0.03);
    } catch (e) { /* không có âm thanh vẫn chơi được */ }
  }
  function noise(dur, vol, freq, q) {
    if (muted) return;
    try {
      const a = ac();
      if (!noiseBuf) {
        noiseBuf = a.createBuffer(1, Math.floor(a.sampleRate * 0.6), a.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
      src.buffer = noiseBuf;
      f.type = "bandpass"; f.frequency.value = freq || 1200; f.Q.value = q || 0.8;
      g.gain.setValueAtTime(vol || 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f).connect(g).connect(a.destination);
      src.start(t); src.stop(t + dur + 0.02);
    } catch (e) { /* bỏ qua */ }
  }
  const sfx = {
    throw: (p) => { noise(0.22, 0.12, 700 + p * 900, 1.2); tone(300, 0.18, "sine", 0.05, 520 + p * 300); },
    land: () => { tone(980, 0.05, "square", 0.06, 620); tone(180, 0.12, "triangle", 0.12, 120); },
    perfect: (m) => { tone(660 + m * 90, 0.12, "triangle", 0.11, 990 + m * 110, 0.04); tone(1320 + m * 120, 0.16, "sine", 0.07, null, 0.11); },
    slurp: () => noise(0.25, 0.06, 2400, 2),
    spill: () => { noise(0.4, 0.25, 900, 0.6); tone(240, 0.25, "sawtooth", 0.05, 90); },
    cold: () => { tone(420, 0.35, "triangle", 0.08, 210); tone(300, 0.4, "sine", 0.05, 150, 0.12); },
    heart: () => { tone(523, 0.1, "triangle", 0.1); tone(659, 0.1, "triangle", 0.1, null, 0.09); tone(784, 0.18, "triangle", 0.1, null, 0.18); },
    wind: () => noise(0.9, 0.08, 400, 0.5),
    over: () => { tone(392, 0.2, "triangle", 0.1, 330); tone(262, 0.45, "triangle", 0.1, 196, 0.2); },
    arrive: () => tone(880, 0.06, "sine", 0.03),
  };

  // ---------- Hạt và chữ nổi ----------
  function burst(x, y, n, o) {
    const cnt = reduce ? Math.ceil(n * 0.3) : n;
    for (let i = 0; i < cnt; i++) {
      if (parts.length >= MAX_PARTS) parts.shift();
      const a = (o.angle != null ? o.angle : -Math.PI / 2) + (Math.random() - 0.5) * (o.spread || Math.PI * 2);
      const sp = (o.speed || 120) * (0.4 + Math.random() * 0.8);
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: (o.life || 0.7) * (0.6 + Math.random() * 0.6),
        size: (o.size || 3) * (0.6 + Math.random() * 0.8), color: o.color || "#fff", g: o.g == null ? 420 : o.g, kind: o.kind || "dot" });
    }
  }
  function floatText(x, y, text, color, size) { floats.push({ x, y, text, color: color || "#ffd23f", size: size || 18, life: 0 }); }
  function doShake(a) { if (!reduce) shake = Math.max(shake, a); }
  function doFlash(a, c) { if (!reduce) { flash = Math.max(flash, a); flashColor = c || "255,210,63"; } }
  let toastTimer = 0;
  function toast(msg, danger) {
    const t = $("toast");
    t.textContent = msg;
    t.className = "show" + (danger ? " danger" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = ""; }, 1700);
  }

  // ---------- Tiện ích toạ độ ----------
  function seatY(stack) { return GROUND - STOOL_H * stack; }
  function lookOf(c) {
    let l = looks.get(c.id);
    if (!l) {
      l = { jacket: JACKETS[c.id % JACKETS.length], hat: HATS[(c.id * 7) % HATS.length], skin: c.id % 3 ? "#f2c9a0" : "#d9a77c",
        pom: c.id % 2 === 0, phase: Math.random() * 6.28, born: time };
      looks.set(c.id, l);
    }
    return l;
  }
  function cupPos(cup) {
    const u = Math.min(1, cup.age / cup.T);
    const onSeat = Math.abs(cup.dx) <= G.SEAT_HALF && cup.targetId;
    const ex = cup.x, ey = onSeat ? seatY(cup.stack) - CUP_H / 2 : GROUND + 6 - CUP_H / 2;
    const h = 120 + (ex - HAND.x) * 0.45;
    const x = HAND.x + (ex - HAND.x) * u;
    const y = HAND.y + (ey - HAND.y) * u - 4 * h * u * (1 - u);
    const tilt = Math.max(-80, Math.min(80, cup.dx * 1.6));
    const ang = ((cup.flips * 360 + tilt) * easeSpin(u)) * Math.PI / 180;
    return { x, y, ang, u };
  }
  function easeSpin(u) { return 1 - Math.pow(1 - u, 1.6); }

  // ---------- Vẽ ----------
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBackdrop() {
    // Trời đêm, cả màn hình
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#141a33"); g.addColorStop(0.55, "#232043"); g.addColorStop(1, "#2b1a22");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Mưa phùn nghiêng theo gió
    const slant = (s ? s.wind : 0) * 0.08 - 0.12;
    ctx.strokeStyle = "rgba(190,205,240,0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const d of rain) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + slant * d.l * 3, d.y + d.l); }
    ctx.stroke();
  }

  function world() { ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (ox + shakeX), dpr * (oy + shakeY)); }
  let shakeX = 0, shakeY = 0;

  function drawUpper() {
    // Tầng trên nhà ống: cửa sổ sáng đèn, ban công, dây điện chằng chịt
    const top = -900;
    const houses = [[-200, 150, "#2c2236"], [-50, 260, "#33263b"], [210, 200, "#2a2438"], [410, 200, "#30233a"]];
    for (const [hx, hw, col] of houses) {
      ctx.fillStyle = col; ctx.fillRect(hx, top, hw, 34 - top);
      ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(hx + hw - 3, top, 3, 34 - top);
    }
    for (let row = 0; row < 7; row++) {
      const wy = -100 - row * 120;
      for (let i = 0; i < 9; i++) {
        const wx = -170 + i * 78;
        const seed = (row * 31 + i * 17) % 7;
        const lit = seed < 4;
        ctx.fillStyle = "#1d1726"; ctx.fillRect(wx - 3, wy - 3, 46, 62);
        ctx.fillStyle = lit ? (seed % 2 ? "rgba(255,200,120,0.75)" : "rgba(150,200,255,0.45)") : "#251d30";
        ctx.fillRect(wx, wy, 40, 56);
        ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(wx + 19, wy, 2, 56); ctx.fillRect(wx, wy + 26, 40, 2);
        if (seed === 5) { // cục nóng điều hoà
          ctx.fillStyle = "#8a8496"; ctx.fillRect(wx + 4, wy + 62, 32, 18);
          ctx.fillStyle = "#5e586b"; ctx.beginPath(); ctx.arc(wx + 14, wy + 71, 6, 0, 6.28); ctx.fill();
        }
      }
      // ban công sắt
      ctx.strokeStyle = "rgba(20,14,26,0.9)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-200, wy + 58); ctx.lineTo(600, wy + 58); ctx.stroke();
      for (let x = -200; x < 600; x += 9) { ctx.beginPath(); ctx.moveTo(x, wy + 58); ctx.lineTo(x, wy + 44); ctx.stroke(); }
    }
    // Ngôi sao Noel treo ban công
    const tw = reduce ? 1 : 0.75 + 0.25 * Math.sin(time * 4);
    ctx.save(); ctx.translate(300, -150); ctx.rotate(reduce ? 0 : Math.sin(time * 1.3) * 0.08);
    ctx.fillStyle = `rgba(255,210,63,${0.25 * tw})`; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 6.28); ctx.fill();
    ctx.fillStyle = "#ffd23f"; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 15, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill(); ctx.restore();
    // Dây điện chằng chịt
    ctx.strokeStyle = "#120d18"; ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const y0 = -50 + i * 9, sag = 18 + i * 6 + (reduce ? 0 : Math.sin(time * 0.8 + i) * 1.5);
      ctx.beginPath(); ctx.moveTo(-200, y0); ctx.quadraticCurveTo(200, y0 + sag, 600, y0 - 6 + i * 2); ctx.stroke();
    }
  }

  function drawShop() {
    drawUpper();
    // Tường nhà phố và cửa hàng sáng đèn
    ctx.fillStyle = "#3a2b3a";
    ctx.fillRect(-200, 70, 800, GROUND - 70);
    ctx.fillStyle = "#4a3342";
    for (let x = -200; x < 600; x += 46) ctx.fillRect(x, 70, 2, GROUND - 70);
    const shop = ctx.createLinearGradient(0, 150, 0, GROUND);
    shop.addColorStop(0, "rgba(255,196,110,0.55)"); shop.addColorStop(1, "rgba(255,140,60,0.15)");
    ctx.fillStyle = shop;
    ctx.fillRect(70, 150, 260, GROUND - 150);
    // cửa cuốn kéo lên một nửa
    ctx.fillStyle = "#5d4a58"; ctx.fillRect(70, 150, 260, 60);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    for (let i = 0; i < 6; i++) ctx.fillRect(70, 156 + i * 10, 260, 2);
    // kệ, hũ gừng, bảng thực đơn
    ctx.fillStyle = "rgba(60,30,30,0.6)"; ctx.fillRect(84, 262, 120, 5); ctx.fillRect(84, 312, 120, 5);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? "rgba(240,190,110,0.85)" : "rgba(200,120,60,0.85)";
      rr(90 + i * 22, 240, 16, 22, 4); ctx.fill();
      rr(90 + i * 22, 290, 16, 22, 4); ctx.fill();
    }
    ctx.globalAlpha = 0.7;
    rr(228, 226, 88, 96, 6); ctx.fillStyle = "#24302a"; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "#8c5a2e"; ctx.stroke();
    ctx.fillStyle = "#f6efe2"; ctx.font = "700 10px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillText("Trà gừng  10k", 236, 248); ctx.fillText("Chè sắn   15k", 236, 268); ctx.fillText("Bánh gối  12k", 236, 288);
    ctx.fillStyle = "#ffd23f"; ctx.fillText("Rét thì ghé!", 236, 310);
    ctx.globalAlpha = 1;
    // Biển hiệu
    rr(110, 104, 180, 36, 6); ctx.fillStyle = "#c62f2f"; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "#ffd23f"; ctx.stroke();
    ctx.fillStyle = "#fff3d0"; ctx.font = "800 17px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("TRÀ GỪNG · CHÈ NÓNG", 200, 123);
    // Mái hiên sọc đỏ trắng
    for (let i = -6; i < 20; i++) {
      ctx.fillStyle = i % 2 ? "#e8553f" : "#f6efe2";
      ctx.beginPath();
      ctx.moveTo(i * 26, 40); ctx.lineTo(i * 26 + 26, 40); ctx.lineTo(i * 26 + 26, 78);
      ctx.arc(i * 26 + 13, 78, 13, 0, Math.PI);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(-200, 34, 800, 8);
    // Dây đèn nháy dưới mái
    for (let i = 0; i < 18; i++) {
      const x = 8 + i * 23, y = 100 + Math.sin(i * 0.9) * 4;
      const on = reduce ? 1 : 0.5 + 0.5 * Math.sin(time * 3 + i * 1.7);
      const c = ["255,210,63", "255,107,91", "126,217,87", "120,190,255"][i % 4];
      ctx.fillStyle = `rgba(${c},${0.25 * on})`;
      ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.28); ctx.fill();
      ctx.fillStyle = `rgba(${c},${0.55 + 0.45 * on})`;
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 6.28); ctx.fill();
    }
    // Vỉa hè
    ctx.fillStyle = "#57505c"; ctx.fillRect(-200, GROUND, 800, 120);
    ctx.fillStyle = "#4a4350";
    for (let x = -200; x < 600; x += 40) ctx.fillRect(x, GROUND, 2, 120);
    ctx.fillStyle = "rgba(255,190,120,0.08)"; ctx.fillRect(-200, GROUND, 800, 10);
  }

  function drawCustomer(c, alpha, dy) {
    const L = lookOf(c);
    const sy = seatY(c.stack);
    const cold = c.state === "sit" ? 1 - c.warmth : 0;
    const shiver = reduce ? 0 : Math.sin(time * 38 + L.phase) * cold * 1.8;
    const x = c.x + shiver;
    const enter = Math.min(1, (time - L.born) / 0.35);
    const bodyTop = sy - 52 + dy + (1 - enter) * 30;
    ctx.save();
    ctx.globalAlpha = alpha * enter;
    // Thân áo phao
    rr(x - 15, bodyTop, 30, 40, 12); ctx.fillStyle = L.jacket; ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 1.5;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x - 14, bodyTop + i * 10); ctx.lineTo(x + 14, bodyTop + i * 10); ctx.stroke(); }
    // Khăn quàng
    ctx.fillStyle = L.hat; rr(x - 13, bodyTop - 4, 26, 8, 4); ctx.fill();
    // Đầu
    const hy = bodyTop - 15;
    ctx.fillStyle = L.skin; ctx.beginPath(); ctx.arc(x, hy, 13, 0, 6.28); ctx.fill();
    // Má hồng khi ấm, mũi đỏ khi lạnh
    if (c.state === "happy") { ctx.fillStyle = "rgba(255,110,110,0.55)"; ctx.beginPath(); ctx.arc(x - 7, hy + 4, 3.5, 0, 6.28); ctx.arc(x + 7, hy + 4, 3.5, 0, 6.28); ctx.fill(); }
    ctx.fillStyle = `rgba(230,${90 - cold * 40},${80 - cold * 40},1)`;
    ctx.beginPath(); ctx.arc(x, hy + 3, 2.6 + cold * 1.2, 0, 6.28); ctx.fill();
    // Mắt
    ctx.fillStyle = "#2a1a1a";
    if (c.state === "happy") {
      ctx.lineWidth = 1.6; ctx.strokeStyle = "#2a1a1a";
      ctx.beginPath(); ctx.arc(x - 5, hy - 1, 2.4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 5, hy - 1, 2.4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    } else {
      ctx.fillRect(x - 6, hy - 2, 2.4, cold > 0.7 ? 1.2 : 2.6);
      ctx.fillRect(x + 4, hy - 2, 2.4, cold > 0.7 ? 1.2 : 2.6);
    }
    // Mũ len
    ctx.fillStyle = L.hat;
    ctx.beginPath(); ctx.arc(x, hy - 3, 13.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(x - 13.5, hy - 5, 27, 4);
    if (L.pom) { ctx.fillStyle = "#fff6e6"; ctx.beginPath(); ctx.arc(x, hy - 17, 4.5, 0, 6.28); ctx.fill(); }
    // Lạnh thì phủ xanh
    if (cold > 0.4) {
      ctx.fillStyle = `rgba(120,180,255,${(cold - 0.4) * 0.5})`;
      ctx.beginPath(); ctx.arc(x, hy, 13, 0, 6.28); ctx.fill();
    }
    ctx.restore();
    // Thanh ấm: độ dài + biểu tượng, không chỉ dựa vào màu
    if (c.state === "sit") {
      const bw = 34, bx = c.x - bw / 2, by = hy - 34;
      rr(bx, by, bw, 7, 3.5); ctx.fillStyle = "rgba(10,12,30,0.7)"; ctx.fill();
      const wv = Math.max(0, c.warmth);
      if (wv > 0.02) { rr(bx + 1, by + 1, (bw - 2) * wv, 5, 2.5); ctx.fillStyle = wv < 0.25 ? "#7fb8ff" : wv < 0.55 ? "#ffb347" : "#ff7a3d"; ctx.fill(); }
      ctx.font = "12px system-ui,sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
      ctx.fillStyle = wv < 0.25 ? "#cfe6ff" : "#ffe3b0";
      ctx.fillText(wv < 0.25 ? "❄" : "♨", bx - 1, by + 4);
      if (wv < 0.25 && !reduce && Math.sin(time * 10) > 0) {
        ctx.strokeStyle = "#7fb8ff"; ctx.lineWidth = 1.5; rr(bx - 1, by - 1, bw + 2, 9, 4.5); ctx.stroke();
      }
    }
    return hy;
  }

  function drawStool(x, stack, bounce) {
    const sq = bounce > 0 && !reduce ? Math.sin(bounce * 25) * Math.exp(-bounce * 9) * 0.12 : 0;
    for (let t = 0; t < stack; t++) {
      const top = GROUND - STOOL_H * (t + 1) + (t === stack - 1 ? sq * 18 : 0);
      ctx.fillStyle = t % 2 ? "#c42a2a" : "#de3434";
      // mặt ghế
      rr(x - 20, top, 40, 8, 3); ctx.fill();
      // chân ghế loe
      ctx.beginPath();
      ctx.moveTo(x - 18, top + 6); ctx.lineTo(x - 21, top + STOOL_H); ctx.lineTo(x - 15, top + STOOL_H); ctx.lineTo(x - 12, top + 6);
      ctx.moveTo(x + 18, top + 6); ctx.lineTo(x + 21, top + STOOL_H); ctx.lineTo(x + 15, top + STOOL_H); ctx.lineTo(x + 12, top + 6);
      ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(x - 12, top + 8, 24, 6);
      ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.fillRect(x - 18, top + 1, 36, 2);
    }
  }

  function drawCup(x, y, ang, level, steam) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    // cốc thuỷ tinh có trà gừng màu hổ phách
    ctx.beginPath();
    ctx.moveTo(-CUP_W / 2, -CUP_H / 2); ctx.lineTo(CUP_W / 2, -CUP_H / 2);
    ctx.lineTo(CUP_W / 2 - 2, CUP_H / 2); ctx.lineTo(-CUP_W / 2 + 2, CUP_H / 2); ctx.closePath();
    ctx.fillStyle = "rgba(230,240,255,0.35)"; ctx.fill();
    const lv = level == null ? 0.72 : level;
    ctx.fillStyle = "#d98a2b";
    ctx.fillRect(-CUP_W / 2 + 2, CUP_H / 2 - CUP_H * lv, CUP_W - 4, CUP_H * lv - 1);
    ctx.fillStyle = "#f2c15a"; ctx.fillRect(-CUP_W / 2 + 2, CUP_H / 2 - CUP_H * lv, CUP_W - 4, 2);
    ctx.lineWidth = 2.4; ctx.strokeStyle = "#1b1420"; ctx.stroke();
    // vạch miệng cốc để nhìn rõ độ nghiêng
    ctx.strokeStyle = "#fff8e6"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-CUP_W / 2 - 1, -CUP_H / 2); ctx.lineTo(CUP_W / 2 + 1, -CUP_H / 2); ctx.stroke();
    // lát gừng
    ctx.fillStyle = "#f7e3a3"; ctx.beginPath(); ctx.ellipse(1, CUP_H / 2 - CUP_H * lv + 6, 3.5, 2, 0.4, 0, 6.28); ctx.fill();
    ctx.restore();
    if (steam && !reduce) {
      ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const sx = x - 3 + i * 6, ph = time * 3 + i * 2;
        ctx.beginPath(); ctx.moveTo(sx, y - CUP_H / 2 - 2);
        ctx.quadraticCurveTo(sx + Math.sin(ph) * 5, y - CUP_H / 2 - 10, sx + Math.sin(ph + 1) * 3, y - CUP_H / 2 - 20);
        ctx.stroke();
      }
    }
  }

  function drawThrower() {
    // Tay người bán vươn từ góc trái dưới, kéo về sau khi lấy lực
    const p = s && s.holding ? s.power : 0;
    handBack += ((s && s.holding ? 1 : 0) - handBack) * 0.25;
    const hx = HAND.x - p * 14 * handBack, hy = HAND.y + 14 + p * 10 * handBack;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#2f8f72"; ctx.lineWidth = 20;
    ctx.beginPath(); ctx.moveTo(-30, 610); ctx.quadraticCurveTo(-6, 540 + p * 10, hx - 6, hy + 8); ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.18)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(hx - 14, hy + 16); ctx.lineTo(hx - 4, hy + 4); ctx.stroke();
    ctx.lineCap = "butt";
    ctx.fillStyle = "#f2c9a0"; ctx.beginPath(); ctx.ellipse(hx, hy + 2, 11, 8, -0.4, 0, 6.28); ctx.fill();
    // Ấm đồng toả khói
    ctx.fillStyle = "#b5733a"; ctx.beginPath(); ctx.ellipse(200 + 160, GROUND + 52, 22, 15, 0, 0, 6.28); ctx.fill();
    ctx.fillStyle = "#8c5226"; ctx.fillRect(350, GROUND + 33, 20, 6);
    ctx.strokeStyle = "#8c5226"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(338, GROUND + 50); ctx.lineTo(322, GROUND + 38); ctx.stroke();
    if (!reduce) {
      ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(320, GROUND + 36); ctx.quadraticCurveTo(320 + Math.sin(time * 2) * 8, GROUND + 20, 324, GROUND + 4);
      ctx.stroke();
    }
  }

  function drawGauge() {
    const gx = GAUGE.x, gy = GAUGE.y, gw = GAUGE.w, gh = GAUGE.h;
    ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.font = "700 11px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "bottom";
    ctx.fillText("LỰC", gx, gy - 3);
    rr(gx, gy, gw, gh, 6); ctx.fillStyle = "rgba(10,12,30,0.7)"; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 1; ctx.stroke();
    const p = s && s.holding ? s.power : 0;
    if (p > 0) {
      const g = ctx.createLinearGradient(gx, 0, gx + gw, 0);
      g.addColorStop(0, "#ffd23f"); g.addColorStop(1, "#ff5a3d");
      rr(gx + 1, gy + 1, Math.max(4, (gw - 2) * p), gh - 2, 5); ctx.fillStyle = g; ctx.fill();
    }
    for (let i = 1; i < 4; i++) { ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(gx + gw * i / 4, gy + 2, 1, gh - 4); }
    if (s && s.lastPower != null) {
      const lx = gx + gw * s.lastPower;
      ctx.fillStyle = "#fff8e6"; ctx.fillRect(lx - 1, gy - 4, 2, gh + 8);
    }
  }

  function drawGuide() {
    if (!s || !s.holding) return;
    const arc = s.stats.thrown < G.GUIDE_THROWS;
    if (!arc && !s.hintNext) return;
    const x = G.landX(s.power, s.wind);
    let tgt = null, bd = Infinity;
    for (const c of G.present(s)) { const d = Math.abs(c.x - x); if (d < bd) { bd = d; tgt = c; } }
    const ey = tgt && bd <= G.SEAT_HALF ? seatY(tgt.stack) - CUP_H / 2 : GROUND;
    const h = 120 + (x - HAND.x) * 0.45;
    ctx.fillStyle = "rgba(255,248,230,0.55)";
    for (let i = 1; i < 16 && arc; i++) {
      const u = i / 16;
      ctx.beginPath();
      ctx.arc(HAND.x + (x - HAND.x) * u, HAND.y + (ey - HAND.y) * u - 4 * h * u * (1 - u), 2, 0, 6.28);
      ctx.fill();
    }
    const good = tgt && bd <= G.uprightFor(tgt.stack);
    ctx.strokeStyle = good ? "#7ed957" : "rgba(255,248,230,0.7)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, ey + CUP_H / 2, 12, 4, 0, 0, 6.28); ctx.stroke();
  }

  function drawWind() {
    if (!s || s.wind === 0) return;
    const a = Math.min(1, windShow) * 0.15 + 0.85;
    ctx.save();
    ctx.globalAlpha = a;
    rr(150, 176, 100, 26, 13); ctx.fillStyle = "rgba(10,12,30,0.75)"; ctx.fill();
    ctx.strokeStyle = "#9ad0ff"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#cfe6ff"; ctx.font = "800 14px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const arrow = s.wind > 0 ? "→".repeat(Math.abs(s.wind)) : "←".repeat(Math.abs(s.wind));
    ctx.fillText("Gió " + arrow + " " + Math.abs(s.wind), 200, 190);
    ctx.restore();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBackdrop();
    shakeX = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    shakeY = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    world();
    drawShop();
    drawWind();
    if (s) {
      for (const lv of leaving) drawCustomer(lv.c, Math.max(0, 1 - lv.t / 0.8), -lv.t * 30);
      for (const c of s.customers) {
        drawCustomer(c, 1, 0);
        const b = squash.has(c.id) ? time - squash.get(c.id) : 0;
        drawStool(c.x, c.stack, b);
        if (landed.has(c.id)) {
          const lc = landed.get(c.id);
          const since = time - lc.t;
          const wob = !reduce && since < 0.6 ? lc.tilt * Math.cos(since * 22) * Math.exp(-since * 6) : 0;
          const ang = (since < 0.6 ? wob : 0) * Math.PI / 180;
          drawCup(c.x + lc.dx, seatY(c.stack) - CUP_H / 2, ang, 0.72 - Math.min(0.5, since * 0.35), true);
        }
      }
      for (const f of fallen) {
        const tip = Math.min(1, f.t / 0.35);
        const yy = f.onSeat ? seatY(f.stack) - CUP_H / 2 + Math.min(1, Math.max(0, f.t - 0.3) / 0.3) * (GROUND - seatY(f.stack)) : GROUND + 6 - CUP_H / 2;
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, f.t - 0.9) / 0.5);
        drawCup(f.x + f.dir * Math.min(14, f.t * 30), yy + tip * 6, f.ang0 + f.dir * tip * 1.45, 0.15, false);
        ctx.globalAlpha = 1;
        // vũng trà
        ctx.fillStyle = `rgba(217,138,43,${0.45 * Math.max(0, 1 - f.t / 1.4)})`;
        ctx.beginPath(); ctx.ellipse(f.x + f.dir * 10, GROUND + 4, 10 + f.t * 18, 3 + f.t * 2, 0, 0, 6.28); ctx.fill();
      }
      drawGuide();
      for (const cup of s.cups) {
        const p = cupPos(cup);
        drawCup(p.x, p.y, p.ang, 0.72, false);
      }
      drawThrowerWithCup();
      drawGauge();
    }
    // hạt
    for (const p of parts) {
      const a = Math.max(0, 1 - p.life / p.max);
      if (p.kind === "heart") {
        ctx.fillStyle = `rgba(255,110,130,${a})`; ctx.font = `${p.size * 4}px system-ui`; ctx.textAlign = "center"; ctx.fillText("♥", p.x, p.y);
      } else if (p.kind === "steam") {
        ctx.fillStyle = `rgba(255,255,255,${a * 0.35})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 + p.life * 2), 0, 6.28); ctx.fill();
      } else {
        ctx.globalAlpha = a; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1;
      }
    }
    for (const f of floats) {
      const a = Math.max(0, 1 - f.life / 1.1);
      const sc = 1 + (reduce ? 0 : Math.max(0, 0.4 - f.life * 2));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(f.x, f.y - f.life * 40);
      ctx.scale(sc, sc);
      ctx.font = `900 ${f.size}px system-ui,sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(20,10,20,0.8)"; ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color; ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (flash > 0) { ctx.fillStyle = `rgba(${flashColor},${flash * 0.35})`; ctx.fillRect(0, 0, W, H); }
  }

  function drawThrowerWithCup() {
    drawThrower();
    if (s && !s.over && handEmpty <= 0) {
      const p = s.holding ? s.power : 0;
      drawCup(HAND.x - p * 14 * handBack, HAND.y + p * 10 * handBack, -0.15 - p * 0.3 * handBack, 0.72, true);
    }
  }

  // ---------- Vòng lặp ----------
  function step(dt) {
    time += dt;
    if (running && s) {
      for (const e of G.update(s, dt)) onEvent(e);
      if (s.holding && !reduce && Math.random() < dt * 8) burst(HAND.x, HAND.y - 14, 1, { kind: "steam", speed: 20, g: -20, size: 3, life: 0.8 });
    }
    handEmpty -= dt;
    windShow = Math.max(0, windShow - dt * 0.5);
    for (const p of parts) { p.life += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life >= parts[i].max) parts.splice(i, 1);
    for (const f of floats) f.life += dt;
    for (let i = floats.length - 1; i >= 0; i--) if (floats[i].life > 1.1) floats.splice(i, 1);
    for (const f of fallen) f.t += dt;
    for (let i = fallen.length - 1; i >= 0; i--) if (fallen[i].t > 1.5) fallen.splice(i, 1);
    for (const l of leaving) l.t += dt;
    for (let i = leaving.length - 1; i >= 0; i--) if (leaving[i].t > 0.8) leaving.splice(i, 1);
    for (const d of rain) {
      d.y += d.v * dt; d.x += ((s ? s.wind : 0) * 0.08 - 0.12) * d.v * dt;
      if (d.y > H + 20 || d.x < -80 || d.x > W + 80) Object.assign(d, newDrop(false));
    }
    shake = Math.max(0, shake - dt * 40);
    flash = Math.max(0, flash - dt * 2.5);
    if (s) {
      const ids = new Set(s.customers.map((c) => c.id));
      for (const id of [...landed.keys()]) if (!ids.has(id)) landed.delete(id);
      for (const id of [...squash.keys()]) if (!ids.has(id)) squash.delete(id);
    }
  }

  function onEvent(e) {
    if (e.type === "land") {
      const c = e.customer, y = seatY(c.stack);
      landed.set(c.id, { t: time, dx: e.cup.dx, tilt: Math.max(-28, Math.min(28, e.cup.dx * 1.6)) });
      squash.set(c.id, time);
      looks.get(c.id) && (looks.get(c.id).happyAt = time);
      burst(c.x, y - 6, 10, { kind: "steam", speed: 60, g: -40, size: 4, life: 0.9 });
      burst(c.x, y - 60, e.perfect ? 6 : 3, { kind: "heart", speed: 70, g: -60, size: 4, life: 1, spread: 1.4 });
      if (e.perfect) {
        burst(c.x, y - 10, 14, { color: "#ffd23f", speed: 190, g: 300, size: 2.6, life: 0.6 });
        const word = e.streak >= 3 ? "PEAK!" : "Chuẩn!";
        floatText(c.x, y - 118, word + (e.mult > 1 ? " x" + e.mult : ""), e.streak >= 3 ? "#ff9ad5" : "#ffd23f", e.streak >= 3 ? 24 : 19);
        doFlash(0.35);
        sfx.perfect(e.mult);
      } else {
        floatText(c.x, y - 118, "Ngon!", "#fff8e6", 16);
      }
      floatText(c.x, y - 96, "+" + e.points, "#d6f179", 14);
      if (e.saved) floatText(c.x, y - 140, "Cứu kịp!", "#9ad0ff", 15);
      sfx.land();
      setTimeout(sfx.slurp, 180);
    } else if (e.type === "extra") {
      const x = e.customer ? e.customer.x : e.cup.x;
      const y = e.customer ? seatY(e.customer.stack) - 80 : GROUND - 60;
      floatText(x, y, e.customer ? "Khách có cốc rồi" : "Khách đi mất rồi", "#c9bfd9", 13);
      burst(e.cup.x, e.customer ? seatY(e.customer.stack) : GROUND, 6, { kind: "steam", speed: 40, g: -30, size: 3, life: 0.6 });
      sfx.land();
    } else if (e.type === "spill") {
      const cup = e.cup;
      fallen.push({ x: cup.x, onSeat: e.onSeat, stack: cup.stack, dir: cup.dx < 0 ? -1 : 1, t: 0,
        ang0: (Math.max(-80, Math.min(80, cup.dx * 1.6))) * Math.PI / 180 });
      const yy = e.onSeat ? seatY(cup.stack) - 4 : GROUND;
      burst(cup.x, yy, 22, { color: "#d98a2b", speed: 200, g: 520, size: 3, life: 0.7, spread: 2.2 });
      burst(cup.x, yy, 8, { color: "#f2e6c8", speed: 150, g: 520, size: 2, life: 0.5, spread: 2.2 });
      floatText(cup.x, yy - 50, e.reason, "#ff8a7a", 20);
      doShake(9); doFlash(0.4, "255,90,70");
      sfx.spill();
      updateHud(true);
    } else if (e.type === "cold") {
      const c = e.customer;
      leaving.push({ c, t: 0 });
      burst(c.x, seatY(c.stack) - 70, 12, { color: "#cfe6ff", speed: 80, g: 60, size: 2.4, life: 1 });
      floatText(c.x, seatY(c.stack) - 110, "Lạnh quá, về thôi!", "#9ad0ff", 14);
      doShake(5);
      sfx.cold();
      updateHud(true);
    } else if (e.type === "leave") {
      leaving.push({ c: e.customer, t: 0 });
    } else if (e.type === "arrive") {
      lookOf(e.customer);
      sfx.arrive();
    } else if (e.type === "heart") {
      toast("5 cốc Chuẩn liền: thêm một lượt!");
      sfx.heart();
      updateHud(true);
    } else if (e.type === "wind") {
      windShow = 3;
      toast("Gió bấc đổi: " + (e.wind > 0 ? "thổi sang phải " : "thổi sang trái ") + Math.abs(e.wind) + " nấc");
      sfx.wind();
    } else if (e.type === "over") {
      setTimeout(gameOver, 650);
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000));
    last = now;
    step(dt);
    render();
    if (running && s) updateHud(false);
    requestAnimationFrame(frame);
  }

  // ---------- HUD ----------
  let hudKey = "";
  function updateHud(force) {
    if (!s) return;
    const key = s.lives + "|" + s.score + "|" + Math.floor(s.t) + "|" + s.streak + "|" + s.wind;
    if (!force && key === hudKey) return;
    hudKey = key;
    let lives = "";
    for (let i = 0; i < G.MAX_LIVES; i++) lives += `<i class="${i < s.lives ? "on" : ""}"></i>`;
    $("lives").innerHTML = lives;
    $("lives").setAttribute("aria-label", "Còn " + s.lives + " lượt");
    $("score").textContent = String(s.score);
    $("best").textContent = String(Math.max(best, s.score));
    const m = Math.floor(s.t / 60), sec = Math.floor(s.t % 60);
    const parts2 = [m + ":" + String(sec).padStart(2, "0"), "Sưởi ấm " + s.stats.served + " khách"];
    if (s.streak > 1) parts2.push("Chuỗi Chuẩn x" + Math.min(4, s.streak));
    parts2.push(s.wind ? "Gió " + (s.wind > 0 ? "→" : "←") + Math.abs(s.wind) : "Trời lặng gió");
    $("level").textContent = parts2.join(" · ");
    if (s.lives === 1 && !warnedLast && !s.over) { warnedLast = true; toast("Chỉ còn một lượt!", true); }
    if (s.lives > 1) warnedLast = false;
  }

  function readBest() {
    try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; }
  }
  function saveBest(v) { try { localStorage.setItem(BEST_KEY, String(v)); } catch (e) { /* bỏ qua */ } }

  function start() {
    s = G.newGame();
    looks.clear(); landed.clear(); squash.clear();
    parts.length = 0; floats.length = 0; fallen.length = 0; leaving.length = 0;
    warnedLast = false; handEmpty = 0; paused = false;
    clearTimeout(toastTimer);
    $("toast").className = ""; $("toast").textContent = "";
    running = true;
    $("title").hidden = true;
    $("over").hidden = true;
    updateHud(true);
    try { ac(); } catch (e) { /* bỏ qua */ }
  }

  function gameOver() {
    running = false;
    const st = s.stats;
    const rec = s.score > best;
    if (rec) { best = s.score; saveBest(best); }
    $("over-score").textContent = String(s.score);
    const pct = st.thrown ? Math.round(st.perfect / st.thrown * 100) : 0;
    $("over-stats").textContent = "Sưởi ấm " + st.served + " khách trong " + Math.floor(s.t) + " giây. Chuẩn " + st.perfect + "/" + st.thrown + " cốc (" + pct + "%), chuỗi dài nhất " + s.bestStreak + ".";
    $("over-why").textContent = "Lượt cuối mất vì: " + (s.lastLoss || "hết lượt") + ".";
    $("over-best").innerHTML = rec && s.score > 0 ? '<span class="record">Kỷ lục mới!</span>' : "Kỷ lục: " + best;
    $("over").hidden = false;
    const again = $("again");
    again.disabled = true;
    setTimeout(() => { again.disabled = false; if (again.focus) again.focus(); }, 700);
    sfx.over();
    updateHud(true);
  }

  // ---------- Thao tác ----------
  let activePointer = null;
  function press() {
    if (paused && s && !s.over) { resume(); return; }
    if (!running || !s || s.over) return;
    G.startHold(s);
  }
  function letGo() {
    if (!running || !s) return;
    const cup = G.release(s);
    if (cup) {
      handEmpty = 0.18;
      sfx.throw(cup.p);
      burst(HAND.x, HAND.y, 4, { kind: "steam", speed: 40, g: -30, size: 3, life: 0.6 });
    }
  }
  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    activePointer = e.pointerId;
    if (canvas.setPointerCapture && e.pointerId != null) { try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* bỏ qua */ } }
    press();
  });
  const up = (e) => { if (activePointer == null || e.pointerId == null || e.pointerId === activePointer) { activePointer = null; letGo(); } };
  window.addEventListener("pointerup", up);
  const dropHold = () => { activePointer = null; if (s) G.cancelHold(s); };
  window.addEventListener("pointercancel", dropHold);
  window.addEventListener("blur", dropHold);
  canvas.addEventListener("lostpointercapture", () => { if (activePointer != null) dropHold(); });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "Spacebar" || e.key === "Enter") {
      if (!$("title").hidden || !$("over").hidden) return; // để nút trên thẻ tự xử lý
      e.preventDefault();
      if (!e.repeat) press();
    } else if (e.key === "m" || e.key === "M") toggleMute();
  });
  document.addEventListener("keyup", (e) => {
    if (e.key === " " || e.key === "Spacebar" || e.key === "Enter") { if (running) { e.preventDefault && e.preventDefault(); letGo(); } }
  });
  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) { /* bỏ qua */ }
    showMute();
  }
  function showMute() {
    $("mute").textContent = muted ? "Bật âm" : "Tắt âm";
    $("mute").setAttribute("aria-pressed", muted ? "true" : "false");
  }
  $("mute").addEventListener("click", toggleMute);
  $("start").addEventListener("click", start);
  $("again").addEventListener("click", start);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (s) G.cancelHold(s);
      if (running) { running = false; paused = true; }
    } else if (paused && s && !s.over) {
      showPause();
    }
  });
  function showPause() {
    const t = $("toast");
    t.textContent = "Tạm nghỉ · chạm hoặc bấm phím cách để rót tiếp";
    t.className = "show";
    clearTimeout(toastTimer);
  }
  function resume() {
    paused = false; running = true;
    $("toast").className = "";
    if (audio && audio.state === "suspended" && audio.resume) audio.resume();
  }
  window.addEventListener("resize", resize);

  resize();
  try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch (e) { /* bỏ qua */ }
  showMute();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(canvas);
  if ($("start").focus) $("start").focus();
  $("best").textContent = String(best);
  requestAnimationFrame(frame);
})();

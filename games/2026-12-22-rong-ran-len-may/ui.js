"use strict";
// Rồng Rắn Lên Mây: vẽ canvas, hoạt họa, hạt, âm thanh và thao tác.
(function () {
  const G = window.RongRan;
  const $ = (id) => document.getElementById(id);
  const canvas = $("stage");
  const ctx = canvas.getContext("2d");
  const BEST_KEY = "dotgame:rong-ran-len-may:best";
  const MUTE_KEY = "dotgame:rong-ran-len-may:mute";
  const MOTION_KEY = "dotgame:rong-ran-len-may:motion";
  const sysReduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  let reduce = sysReduce;
  try { if (localStorage.getItem(MOTION_KEY) === "1") reduce = true; } catch (e) { /* bỏ qua */ }

  // Mỗi số một màu áo và một hoa văn khăn riêng, để người mù màu vẫn phân biệt được.
  const COL = { 2: "#f4c84a", 4: "#f08a34", 8: "#e9524f", 16: "#d94f9e", 32: "#8f62f0", 64: "#2f9de6", 128: "#2fbf7a",
    256: "#e8b21e", 512: "#e0563a", 1024: "#5a6cf0", 2048: "#16a3a0" };
  const SCARF = { 2: "plain", 4: "dots", 8: "stripes", 16: "double", 32: "zigzag", 64: "bigdots", 128: "rainbow",
    256: "stripes", 512: "dots", 1024: "zigzag", 2048: "rainbow" };
  // Màu món nhạt, để màu của số (vòng đếm ngược) nổi hơn: chè, cháo, phở, lẩu, bánh đúc, khoai.
  const SOUP = ["#b98d62", "#e8dfcb", "#e2c98f", "#c47a62", "#c9d6aa", "#b9a0b8"];
  const VERSES = ["“Rồng rắn lên mây, có cây lúc lắc…” Mai lại chơi tiếp nhé!", "Thầy thuốc xin đủ khúc đuôi, khúc giữa, khúc đầu rồi. Ván nữa nào!", "Đêm Đông chí còn dài, rồng rắn lại xếp hàng."];
  const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];

  let W = 360, H = 580, dpr = 1, k = 1, fw = 360, fh = 580;
  let s = null, running = false, paused = false, last = 0, time = 0, slow = 1, teach = 1;
  let best = readBest();
  let muted = false, audio = null, noiseBuf = null, musicT = 0, beat = 0;
  const parts = [], floats = [], ghosts = [], loose = [], fliers = [], leaves = [], puffs = [];
  const disp = new Map();   // id bé → vị trí đang vẽ (trượt mượt về vị trí thật)
  const pops = new Map();   // id bé → thời điểm vừa gộp (phóng to rồi nảy)
  let shake = 0, flash = 0, flashColor = "255,255,255", wave = null, overAt = -1, fallen = null, lastTele = -9;
  let warned = false, taughtCut = false, multPop = 0, multLost = 0;
  let bg = null;
  const keys = new Set();
  const joy = { on: false, id: null, ax: 0, ay: 0, px: 0, py: 0 };
  const maxParts = () => (reduce ? 50 : 170);

  // ---------- Kích thước ----------
  function resize() {
    const rect = canvas.getBoundingClientRect();
    W = rect.width || 360;
    H = rect.height || 580;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    // Cạnh ngắn của sân luôn khoảng 360 đơn vị, nên điện thoại nhỏ hay màn ngang đều chơi cùng nhịp.
    // Màn ngang thấp thì giữ chữ số không nhỏ quá: k không dưới 0,9.
    k = Math.max(W > H ? 0.9 : 0.75, Math.min(1.5, Math.min(W, H) / 360));
    fw = W / k; fh = H / k;
    if (s) G.setField(s, fw, fh);
    bg = null;
    if (!leaves.length) for (let i = 0; i < (reduce ? 3 : 7); i++) leaves.push(newLeaf(true));
  }
  function newLeaf(any) {
    return { x: Math.random() * fw, y: any ? Math.random() * fh : -12, vx: 8 + Math.random() * 14, vy: 14 + Math.random() * 16,
      r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 2, sz: 4 + Math.random() * 3 };
  }

  // ---------- Âm thanh tự tổng hợp ----------
  function ac() {
    if (!audio) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      audio = new A();
    }
    if (audio.state === "suspended" && audio.resume) audio.resume();
    return audio;
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted) return;
    try {
      const a = ac(); if (!a) return;
      const t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(a.destination);
      o.start(t); o.stop(t + dur + 0.03);
    } catch (e) { /* không có âm thanh vẫn chơi được */ }
  }
  function noise(dur, vol, freq, q, delay) {
    if (muted) return;
    try {
      const a = ac(); if (!a) return;
      if (!noiseBuf) {
        noiseBuf = a.createBuffer(1, Math.floor(a.sampleRate * 0.6), a.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + (delay || 0);
      src.buffer = noiseBuf;
      f.type = "bandpass"; f.frequency.value = freq || 1200; f.Q.value = q || 0.8;
      g.gain.setValueAtTime(vol || 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f).connect(g).connect(a.destination);
      src.start(t); src.stop(t + dur + 0.02);
    } catch (e) { /* bỏ qua */ }
  }
  function noteFor(v) { return PENTA[Math.max(0, Math.min(PENTA.length - 1, Math.round(Math.log2(v)) - 2))]; }
  const sfx = {
    eat: () => { tone(260, 0.13, "sine", 0.16, 120); noise(0.07, 0.05, 500, 1.5, 0.03); }, // "ực"
    merge: (v, d) => { const f = noteFor(v); tone(f, 0.16, "triangle", 0.11, null, d * 0.07); tone(f * 2, 0.12, "sine", 0.04, null, d * 0.07 + 0.02); },
    drum: () => { tone(120, 0.3, "sine", 0.3, 50); noise(0.12, 0.18, 300, 0.7); },
    whoosh: () => noise(0.3, 0.1, 900, 0.6),
    block: () => { tone(330, 0.12, "square", 0.06, 660); tone(990, 0.2, "triangle", 0.08, null, 0.06); },
    grab: () => { tone(420, 0.45, "sawtooth", 0.07, 110); noise(0.35, 0.18, 700, 0.6); },
    bell: () => { for (const [f, d, v] of [[1046.5, 1.4, 0.1], [1568, 1.1, 0.06], [2093, 0.9, 0.05], [2637, 0.7, 0.03]]) tone(f, d, "sine", v); },
    cool: () => tone(700, 0.12, "sine", 0.03, 420),
    over: () => { tone(392, 0.25, "triangle", 0.12, 330); tone(262, 0.6, "triangle", 0.12, 196, 0.22); },
    start: () => { tone(523, 0.1, "triangle", 0.1); tone(784, 0.16, "triangle", 0.1, null, 0.09); },
  };
  // Nhạc nền đồng dao "rồng rắn lên mây": 4 nốt ngũ cung lặp nhẹ, nghỉ xen giữa.
  const SONG = [392, 440, 392, 329.63, 0, 0, 329.63, 392, 440, 392, 0, 0];
  function music(dt) {
    if (muted || !running || !audio) return;
    musicT += dt;
    if (musicT >= 0.36) {
      musicT -= 0.36;
      const f = SONG[beat % SONG.length];
      if (f) tone(f, 0.3, "triangle", 0.028);
      beat++;
    }
  }

  // ---------- Hạt và chữ nổi ----------
  function burst(x, y, n, o) {
    const cnt = reduce ? Math.ceil(n * 0.3) : n;
    for (let i = 0; i < cnt; i++) {
      if (parts.length >= maxParts()) parts.shift();
      const a = (o.angle != null ? o.angle : -Math.PI / 2) + (Math.random() - 0.5) * (o.spread || Math.PI * 2);
      const sp = (o.speed || 120) * (0.4 + Math.random() * 0.8);
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: (o.life || 0.7) * (0.6 + Math.random() * 0.6),
        size: (o.size || 3) * (0.6 + Math.random() * 0.8), color: o.color || "#fff", g: o.g == null ? 300 : o.g, kind: o.kind || "dot",
        rot: Math.random() * 6.28 });
    }
  }
  function floatText(x, y, text, color, size, life) {
    const half = Math.min(fw / 2 - 4, String(text).length * (size || 18) * 0.3 + 6);
    x = Math.max(half, Math.min(fw - half, x));
    y = Math.max(30 + (size || 18) / 2, Math.min(fh - 10, y));
    floats.push({ x, y, text, color: color || "#ffcf4a", size: size || 18, life: 0, max: life || 1.1 });
  }
  function doShake(a) { if (!reduce) shake = Math.max(shake, a); }
  // Lóe sáng tối đa 0,1 giây, độ đục 0,35.
  function doFlash(c) { if (!reduce) { flash = 0.1; flashColor = c || "255,255,255"; } }
  let toastTimer = 0;
  function toast(msg, danger, ms) {
    const t = $("toast");
    t.textContent = msg;
    t.className = "show" + (danger ? " danger" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = ""; }, ms || 1800);
  }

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
  function clampF(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function colOf(v) { return COL[v] || "#c9c3d9"; }
  let shakeX = 0, shakeY = 0;
  function world() { ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * shakeX, dpr * shakeY); }

  function lanternCount() { return Math.max(3, Math.round(fw / 110)); }
  // Trăng nằm giữa hai đèn lồng cuối, không đè lên đèn nào.
  function moonX() { const n = lanternCount(); return (n - 1) * fw / n; }
  // Nền sân gạch, mái đình, đống rơm: vẽ một lần vào canvas phụ (nếu có), mỗi khung chỉ dán lại.
  function drawYard(c) {
    const g = c.createLinearGradient(0, 0, 0, fh);
    g.addColorStop(0, "#1a1538"); g.addColorStop(0.5, "#221a42"); g.addColorStop(1, "#2a1b3a");
    c.fillStyle = g; c.fillRect(0, 0, fw, fh);
    // Gạch Bát Tràng lát chéo
    const B = 34;
    for (let y = 0, r = 0; y < fh + B; y += B, r++) {
      for (let x = (r % 2) * -B / 2; x < fw + B; x += B) {
        const n = (Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1;
        c.fillStyle = `rgba(${120 + n * 30},${60 + n * 18},${70 + n * 20},${0.16 + Math.abs(n) * 0.06})`;
        c.fillRect(x + 1.5, y + 1.5, B - 3, B - 3);
      }
    }
    c.strokeStyle = "rgba(10,6,24,0.35)"; c.lineWidth = 1;
    // Ánh trăng rằm đổ xiên xuống sân: một vũng sáng lạnh, mờ dần về góc dưới trái
    const mx = moonX();
    const m = c.createRadialGradient(mx, 20, 10, mx, fh * 0.35, Math.max(fw, fh) * 0.75);
    m.addColorStop(0, "rgba(200,215,255,0.16)"); m.addColorStop(0.5, "rgba(170,190,255,0.06)"); m.addColorStop(1, "rgba(170,190,255,0)");
    c.fillStyle = m; c.fillRect(0, 0, fw, fh);
    // Mái đình: viền ngói phía trên với hai đầu đao cong
    c.fillStyle = "#120d26";
    c.beginPath(); c.moveTo(-10, 0); c.lineTo(fw + 10, 0); c.lineTo(fw + 10, 10);
    for (let x = fw; x >= -10; x -= 14) c.quadraticCurveTo(x - 7, 18, x - 14, 10);
    c.closePath(); c.fill();
    c.strokeStyle = "#3a2650"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, 9); c.lineTo(fw, 9); c.stroke();
    // Trăng tròn nhô trên mái, giữa hai đèn lồng
    const mg = c.createRadialGradient(mx, 6, 4, mx, 6, 46);
    mg.addColorStop(0, "rgba(235,240,255,0.55)"); mg.addColorStop(1, "rgba(235,240,255,0)");
    c.fillStyle = mg; c.beginPath(); c.arc(mx, 6, 46, 0, 6.28); c.fill();
    c.fillStyle = "#f4f1e2"; c.beginPath(); c.arc(mx, 6, 13, 0, 6.28); c.fill();
    c.fillStyle = "rgba(190,185,170,0.45)";
    c.beginPath(); c.arc(mx - 4, 3, 3, 0, 6.28); c.fill(); c.beginPath(); c.arc(mx + 4, 10, 2.2, 0, 6.28); c.fill();
    c.strokeStyle = "#5a3a2c"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(4, 14); c.quadraticCurveTo(0, 4, 12, 0); c.stroke();
    c.beginPath(); c.moveTo(fw - 4, 14); c.quadraticCurveTo(fw, 4, fw - 12, 0); c.stroke();
    // Đống rơm hai góc dưới
    for (const [x, flip] of [[18, 1], [fw - 18, -1]]) {
      c.fillStyle = "#6e5226";
      c.beginPath(); c.ellipse(x, fh - 4, 34, 20, 0, Math.PI, 0); c.fill();
      c.strokeStyle = "rgba(230,190,110,0.5)"; c.lineWidth = 1.2;
      for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(x + i * 6, fh - 4); c.lineTo(x + i * 7 + flip * 3, fh - 18 + Math.abs(i) * 2); c.stroke(); }
    }
    // Viền tối quanh sân cho chữ dễ đọc
    const v = c.createRadialGradient(fw / 2, fh / 2, Math.min(fw, fh) * 0.35, fw / 2, fh / 2, Math.max(fw, fh) * 0.75);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(5,3,15,0.45)");
    c.fillStyle = v; c.fillRect(0, 0, fw, fh);
  }
  function drawBackdrop() {
    if (!bg && typeof document.createElement === "function") {
      try {
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(W * dpr)); c.height = Math.max(1, Math.round(H * dpr));
        const cx = c.getContext("2d");
        cx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
        drawYard(cx);
        bg = c;
      } catch (e) { bg = null; }
    }
    if (bg) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(bg, Math.round(dpr * shakeX), Math.round(dpr * shakeY));
      world();
    } else { world(); drawYard(ctx); }
    // Đèn lồng đỏ treo dưới mái, toả sáng nhè nhẹ
    const n = lanternCount();
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * fw / n, sway = reduce ? 0 : Math.sin(time * 1.4 + i) * 3.5;
      const glow = reduce ? 1 : 0.8 + 0.2 * Math.sin(time * 3 + i * 2);
      const gr = ctx.createRadialGradient(x + sway, 32, 2, x + sway, 32, 74);
      gr.addColorStop(0, `rgba(255,140,60,${0.34 * glow})`); gr.addColorStop(0.6, `rgba(255,110,50,${0.08 * glow})`); gr.addColorStop(1, "rgba(255,110,50,0)");
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x + sway, 32, 74, 0, 6.28); ctx.fill();
      ctx.strokeStyle = "#1a1020"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x + sway, 20); ctx.stroke();
      ctx.fillStyle = "#d8322a"; ctx.beginPath(); ctx.ellipse(x + sway, 31, 9, 11, 0, 0, 6.28); ctx.fill();
      ctx.fillStyle = "#ffcf4a"; ctx.fillRect(x + sway - 6, 19, 12, 3); ctx.fillRect(x + sway - 6, 40, 12, 3);
      ctx.fillStyle = `rgba(255,220,140,${0.5 * glow})`; ctx.beginPath(); ctx.ellipse(x + sway, 31, 4, 7, 0, 0, 6.28); ctx.fill();
    }
  }

  function scarfRing(x, y, v, r, ang) {
    const p = SCARF[v] || "plain", c = colOf(v);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.28); ctx.stroke();
    ctx.strokeStyle = shade(c, -0.35);
    if (p === "plain") return;
    if (p === "stripes" || p === "zigzag" || p === "rainbow") {
      const segs = p === "stripes" ? 8 : p === "zigzag" ? 14 : 10;
      for (let i = 0; i < segs; i += (p === "rainbow" ? 1 : 2)) {
        if (p === "rainbow") ctx.strokeStyle = ["#e9524f", "#f4c84a", "#2fbf7a", "#2f9de6", "#8f62f0"][i % 5];
        const a = ang + i * 6.28 / segs;
        ctx.beginPath(); ctx.arc(x, y, r, a, a + 6.28 / segs * (p === "zigzag" ? 0.55 : 1)); ctx.stroke();
      }
      if (p === "zigzag") { ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(20,10,30,0.8)"; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.28); ctx.stroke(); }
    } else if (p === "dots" || p === "bigdots") {
      const n = p === "dots" ? 9 : 5, rad = p === "dots" ? 1.6 : 2.4;
      ctx.fillStyle = shade(c, -0.4);
      for (let i = 0; i < n; i++) { const a = ang + i * 6.28 / n; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, rad, 0, 6.28); ctx.fill(); }
    } else if (p === "double") {
      ctx.lineWidth = 1.6; ctx.strokeStyle = shade(c, -0.45);
      ctx.beginPath(); ctx.arc(x, y, r - 1.6, 0, 6.28); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, r + 1.6, 0, 6.28); ctx.stroke();
    }
  }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }
  function numText(x, y, v, size) {
    const t = String(v), fs = size || (t.length >= 3 ? 13 : 16);
    ctx.font = `900 ${fs}px system-ui,-apple-system,sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineJoin = "round"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(20,8,24,0.95)";
    ctx.strokeText(t, x, y + 1);
    ctx.fillStyle = "#fff"; ctx.fillText(t, x, y + 1);
  }

  // Một bé: áo màu theo số, khăn len hoa văn, quả bông mũ, mặt nhìn theo hướng chạy.
  function drawKid(x, y, v, o) {
    const R = G.KID_R, ang = o.ang || 0, sc = o.scale || 1;
    ctx.save();
    ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    ctx.translate(x, y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale(sc, sc);
    // bóng
    ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.beginPath(); ctx.ellipse(2, 5, R, R * 0.8, 0, 0, 6.28); ctx.fill();
    // đuôi khăn bay phía sau
    const fl = reduce ? 0 : Math.sin(time * 9 + (o.ph || 0)) * 0.35;
    const back = ang + Math.PI;
    ctx.strokeStyle = shade(colOf(v), -0.3); ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(Math.cos(back) * (R - 2), Math.sin(back) * (R - 2));
    ctx.quadraticCurveTo(Math.cos(back + fl) * (R + 8), Math.sin(back + fl) * (R + 8), Math.cos(back - fl * 1.5 + 0.3) * (R + 13), Math.sin(back - fl * 1.5 + 0.3) * (R + 13));
    ctx.stroke(); ctx.lineCap = "butt";
    // áo
    ctx.fillStyle = colOf(v); ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.28); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.22)"; ctx.beginPath(); ctx.arc(-5, -6, R * 0.55, 0, 6.28); ctx.fill();
    // khăn len
    scarfRing(0, 0, v, R - 2.5, ang);
    ctx.lineWidth = 2; ctx.strokeStyle = "rgba(15,6,25,0.9)"; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.28); ctx.stroke();
    // mặt hướng về phía trước: hai mắt nhỏ ở mép
    const fx = Math.cos(ang), fy = Math.sin(ang), px = -fy, py = fx;
    ctx.fillStyle = "#1b0f1f";
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(fx * (R - 4) + px * sd * 5, fy * (R - 4) + py * sd * 5, 1.7, 0, 6.28); ctx.fill(); }
    // quả bông mũ len phía sau
    ctx.fillStyle = "#fff4e4"; ctx.beginPath(); ctx.arc(-fx * (R - 1), -fy * (R - 1), 4, 0, 6.28); ctx.fill();
    if (o.head) drawDragonHat(fx, fy, px, py, R);
    numText(0, 0, v);
    ctx.restore();
  }
  // Mũ đầu rồng giấy cho bé đầu: sừng vàng, mắt to, râu đỏ.
  function drawDragonHat(fx, fy, px, py, R) {
    ctx.fillStyle = "#ffcf4a";
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(px * sd * 7 + fx * 4, py * sd * 7 + fy * 4);
      ctx.lineTo(px * sd * 15 - fx * 10, py * sd * 15 - fy * 10);
      ctx.lineTo(px * sd * 3 - fx * 2, py * sd * 3 - fy * 2);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#d8322a"; ctx.strokeStyle = "#1b0f1f"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(fx * (R + 3), fy * (R + 3), 7, 0, 6.28); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff";
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(fx * (R + 4) + px * sd * 3.5, fy * (R + 4) + py * sd * 3.5, 2.4, 0, 6.28); ctx.fill(); }
    ctx.fillStyle = "#1b0f1f";
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(fx * (R + 5) + px * sd * 3.5, fy * (R + 5) + py * sd * 3.5, 1.2, 0, 6.28); ctx.fill(); }
    if (!reduce) {
      ctx.strokeStyle = "#ff8a3d"; ctx.lineWidth = 1.5;
      for (const sd of [-1, 1]) {
        const w = Math.sin(time * 7 + sd) * 4;
        ctx.beginPath(); ctx.moveTo(fx * (R + 8) + px * sd * 4, fy * (R + 8) + py * sd * 4);
        ctx.quadraticCurveTo(fx * (R + 14) + px * (sd * 10 + w), fy * (R + 14) + py * (sd * 10 + w), fx * (R + 6) + px * sd * 16, fy * (R + 6) + py * sd * 16);
        ctx.stroke();
      }
    }
  }

  // Loại bát so với đoàn: "tail" cùng số ĐUÔI, "match" cùng số một bé khác, "small" nhỏ hơn ĐUÔI (nối đuôi), "cut" chen hàng.
  function bowlKind(b) {
    const tv = G.tailValue(s);
    if (b.v === tv) return "tail";
    if (G.matches(s, b.v)) return "match";
    return b.v < tv ? "small" : "cut";
  }
  function drawBowl(b, kind) {
    const blink = b.life < 0.9 && Math.floor(b.life / 0.15) % 2 === 0;
    const born = Math.min(1, b.age / 0.25);
    const hot = kind === "tail" || kind === "match";
    const pulse = kind === "tail" ? (reduce ? 1.1 : 1.05 + 0.05 * Math.sin(time * 8)) : 1;
    const sc = born * pulse;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.globalAlpha = blink ? 0.3 : kind === "cut" ? 0.55 : 1;
    ctx.scale(sc, sc);
    const R = G.BOWL_R;
    if (hot) {
      // bát sáng: quầng vàng (cùng số ĐUÔI thì sáng hơn và nảy)
      ctx.fillStyle = kind === "tail" ? "rgba(255,230,140,0.26)" : "rgba(255,230,140,0.14)";
      ctx.beginPath(); ctx.arc(0, 0, R + 11, 0, 6.28); ctx.fill();
      ctx.strokeStyle = "rgba(255,240,180,0.85)"; ctx.lineWidth = kind === "tail" ? 2 : 1.2;
      ctx.beginPath(); ctx.arc(0, 0, R + 9, 0, 6.28); ctx.stroke();
    }
    // vòng đếm ngược màu theo số
    ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath(); ctx.arc(0, 0, R + 5, 0, 6.28); ctx.stroke();
    ctx.strokeStyle = colOf(b.v);
    ctx.beginPath(); ctx.arc(0, 0, R + 5, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.max(0, b.life / b.max)); ctx.stroke();
    // bát sứ và món nóng
    ctx.fillStyle = kind === "cut" ? "#b9bccb" : "#e9eef6"; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.28); ctx.fill();
    ctx.fillStyle = "#4a6fb5"; ctx.beginPath(); ctx.arc(0, 0, R - 1.2, 0, 6.28); ctx.lineWidth = 1.2; ctx.strokeStyle = "#4a6fb5"; ctx.stroke();
    ctx.fillStyle = SOUP[b.kind % SOUP.length]; ctx.beginPath(); ctx.arc(0, 0, R - 3.5, 0, 6.28); ctx.fill();
    if (b.kind === 2) { ctx.fillStyle = "#5bb04a"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * 1.7) * 6, Math.sin(i * 1.7) * 6, 1.6, 0, 6.28); ctx.fill(); } }
    numText(0, 0, b.v, String(b.v).length >= 3 ? 12 : 14);
    ctx.restore();
  }

  // Thầy thuốc: áo the nâu, khăn xếp vàng, râu bạc, túi thuốc.
  function drawDoctor(d) {
    const R = G.DOC_R;
    const fx = d.state === "prowl" || d.state === "carry" ? 0 : d.dx, fy = d.state === "prowl" || d.state === "carry" ? 1 : d.dy;
    let sc = 1, jx = 0;
    if (d.state === "tele") { sc = 0.88; jx = reduce ? 0 : Math.sin(time * 60) * 1.5; }
    ctx.save();
    ctx.translate(d.x + jx, d.y);
    ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.beginPath(); ctx.ellipse(3, 6, R + 2, R * 0.8, 0, 0, 6.28); ctx.fill();
    if (d.state === "lunge" && !reduce) {
      ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-fx * 22 - fy * i * 9, -fy * 22 + fx * i * 9); ctx.lineTo(-fx * 46 - fy * i * 9, -fy * 46 + fx * i * 9); ctx.stroke(); }
    }
    ctx.scale(sc, sc);
    ctx.fillStyle = "#5a3a26"; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.28); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = "#1b0f1f"; ctx.stroke();
    // túi thuốc
    ctx.fillStyle = "#8a6a3a"; rr(fy * 12 - 5, -fx * 12 - 5, 10, 10, 2); ctx.fill(); ctx.strokeStyle = "#1b0f1f"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#e9524f"; ctx.fillRect(fy * 12 - 1, -fx * 12 - 3.5, 2, 7); ctx.fillRect(fy * 12 - 3.5, -fx * 12 - 1, 7, 2);
    // gậy trúc
    ctx.strokeStyle = "#a07a3a"; ctx.lineWidth = 2.5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-fy * 14 - fx * 4, fx * 14 - fy * 4); ctx.lineTo(-fy * 16 + fx * 22, fx * 16 + fy * 22); ctx.stroke();
    ctx.lineCap = "butt";
    // mặt và chòm râu bạc phía trước
    ctx.fillStyle = "#e7b98c"; ctx.beginPath(); ctx.arc(fx * 7, fy * 7, 7.5, 0, 6.28); ctx.fill();
    ctx.fillStyle = "#f3f0ea";
    ctx.beginPath(); ctx.moveTo(fx * 9 - fy * 5, fy * 9 + fx * 5); ctx.lineTo(fx * 22, fy * 22); ctx.lineTo(fx * 9 + fy * 5, fy * 9 - fx * 5); ctx.closePath(); ctx.fill();
    // khăn xếp: vành khăn vàng quấn quanh đầu, nếp gấp chéo
    ctx.fillStyle = "#2a1a22"; ctx.beginPath(); ctx.arc(-fx * 2, -fy * 2, 6, 0, 6.28); ctx.fill();
    ctx.strokeStyle = "#d9a23a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-fx * 2, -fy * 2, 8, 0, 6.28); ctx.stroke();
    ctx.strokeStyle = "#7a4a12"; ctx.lineWidth = 1.4;
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785;
      ctx.beginPath(); ctx.moveTo(-fx * 2 + Math.cos(a) * 5.5, -fy * 2 + Math.sin(a) * 5.5); ctx.lineTo(-fx * 2 + Math.cos(a + 0.4) * 10.5, -fy * 2 + Math.sin(a + 0.4) * 10.5); ctx.stroke();
    }
    ctx.fillStyle = "#1b0f1f";
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(fx * 10 - fy * sd * 3, fy * 10 + fx * sd * 3, 1.4, 0, 6.28); ctx.fill(); }
    ctx.restore();
    if (d.state === "tele") {
      // dấu "!" phía sau lưng ông (ngược hướng lao), để không đè lên các bé ông đang nhắm
      const bx = clampF(d.x - d.dx * (R + 18), 12, fw - 12), by = clampF(d.y - d.dy * (R + 18), 14, fh - 14);
      ctx.fillStyle = "#fff6e8"; rr(bx - 11, by - 13, 22, 26, 8); ctx.fill();
      ctx.strokeStyle = "#e9524f"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = "#e9524f"; ctx.font = "900 20px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("!", bx, by + 1);
    } else if (s && s.t < G.FIRST_LUNGE && !s.demo) {
      ctx.font = "800 11px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 3; ctx.strokeStyle = "rgba(14,10,36,0.9)"; ctx.strokeText("thầy thuốc", d.x, d.y + R + 12);
      ctx.fillStyle = "#ffd1ca"; ctx.fillText("thầy thuốc", d.x, d.y + R + 12);
    } else if (d.state === "stun") {
      for (let i = 0; i < 3; i++) {
        const a = time * 5 + i * 2.1;
        ctx.fillStyle = "#ffcf4a"; ctx.font = "900 12px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("✦", d.x + Math.cos(a) * 16, d.y - R - 6 + Math.sin(a) * 5);
      }
    }
  }

  // Vạch báo đường lao: vẽ dưới đoàn (không cắt ngang số), dừng ở chỗ ông sẽ chạm bé cuối.
  // Lượt trên chỉ có mũi tên và vòng ngắm đỏ quanh bé cuối, để thấy rõ ông nhắm ai.
  function lungeView() {
    const p = G.lungePath(s);
    if (!p) return null;
    const d = s.doc, k = kidPos(s.kids[s.kids.length - 1]);
    const ux = d.dx, uy = d.dy;
    const left = d.state === "lunge" ? Math.max(0, G.LUNGE_LEN - d.went) : G.LUNGE_LEN;
    const proj = (k.x - d.x) * ux + (k.y - d.y) * uy;
    const L = Math.max(Math.min(24, left), Math.min(left, proj - G.KID_R));
    return { x1: d.x, y1: d.y, x2: d.x + ux * L, y2: d.y + uy * L, k, tele: d.state === "tele", a: Math.atan2(uy, ux) };
  }
  function drawLungeLine(top) {
    const v = lungeView();
    if (!v) return;
    const d = s.doc;
    const prog = v.tele ? 1 - d.timer / Math.max(0.01, d.teleMax || G.teleTime(s.t)) : 1;
    ctx.save();
    ctx.lineCap = "round";
    if (!top) {
      ctx.lineWidth = 12; ctx.strokeStyle = `rgba(255,80,60,${v.tele ? 0.15 + 0.2 * prog : 0.35})`;
      ctx.beginPath(); ctx.moveTo(v.x1, v.y1); ctx.lineTo(v.x2, v.y2); ctx.stroke();
      if (ctx.setLineDash) ctx.setLineDash([10, 8]);
      if (ctx.lineDashOffset != null && !reduce) ctx.lineDashOffset = -time * 40;
      ctx.lineWidth = 5; ctx.strokeStyle = "rgba(20,8,24,0.8)";
      ctx.beginPath(); ctx.moveTo(v.x1, v.y1); ctx.lineTo(v.x2, v.y2); ctx.stroke();
      ctx.lineWidth = 2.5; ctx.strokeStyle = v.tele ? "#fff6e8" : "#ff6b5b";
      ctx.beginPath(); ctx.moveTo(v.x1, v.y1); ctx.lineTo(v.x2, v.y2); ctx.stroke();
      if (ctx.setLineDash) ctx.setLineDash([]);
      ctx.restore();
      return;
    }
    // mũi tên ở cuối vạch
    const a = v.a;
    ctx.fillStyle = "#ff6b5b"; ctx.strokeStyle = "rgba(20,8,24,0.85)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(v.x2 + Math.cos(a) * 6, v.y2 + Math.sin(a) * 6);
    ctx.lineTo(v.x2 + Math.cos(a + 2.5) * 11, v.y2 + Math.sin(a + 2.5) * 11);
    ctx.lineTo(v.x2 + Math.cos(a - 2.5) * 11, v.y2 + Math.sin(a - 2.5) * 11); ctx.closePath(); ctx.fill(); ctx.stroke();
    // vòng ngắm quanh bé cuối
    const blinkA = reduce ? 0.9 : 0.55 + 0.4 * Math.abs(Math.sin(time * 10));
    ctx.strokeStyle = `rgba(255,90,70,${blinkA})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(v.k.x, v.k.y, G.KID_R + 9, 0, 6.28); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const q = i * Math.PI / 2 + (reduce ? 0 : time * 1.5);
      ctx.beginPath(); ctx.moveTo(v.k.x + Math.cos(q) * (G.KID_R + 5), v.k.y + Math.sin(q) * (G.KID_R + 5));
      ctx.lineTo(v.k.x + Math.cos(q) * (G.KID_R + 13), v.k.y + Math.sin(q) * (G.KID_R + 13)); ctx.stroke();
    }
    ctx.restore();
  }

  function kidPos(kd) {
    let p = disp.get(kd.id);
    if (!p) { p = { x: kd.x, y: kd.y, ph: Math.random() * 6.28 }; disp.set(kd.id, p); }
    return p;
  }

  function drawChain() {
    const kids = s.kids, n = kids.length;
    const tv = kids[n - 1].v;
    // tay nắm áo: nối từ mỗi bé tới bé phía trước
    ctx.strokeStyle = "#e7b98c"; ctx.lineWidth = 4; ctx.lineCap = "round";
    for (let i = 1; i < n; i++) {
      const a = kidPos(kids[i]), b = kidPos(kids[i - 1]);
      if (Math.hypot(a.x - b.x, a.y - b.y) > G.GAP * 1.6) continue;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo((a.x + b.x) / 2, (a.y + b.y) / 2); ctx.stroke();
    }
    ctx.lineCap = "butt";
    // vẽ từ đuôi lên đầu để đầu luôn nằm trên
    for (let i = n - 1; i >= 0; i--) {
      const kd = kids[i], p = kidPos(kd);
      const prev = i > 0 ? kidPos(kids[i - 1]) : null;
      const ang = i === 0 ? s.head.ang : Math.atan2(prev.y - p.y, prev.x - p.x);
      let sc = 1 + (reduce ? 0 : Math.sin(time * 8 + i * 0.9) * 0.035);
      const pt = pops.get(kd.id);
      if (pt != null) { const u = time - pt; if (u < 0.35) sc *= 1 + Math.sin(u / 0.35 * Math.PI) * (reduce ? 0.15 : 0.4); else pops.delete(kd.id); }
      if (wave && !reduce) { const wi = (time - wave.t) / 0.07; if (Math.abs(wi - (n - 1 - i)) < 1) sc *= 1.12; }
      if (i === n - 1 && n > 1) {
        // vòng sáng nhấp nháy quanh bé cuối
        const a = reduce ? 0.85 : 0.775 + 0.175 * Math.sin(time * 7);
        ctx.strokeStyle = `rgba(255,250,235,${a})`; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, G.KID_R + 6, 0, 6.28); ctx.stroke();
      }
      drawKid(p.x, p.y, kd.v, { ang, scale: sc, head: i === 0, ph: p.ph, alpha: i === 0 ? 1 : 0.95 });
      if (wave && !reduce) {
        const wi = (time - wave.t) / 0.07;
        if (Math.abs(wi - (n - 1 - i)) < 1) {
          ctx.fillStyle = "rgba(255,240,170,0.35)"; ctx.beginPath(); ctx.arc(p.x, p.y, G.KID_R + 4, 0, 6.28); ctx.fill();
        }
      }
    }
    if (n === 1) {
      const p = kidPos(kids[0]);
      ctx.strokeStyle = `rgba(255,236,150,${reduce ? 0.5 : 0.3 + 0.25 * Math.sin(time * 7)})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, G.KID_R + 8, 0, 6.28); ctx.stroke();
    }
    return tv;
  }

  function drawJoystick() {
    if (!joy.on || !s || s.over) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(joy.ax, joy.ay, 50, 0, 6.28); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.07)"; ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.beginPath(); ctx.arc(joy.px, joy.py, 14, 0, 6.28); ctx.fill();
  }

  // Hai dòng hướng dẫn 12 giây đầu: màn dọc ở đáy sân, màn ngang ngay dưới đèn lồng. Bát không mọc dưới chữ.
  function drawHints() {
    if (!s || s.demo || s.t > G.HINT_T || s.over) return;
    const a = s.t < G.HINT_T - 2 ? 1 : Math.max(0, (G.HINT_T - s.t) / 2);
    ctx.save();
    ctx.globalAlpha = a;
    const lines = ["Kéo ở đâu cũng được để lái đầu rồng", "Ăn bát sáng (cùng số): gộp đôi, tăng nhân điểm"];
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const land = fw > fh;
    lines.forEach((t, i) => {
      let fs = 14;
      ctx.font = `800 ${fs}px system-ui,sans-serif`;
      let mt = ctx.measureText(t), tw = mt && mt.width ? mt.width : t.length * 7.4;
      if (tw > fw - 40) { fs = Math.max(11, Math.floor(fs * (fw - 40) / tw)); ctx.font = `800 ${fs}px system-ui,sans-serif`; tw = tw * fs / 14; }
      const y = land ? 64 + i * 26 : fh - 70 + i * 26, w = Math.min(fw - 16, tw + 24);
      ctx.fillStyle = "rgba(14,10,36,0.78)"; rr(fw / 2 - w / 2, y - 11, w, 22, 11); ctx.fill();
      ctx.fillStyle = i ? "#ffe9a0" : "#fff6e8"; ctx.fillText(t, fw / 2, y + 1);
    });
    ctx.restore();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    shakeX = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    shakeY = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    drawBackdrop();
    world();
    // lá bàng đỏ trôi
    for (const l of leaves) {
      ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(l.r);
      ctx.fillStyle = "rgba(196,58,40,0.75)"; ctx.beginPath(); ctx.ellipse(0, 0, l.sz * 1.4, l.sz, 0, 0, 6.28); ctx.fill();
      ctx.strokeStyle = "rgba(90,20,15,0.7)"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-l.sz * 1.4, 0); ctx.lineTo(l.sz * 1.4, 0); ctx.stroke();
      ctx.restore();
    }
    if (s) {
      for (const b of s.bowls) drawBowl(b, bowlKind(b));
      if (!s.over) drawLungeLine(false);
      // hai bé vừa gộp trượt vào nhau
      for (const g of ghosts) {
        const u = Math.min(1, g.t / 0.15), to = disp.get(g.to) || g;
        drawKid(g.x + (to.x - g.x) * u, g.y + (to.y - g.y) * u, g.v, { scale: 1 - u * 0.4, alpha: 1 - u * 0.5 });
      }
      if (fallen) {
        for (const f of fallen) drawKid(f.x, f.y, f.v, { ang: f.ang, rot: f.rot, scale: f.sc, alpha: 0.95 });
      } else drawChain();
      // hơi thở phả khói
      for (const p of puffs) {
        ctx.fillStyle = `rgba(235,240,255,${0.35 * (1 - p.t / 0.9)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, 3 + p.t * 9, 0, 6.28); ctx.fill();
      }
      for (const l of loose) drawKid(l.x, l.y, l.v, { ang: l.ang, rot: l.rot, scale: 0.9, alpha: Math.max(0, 1 - l.t / 1.6) });
      if (!s.over) drawLungeLine(true);
      drawDoctor(s.doc);
      for (const f of fliers) {
        const u = f.t;
        const y = f.y0 - u * u * 260 - u * 80, x = f.x0 + Math.sin(u * 5) * 18;
        // mây xoáy
        for (let i = 0; i < 5; i++) {
          const a = u * 6 + i * 1.256;
          ctx.fillStyle = `rgba(240,240,255,${0.5 * Math.max(0, 1 - u / 1.6)})`;
          ctx.beginPath(); ctx.arc(x + Math.cos(a) * 26, y + 18 + Math.sin(a) * 8, 10 + i % 2 * 4, 0, 6.28); ctx.fill();
        }
        drawKid(x, y, f.v, { ang: -Math.PI / 2, scale: 1.2 + u * 0.3, alpha: Math.max(0, 1 - Math.max(0, u - 1.1) / 0.5) });
      }
    }
    for (const p of parts) {
      const a = Math.max(0, 1 - p.life / p.max);
      ctx.globalAlpha = a;
      if (p.kind === "confetti") {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot + p.life * 8); ctx.fillStyle = p.color; ctx.fillRect(-p.size, -p.size / 2, p.size * 2, p.size); ctx.restore();
      } else if (p.kind === "puff") {
        ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 + p.life * 2), 0, 6.28); ctx.fill();
      } else {
        ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.28); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    for (const f of floats) {
      const a = Math.max(0, 1 - f.life / f.max);
      const sc = 1 + (reduce ? 0 : Math.max(0, 0.4 - f.life * 2));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(f.x, f.y - f.life * 36);
      ctx.scale(sc, sc);
      ctx.font = `900 ${f.size}px system-ui,sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineJoin = "round"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(20,8,24,0.9)"; ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color; ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
    drawHints();
    drawJoystick();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (flash > 0) { ctx.fillStyle = `rgba(${flashColor},0.35)`; ctx.fillRect(0, 0, W, H); }
  }

  // ---------- Vòng lặp ----------
  function step(rawDt) {
    const dt = rawDt * slow;
    time += dt;
    if (!running && s && s.demo) {
      // màn mở đầu: đoàn tự chạy vòng quanh sân cho sinh động, thầy không vồ
      const h = s.head, near = h.x < 70 || h.y < 90 || h.x > fw - 70 || h.y > fh - 70;
      G.setSteer(s, near ? Math.atan2(fh / 2 - h.y, fw / 2 - h.x) : h.ang + Math.sin(time * 0.8) * 0.5);
      s.doc.cd = 99; s.khan = 0;
      G.update(s, rawDt);
    }
    if (running && s && !s.over) {
      steerFromInput();
      // Lần vồ đầu tiên: cả sân chạy chậm lại (0,6 lần) trong lúc thầy khom người, để người mới kịp nhìn vạch.
      teach = s.doc.state === "tele" && s.stats.lunges === 1 ? 0.6 : 1;
      const evs = G.update(s, rawDt * teach);
      const cloud = evs.some((e) => e.type === "cloud");
      for (const e of evs) { if (cloud && (e.type === "merge" || e.type === "eat")) e.quiet = true; onEvent(e); }
      if (!warned && s.t >= G.HINT_T) { warned = true; toast("Sắp tới: thầy thuốc vồ bé cuối. Đưa đầu rồng chắn ngang vạch đứt!", true, 2600); }
      music(rawDt);
      // hà hơi ra khói từ đầu rồng
      if (!reduce && Math.random() < rawDt * 1.2) {
        const h = s.head;
        puffs.push({ x: h.x + Math.cos(h.ang) * 24, y: h.y + Math.sin(h.ang) * 24, vx: Math.cos(h.ang) * 20, vy: Math.sin(h.ang) * 20 - 8, t: 0 });
      }
    }
    if (s) {
      // vị trí vẽ trượt về vị trí thật trong khoảng 150 mili giây
      const f = 1 - Math.exp(-rawDt * 22);
      const ids = new Set();
      for (const kd of s.kids) {
        const p = kidPos(kd); ids.add(kd.id);
        p.x += (kd.x - p.x) * f; p.y += (kd.y - p.y) * f;
      }
      for (const id of [...disp.keys()]) if (!ids.has(id) && !ghosts.some((g) => g.to === id)) disp.delete(id);
    }
    for (const g of ghosts) g.t += rawDt;
    for (let i = ghosts.length - 1; i >= 0; i--) if (ghosts[i].t > 0.15) ghosts.splice(i, 1);
    for (const p of parts) { p.life += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life >= parts[i].max) parts.splice(i, 1);
    for (const f of floats) f.life += dt;
    for (let i = floats.length - 1; i >= 0; i--) if (floats[i].life > floats[i].max) floats.splice(i, 1);
    for (const p of puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    for (let i = puffs.length - 1; i >= 0; i--) if (puffs[i].t > 0.9) puffs.splice(i, 1);
    for (const l of loose) {
      l.t += dt;
      const d = s ? s.doc : null;
      if (d && l.t < 1.2) { const tx = d.x + l.ox, ty = d.y + l.oy; l.x += (tx - l.x) * Math.min(1, dt * 8); l.y += (ty - l.y) * Math.min(1, dt * 8); }
      else { l.x += l.vx * dt; l.y += l.vy * dt; }
      l.rot += dt * 2;
    }
    for (let i = loose.length - 1; i >= 0; i--) if (loose[i].t > 1.6) loose.splice(i, 1);
    for (const f of fliers) f.t += dt;
    for (let i = fliers.length - 1; i >= 0; i--) if (fliers[i].t > 1.7) fliers.splice(i, 1);
    if (wave && time - wave.t > 1.2) wave = null;
    if (fallen) for (const f of fallen) { const u = Math.min(1, (time - overAt) / 0.6); f.x = f.x0 + f.dx * u; f.y = f.y0 + f.dy * u; f.rot = f.r1 * u; f.sc = 1 - 0.12 * u; }
    for (const l of leaves) {
      l.x += l.vx * dt + (reduce ? 0 : Math.sin(time + l.r) * 6 * dt); l.y += l.vy * dt; l.r += l.vr * dt;
      if (l.y > fh + 20 || l.x > fw + 20) Object.assign(l, newLeaf(false), { x: Math.random() * fw * 0.8 - 20 });
    }
    shake = Math.max(0, shake - rawDt * 40);
    flash = Math.max(0, flash - rawDt);
  }

  function onEvent(e) {
    if (e.type === "eat") {
      // bé mới chạy từ chỗ bát vào đoàn (hoặc vào bé cùng số để gộp)
      disp.set(e.added.id, { x: e.bowl.x, y: e.bowl.y, ph: Math.random() * 6.28 });
      burst(e.bowl.x, e.bowl.y, 8, { kind: "puff", color: "rgba(255,255,255,0.35)", speed: 50, g: -40, size: 3, life: 0.7 });
      sfx.eat();
      if (e.merged) {
        if (e.next > e.mult) multPop = time;
        if (!e.quiet) {
          // Một dòng điểm cho cả lần ăn, đặt lệch sang bên đoàn để không che các bé.
          const kp = disp.get(e.kid.id) || e.kid, h = s.head;
          let nx = -Math.sin(h.ang), ny = Math.cos(h.ang);
          if ((fw / 2 - kp.x) * nx + (fh / 2 - kp.y) * ny < 0) { nx = -nx; ny = -ny; }
          const txt = e.depth >= 3 ? "Gộp " + e.depth + " tầng! +" + e.points : "+" + e.points + (e.depth === 2 ? " · 2 tầng" : "");
          const size = e.depth >= 3 ? 20 : 16, half = txt.length * size * 0.29;
          // lệch đủ xa để cả dòng chữ nằm ngoài thân đoàn: theo bề ngang chữ khi lệch ngang, theo bề cao khi lệch dọc
          const off = G.KID_R + 10 + Math.abs(nx) * half + Math.abs(ny) * size * 0.6;
          floatText(kp.x + nx * off, kp.y + ny * off, txt, e.depth >= 3 ? "#ff9ad5" : "#ffe066", size, e.depth >= 3 ? 1.4 : 1.1);
        }
      } else if (e.cut) {
        floatText(e.bowl.x, e.bowl.y - 18, e.lost ? "Chen hàng! ×1" : "chen hàng", "#ffb3a8", e.lost ? 15 : 12, 1);
        if (e.lost) { multLost = time; sfx.cool(); }
        if (!taughtCut && e.lost) { taughtCut = true; toast("Bé chen hàng: nhân điểm về ×1. Bát mờ là bát chen hàng."); }
      } else floatText(e.bowl.x, e.bowl.y - 18, "nối đuôi", "#e8e0f6", 12, 0.8);
    } else if (e.type === "merge") {
      const kp = disp.get(e.kid.id);
      const gp = disp.get(e.goneId);
      if (gp) ghosts.push({ x: gp.x, y: gp.y, v: e.value / 2, to: e.kid.id, t: 0 });
      pops.set(e.kid.id, time + e.depth * 0.06);
      const x = kp ? kp.x : e.kid.x, y = kp ? kp.y : e.kid.y;
      burst(x, y, 10 + e.depth * 3, { color: e.depth > 1 ? "#ffe066" : "#ffd23f", speed: 150 + e.depth * 20, g: 200, size: 2.6, life: 0.6 });
      sfx.merge(e.value, e.depth - 1);
      if (e.depth >= 2) wave = { t: time };
      if (e.depth >= 3) doShake(3);
    } else if (e.type === "join") {
      disp.set(e.kid.id, { x: e.from.x, y: e.from.y, ph: Math.random() * 6.28 });
      const p = disp.get(e.kid.id);
      floatText(p.x, p.y - 22, "Bé út vào nắm áo!", "#fff6e8", 13, 1);
      burst(p.x, p.y, 6, { kind: "puff", color: "rgba(255,240,200,0.35)", speed: 40, g: -30, size: 3, life: 0.6 });
      tone(660, 0.1, "triangle", 0.06); tone(880, 0.12, "triangle", 0.05, null, 0.08);
    } else if (e.type === "tele") {
      sfx.drum();
      lastTele = time;
      if (e.first) { toast("Thầy thuốc vồ bé cuối! Đưa đầu rồng chắn ngang vạch đứt", true, 2400); }
    } else if (e.type === "lunge") {
      sfx.whoosh();
    } else if (e.type === "block") {
      floatText(e.x, e.y - 30, "Dang tay! +" + e.points, "#7ee08a", 20, 1.2);
      burst(e.x, e.y, 16, { color: "#fff6c8", speed: 200, g: 100, size: 2.4, life: 0.5 });
      doFlash("255,255,255");
      sfx.block();
    } else if (e.type === "grab") {
      for (const kd of e.taken) {
        const p = disp.get(kd.id) || kd;
        loose.push({ v: kd.v, x: p.x, y: p.y, ox: (Math.random() - 0.5) * 30, oy: (Math.random() - 0.5) * 30, vx: (Math.random() - 0.5) * 40, vy: -20, t: 0, rot: 0, ang: 0 });
        burst(p.x, p.y, 8, { color: colOf(kd.v), speed: 120, g: 260, size: 2.4, life: 0.6 });
      }
      // khăn rơi xuống sân
      burst(e.x, e.y, 12, { color: "#e8443a", speed: 140, g: 300, size: 3, life: 0.9 });
      floatText(e.x, e.y - 36, "Xin " + e.khuc + "!", "#ff8a7a", 20, 1.3);
      doShake(10); doFlash("255,80,60");
      sfx.grab();
      try { if (!reduce && navigator.vibrate) navigator.vibrate(90); } catch (err) { /* bỏ qua */ }
      if (e.khan < G.MAX_KHAN) toast("Bị xin " + e.khuc + "! Còn " + (G.MAX_KHAN - e.khan) + " khăn", true);
      updateHud(true);
    } else if (e.type === "cloud") {
      const p = disp.get(e.kid.id) || e.kid;
      fliers.push({ v: e.kid.v, x0: p.x, y0: p.y, t: 0 });
      floatText(p.x, p.y - 40, "Lên mây!", "#ffe066", 26, 1.5);
      floatText(p.x, p.y - 14, "+" + e.points, "#d6f179", 16, 1.3);
      burst(p.x, p.y, 30, { color: "#ffe066", speed: 240, g: 120, size: 3, life: 1 });
      burst(p.x, p.y, 14, { kind: "puff", color: "rgba(240,240,255,0.5)", speed: 90, g: -20, size: 6, life: 1.2 });
      doFlash("255,240,180");
      sfx.bell();
      toast("Lên mây! Mốc tiếp theo: " + e.next);
      updateHud(true);
    } else if (e.type === "cool") {
      burst(e.bowl.x, e.bowl.y, 5, { kind: "puff", color: "rgba(200,220,255,0.35)", speed: 30, g: -20, size: 3, life: 0.6 });
      sfx.cool();
    } else if (e.type === "over") {
      overAt = time; slow = 0.35; teach = 1;
      fallen = s.kids.map((kd) => {
        const p = disp.get(kd.id) || kd;
        return { v: kd.v, x0: p.x, y0: p.y, x: p.x, y: p.y, dx: (Math.random() - 0.5) * 40, dy: 10 + Math.random() * 16, r1: (Math.random() - 0.5) * 2.4, rot: 0, sc: 1, ang: Math.random() * 6.28 };
      });
      sfx.over();
      setTimeout(gameOver, 1300);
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
    const n = s.kids.length, tv = s.kids[n - 1].v, mu = G.mult(s);
    const key = s.khan + "|" + s.score + "|" + Math.floor(s.t) + "|" + tv + "|" + s.goal + "|" + mu + "|" + (time - multPop < 0.4) + "|" + (time - multLost < 0.6);
    if (!force && key === hudKey) return;
    hudKey = key;
    let lives = "";
    for (let i = 0; i < G.MAX_KHAN; i++) lives += `<i class="${i < G.MAX_KHAN - s.khan ? "on" : ""}"></i>`;
    $("lives").innerHTML = lives;
    $("lives").setAttribute("aria-label", "Còn " + (G.MAX_KHAN - s.khan) + " khăn");
    $("score").textContent = String(s.score);
    $("best").textContent = String(Math.max(best, s.score));
    const m = Math.floor(s.t / 60), sec = Math.floor(s.t % 60);
    $("level").textContent = m + ":" + String(sec).padStart(2, "0") + " · Mức " + G.levelAt(s.t) + " · Mốc " + s.goal;
    const chip = $("tail");
    chip.hidden = false;
    // Đuôi to hơn bát lớn nhất có trên sân: phải nối đuôi bằng bát nhỏ rồi gộp dần lên.
    chip.textContent = "ĐUÔI " + tv + (tv > G.bowlCap(s) ? " · nối bát nhỏ" : "");
    if (chip.style) { chip.style.background = colOf(tv); chip.style.color = inkOn(colOf(tv)); }
    const mc = $("mult");
    mc.hidden = false;
    mc.textContent = "NHÂN ×" + mu;
    mc.className = "chip mult" + (mu >= 4 ? " hot" : "") + (time - multPop < 0.4 ? " up" : "") + (time - multLost < 0.6 ? " lost" : "");
    mc.setAttribute("aria-label", "Nhân điểm ×" + mu);
  }
  // Chữ trên chip: trắng hay tím đậm, chọn cái nào tương phản hơn với màu nền.
  function lum(hex) {
    const n = parseInt(hex.slice(1), 16);
    const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
  }
  function inkOn(bg) {
    const L = lum(bg), white = 1.05 / (L + 0.05), dark = (L + 0.05) / (lum("#2a1030") + 0.05);
    return dark > white ? "#2a1030" : "#ffffff";
  }

  function readBest() {
    try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; }
  }
  function saveBest(v) { try { localStorage.setItem(BEST_KEY, String(v)); } catch (e) { /* bỏ qua */ } }

  function start() {
    s = G.newGame(null, fw, fh);
    disp.clear(); pops.clear();
    parts.length = 0; floats.length = 0; ghosts.length = 0; loose.length = 0; fliers.length = 0; puffs.length = 0;
    wave = null; fallen = null; overAt = -1; slow = 1; teach = 1; paused = false; beat = 0; musicT = 0; multPop = 0; multLost = 0;
    joy.on = false; keys.clear();
    clearTimeout(toastTimer);
    $("toast").className = ""; $("toast").textContent = "";
    running = true;
    showPauseBtn();
    $("title").hidden = true;
    $("over").hidden = true;
    hudKey = "";
    updateHud(true);
    try { ac(); } catch (e) { /* bỏ qua */ }
    sfx.start();
  }

  function gameOver() {
    running = false; paused = false;
    slow = 1; teach = 1;
    joy.on = false; keys.clear();
    clearTimeout(toastTimer);
    $("toast").className = ""; $("toast").textContent = "";
    showPauseBtn();
    const st = s.stats;
    const rec = s.score > best;
    if (rec) { best = s.score; saveBest(best); }
    $("over-score").textContent = String(s.score);
    const m = Math.floor(s.t / 60), sec = Math.floor(s.t % 60);
    $("over-stats").textContent = "Số lớn nhất " + s.best + " · Nhân cao nhất ×" + st.maxMult + " · Lên mây " + st.clouds + " lần · Chơi " + m + ":" + String(sec).padStart(2, "0") + ".";
    // Dạy một điều cho ván sau, thay vì nhắc lại lý do thua.
    const tips = ["Dang tay " + st.blocks + "/" + st.lunges + " cú vồ."];
    if (!st.lunges || st.blocks / st.lunges < 0.5) tips.push("Mẹo: thấy dấu !, đưa đầu rồng vào giữa ông và bé cuối.");
    if (!st.clouds) { const head = s.kids.length ? s.kids[0].v : 0; tips.push("Bé đầu còn thiếu " + Math.max(0, s.goal - head) + " nữa là lên mây."); }
    else if (st.stray > 2) tips.push("Mẹo: bát mờ là bé chen hàng, ăn vào mất nhân điểm.");
    $("over-why").textContent = tips.join(" ");
    $("over-verse").textContent = VERSES[Math.floor(Math.random() * VERSES.length)];
    $("over-best").innerHTML = rec && s.score > 0 ? '<span class="record">KỶ LỤC MỚI!</span>' : "Kỷ lục: " + best;
    $("over").hidden = false;
    if (rec && s.score > 0) {
      for (let i = 0; i < 4; i++) burst(fw * (0.2 + i * 0.2), fh * 0.3, 18, { kind: "confetti", color: ["#ffcf4a", "#e9524f", "#7ee08a", "#2f9de6"][i], speed: 260, g: 260, size: 3, life: 1.6 });
    }
    const again = $("again");
    again.disabled = true;
    setTimeout(() => { again.disabled = false; if (again.focus) again.focus(); }, 700);
    updateHud(true);
  }

  // ---------- Thao tác ----------
  function steerFromInput() {
    if (!s) return;
    if (joy.on) {
      const dx = joy.px - joy.ax, dy = joy.py - joy.ay;
      if (Math.hypot(dx, dy) > 10) { G.setSteer(s, Math.atan2(dy, dx)); return; }
    }
    let x = 0, y = 0;
    if (keys.has("left")) x--; if (keys.has("right")) x++;
    if (keys.has("up")) y--; if (keys.has("down")) y++;
    G.setSteer(s, x || y ? Math.atan2(y, x) : null);
  }
  function local(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX || 0) - r.left, y: (e.clientY || 0) - r.top };
  }
  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    try { ac(); } catch (err) { /* bỏ qua */ }
    if (paused && s && !s.over) { resume(); return; }
    if (!running || !s || s.over) return;
    const p = local(e);
    joy.on = true; joy.id = e.pointerId; joy.ax = joy.px = p.x; joy.ay = joy.py = p.y;
    if (canvas.setPointerCapture && e.pointerId != null) { try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* bỏ qua */ } }
  });
  window.addEventListener("pointermove", (e) => {
    if (!joy.on || (e.pointerId != null && joy.id != null && e.pointerId !== joy.id)) return;
    const p = local(e);
    joy.px = p.x; joy.py = p.y;
    const dx = p.x - joy.ax, dy = p.y - joy.ay, L = Math.hypot(dx, dy);
    if (L > 50) { joy.ax += dx * (L - 50) / L; joy.ay += dy * (L - 50) / L; } // neo trượt theo ngón tay
  });
  const up = (e) => { if (joy.on && (e.pointerId == null || joy.id == null || e.pointerId === joy.id)) joy.on = false; };
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  canvas.addEventListener("lostpointercapture", () => { joy.on = false; });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  const DIRS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", a: "left", d: "right", w: "up", s: "down", A: "left", D: "right", W: "up", S: "down" };
  document.addEventListener("keydown", (e) => {
    const k = e.key;
    try { ac(); } catch (err) { /* bỏ qua */ }
    // Phím cách hay Enter trên một nút đang được chọn: để nút tự xử lý (tránh chạy start hai lần).
    if ((k === " " || k === "Spacebar" || k === "Enter") && e.target && e.target.tagName === "BUTTON") return;
    if (DIRS[k]) { keys.add(DIRS[k]); if (running) e.preventDefault(); return; }
    if (k === "m" || k === "M") { toggleMute(); return; }
    if (k === " " || k === "Spacebar" || k === "Enter") {
      if (!$("title").hidden) { e.preventDefault(); start(); return; }
      if (!$("over").hidden) { e.preventDefault(); if (!$("again").disabled) start(); return; }
      if (paused && s && !s.over) { e.preventDefault(); resume(); }
      return;
    }
    if ((k === "p" || k === "P") && s && !s.over && $("title").hidden) {
      if (paused) resume(); else if (running) pause();
    }
  });
  document.addEventListener("keyup", (e) => { if (DIRS[e.key]) keys.delete(DIRS[e.key]); });
  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) { /* bỏ qua */ }
    showMute();
  }
  function showMute() {
    $("mute").textContent = muted ? "Bật âm" : "Tắt âm";
    $("mute").setAttribute("aria-pressed", muted ? "true" : "false");
  }
  function showMotion() {
    $("motion").textContent = "Giảm chuyển động: " + (reduce ? "bật" : "tắt");
    $("motion").setAttribute("aria-pressed", reduce ? "true" : "false");
  }
  $("motion").addEventListener("click", () => {
    reduce = !reduce;
    try { localStorage.setItem(MOTION_KEY, reduce && !sysReduce ? "1" : "0"); } catch (e) { /* bỏ qua */ }
    showMotion(); resize();
  });
  // Bấm chuột hay chạm vào nút thì bỏ chọn nút đó, để phím cách lúc chơi không bấm lại nút.
  const unfocus = (ev) => { if (ev && ev.detail > 0 && ev.currentTarget && ev.currentTarget.blur) ev.currentTarget.blur(); };
  $("mute").addEventListener("click", (ev) => { toggleMute(); unfocus(ev); });
  $("start").addEventListener("click", start);
  $("again").addEventListener("click", () => { if (!$("again").disabled) start(); });
  function pause() {
    if (!running || !s || s.over) return;
    running = false; paused = true;
    joy.on = false; keys.clear();
    showPause(); showPauseBtn();
  }
  function showPauseBtn() {
    const b = $("pause");
    const on = paused && s && !s.over;
    b.textContent = on ? "▶" : "⏸";
    b.setAttribute("aria-label", on ? "Chơi tiếp" : "Tạm dừng");
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.disabled = !(running || on);
  }
  $("pause").addEventListener("click", (ev) => { if (paused) resume(); else pause(); unfocus(ev); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
    else if (paused && s && !s.over) showPause();
  });
  window.addEventListener("blur", pause);
  function showPause() {
    const t = $("toast");
    t.textContent = "Tạm nghỉ · chạm sân, bấm ▶ hoặc phím cách để chơi tiếp";
    t.className = "show mid";
    clearTimeout(toastTimer);
  }
  function resume() {
    if (!s || s.over) return;
    paused = false; running = true;
    $("toast").className = "";
    showPauseBtn();
    if (audio && audio.state === "suspended" && audio.resume) audio.resume();
  }
  window.addEventListener("resize", resize);

  resize();
  try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch (e) { /* bỏ qua */ }
  showMute(); showMotion(); showPauseBtn();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(canvas);
  if ($("start").focus) $("start").focus();
  $("best").textContent = String(best);
  s = G.newGame(7, fw, fh); s.demo = true;
  $("lives").innerHTML = '<i class="on"></i>'.repeat(G.MAX_KHAN); // màn mở đầu cũng thấy đủ khăn
  // Cho kiểm thử giao diện đọc trạng thái ván (chỉ đọc).
  window.RongRanUI = { state: () => s, paused: () => paused, reduced: () => reduce };
  requestAnimationFrame(frame);
})();

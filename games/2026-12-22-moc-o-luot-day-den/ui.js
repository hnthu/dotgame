"use strict";
// Móc Ô Lướt Dây Đèn: vẽ canvas, camera, hạt, âm thanh và thao tác.
(function () {
  const G = window.MocO;
  const $ = (id) => document.getElementById(id);
  const canvas = $("stage");
  const ctx = canvas.getContext("2d");
  const KEY = "dotgame:moc-o-luot-day-den:";
  const BEST_KEY = KEY + "best", MUTE_KEY = KEY + "mute", MOTION_KEY = KEY + "motion", PLAYED_KEY = KEY + "played";
  const sysReduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  let reduce = sysReduce;
  try { if (localStorage.getItem(MOTION_KEY) === "1") reduce = true; } catch (e) { /* bỏ qua */ }

  const VIEW_W = 360, VIEW_H = 600, BOTTOM = 625; // khung nhìn tối thiểu, đáy khung ở y = 625
  const STREET = G.DEATH_Y;
  const BULB_GAP = 18;
  const COMBO = ["255,243,196", "255,210,63", "255,96,82", "110,224,122", "124,196,255"]; // màu đèn theo hệ số x1…x5
  const PENTA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
  const KID = 1.2;          // bé vẽ to hơn 20% quanh cán ô (chỉ là hình, không đổi tầm móc)
  const HANG = 36 * KID;    // từ cán ô xuống giữa thân bé
  // Các đoạn phố theo quãng đường: đổi tên, màu trời và màu nhà, có băng rôn khi sang phố mới,
  // để người chơi thấy mình đã đi xa và biết sắp có gì mới. Mốc trùng với mốc độ khó trong game.js.
  const STREETS = [
    { m: 0, name: "Phố Hàng Mã", note: "", sky: ["#070d26", "#111a42", "#24224f", "#3a2647"], far: "#121a3e", near: "#18204a", roof: "#2c1d3a" },
    { m: 250, name: "Phố Hàng Gai", note: "Có dây đóng băng", sky: ["#06122b", "#0d2348", "#1d3159", "#2b3b63"], far: "#10223f", near: "#16294d", roof: "#1f2f4f" },
    { m: 450, name: "Nhà thờ Lớn", note: "Có dây sờn, mau đứt", sky: ["#120b26", "#2a1640", "#4a2448", "#6a3443"], far: "#22163a", near: "#2b1c44", roof: "#4a2236" },
    { m: 800, name: "Bờ Hồ Gươm", note: "Khe dây xa hơn", sky: ["#04121f", "#0a2635", "#123a45", "#1d4c4f"], far: "#0b2232", near: "#102b3b", roof: "#173a40" },
    { m: 1200, name: "Phố Tràng Tiền", note: "Đi xa lắm rồi!", sky: ["#14081f", "#2c0f33", "#4c1840", "#73264a"], far: "#22102e", near: "#2c1338", roof: "#521c3a" },
    { m: 1600, name: "Cầu Long Biên", note: "Huyền thoại phố cổ", sky: ["#0a0a14", "#1a1424", "#3a1e26", "#6b2b22"], far: "#1a1420", near: "#221a28", roof: "#4b231f" },
  ];

  let W = 360, H = 640, dpr = 1, k = 1, oy = 0, viewW = 360, viewH = 640;
  let s = null, demo = true, running = false, paused = false, waitHold = false, last = 0, time = 0;
  let inputHeld = false, pointerId = null;
  let best = readBest();
  let muted = false, audio = null, noiseBuf = null, wind = null;
  let camX = 0, slowT = 0, shake = 0, shakeX = 0, shakeY = 0, flash = 0, flashColor = "255,210,63";
  let lights = 1, deathAt = -1, lastNote = 0, toastTimer = 0, hudKey = "";
  let streetIdx = 0, coach = null, catching = false, pal = null;
  const banners = []; // băng rôn trên cùng: sang phố mới, dây hiểm đầu tiên; lần lượt từng cái
  function showBanner(name, note, danger) { banners.push({ name, note, danger, until: -1 }); }
  let rollFrom = -1, rollTo = 0, overTimer = 0;
  let grabOff = { x: 0, y: 0, t: 0 };
  const swing = { a: 0, va: 0 };
  let prevVx = 0, ringPulse = 0;
  const wireFx = new Map();   // id dây → { kick, litTo, color, shown }
  const floats = [];
  const trail = [];
  const flakes = [];

  // ---------- Hạt: bể cố định, có trần ----------
  const POOL = 160;
  const parts = [];
  for (let i = 0; i < POOL; i++) parts.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 2, color: "255,255,255", g: 0 });
  let partCursor = 0;
  function maxParts() { return reduce ? 40 : POOL; }
  function emit(x, y, n, o) {
    const cnt = reduce ? Math.ceil(n * 0.3) : n;
    const cap = maxParts();
    for (let i = 0; i < cnt; i++) {
      let p = null;
      for (let j = 0; j < cap; j++) {
        const q = parts[(partCursor + j) % cap];
        if (!q.on) { p = q; partCursor = (partCursor + j + 1) % cap; break; }
      }
      if (!p) { p = parts[partCursor % cap]; partCursor = (partCursor + 1) % cap; }
      const a = (o.angle == null ? -Math.PI / 2 : o.angle) + (Math.random() - 0.5) * (o.spread == null ? Math.PI * 2 : o.spread);
      const sp = (o.speed || 120) * (0.4 + Math.random() * 0.8);
      p.on = true; p.x = x; p.y = y; p.vx = Math.cos(a) * sp + (o.vx || 0); p.vy = Math.sin(a) * sp + (o.vy || 0);
      p.life = 0; p.max = (o.life || 0.6) * (0.6 + Math.random() * 0.6); p.size = (o.size || 2.5) * (0.6 + Math.random() * 0.8);
      p.color = o.color || "255,255,255"; p.g = o.g == null ? 600 : o.g;
    }
  }

  // ---------- Kích thước ----------
  function resize() {
    const rect = canvas.getBoundingClientRect();
    W = rect.width || 360;
    H = rect.height || 640;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    // Dọc: khớp bề ngang 360. Ngang: khớp chiều cao, phóng to hơn một chút (khung cao 480 thay cho 600)
    // để bé và dây không bé tí; vẫn thấy xa hơn khung dọc nhiều về phía trước.
    k = Math.min(W / VIEW_W, H / (W > H * 1.2 ? 480 : VIEW_H));
    viewW = W / k; viewH = H / k;
    oy = H - BOTTOM * k;
    const want = reduce ? 18 : 60;
    while (flakes.length < want) flakes.push(newFlake(true));
    flakes.length = want;
  }
  function newFlake(anywhere) {
    const near = Math.random() < 0.4;
    return { x: Math.random() * W, y: anywhere ? Math.random() * H : -6, near, r: near ? 1.6 + Math.random() * 1.2 : 0.7 + Math.random() * 0.8,
      v: near ? 42 + Math.random() * 30 : 18 + Math.random() * 16, ph: Math.random() * 6.28 };
  }

  // ---------- Âm thanh tự tổng hợp ----------
  function ac() {
    if (!audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audio = new AC();
    }
    if (audio.state === "suspended" && audio.resume) audio.resume();
    return audio;
  }
  function noiseBuffer(a) {
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, Math.floor(a.sampleRate * 1.5), a.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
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
      g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(a.destination);
      o.start(t); o.stop(t + dur + 0.03);
    } catch (e) { /* không có âm thanh vẫn chơi được */ }
  }
  function noise(dur, vol, freq, q, delay) {
    if (muted) return;
    try {
      const a = ac(); if (!a) return;
      const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + (delay || 0);
      src.buffer = noiseBuffer(a);
      f.type = "bandpass"; f.frequency.value = freq || 1200; f.Q.value = q || 0.8;
      g.gain.setValueAtTime(vol || 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f).connect(g).connect(a.destination);
      src.start(t); src.stop(t + dur + 0.02);
    } catch (e) { /* bỏ qua */ }
  }
  // Tiếng gió vù theo tốc độ: nhiễu lọc, cao độ và âm lượng tăng theo vận tốc.
  function windOn() {
    if (wind || muted) return;
    try {
      const a = ac(); if (!a) return;
      const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      src.buffer = noiseBuffer(a); src.loop = true;
      f.type = "bandpass"; f.frequency.value = 500; f.Q.value = 0.7;
      g.gain.value = 0.0001;
      src.connect(f).connect(g).connect(a.destination);
      src.start();
      wind = { src, f, g };
    } catch (e) { wind = null; }
  }
  function windSet(speed) {
    if (!wind || !audio) return;
    try {
      const on = running && !paused && !muted && s && s.mode !== "over" && s.mode !== "ready";
      const u = Math.min(1, speed / G.VMAX);
      const t = audio.currentTime;
      wind.g.gain.setTargetAtTime(on ? 0.012 + u * u * 0.07 : 0.0001, t, 0.08);
      wind.f.frequency.setTargetAtTime(280 + u * 1300, t, 0.1);
    } catch (e) { /* bỏ qua */ }
  }
  function note(n) {
    if (muted || time - lastNote < 0.045) return;
    lastNote = time;
    const f = 523.25 * PENTA[n % 5] * Math.pow(2, Math.floor(n / 5) % 3);
    tone(f, 0.12, "sine", 0.035);
  }
  const sfx = {
    start: () => tone(660, 0.08, "triangle", 0.06, 880),
    grab: () => { tone(1500, 0.05, "square", 0.035, 900); noise(0.06, 0.08, 3200, 2); },
    release: (z) => { noise(0.25, 0.08, 900, 0.9); tone(320, 0.18, "sine", 0.04, z ? 760 : 560); },
    bayDep: (m) => { [0, 1, 2].forEach((i) => tone(784 * Math.pow(1.26, i) * (1 + m * 0.06), 0.16, "triangle", 0.08, null, i * 0.06)); tone(2093, 0.3, "sine", 0.04, null, 0.2); },
    lose: () => tone(330, 0.16, "sine", 0.04, 250),
    bonk: () => { tone(140, 0.2, "triangle", 0.18, 60); tone(1900, 0.18, "square", 0.03, 1300); noise(0.15, 0.2, 500, 1); },
    snap: () => { noise(0.07, 0.35, 1900, 3); tone(190, 0.1, "square", 0.06, 70); },
    fall: () => { tone(520, 0.5, "sine", 0.07, 130); noise(0.3, 0.12, 300, 0.6, 0.45); },
    over: () => { tone(392, 0.22, "triangle", 0.08, 330, 0.1); tone(262, 0.5, "triangle", 0.08, 196, 0.32); },
    hazard: () => { tone(1046, 0.2, "sine", 0.05); tone(1318, 0.25, "sine", 0.04, null, 0.12); },
    street: () => [0, 2, 4].forEach((i) => tone(523.25 * PENTA[i] * 2, 0.35, "sine", 0.05, null, i * 0.07)),
    record: () => [0, 1, 2, 3].forEach((i) => tone(523.25 * PENTA[i + 1] * 2, 0.15, "triangle", 0.06, null, 0.2 + i * 0.08)),
  };

  // ---------- Tiện ích ----------
  function doShake(a) { if (!reduce) shake = Math.max(shake, a); }
  function doFlash(a, c) { if (!reduce) { flash = Math.max(flash, a); flashColor = c || "255,210,63"; } }
  // Chữ nổi neo theo camera lúc sinh ra, để không trôi khỏi màn hình khi camera chạy theo bé.
  function floatText(x, y, text, color, size, dur) { floats.push({ x, y, cam: camX, text, color: color || "255,210,63", size: size || 18, life: 0, dur: dur || 0.9 }); }
  // Chữ nổi gắn với màn hình (px), không đè lên bé và dây vừa móc.
  function screenText(sy, text, color, size, dur, keep) {
    if (!keep) for (let i = floats.length - 1; i >= 0; i--) if (floats[i].screen) floats.splice(i, 1);
    floats.push({ screen: true, sy, text, color: color || "255,210,63", size: size || 18, life: 0, dur: dur || 0.9 }); }
  function toast(msg, danger, ms) {
    const t = $("toast");
    t.textContent = msg;
    t.className = "show" + (danger ? " danger" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = ""; }, ms || 1600);
  }
  function fxOf(w) {
    let f = wireFx.get(w.id);
    if (!f) { f = { kick: -9, litTo: -1, color: COMBO[0], shown: false }; wireFx.set(w.id, f); }
    return f;
  }
  // Độ võng thêm cho đẹp: dây nảy lò xo khi móc và khi buông, lõm nhẹ dưới chân bé.
  function springAt(w, x) {
    const f = wireFx.get(w.id);
    let off = 0;
    if (f && !reduce) {
      const tau = time - f.kick;
      if (tau >= 0 && tau < 0.35) off += 6 * (1 - tau / 0.35) * Math.cos(tau * 34);
    }
    const t = (x - w.x0) / w.L;
    let y = off * 4 * t * (1 - t);
    if (s && s.mode === "slide" && s.cur === w) y += 5 * Math.exp(-Math.pow((x - s.x) / 38, 2)) * Math.min(1, 4 * t * (1 - t) * 3);
    return y;
  }
  function wireDrawY(w, x) { return G.wireY(w, x) + springAt(w, x); }
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  // Bé đứng cách mép trái bao xa. Lúc chờ chạm thì bé đứng sát mép trái để thấy cả cột và dây kế tiếp.
  // Màn ngang: chữ lớn và băng rôn đặt lệch sang phải, vào khoảng trống phía trước bé.
  function sideX() { return W > H * 1.2 ? W * 0.68 : W / 2; }
  function lead() { return s && s.mode === "ready" ? Math.min(0.12 * viewW, 80) : Math.min(0.3 * viewW, 200); }
  function toScreen(x, y) { return { x: (x - camX) * k + shakeX, y: oy + y * k + shakeY }; }
  function worldT() { ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (-camX * k + shakeX), dpr * (oy + shakeY)); }
  function screenT() { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }

  // ---------- Màu theo đoạn phố ----------
  function hex2(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function mix(a, b, u) { const x = hex2(a), y = hex2(b); return "rgb(" + x.map((v, i) => Math.round(v + (y[i] - v) * u)).join(",") + ")"; }
  function streetAt(m) { let i = 0; while (i < STREETS.length - 1 && m >= STREETS[i + 1].m) i++; return i; }
  // Bảng màu hiện tại: chuyển dần trong 40 m đầu mỗi đoạn phố.
  function palette() {
    const m = s && !demo ? s.metres : 0, i = streetAt(m), A = STREETS[Math.max(0, i - 1)], B = STREETS[i];
    const u = i === 0 ? 1 : Math.max(0, Math.min(1, (m - B.m) / 40));
    return { sky: B.sky.map((c, j) => mix(A.sky[j], c, u)), far: mix(A.far, B.far, u), near: mix(A.near, B.near, u), roof: mix(A.roof, B.roof, u) };
  }

  // ---------- Nền: trời đêm, Nhà thờ Lớn, mái phố cổ ----------
  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, pal.sky[0]); g.addColorStop(0.45, pal.sky[1]); g.addColorStop(0.8, pal.sky[2]); g.addColorStop(1, pal.sky[3]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // sao lấp lánh sau làn sương
    for (let i = 0; i < 26; i++) {
      const px = ((hash(i) * 1600 - camX * 0.03 * k) % (W + 40) + W + 40) % (W + 40) - 20;
      const py = hash(i + 50) * H * 0.4;
      const tw = reduce ? 0.6 : 0.4 + 0.4 * Math.sin(time * (1 + hash(i + 9) * 2) + i);
      ctx.fillStyle = `rgba(255,248,220,${0.25 + tw * 0.35})`;
      ctx.fillRect(px, py, 1.6, 1.6);
    }
    // quầng sáng thành phố phía chân trời
    const hz = oy + 430 * k;
    const glow = ctx.createLinearGradient(0, hz - 140 * k, 0, hz + 40 * k);
    glow.addColorStop(0, "rgba(255,190,110,0)"); glow.addColorStop(1, "rgba(255,170,90,0.14)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, hz - 140 * k, W, 180 * k);
  }
  function para(px, f) { return (px - camX * f) * k; } // toạ độ màn hình của lớp xa
  function drawCathedral() {
    // Hai tháp chuông Nhà thờ Lớn ở xa, lặp lại mỗi 1700 đơn vị, trôi chậm.
    const f = 0.12, period = 1700;
    const base = oy + 470 * k;
    const first = Math.floor((camX * f - 300) / period);
    for (let i = first; i <= first + 2; i++) {
      const cx = para(i * period + 250, f);
      if (cx < -200 * k || cx > W + 200 * k) continue;
      const u = k * 0.9;
      ctx.fillStyle = "#0f1636";
      // thân giữa và hai tháp
      ctx.fillRect(cx - 46 * u, base - 120 * u, 92 * u, 120 * u);
      for (const sx of [-46, 22]) {
        ctx.fillRect(cx + sx * u, base - 190 * u, 24 * u, 190 * u);
        ctx.beginPath(); ctx.moveTo(cx + (sx - 2) * u, base - 190 * u); ctx.lineTo(cx + (sx + 12) * u, base - 222 * u); ctx.lineTo(cx + (sx + 26) * u, base - 190 * u); ctx.fill();
        // thánh giá nhỏ
        ctx.fillRect(cx + (sx + 11) * u, base - 236 * u, 2 * u, 14 * u);
        ctx.fillRect(cx + (sx + 7) * u, base - 231 * u, 10 * u, 2 * u);
        // ô cửa sáng trên tháp
        ctx.fillStyle = "rgba(255,206,120,0.55)";
        ctx.fillRect(cx + (sx + 8) * u, base - 160 * u, 8 * u, 14 * u);
        ctx.fillStyle = "#0f1636";
      }
      ctx.beginPath(); ctx.moveTo(cx - 46 * u, base - 120 * u); ctx.lineTo(cx, base - 150 * u); ctx.lineTo(cx + 46 * u, base - 120 * u); ctx.fill();
      // cửa sổ hoa hồng
      const tw = reduce ? 1 : 0.8 + 0.2 * Math.sin(time * 1.7 + i);
      ctx.fillStyle = `rgba(255,190,90,${0.18 * tw})`;
      ctx.beginPath(); ctx.arc(cx, base - 95 * u, 22 * u, 0, 6.283); ctx.fill();
      ctx.fillStyle = `rgba(255,214,120,${0.8 * tw})`;
      ctx.beginPath(); ctx.arc(cx, base - 95 * u, 9 * u, 0, 6.283); ctx.fill();
    }
  }
  function drawHouses(f, top, bottom, dark, roof, winA, seedOff) {
    // Dãy nhà ống phố cổ: mái ngói dốc, cửa sổ vàng, thỉnh thoảng có đèn lồng đỏ.
    const x0 = camX * f - 100, x1 = camX * f + viewW + 100;
    let i = Math.floor(x0 / 70) - 1;
    for (let wx = i * 70; wx < x1; i++, wx = i * 70) {
      const h = hash(i + seedOff);
      const w = 58 + Math.floor(h * 3) * 12;
      const ht = top + hash(i * 3 + seedOff) * (bottom - top) * 0.55;
      const sx = para(wx, f), sw = w * k, sy = oy + ht * k, sb = oy + bottom * k;
      ctx.fillStyle = dark;
      ctx.fillRect(sx, sy, sw - 2 * k, sb - sy);
      // mái ngói
      ctx.fillStyle = roof;
      ctx.beginPath(); ctx.moveTo(sx - 5 * k, sy + 2 * k); ctx.lineTo(sx + sw * 0.5, sy - 16 * k); ctx.lineTo(sx + sw + 3 * k, sy + 2 * k); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 1;
      for (let r = 1; r < 4; r++) { ctx.beginPath(); ctx.moveTo(sx - 5 * k + r * 3 * k, sy + 2 * k - r * 4 * k); ctx.lineTo(sx + sw + 3 * k - r * 3 * k, sy + 2 * k - r * 4 * k); ctx.stroke(); }
      // cửa sổ
      for (let r = 0; r < 3; r++) {
        const wy = sy + (16 + r * 34) * k;
        if (wy > sb - 20 * k) break;
        const lit = hash(i * 7 + r + seedOff) < 0.62;
        ctx.fillStyle = lit ? `rgba(255,196,110,${winA})` : "rgba(20,24,52,0.9)";
        ctx.fillRect(sx + 10 * k, wy, 14 * k, 18 * k);
        ctx.fillRect(sx + sw - 26 * k, wy, 14 * k, 18 * k);
      }
      if (h > 0.72) { // đèn lồng đỏ
        const lx = sx + sw * 0.5, ly = sy + 40 * k;
        ctx.fillStyle = `rgba(255,80,60,${0.25 * lights})`; ctx.beginPath(); ctx.arc(lx, ly, 10 * k, 0, 6.283); ctx.fill();
        ctx.fillStyle = "#d8352e"; ctx.beginPath(); ctx.ellipse(lx, ly, 5 * k, 6 * k, 0, 0, 6.283); ctx.fill();
      }
    }
  }
  function drawFarLights(f, y) {
    // Dây đèn nhỏ xa xa võng giữa các mái, nhấp nháy chậm.
    const span = 160, x0 = camX * f - span, x1 = camX * f + viewW + span;
    for (let i = Math.floor(x0 / span); i * span < x1; i++) {
      const ax = para(i * span, f), bx = para((i + 1) * span, f), yy = oy + (y + hash(i) * 30) * k, sag = 18 * k;
      ctx.strokeStyle = "rgba(20,22,50,0.8)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(ax, yy); ctx.quadraticCurveTo((ax + bx) / 2, yy + sag * 2, bx, yy); ctx.stroke();
      for (let j = 1; j < 8; j++) {
        const u = j / 8, px = ax + (bx - ax) * u, py = yy + sag * 4 * u * (1 - u);
        const c = COMBO[(i + j) % 5];
        const on = reduce ? 0.7 : 0.45 + 0.4 * Math.sin(time * 2 + i * 3 + j);
        ctx.fillStyle = `rgba(${c},${on * 0.8 * lights})`;
        ctx.fillRect(px - 1, py - 1, 2.2, 2.2);
      }
    }
  }
  function drawStreet() {
    const sy = oy + STREET * k;
    const g = ctx.createLinearGradient(0, sy, 0, H);
    g.addColorStop(0, "#1a1730"); g.addColorStop(1, "#0d0c1c");
    ctx.fillStyle = g;
    ctx.fillRect(0, sy, W, H - sy);
    ctx.fillStyle = "rgba(255,210,140,0.12)";
    ctx.fillRect(0, sy, W, 2 * k);
    // vệt phản chiếu đèn trên mặt đường ướt
    for (let i = Math.floor(camX / 90) - 1; i * 90 < camX + viewW + 90; i++) {
      const x = (i * 90 + 30 - camX) * k;
      ctx.fillStyle = `rgba(${COMBO[((i % 5) + 5) % 5]},${0.07 * lights})`;
      ctx.fillRect(x, sy + 4 * k, 6 * k, 22 * k);
    }
    // sương mù sát mặt phố
    const fog = ctx.createLinearGradient(0, sy - 70 * k, 0, sy + 10 * k);
    fog.addColorStop(0, "rgba(170,180,230,0)"); fog.addColorStop(1, "rgba(170,180,230,0.13)");
    ctx.fillStyle = fog;
    ctx.fillRect(0, sy - 70 * k, W, 80 * k);
  }

  // ---------- Cột, dây, bóng đèn ----------
  function drawPole(x, y) {
    ctx.fillStyle = "#0c1029";
    ctx.fillRect(x - 3, y - 4, 6, STREET - y + 4);
    ctx.fillStyle = "rgba(160,170,220,0.18)";
    ctx.fillRect(x - 3, y - 4, 1.4, STREET - y + 4);
    ctx.fillStyle = "#0c1029";
    ctx.fillRect(x - 9, y - 6, 18, 4);
    ctx.fillStyle = "#c9a24a";
    ctx.beginPath(); ctx.arc(x, y - 1, 2.2, 0, 6.283); ctx.fill();
  }
  function drawWire(w, target) {
    const f = fxOf(w);
    const lw = 3 / k;
    const N = 28;
    if (w.snapped) {
      // dây đứt: hai nửa rủ xuống từ hai đầu cột
      const cut = (s && s.cur === w ? s.x : w.x0 + w.L * 0.6);
      ctx.strokeStyle = "#7a5a46"; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(w.x0, w.y0); ctx.quadraticCurveTo(w.x0 + 8, w.y0 + 40, w.x0 + 4, w.y0 + (cut - w.x0) * 0.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w.x1, w.y1); ctx.quadraticCurveTo(w.x1 - 8, w.y1 + 40, w.x1 - 4, w.y1 + (w.x1 - cut) * 0.6); ctx.stroke();
      return;
    }
    const fray = w.type === "fray", icy = w.type === "icy";
    const onIt = s && s.mode === "slide" && s.cur === w;
    const danger = fray && onIt && s.grabT > 0.5;
    if (target) {
      ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = lw * 3.2;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) { const x = w.x0 + (w.L * i) / N; i ? ctx.lineTo(x, wireDrawY(w, x)) : ctx.moveTo(x, wireDrawY(w, x)); }
      ctx.stroke();
    }
    if (icy) {
      ctx.strokeStyle = "rgba(170,220,255,0.35)"; ctx.lineWidth = lw * 2.6;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) { const x = w.x0 + (w.L * i) / N; i ? ctx.lineTo(x, wireDrawY(w, x)) : ctx.moveTo(x, wireDrawY(w, x)); }
      ctx.stroke();
    }
    const flick = danger && !reduce ? Math.sin(time * 40) > 0 : danger;
    if (fray) { // quầng cam đỏ: nhìn từ xa đã biết là dây sờn
      ctx.strokeStyle = "rgba(255,120,70,0.28)"; ctx.lineWidth = lw * 2.8;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) { const x = w.x0 + (w.L * i) / N; i ? ctx.lineTo(x, wireDrawY(w, x)) : ctx.moveTo(x, wireDrawY(w, x)); }
      ctx.stroke();
    }
    // dải vàng đánh dấu vùng Bay Đẹp, thấy được từ xa
    ctx.strokeStyle = `rgba(255,210,63,${0.55 * (0.4 + 0.6 * lights)})`; ctx.lineWidth = lw * 3;
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) { const x = w.x0 + w.L * (G.ZONE0 + ((G.ZONE1 - G.ZONE0) * i) / 8); i ? ctx.lineTo(x, wireDrawY(w, x)) : ctx.moveTo(x, wireDrawY(w, x)); }
    ctx.stroke();
    ctx.strokeStyle = flick ? "#ff4d3d" : icy ? "#d6efff" : fray ? "#d0804f" : "#565a7e";
    ctx.lineWidth = lw;
    if (fray && ctx.setLineDash) ctx.setLineDash([7, 3]);
    ctx.beginPath();
    for (let i = 0; i <= N; i++) { const x = w.x0 + (w.L * i) / N; i ? ctx.lineTo(x, wireDrawY(w, x)) : ctx.moveTo(x, wireDrawY(w, x)); }
    ctx.stroke();
    if (fray && ctx.setLineDash) ctx.setLineDash([]);
    if (fray) { // sợi tưa
      ctx.strokeStyle = flick ? "#ff8a7a" : "#e8a070"; ctx.lineWidth = lw * 0.7;
      for (let i = 1; i < N; i += 2) {
        const x = w.x0 + (w.L * i) / N, y = wireDrawY(w, x);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 4, y - 6); ctx.moveTo(x + 1, y); ctx.lineTo(x - 3, y + 6); ctx.stroke();
      }
    }
    // bóng đèn
    const nb = Math.max(2, Math.floor(w.L / BULB_GAP));
    for (let i = 0; i < nb; i++) {
      const t = (i + 0.5) / nb, x = w.x0 + t * w.L, y = wireDrawY(w, x) + 4.5;
      const zone = G.inZone(t);
      const lit = t <= f.litTo;
      let c = zone ? "255,210,63" : icy ? "214,240,255" : "255,236,200";
      if (lit) c = zone ? "255,214,90" : f.color;
      if (danger && lit) c = flick ? "255,80,60" : c;
      const tw = reduce ? 1 : 0.85 + 0.15 * Math.sin(time * 5 + i * 1.3 + w.id);
      const glowA = (lit ? 0.32 : zone ? 0.2 : 0.05) * lights * tw;
      if (glowA > 0.02) { ctx.fillStyle = `rgba(${c},${glowA})`; ctx.beginPath(); ctx.arc(x, y, lit ? 10 : 7, 0, 6.283); ctx.fill(); }
      ctx.fillStyle = `rgba(${c},${(lit ? 1 : zone ? 0.8 : 0.32) * (0.3 + 0.7 * lights)})`;
      ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.283); ctx.fill();
      ctx.fillStyle = "rgba(10,12,30,0.7)"; ctx.fillRect(x - 1.5, y - 6, 3, 2.4);
    }
  }

  // ---------- Bé móc ô ----------
  function drawKid(hx, hy, ang, umbUp, flying) {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(ang);
    ctx.scale(KID, KID);
    ctx.lineCap = "round";
    if (umbUp) {
      // cán ô cong móc lên dây
      ctx.strokeStyle = "#e9c46a"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(-2.2, 0, 3.6, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#3a2a1c"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(1.4, 0); ctx.lineTo(1.4, 7); ctx.stroke();
      // thân ô gập: vải xanh than viền vàng
      ctx.fillStyle = "#1e2f6e";
      ctx.beginPath(); ctx.moveTo(1.4, 6); ctx.lineTo(5, 12); ctx.lineTo(3.4, 20); ctx.lineTo(-0.6, 20); ctx.lineTo(-2.2, 12); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(1.4, 7); ctx.lineTo(1.4, 20); ctx.stroke();
      ctx.strokeStyle = "#9aa4c8"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(1.4, 20); ctx.lineTo(1.4, 23); ctx.stroke();
      // hai tay giơ lên nắm cán
      ctx.strokeStyle = "#d8312b"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-2, 31); ctx.lineTo(0.5, 23.5); ctx.moveTo(5, 31); ctx.lineTo(2.4, 23.5); ctx.stroke();
      ctx.fillStyle = "#f4c9a0"; ctx.beginPath(); ctx.arc(1.4, 23, 2, 0, 6.283); ctx.fill();
    }
    const by = 26;
    // chân đung đưa
    const kick = flying ? Math.sin(time * 14) * 0.5 : Math.sin(time * 6) * 0.2;
    ctx.strokeStyle = "#1c2140"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-0.5, by + 22); ctx.lineTo(-1.5 - kick * 4, by + 28.5); ctx.moveTo(3.5, by + 22); ctx.lineTo(4.5 + kick * 4, by + 28.5); ctx.stroke();
    ctx.fillStyle = "#f2efe6";
    ctx.beginPath(); ctx.ellipse(-2 - kick * 4, by + 29.5, 2.4, 1.5, 0, 0, 6.283); ctx.ellipse(5 + kick * 4, by + 29.5, 2.4, 1.5, 0, 0, 6.283); ctx.fill();
    // áo phao đỏ
    rr(-5.5, by + 9, 13, 14, 5); ctx.fillStyle = "#d8312b"; ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-5, by + 14); ctx.lineTo(7, by + 14); ctx.moveTo(-5, by + 18.5); ctx.lineTo(7, by + 18.5); ctx.stroke();
    ctx.fillStyle = "#ffd23f"; ctx.fillRect(0.6, by + 9.5, 1, 13);
    // khăn len vàng
    rr(-4.5, by + 7.5, 11, 3.5, 1.6); ctx.fillStyle = "#ffd23f"; ctx.fill();
    // đầu, má hồng, mắt
    ctx.fillStyle = "#f4c9a0"; ctx.beginPath(); ctx.arc(1, by + 3, 5.6, 0, 6.283); ctx.fill();
    ctx.fillStyle = "rgba(255,110,110,0.55)"; ctx.beginPath(); ctx.arc(-2.2, by + 5, 1.3, 0, 6.283); ctx.arc(4.4, by + 5, 1.3, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#1d1420";
    ctx.fillRect(-1.6, by + 2.2, 1.2, 1.6); ctx.fillRect(2.6, by + 2.2, 1.2, 1.6);
    // mũ len xanh có quả bông
    ctx.fillStyle = "#2f9e78"; ctx.beginPath(); ctx.arc(1, by + 1.4, 5.9, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#e8f6ee"; ctx.fillRect(-4.9, by + 0.6, 11.8, 1.8);
    ctx.beginPath(); ctx.arc(1, by - 5, 2.2, 0, 6.283); ctx.fill();
    if (!umbUp) {
      // ô cụp kẹp bên hông lúc bay
      ctx.save(); ctx.translate(7, by + 14); ctx.rotate(-0.9);
      ctx.fillStyle = "#1e2f6e"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(2.5, -12); ctx.lineTo(-2.5, -12); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#e9c46a"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(-2, -14, 2.6, 0, Math.PI); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = "#d8312b"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-4, by + 12); ctx.lineTo(-8, by + 7); ctx.moveTo(6, by + 12); ctx.lineTo(8, by + 15); ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- Vẽ một khung ----------
  function render() {
    screenT();
    shakeX = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    shakeY = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    pal = palette();
    drawSky();
    drawCathedral();
    drawHouses(0.25, 300, 500, pal.far, "#1c1838", 0.35, 0);
    drawFarLights(0.35, 330);
    drawHouses(0.5, 380, 600, pal.near, pal.roof, 0.6, 99);
    drawStreet();
    if (s) {
      worldT();
      const flying = s.mode === "fly";
      const R = G.curR(s);
      const target = flying ? G.findGrab(s) : null;
      const tut = s.mode !== "over" && G.isTutorial(s);
      const pv = tut && (s.mode === "slide" || s.mode === "ready") ? G.previewPath(s, 34) : null;
      const vx0 = camX - 40, vx1 = camX + viewW + 40;
      for (const w of s.wires) if (w.x1 > vx0 && w.x0 < vx1) { drawPole(w.x0, w.y0); drawPole(w.x1, w.y1); }
      for (const w of s.wires) {
        if (w.x1 < vx0 || w.x0 > vx1) continue;
        drawWire(w, (target && target.w === w) || (pv && pv.hit && pv.hit.w === w));
      }
      // quỹ đạo gợi ý lúc làm quen
      if (pv) {
        ctx.fillStyle = pv.hit ? "rgba(214,241,121,0.75)" : "rgba(255,248,230,0.5)";
        for (const p of pv.pts) { ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, 6.283); ctx.fill(); }
      }
      // điểm sẽ móc
      const mark = target || (pv && pv.hit);
      if (mark && s.mode !== "over") {
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(mark.x, mark.y, 5 + (reduce ? 0 : Math.sin(time * 10)), 0, 6.283); ctx.stroke();
      }
      // vệt bay
      if (trail.length > 1) {
        for (let i = 1; i < trail.length; i++) {
          const a = trail[i - 1], b = trail[i], u = i / trail.length;
          ctx.strokeStyle = `rgba(255,${200 + u * 40},${120 + u * 100},${u * 0.55})`;
          ctx.lineWidth = 1 + u * 4;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      // vòng tầm móc
      if (flying || s.mode === "ready") {
        const pulse = ringPulse > 0 && !reduce ? 1 + 0.12 * Math.sin(ringPulse * 18) : 1;
        ctx.strokeStyle = `rgba(255,248,230,${inputHeld && flying ? 0.5 : 0.35})`; ctx.lineWidth = 1.2;
        if (ctx.setLineDash) ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(s.x, s.y, R * pulse, 0, 6.283); ctx.stroke();
        if (ctx.setLineDash) ctx.setLineDash([]);
      }
      // bé
      let hx = s.x, hy = s.y;
      if (s.mode === "slide") hy += springAt(s.cur, s.x);
      if (grabOff.t > 0) { const u = grabOff.t / 0.08; hx += grabOff.x * u; hy += grabOff.y * u; }
      // thua: bé ngồi bệt xuống mặt phố, nhìn thấy rõ chứ không rơi khỏi đáy màn hình
      if (s.mode === "over") hy = Math.min(hy, STREET - 52 * KID);
      const hanging = s.mode === "slide" || s.mode === "ready";
      drawKid(hx, hy, s.mode === "over" ? 0.35 : swing.a, hanging || (flying && inputHeld), flying || s.mode === "over");
      if (s.mode === "over" && deathAt >= 0 && !reduce) {
        // sao xoay quanh đầu
        for (let i = 0; i < 3; i++) {
          const a = time * 5 + i * 2.09, cx = hx - 10 * KID + Math.cos(a) * 12, cy = hy + 18 * KID + Math.sin(a) * 4;
          ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.arc(cx, cy, 2.2, 0, 6.283); ctx.fill();
        }
      }
      // dây sờn: vòng đếm ngược quanh cán ô, cạn dần trong 0,9 giây
      if (s.mode === "slide" && s.cur.type === "fray") {
        const left = Math.max(0, 1 - s.grabT / G.FRAY_T);
        ctx.strokeStyle = left < 0.45 ? "#ff4d3d" : "#ffb36b"; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(hx, hy, 13, -Math.PI / 2, -Math.PI / 2 + left * 6.283); ctx.stroke();
      }
      // hạt
      for (const p of parts) {
        if (!p.on) continue;
        const a = Math.max(0, 1 - p.life / p.max);
        ctx.fillStyle = `rgba(${p.color},${a})`;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    screenT();
    // mưa phùn lấm tấm như tuyết, hai lớp
    for (const f of flakes) {
      ctx.fillStyle = f.near ? "rgba(225,232,255,0.55)" : "rgba(200,210,245,0.35)";
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
    }
    // chữ nổi
    for (const f of floats) {
      const u = f.life / f.dur;
      const p = f.screen ? { x: sideX(), y: f.sy } : toScreen(f.x - f.cam + camX, f.y);
      p.x = Math.max(f.size * 2.6, Math.min(W - f.size * 2.6, p.x));
      const sc = 1 + (reduce ? 0 : Math.max(0, 0.35 - f.life * 2));
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - u * u);
      ctx.translate(p.x, p.y - u * (f.screen ? 14 : 46));
      ctx.scale(sc, sc);
      ctx.font = `900 ${f.size}px system-ui,sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(8,10,30,0.85)"; ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = `rgb(${f.color})`; ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
    if (s && s.mode !== "over" && !demo) drawOverlayHud();
    if (flash > 0) { ctx.fillStyle = `rgba(${flashColor},${flash * 0.3})`; ctx.fillRect(0, 0, W, H); }
    if (lights < 1) { ctx.fillStyle = `rgba(4,6,18,${(1 - lights) * 0.45})`; ctx.fillRect(0, 0, W, H); }
  }

  function drawOverlayHud() {
    // hệ số lớn ở giữa trên cùng, mũi tên khi bé bay quá mép trên, lời nhắc lúc làm quen
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (s.mult >= 2) {
      ctx.font = "900 26px system-ui,sans-serif";
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(8,10,30,0.8)";
      ctx.strokeText("x" + s.mult, W / 2, 26); ctx.fillStyle = `rgb(${COMBO[s.mult - 1]})`; ctx.fillText("x" + s.mult, W / 2, 26);
    }
    const p = toScreen(s.x, s.y);
    if (p.y < 4) {
      ctx.fillStyle = "#ffd23f";
      ctx.beginPath(); ctx.moveTo(p.x, 6); ctx.lineTo(p.x - 8, 20); ctx.lineTo(p.x + 8, 20); ctx.closePath(); ctx.fill();
    }
    // băng rôn: sang phố mới hoặc dây hiểm đầu tiên, nằm dưới hệ số, trên chữ Bay Đẹp
    while (banners.length && banners[0].until >= 0 && time >= banners[0].until) banners.shift();
    const banner = banners[0];
    if (banner) {
      if (banner.until < 0) banner.until = time + 2.2;
      const u = 1 - (banner.until - time) / 2.2, a = Math.min(1, u * 6, (1 - u) * 4);
      const bw = Math.min(W - 24, 300), bx = Math.max(bw / 2 + 12, Math.min(W - bw / 2 - 12, sideX()));
      ctx.save(); ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = "rgba(10,16,46,0.86)"; rr(bx - bw / 2, 46, bw, 50, 14); ctx.fill();
      ctx.strokeStyle = banner.danger ? "rgba(255,107,91,0.85)" : "rgba(255,210,63,0.7)"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.font = "900 19px system-ui,sans-serif"; ctx.fillStyle = banner.danger ? "#ff8a7a" : "#ffd23f"; ctx.fillText(banner.name, bx, 64);
      ctx.font = "700 12px system-ui,sans-serif"; ctx.fillStyle = "#fff6e0"; ctx.fillText(banner.note, bx, 84);
      ctx.restore();
    }
    let hint = "", big = false;
    if (s.mode === "ready") hint = "Chạm giữ để lướt";
    else if (G.isTutorial(s)) {
      if (s.mode === "fly" && !inputHeld) hint = "Chạm giữ để giơ ô móc dây";
      else if (s.mode === "slide" && s.stats.releases < 2 && G.wireT(s.cur, s.x) > 0.6) hint = "Nhấc tay ở đèn vàng!";
    }
    if (coach && time < coach.until) hint = coach.text;
    if (catching) { hint = "Chạm giữ ngay!"; big = true; }
    if (waitHold) hint = "Chạm giữ để lướt tiếp";
    if (hint) {
      ctx.font = big ? "900 24px system-ui,sans-serif" : "800 17px system-ui,sans-serif";
      const y = Math.min(H - 40, p.y + 90);
      const mt = ctx.measureText ? ctx.measureText(hint) : null;
      const hw = ((mt && mt.width) || hint.length * 9) / 2 + 10;
      const x = Math.max(Math.min(hw, W / 2), Math.min(W - Math.min(hw, W / 2), p.x + 40));
      const sc = big && !reduce ? 1 + 0.06 * Math.sin(time * 14) : 1;
      ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(8,10,30,0.85)"; ctx.strokeText(hint, 0, 0);
      ctx.fillStyle = big ? "#ffd23f" : "#fff6e0"; ctx.fillText(hint, 0, 0);
      ctx.restore();
    }
  }

  // ---------- Cập nhật hiệu ứng ----------
  function updateFx(rdt, dt) {
    if (s) {
      const ahead = lead();
      const tx = s.x - ahead;
      camX = reduce ? tx : camX + (tx - camX) * Math.min(1, rdt * 9);
      if (Math.abs(tx - camX) > viewW) camX = tx;
      // con lắc: bé đung đưa theo gia tốc ngang
      const vx = s.mode === "fly" ? s.vx : s.mode === "slide" ? s.v / Math.sqrt(1 + Math.pow(G.wireSlope(s.cur, s.x), 2)) : 0;
      const ax = dt > 0 ? (vx - prevVx) / Math.max(dt, 1e-3) : 0;
      prevVx = vx;
      let target = Math.max(-0.7, Math.min(0.7, -ax / 2400));
      if (s.mode === "fly") target = Math.max(-0.5, Math.min(0.5, s.vx / 2200 + s.vy / 3000));
      if (s.mode === "over") target = 0.4;
      swing.va += (-70 * (swing.a - target) - 7 * swing.va) * rdt;
      swing.a += swing.va * rdt;
      if (reduce) { swing.a = target * 0.5; swing.va = 0; }
      if (!Number.isFinite(swing.a)) { swing.a = 0; swing.va = 0; }
      grabOff.t = Math.max(0, grabOff.t - rdt);
      ringPulse = s.mode === "fly" && inputHeld ? ringPulse + rdt : 0;
      // vệt bay dài theo tốc độ
      const sp = G.speedOf(s);
      if (running && s.mode !== "ready" && s.mode !== "over") {
        trail.push({ x: s.x, y: s.y + HANG });
        const n = Math.max(3, Math.min(reduce ? 8 : 22, Math.round(sp / 36)));
        while (trail.length > n) trail.shift();
      } else if (trail.length) trail.shift(); // thua thì vệt bay tan dần, không để lại một sợi như dây treo
      // tia lửa từ cán ô khi trượt nhanh
      if (running && s.mode === "slide" && sp > 600 && Math.random() < (sp - 560) / 240) {
        emit(s.x, s.y, 1, { color: Math.random() < 0.5 ? "255,210,63" : "255,140,60", speed: 140, angle: Math.PI * 0.8, spread: 1.2, g: 700, life: 0.35, size: 2 });
      }
      // thắp đèn dưới chân bé, mỗi bóng một nốt ngũ cung đi lên
      if (s.mode === "slide") {
        const f = fxOf(s.cur);
        const t = G.wireT(s.cur, s.x), nb = Math.max(2, Math.floor(s.cur.L / BULB_GAP));
        const before = Math.floor(f.litTo * nb - 0.5), now = Math.floor(t * nb - 0.5);
        if (now > before && f.litTo >= 0) {
          for (let i = Math.max(0, before + 1); i <= now; i++) {
            note(i + (s.mult - 1) * 2);
            if (!reduce && Math.random() < 0.5) emit(s.cur.x0 + ((i + 0.5) / nb) * s.cur.L, G.wireY(s.cur, s.x) + 6, 2, { color: f.color, speed: 50, g: 120, life: 0.4, size: 2 });
          }
        }
        f.litTo = Math.max(f.litTo, t);
      }
      // sang phố mới: băng rôn, tiếng chuông, đổi màu trời dần
      const si = streetAt(s.metres);
      if (running && si > streetIdx) {
        streetIdx = si;
        showBanner(STREETS[si].name + " · " + STREETS[si].m + " m", STREETS[si].note, false);
        sfx.street();
      }
      // báo trước dây hiểm đầu tiên khi nó vào khung nhìn
      for (const w of s.wires) {
        if (!w.first || w.x0 > camX + viewW) continue;
        const f = fxOf(w);
        if (!f.shown && running) {
          f.shown = true;
          if (w.type === "icy") showBanner("Dây đóng băng!", "Trơn, lướt rất nhanh: buông sớm hơn", false);
          else showBanner("Dây sờn sắp đứt!", "Bám chưa tới một giây: thấy vòng đỏ là buông", true);
          sfx.hazard();
        }
      }
      windSet(sp);
      if (wireFx.size > 40) { const live = new Set(s.wires.map((w) => w.id)); for (const id of [...wireFx.keys()]) if (!live.has(id)) wireFx.delete(id); }
    }
    if (deathAt >= 0) lights = Math.max(0.15, 1 - (time - deathAt) / 0.8 * 0.85);
    for (const p of parts) {
      if (!p.on) continue;
      p.life += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life >= p.max) p.on = false;
    }
    for (const f of floats) f.life += rdt;
    for (let i = floats.length - 1; i >= 0; i--) if (floats[i].life > floats[i].dur) floats.splice(i, 1);
    const camDx = (camX - (updateFx.lastCam == null ? camX : updateFx.lastCam)) * k;
    updateFx.lastCam = camX;
    for (const f of flakes) {
      f.y += f.v * rdt;
      f.x += (reduce ? 0 : Math.sin(time * 0.8 + f.ph) * 8 * rdt) - 6 * rdt - camDx * (f.near ? 0.8 : 0.3);
      if (f.y > H + 6) Object.assign(f, newFlake(false));
      if (f.x < -10) f.x += W + 20;
      if (f.x > W + 10) f.x -= W + 20;
    }
    shake = Math.max(0, shake - rdt * 40);
    flash = Math.max(0, flash - rdt * 2.5);
    if (rollFrom >= 0) {
      const u = Math.min(1, (time - rollFrom) / 0.6);
      $("over-score").textContent = String(Math.round(rollTo * (1 - Math.pow(1 - u, 3))));
      if (u >= 1) rollFrom = -1;
    }
  }

  function onEvent(e) {
    if (e.type === "wait") { coach = { text: "Giữ tay! Đợi tới đèn vàng", until: time + 1.6 }; return; }
    if (e.type === "start") { sfx.start(); fxOf(s.cur).litTo = Math.max(fxOf(s.cur).litTo, 0); }
    else if (e.type === "release") {
      fxOf(e.wire).kick = time;
      sfx.release(e.zone);
      emit(s.x, s.y, 5, { color: e.zone ? "255,210,63" : "255,240,210", speed: 90, g: 200, life: 0.4, size: 2 });
      if (!e.auto) coach = null;
      if (e.auto) {
        floatText(s.x, s.y - 24, "Bé tự buông!", "255,236,200", 16, 0.9);
        coach = { text: "Lần sau tự nhấc tay ở đèn vàng", until: time + 1.8 };
      }
      if (e.zone) {
        // chậm một nhịp chỉ khi chuỗi đã từ x3 trở lên: hiếm và đáng nhớ, không giật cục mỗi dây
        if (!reduce && s.mult >= 3) slowT = 0.2;
        emit(s.x, s.y, 10, { color: "255,210,63", speed: 160, g: 100, life: 0.5, size: 2.4 });
      }
    } else if (e.type === "grab") {
      const f = fxOf(e.wire);
      f.kick = time;
      f.color = COMBO[Math.min(4, s.mult - 1)];
      f.litTo = Math.max(f.litTo, e.t);
      grabOff = { x: trail.length ? trail[trail.length - 1].x - s.x : 0, y: trail.length ? trail[trail.length - 1].y - HANG - s.y : 0, t: 0.08 };
      if (Math.abs(grabOff.x) > 80 || Math.abs(grabOff.y) > 80) grabOff.t = 0;
      sfx.grab();
      emit(s.x, s.y, 6, { color: "255,248,230", speed: 80, g: 300, life: 0.35, size: 2 });
      if (e.bayDep) {
        screenText(124, "BAY ĐẸP!", "255,210,63", 30, 0.7);
        screenText(154, "+" + e.points, "214,241,121", 18, 0.8, true);
        emit(s.x, s.y, 18, { color: COMBO[Math.min(4, s.mult - 1)], speed: 210, g: 260, life: 0.6, size: 2.6 });
        doFlash(0.3);
        sfx.bayDep(s.mult);
      } else if (e.from === "normal" && e.prevMult > 1) {
        floatText(s.x, s.y - 24, "Mất chuỗi x" + e.prevMult, "201,191,217", 14, 0.8);
        sfx.lose();
      }
    } else if (e.type === "bonk") {
      floatText(e.x, e.y - 24, "Đâm cột!", "255,120,104", 22, 0.9);
      emit(e.x, e.y, 16, { color: "255,190,90", speed: 220, g: 600, life: 0.5, size: 2.4 });
      doShake(10); doFlash(0.4, "255,90,70");
      sfx.bonk();
    } else if (e.type === "snap") {
      fxOf(e.wire).kick = time;
      floatText(e.x, e.y - 24, "Đứt dây!", "255,120,104", 20, 0.9);
      emit(e.x, e.y, 14, { color: "176,138,106", speed: 160, g: 500, life: 0.5, size: 2 });
      doShake(7);
      sfx.snap();
    } else if (e.type === "over") {
      deathAt = time;
      emit(s.x, STREET - 2, 14, { color: "220,228,255", speed: 120, angle: -Math.PI / 2, spread: 2.2, g: 400, life: 0.6, size: 2.4 });
      doShake(6);
      sfx.fall();
      clearTimeout(overTimer);
      overTimer = setTimeout(gameOver, 750);
    }
  }

  function frame(now) {
    const rdt = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000));
    last = now;
    time += rdt;
    let dt = rdt;
    if (slowT > 0) { slowT -= rdt; dt *= 0.35; }
    // Ván đầu tiên, ba cú bay đầu: sắp tới dây mà chưa giơ ô thì thời gian chậm lại và nhắc chạm giữ.
    catching = !!(running && s && !waitHold && s.firstRun && s.stats.grabs < 3 && s.mode === "fly" && !inputHeld && G.catchSoon(s, 0.2));
    if (catching) dt *= 0.3;
    if (waitHold && inputHeld) { waitHold = false; $("toast").className = ""; }
    if (running && s && !waitHold) for (const e of G.step(s, dt, inputHeld)) onEvent(e);
    updateFx(rdt, running && !waitHold ? dt : 0);
    render();
    if (running && s) updateHud(false);
    requestAnimationFrame(frame);
  }

  // ---------- HUD ----------
  function updateHud(force) {
    if (!s) return;
    const key = s.score + "|" + s.metres + "|" + s.mult + "|" + s.mode + "|" + (s.cur && s.cur.type) + "|" + paused;
    if (!force && key === hudKey) return;
    hudKey = key;
    $("score").textContent = String(s.score);
    $("best").textContent = String(Math.max(best, s.score));
    let txt;
    if (s.mode === "ready") txt = "Chạm giữ ở bất kỳ đâu để lướt";
    else {
      const parts2 = [STREETS[streetAt(s.metres)].name, s.metres + " m"];
      if (s.mode === "slide" && s.cur.type === "icy") parts2.push("Dây băng: trơn!");
      else if (s.mode === "slide" && s.cur.type === "fray") parts2.push("Dây sờn: buông sớm!");
      else if (G.isTutorial(s)) parts2.push("Buông ở đèn vàng");
      txt = parts2.join(" · ");
    }
    $("level").textContent = txt;
  }

  function readBest() {
    try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; }
  }
  function saveBest(v) { try { localStorage.setItem(BEST_KEY, String(v)); } catch (e) { /* bỏ qua */ } }

  function start() {
    let firstRun = false;
    try { firstRun = !localStorage.getItem(PLAYED_KEY); } catch (e) { /* bỏ qua */ }
    s = G.newGame(undefined, { firstRun });
    demo = false;
    wireFx.clear(); floats.length = 0; trail.length = 0;
    for (const p of parts) p.on = false;
    camX = s.x - lead();
    lights = 1; deathAt = -1; slowT = 0; shake = 0; flash = 0; rollFrom = -1;
    streetIdx = 0; banners.length = 0; coach = null; catching = false;
    paused = false; waitHold = false; inputHeld = false; pointerId = null;
    swing.a = 0; swing.va = 0; grabOff.t = 0;
    clearTimeout(toastTimer); clearTimeout(overTimer);
    $("toast").className = ""; $("toast").textContent = "";
    running = true;
    $("title").hidden = true;
    $("over").hidden = true;
    hudKey = "";
    updateHud(true);
    showPauseBtn();
    try { ac(); windOn(); } catch (e) { /* bỏ qua */ }
  }

  function gameOver() {
    running = false;
    inputHeld = false;
    const rec = s.score > best;
    if (rec) { best = s.score; saveBest(best); }
    try { localStorage.setItem(PLAYED_KEY, "1"); } catch (e) { /* bỏ qua */ }
    const st = s.stats;
    $("over-reason").textContent = G.REASONS[s.death.reason].toUpperCase();
    rollTo = s.score;
    if (reduce) { $("over-score").textContent = String(s.score); rollFrom = -1; }
    else { $("over-score").textContent = "0"; rollFrom = time; }
    $("over-stats").textContent = s.metres + " m · " + st.bayDep + " lần Bay Đẹp · nhân cao nhất x" + st.bestMult + " · " + Math.floor(s.t) + " giây";
    $("over-why").textContent = "Mẹo: " + G.tipFor(s);
    $("over-best").innerHTML = rec && s.score > 0 ? '<span class="record">Kỷ lục mới!</span>' : "Kỷ lục: " + best;
    $("over").hidden = false;
    overAt = performance.now();
    const again = $("again");
    again.disabled = true;
    setTimeout(() => { again.disabled = false; if (again.focus) again.focus(); }, 700);
    if (rec && s.score > 0) sfx.record(); else sfx.over();
    updateHud(true);
    showPauseBtn();
  }

  // ---------- Thao tác ----------
  function press() {
    try { ac(); windOn(); } catch (e) { /* bỏ qua */ }
    inputHeld = true;
    if (paused && s && s.mode !== "over") resume();
  }
  function letGo() { inputHeld = false; }
  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (!running && !paused) return;
    pointerId = e.pointerId;
    if (canvas.setPointerCapture && e.pointerId != null) { try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* bỏ qua */ } }
    press();
  });
  const up = (e) => { if (pointerId == null || e.pointerId == null || e.pointerId === pointerId) { pointerId = null; letGo(); } };
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  canvas.addEventListener("lostpointercapture", () => { if (pointerId != null) { pointerId = null; letGo(); } });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  const HOLD_KEYS = new Set([" ", "Spacebar", "ArrowUp", "w", "W"]);
  // Phím giữ từ trước khi thẻ thua hiện thì lúc nhả không được bấm "Chơi lại",
  // để người chơi kịp xem điểm (nút Chơi lại có thể đang được focus).
  let overAt = -1, keyDownAt = 0, swallow = false;
  document.addEventListener("keydown", (e) => {
    const k2 = e.key;
    if ((HOLD_KEYS.has(k2) || k2 === "Enter") && !e.repeat) keyDownAt = performance.now();
    if ((k2 === " " || k2 === "Spacebar" || k2 === "Enter") && e.target && e.target.tagName === "BUTTON") return; // để nút tự xử lý
    if (k2 === "m" || k2 === "M") { toggleMute(); return; }
    if ((k2 === "p" || k2 === "P") && s && !demo && s.mode !== "over") { if (paused) resume(); else if (running) pause(); return; }
    if (HOLD_KEYS.has(k2) || k2 === "Enter") {
      if (!$("title").hidden) { if (k2 !== "ArrowUp") { e.preventDefault(); start(); } return; }
      if (!$("over").hidden) { e.preventDefault(); if (!e.repeat && !$("again").disabled && keyDownAt > overAt) start(); return; }
      if (!HOLD_KEYS.has(k2)) return;
      if (e.preventDefault) e.preventDefault();
      if (!e.repeat) press();
    }
  });
  document.addEventListener("keyup", (e) => {
    if (HOLD_KEYS.has(e.key)) letGo();
    if ((HOLD_KEYS.has(e.key) || e.key === "Enter") && overAt >= 0 && keyDownAt <= overAt) { swallow = true; setTimeout(() => { swallow = false; }, 0); }
  });
  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) { /* bỏ qua */ }
    if (muted && wind) { try { wind.g.gain.value = 0.0001; } catch (e) { /* bỏ qua */ } }
    if (!muted) windOn();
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
  const unfocus = (ev) => { if (ev && ev.detail > 0 && ev.currentTarget && ev.currentTarget.blur) ev.currentTarget.blur(); };
  $("motion").addEventListener("click", (ev) => {
    reduce = !reduce;
    try { localStorage.setItem(MOTION_KEY, reduce && !sysReduce ? "1" : "0"); } catch (e) { /* bỏ qua */ }
    showMotion(); resize(); unfocus(ev);
  });
  $("mute").addEventListener("click", (ev) => { toggleMute(); unfocus(ev); });
  $("start").addEventListener("click", start);
  $("again").addEventListener("click", () => { if (!$("again").disabled && !swallow) start(); });
  $("pause").addEventListener("click", (ev) => { if (paused) resume(); else pause(); unfocus(ev); });

  function pause() {
    if (!running || !s || s.mode === "over") return;
    running = false; paused = true; inputHeld = false; pointerId = null;
    windSet(0);
    showPause(); showPauseBtn();
    updateHud(true);
  }
  function showPauseBtn() {
    const b = $("pause");
    const on = paused && s && s.mode !== "over";
    b.textContent = on ? "▶" : "⏸";
    b.setAttribute("aria-label", on ? "Chơi tiếp" : "Tạm dừng");
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.disabled = !(running || on);
  }
  function showPause() {
    const t = $("toast");
    t.textContent = "Tạm nghỉ · chạm, bấm ▶ hoặc phím cách để chơi tiếp";
    t.className = "show";
    clearTimeout(toastTimer);
  }
  function resume() {
    if (!s || s.mode === "over") return;
    paused = false; running = true;
    $("toast").className = "";
    // Đang trên dây mà chưa giữ: chờ người chơi chạm giữ, không để bé tự rơi.
    waitHold = s.mode === "slide" && !inputHeld;
    showPauseBtn();
    if (audio && audio.state === "suspended" && audio.resume) audio.resume();
  }
  // Mất focus hay rời tab: thả phím đang giữ (tránh kẹt) và tạm nghỉ.
  window.addEventListener("blur", () => { inputHeld = false; pointerId = null; pause(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { inputHeld = false; pointerId = null; pause(); }
    else if (paused && s && s.mode !== "over") showPause();
  });
  window.addEventListener("resize", resize);

  resize();
  try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch (e) { /* bỏ qua */ }
  showMute(); showMotion(); showPauseBtn();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(canvas);
  if ($("start").focus) $("start").focus();
  $("best").textContent = String(best);
  // Màn mở đầu: phố đã lên đèn, bé treo sẵn trên dây đầu.
  s = G.newGame(7); demo = true;
  camX = s.x - lead();
  requestAnimationFrame(frame);
  // Cho kiểm thử giao diện đọc trạng thái (chỉ đọc).
  window.MocOUI = { state: () => s, paused: () => paused, reduced: () => reduce, held: () => inputHeld, waiting: () => waitHold };
})();

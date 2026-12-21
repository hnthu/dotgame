"use strict";
// Nồi Trôi Đông Chí: vẽ canvas, hoạt họa, hạt, âm thanh và thao tác.
(function () {
  const G = window.NoiTroi;
  const $ = (id) => document.getElementById(id);
  const canvas = $("stage");
  const ctx = canvas.getContext("2d");
  const BEST_KEY = "dotgame:noi-troi-dong-chi:best";
  const reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  const COLORS = [
    { body: "#f6f1e7", dark: "#c9bfae", light: "#ffffff", label: "nếp trắng" },
    { body: "#e8553f", dark: "#a8301f", light: "#ff9a7d", label: "gấc" },
    { body: "#79c267", dark: "#3f8a3a", light: "#b9eaa5", label: "lá dứa" },
  ];
  const RING = { raw: "#9aa4b1", ripe: "#7ed957", perfect: "#ffd23f", crack: "#ff6b5b" };

  let W = 360, H = 640, dpr = 1;
  let pot = { x: 180, y: 380, r: 150 }, br = 28;
  const slotPos = [];
  let s = null, running = false, last = 0, time = 0;
  let best = readBest();
  let muted = false, audio = null;
  const vis = new Map();         // id viên → trạng thái hoạt họa
  const parts = [];              // hạt dùng chung, có giới hạn
  const MAX_PARTS = reduce ? 60 : 160;
  const floats = [], flyers = [], ripples = [], snow = [];
  let shake = 0, flash = 0, flashColor = "255,210,63", face = { mood: "wait", t: 0 }, bowlSlide = 0;
  let lights = null;
  let uiBowl = [], uiOrder = 0, uiRegular = false, pendingServe = null;

  // ---------- Kích thước ----------
  function resize() {
    const rect = canvas.getBoundingClientRect();
    // Vẽ đúng bằng kích thước hiển thị, để chỗ chạm khớp với hình.
    W = rect.width || 360;
    H = rect.height || 640;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    pot.r = Math.min(W * 0.44, H * 0.3);
    pot.x = W / 2;
    pot.y = H * 0.27 + pot.r + 18;
    if (pot.y + pot.r > H - 26) pot.y = H - 26 - pot.r;
    br = pot.r * 0.19;
    slotPos.length = 0;
    // 6 chỗ nổi cố định quanh nồi, đánh số theo chiều kim đồng hồ từ trên cùng bên trái.
    for (let i = 0; i < G.SLOTS; i++) {
      const a = -Math.PI * 2 / 3 + i * Math.PI / 3;
      slotPos.push({ x: pot.x + Math.cos(a) * pot.r * 0.56, y: pot.y + Math.sin(a) * pot.r * 0.56 });
    }
    lights = null;
    if (!snow.length) for (let i = 0; i < (reduce ? 18 : 42); i++) snow.push(newFlake(true));
  }

  function newFlake(anywhere) {
    return { x: Math.random() * W, y: anywhere ? Math.random() * H : -6, r: 0.8 + Math.random() * 2.2,
      v: 14 + Math.random() * 26, sway: Math.random() * 6.28 };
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
      g.gain.setValueAtTime(vol || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audio.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* không có âm thanh cũng chơi được */ }
  }
  const sfx = {
    ripe: () => tone(520, 0.12, "triangle", 0.1, 700),
    perfect: (m) => { tone(660 + m * 60, 0.14, "triangle", 0.12, 990 + m * 80); setTimeout(() => tone(1320 + m * 80, 0.12, "sine", 0.07), 70); },
    raw: () => tone(220, 0.18, "square", 0.05, 150),
    burst: () => { tone(160, 0.3, "sawtooth", 0.08, 60); tone(90, 0.25, "square", 0.05, 50); },
    serve: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.16, "triangle", 0.09), i * 70)),
    perfectBowl: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, "triangle", 0.1), i * 80)),
    stir: () => tone(300, 0.12, "sine", 0.05, 200),
    plop: () => tone(380, 0.08, "sine", 0.05, 240),
    over: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.28, "triangle", 0.09), i * 160)),
  };

  // ---------- Hạt và chữ bay ----------
  function addPart(p) {
    if (parts.length >= MAX_PARTS) parts.shift();
    parts.push(p);
  }
  function burstParts(x, y, n, color, speed, kind) {
    const k = reduce ? Math.ceil(n / 3) : n;
    for (let i = 0; i < k; i++) {
      const a = Math.random() * 6.283, v = speed * (0.4 + Math.random() * 0.8);
      addPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3, life: 0, max: 0.5 + Math.random() * 0.5,
        size: 1.5 + Math.random() * 3, color, kind: kind || "dot", g: kind === "steam" ? -30 : 260 });
    }
  }
  function steam(x, y, n) {
    for (let i = 0; i < n; i++) addPart({ x: x + (Math.random() - 0.5) * 30, y, vx: (Math.random() - 0.5) * 10,
      vy: -20 - Math.random() * 25, life: 0, max: 1.2 + Math.random() * 0.8, size: 6 + Math.random() * 8,
      color: "255,255,255", kind: "steam", g: -6 });
  }
  function floatText(x, y, text, color, size) {
    floats.push({ x, y, text, color, size: size || 18, life: 0, max: 1.1 });
  }
  function doShake(a) { if (!reduce) shake = Math.max(shake, a); }
  function doFlash(a, color) { if (!reduce) { flash = Math.max(flash, a); flashColor = color || "255,210,63"; } }

  function toast(msg, danger) {
    const el = $("toast");
    el.textContent = msg;
    el.className = "show" + (danger ? " danger" : "");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { el.className = ""; }, 1400);
  }

  // ---------- Vị trí ----------
  function ballPos(i, b) {
    const p = slotPos[i];
    const v = vis.get(b.id) || {};
    const bob = Math.sin(time * 2.2 + i * 1.7) * 2.5;
    let wx = 0, wy = 0;
    if (b.wobble > 0) { wx = Math.sin(time * 40 + i) * 4 * b.wobble; wy = Math.cos(time * 36 + i) * 3 * b.wobble; }
    if (b.p > G.CRACK) { wx += (Math.random() - 0.5) * 2.4; wy += (Math.random() - 0.5) * 2.4; }
    return { x: p.x + wx, y: p.y + bob + wy, v };
  }

  function bowlPos() { return { x: W - 74, y: Math.max(64, H * 0.13) }; }
  function bowlSpot(k) {
    const b = bowlPos();
    return { x: b.x - 36 + k * 18, y: b.y - 6 - (k % 2) * 6 };
  }

  // ---------- Sự kiện từ luật chơi ----------
  function handleEvents() {
    for (const ev of s.events) {
      if (ev.kind === "spawn") {
        vis.set(ev.ball.id, { born: time, surfaced: ev.ball.p >= G.RISE ? time - 1 : -1 });
        const p = slotPos[ev.slot];
        burstParts(p.x, p.y, 6, "200,230,255", 60);
        sfx.plop();
      } else if (ev.kind === "scoop") {
        const p = slotPos[ev.slot];
        const k = Math.min(uiBowl.length, G.BOWL_SIZE - 1);
        const to = bowlSpot(k);
        const item = { type: ev.ball.type, perfect: ev.quality === "perfect", landed: false };
        uiBowl.push(item);
        flyers.push({ type: ev.ball.type, x0: p.x, y0: p.y, x1: to.x, y1: to.y, t: 0, dur: 0.42, perfect: item.perfect, item });
        if (ev.quality === "perfect") {
          burstParts(p.x, p.y, 22, "255,210,63", 220, "spark");
          doFlash(0.18);
          floatText(p.x, p.y - br, (ev.mult > 1 ? "Chín tới! x" + ev.mult : "Chín tới!"), "#ffd23f", 20);
          floatText(p.x, p.y - br + 22, "+" + ev.points, ev.match ? "#7ee0ff" : "#fff3c4", 16);
          if (ev.mult >= 3) doShake(4);
          sfx.perfect(ev.mult);
        } else {
          burstParts(p.x, p.y, 10, "126,217,87", 120);
          floatText(p.x, p.y - br, "Chín +" + ev.points, ev.match ? "#7ee0ff" : "#d6f179", 16);
          sfx.ripe();
        }
        steam(p.x, p.y - 6, 3);
        vis.delete(ev.ball.id);
      } else if (ev.kind === "early") {
        const p = slotPos[ev.slot];
        floatText(p.x, p.y - br, "Chưa chín, đợi dấu ✓", "#cfd6e0", 16);
        sfx.raw();
      } else if (ev.kind === "raw") {
        const p = slotPos[ev.slot];
        burstParts(p.x, p.y, 12, "190,190,200", 120);
        floatText(p.x, p.y - br, "Còn sống!", "#ff9b8f", 20);
        doShake(7); doFlash(0.22, "255,80,60");
        face = { mood: "sad", t: 1.2 };
        sfx.raw();
        if (ev.lives === 1) toast("Còn một lượt cuối!", true);
        vis.delete(ev.ball.id);
      } else if (ev.kind === "burst") {
        const p = slotPos[ev.slot];
        const c = COLORS[ev.ball.type];
        burstParts(p.x, p.y, 26, hexRgb(c.body), 260);
        burstParts(p.x, p.y, 12, "120,70,30", 200); // nhân đường chảy ra
        floatText(p.x, p.y - br, "Nứt rồi!", "#ff6b5b", 22);
        doShake(10); doFlash(0.25, "255,80,60");
        face = { mood: "sad", t: 1.2 };
        sfx.burst();
        if (ev.lives === 1) toast("Còn một lượt cuối!", true);
        vis.delete(ev.ball.id);
      } else if (ev.kind === "serve") {
        // Để bát đầy hiện ra một nhịp rồi mới bưng.
        pendingServe = { ev, at: time + 0.75, order: s.order, regular: s.regular };
      } else if (ev.kind === "stir") {
        ripples.push({ x: pot.x, y: pot.y, r: br, life: 0 });
        for (let i = 0; i < 6; i++) {
          const a = Math.random() * 6.283, d = Math.random() * pot.r * 0.8;
          addPart({ x: pot.x + Math.cos(a) * d, y: pot.y + Math.sin(a) * d, vx: 0, vy: -10, life: 0, max: 0.6, size: 3 + Math.random() * 4, color: "255,255,255", kind: "bubble", g: 0 });
        }
        sfx.stir();
      } else if (ev.kind === "over") {
        setTimeout(gameOver, 700);
      }
    }
    s.events.length = 0;
    updateHud();
  }

  function doServe(ps) {
    const ev = ps.ev, b = bowlPos();
    pendingServe = null;
    uiBowl = uiBowl.slice(G.BOWL_SIZE);
    uiOrder = ps.order; uiRegular = ps.regular;
    steam(b.x, b.y - 10, 8);
    face = { mood: "happy", t: 1.4 };
    bowlSlide = 1;
    floatText(b.x - 10, b.y + 40, "Bát " + ev.bowls + " +" + ev.bonus, "#fff3c4", 18);
    if (ev.allPerfect) {
      burstParts(b.x, b.y, 40, "255,210,63", 260, "spark");
      doFlash(0.3);
      toast(ev.life ? "Bát hoàn hảo! Được thêm một lượt" : "Bát hoàn hảo! +100");
      sfx.perfectBowl();
    } else {
      if (ev.regular && ev.matches >= 3) toast("Khách quen thưởng +50");
      sfx.serve();
    }
  }

  function hexRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255);
  }

  // ---------- Vẽ ----------
  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0d1530");
    g.addColorStop(0.55, "#1b1838");
    g.addColorStop(1, "#2a1626");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // dãy nhà phố cổ mờ phía sau
    ctx.fillStyle = "rgba(10,12,28,.75)";
    const base = H * 0.25;
    for (let x = -10, k = 0; x < W + 20; k++) {
      const w = 44 + ((k * 37) % 30), h = 40 + ((k * 53) % 46);
      ctx.fillRect(x, base - h, w - 4, h + 4);
      ctx.fillStyle = "rgba(255,190,110," + (0.25 + ((k * 7) % 5) * 0.08) + ")";
      ctx.fillRect(x + 10, base - h + 12, 8, 10);
      ctx.fillStyle = "rgba(10,12,28,.75)";
      x += w;
    }
    // dây đèn Noel nhấp nháy
    const bulbs = 15, sag = 18;
    ctx.strokeStyle = "rgba(255,255,255,.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const x = (i / 40) * W, y = 10 + Math.sin((i / 40) * Math.PI) * sag;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
    const pal = ["#ff6b5b", "#ffd23f", "#7ed957", "#6ec8ff"];
    for (let i = 0; i < bulbs; i++) {
      const u = (i + 0.5) / bulbs, x = u * W, y = 12 + Math.sin(u * Math.PI) * sag;
      const on = reduce ? 1 : 0.55 + 0.45 * Math.sin(time * 3 + i * 1.3);
      ctx.fillStyle = pal[i % 4];
      ctx.globalAlpha = 0.35 + 0.65 * on;
      ctx.beginPath(); ctx.arc(x, y + 4, 3.5, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 0.15 * on;
      ctx.beginPath(); ctx.arc(x, y + 4, 9, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawSnow(dt) {
    ctx.fillStyle = "rgba(255,255,255,.8)";
    for (const f of snow) {
      f.y += f.v * dt;
      f.sway += dt;
      f.x += Math.sin(f.sway) * 8 * dt;
      if (f.y > H + 6) Object.assign(f, newFlake(false));
      ctx.globalAlpha = 0.35 + f.r / 5;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawStoveAndPot() {
    // bếp than: càng combo càng đỏ rực
    const heat = Math.min(1, 0.35 + (s ? s.combo : 0) * 0.13);
    const cg = ctx.createRadialGradient(pot.x, pot.y + pot.r * 0.35, pot.r * 0.6, pot.x, pot.y + pot.r * 0.35, pot.r * 1.35);
    cg.addColorStop(0, "rgba(255,120,40," + (0.55 * heat) + ")");
    cg.addColorStop(1, "rgba(255,60,20,0)");
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(pot.x, pot.y + pot.r * 0.35, pot.r * 1.35, 0, 6.283); ctx.fill();
    // thân nồi
    ctx.fillStyle = "#3b3f4a";
    ctx.beginPath(); ctx.arc(pot.x, pot.y, pot.r + 12, 0, 6.283); ctx.fill();
    ctx.strokeStyle = "#9aa1ad"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(pot.x, pot.y, pot.r + 10, 0, 6.283); ctx.stroke();
    // quai nồi
    ctx.fillStyle = "#2b2e36";
    ctx.fillRect(pot.x - pot.r - 26, pot.y - 7, 18, 14);
    ctx.fillRect(pot.x + pot.r + 8, pot.y - 7, 18, 14);
    // nước sôi
    const wg = ctx.createRadialGradient(pot.x - pot.r * 0.3, pot.y - pot.r * 0.3, pot.r * 0.1, pot.x, pot.y, pot.r);
    wg.addColorStop(0, "#b98a54");
    wg.addColorStop(0.7, "#8a5a2e");
    wg.addColorStop(1, "#5e3a1d");
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.arc(pot.x, pot.y, pot.r, 0, 6.283); ctx.fill();
    // bọt sủi liên tục, sôi mạnh dần theo số bát
    const boil = 6 + Math.min(10, s ? s.bowls : 0);
    ctx.strokeStyle = "rgba(255,240,210,.35)"; ctx.lineWidth = 1.2;
    for (let i = 0; i < boil; i++) {
      const ph = (time * (0.6 + (i % 3) * 0.25) + i * 0.37) % 1;
      const a = i * 2.39, d = ((i * 0.618) % 1) * pot.r * 0.9;
      const r = 2 + ph * 5;
      ctx.globalAlpha = 1 - ph;
      ctx.beginPath(); ctx.arc(pot.x + Math.cos(a) * d, pot.y + Math.sin(a) * d, r, 0, 6.283); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // gợn sóng khi khuấy
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      ctx.strokeStyle = "rgba(255,240,210," + (0.5 * (1 - rp.life)) + ")"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r + rp.life * pot.r * 0.8, 0, 6.283); ctx.stroke();
    }
    // chỗ nổi mờ
    ctx.fillStyle = "rgba(0,0,0,.12)";
    for (const p of slotPos) { ctx.beginPath(); ctx.arc(p.x, p.y + 3, br * 1.05, 0, 6.283); ctx.fill(); }
  }

  function drawBall(x, y, r, type, alpha) {
    const c = COLORS[type];
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, c.light); g.addColorStop(0.6, c.body); g.addColorStop(1, c.dark);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
    // hoa văn riêng cho từng loại, để không chỉ dựa vào màu
    if (type === 1) {
      ctx.fillStyle = "rgba(255,230,200,.85)";
      for (let k = 0; k < 3; k++) { const a = k * 2.09 + 0.5; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45, r * 0.13, 0, 6.283); ctx.fill(); }
    } else if (type === 2) {
      ctx.strokeStyle = "rgba(30,80,30,.7)"; ctx.lineWidth = Math.max(1.5, r * 0.12);
      ctx.beginPath(); ctx.arc(x - r * 0.9, y + r * 0.2, r * 1.1, -0.6, 0.5); ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(255,255,255,.9)";
      ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.18, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawBalls() {
    for (let i = 0; i < G.SLOTS; i++) {
      const b = s.slots[i];
      if (!b) continue;
      const st = G.stage(b);
      const { x, y, v } = ballPos(i, b);
      if (st === "under") {
        // còn chìm: mờ và nhỏ, nổi lên dần
        const k = b.p / G.RISE;
        drawBall(x, y + (1 - k) * 6, br * (0.6 + 0.3 * k), b.type, 0.25 + 0.35 * k);
        continue;
      }
      if (v.surfaced < 0) {
        v.surfaced = time;
        burstParts(x, y, 5, "220,240,255", 70);
      }
      // nảy kiểu lún và giãn khi vừa nổi
      const since = time - v.surfaced;
      let sx = 1, sy = 1;
      if (since < 0.45 && !reduce) { const w = Math.sin(since * 22) * Math.exp(-since * 7) * 0.22; sx = 1 + w; sy = 1 - w; }
      let scale = st === "raw" ? 1 : st === "ripe" ? 1.06 : 1.14 + (reduce ? 0 : Math.sin(time * 12) * 0.03);
      const r = br * scale;
      // vòng độ chín
      const ringCol = b.p > G.CRACK ? RING.crack : RING[st];
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(0,0,0,.35)";
      ctx.beginPath(); ctx.arc(x, y, r + 6, 0, 6.283); ctx.stroke();
      ctx.strokeStyle = ringCol;
      ctx.beginPath(); ctx.arc(x, y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.min(1, b.p) * 6.283); ctx.stroke();
      // vạch đánh dấu chỗ bắt đầu chín tới
      const ma = -Math.PI / 2 + G.PERFECT * 6.283;
      ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + Math.cos(ma) * (r + 2), y + Math.sin(ma) * (r + 2)); ctx.lineTo(x + Math.cos(ma) * (r + 10), y + Math.sin(ma) * (r + 10)); ctx.stroke();
      if (st === "perfect") {
        ctx.fillStyle = "rgba(255,210,63," + (0.22 + 0.12 * Math.sin(time * 14)) + ")";
        ctx.beginPath(); ctx.arc(x, y, r + 12, 0, 6.283); ctx.fill();
      }
      ctx.save();
      ctx.translate(x, y); ctx.scale(sx, sy);
      drawBall(0, 0, r, b.type, st === "raw" ? 0.82 : 1);
      if (b.p > G.CRACK) {
        // vết nứt
        ctx.strokeStyle = "rgba(90,40,20,.85)"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-r * 0.1, -r * 0.8); ctx.lineTo(r * 0.15, -r * 0.3); ctx.lineTo(-r * 0.05, 0); ctx.lineTo(r * 0.25, r * 0.4);
        ctx.moveTo(r * 0.15, -r * 0.3); ctx.lineTo(r * 0.5, -r * 0.4); ctx.stroke();
      }
      ctx.restore();
      // dấu hiệu bằng hình, không chỉ bằng màu
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      if (b.p > G.CRACK) {
        ctx.font = "800 16px system-ui,sans-serif";
        ctx.fillStyle = RING.perfect; ctx.fillText("★", x - 7, y - r - 16);
        ctx.fillStyle = RING.crack; ctx.font = "900 18px system-ui,sans-serif"; ctx.fillText("!", x + 8, y - r - 16);
      } else if (st === "perfect") { ctx.fillStyle = RING.perfect; ctx.font = "800 16px system-ui,sans-serif"; ctx.fillText("★", x, y - r - 16); }
      else if (st === "ripe") { ctx.fillStyle = RING.ripe; ctx.font = "800 14px system-ui,sans-serif"; ctx.fillText("✓", x, y - r - 15); }
    }
  }

  function drawCustomerAndBowl() {
    const cx = 54, cy = Math.max(64, H * 0.13);
    // khách: mũ len, khăn quàng
    ctx.fillStyle = "#f1c27d";
    ctx.beginPath(); ctx.arc(cx, cy, 24, 0, 6.283); ctx.fill();
    ctx.fillStyle = s && uiRegular ? "#ffd23f" : "#c0392b";
    ctx.beginPath(); ctx.arc(cx, cy - 8, 25, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(cx, cy - 34, 6, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#2c3e50";
    ctx.fillRect(cx - 20, cy + 18, 40, 9);
    ctx.fillStyle = "#3a2516";
    ctx.beginPath(); ctx.arc(cx - 8, cy + 1, 2.6, 0, 6.283); ctx.arc(cx + 8, cy + 1, 2.6, 0, 6.283); ctx.fill();
    ctx.strokeStyle = "#7a3b1d"; ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (face.mood === "happy") ctx.arc(cx, cy + 6, 8, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (face.mood === "sad") ctx.arc(cx, cy + 16, 7, 1.15 * Math.PI, 1.85 * Math.PI);
    else { ctx.moveTo(cx - 6, cy + 11); ctx.lineTo(cx + 6, cy + 11); }
    ctx.stroke();
    // bong bóng gọi món
    if (s) {
      const bx = cx + 34, by = cy - 30, bw = 96, bh = 36;
      ctx.fillStyle = "rgba(255,248,230,.95)";
      roundRect(bx, by, bw, bh, 12); ctx.fill();
      ctx.beginPath(); ctx.moveTo(bx + 8, by + bh - 2); ctx.lineTo(bx - 4, by + bh + 10); ctx.lineTo(bx + 20, by + bh - 2); ctx.fill();
      drawBall(bx + 18, by + bh / 2, 10, uiOrder, 1);
      ctx.fillStyle = "#3a1208"; ctx.font = "700 12px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText(COLORS[uiOrder].label, bx + 33, by + bh / 2 - 6);
      ctx.fillStyle = "#1f7a8c"; ctx.font = "800 11px system-ui,sans-serif";
      ctx.fillText("điểm ×2", bx + 33, by + bh / 2 + 8);
      if (uiRegular) {
        ctx.fillStyle = "#ffd23f"; ctx.font = "800 10px system-ui,sans-serif"; ctx.textAlign = "center";
        ctx.fillText("KHÁCH QUEN", cx, cy + 40);
      }
    }
    // bát chè
    const b = bowlPos();
    // bát mới rơi xuống nảy nhẹ sau khi bưng bát cũ
    const bxp = b.x;
    ctx.save();
    if (bowlSlide > 0) ctx.translate(0, -Math.sin(bowlSlide * Math.PI) * 26 * bowlSlide);
    ctx.fillStyle = "#e9e2d0";
    ctx.beginPath(); ctx.ellipse(bxp, b.y, 50, 12, 0, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bxp - 50, b.y); ctx.quadraticCurveTo(bxp, b.y + 54, bxp + 50, b.y); ctx.fill();
    ctx.strokeStyle = "#2f6fb0"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bxp - 42, b.y + 14); ctx.quadraticCurveTo(bxp, b.y + 40, bxp + 42, b.y + 14); ctx.stroke();
    ctx.fillStyle = "#b07a3a";
    ctx.beginPath(); ctx.ellipse(bxp, b.y, 44, 9, 0, 0, 6.283); ctx.fill();
    uiBowl.slice(0, G.BOWL_SIZE).forEach((x, k) => { if (!x.landed) return; const p = bowlSpot(k); drawBall(p.x - b.x + bxp, p.y, 8, x.type, 1); if (x.perfect) { ctx.fillStyle = "#ffd23f"; ctx.font = "800 9px system-ui"; ctx.textAlign = "center"; ctx.fillText("★", p.x - b.x + bxp, p.y - 12); } });
    ctx.restore();
    ctx.fillStyle = "#c9bfd9"; ctx.font = "700 11px system-ui,sans-serif"; ctx.textAlign = "center";
    ctx.fillText(Math.min(G.BOWL_SIZE, uiBowl.filter((x) => x.landed).length) + "/" + G.BOWL_SIZE + " viên", b.x, b.y + 46);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  function drawFx(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      if (p.life >= p.max) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = 1 - p.life / p.max;
      if (p.kind === "steam") {
        ctx.fillStyle = "rgba(" + p.color + "," + (0.18 * a) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 + p.life), 0, 6.283); ctx.fill();
      } else if (p.kind === "bubble") {
        ctx.strokeStyle = "rgba(" + p.color + "," + (0.6 * a) + ")"; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.5 + p.life), 0, 6.283); ctx.stroke();
      } else {
        ctx.fillStyle = "rgba(" + p.color + "," + a + ")";
        const sz = p.kind === "spark" ? p.size * (0.6 + a) : p.size;
        ctx.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
      }
    }
    for (let i = flyers.length - 1; i >= 0; i--) {
      const f = flyers[i];
      f.t += dt;
      const k = Math.min(1, f.t / f.dur), e = 1 - Math.pow(1 - k, 3);
      const x = f.x0 + (f.x1 - f.x0) * e, y = f.y0 + (f.y1 - f.y0) * e - Math.sin(k * Math.PI) * 60;
      drawBall(x, y, br * (1 - 0.6 * k), f.type, 1);
      if (f.perfect && Math.random() < 0.6) addPart({ x, y, vx: 0, vy: 0, life: 0, max: 0.35, size: 3, color: "255,210,63", kind: "spark", g: 0 });
      if (k >= 1) { if (f.item) f.item.landed = true; burstParts(f.x1, f.y1, 4, "255,240,210", 60); flyers.splice(i, 1); }
    }
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.life += dt;
      if (f.life >= f.max) { floats.splice(i, 1); continue; }
      const k = f.life / f.max;
      ctx.globalAlpha = 1 - k * k;
      ctx.font = "800 " + Math.round(f.size * (1 + (k < 0.15 ? (0.15 - k) * 3 : 0))) + "px system-ui,sans-serif";
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(20,10,30,.8)";
      ctx.strokeText(f.text, f.x, f.y - k * 40);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - k * 40);
    }
    ctx.globalAlpha = 1;
    for (let i = ripples.length - 1; i >= 0; i--) { ripples[i].life += dt * 1.6; if (ripples[i].life >= 1) ripples.splice(i, 1); }
  }

  // ---------- Vòng lặp ----------
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000 || 0));
    last = now;
    time += dt;
    if (running && s && !s.over) {
      G.update(s, dt);
      handleEvents();
    }
    if (pendingServe && time >= pendingServe.at) doServe(pendingServe);
    if (face.t > 0) { face.t -= dt; if (face.t <= 0) face.mood = "wait"; }
    if (bowlSlide > 0) bowlSlide = Math.max(0, bowlSlide - dt * 2.2);
    if (s && Math.random() < dt * 3) steam(pot.x + (Math.random() - 0.5) * pot.r, pot.y - pot.r * 0.6, 1);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      shake = Math.max(0, shake - dt * 30);
    }
    drawBackground();
    drawSnow(dt);
    drawStoveAndPot();
    if (s) drawBalls();
    drawCustomerAndBowl();
    drawFx(dt);
    if (flash > 0) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "rgba(" + flashColor + "," + flash + ")";
      ctx.fillRect(0, 0, W, H);
      flash = Math.max(0, flash - dt * 1.2);
    }
    requestAnimationFrame(frame);
  }

  // ---------- Thao tác ----------
  function tapAt(x, y) {
    if (!running || !s || s.over) return;
    const hits = [];
    for (let i = 0; i < G.SLOTS; i++) {
      const b = s.slots[i];
      if (!b) continue;
      const p = slotPos[i];
      if (Math.hypot(x - p.x, y - p.y) <= br * 1.5) hits.push(i);
    }
    const slot = G.pickSlot(s, hits);
    if (slot >= 0) G.scoop(s, slot);
    else if (Math.hypot(x - pot.x, y - pot.y) <= pot.r) {
      // Chạm hụt sát một viên thì bỏ qua, chỉ khuấy khi chạm hẳn vào chỗ nước trống.
      const near = s.slots.some((b, i) => b && Math.hypot(x - slotPos[i].x, y - slotPos[i].y) <= br * 2.3);
      if (!near) G.stir(s);
    }
    handleEvents();
  }

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    tapAt(e.clientX - r.left, e.clientY - r.top);
  });
  document.addEventListener("keydown", (e) => {
    if (!running || !s) return;
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= G.SLOTS) { G.scoop(s, n - 1); handleEvents(); }
    else if (e.key === " ") { e.preventDefault(); G.stir(s); handleEvents(); }
  });

  // ---------- HUD và màn hình ----------
  function updateHud() {
    if (!s) return;
    $("score").textContent = s.score;
    $("best").textContent = Math.max(best, s.score);
    const h = $("lives");
    let html = "";
    for (let i = 0; i < G.MAX_LIVES; i++) html += '<i class="' + (i < s.lives ? "on" : "") + '"></i>';
    if (h.innerHTML !== html) h.innerHTML = html;
    h.setAttribute("aria-label", "Còn " + s.lives + " lượt");
    $("level").textContent = "Bát " + (s.bowls + 1) + (s.combo > 1 ? " · Chuỗi chín tới x" + Math.min(5, s.combo) : "");
  }

  function readBest() {
    try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; }
  }
  function saveBest(v) { try { localStorage.setItem(BEST_KEY, String(v)); } catch (e) { /* bỏ qua */ } }

  function start() {
    s = G.newGame();
    vis.clear(); flyers.length = 0; floats.length = 0; parts.length = 0; ripples.length = 0;
    shake = 0; flash = 0; bowlSlide = 0;
    uiBowl = []; uiOrder = s.order; uiRegular = s.regular; pendingServe = null;
    face = { mood: "wait", t: 0 };
    $("title").hidden = true; $("over").hidden = true;
    running = true;
    handleEvents();
  }

  function gameOver() {
    running = false;
    const isBest = s.score > best;
    if (isBest) { best = s.score; saveBest(best); }
    const pct = s.scoops ? Math.round((s.perfects / s.scoops) * 100) : 0;
    $("over-score").textContent = s.score;
    $("over-stats").textContent = "Bưng " + s.bowls + " bát · chuỗi chín tới dài nhất " + s.bestCombo + " · " + pct + "% viên chín tới";
    $("over-best").textContent = isBest ? "Kỷ lục mới!" : "Kỷ lục: " + best;
    $("over-best").className = isBest ? "record" : "";
    $("over").hidden = false;
    burstParts(pot.x, pot.y, 30, "255,255,255", 120, "steam");
    sfx.over();
    updateHud();
    $("again").focus();
  }

  $("start").addEventListener("click", start);
  $("again").addEventListener("click", start);
  $("mute").addEventListener("click", () => {
    muted = !muted;
    $("mute").textContent = muted ? "Bật âm" : "Tắt âm";
    $("mute").setAttribute("aria-pressed", String(muted));
  });
  // Rời tab thì nồi tạm dừng, không ai bị nứt bánh oan.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && running) { running = false; resume.need = true; }
    else if (!document.hidden && resume.need) { resume.need = false; running = !!(s && !s.over); last = performance.now(); }
  });
  const resume = { need: false };
  window.addEventListener("resize", resize);

  $("best").textContent = best;
  resize();
  requestAnimationFrame((t) => { last = t; frame(t); });
})();

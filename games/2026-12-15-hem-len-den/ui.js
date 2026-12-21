"use strict";
// Hẻm Lên Đèn: vẽ canvas, hoạt họa, hạt, âm thanh và thao tác.
(function () {
  const G = window.HemDen;
  const $ = (id) => document.getElementById(id);
  const canvas = $("stage");
  const ctx = canvas.getContext("2d");
  const BEST_KEY = "dotgame:hem-len-den:best";
  const reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  const ROOFS = [
    ["#5a2c2a", "#6e3732", "#46211f"],   // ngói đỏ
    ["#3a4250", "#485262", "#2b313c"],   // mái tôn
    ["#4b3f36", "#5b4d41", "#382e27"],   // mái bê tông cũ
    ["#2f4a43", "#3a5b52", "#22362f"],   // mái xanh rêu
  ];
  const WARM = "255,206,120";

  let W = 360, H = 600, dpr = 1;
  let cs = 60, ox = 0, oy = 0;
  let s = null, demo = true, running = false, last = 0, time = 0;
  let best = readBest();
  let muted = false, audio = null;
  const parts = [];
  const MAX_PARTS = reduce ? 50 : 140;
  const floats = [], stars = [];
  let shake = 0, flash = 0, flashColor = WARM;
  let fadeIn = 0, banner = null, arriveFx = null, stumbleFx = 0;
  let sel = 0, down = null;
  const litBefore = new Set();
  const tips = {};

  // ---------- Kích thước ----------
  function resize() {
    const rect = canvas.getBoundingClientRect();
    W = rect.width || 360;
    H = rect.height || 600;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    layout();
    if (!stars.length) for (let i = 0; i < (reduce ? 20 : 46); i++) stars.push({ x: Math.random(), y: Math.random(), r: 0.5 + Math.random() * 1.3, ph: Math.random() * 6.28 });
  }
  function layout() {
    const cols = s ? s.lv.cols : G.COLS, rows = s ? s.lv.rows : 8;
    const top = 30, bottom = 22; // chỗ cho chữ "Nhà" phía trên và "Đầu hẻm" phía dưới
    cs = Math.max(16, Math.min(88, Math.floor(Math.min((W - 12) / cols, (H - top - bottom) / rows))));
    ox = Math.round((W - cs * cols) / 2);
    oy = Math.round(top + Math.max(0, (H - top - bottom - cs * rows) / 2));
  }
  const cx = (k) => ox + (k % s.lv.cols + 0.5) * cs;
  const cy = (k) => oy + (Math.floor(k / s.lv.cols) + 0.5) * cs;

  // ---------- Âm thanh tự tổng hợp ----------
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted) return;
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended" && audio.resume) audio.resume();
      const t = audio.currentTime + (delay || 0), o = audio.createOscillator(), g = audio.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audio.destination);
      o.start(t); o.stop(t + dur + 0.03);
    } catch (e) { /* không có âm thanh vẫn chơi được */ }
  }
  const sfx = {
    on: () => { tone(900, 0.05, "square", 0.035); tone(1400, 0.09, "sine", 0.05, null, 0.03); },
    off: () => tone(520, 0.08, "sine", 0.05, 260),
    nope: () => tone(150, 0.08, "square", 0.04),
    step: (i) => tone(392 * Math.pow(2, Math.min(i, 18) / 12), 0.09, "triangle", 0.06),
    hesitate: () => tone(300, 0.25, "sine", 0.04, 260),
    stumble: () => { tone(140, 0.25, "sawtooth", 0.08, 60); tone(90, 0.2, "square", 0.05, 50, 0.05); },
    stir: () => tone(190, 0.3, "sine", 0.05, 230),
    wake: () => { tone(330, 0.09, "square", 0.07, 220); tone(300, 0.11, "square", 0.07, 190, 0.14); },
    pickup: () => [660, 880, 1320].forEach((f, i) => tone(f, 0.12, "triangle", 0.07, null, i * 0.06)),
    arrive: (n) => [523, 659, 784, 1047].slice(0, 1 + n).forEach((f, i) => tone(f, 0.2, "triangle", 0.08, null, i * 0.08)),
    low: () => { tone(880, 0.08, "square", 0.04); tone(880, 0.08, "square", 0.04, null, 0.16); },
    over: () => [392, 330, 262].forEach((f, i) => tone(f, 0.3, "triangle", 0.08, null, i * 0.16)),
  };

  // ---------- Hạt, chữ bay ----------
  function addPart(p) { if (parts.length >= MAX_PARTS) parts.shift(); parts.push(p); }
  function burst(x, y, n, color, speed, kind) {
    const k = reduce ? Math.ceil(n / 3) : n;
    for (let i = 0; i < k; i++) {
      const a = Math.random() * 6.283, v = speed * (0.4 + Math.random() * 0.8);
      addPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3, life: 0, max: 0.5 + Math.random() * 0.5,
        size: 1.5 + Math.random() * 3, color, kind: kind || "dot", g: kind === "spark" ? 120 : 260 });
    }
  }
  function floatText(x, y, text, color, size) { floats.push({ x, y, text, color, size: size || 16, life: 0, max: 1.1 }); }
  function doShake(a) { if (!reduce) shake = Math.max(shake, a); }
  function doFlash(a, color) { if (!reduce) { flash = Math.max(flash, a); flashColor = color || WARM; } }
  function toast(msg, danger, ms) {
    const el = $("toast");
    el.textContent = msg;
    el.className = "show" + (danger ? " danger" : "");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { el.className = ""; }, ms || 1800);
  }
  function tip(key, msg) { if (tips[key]) return; tips[key] = true; toast(msg, false, 2600); }

  // ---------- Vị trí bé Út ----------
  function walkerPos() {
    const w = s.walker, path = s.lv.path;
    const a = path[w.i], b = path[Math.min(w.i + 1, path.length - 1)];
    const k = w.moving ? w.prog : 0;
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    let x = cx(a) + (cx(b) - cx(a)) * e, y = cy(a) + (cy(b) - cy(a)) * e;
    if (!w.moving && w.hes > 0 && !reduce) x += Math.sin(time * 48) * 1.6 * (0.4 + w.hes);
    return { x, y, dx: cx(b) - cx(a), dy: cy(b) - cy(a) };
  }

  // ---------- Sự kiện từ luật chơi ----------
  function handleEvents() {
    if (!s) return;
    for (const ev of s.events) {
      if (ev.kind === "alley") {
        layout();
        litBefore.clear();
        fadeIn = 1;
        banner = { text: "Hẻm " + (ev.n + 1), sub: clock(ev.n), t: 0 };
        sel = 0;
        if (!demo) {
          if (ev.n === 0) tip("start", "Chạm một đèn để rọi lối cho bé Út");
          else if (s.lv.windows.length && !tips.win) tip("win", "Cửa sổ zZ là nhà đang ngủ: đừng rọi vào lâu");
          else if (s.lv.pickup >= 0) tip("pickup", "Có cục pin trên lối: rọi cho bé nhặt");
        }
      } else if (ev.kind === "turn") {
        const k = s.lv.lamps[ev.lamp];
        if (ev.dir >= 0) {
          sfx.on();
          burst(cx(k), cy(k), 6, WARM, 70, "spark");
          for (const c of s.lv.rays[ev.lamp][ev.dir]) {
            if (s.lv.grid[c] === G.PATH && !litBefore.has(c)) { litBefore.add(c); burst(cx(c), cy(c), 4, WARM, 40, "spark"); }
          }
        } else sfx.off();
        if (!demo && G.lampsOn(s) >= 3) tip("drain", "Đèn bật càng nhiều càng hao pin. Bé qua rồi thì tắt bớt");
      } else if (ev.kind === "nope") {
        sfx.nope();
      } else if (ev.kind === "go") {
        banner && (banner.t = Math.max(banner.t, 0.8));
      } else if (ev.kind === "step") {
        if (!ev.dark) {
          sfx.step(ev.i);
          floatText(cx(ev.cell), cy(ev.cell) - cs * 0.35, "+" + G.POINTS.step, "#ffe3a3", 13);
          if (!reduce) addPart({ x: cx(ev.cell), y: cy(ev.cell) + cs * 0.18, vx: 0, vy: 0, life: 0, max: 0.9, size: cs * 0.08, color: "255,230,190", kind: "foot", g: 0 });
        }
      } else if (ev.kind === "hesitate") {
        sfx.hesitate();
      } else if (ev.kind === "stumble") {
        const p = walkerPos();
        burst(p.x, p.y, 12, "200,200,220", 120);
        floatText(p.x, p.y - cs * 0.5, "Ui da!", "#ff9d8f", 18);
        doShake(8); doFlash(0.2, "255,90,70");
        stumbleFx = 0.6;
        sfx.stumble();
        if (ev.lives === 1) toast("Còn một lượt cuối", true);
      } else if (ev.kind === "stir") {
        sfx.stir();
      } else if (ev.kind === "wake") {
        const x = cx(ev.cell), y = cy(ev.cell);
        burst(x, y, 16, "255,220,120", 160);
        floatText(x, y - cs * 0.4, "Ai rọi đó?!", "#ffb08a", 16);
        doShake(6); doFlash(0.18, "255,140,60");
        sfx.wake();
        if (ev.lives === 1) toast("Còn một lượt cuối", true);
      } else if (ev.kind === "pickup") {
        burst(cx(ev.cell), cy(ev.cell), 18, "143,227,106", 160, "spark");
        floatText(cx(ev.cell), cy(ev.cell) - cs * 0.4, "+" + ev.amount + " pin", "#b6f08f", 16);
        sfx.pickup();
      } else if (ev.kind === "arrive") {
        const home = s.lv.path[s.lv.path.length - 1];
        const x = cx(home), y = cy(home);
        arriveFx = { t: 0, stars: ev.stars, x, y };
        burst(x, y, ev.stars === 3 ? 36 : 18, "255,210,100", 220, "spark");
        floatText(x, y + cs * 0.9, "+" + ev.bonus + (ev.mult > 1 ? "  (x" + ev.mult + ")" : ""), "#fff1c4", 18);
        floatText(x, y + cs * 1.35, "+" + ev.refill + " pin", "#b6f08f", 14);
        if (ev.stars === 3) doFlash(0.22);
        if (ev.life) toast("Ba hẻm ba sao liền: thêm một lượt!");
        else if (ev.mult >= 2) toast("Chuỗi ba sao x" + ev.mult);
        sfx.arrive(ev.stars);
      } else if (ev.kind === "low") {
        if (!demo) { toast("Pin yếu: chỉ bật đèn khi bé sắp tới", true); sfx.low(); }
      } else if (ev.kind === "over") {
        if (ev.reason === "battery") { doFlash(0.35, "20,20,40"); }
        if (!demo) setTimeout(gameOver, 900);
      }
    }
    s.events.length = 0;
    updateHud();
  }

  function clock(n) {
    const m = 22 * 60 + 10 + n * 7;
    const hh = Math.floor(m / 60) % 24, mm = m % 60;
    return (hh < 10 ? "0" : "") + hh + ":" + (mm < 10 ? "0" : "") + mm;
  }

  // ---------- Vẽ ----------
  function hash(k) { return ((k + 1) * 2654435761 + (s ? s.n : 0) * 40503) >>> 0; }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0c1026"); g.addColorStop(0.6, "#151a36"); g.addColorStop(1, "#1d1530");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (const st of stars) {
      const a = reduce ? 0.6 : 0.35 + 0.4 * Math.sin(time * 1.5 + st.ph);
      ctx.fillStyle = "rgba(255,255,255," + a + ")";
      ctx.fillRect(st.x * W, st.y * H, st.r, st.r);
    }
    // trăng
    const mx = W - 36, my = 30;
    ctx.fillStyle = "rgba(255,240,200,.12)";
    ctx.beginPath(); ctx.arc(mx, my, 26, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#f6e7b8";
    ctx.beginPath(); ctx.arc(mx, my, 14, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#151a36";
    ctx.beginPath(); ctx.arc(mx + 6, my - 4, 12, 0, 6.283); ctx.fill();
  }

  function drawHouse(k, x, y) {
    const pal = ROOFS[hash(k) % ROOFS.length];
    ctx.fillStyle = pal[2];
    roundRect(x + 1, y + 1, cs - 2, cs - 2, 5); ctx.fill();
    ctx.fillStyle = pal[0];
    roundRect(x + 2, y + 2, cs - 4, cs - 6, 4); ctx.fill();
    ctx.strokeStyle = pal[1]; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < 4; i++) { const yy = y + 2 + (cs - 6) * i / 4; ctx.moveTo(x + 4, yy); ctx.lineTo(x + cs - 4, yy); }
    ctx.stroke();
  }

  function drawCells() {
    const lv = s.lv;
    // nền hẻm
    ctx.fillStyle = "#0a0c1c";
    roundRect(ox - 4, oy - 4, cs * lv.cols + 8, cs * lv.rows + 8, 10); ctx.fill();
    for (let k = 0; k < lv.grid.length; k++) {
      const t = lv.grid[k], x = ox + (k % lv.cols) * cs, y = oy + Math.floor(k / lv.cols) * cs;
      if (t === G.PATH) {
        ctx.fillStyle = "#23273a";
        ctx.fillRect(x, y, cs, cs);
        ctx.strokeStyle = "rgba(255,255,255,.04)"; ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, cs - 1, cs - 1);
      } else if (t === G.OPEN) {
        ctx.fillStyle = "#1b2622";
        ctx.fillRect(x, y, cs, cs);
        // chậu cây
        ctx.fillStyle = "#6b4a32";
        ctx.fillRect(x + cs * 0.38, y + cs * 0.55, cs * 0.24, cs * 0.18);
        ctx.fillStyle = "#2f5b3a";
        ctx.beginPath(); ctx.arc(x + cs * 0.5, y + cs * 0.48, cs * 0.17, 0, 6.283); ctx.fill();
      } else {
        drawHouse(k, x, y);
      }
    }
  }

  function drawLight() {
    const lv = s.lv;
    // ô được rọi sáng lên
    for (let k = 0; k < lv.grid.length; k++) {
      const n = s.lit[k];
      if (!n || lv.grid[k] === G.WIN) continue;
      const x = ox + (k % lv.cols) * cs, y = oy + Math.floor(k / lv.cols) * cs;
      ctx.fillStyle = "rgba(" + WARM + "," + Math.min(0.55, 0.32 + 0.12 * n) + ")";
      ctx.fillRect(x, y, cs, cs);
    }
    // luồng sáng
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    s.dirs.forEach((d, i) => {
      if (d < 0) return;
      const r = lv.rays[i][d];
      if (!r.length) return;
      const k = lv.lamps[i], [dx, dy] = G.DIRS[d];
      const x0 = cx(k) + dx * cs * 0.2, y0 = cy(k) + dy * cs * 0.2;
      const end = r[r.length - 1];
      const x1 = cx(end) + dx * cs * 0.5, y1 = cy(end) + dy * cs * 0.5;
      const px = -dy, py = dx, w0 = cs * 0.14, w1 = cs * 0.48;
      const bad = G.unsafe(s, i, d);
      const col = bad ? "255,140,90" : WARM;
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      const flick = reduce ? 1 : 0.92 + 0.08 * Math.sin(time * 9 + i);
      g.addColorStop(0, "rgba(" + col + "," + (0.5 * flick) + ")");
      g.addColorStop(1, "rgba(" + col + ",0.06)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x0 + px * w0, y0 + py * w0);
      ctx.lineTo(x1 + px * w1, y1 + py * w1);
      ctx.lineTo(x1 - px * w1, y1 - py * w1);
      ctx.lineTo(x0 - px * w0, y0 - py * w0);
      ctx.closePath(); ctx.fill();
      // bụi bay trong luồng sáng
      if (!reduce && Math.random() < 0.08) {
        const u = Math.random();
        addPart({ x: x0 + (x1 - x0) * u + (Math.random() - 0.5) * cs * 0.4, y: y0 + (y1 - y0) * u + (Math.random() - 0.5) * cs * 0.4,
          vx: (Math.random() - 0.5) * 6, vy: -4 - Math.random() * 6, life: 0, max: 1.6, size: 1.4, color: "255,240,200", kind: "mote", g: 0 });
      }
    });
    ctx.restore();
  }

  function drawPath() {
    const lv = s.lv, path = lv.path;
    // vạch nối các ô lối đi, để biết đường bé sẽ đi
    ctx.save();
    ctx.strokeStyle = "rgba(255,240,210,.22)"; ctx.lineWidth = Math.max(2, cs * 0.05);
    ctx.setLineDash([cs * 0.12, cs * 0.14]);
    ctx.lineDashOffset = reduce ? 0 : -time * cs * 0.3;
    ctx.beginPath();
    path.forEach((c, i) => (i ? ctx.lineTo(cx(c), cy(c)) : ctx.moveTo(cx(c), cy(c))));
    ctx.stroke();
    ctx.restore();
    // ô kế tiếp bé cần: viền nhấp nháy
    if (s.phase === "walk" || s.phase === "ready") {
      const w = s.walker, nx = path[w.i + 1];
      if (nx != null && w.i + 1 < path.length - 1 && !G.isLit(s, nx)) {
        const a = reduce ? 0.7 : 0.45 + 0.35 * Math.sin(time * 8);
        ctx.strokeStyle = "rgba(255,207,107," + a + ")"; ctx.lineWidth = 2.5;
        const x = ox + (nx % lv.cols) * cs, y = oy + Math.floor(nx / lv.cols) * cs;
        roundRect(x + 3, y + 3, cs - 6, cs - 6, 6); ctx.stroke();
      }
    }
    // đầu hẻm: đèn đường
    const e = path[0], ex = cx(e), ey = cy(e);
    const eg = ctx.createRadialGradient(ex, ey + cs * 0.4, 2, ex, ey + cs * 0.4, cs * 0.9);
    eg.addColorStop(0, "rgba(" + WARM + ",.45)"); eg.addColorStop(1, "rgba(" + WARM + ",0)");
    ctx.fillStyle = eg; ctx.fillRect(ex - cs, ey - cs * 0.5, cs * 2, cs * 1.5);
    ctx.fillStyle = "#bfb8d9"; ctx.font = "700 11px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.fillText("Đầu hẻm", ex, oy + lv.rows * cs + 6);
    // nhà bé Út: cửa có đèn chờ
    const h = path[path.length - 1], hx = cx(h), hy = cy(h);
    const glow = arriveFx ? 1 : 0.6 + (reduce ? 0 : 0.1 * Math.sin(time * 2));
    const hg = ctx.createRadialGradient(hx, hy, 2, hx, hy, cs * 0.9);
    hg.addColorStop(0, "rgba(255,190,90," + (0.5 * glow) + ")"); hg.addColorStop(1, "rgba(255,190,90,0)");
    ctx.fillStyle = hg; ctx.fillRect(hx - cs, hy - cs, cs * 2, cs * 2);
    const dw = cs * 0.46, dh = cs * 0.56;
    ctx.fillStyle = "#6b3f24"; roundRect(hx - dw / 2, hy - dh / 2, dw, dh, 4); ctx.fill();
    const open = arriveFx ? Math.min(1, arriveFx.t * 3) : 0;
    ctx.fillStyle = "#ffd98a"; ctx.fillRect(hx - dw / 2 + 3, hy - dh / 2 + 3, (dw - 6) * (0.15 + 0.85 * open), dh - 6);
    ctx.fillStyle = "#ffcf6b"; ctx.textBaseline = "bottom";
    ctx.fillText("Nhà bé Út", hx, oy - 8);
    // cục pin trên lối
    if (lv.pickup >= 0 && !s.pickupTaken) {
      const px = cx(lv.pickup), py = cy(lv.pickup) + (reduce ? 0 : Math.sin(time * 3) * 2);
      const on = s.lit[lv.pickup] > 0;
      ctx.globalAlpha = on ? 1 : 0.45;
      ctx.fillStyle = "#1e3a1a"; roundRect(px - cs * 0.16, py - cs * 0.22, cs * 0.32, cs * 0.44, 3); ctx.fill();
      ctx.fillStyle = "#8fe36a"; ctx.fillRect(px - cs * 0.12, py - cs * 0.06, cs * 0.24, cs * 0.24);
      ctx.fillRect(px - cs * 0.06, py - cs * 0.27, cs * 0.12, cs * 0.05);
      ctx.fillStyle = "#0b1a08"; ctx.font = "900 " + Math.round(cs * 0.22) + "px system-ui"; ctx.textBaseline = "middle";
      ctx.fillText("+", px, py + cs * 0.06);
      ctx.globalAlpha = 1;
    }
  }

  function drawWindows() {
    const lv = s.lv;
    lv.windows.forEach((k, i) => {
      const x = cx(k), y = cy(k), w = cs * 0.5, h = cs * 0.42;
      const g = s.gauge[i], woke = s.woken[i];
      ctx.fillStyle = "#2a2232"; roundRect(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, 4); ctx.fill();
      if (woke) {
        ctx.fillStyle = "#ffd36b";
        ctx.fillRect(x - w / 2, y - h / 2, w, h);
        // hàng xóm ló đầu
        ctx.fillStyle = "#3b2a22";
        ctx.beginPath(); ctx.arc(x, y + h * 0.15, h * 0.28, Math.PI, 0); ctx.fill();
        ctx.fillRect(x - h * 0.28, y + h * 0.15, h * 0.56, h * 0.35);
        ctx.fillStyle = "#d9442e"; ctx.font = "900 " + Math.round(cs * 0.3) + "px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("!", x + w * 0.62, y - h * 0.55);
      } else {
        // kính tối, ấm dần theo vòng thức
        const r = Math.round(29 + (240 - 29) * g), gg = Math.round(42 + (160 - 42) * g), b = Math.round(74 + (64 - 74) * g);
        ctx.fillStyle = "rgb(" + r + "," + gg + "," + b + ")";
        ctx.fillRect(x - w / 2, y - h / 2, w, h);
        ctx.strokeStyle = "rgba(0,0,0,.45)"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x, y - h / 2); ctx.lineTo(x, y + h / 2); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.stroke();
        // chữ zZ bay lên: dấu hiệu bằng hình, không chỉ bằng màu
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        const ph = reduce ? 0.3 : (time * 0.6 + i * 0.37) % 1;
        ctx.globalAlpha = g > 0 ? 0.5 : 0.85 * (1 - ph * 0.6);
        ctx.fillStyle = "#cfd8ff";
        ctx.font = "800 " + Math.round(cs * 0.2) + "px system-ui";
        ctx.fillText("z", x + w * 0.45, y - h * 0.6 - ph * cs * 0.15);
        ctx.font = "800 " + Math.round(cs * 0.15) + "px system-ui";
        ctx.fillText("z", x + w * 0.7, y - h * 0.9 - ph * cs * 0.2);
        ctx.globalAlpha = 1;
        if (g > 0) {
          // vòng thức: đầy là hàng xóm dậy
          const shakeX = reduce ? 0 : Math.sin(time * 40) * g * 1.5;
          ctx.strokeStyle = "rgba(0,0,0,.5)"; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(x + shakeX, y, cs * 0.38, 0, 6.283); ctx.stroke();
          ctx.strokeStyle = "#ff8a5a"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(x + shakeX, y, cs * 0.38, -Math.PI / 2, -Math.PI / 2 + g * 6.283); ctx.stroke();
        }
      }
    });
  }

  function drawLamps() {
    const lv = s.lv;
    lv.lamps.forEach((k, i) => {
      const x = cx(k), y = cy(k), d = s.dirs[i], on = d >= 0, r = cs * 0.17;
      // giá đèn gắn tường
      ctx.fillStyle = "#1c1a26"; roundRect(x - cs * 0.3, y - cs * 0.3, cs * 0.6, cs * 0.6, 8); ctx.fill();
      // các hướng dùng được: vạch mờ
      for (const u of lv.useful[i]) {
        const [dx, dy] = G.DIRS[u];
        ctx.fillStyle = u === d ? "#ffe3a3" : "rgba(255,240,210,.32)";
        const tx = x + dx * cs * 0.36, ty = y + dy * cs * 0.36;
        ctx.beginPath();
        ctx.moveTo(tx + dx * cs * 0.08, ty + dy * cs * 0.08);
        ctx.lineTo(tx - dy * cs * 0.07, ty + dx * cs * 0.07);
        ctx.lineTo(tx + dy * cs * 0.07, ty - dx * cs * 0.07);
        ctx.closePath(); ctx.fill();
      }
      if (on) {
        const g = ctx.createRadialGradient(x, y, 1, x, y, cs * 0.5);
        g.addColorStop(0, "rgba(255,240,190,.75)"); g.addColorStop(1, "rgba(255,200,100,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, cs * 0.5, 0, 6.283); ctx.fill();
      }
      ctx.fillStyle = on ? "#fff4c8" : "#5f5a48";
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
      ctx.strokeStyle = on ? "#ffcf6b" : "#8a8470"; ctx.lineWidth = 2;
      ctx.stroke();
      // số đèn cho bàn phím
      ctx.fillStyle = on ? "#3a2408" : "#e8e2cf";
      ctx.font = "800 " + Math.max(10, Math.round(cs * 0.2)) + "px system-ui,sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), x, y + 0.5);
      if (running && i === sel && keyboardUsed) {
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
        roundRect(x - cs * 0.34, y - cs * 0.34, cs * 0.68, cs * 0.68, 9); ctx.stroke();
      }
    });
  }

  function drawWalker() {
    const w = s.walker;
    const p = walkerPos();
    let x = p.x, y = p.y;
    const sc = cs / 60;
    const moving = w.moving && (s.phase === "walk");
    const swing = moving && !reduce ? Math.sin(time * 16) : 0;
    const face = Math.abs(p.dx) > Math.abs(p.dy) ? Math.sign(p.dx) : 0;
    ctx.save();
    ctx.translate(x, y + (moving && !reduce ? -Math.abs(swing) * 1.5 * sc : 0));
    if (stumbleFx > 0 && !reduce) ctx.rotate(Math.sin(stumbleFx * 18) * 0.35 * stumbleFx);
    if (s.phase === "home" && arriveFx) { const k = Math.min(1, arriveFx.t * 2.5); ctx.globalAlpha = 1 - k; ctx.scale(1 - 0.4 * k, 1 - 0.4 * k); }
    ctx.scale(sc, sc);
    // bóng
    ctx.fillStyle = "rgba(0,0,0,.35)";
    ctx.beginPath(); ctx.ellipse(0, 16, 11, 4, 0, 0, 6.283); ctx.fill();
    // chân
    ctx.strokeStyle = "#2b2f55"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(-4 + swing * 3, 15); ctx.moveTo(4, 6); ctx.lineTo(4 - swing * 3, 15); ctx.stroke();
    // cặp sách
    ctx.fillStyle = "#e0702e";
    roundRect(-9 - face * 3, -9, 18, 15, 4); ctx.fill();
    // áo đồng phục
    ctx.fillStyle = "#f4f1ea";
    roundRect(-7, -8, 14, 15, 5); ctx.fill();
    ctx.fillStyle = "#2b5fa8"; ctx.fillRect(-7, 3, 14, 4);
    // đầu
    ctx.fillStyle = "#f1c48d";
    ctx.beginPath(); ctx.arc(face * 1.5, -15, 8, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#1d1410";
    ctx.beginPath(); ctx.arc(face * 1.5, -17, 8.3, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    ctx.fillStyle = "#1d1410";
    if (face >= 0) { ctx.beginPath(); ctx.arc(2.6 + face * 2, -14, 1.3, 0, 6.283); ctx.fill(); }
    if (face <= 0) { ctx.beginPath(); ctx.arc(-2.6 + face * 2, -14, 1.3, 0, 6.283); ctx.fill(); }
    ctx.restore();
    ctx.globalAlpha = 1;
    // bé đang sợ: dấu ? và vòng sợ đầy dần
    if (!w.moving && w.hes > 0 && s.phase === "walk") {
      const bx = x + cs * 0.32, by = y - cs * 0.55, br = Math.max(9, cs * 0.17);
      ctx.fillStyle = "rgba(255,248,230,.95)";
      ctx.beginPath(); ctx.arc(bx, by, br, 0, 6.283); ctx.fill();
      ctx.strokeStyle = "#ff7a66"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bx, by, br + 2, -Math.PI / 2, -Math.PI / 2 + w.hes * 6.283); ctx.stroke();
      ctx.fillStyle = "#3a1208"; ctx.font = "900 " + Math.round(br * 1.3) + "px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("?", bx, by + 1);
    }
  }

  function drawFx(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      if (p.life >= p.max) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = 1 - p.life / p.max;
      if (p.kind === "foot") {
        ctx.fillStyle = "rgba(" + p.color + "," + (0.35 * a) + ")";
        ctx.beginPath(); ctx.ellipse(p.x - p.size, p.y, p.size * 0.6, p.size, 0, 0, 6.283); ctx.ellipse(p.x + p.size, p.y - p.size * 0.6, p.size * 0.6, p.size, 0, 0, 6.283); ctx.fill();
      } else if (p.kind === "mote") {
        ctx.fillStyle = "rgba(" + p.color + "," + (0.7 * Math.sin(a * Math.PI)) + ")";
        ctx.fillRect(p.x, p.y, p.size, p.size);
      } else {
        ctx.fillStyle = "rgba(" + p.color + "," + a + ")";
        const sz = p.kind === "spark" ? p.size * (0.6 + a) : p.size;
        ctx.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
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
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(10,8,24,.85)";
      ctx.strokeText(f.text, f.x, f.y - k * 34);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - k * 34);
    }
    ctx.globalAlpha = 1;
  }

  function drawStar(x, y, r, fill) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      i ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = fill ? "#ffd23f" : "rgba(255,255,255,.15)"; ctx.fill();
    ctx.strokeStyle = fill ? "#fff3c4" : "rgba(255,255,255,.4)"; ctx.lineWidth = 2; ctx.stroke();
  }

  function drawOverlayText(dt) {
    if (arriveFx) {
      arriveFx.t += dt;
      const r = Math.max(12, cs * 0.28);
      for (let i = 0; i < 3; i++) {
        const k = Math.min(1, Math.max(0, (arriveFx.t - i * 0.15) * 5));
        if (k <= 0) continue;
        const pop = reduce ? 1 : k < 1 ? k * 1.25 : 1;
        drawStar(W / 2 + (i - 1) * r * 2.4, H * 0.42, r * pop, i < arriveFx.stars);
      }
      ctx.font = "800 " + Math.round(Math.max(16, cs * 0.34)) + "px system-ui,sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 5; ctx.strokeStyle = "rgba(10,8,24,.85)";
      const msg = arriveFx.stars === 3 ? "Về tới nhà, cả hẻm vẫn ngủ ngon!" : "Về tới nhà!";
      ctx.strokeText(msg, W / 2, H * 0.42 + r * 1.9);
      ctx.fillStyle = "#fff1c4"; ctx.fillText(msg, W / 2, H * 0.42 + r * 1.9);
    }
    if (banner && !arriveFx) {
      banner.t += dt;
      const a = banner.t < 1.1 ? 1 : Math.max(0, 1 - (banner.t - 1.1) * 2);
      if (a > 0) {
        ctx.globalAlpha = a;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "800 " + Math.round(Math.max(22, cs * 0.5)) + "px system-ui,sans-serif";
        ctx.lineWidth = 6; ctx.strokeStyle = "rgba(10,8,24,.85)";
        ctx.strokeText(banner.text, W / 2, H * 0.45);
        ctx.fillStyle = "#ffcf6b"; ctx.fillText(banner.text, W / 2, H * 0.45);
        ctx.font = "700 14px system-ui,sans-serif";
        ctx.strokeText(banner.sub, W / 2, H * 0.45 + 28);
        ctx.fillStyle = "#e4def2"; ctx.fillText(banner.sub, W / 2, H * 0.45 + 28);
        ctx.globalAlpha = 1;
      } else banner = null;
    }
  }

  // ---------- Vòng lặp ----------
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000 || 0));
    last = now;
    time += dt;
    if (s && running && !s.over) {
      const before = s.phase;
      G.update(s, dt);
      if (before === "home" && s.phase !== "home") arriveFx = null;
      handleEvents();
    } else if (s && demo) demoTick(dt);
    if (stumbleFx > 0) stumbleFx = Math.max(0, stumbleFx - dt);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      shake = Math.max(0, shake - dt * 30);
    }
    drawSky();
    if (s) {
      drawCells();
      drawLight();
      drawPath();
      drawWindows();
      drawLamps();
      drawWalker();
    }
    drawFx(dt);
    if (fadeIn > 0) {
      ctx.fillStyle = "rgba(6,8,20," + fadeIn + ")";
      ctx.fillRect(0, 0, W, H);
      fadeIn = Math.max(0, fadeIn - dt * (reduce ? 6 : 2.5));
    }
    drawOverlayText(dt);
    if (flash > 0) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "rgba(" + flashColor + "," + flash + ")";
      ctx.fillRect(0, 0, W, H);
      flash = Math.max(0, flash - dt * 1.2);
    }
    if (hudDirty || (s && running)) updateBattery();
    requestAnimationFrame(frame);
  }

  // Màn mở đầu: một con hẻm mẫu tự lên đèn phía sau thẻ luật chơi.
  let demoT = 0;
  function demoTick(dt) {
    demoT += dt;
    if (demoT < 1.2) return;
    demoT = 0;
    const i = Math.floor(Math.random() * s.dirs.length);
    G.turn(s, i);
    s.events.length = 0;
  }

  // ---------- Thao tác ----------
  let keyboardUsed = false;
  function lampNear(x, y) {
    if (!s) return -1;
    let best = -1, bd = cs * 0.78;
    s.lv.lamps.forEach((k, i) => { const d = Math.hypot(x - cx(k), y - cy(k)); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function pos(e) { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  canvas.addEventListener("pointerdown", (e) => {
    if (e.preventDefault) e.preventDefault();
    if (!running || !s || s.over) return;
    if (s.phase === "home") { G.skip(s); return; }
    const p = pos(e);
    down = { x: p.x, y: p.y, lamp: lampNear(p.x, p.y), id: e.pointerId };
    try { if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId); } catch (err) { /* bỏ qua */ }
    keyboardUsed = false;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!down || !running || !s || s.over) { down = null; return; }
    const p = pos(e), d0 = down;
    down = null;
    if (d0.lamp < 0) return;
    sel = d0.lamp;
    const dx = p.x - d0.x, dy = p.y - d0.y;
    if (Math.hypot(dx, dy) > cs * 0.35) {
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
      G.aim(s, d0.lamp, dir);
    } else G.turn(s, d0.lamp);
    handleEvents();
  });
  canvas.addEventListener("pointercancel", () => { down = null; });

  const ARROWS = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };
  document.addEventListener("keydown", (e) => {
    if (!running || !s) {
      if ((e.key === "Enter" || e.key === " ") && !$("title").hidden) { e.preventDefault(); start(); }
      return;
    }
    const n = parseInt(e.key, 10);
    keyboardUsed = true;
    if (n >= 1 && n <= 9) { if (n - 1 < s.dirs.length) { sel = n - 1; G.turn(s, sel); } }
    else if (e.key in ARROWS) { e.preventDefault(); G.aim(s, sel, ARROWS[e.key]); }
    else if (e.key === "0" || e.key === "x" || e.key === "X") G.off(s, sel);
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); G.skip(s); }
    handleEvents();
  });

  // ---------- HUD và màn hình ----------
  let hudDirty = true;
  function updateBattery() {
    if (!s) return;
    const b = Math.max(0, Math.round(s.battery));
    const el = $("battery");
    $("battery-fill").style.width = Math.max(0, Math.min(90, s.battery * 0.9)) + "%";
    if ($("battery-text").textContent !== String(b)) {
      $("battery-text").textContent = String(b);
      el.setAttribute("aria-label", "Pin " + b + "%");
    }
    const low = s.battery < G.LOW;
    if (el.className !== (low ? "battery low" : "battery")) el.className = low ? "battery low" : "battery";
    hudDirty = false;
  }
  function updateHud() {
    if (!s || demo) return;
    $("score").textContent = s.score;
    $("best").textContent = Math.max(best, s.score);
    const h = $("lives");
    let html = "";
    for (let i = 0; i < G.MAX_LIVES; i++) html += '<i class="' + (i < s.lives ? "on" : "") + '">♥</i>';
    if (h.innerHTML !== html) h.innerHTML = html;
    h.setAttribute("aria-label", "Còn " + s.lives + " lượt");
    const on = G.lampsOn(s);
    $("level").textContent = "Hẻm " + (s.n + 1) + " · " + clock(s.n) + " · " + (on ? on + " đèn đang bật" : "đèn tắt")
      + (s.streak > 0 ? " · Chuỗi ba sao x" + Math.min(4, s.streak) : "");
    hudDirty = true;
  }

  function readBest() { try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; } }
  function saveBest(v) { try { localStorage.setItem(BEST_KEY, String(v)); } catch (e) { /* bỏ qua */ } }

  function resetFx() {
    parts.length = 0; floats.length = 0;
    shake = 0; flash = 0; arriveFx = null; banner = null; stumbleFx = 0; down = null;
  }

  function startDemo() {
    demo = true;
    s = G.newGame(20261215);
    s.events.length = 0;
    layout();
    G.turn(s, 0); s.events.length = 0;
  }

  function start() {
    demo = false;
    resetFx();
    s = G.newGame();
    $("title").hidden = true; $("over").hidden = true;
    running = true;
    last = performance.now();
    handleEvents();
  }

  const REASONS = { battery: "HẾT PIN RỒI", stumble: "BÉ VẤP LẦN THỨ BA", wake: "HÀNG XÓM THỨC DẬY LẦN THỨ BA" };
  function gameOver() {
    if (!s || !s.over || demo) return;
    running = false;
    const isBest = s.score > best;
    if (isBest) { best = s.score; saveBest(best); }
    $("over-reason").textContent = REASONS[s.reason] || "HẾT ĐÊM";
    $("over-score").textContent = s.score;
    $("over-stats").textContent = "Về được " + s.alleys + " hẻm · " + s.stars + " sao · " + s.perfect + " hẻm ba sao · chuỗi dài nhất " + s.bestStreak;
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
    $("mute").textContent = muted ? "Bật âm" : "Tắt âm";
    $("mute").setAttribute("aria-pressed", String(muted));
  });
  // Rời tab thì cả hẻm tạm dừng, pin không hao.
  const resume = { need: false };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && running) { running = false; resume.need = true; }
    else if (!document.hidden && resume.need) { resume.need = false; running = !!(s && !s.over && !demo); last = performance.now(); }
  });
  window.addEventListener("resize", resize);

  // Cho test-ui.js đọc trạng thái và toạ độ ô (chỉ đọc, không đổi luật).
  window.HemDenUI = { state: () => s, at: (k) => ({ x: cx(k), y: cy(k) }), cell: () => cs };

  $("best").textContent = best;
  startDemo();
  resize();
  requestAnimationFrame((t) => { last = t; frame(t); });
})();

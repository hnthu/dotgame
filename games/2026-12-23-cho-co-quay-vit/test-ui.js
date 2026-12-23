"use strict";
// Chạy giao diện trong DOM giả lập, bấm vuốt bằng sự kiện thật: node test-ui.js
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const html = read("index.html"), src = read("ui.js"), css = read("style.css");

// ---------- 0. Trang tĩnh ----------
assert.match(html, /<title>Chó Cỏ Quây Vịt<\/title>/); assert.match(html, /<meta name="dotgame:tag" content="Quây vòng, ăn hay thôi">/); assert.match(html, /<meta name="description" content="Kéo dây khoanh vòng[^"]{60,}">/); assert.match(html, /href="\.\.\/\.\.\/"[^>]*>← Dotgame</);
for (const f of ["style.css", "game.js", "ui.js"]) assert.ok(html.includes(f + "?v="), f + " có số phiên bản");
assert.ok(!/https?:\/\/|\/\/[a-z0-9-]+\.[a-z]{2,}|fetch\(|XMLHttpRequest|@import|url\(/i.test(html + src + read("game.js") + css), "không gọi mạng");
assert.ok(!/shadowBlur|\.filter\s*=/.test(src), "không dùng bóng mờ và bộ lọc, máy yếu vẽ không nổi");
assert.match(html, /<canvas id="stage" role="img"[^>]*aria-label=/); assert.ok(!/aria-pressed/.test(html + src + css), "nút đổi nhãn thì không kèm trạng thái nhấn, kẻo đọc thành \"Bật âm, đã nhấn\"");
assert.match(css, /\.icon\{width:40px/); assert.match(css, /\.hud\{[^}]*min-height:44px/); assert.match(css, /@media \(max-height:540px\) and \(orientation:portrait\)\{[^@]*\.stats\{display:none\}[^@]*\.primary\{position:sticky/, "màn thấp: nút chơi lại luôn thấy được");
for (const m of css.matchAll(/font(?:-size)?:[^;}]*?(\d+(?:\.\d+)?)px/g)) assert.ok(+m[1] >= 14 || +m[1] === 0, "chữ trên trang từ 14 px: " + m[0]);

// ---------- Ngữ cảnh 2D giả: bắt số lỗi, bán kính âm, độ mờ sai, chữ quá nhỏ ----------
let draws = 0, texts = [], minFont = 99, inks = [];
function fakeCtx(c) {
  const t = { font: "10px x" }, grad = { addColorStop(o, k) { assert.ok(o >= 0 && o <= 1); assert.ok(!/NaN|undefined/.test(k), "màu lỗi " + k); } };
  return new Proxy(t, {
    get(_, k) {
      if (k in t) return t[k]; if (k === "canvas") return c; if (k === "measureText") return (s) => ({ width: [...s].length * parseFloat(/([\d.]+)px/.exec(t.font)[1]) * 0.58 });
      if (/^create.*Gradient$/.test(k)) return (...a) => { for (const v of a) assert.ok(Number.isFinite(v)); return grad; };
      return (...a) => { draws++; for (const v of a) if (typeof v === "number") assert.ok(Number.isFinite(v), "lệnh " + String(k) + " nhận số lỗi"); if (k === "arc") assert.ok(a[2] >= 0, "bán kính âm"); if (k === "ellipse") assert.ok(a[2] >= 0 && a[3] >= 0, "bán kính âm"); if (k === "drawImage") assert.ok(a[0] && a[0].width > 0 && a[0].height > 0, "ảnh rỗng"); if (k === "fillText") { texts.push(a[0]); inks.push([a[0], t.fillStyle]); if (box.window.QuayVitUI && c.id === "stage") minFont = Math.min(minFont, parseFloat(/([\d.]+)px/.exec(t.font)[1]) * box.window.QuayVitUI.view().s); } };
    },
    set(_, k, v) { if (typeof v === "number") assert.ok(Number.isFinite(v), "gán " + String(k) + " số lỗi"); if (typeof v === "string") assert.ok(!/NaN|undefined/.test(v), String(k) + " = " + v); if (k === "globalAlpha") assert.ok(v >= 0 && v <= 1.0001, "độ mờ " + v); t[k] = v; return true; },
  });
}
const view = { w: 360, h: 546, left: 0, top: 44, pl: 0, pr: 0 }, L = {}, store = {}, KEY = "dotgame:cho-co-quay-vit:";
function el(id) {
  const e = { id, hidden: id === "over", textContent: "", className: "", width: 0, height: 0, disabled: false, _l: {}, attrs: {}, style: { setProperty() {} }, captured: null,
    addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f); }, fire(t, o) { const ev = Object.assign({ preventDefault() { ev.stopped = true; }, currentTarget: e }, o); for (const f of this._l[t] || []) f(ev); return ev; },
    click() { if (!this.disabled) this.fire("click", { detail: 1 }); }, setAttribute(k, v) { this.attrs[k] = v; }, focus() {}, blur() {}, setPointerCapture(p) { this.captured = p; }, getBoundingClientRect() { return { left: view.left, top: view.top, width: view.w, height: view.h }; } };
  const g = fakeCtx(e); e.getContext = () => g; return e;
}
const els = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map((m) => [m[1], el(m[1])]));
let raf = [], now = 0, today = [2026, 11, 23, 9], seedAt = 1000;
class FakeDate extends Date { constructor(...a) { super(...(a.length ? a : today)); } static now() { return seedAt; } }
const made = []; // các tờ vẽ sẵn
const document = { hidden: false, body: el("body"), getElementById: (id) => { assert.ok(els[id], "thiếu #" + id); return els[id]; }, createElement: () => { const c = el("tờ nháp"); made.push(c); return c; }, addEventListener(t, f) { (L[t] = L[t] || []).push(f); } };
// Dàn âm thanh giả: ghi lại lỗi (vì ui.js nuốt lỗi âm thanh để game vẫn chạy) và đếm số tiếng cùng lúc.
const sound = { bad: [], live: [], played: 0, peak: 0, resumes: 0 }; let gesture = false; // gesture: trình duyệt có cho mở tiếng lúc này không
const param = () => { const chk = (v, t, exp) => { if (!Number.isFinite(v) || !Number.isFinite(t) || t < 0 || (exp && v <= 0)) sound.bad.push("tham số " + v + " @ " + t); }; return { value: 1, setValueAtTime(v, t) { chk(v, t); }, exponentialRampToValueAtTime(v, t) { chk(v, t, true); }, linearRampToValueAtTime(v, t) { chk(v, t); } }; };
class AudioContext {
  constructor() { this.state = gesture ? "running" : "suspended"; sound.ctx = this; this.sampleRate = 8000; this.destination = {}; } get currentTime() { return now / 1000; } resume() { sound.resumes++; if (gesture) this.state = "running"; return { catch() {} }; } suspend() { this.state = "suspended"; }
  node(o) { return Object.assign({ connect(n) { if (!n) sound.bad.push("nối vào hư không"); return n; } }, o); } createGain() { return this.node({ gain: param() }); } createBiquadFilter() { return this.node({ frequency: param(), Q: param() }); } createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; }
  source(o) { const s = this.node(Object.assign({ onended: null, start: (at) => { sound.played++; s.at = at; }, stop: (at) => { if (!(at > s.at)) sound.bad.push("dừng trước khi kêu"); s.end = at; sound.live.push(s); sound.peak = Math.max(sound.peak, sound.live.length); } }, o)); return s; }
  createOscillator() { return this.source({ frequency: param() }); } createBufferSource() { return this.source({ buffer: null }); }
}
const window = { AudioContext, devicePixelRatio: 3, matchMedia: () => ({ matches: false }), addEventListener(t, f) { (L["w" + t] = L["w" + t] || []).push(f); }, getComputedStyle: () => ({ paddingLeft: view.pl + "px", paddingRight: view.pr + "px" }) };
const box = { window, document, console, Date: FakeDate, performance: { now: () => now }, requestAnimationFrame: (f) => raf.push(f), localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } } };
vm.createContext(box); vm.runInContext(read("game.js"), box); vm.runInContext(src, box);
const UI = window.QuayVitUI, C = window.QuayVit.C, G = () => UI.state(), st = els.stage; let maxP = 0, maxR = 0;
function tick(ms = 1000 / 60) { now += ms; for (const s of sound.live.filter((q) => q.end <= now / 1000)) s.onended(); sound.live = sound.live.filter((q) => q.end > now / 1000); const q = raf; raf = []; for (const f of q) f(now); maxP = Math.max(maxP, UI.particles()); maxR = Math.max(maxR, UI.rings()); overlap(); }
// Các ô chữ trong cùng một khung hình không đè lên nhau.
function overlap() { const B = UI.boxes(); for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (Math.abs(B[i].x - B[j].x) < (B[i].w + B[j].w) / 2 - 1 && Math.abs(B[i].y - B[j].y) < (B[i].h + B[j].h) / 2 - 1) { over++; break; } frames++; }
let over = 0, frames = 0;
const run = (s, f) => { for (let i = 0; i < s * 60; i++) { if (f && f()) return true; tick(); } return false; };
const at = (x, y) => { const v = UI.view(); return { clientX: view.left + v.ox + x * v.s, clientY: view.top + v.oy + y * v.s }; };
const down = (x, y, id = 1, o) => st.fire("pointerdown", Object.assign({ pointerId: id, button: 0 }, at(x, y), o)), move = (x, y, id = 1, o) => st.fire("pointermove", Object.assign({ pointerId: id }, at(x, y), o)), up = (id = 1, t = "pointerup") => st.fire(t, { pointerId: id });
const doc = (t, o) => { const ev = Object.assign({ preventDefault() { ev.stopped = true; } }, o); for (const f of L[t] || []) f(ev); return ev; }, key = (k, o) => doc("keydown", Object.assign({ key: k }, o)), keyUp = (k) => doc("keyup", { key: k });
const circle = (x, y, r, id = 1, tot = 6.6) => { for (let a = 0.12; a <= tot; a += 0.12) { move(x + Math.cos(a) * r, y + Math.sin(a) * r, id); tick(); } };
const rest = () => { G().geese.length = 0; G().C.GOOSE_AT = []; };

// ---------- 1. Màn chờ: chưa tính giờ, chạm phát đầu là vào chơi và là nét vẽ luôn ----------
run(3); assert.equal(UI.mode(), "ready"); assert.equal(G().t, 0, "chưa chạm thì mặt trời đứng yên"); assert.equal(els.pause.disabled, true); assert.equal(els.motion.hidden, false); assert.ok(texts.includes("Khoanh một vòng quanh bầy vịt")); assert.ok(!texts.some((t) => /Bàn phím/.test(t)), "máy chỉ có cảm ứng thì không nhắc bàn phím"); assert.equal(st.width, 720, "độ nét tối đa 2");
{ const e = down(236, 216); assert.ok(e.stopped); assert.equal(UI.mode(), "play"); assert.equal(st.captured, 1, "giữ ngón tay kể cả khi ra ngoài khung"); assert.equal(els.motion.hidden, true); assert.equal(els.pause.disabled, false); assert.ok(UI.finger()); rest(); }
circle(180, 216, 56); run(0.5, () => G().stat.loops); assert.equal(sound.ctx.state, "suspended"); assert.equal(sound.played, 0, "tiếng chưa được mở thì bỏ, không xếp hàng để rồi kêu dồn"); assert.equal(G().stat.loops, 1, "nét đầu tiên khép thành vòng"); assert.equal(G().base, 150); assert.equal(UI.toast(), "Quây tiếp lên ×2, nhấc tay là về chuồng"); const said = now; assert.equal(els.toast.textContent, UI.toast(), "người dùng trình đọc màn hình cũng nghe được");
run(0.6); assert.equal(UI.tower(), 5); assert.equal(G().score, 0, "còn giữ tay thì chưa gom"); gesture = true; up(); assert.equal(sound.ctx.state, "running", "nhấc tay là mở được tiếng"); run(0.1); assert.equal(G().score, 150, "nhấc tay là gom"); while (now - said < 2600) tick(); assert.equal(UI.toast(), "Quây tiếp lên ×2, nhấc tay là về chuồng", "người mới: câu dạy luật đứng 2,8 giây"); run(0.4); assert.equal(UI.toast(), ""); assert.equal(els.score.textContent, "150"); assert.equal(UI.home(), 5); assert.ok(texts.includes("5"), "bảng số ở chuồng đếm vịt");

// ---------- 2. Vẽ gộp nhiều điểm, ngón thứ hai, huỷ chạm, chạm suông ----------
const fresh = () => { const g = G(); g.ducks.length = 0; g.flocks.length = 0; g.spawnT = 1e9; g.goldT = g.escT = 1e9; g.t = 10; g.end = 90; g.geese.length = 0; return g; };
const flock = (g, n, x, y) => { const f = g.flock(n, x, y, true); g.t = Math.min(g.t, 4); for (const d of g.ducks) d.in = true; return f; };
{ // một sự kiện mang cả vòng tròn trong getCoalescedEvents
  const g = fresh(); flock(g, 4, 180, 216); const pts = []; for (let a = 0; a < 6.6; a += 0.1) pts.push(at(180 + Math.cos(a) * 52, 216 + Math.sin(a) * 52)); const n = g.stat.loops; down(232, 216); st.fire("pointermove", Object.assign({ pointerId: 1, getCoalescedEvents: () => pts }, pts.at(-1))); up(); assert.ok(run(1.5, () => g.stat.loops > n), "vẽ nhanh gộp điểm vẫn ra đủ vòng"); run(1.2); assert.equal(g.stat.banks, 2); }
{ // ngón thứ hai bị bỏ qua cho tới khi ngón đầu nhấc
  const g = fresh(); flock(g, 4, 180, 216); down(232, 216); down(40, 40, 2); move(60, 60, 2); circle(180, 216, 52); up(2); run(0.4); assert.ok(G().base > 0, "ngón thứ hai nhấc lên không làm gom"); assert.equal(UI.finger() !== null, true); up(1); run(1); assert.equal(g.base, 0); }
for (const t of ["pointercancel", "lostpointercapture"]) { const g = fresh(); flock(g, 4, 180, 216); const b = g.stat.banks, s = g.score; down(232, 216); circle(180, 216, 52); run(0.4); assert.ok(g.base > 0); up(1, t); assert.equal(UI.finger(), null, t + " cũng là nhấc tay"); up(1); up(1, "lostpointercapture"); run(1); assert.equal(g.stat.banks, b + 1, t + ": có cuộc gọi tới thì gom đúng một lần"); assert.equal(g.score, s + 100); }
{ const g = fresh(); down(60, 400); up(); run(0.8); assert.equal(g.state, "idle"); assert.ok(Math.hypot(g.dog.x - 60, g.dog.y - 400) < 2, "chạm suông thì chó chạy lại"); assert.equal(G().stat.busts, 0); down(100, 100, 1, { button: 2 }); assert.equal(UI.finger(), null, "chuột phải không tính"); }
{ const g = fresh(); down(300, 300); run(0.3); st.fire("pointermove", { pointerId: 1, clientX: -500, clientY: 9999 }); run(0.8); assert.ok(g.dog.x >= 5.9 && g.dog.y <= g.H - 5.9, "kéo ra ngoài thì trượt theo mép"); up(); run(1); }

for (const t of ["touchend", "click"]) { const n = sound.resumes; sound.ctx.state = "suspended"; doc(t); assert.equal(sound.resumes, n + 1, t + " cũng mở tiếng"); }
{ // vòng quá to: dây hết cỡ thì nói, một lần trong 10 giây
  const g = fresh(), n = g.stat.loops; down(345, 216); circle(180, 216, 165, 1, 7.4); run(0.5); assert.equal(g.stat.loops, n); assert.equal(els.toast.textContent, "Dây hết cỡ rồi, quây nhỏ lại!"); up(); run(1.2); }
{ // nhiều vòng liền tay: chỉ một chữ "n con" tại một lúc
  const g = fresh(); down(232, 216); for (let k = 0; k < 3; k++) { flock(g, 3, 180, 216); for (let a = 0.24; a <= 6.8; a += 0.24) { move(180 + Math.cos(a) * 40, 216 + Math.sin(a) * 40); tick(); assert.ok(UI.pops().filter((t) => / con$/.test(t)).length <= 1, "hai chữ con một lúc"); } } assert.ok(g.stat.loops > 3); up(); run(1.4); }

// ---------- 3. Tạm dừng ----------
{ const g = fresh(); flock(g, 4, 180, 216); const b = g.stat.banks; down(232, 216); circle(180, 216, 52); run(0.4); assert.ok(g.base > 0); for (const f of L.wblur) f({}); assert.equal(UI.paused(), true, "mất tiêu điểm thì nghỉ"); assert.equal(UI.finger(), null); const t = g.t; texts = []; run(1); assert.equal(g.t, t, "nghỉ thì giờ đứng yên"); assert.ok(texts.includes("Nghỉ tay chút") && texts.includes("Chạm để chơi tiếp")); assert.equal(els.motion.hidden, false); assert.equal(els.pause.attrs["aria-label"], "Chơi tiếp"); assert.equal(els.toast.textContent, "Nghỉ tay chút. Chạm để chơi tiếp.", "trình đọc màn hình biết là đang nghỉ");
  down(100, 100); move(200, 200); assert.equal(UI.paused(), false, "chạm là chơi tiếp"); assert.equal(UI.finger(), null, "cú chạm đó không phải nét vẽ"); up(); run(1); assert.equal(g.stat.banks, b + 1, "tháp đang cõng được gom, không mất"); }
{ document.hidden = true; doc("visibilitychange"); assert.equal(UI.paused(), true, "rời tab thì nghỉ"); document.hidden = false; doc("visibilitychange"); assert.equal(UI.paused(), true, "quay lại thì chờ người chơi"); key("p"); assert.equal(UI.paused(), false); key("Escape"); assert.equal(UI.paused(), true); key(" "); assert.equal(UI.paused(), false, "phím cách chơi tiếp"); assert.ok(!(G().kb && G().kb.rope), "mà không thả dây"); keyUp(" "); els.pause.click(); assert.equal(UI.paused(), true); els.pause.click(); assert.equal(UI.paused(), false); }

// ---------- 4. Tắt âm, giảm chuyển động, lưu lại ----------
els.mute.click(); assert.equal(els.mute.attrs["aria-label"], "Bật âm"); assert.equal(els.mute.attrs["data-off"], "1"); assert.equal(store[KEY + "mute"], "1"); key("m"); assert.equal(els.mute.attrs["aria-label"], "Tắt âm"); assert.equal(store[KEY + "mute"], "0");
els.motion.click(); assert.equal(UI.reduced(), true); assert.equal(store[KEY + "motion"], "1"); assert.equal(els.motion.textContent, "Giảm chuyển động: bật"); 

// ---------- 5. Ngỗng, đứt dây, sát nút, vùi ngỗng: chữ đúng, cả lúc giảm chuyển động lẫn bình thường ----------
const goose = (g, x, y, o) => { const q = Object.assign({ x, y, tx: x, ty: y, s: "patrol", time: 0, a: 0, rage: 0, rageAt: 9, in: true, id: ++g.id }, o); g.geese.push(q); return q; };
for (const calm of [true, false]) {
  if (UI.reduced() !== calm) els.motion.click();
  { const g = fresh(); flock(g, 5, 180, 216); down(232, 216); circle(180, 216, 54); run(0.5); g.m = 3; const q = goose(g, 60, 420, { rage: 0.99, rageAt: 1 }); for (let i = 0; i < 90 && g.state !== "dizzy"; i++) { move(180 + i % 5, 230 + i * 2); tick(); if (q.s === "tell") assert.ok(texts.includes("!")); } assert.ok(run(3, () => g.state === "dizzy"), "ngỗng lao tới cắn đứt dây"); assert.ok(UI.pops().includes("Đứt dây!")); assert.equal(UI.pops().includes("Ngỗng lao trúng dây!"), calm, "lần đứt đầu tiên trên máy này thì nói vì sao, các lần sau thôi"); assert.equal(store[KEY + "busted"], "1"); tick(); for (const b of UI.boxes()) if (/^Đứt|^Ngỗng/.test(b.s || "")) assert.ok(Math.abs(b.y - q.y) - b.h / 2 > 18 || Math.abs(b.x - q.x) > b.w / 2 + 14, "chữ không che con ngỗng cắn dây"); texts = []; tick(); tick(); assert.ok(texts.some((t) => /^−\d/.test(t)), "tiền cược rớt xuống nước"); assert.equal(UI.tower(), 0); up(); run(1.6); }
  { const g = fresh(); flock(g, 7, 180, 216); const q = goose(g, 180, 216); q.hop = 9; q.hx = q.hy = 0; down(238, 216); circle(180, 216, 60); run(0.6, () => g.stat.bury && UI.pops().length); assert.ok(UI.pops().includes("Úp sọt luôn ngỗng! +200")); goose(g, 40, 300, { s: "charge", a: 0, px: 90, py: 300, run: 60 }); up(); run(0.1); assert.ok(UI.pops().includes("Sát nút! +50"), "gom lúc ngỗng sắp tới"); run(1.6); }
  { const g = fresh(); down(232, 216); circle(180, 216, 52); run(0.4); assert.ok(UI.pops().includes("Hụt!")); up(); run(1.2); }
  { const g = fresh(); g.base = 500; g.tower = 18; g.m = 5; down(200, 200); run(0.4); for (let i = 0; i < 40; i++) { move(200 + i * 3, 200 + (i % 9) * 4); tick(); } up(); run(0.6); assert.ok(UI.pops().includes("Hết sẩy!") && UI.pops().includes("+4 giây"), "gom ×5"); run(1.4); }
}

{ // vẽ lúc chó đang choáng: thấy chấm kem ngay, dậy là chó chạy bù
  const g = fresh(); flock(g, 4, 180, 216); down(60, 60); run(0.3); g.base = 100; g.tower = 3; g.m = 1; g.bust("red", null); tick(); up(); down(232, 216); for (let a = 0.12; a <= 6.6; a += 0.2) { move(180 + Math.cos(a) * 52, 216 + Math.sin(a) * 52); tick(); } up(); assert.equal(g.state, "dizzy"); assert.ok(g.buf && g.buf.q.length > 40); const n = g.stat.loops; run(1.6); assert.equal(g.stat.loops, n + 1, "nét vẽ lúc choáng không bị vứt"); }

// ---------- 6. Bàn phím: chạy, giữ cách thả dây, nhả ra là gom ----------
{ const g = fresh(); run(0.3); g.dog.x = 180; g.dog.y = 300; key("ArrowRight"); const x = g.dog.x; run(0.4); assert.ok(g.dog.x > x + 60, "mũi tên thì chó chạy"); assert.equal(g.roped(), false); keyUp("ArrowRight"); g.dog.x = 180; g.dog.y = 270; flock(g, 5, 180, 216); const e = key(" "); assert.ok(e.stopped, "phím cách không cuộn trang"); assert.ok(key("ArrowDown").stopped); keyUp("ArrowDown"); const b = g.stat.banks; const dirs = [["d", 1, 0], ["w", 0, -1], ["a", -1, 0], ["s", 0, 1]]; let held = []; for (let i = 0; i < 200 && !g.base; i++) { const a = Math.atan2(g.dog.y - 216, g.dog.x - 180) - 0.9, qx = 180 + Math.cos(a) * 52 - g.dog.x, qy = 216 + Math.sin(a) * 52 - g.dog.y, l = Math.hypot(qx, qy); for (const [k, dx, dy] of dirs) { const on = (qx * dx + qy * dy) / l > 0.38; if (on && !held.includes(k)) { key(k); held.push(k); } if (!on && held.includes(k)) { keyUp(k); held = held.filter((h) => h !== k); } } tick(); } assert.ok(g.base > 0, "phím cũng quây được vòng"); for (const k of held) keyUp(k); keyUp(" "); run(1.2); assert.equal(g.stat.banks, b + 1, "nhả phím cách là gom"); }

// ---------- 7. Chiều về, hết giờ, thẻ kết thúc ----------
function finish(o = {}) { const g = fresh(); g.t = 47; g.end = 60; Object.assign(g.stat, o.stat); if (o.score != null) g.score = o.score; run(1.2); assert.equal(g.finale, true); assert.equal(UI.toast(), "Chiều về! Điểm nhân đôi"); if (o.hold) { g.t = g.end - 0.6; down(180, 300); run(0.2); g.base = 100; g.tower = 4; g.m = 3; } else g.t = g.end - 0.4; assert.ok(run(3, () => UI.mode() === "ending")); assert.equal(UI.finger(), null); down(180, 300); assert.equal(UI.finger(), null, "đang về chuồng thì không nhận nét vẽ"); up(); run(1.3); assert.equal(UI.mode(), "over"); assert.equal(els.over.hidden, false); return g; }
{ const n = UI.home(); const g = finish({ hold: true, score: 5000, stat: { bestBank: 4200, bestM: 3, bestLoop: 9 } });
  assert.equal(g.score, 5200, "về không kịp: ×1, chiều về nhân đôi"); assert.equal(els["over-late"].textContent, "Về không kịp, mớ vịt trên lưng chỉ tính ×1"); assert.equal(UI.home(), n + 4);
  assert.equal(els["over-stats"].textContent, (n + 4) + " con vịt · nhân cao nhất ×3 · gom to nhất 4.200 điểm"); assert.equal(els["over-trophy"].textContent, "Mẻ to nhất: 9 con"); assert.equal(els["over-rank"].textContent, "Lùa vịt cũng có nghề."); assert.equal(els["over-dare"].textContent, "Chó cỏ nhà tui quây " + (n + 4) + " con vịt, gom một phát 4.200 điểm. Dám giữ tay hơn không?"); assert.equal(els["over-best"].textContent, "Kỷ lục mới!"); assert.equal(store[KEY + "best"], "5200"); assert.equal(store[KEY + "bestBank"], "4200"); assert.equal(store[KEY + "played"], "1"); assert.equal(els.best.textContent, "5.200");
  assert.equal(els.again.disabled, true); els.again.click(); key(" "); assert.equal(UI.mode(), "over", "0,35 giây đầu bấm gì cũng chưa chơi lại"); run(0.4); assert.equal(els.again.disabled, false); key(" ", { repeat: true }); assert.equal(UI.mode(), "over", "phím giữ từ trước không tính"); down(100, 100); up(); assert.equal(UI.mode(), "over", "chạm ra ngoài thẻ không mất thẻ"); seedAt = 2000; els.again.click(); assert.equal(UI.mode(), "play"); assert.notEqual(G(), g); assert.equal(els.over.hidden, true); assert.equal(G().t, 0); tick(); assert.equal(els.score.textContent, "0"); assert.equal(UI.home(), 0); }
{ down(20, 400); up(); run(0.3); finish({ score: 4000, stat: { bestBank: 900, bestM: 2, bestLoop: 4 } }); assert.equal(els["over-near"].textContent, "Còn 1.200 điểm nữa là phá kỷ lục."); assert.equal(els["over-best"].textContent, "Kỷ lục: 5.200"); assert.equal(els["over-rank"].textContent, "Chó mới tập chăn vịt."); assert.equal(els["over-dare"].textContent, "Vịt nó cười chó cỏ nhà tui rồi. Bạn ngon thì thử coi."); assert.equal(els["over-late"].textContent, ""); assert.equal(els["over-stats"].textContent, "", "chưa đem con nào về thì khỏi khoe số 0"); run(0.5); key("Enter"); assert.equal(UI.mode(), "play", "Enter chơi lại"); keyUp("Enter"); }
{ down(20, 400); up(); run(0.3); finish({ score: 100, stat: { bestBank: 20000, bestM: 4 } }); assert.equal(els["over-rank"].textContent, "Trùm chăn vịt miền Tây."); assert.equal(els["over-near"].textContent, "Thêm một vòng nữa là lên ×5."); run(0.5); els.again.click(); }
{ down(20, 400); up(); run(0.3); finish({ score: 100, stat: { bestBank: 100, bestM: 1 } }); assert.equal(els["over-near"].textContent, "", "mới ×1 thì chưa gọi là suýt lên ×2"); run(0.5); els.again.click(); }
{ // chữ ×n trên bảng cược phải đọc được trên nền của nó, nhất là lúc ×4
  const lum = (c) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }, list = (n) => new RegExp("\\b" + n + " = \\[([^\\]]+)\\]").exec(src)[1].match(/#\w{6}/g), bg = list("STAKE"), fg = list("MCOL");
  for (let m = 1; m <= 5; m++) { const a = lum(bg[m]), b = lum(fg[m]), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); assert.ok(k >= 4.5, "×" + m + " tương phản " + k.toFixed(1)); }
  const g = fresh(); down(200, 200); run(0.3); g.base = 300; g.tower = 6; g.m = 4; inks = []; tick(); assert.ok(inks.some(([t, c]) => t === "×4" && c === fg[4])); up(); run(1.5); }

// ---------- 8. Xoay máy, đủ cỡ màn hình ----------
const size = (w, h, o = {}) => { Object.assign(view, { w, h, left: 0, top: 44, pl: 0, pr: 0 }, o); for (const f of L.wresize) f({}); tick(); };
{ down(20, 400); up(); run(0.5); const g = G(); down(100, 100); size(844, 340, { top: 0, pl: 104, pr: 60 }); assert.equal(G(), g, "xoay máy giữa ván: giữ nguyên ván cũ"); assert.equal(UI.paused(), true); assert.equal(UI.finger(), null); assert.equal(g.W, 360); const v = UI.view(); assert.ok(g.H * v.s <= 340 && v.ox >= 104, "sân cũ co lại cho vừa"); els.pause.click(); run(0.5); finish(); run(0.5); made.length = 0; els.again.click(); assert.equal(G().W, 620, "ván sau mới đổi sang sân ngang"); tick(); { const k = UI.view().s; assert.ok(made.some((c) => [2, 1.5].some((d) => Math.abs(c.width - 76 * k * d) <= 1 && Math.abs(c.height - 58 * k * d) <= 1)), "đổi sân thì tờ vẽ cái chuồng cắt lại theo tỉ lệ mới, kẻo chuồng bị xén"); } }
for (const [w, h, o] of [[360, 546], [320, 524], [390, 780], [430, 860], [768, 960], [1280, 700], [1920, 1000], [844, 340, { top: 0, pl: 104, pr: 60 }], [667, 320, { top: 0, pl: 104, pr: 60 }]]) {
  if (G().started && UI.mode() === "play") { finish(); run(0.5); } size(w, h, o); if (UI.mode() === "over") els.again.click(); const v = UI.view(), g = G(), wide = (w - view.pl - view.pr) / h > 1.15; assert.equal(g.W, wide ? 620 : 360, w + "×" + h); assert.ok(v.ox >= view.pl - 0.01 && v.ox + g.W * v.s <= w - view.pr + 0.01 && v.oy >= 0 && v.oy + g.H * v.s <= h, "sân nằm gọn: " + w + "×" + h);
  down(g.W / 2 + 56, g.H * 0.45); assert.ok(Math.hypot(UI.finger().x - g.W / 2 - 56, UI.finger().y - g.H * 0.45) < 1e-6, "ngón tay đâu nét vẽ đó"); circle(g.W / 2, g.H * 0.45, 56); run(0.6); up(); run(1); assert.ok(g.score >= 60, "mẻ đầu ở cỡ " + w + "×" + h);
}

// ---------- 9. Mũ Noel chỉ theo ngày ----------
for (const [d, on] of [[[2026, 11, 19], false], [[2026, 11, 20], true], [[2026, 11, 26, 23, 59], true], [[2026, 11, 27], false], [[2026, 10, 23], false], [[2027, 11, 24], true], [[2027, 0, 22], false]]) assert.equal(UI.hatDay(new Date(...d)), on, "mũ ngày " + d);
assert.equal(UI.hat(), true); assert.equal((src.match(/if \(hatNow\) hat\(/g) || []).length, 1, "chỉ chó đội mũ: ngỗng đỏ đầu dễ lẫn với đỏ mặt"); today = [2027, 2, 5, 9]; finish(); run(0.5); els.again.click(); assert.equal(UI.hat(), false, "qua lễ thì cất mũ"); assert.ok(!/Noel|Giáng sinh/i.test(html), "chữ trên trang không dính lễ");

// ---------- 10. Chơi bừa vài ván: không lỗi vẽ, hạt có trần, chữ không đè nhau ----------
{ let r = 7; const R = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; size(360, 546); G().C.GOOSE_AT = [1, 3, 5, 7]; let x = 180, y = 216, d = false, a = 0; over = frames = 0; for (let i = 0; i < 60 * 150 && UI.mode() === "play"; i++) { if (!d && R() < 0.15) { down(x, y); d = true; } else if (d && R() < 0.004) { up(); d = false; } if (d) { a += 0.16 + R() * 0.05; x = Math.max(5, Math.min(355, x + Math.cos(a) * 9 + (R() - 0.45) * 5)); y = Math.max(5, Math.min(475, y + Math.sin(a) * 9 + (R() - 0.48) * 5)); move(x, y); } tick(R() < 0.01 ? 90 : 1000 / 60); if (G().geese.length && R() < 0.004) G().geese[0].rage = 0.9; } assert.equal(UI.mode() !== "play", true, "ván phải kết thúc"); run(2); assert.equal(UI.mode(), "over"); assert.ok(over / frames < 0.01, "chữ đè nhau ở " + over + "/" + frames + " khung"); }
assert.ok(maxP <= UI.limits[0] && UI.limits[0] === 120 && maxR <= UI.limits[1] && UI.limits[1] === 24, "hạt không vượt trần: " + maxP + ", " + maxR);
assert.ok(minFont >= 13.95, "chữ trên sân từ 14 px, nhỏ nhất " + minFont.toFixed(2));
{ // mọi tiếng đã làm ra đều phải có chỗ gọi, không tính phần ghi chú
  const code = src.split("\n").map((l) => l.replace(/(^|\s)\/\/.*$/, "")).join("\n"), S = code.slice(code.indexOf("const sfx = {"), code.indexOf("function music("));
  const names = new Set([...S.matchAll(/(?:^ {4}|\}, |\), )(\w+)(?:\([\w, ]*\) \{|: \()/gm)].map((m) => m[1])); assert.ok(names.size >= 20 && names.has("snap") && names.has("bust"), "đọc được danh sách tiếng: " + names.size);
  for (const n of names) assert.ok(code.includes("sfx." + n + "(") || code.includes("sfx." + n + ")"), "tiếng " + n + " không được gọi ở đâu");
}
assert.deepEqual(sound.bad, [], "âm thanh không lỗi tham số"); assert.ok(sound.played > 500 && sound.peak <= 10, "có tiếng, không quá 10 tiếng cùng lúc: " + sound.played + ", " + sound.peak);
{ els.mute.click(); const z = sound.resumes; doc("click"); assert.equal(sound.resumes, z); const n = sound.played; run(0.3); assert.equal(sound.played, n, "tắt âm là im hẳn"); els.mute.click(); }
// ---------- 11. Máy chậm: tự giảm nét ----------
els.again.click(); down(100, 100); up(); assert.equal(UI.low(), false); for (let i = 0; i < 90; i++) tick(40); assert.equal(UI.low(), true, "khung hình 40 ms thì bật chế độ nhẹ"); assert.equal(st.width, 540, "độ nét còn 1,5"); run(1);
{ // chế độ nhẹ: ngỗng vẽ lại cách khung, ít nhất ba phần tư số nét còn lại phải biến mất ở khung giữa
  const g = fresh(); for (const x of [60, 150, 240, 320]) goose(g, x, 120); run(0.3); const n = []; for (let i = 0; i < 8; i++) { const d = draws; tick(); n.push(draws - d); } const a = Math.min(...n), b = Math.max(...n); assert.ok(b - a > 300, "khung nhẹ " + a + ", khung đủ " + b); }
console.log("Giao diện: đạt hết. " + draws + " lệnh vẽ, nhiều nhất " + maxP + " hạt và " + maxR + " vòng nước, chữ nhỏ nhất " + minFont.toFixed(1) + " px.");

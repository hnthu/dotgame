"use strict";
// Chạy giao diện trong DOM giả lập để bắt lỗi khi vẽ và khi bấm: node test-ui.js
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const html = read("index.html");
assert.match(html, /<title>Dê Húc Niêu<\/title>/);
assert.match(html, /<meta name="dotgame:tag" content="[^"]+">/);
assert.match(html, /<meta name="description" content="[^"]{40,}">/);
assert.match(html, /href="\.\.\/\.\.\/"[^>]*>← Dotgame</);
for (const f of ["style.css", "game.js", "ui.js"]) assert.ok(html.includes(f + "?v="), f + " có số phiên bản");
assert.ok(!/https?:\/\//.test(html + read("ui.js") + read("game.js") + read("style.css")), "không gọi mạng");

// Ngữ cảnh 2D giả: nhận mọi lệnh vẽ, bắt NaN và bán kính âm.
let draws = 0, texts = [];
const fin = (args, k) => { for (const a of args) if (typeof a === "number") assert.ok(Number.isFinite(a), "lệnh vẽ " + String(k) + " nhận số lỗi"); };
function fakeCtx() {
  const grad = { addColorStop(o) { assert.ok(Number.isFinite(o)); } };
  return new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === "measureText") return (s) => ({ width: s.length * 8 });
      if (k === "createLinearGradient" || k === "createRadialGradient") return (...a) => { fin(a, k); return grad; };
      return (...a) => { draws++; fin(a, k); if (k === "arc") assert.ok(a[2] >= 0, "bán kính âm"); if (k === "ellipse") assert.ok(a[2] >= 0 && a[3] >= 0, "bán kính âm"); if (k === "fillText") texts.push(a[0]); };
    },
    set(t, k, v) { if (typeof v === "number") assert.ok(Number.isFinite(v), "gán " + String(k) + " số lỗi"); if (k === "globalAlpha") assert.ok(v >= 0 && v <= 1, "độ mờ " + v); t[k] = v; return true; },
  });
}
const view = { w: 360, h: 564, left: 0, top: 48 };
const L = {}, store = {};
const fire = (t, e) => { const ev = Object.assign({ preventDefault() { ev.stopped = true; } }, e); for (const f of L[t] || []) f(ev); return ev; };
function el(id) {
  return {
    id, hidden: id === "over", textContent: "", className: "", width: 0, height: 0, disabled: false, tagName: "DIV", _l: {}, attrs: {},
    addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f); },
    click(detail = 1) { if (this.disabled) return; for (const f of this._l.click || []) f({ detail, currentTarget: this, preventDefault() {} }); },
    setAttribute(k, v) { this.attrs[k] = v; }, getContext: fakeCtx, focus() {}, blur() {},
    getBoundingClientRect() { return { left: view.left, top: view.top, width: view.w, height: view.h }; },
  };
}
const els = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map((m) => [m[1], el(m[1])]));
let raf = [], now = 0, timers = [], tid = 0;
const document = { hidden: false, getElementById: (id) => { assert.ok(els[id], "thiếu #" + id); return els[id]; }, createElement: () => el("lớp vẽ sẵn"), addEventListener(t, f) { (L[t] = L[t] || []).push(f); } };
const window = { devicePixelRatio: 3, matchMedia: () => ({ matches: false }), addEventListener(t, f) { (L["w" + t] = L["w" + t] || []).push(f); }, document };
const box = {
  window, document, console, performance: { now: () => now }, requestAnimationFrame: (f) => raf.push(f),
  setTimeout: (fn, ms) => { timers.push({ id: ++tid, at: now + (ms || 0), fn }); return tid; }, clearTimeout: (i) => { timers = timers.filter((t) => t.id !== i); },
  localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } },
};
vm.createContext(box);
vm.runInContext(read("game.js"), box); vm.runInContext(read("ui.js"), box);
const UI = window.DeHucUI, C = window.DeHuc.C, KEY = "dotgame:de-huc-nieu:";
let maxParts = 0;
function tick(ms = 16) {
  now += ms; const q = raf; raf = []; for (const f of q) f(now);
  const due = timers.filter((t) => t.at <= now); timers = timers.filter((t) => t.at > now); for (const t of due) t.fn();
  maxParts = Math.max(maxParts, UI.particles());
}
const run = (s) => { for (let t = 0; t < s * 1000; t += 16) tick(); };
const at = (x, y) => { const v = UI.view(); return { clientX: view.left + v.ox + x * v.k, clientY: view.top + v.oy + y * v.k }; };
const down = (x, y, id = 1, o) => fire("pointerdown", Object.assign({ pointerId: id, button: 0 }, at(x, y), o));
const move = (x, y, id = 1) => fire("pointermove", Object.assign({ pointerId: id }, at(x, y)));
const up = (x, y, id = 1) => fire("pointerup", Object.assign({ pointerId: id }, at(x, y)));
const key = (t, k, o) => fire(t, Object.assign({ key: k, repeat: false }, o));
const G = () => UI.state();
// Bày sân theo ý: xoá niêu, ngừng sinh thêm.
function stage(o = {}) { const g = G(); g.pots.length = 0; g.spawnAt = 1e9; g.launches = 5; g.hold = 0; g.breath = 2; g.t = 30; Object.assign(g, o); return g; }
function lose() { const g = stage({ bars: 1, safe: 0, shove: 0 }); g.add("nieu", 100, 543); let i = 0; while (UI.mode() === "play" && i++ < 60) tick(); assert.equal(UI.mode(), "dying"); }

// 1. Màn mở đầu
run(0.4);
assert.ok(draws > 500); assert.equal(els.title.hidden, false); assert.equal(els.pause.disabled, true);
assert.equal(els.stage.width, 720, "mật độ điểm ảnh tối đa 2"); assert.equal(UI.view().k, 564 / 640);
down(180, 300); up(180, 300); assert.equal(UI.mode(), "title", "chạm ra ngoài thẻ không tự vào chơi");
els.start.click(); assert.equal(UI.mode(), "play"); assert.equal(els.title.hidden, true); assert.equal(els.pause.disabled, false);
assert.equal(UI.hint(), "Chạm vào niêu, hoặc vuốt lên từ dưới"); assert.match(html, /<li>Chạm vào niêu nào, dê húc niêu đó\.<\/li>/);
run(0.5); assert.equal(G().t, 0, "chưa húc thì niêu chờ");

// 2. Ngắm, huỷ, ngón mới thay ngón cũ, pointercancel
down(180, 600); tick(); assert.ok(UI.aim() && UI.aim().path.length > 3, "vạch ngắm hiện ngay từ khung đầu");
move(180, 540); tick(); assert.ok(UI.aim().hit, "vạch chỉ niêu sẽ trúng");
down(60, 610, 2); assert.equal(UI.press().id, 2, "ngón mới thay ngón cũ"); tick(); move(180, 400, 1); up(180, 400, 1); assert.equal(G().launches, 0, "ngón cũ nhấc lên không húc"); assert.equal(UI.press().id, 2); fire("pointercancel", { pointerId: 2 });
down(180, 600); move(180, 540);
move(182, 598); tick(); assert.equal(UI.aim(), null, "đưa tay về chỗ cũ thì vạch tắt"); up(182, 598); assert.equal(G().launches, 0, "và huỷ cú húc");
down(180, 600); move(180, 500); fire("pointercancel", { pointerId: 1 }); tick(); assert.equal(UI.press(), null); assert.equal(G().launches, 0);
down(180, 300, 1, { target: { closest: (s) => (s.includes("button") ? {} : null) } }); assert.equal(UI.press(), null, "bấm nút không phải là ngắm");

// 3. Húc: vỡ cả dây, điểm lên bảng, khựng hình khi va chạm
down(180, 600); move(180, 520); run(0.1); up(180, 520); assert.equal(G().launches, 1);
let froze = false; for (let i = 0; i < 40; i++) { tick(); froze = froze || UI.frozen() > 0; }
assert.ok(froze, "va chạm có khựng hình"); run(1.5);
assert.ok(G().maxChain >= 3, "cú đầu vỡ cả dây"); assert.equal(els.score.textContent, UI.fmt(G().score)); assert.ok(texts.some((t) => /^x\d+$/.test(t)), "có số chuỗi");
assert.ok(texts.some((t) => /^Một cú vỡ \d+ niêu!$/.test(t)));
// chạm vào niêu nào húc niêu đó
{ const g = stage(); const p = g.add("nieu", 80, 180); g.add("nieu", 280, 180); down(82, 184); tick(); up(82, 184); let i = 0; while (!g.goat.hit.size && i++ < 60) tick(); assert.ok(g.goat.hit.has(p.id)); run(1); }
// chạm niêu sát rào qua ngón tay thật: dê húc đúng niêu đó
for (const [x, y] of [[60, 481], [60, 500], [300, 520], [120, 530]]) { const g = stage({ t: 5 }); g.goat.state = "home"; g.goat.x = 180; g.goat.y = C.HOME_Y; const p = g.add("nieu", x, y); down(x, y); tick(); assert.equal(UI.aim().hit.p.id, p.id); up(x, y); let i = 0; while (!g.goat.hit.size && i++ < 40) tick(); assert.ok(g.goat.hit.has(p.id), "chạm niêu ở y = " + y); run(1.2); }
// gõ hai ngón cái: một ngón nằm yên, ngón kia vẫn chơi được; mất pointerup cũng không kẹt
{
  const g = stage(); let n = g.launches; down(30, 560, 7); tick(); // ngón 7 không bao giờ nhấc lên
  for (let i = 0; i < 4; i++) { g.breath = 2; const p = g.add("nieu", 100 + i * 50, 300); down(p.x, p.y, 20 + i); tick(); up(p.x, p.y, 20 + i); assert.equal(g.launches, ++n, "cú chạm thứ " + (i + 1)); run(0.6); }
  assert.equal(UI.press(), null); move(200, 200, 7); up(200, 200, 7); assert.equal(g.launches, n);
}
// vuốt nhanh trong sân đi theo hướng vuốt, giữ thì theo ngón tay; thả lúc nào cũng đúng cái vạch đang vẽ
{
  const g = stage(); run(1.5); g.goat.state = "home"; g.goat.x = 180; g.goat.y = C.HOME_Y; const dirs = [];
  for (const held of [0.03, 0.12, 0.2, 0.24, 0.27, 0.3, 0.5, 0.9]) {
    Object.assign(g, stage()); g.goat.state = "home"; g.goat.x = 180; g.goat.y = C.HOME_Y;
    down(60, 430); tick(); move(95, 365); move(130, 300); run(held); const line = UI.aim().a; up(130, 300);
    const a = g.take().length ? 0 : Math.atan2(g.goat.vy, g.goat.vx); assert.ok(Math.abs(a - line) < 1e-9, "giữ " + held + " giây: chạy đúng vạch đã vẽ"); dirs.push(a); run(1.2);
  }
  const flick = Math.atan2(-130, 70), to = Math.atan2(300 - C.HOME_Y, 130 - 180);
  assert.ok(Math.abs(dirs[0] - flick) < 1e-9 && Math.abs(dirs[1] - flick) < 1e-9, "vuốt nhanh"); assert.ok(Math.abs(dirs.at(-1) - to) < 1e-9 && Math.abs(dirs.at(-2) - to) < 1e-9, "giữ lâu");
  for (let i = 1; i < dirs.length; i++) assert.ok(dirs[i] <= dirs[i - 1] + 1e-9, "xoay dần một chiều");
  const n = g.launches; g.breath = 2; down(100, 300); move(160, 300); tick(); move(101, 300); tick(); assert.equal(UI.aim(), null); up(101, 300); assert.equal(g.launches, n, "trong sân kéo ra rồi về chỗ cũ cũng là huỷ");
}
// chạm nhanh không chậm, giữ lâu thì chậm, rồi trở lại
{
  const g = stage(); g.goat.state = "home"; g.goat.x = 180; g.goat.y = C.HOME_Y; run(0.1);
  down(180, 600); move(180, 500); run(0.09); assert.equal(UI.slow(), 1, "chạm nhanh không làm chậm");
  run(0.25); assert.ok(UI.slow() < 0.5, "giữ lâu thì chậm lại"); run(0.6); assert.equal(UI.slow(), 1, "tối đa 0,5 giây"); run(0.5); assert.equal(UI.slow(), 1, "giữ mãi cũng không chậm lại lần nữa"); fire("pointercancel", { pointerId: 1 });
  // giữ rồi huỷ liên tục không kéo dài được thời gian: quỹ chậm hồi dần
  const slowFor = () => { let n = 0; down(180, 600); move(180, 500); for (let i = 0; i < 60; i++) { tick(); if (UI.slow() < 0.6) n++; } fire("pointercancel", { pointerId: 1 }); return n * 0.016; };
  run(0.25); const s1 = slowFor(); run(2); const s2 = slowFor(); assert.ok(s1 < 0.25 && s2 > s1 + 0.2, "quỹ chậm hồi dần: " + s1 + ", " + s2);
  // hết hơi: nhắc và nhớ cú húc
  g.breath = 0; g.bt = 1.3; down(180, 600); tick(); up(180, 600); assert.equal(UI.hint(), "Dê có 2 hơi, chờ chấm xanh đầy lại", "lần đầu hết hơi thì giải thích"); assert.equal(g.launches, 5); run(0.35); assert.equal(g.launches, 6, "có hơi là húc cú đã nhớ"); run(3);
  g.breath = 0; g.bt = 0; down(180, 600); tick(); up(180, 600); assert.equal(UI.hint(), "Dê đang thở...", "các lần sau chỉ nhắc ngắn"); run(2);
}
// 4. Đủ loại niêu, Dê Hăng, thêm nấc, lọt rào: vẽ không lỗi, hạt có trần
{
  const g = stage(); g.cluster("giay", "ring", 9, 180, 200); g.cluster("lu", "ring", 1, 80, 80); g.cluster("hu", "row", 5, 180, 60); g.frenzyCount = g.frenzyGoal - 3;
  run(0.1); assert.match(UI.hint(), /^Còn 3 niêu nữa là Dê Hăng$/);
  for (let i = 0; i < 12; i++) { const p = g.pots.filter((q) => g.live(q) && q.armed <= 0).at(-1); if (!p) break; g.breath = 2; down(p.x, p.y); tick(); up(p.x, p.y); run(0.5); }
  assert.ok(g.frenzies >= 1 && texts.includes("DÊ HĂNG!")); assert.match(els.horn.attrs.class, /horn/);
  const h = stage({ frenzy: 0, bars: 5 }); h.add("nieu", 100, 543); run(0.2); assert.equal(h.bars, 4); assert.equal(UI.hint(), "Rào còn 4 cây");
  h.bars = 2; h.safe = h.shove = 0; h.add("nieu", 100, 543); run(0.2); assert.equal(UI.hint(), "Rào sắp đổ!");
}

// 4b. Lời khen, điểm thưởng, dê co lại sau Dê Hăng
{
  const g = stage({ frenzy: 0 }); g.goat.state = "home"; g.goat.x = 180; g.goat.y = C.HOME_Y; g.add("nieu", 180, 300); down(180, 300); tick(); up(180, 300); let seenOne = false; for (let i = 0; i < 120; i++) { tick(); seenOne = seenOne || UI.callout() === "Trúng tim!"; }
  assert.equal(seenOne, false, "trúng tim mà chỉ vỡ một niêu thì không hiện chữ");
  const h = stage(); h.goat.state = "home"; h.goat.x = 180; h.goat.y = C.HOME_Y; run(1); h.cluster("giay", "ring", 9, 180, 200); texts.length = 0; const before = h.score; let said = false, lag = false, all = false;
  h.pots.push(h.pots.splice(0, 1)[0]); down(180, 200); tick(); up(180, 200); for (let i = 0; i < 160; i++) { tick(); said = said || UI.callout() === "Trúng tim!"; all = all || /^Vỡ cả dây \d+!$/.test(UI.callout()); if (UI.flies()) lag = lag || els.score.textContent !== UI.fmt(h.score); }
  assert.ok(h.chains.at(-1) >= 5 || h.maxChain >= 5); assert.ok(said, "ra chuỗi thì khen trúng tim"); assert.ok(h.score > before); assert.ok(texts.some((t) => /^\+\d/.test(t)), "điểm thưởng bay lên"); assert.ok(lag, "bay tới nơi mới cộng lên bảng"); assert.ok(all, "chốt chuỗi thì báo vỡ cả dây");
  run(1); assert.equal(els.score.textContent, UI.fmt(h.score)); assert.equal(UI.flies(), 0);
  const f = stage({ frenzy: 0.5 }); run(0.45); assert.equal(UI.grow(), 1); while (f.frenzy > 0) tick(); tick(); assert.ok(UI.grow() > 0.7, "hết Dê Hăng dê co lại từ từ"); run(0.3); assert.equal(UI.grow(), 0);
}

// 4c. Nắng đổi màu và mưa niêu: có chữ báo, có đủ bốn màu, không lỗi vẽ
{
  const g = stage(); assert.equal(UI.light()[0], 0);
  for (const [i, s] of [[1, "Chiều vàng rồi!"], [2, "Hoàng hôn rồi!"], [3, "Chạng vạng rồi, lì ghê!"]]) { g.t = C.LIGHT[i - 1] - 0.05; g.rainAt = 1e9; g.bars = 5; run(0.3); assert.deepEqual([UI.light()[0], UI.light()[1] < 0.2, UI.hint()], [i, true, s]); run(3.2); assert.equal(UI.light()[1], 1, "chuyển màu xong trong 3 giây"); }
  g.pots.length = 0; g.rainAt = g.t + C.RAIN_WARN + 0.1; g.rainWarned = false; run(0.3); assert.equal(UI.hint(), "Sắp mưa niêu!"); assert.equal(g.pots.length, 0); run(1.6); assert.equal(UI.hint(), "Mưa niêu! Nhắm niêu giấy"); assert.ok(g.pots.length >= 10); run(1);
  g.light = 0; g.rainAt = 1e9;
}

// 5. Bàn phím
{
  const g = stage(); run(1); g.goat.state = "home"; g.goat.x = 180; g.goat.y = C.HOME_Y;
  const n = g.launches; key("keydown", "ArrowLeft"); run(0.5); key("keyup", "ArrowLeft");
  assert.ok(Math.abs(UI.kb().a + Math.PI / 2 + Math.PI / 3) < 0.06, "0,5 giây xoay 60 độ"); assert.ok(UI.aim(), "bàn phím cũng có vạch ngắm");
  key("keydown", " "); assert.equal(g.launches, n + 1); key("keydown", " ", { repeat: true }); assert.equal(g.launches, n + 1, "giữ phím không húc liên tục"); key("keyup", " "); run(1.5);
}

// 6. Tạm dừng: phím P, nút, mất focus, rời tab
{
  const g = stage(); key("keydown", "p"); assert.equal(UI.paused(), true); assert.match(els.toast.textContent, /Tạm nghỉ/); assert.equal(els.pause.attrs["aria-pressed"], "true");
  const t = g.t, n = g.launches; run(1); assert.equal(g.t, t); down(100, 100); up(100, 100); assert.equal(UI.paused(), false, "chạm thì chơi tiếp"); assert.equal(g.launches, n, "và không húc nhầm");
  els.pause.click(); assert.equal(UI.paused(), true); els.pause.click(); assert.equal(UI.paused(), false);
  down(180, 600); key("keydown", "ArrowLeft"); fire("wblur"); assert.equal(UI.paused(), true, "mất focus thì nghỉ"); assert.equal(UI.press(), null); assert.equal(UI.kb().l, false, "không kẹt phím"); key("keydown", "P"); assert.equal(UI.paused(), false);
  document.hidden = true; fire("visibilitychange"); assert.equal(UI.paused(), true); document.hidden = false; fire("visibilitychange"); run(0.2); assert.equal(UI.paused(), true, "quay lại tab thì chờ người chơi"); key("keydown", "p");
}

// 7. Thua, thẻ thua, khoá nút, kỷ lục
{
  const g = G(); g.score = 1234; g.broken = 40; g.maxChain = 9; g.frenzyCount = g.frenzyGoal - 7;
  key("keydown", " "); lose(); // phím cách giữ từ trước lúc thua
  assert.equal(els.over.hidden, true, "thẻ thua chờ rào đổ xong"); run(0.95); assert.equal(els.over.hidden, false); assert.equal(els.again.disabled, true);
  assert.equal(els["over-dare"].textContent, "Dê tao húc một phát vỡ 9 niêu. Mày mấy?"); assert.match(els["over-stats"].textContent, /^1\.234 điểm · 40 niêu vỡ · trụ 30 giây$/);
  assert.equal(els["over-rank"].textContent, "Cả sân toàn mảnh sành."); assert.match(els["over-near"].textContent, /^Còn 7 niêu nữa là Dê Hăng/);
  assert.equal(els["over-best"].textContent, "Kỷ lục: 1.234", "ván đầu chưa có kỷ lục cũ để phá"); assert.equal(store[KEY + "best"], "1234");
  key("keydown", " ", { repeat: true }); els.again.click(); down(180, 300); up(180, 300); assert.equal(UI.mode(), "over", "0,7 giây đầu bấm gì cũng không chơi lại");
  run(0.8); assert.equal(els.again.disabled, false);
  key("keydown", " ", { repeat: true }); assert.equal(UI.mode(), "over", "phím giữ từ trước không chơi lại");
  key("keyup", " "); els.again.click(0); assert.equal(UI.mode(), "over", "nhả phím giữ từ trước cũng không"); run(0.05);
  key("keydown", " "); assert.equal(UI.mode(), "play", "bấm mới thì chơi lại"); key("keyup", " "); assert.equal(els.over.hidden, true); assert.equal(G().score, 0); assert.equal(G().bars, 5);
  G().score = 900; G().broken = 3; lose(); run(2); assert.equal(els["over-best"].textContent, "Kỷ lục: 1.234"); assert.match(els["over-dare"].textContent, /rồi mới chịu nằm/); assert.equal(els["over-near"].textContent, "Còn 344 điểm nữa là phá kỷ lục.");
  els.again.click(); lose(); run(2); assert.equal(els["over-dare"].textContent, "Dê tao húc trượt sạch. Mày thử đi."); assert.equal(els["over-near"].textContent, "");
  els.again.click(); G().score = 1500; lose(); run(2); assert.equal(els["over-best"].textContent, "Kỷ lục mới!"); els.again.click(); assert.equal(UI.mode(), "play");
}

// 8. Tắt âm, giảm chuyển động
els.mute.click(); assert.equal(els.mute.attrs["aria-pressed"], "true"); assert.equal(store[KEY + "mute"], "1"); key("keydown", "m"); assert.equal(els.mute.attrs["aria-pressed"], "false"); assert.equal(store[KEY + "mute"], "0");
els.motion.click(); assert.equal(UI.reduced(), true); assert.equal(store[KEY + "motion"], "1"); assert.match(els.motion.textContent, /bật$/);
{ const g = stage(); g.cluster("nieu", "tri", 9, 180, 250); down(180, 600); move(180, 500); tick(); up(180, 500); for (let i = 0; i < 60; i++) { tick(); assert.equal(UI.frozen(), 0, "giảm chuyển động thì không khựng hình"); } }
els.motion.click(); assert.equal(UI.reduced(), false);

// 9. Nhiều cỡ màn hình, chơi bừa tới lúc thua, toạ độ ngón tay khớp ở mọi cỡ
let r = 99, games = 0; const rand = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
for (const [w, h, left, top] of [[360, 564, 0, 48], [320, 484, 0, 48], [390, 767, 0, 49], [844, 362, 0, 0], [667, 292, 0, 0], [1280, 751, 0, 49]]) {
  Object.assign(view, { w, h, left, top }); fire("wresize");
  const v = UI.view(); assert.equal(els.stage.width, w * 2); assert.equal(v.land, h < 480 && w > h);
  assert.ok(360 * v.k <= w + 1e-6 && (v.land ? 600 : 640) * v.k <= h + 1e-6, "sân nằm gọn trong canvas");
  if (UI.mode() === "over") { run(1); els.again.click(); }
  { const g = stage({ frenzy: 0 }); g.goat.state = "home"; g.goat.x = 180; g.goat.y = C.HOME_Y; const p = g.add("nieu", 300, 260); down(300, 260); tick(); assert.equal(UI.aim().hit.p.id, p.id, w + "×" + h + ": chạm đâu trúng đó"); fire("pointercancel", { pointerId: 1 }); g.spawnAt = 0; g.bars = 2; }
  // vuốt lên ở ngoài canvas, bên trái và bên dưới
  { fire("pointerdown", { pointerId: 1, button: 0, clientX: left + 2, clientY: top + h + 20 }); fire("pointermove", { pointerId: 1, clientX: left + 2, clientY: top + h - 60 }); tick(); assert.ok(UI.aim() && Math.abs(UI.aim().a + Math.PI / 2) < 1e-6, "vuốt từ dưới canvas vẫn chạy lên"); fire("pointercancel", { pointerId: 1 }); }
  let i = 0;
  while (UI.mode() !== "over" && i++ < 9000) { if (rand() < 0.03) { const x = rand() * 360, y = rand() * 640; down(x, y); if (rand() < 0.5) move(rand() * 360, rand() * 640); } if (rand() < 0.1) up(rand() * 360, rand() * 640); tick(rand() < 0.02 ? 120 : 16); }
  assert.equal(UI.mode(), "over", "chơi bừa thì có lúc thua"); games++;
}
assert.ok(maxParts <= 90 + 130 + 12, "hạt không vượt trần: " + maxParts);
console.log("Giao diện: " + games + " ván bấm bừa ở 6 cỡ màn hình, " + draws + " lệnh vẽ, nhiều nhất " + maxParts + " hạt, không lỗi.");

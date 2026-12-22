"use strict";
// Chạy giao diện trong DOM giả lập để bắt lỗi khi vẽ và khi bấm: node test-ui.js
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
assert.match(html, /<title>Móc Ô Lướt Dây Đèn<\/title>/);
assert.match(html, /<meta name="dotgame:tag" content="[^"]+">/);
assert.match(html, /<meta name="description" content="[^"]{40,}">/);
assert.match(html, /href="\.\.\/\.\.\/"[^>]*>← Dotgame</);

// Ngữ cảnh 2D giả: nhận mọi lệnh vẽ, kiểm tra số không bị NaN.
let drawCalls = 0;
function fakeCtx() {
  const grad = { addColorStop(o) { assert.ok(Number.isFinite(o), "điểm màu lỗi"); } };
  return new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === "createLinearGradient" || k === "createRadialGradient") return (...a) => { for (const v of a) assert.ok(Number.isFinite(v), "dải màu nhận số lỗi"); return grad; };
      return (...args) => {
        drawCalls++;
        for (const a of args) if (typeof a === "number") assert.ok(Number.isFinite(a), "lệnh vẽ " + String(k) + " nhận số lỗi");
      };
    },
    set(t, k, v) { if (typeof v === "number") assert.ok(Number.isFinite(v), "gán " + String(k) + " số lỗi"); t[k] = v; return true; },
  });
}

const listeners = {};
const view = { w: 390, h: 700 };
function el(id) {
  return {
    id, hidden: id === "over", textContent: "", innerHTML: "", className: "", width: 0, height: 0, disabled: false, tagName: "DIV",
    _l: {}, attrs: {},
    addEventListener(type, fn) { (this._l[type] = this._l[type] || []).push(fn); },
    fire(type, ev) { for (const fn of this._l[type] || []) fn(Object.assign({ preventDefault() {}, currentTarget: this }, ev)); },
    setAttribute(k, v) { this.attrs[k] = v; },
    getBoundingClientRect() { return { left: 0, top: 0, width: view.w, height: view.h }; },
    getContext() { return fakeCtx(); },
    setPointerCapture() {},
    focus() {}, blur() {},
  };
}
const els = Object.fromEntries(ids.map((id) => [id, el(id)]));
let rafQueue = [];
let now = 0;
let timers = [];
let timerId = 0;
const window = {
  devicePixelRatio: 2, matchMedia: () => ({ matches: false }),
  addEventListener(type, fn) { (listeners["w" + type] = listeners["w" + type] || []).push(fn); },
};
const document = {
  hidden: false,
  getElementById: (id) => els[id],
  addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
};
const store = {};
const sandbox = {
  window, document, console, Math, Date, JSON, parseInt, Number, String, Map, Set, Array, Object, Float64Array,
  requestAnimationFrame: (fn) => rafQueue.push(fn),
  setTimeout: (fn, ms) => { timers.push({ id: ++timerId, at: now + (ms || 0), fn }); return timerId; },
  clearTimeout: (id) => { timers = timers.filter((t) => t.id !== id); },
  performance: { now: () => now },
  localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } },
};
sandbox.globalThis = sandbox;
window.document = document;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, "game.js"), "utf8"), sandbox);
window.MocO = sandbox.MocO || sandbox.window.MocO;
assert.ok(window.MocO, "game.js gắn MocO vào window");
const G = window.MocO;
vm.runInContext(fs.readFileSync(path.join(__dirname, "ui.js"), "utf8"), sandbox);
const UI = window.MocOUI;
assert.ok(UI, "ui.js mở cổng đọc trạng thái cho kiểm thử");

function tick(ms) {
  now += ms;
  const q = rafQueue; rafQueue = [];
  for (const fn of q) fn(now);
  const due = timers.filter((t) => t.at <= now);
  timers = timers.filter((t) => t.at > now);
  for (const t of due) t.fn();
}
function run(sec) { for (let t = 0; t < sec * 1000; t += 16) tick(16); }
function key(type, k, repeat) { for (const fn of listeners[type] || []) fn({ key: k, repeat: !!repeat, preventDefault() {} }); }
function wfire(type, ev) { for (const fn of listeners["w" + type] || []) fn(Object.assign({ preventDefault() {} }, ev)); }
const down = (id) => els.stage.fire("pointerdown", { pointerId: id, clientX: 200, clientY: 300 });
const up = (id) => wfire("pointerup", { pointerId: id });

// 1. Màn mở đầu: phố đã lên đèn, chưa chơi.
run(0.5);
assert.ok(drawCalls > 500, "màn mở đầu có vẽ cảnh");
assert.equal(els.title.hidden, false);
assert.equal(els.pause.disabled, true, "chưa chơi thì không tạm dừng được");
els.start.fire("click");
assert.equal(els.title.hidden, true, "bấm Móc ô, đi! thì vào chơi");
assert.equal(UI.state().mode, "ready");
run(0.5);
assert.equal(UI.state().mode, "ready", "chưa chạm thì bé treo yên");
assert.match(els.level.textContent, /Chạm giữ/);
assert.equal(els.pause.disabled, false);

// 2. Chạm giữ thì lướt, nhấc tay thì bay.
down(1);
run(0.2);
assert.equal(UI.state().mode, "slide", "chạm giữ thì lướt");
assert.ok(UI.state().x > UI.state().startX);
up(1);
run(0.05);
// Ván đầu có tay đỡ: nhấc tay sớm ở dây đầu thì bé chưa buông, trượt tiếp và nhắc chờ đèn vàng.
assert.equal(UI.state().mode, "slide", "dây đầu: nhấc tay sớm thì bé chưa buông");
assert.ok(UI.state().assist && UI.state().assist.waited, "đã báo chờ");
{
  let guard = 0;
  while (UI.state().mode === "slide" && guard++ < 200) tick(16);
}
assert.equal(UI.state().mode, "fly", "tới giữa đoạn còn bay tới dây sau thì bé buông");
{
  // ván đầu: sắp tới dây mà chưa giơ ô thì thời gian chậm lại
  const s = UI.state();
  let slowSeen = false, guard = 0;
  while (s.mode === "fly" && guard++ < 300) {
    const t0 = s.t; tick(16);
    if (s.mode === "fly" && G.catchSoon(s, 0.2) && s.t - t0 < 0.012) slowSeen = true;
  }
  assert.ok(slowSeen, "cú bay đầu của ván đầu được làm chậm khi sắp tới dây");
}
// Không chạm giữ lại khi bay thì rơi xuống phố; màn tổng kết có mẹo.
run(2);
assert.equal(UI.state().mode, "over");
assert.equal(UI.state().death.reason, "fall");
assert.equal(els.over.hidden, false);
assert.equal(els["over-reason"].textContent, "RƠI XUỐNG PHỐ");
assert.match(els["over-why"].textContent, /Mẹo: /);
run(0.8);
els.again.fire("click");
assert.equal(UI.state().mode, "ready");

// 3. Chơi như người biết chơi qua giao diện: bám dây, buông giữa cửa sổ (nhắm đèn vàng khi đủ rộng).
function smartPlay(sec, stopAt) {
  let plan = -1, frames = 0, holding = false;
  const setHold = (h) => { if (h && !holding) down(9); if (!h && holding) up(9); holding = h; };
  for (let t = 0; t < sec * 1000 && UI.state().mode !== "over" && !(stopAt && stopAt()); t += 16) {
    const s = UI.state();
    if (s.mode === "slide") {
      if (plan < 0) {
        const sc = G.scanRelease(s.cur, G.nextWire(s), s.v, G.wireT(s.cur, s.x), { R: G.curR(s) - 1, real: true, keep: true, maxHold: s.cur.type === "fray" ? G.FRAY_T - 0.1 - s.grabT : undefined });
        plan = sc.a >= 0 ? Math.floor((sc.a + sc.b) / 2) : 0;
        let best = 0, ba = -1, r = 0, ra = 0;
        sc.samples.forEach((q, i) => { if (q.ok && q.zone) { if (!r) ra = i; r++; if (r > best) { best = r; ba = ra; } } else r = 0; });
        if (best >= 5) plan = ba + Math.floor(best / 2);
        frames = 0;
      }
      setHold(frames < plan); frames++;
    } else { plan = -1; setHold(true); }
    tick(16);
  }
  setHold(false);
}
// Giao diện chạy khung 16 ms, không trùng 1/60 giây, nên người chơi máy ở đây sai lệch vài mili giây.
smartPlay(25, () => UI.state().metres >= 120);
{
  const s = UI.state();
  assert.ok(s.stats.grabs >= 5, "móc được nhiều dây: " + s.stats.grabs);
  assert.ok(s.metres > 20, "đi được quãng đường: " + s.metres);
  assert.equal(Number(els.score.textContent), s.score, "ô điểm khớp");
  assert.ok(s.stats.bayDep >= 1, "có Bay Đẹp");
  assert.ok(s.score > s.metres, "Bay Đẹp cộng điểm thưởng");
  assert.match(els.level.textContent, /^Phố Hàng Mã · \d+ m/, "dòng trạng thái ghi tên phố và số mét");
}

// 4. Tạm dừng bằng phím P: thời gian không chạy; chơi tiếp trên dây thì chờ chạm giữ, không tự rơi.
{
  const s = UI.state();
  assert.notEqual(s.mode, "over", "người chơi máy còn trụ tới 120 m");
  {
    while (UI.state().mode !== "slide" && UI.state().mode !== "over") smartPlay(0.05);
    assert.equal(UI.state().mode, "slide");
    {
      down(10); // đang giữ
      key("keydown", "p");
      assert.equal(UI.paused(), true);
      assert.equal(UI.held(), false, "tạm dừng thì thả tay đang giữ");
      assert.match(els.toast.textContent, /Tạm nghỉ/);
      assert.equal(els.pause.attrs["aria-pressed"], "true");
      const t = UI.state().t, x = UI.state().x;
      run(2);
      assert.equal(UI.state().t, t, "tạm dừng thì đứng yên");
      up(10);
      key("keydown", "P");
      assert.equal(UI.paused(), false);
      assert.equal(UI.waiting(), true, "chơi tiếp trên dây thì chờ chạm giữ");
      run(1);
      assert.equal(UI.state().x, x, "chưa chạm thì bé vẫn bám dây");
      assert.equal(UI.state().mode, "slide");
      down(11);
      run(0.05);
      assert.equal(UI.waiting(), false);
      assert.ok(UI.state().x > x, "chạm giữ thì lướt tiếp");
      up(11);
    }
  }
}

// 5. Mất focus cửa sổ giữa lúc giữ phím cách: thả phím, tạm nghỉ; rời tab cũng vậy; chạm thì chơi tiếp.
smartPlay(1);
assert.notEqual(UI.state().mode, "over");
{
  key("keydown", " ");
  assert.equal(UI.held(), true, "phím cách là giữ");
  key("keydown", " ", true);
  wfire("blur", {});
  assert.equal(UI.held(), false, "mất focus thì không kẹt phím");
  assert.equal(UI.paused(), true);
  key("keyup", " ");
  down(12); run(0.05); up(12);
  assert.equal(UI.paused(), false, "chạm thì chơi tiếp");
  document.hidden = true; for (const fn of listeners.visibilitychange) fn();
  assert.equal(UI.paused(), true, "rời tab thì tạm nghỉ");
  const t = UI.state().t;
  run(1);
  document.hidden = false; for (const fn of listeners.visibilitychange) fn();
  run(0.5);
  assert.equal(UI.state().t, t, "quay lại tab vẫn nghỉ, chờ người chơi");
  els.pause.fire("click", { detail: 1 });
  assert.equal(UI.paused(), false, "nút ▶ cho chơi tiếp");
}

// 6. Giữ mãi thì đâm cột, rơi, hiện màn tổng kết có lý do và mẹo; nút chơi lại khoá 0,7 giây.
{
  let guard = 0;
  while (UI.state().mode !== "over" && guard++ < 2000) { down(13); tick(16); }
  up(13);
  assert.equal(UI.state().mode, "over", "giữ mãi thì thua");
  run(0.4);
  assert.equal(els.over.hidden, true, "màn tổng kết chờ bé rơi xong");
  run(0.5);
  assert.equal(els.over.hidden, false, "hiện màn tổng kết");
  assert.match(els["over-reason"].textContent, /ĐÂM CỘT|RƠI XUỐNG PHỐ|DÂY ĐỨT/);
  assert.match(els["over-why"].textContent, /^Mẹo: .{20,}/);
  assert.match(els["over-stats"].textContent, /\d+ m · \d+ lần Bay Đẹp · nhân cao nhất x\d · \d+ giây/);
  assert.equal(els.again.disabled, true, "nút chơi lại khoá lúc đầu");
  els.again.fire("click");
  assert.equal(els.over.hidden, false, "bấm lúc khoá không có tác dụng");
  key("keydown", " ");
  assert.equal(els.over.hidden, false);
  run(0.8);
  assert.equal(els.again.disabled, false);
  assert.equal(els["over-score"].textContent, String(UI.state().score), "điểm lăn xong đúng số");
  assert.ok(Object.keys(store).some((k) => k === "dotgame:moc-o-luot-day-den:best"), "lưu kỷ lục");
  assert.equal(store["dotgame:moc-o-luot-day-den:played"], "1", "nhớ đã chơi ván đầu");
  els.again.fire("click");
  assert.equal(els.over.hidden, true, "chơi lại");
  assert.equal(UI.state().mode, "ready");
  assert.equal(UI.state().tutorialM, G.TUTORIAL_M, "từ ván thứ hai gợi ý quỹ đạo 60 m");

  // Giữ phím cách từ trước khi thua: thẻ thua hiện, nhả phím không tự bấm Chơi lại.
  key("keydown", " ");
  let g2 = 0;
  while (UI.state().mode !== "over" && g2++ < 3000) { key("keydown", " ", true); run(0.02); }
  assert.equal(UI.state().mode, "over", "giữ phím mãi thì thua");
  run(1.6);
  assert.equal(els.over.hidden, false, "thẻ thua hiện dù phím còn giữ");
  assert.equal(els.again.disabled, false);
  key("keydown", " ", true);
  assert.equal(els.over.hidden, false, "phím lặp không bấm Chơi lại");
  key("keyup", " ");
  els.again.fire("click");
  assert.equal(els.over.hidden, false, "nhả phím giữ từ trước không bấm Chơi lại");
  run(0.05);
  key("keydown", " ");
  assert.equal(els.over.hidden, true, "bấm phím cách mới thì chơi lại");
  key("keyup", " ");
}

// 7. Tắt âm bằng nút và phím M; giảm chuyển động.
els.mute.fire("click", { detail: 1 });
assert.equal(els.mute.attrs["aria-pressed"], "true");
assert.equal(store["dotgame:moc-o-luot-day-den:mute"], "1");
key("keydown", "m");
assert.equal(els.mute.attrs["aria-pressed"], "false", "phím M bật lại âm");
els.motion.fire("click", { detail: 1 });
assert.equal(UI.reduced(), true);
assert.match(els.motion.textContent, /bật/);
run(0.5);
els.motion.fire("click", { detail: 1 });
assert.equal(UI.reduced(), false);

// 8. Bấm bừa qua nhiều ván.
let games = 0;
let r = 12345;
const rand = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
let holding = false;
for (let i = 0; i < 30000 && games < 4; i++) {
  if (!holding && rand() < 0.06) { els.stage.fire("pointerdown", { pointerId: 2, clientX: rand() * 390, clientY: rand() * 700 }); holding = true; }
  else if (holding && rand() < 0.05) { up(2); holding = false; }
  if (rand() < 0.002) { key("keydown", "ArrowUp"); key("keyup", "ArrowUp"); }
  tick(16);
  if (!els.over.hidden && !els.again.disabled) {
    games++;
    assert.ok(Number(els["over-score"].textContent) >= 0);
    els.again.fire("click");
    assert.equal(els.over.hidden, true);
    holding = false;
  }
}
assert.ok(games >= 2, "bấm bừa thì có lúc thua và hiện màn tổng kết");

// 9. Điện thoại 360×640, 320×560 và màn ngang 900×420, 800×360: đổi cỡ giữa ván, vẫn chơi được, không lỗi vẽ.
for (const [w, h] of [[360, 640], [900, 420], [320, 560], [800, 360]]) {
  view.w = w; view.h = h;
  for (const fn of listeners.wresize || []) fn();
  assert.equal(els.stage.width, w * 2, "canvas theo đúng bề rộng hiển thị");
  assert.equal(els.stage.height, h * 2);
  if (!els.over.hidden) { run(0.8); els.again.fire("click"); }
  smartPlay(6);
  for (let i = 0; i < 400; i++) {
    if (i % 50 === 0) down(4);
    if (i % 50 === 30) up(4);
    tick(16);
    if (!els.over.hidden && !els.again.disabled) els.again.fire("click");
  }
}
console.log("Giao diện: " + games + " ván bấm bừa, " + drawCalls + " lệnh vẽ, không lỗi.");

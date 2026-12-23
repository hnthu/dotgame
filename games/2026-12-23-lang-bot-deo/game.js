"use strict";
// Luật của Làng Bột Dẻo: sinh bài, chấm bài, gợi ý, tiến độ. Không đụng tới màn hình.
(function (root) {
const B = typeof module !== "undefined" && module.exports ? require("./bai.js") : root.BotDeoBai;

// ---------- Tiện ích ----------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (r, a) => a[Math.floor(r() * a.length)];
function shuffle(r, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const sample = (r, a, n) => shuffle(r, a).slice(0, n);
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const uniq = (a) => [...new Set(a)];
const Hoa = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// Số kiểu Việt: dấu phẩy thập phân, cách nhóm nghìn.
function so(x, le) { let s = le == null ? String(+x.toFixed(6)) : x.toFixed(le); let [a, b] = s.split("."); if (a.length > 3) a = a.replace(/\B(?=(\d{3})+$)/g, " "); return b ? a + "," + b : a; }

// ---------- Đặt dấu thanh ----------
const DAU = ["", "\u0301", "\u0300", "\u0309", "\u0303", "\u0323"], TENTHANH = ["không dấu", "dấu sắc", "dấu huyền", "dấu hỏi", "dấu ngã", "dấu nặng"];
function viTri(van) { // vị trí nguyên âm mang dấu trong vần, theo cách viết của sách giáo khoa (hoà, khoẻ)
  const v = [...van], na = "aăâeêioôơuưy"; let i = v.findIndex((c) => "êôơâă".includes(c)); if (van.includes("ươ")) i = v.indexOf("ơ"); if (i >= 0) return i;
  const idx = v.map((c, k) => na.includes(c) ? k : -1).filter((k) => k >= 0), cuoi = idx.length < v.length && !na.includes(v[v.length - 1]);
  if (idx.length === 1) return idx[0]; if (cuoi) return idx[1]; if (/^(oa|oe|uy)$/.test(van)) return idx[1]; return idx[0];
}
function ghepTieng(dau, van, thanh) { const v = [...van], i = viTri(van); v[i] = (v[i] + DAU[thanh]).normalize("NFC"); return dau + v.join(""); }

// ---------- Các dạng bài ----------
// Mỗi bài: kind (cách chơi), skill (tên kĩ năng), ask (lời nhờ, ngắn), judge(đáp án) -> {ok, thay, goi}, sol (lời giải), done (điều bé vừa nặn)
const T = {};

// Ngắt thanh bột: n ô, ngắt ở vạch k (1..n-1) hoặc lấy cả n.
function cut(o) { return Object.assign({ kind: "cut", label: () => "", per: 10 }, o); }

T.bu = (r, lv) => { const b = lv === 1 ? int(r, 4, 7) : lv === 2 ? int(r, 6, 9) : pick(r, [8, 9, 10, 10]), a = int(r, 1, b - 1), can = b - a;
  return cut({ n: Math.min(10, Math.max(can + 2, 6)), have: a, need: b, ask: `Cần ${b} viên, có ${a} rồi. Ngắt thêm cho đủ!`, eq: `${a} + ? = ${b}`, sol: can, label: (k) => so(k), done: `${a} + ${can} = ${b}`,
    judge: (k) => ({ ok: k === can, thay: `${a} + ${k} = ${a + k}, mà cần ${b}`, goi: a + k > b ? `Thừa ${a + k - b} viên. Ngắt ít hơn nhé!` : `Còn thiếu ${b - a - k} viên. Đếm từ ${a} lên ${b} nhé!` }) }); };
T.bot = (r, lv) => { const b = lv === 1 ? int(r, 5, 7) : lv === 2 ? int(r, 7, 9) : 10, con = int(r, 1, b - 1), bo = b - con;
  return cut({ n: b, bo: true, ask: `Có ${b} viên, chỉ cần ${con}. Ngắt bớt ra!`, eq: `${b} − ? = ${con}`, sol: bo, label: (k) => "bớt " + k, done: `${b} − ${bo} = ${con}`,
    judge: (k) => ({ ok: k === bo, thay: `Bớt ${k} thì còn ${b - k}, mà cần ${con}`, goi: b - k > con ? `Còn hơi nhiều. Bớt thêm ${b - k - con} viên nữa!` : `Bớt hơi nhiều rồi. Bớt ít đi ${con - b + k} viên nhé!` }) }); };
T.phan = (r, lv) => { const m = lv === 1 ? pick(r, [2, 3, 4]) : lv === 2 ? pick(r, [3, 4, 5, 6]) : pick(r, [5, 6, 7, 8, 9]), max = lv === 1 ? 12 : lv === 2 ? 20 : 27, q = int(r, 2, Math.floor(max / m)) , n = m * q;
  return cut({ n, ask: `Ngắt 1/${m} của ${n} viên!`, eq: `1/${m} của ${n}`, sol: q, label: (k) => so(k), done: `1/${m} của ${n} viên là ${q} viên`, per: n > 20 ? 9 : 10,
    judge: (k) => ({ ok: k === q, thay: `Con ngắt ${k} viên. ${k} viên lấy ${m} lần được ${k * m}, mà có ${n}`, goi: `Chia ${n} viên thành ${m} phần bằng nhau: ${n} : ${m} = ?` }) }); };
T.frac = (r, lv) => { let b, a, m; do { b = lv === 1 ? pick(r, [6, 7, 8, 9]) : lv === 2 ? pick(r, [3, 4, 5, 6]) : pick(r, [2, 3, 4, 5, 6]); a = int(r, 1, b - 1); m = b * (lv === 1 ? 1 : lv === 2 ? 2 : pick(r, [2, 3, 4])); } while (gcd(a, b) !== 1 || m > 12 || m < 6);
  const k0 = a * m / b, chia = (k) => { const g = gcd(k, m); return `${k / g}/${m / g}`; };
  return cut({ n: m, ask: `Ngắt ${a}/${b} thanh bột!`, eq: `${a}/${b} của cả thanh`, sol: k0, done: m === b ? `${a}/${b} là ${a} trong ${b} phần bằng nhau` : `${a}/${b} = ${k0}/${m}`,
    judge: (k) => ({ ok: k === k0, thay: `Con ngắt ${k} ô trong ${m} ô`, goi: m === b ? `Thanh có ${b} phần bằng nhau. Lấy ${a} phần!` : `Chia ${m} ô thành ${b} phần bằng nhau, mỗi phần ${m / b} ô. Lấy ${a} phần!` }), chia }); };
T.dec = (r, lv) => { const nho = lv > 1, buoc = nho ? 0.01 : 0.1, goc = nho ? int(r, 0, lv === 2 ? 9 : 39) / 10 : int(r, 0, 2), k0 = int(r, 1, 9), x = +(goc + k0 * buoc).toFixed(2), le = nho ? 2 : 1, val = (k) => so(goc + k * buoc, le);
  return cut({ n: 10, dai: goc > 0, thuoc: [so(goc), so(goc + 10 * buoc, nho ? 1 : 0)], ask: `Ngắt thanh bột dài ${so(x, le)} m!`, eq: `${so(x, le)} m`, sol: k0, done: nho ? `${so(x, 2)} m = ${so(Math.round(x * 100))} cm` : `${so(x, 1)} m = ${so(Math.round(x * 10))} dm`,
    judge: (k) => ({ ok: k === k0, thay: k === 10 ? `Con ngắt ở ${so(goc + 10 * buoc, nho ? 1 : 0)} m` : `Con ngắt ở ${val(k)} m`, goi: `Mỗi ô dài ${so(buoc, le)} m. Đếm từ ${so(goc)} m lên nhé!` }) }); };
T.pct = (r, lv) => { let p, m, n; if (lv === 1) { p = pick(r, [10, 20, 30, 50, 60, 70, 80, 90]); m = 10; n = pick(r, [10, 20, 30, 50, 100]); } else if (lv === 2) { p = pick(r, [25, 50, 75, 20, 40, 60]); m = p % 25 ? 10 : 8; n = m === 8 ? pick(r, [8, 16, 24, 40, 80]) : pick(r, [20, 40, 60, 80, 200]); } else { p = pick(r, [5, 15, 25, 35, 45, 75]); m = 20; n = pick(r, [20, 40, 60, 80, 100, 200]); }
  const u = n / m, k0 = p * m / 100;
  return cut({ n: m, ask: `Ngắt ${p}% của ${n} g bột!`, eq: `${p}% của ${n}`, sol: k0, label: (k) => so(k * u) + " g", done: `${p}% của ${n} g là ${so(k0 * u)} g`,
    judge: (k) => ({ ok: k === k0, thay: `Con ngắt ${so(k * u)} g, bằng ${so(k / m * 100)}% của ${n} g`, goi: p % 25 === 0 ? `${p}% là ${p === 25 ? "một phần tư" : p === 50 ? "một nửa" : "ba phần tư"}. Tính ${p === 75 ? `${n} : 4 × 3` : `${n} : ${100 / p}`}!` : p === 10 ? `10% là một phần mười. Tính ${n} : 10!` : `Lấy ${n} × ${p} : 100. 10% của ${n} g là ${so(n / 10)} g đấy!` }) }); };

// Tấm bột: mỗi hàng w viên, ngắt lấy số hàng.
T.tam = (r, lv, lop) => { const w = lop === 2 ? pick(r, [2, 5]) : lv === 1 ? pick(r, [3, 4]) : lv === 2 ? pick(r, [4, 6, 7]) : pick(r, [7, 8, 9]), h = lv === 1 ? int(r, 2, 6) : int(r, 3, 9), n = w * h;
  return { kind: "sheet", w, rows: Math.max(6, Math.min(10, h + int(r, 1, 3))), need: n, ask: `Cần ${n} viên. Mỗi hàng ${w} viên, ngắt mấy hàng?`, eq: `${w} × ? = ${n}`, sol: h, label: (k) => k + " hàng", done: `${w} × ${h} = ${n}`,
    judge: (k) => ({ ok: k === h, thay: `${w} × ${k} = ${w * k}, mà cần ${n}`, goi: k > h ? `Thừa ${k - h} hàng rồi. Bớt lại nhé!` : `Còn thiếu ${n - w * k} viên. Thêm ${h - k} hàng nữa!` }) }; };

// San phẳng các cột để tìm trung bình cộng.
T.san = (r, lv) => { const m = lv === 1 ? 2 : lv === 2 ? 3 : 4; let c, s; do { c = Array.from({ length: m }, () => int(r, 1, 9)); s = c.reduce((a, b) => a + b); } while (s % m || uniq(c).length < 2 || c.includes(s / m) && m < 4 || s / m < 2);
  const t = s / m;
  return { kind: "level", cols: c, max: 9, ask: `San ${m} cột cho bằng nhau. Mỗi cột cao mấy viên?`, eq: `(${c.join(" + ")}) : ${m}`, sol: t, label: () => "", done: `(${c.join(" + ")}) : ${m} = ${t}`,
    judge: (k) => ({ ok: k === t, thay: k > t ? `Không đủ bột để ${m} cột cùng cao ${k}` : `${m} cột cao ${k} thì còn dư ${s - k * m} viên`, goi: `Có tất cả ${s} viên. Chia đều cho ${m} cột!` }) }; };

// Dựng số bằng thanh chục và viên lẻ.
T.dung = (r, lv) => { const n = lv === 1 ? int(r, 11, 19) : lv === 2 ? int(r, 21, 59) : int(r, 41, 99), c = Math.floor(n / 10), d = n % 10;
  return { kind: "build", have: 0, need: n, ask: `Nặn số ${n} từ thanh chục và viên lẻ!`, eq: `${n} = ? chục ? đơn vị`, sol: [c, d], done: `${n} gồm ${c} chục và ${d} đơn vị`,
    judge: ([a, b]) => { const k = a * 10 + b; return { ok: k === n, thay: `Con nặn được ${k}, mà cần ${n}`, goi: a !== c ? `Số ${n} có ${c} chục, nên cần ${c} thanh${a > c ? ". Bấm Bớt lại nhé!" : ""}` : d === 0 ? `Số ${n} là số tròn chục, không cần viên lẻ` : `Số ${n} có ${d} đơn vị, nên cần ${d} viên lẻ` }; } }; };
T.them = (r, lv) => { let a, b; do { a = lv === 1 ? int(r, 11, 49) : int(r, 15, 68); b = lv === 1 ? int(r, 3, 19) : int(r, 12, 58); } while (a + b > 99 || (a % 10) + (b % 10) < 11 && lv > 1 || (a % 10) + (b % 10) < 10 || b % 10 === 0);
  const n = a + b;
  return { kind: "build", have: a, need: n, ask: `Có ${a} viên, cần ${n}. Thêm cho đủ!`, eq: `${a} + ? = ${n}`, sol: [Math.floor(b / 10), b % 10], done: `${a} + ${b} = ${n}`,
    judge: ([x, y]) => { const k = a + x * 10 + y; return { ok: k === n, thay: `${a} + ${x * 10 + y} = ${k}, mà cần ${n}`, goi: k > n ? `Thừa ${k - n} viên. Bấm Bớt lại nhé!` : `Còn thiếu ${n - k} viên. Thêm nữa nhé!` }; } }; };

// Dính mảnh vào chỗ trống. parts: chữ hoặc số thứ tự ô trống; pieces: các mảnh; accept(đáp án) chấm từng ô.
function slots(o) { const t = Object.assign({ kind: "slots", lang: "vi", inf: false }, o); t.nSlot = t.parts.filter((p) => typeof p === "number").length;
  const goi = (ans, bad) => typeof t.goi === "function" ? t.goi(ans, bad) : t.goi;
  t.lac = (ans) => t.kieu ? ans.map((a, i) => t.kieu[i].includes(a) ? -1 : i).filter((i) => i >= 0) : []; // mảnh nằm nhầm loại ô
  t.judge = (ans) => { const bad = t.check(ans); if (!bad.length) return { ok: true, bad, thay: "", goi: "" }; const l = t.lac(ans).filter((i) => bad.includes(i));
    if (l.length) return t.nguoc && t.nguoc(ans) ? { ok: false, bad: [0, 1], thay: "Đủ mảnh rồi, chỉ ngược chỗ thôi", goi: t.nguoc(ans) } : { ok: false, bad, thay: `"${ans[l[0]]}" không đứng ở chỗ này`, goi: goi(ans, [l[0]]) };
    return { ok: false, bad, thay: t.thay ? t.thay(ans) : "", goi: goi(ans, bad) }; }; return t; }
const khac = (sol) => (ans) => ans.map((a, i) => a === sol[i] ? -1 : i).filter((i) => i >= 0);
const CHUSO = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
T.tru = (r, lv) => { let a, b; do { a = int(r, lv === 1 ? 21 : 41, lv === 1 ? 60 : 98); b = int(r, lv === 1 ? 4 : 13, lv === 1 ? 29 : 79); } while (a - b < 10 || a % 10 >= b % 10);
  const c = a - b, sol = [...String(c)];
  return slots({ inf: true, so: true, parts: [`${a} − ${b} =`, 0, 1], pieces: CHUSO, sol, ask: `${a} viên, cho bạn ${b} viên. Còn bao nhiêu viên?`, eq: `${a} − ${b}`, done: `${a} − ${b} = ${c}`, check: khac(sol), thay: (x) => `${+x.join("")} + ${b} = ${+x.join("") + b}, chưa phải ${a}`,
    goi: (x, bad) => !bad.includes(1) ? `Đã mượn 1 chục, nên hàng chục còn ${Math.floor(a / 10) - 1}${b > 9 ? " − " + Math.floor(b / 10) : ""}` : `Lấy ${a % 10} trừ ${b % 10} không được. Mượn 1 chục: ${a % 10 + 10} − ${b % 10} = ${a % 10 + 10 - b % 10}` }); };
T.du = (r, lv) => { const d = lv === 1 ? pick(r, [2, 3, 5]) : lv === 2 ? pick(r, [3, 4, 5, 6]) : pick(r, [6, 7, 8, 9]), q = int(r, 2, lv === 1 ? 6 : 9), m = int(r, 1, d - 1), n = d * q + m, sol = [String(q), String(m)];
  return slots({ inf: true, so: true, parts: [`${n} : ${d} =`, 0, "dư", 1], pieces: CHUSO, sol, ask: `${n} viên bột, mỗi bạn ${d} viên. Được mấy bạn, dư mấy viên?`, eq: `${n} : ${d}`, done: `${n} : ${d} = ${q} (dư ${m})`, check: khac(sol), chia: [n, d],
    thay: ([x, y]) => +y >= d ? `Dư ${y} viên thì vẫn chia thêm được cho bạn nữa` : `${d} × ${x} + ${y} = ${d * x + +y}, mà có ${n}`, goi: ([x, y]) => +y >= d ? `Số dư phải bé hơn ${d} nhé!` : +x === q ? `${d} × ${q} = ${d * q}. Từ ${d * q} đến ${n} còn mấy viên?` : `Trong bảng nhân ${d}, tìm số gần ${n} nhất mà không quá ${n}` }); };

// Ghép tiếng: âm đầu, vần, thanh.
T.tieng = (r, lv, lop, used) => { const w = chon(r, B.TIENG, "tieng", used), [pic, cue, d, v, t, xd, xv, xt] = w, tu = ghepTieng(d, v, t), moVan = lv === 1 && xt.length > 1;
  const thanh = shuffle(r, uniq([t, ...xt])), pieces = [...shuffle(r, [d, xd]).map((x) => ({ s: 0, v: x })), ...(moVan ? [] : shuffle(r, [v, xv]).map((x) => ({ s: 1, v: x }))), ...thanh.map((x) => ({ s: 2, v: x }))];
  const sol = [d, v, t];
  return { kind: "syll", lang: "vi", pic, cue, tu, moVan, sol, pieces, key: tu + cue, ask: "Nặn tiếng cho đúng hình!", eq: cue.replace("_", "…"), done: Hoa(cue.replace("_", tu).toLowerCase()), say: cue.replace("_", tu),
    judge: (a) => { const bad = khac(sol)(a), ra = ghepTieng(a[0], a[1], a[2]); return { ok: !bad.length, bad, thay: `Con nặn ra "${ra}"`, goi: bad.includes(0) ? luatGoi(d, v, xd) : bad.includes(1) ? `Vần ở đây là "${v}". Đọc chậm lại nhé: ${tu}` : `Tiếng "${tu}" có ${t === 0 ? "thanh ngang, không mang dấu" : TENTHANH[t]}` }; } }; };
function luatGoi(d, v, xd) {
  const truoc = /^[iêe]/.test(v), cap = [d, xd].join();
  if (/^(c,k|k,c)$/.test(cap)) return truoc ? "Đứng trước i, e, ê thì viết k" : "Đứng trước a, ă, â, o, ô, ơ, u, ư thì viết c";
  if (/^(g,gh|gh,g)$/.test(cap)) return truoc ? "Đứng trước i, e, ê thì viết gh" : "Đứng trước a, ă, â, o, ô, ơ, u, ư thì viết g";
  if (/^(ng,ngh|ngh,ng)$/.test(cap)) return truoc ? "Đứng trước i, e, ê thì viết ngh" : "Đứng trước a, ă, â, o, ô, ơ, u, ư thì viết ng";
  return `Tiếng này bắt đầu bằng "${d}"`;
}
function chon(r, ds, ten, used) { used = used || {}; const u = used[ten] = used[ten] || []; let con = ds.map((_, i) => i).filter((i) => !u.includes(i)); if (!con.length) { const cuoi = u[u.length - 1]; u.length = 0; con = ds.map((_, i) => i).filter((i) => i !== cuoi); } const i = pick(r, con); u.push(i); return ds[i]; }
function tach(cau) { const p = []; let n = 0; cau.split("_").forEach((s, i, a) => { if (s) p.push(s); if (i < a.length - 1) p.push(n++); }); return p; }
T.luat = (r, lv, lop, used) => { const [pic, cum, sol, x, ca] = chon(r, B.LUAT, "luat", used), pieces = shuffle(r, uniq([...sol, ...x, ...sol.map((d) => ({ c: "k", k: "c", g: "gh", gh: "g", ng: "ngh", ngh: "ng" })[d]).filter(Boolean)]));
  const sau = cum.split("_").slice(1);
  return slots({ inf: true, chat: true, parts: tach(cum), pieces, sol, pic, ask: "Dính chữ còn thiếu vào!", eq: cum.replace(/_/g, "…"), done: Hoa(ca), say: ca, check: khac(sol), key: ca, thay: (a) => `Con nặn ra "${cum.replace("_", a[0]).replace("_", a[1])}"`,
    goi: (a, bad) => { const i = bad[0], xd = a[i], s = sau[i].normalize("NFD").replace(/[\u0300\u0301\u0303\u0309\u0323]/g, "").normalize("NFC"); return luatGoi(sol[i], s, ({ c: "k", k: "c", g: "gh", gh: "g", ng: "ngh", ngh: "ng" })[sol[i]] || xd); } }); };

// Cảnh diễn: ai làm gì.
const VAT = { cat: "mèo", dog: "chó", rabbit: "thỏ", bear: "gấu", pig: "lợn", frog: "ếch", elephant: "voi", monkey: "khỉ", duck: "vịt", penguin: "cánh cụt", turtle: "rùa" }, CON = Object.keys(VAT), VIEC = Object.keys(B.HANHDONG);
T.lamgi = (r, lv) => { const n = lv === 1 ? 2 : 3, w = sample(r, CON, n), v = sample(r, VIEC, 3), sol = [VAT[w[0]], B.HANHDONG[v[0]][1]];
  return slots({ parts: ["Bạn", 0, "đang", 1], pieces: shuffle(r, [...w.map((x) => VAT[x]), ...v.map((x) => B.HANHDONG[x][1])]), sol, kieu: [w.map((x) => VAT[x]), v.map((x) => B.HANHDONG[x][1])], canh: { kind: "act", who: w[0], act: v[0] },
    dien: (a) => ({ kind: "act", who: CON.find((c) => VAT[c] === a[0]), act: VIEC.find((x) => B.HANHDONG[x][1] === a[1]) }), ask: "Nặn câu cho giống tranh!", done: `Bạn ${sol[0]} đang ${sol[1]}.`, say: `Bạn ${sol[0]} đang ${sol[1]}`, check: khac(sol), thay: (a) => `"Bạn ${a[0]} đang ${a[1]}" ra tranh khác mất rồi`, goi: (a, bad) => bad[0] === 0 ? "Nhìn tranh xem là bạn nào?" : `Nhìn tranh xem bạn ${sol[0]} đang làm gì?` }); };

// Ngắt câu.
function words(o) { return Object.assign({ kind: "words", lang: "vi" }, o); }
T.haicau = (r, lv, lop, used) => { const c = chon(r, B.HAICAU, "haicau", used), [a, b] = c.split(" | "), w = (a + " " + b).split(" "), k0 = a.split(" ").length, sau = `${Hoa(a)}. ${Hoa(b)}.`;
  return words({ words: w, sol: k0, ask: "Đây là hai câu bị dính. Ngắt ra!", eq: "Câu 1 | Câu 2", done: sau, say: sau, sau: [Hoa(a) + ".", Hoa(b) + "."], ten: ["Câu 1", "Câu 2"], key: c,
    judge: (k) => ({ ok: k === k0, thay: `"${w.slice(0, k).join(" ")}" rồi "${w.slice(k).join(" ")}", nghe chưa xuôi`, goi: k < k0 ? "Câu thứ nhất chưa hết ý. Lấy thêm nhé!" : "Câu thứ nhất lấn sang câu thứ hai rồi. Lấy ít hơn nhé!" }) }); };
T.chuvi = (r, lv, lop, used) => { const c = chon(r, B.CHUVI, "chuvi", used), [a, b] = c.split(" | "), w = (a + " " + b).split(" "), k0 = a.split(" ").length;
  return words({ words: w, sol: k0, ask: "Ngắt giữa chủ ngữ và vị ngữ!", eq: "Chủ ngữ | Vị ngữ", done: `${a} | ${b}`, say: a + ", " + b, sau: [a, b], ten: ["Chủ ngữ", "Vị ngữ"], cham: true, key: c,
    judge: (k) => ({ ok: k === k0, thay: `Phần đầu của con là "${w.slice(0, k).join(" ")}"`, goi: k < k0 ? "Chủ ngữ trả lời Ai, Con gì, Cái gì? Lấy cho đủ cả cụm nhé!" : "Vị ngữ trả lời Làm gì, Thế nào, Là gì? Đừng để lẫn vào phần đầu!" }) }); };

// Dính cặp.
function pairs(r, ds, o) { const cards = []; ds.forEach((p, i) => { cards.push(Object.assign({ p: i, ben: 0 }, p[0])); cards.push(Object.assign({ p: i, ben: 1 }, p[1])); });
  return Object.assign({ kind: "pairs", lang: "vi", cards: shuffle(r, cards), sol: ds.length, judge: (i, j, cs) => cs[i].p === cs[j].p && i !== j }, o); }
const tdon = (t, xtra) => Object.assign({ t }, xtra);
T.dacdiem = (r, lv, lop, used) => { const g = chon(r, B.DACDIEM, "dacdiem", used); return pairs(r, g.map(([e, a, b]) => [tdon(a, { pic: e }), tdon(b)]), { ask: "Dính mỗi vật với đặc điểm của nó!", done: g.map((x) => x[1] + " " + x[2]).join(", "), goi: (a, c) => c.ben ? `Vật nào ${a} nhỉ?` : `"${a}" như thế nào nhỉ?`, key: g[0][1] + g[1][1] }); };
function theoNhom(r, kho, n, used, ten) { // mỗi nhóm nghĩa lấy một cặp
  const tat = []; for (const k of Object.keys(kho)) for (const p of kho[k]) tat.push([k, p]); const u = used ? used[ten] = used[ten] || [] : []; let con = shuffle(r, tat.filter(([, p]) => !u.includes(p[0]))); const ra = [], nhom = new Set();
  for (const ds of [con, shuffle(r, tat)]) for (const [k, p] of ds) if (ra.length < n && !nhom.has(k)) { nhom.add(k); ra.push(p); }
  if (con.length < n) u.length = 0; u.push(...ra.map((p) => p[0])); return ra; }
T.trainghia = (r, lv, lop, used) => { const g = theoNhom(r, B.TRAINGHIA, lv === 1 ? 3 : 4, used, "trai"); return pairs(r, g.map(([a, b]) => [tdon(a), tdon(b)]), { ask: "Dính các cặp từ trái nghĩa!", done: g.map((x) => x.join(" – ")).join(", "), goi: (a) => `Ngược với "${a}" là gì nhỉ?` }); };
T.cungnghia = (r, lv, lop, used) => { const g = theoNhom(r, B.CUNGNGHIA, lv === 1 ? 3 : 4, used, "cung"); return pairs(r, g.map(([a, b]) => [tdon(a), tdon(b)]), { ask: "Dính các cặp từ cùng nghĩa!", done: g.map((x) => x.join(" = ")).join(", "), goi: (a) => `Từ nào có nghĩa giống "${a}"?` }); };
T.thanhngu = (r, lv, lop, used) => { let g = [], u = used ? used.tn = used.tn || [] : [], n = lv === 3 ? 4 : 3; const xung = (a, b) => B.KHONGCHUNG.some((c) => c.includes(a) && c.includes(b));
  for (const ds of [shuffle(r, B.THANHNGU.filter((x) => !u.includes(x[0]))), shuffle(r, B.THANHNGU)]) for (const x of ds) if (g.length < n && !g.some((y) => y[0] === x[0] || xung(x[0], y[0]))) g.push(x);
  if (u.length + n > B.THANHNGU.length - 4) u.length = 0; u.push(...g.map((x) => x[0]));
  return pairs(r, g.map(([a, b]) => [tdon(a + "…"), tdon("…" + b)]), { dai: true, ask: "Dính hai nửa thành ngữ, tục ngữ!", done: g.map((x) => x[0] + (x[2] || "") + " " + x[1]).join("; "), goi: (a) => `"${a.replace(/…/g, "")}" đi với vế nào nhỉ?` }); };
T.cap10 = (r, lv) => { const tong = lv === 3 ? 10 : lv === 2 ? pick(r, [8, 9, 10]) : pick(r, [6, 7, 8]), a = sample(r, Array.from({ length: Math.ceil(tong / 2) - 1 }, (_, i) => i + 1), 3); while (a.length < 3) { const c = tong / 2; if (Number.isInteger(c) && !a.includes(c)) a.push(c); else break; }
  return pairs(r, a.map((x) => [tdon(String(x), { vien: x }), tdon(String(tong - x), { vien: tong - x })]), { so: true, tong, ask: `Dính hai cục cho được ${tong}!`, done: a.map((x) => `${x} + ${tong - x} = ${tong}`).join(", "), goi: (t) => `${t} cộng mấy bằng ${tong}?` }); };
T.bangnhau = (r, lv, lop) => { let g;
  if (lop === 4) { const g0 = sample(r, [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [1, 5], [5, 6]], 3); g = g0.map(([a, b]) => { const k = pick(r, lv === 1 ? [2] : [2, 3, 4]); return [`${a}/${b}`, `${a * k}/${b * k}`]; }); }
  else g = sample(r, lv === 1 ? [["1/2", "0,5"], ["1/4", "0,25"], ["3/4", "0,75"], ["1/5", "0,2"], ["1/10", "0,1"], ["3/10", "0,3"]] : [["0,5", "50%"], ["1/4", "25%"], ["3/4", "75%"], ["0,2", "20%"], ["0,07", "7%"], ["7/10", "0,7"], ["2/5", "0,4"], ["1/8", "0,125"], ["0,9", "90%"], ["3/5", "60%"]], lv === 3 ? 4 : 3);
  return pairs(r, g.map(([a, b]) => [tdon(a), tdon(b)]), { so: true, ask: "Dính hai cục bằng nhau!", done: g.map((x) => x.join(" = ")).join(", "), goi: (t) => { if (lop === 4) { const [x, y] = t.split("/").map(Number); return gcd(x, y) > 1 ? `Rút gọn thử xem, ${t} bằng phân số nào?` : `Nhân cả tử và mẫu của ${t} với 2, 3 hoặc 4 thử xem!`; } return /%/.test(t) ? `${t} là ${t.replace("%", "")}/100` : t.includes("/") ? `Lấy tử số chia cho mẫu số: ${t.replace("/", " : ")}` : t === "0,125" ? "Lấy 1 : 8 xem được bao nhiêu nhé!" : `Đọc ${t} xem là mấy phần mười, mấy phần trăm nhé!`; } }); };

// Dấu câu, từ loại, kết từ.
const TENDAU = { ".": "câu kể", "?": "câu hỏi", "!": "câu cảm" };
T.daucau = (r, lv, lop, used) => { const d = sample(r, [".", "?", "!"], 2), c = d.map((x) => chon(r, B.DAUCAU[x], "dau" + x, used));
  return slots({ inf: true, chat: true, dong: true, parts: [c[0], 0, c[1], 1], pieces: [".", "?", "!"], sol: d, to: true, ask: "Dính dấu câu vào cuối mỗi câu!", done: `${c[0]}${d[0]} ${c[1]}${d[1]}`, say: `${c[0]}${d[0]} ${c[1]}${d[1]}`, check: khac(d), thay: (a) => { const i = a[0] !== d[0] ? 0 : 1; return `"${c[i]}${a[i]}" đọc lên chưa đúng giọng`; },
    goi: (a, bad) => { const i = bad[0]; return d[i] === "?" ? "Câu này để hỏi, có từ hỏi đấy!" : d[i] === "!" ? `Có từ "${c[i].split(",")[0]}" ở đầu, câu này bày tỏ cảm xúc!` : "Câu này chỉ kể lại một việc thôi!"; } }); };
T.tuloai = (r, lv) => { const ten = Object.keys(B.TULOAI), w = ten.map((k) => sample(r, B.TULOAI[k], lv === 1 ? 1 : 2)), ds = lv === 1 ? [...w.flat(), sample(r, B.TULOAI[ten[1]], 6).find((x) => !w.flat().includes(x))] : w.flat();
  const loai = (t) => ten.find((k) => B.TULOAI[k].includes(t)), sol = w.map((x) => x[0]);
  return slots({ bat: ten, parts: [0, 1, 2], pieces: shuffle(r, ds), sol, ask: "Mỗi bát một từ, đúng loại nhé!", done: sol.map((x, i) => `${x}: ${ten[i].toLowerCase()}`).join(", "), check: (a) => a.map((x, i) => loai(x) === ten[i] ? -1 : i).filter((i) => i >= 0),
    ghi: (a) => a.map((x, i) => `${x}: ${ten[i].toLowerCase()}`).join(", "), thay: (a) => { const i = a.findIndex((x, k) => loai(x) !== ten[k]); return `"${a[i]}" không phải ${ten[i].toLowerCase()}`; }, goi: () => "Danh từ gọi tên sự vật, động từ chỉ hoạt động, tính từ chỉ đặc điểm" }); };
T.kettu = (r, lv, lop, used) => { const [cau, a, b, x] = chon(r, B.KETTU, "kettu", used), sol = [a, b], day = cau.replace("_", a).replace("_", b);
  const nghia = { "Vì": "Vế đầu là nguyên nhân, vế sau là kết quả", "Tuy": "Hai vế trái ngược với nhau", "Nếu": "Vế đầu là điều kiện, vế sau là kết quả sẽ có", "không những": "Cả hai điều đều tốt, điều sau thêm vào điều trước" }[a];
  return slots({ parts: tach(cau), pieces: shuffle(r, [a, b, ...x]), sol, cau: true, ask: "Dính cặp kết từ cho câu hợp nghĩa!", done: day, say: day, check: khac(sol), key: cau, thay: (s) => `"${s[0]}… ${s[1]}…" ở đây chưa hợp nghĩa`, goi: nghia }); };

// ---------- Tiếng Anh ----------
const art = (w) => (/^[aeiou]/.test(w) ? "an " : "a ") + w;
const en = (o) => slots(Object.assign({ lang: "en" }, o));
T.mauvat = (r, lv) => { const c = pick(r, Object.keys(B.MAU)), xc = sample(r, B.MAUXA[c], lv === 1 ? 1 : 2), w = sample(r, CON, 3), sol = [c, w[0]];
  return en({ parts: [0, 1], pieces: shuffle(r, [c, ...xc, ...w]), sol, kieu: [[c, ...xc], w], canh: { kind: "act", who: w[0], col: c }, dien: (a) => ({ kind: "act", who: a[1], col: a[0] }), ask: "Nặn bạn này bằng tiếng Anh!", done: `${art(c)} ${w[0]}: ${B.CONVAT[w[0]][1]} màu ${B.MAU[c][0]}`, say: `${art(c)} ${w[0]}`, check: khac(sol),
    thay: (a) => `${a[0]} ${a[1]} là ${B.CONVAT[a[1]][1]} màu ${B.MAU[a[0]][0]}`, goi: (a, bad) => bad[0] === 0 ? `Màu ${B.MAU[c][0]} tiếng Anh là ${c}` : `${Hoa(B.CONVAT[w[0]][1])} tiếng Anh là ${w[0]}` }); };
T.demvat = (r, lv) => { const max = lv === 1 ? 5 : lv === 2 ? 8 : 10, n = int(r, 2, max), x = sample(r, Array.from({ length: max - 1 }, (_, i) => i + 2).filter((k) => k !== n), 2), w = sample(r, CON, lv === 1 ? 2 : 3), P = (k) => B.CONVAT[k][0], sol = [B.SO[n], P(w[0])];
  return en({ parts: [0, 1], pieces: shuffle(r, [B.SO[n], ...x.map((k) => B.SO[k]), ...w.map(P)]), sol, kieu: [[n, ...x].map((k) => B.SO[k]), w.map(P)], canh: { kind: "count", who: w[0], n }, dien: (a) => ({ kind: "count", who: w.find((k) => P(k) === a[1]), n: B.SO.indexOf(a[0]) }), ask: "Có mấy bạn? Nặn bằng tiếng Anh!", done: `${sol.join(" ")}: ${n} ${B.CONVAT[w[0]][1]}`, say: sol.join(" "), check: khac(sol),
    thay: (a) => `${a.join(" ")} là ${B.SO.indexOf(a[0])} ${B.CONVAT[w.find((k) => P(k) === a[1])][1]}`, goi: (a, bad) => bad[0] === 0 ? `Đếm xem: có ${n} bạn. ${n} là ${B.SO[n]}` : `Nhiều ${B.CONVAT[w[0]][1]} là ${P(w[0])}` }); };
T.tuhinh = (r, lv, lop, used) => { const kho = B.TUHINH[lop], u = used ? used["th" + lop] = used["th" + lop] || [] : [], n = lv === 1 ? 3 : 4, g = [], gan = (a, b) => B.GANNHAU.some((c) => c.includes(a) && c.includes(b));
  for (const ds of [shuffle(r, kho.filter((x) => !u.includes(x[1]))), shuffle(r, kho)]) for (const x of ds) if (g.length < n && !g.some((y) => y[1] === x[1] || gan(x[1], y[1]))) g.push(x);
  if (u.length + n > kho.length - 4) u.length = 0; u.push(...g.map((x) => x[1]));
  return pairs(r, g.map(([e, w, vi]) => [{ pic: e, t: "", ten: vi }, tdon(w, { en: true })]), { lang: "en", ask: "Dính từ tiếng Anh vào đúng hình!", done: g.map((x) => `${x[1]}: ${x[2]}`).join(", "), say: g.map((x) => x[1]).join(", "), goi: (a, c) => { const x = g[c.p]; return `${Hoa(x[2])} tiếng Anh là ${x[1]}`; } }); };
T.quanao = (r, lv) => { const cz = pick(r, ["big", "small"]), c = pick(r, Object.keys(B.MAU)), xc = pick(r, B.MAUXA[c]), it = sample(r, Object.keys(B.QUANAO), lv === 1 ? 2 : 3), sol = [cz, c, it[0]], vi = (a) => `${B.QUANAO[a[2]]} ${a[0] === "big" ? "to" : "nhỏ"} màu ${B.MAU[a[1]][0]}`;
  return en({ parts: [0, 1, 2], pieces: shuffle(r, ["big", "small", c, xc, ...it]), sol, kieu: [["big", "small"], [c, xc], it], canh: { kind: "wear", item: it[0], size: cz, col: c }, dien: (a) => ({ kind: "wear", item: a[2], size: a[0], col: a[1] }), nguoc: (a) => a[1] === cz && a[0] === c && a[2] === it[0] ? `Tiếng Anh nói cỡ trước, màu sau: ${cz} ${c}` : "", ask: "Nặn món đồ trong tranh!", done: `${sol.join(" ")}: ${vi(sol)}`, say: (it[0] === "shoes" ? "" : art(cz).replace(cz, "")) + sol.join(" "), check: khac(sol),
    thay: (a) => `${a.join(" ")} là ${vi(a)}`, goi: (a, bad) => [`${cz} là ${cz === "big" ? "to" : "nhỏ"}. Tiếng Anh nói cỡ trước, màu sau`, `Màu ${B.MAU[c][0]} tiếng Anh là ${c}`, `${Hoa(B.QUANAO[it[0]])} tiếng Anh là ${it[0]}`][bad[0]] }); };
T.dochoi = (r, lv) => { const n = lv === 1 ? int(r, 6, 10) : lv === 2 ? int(r, 11, 15) : int(r, 13, 20), x = sample(r, [n - 1, n + 1, n - 2, n + 2].filter((k) => k > 1 && k <= 20), 2), d = sample(r, B.DOCHOI, 2), sol = [B.SO[n], d[0][2]];
  return en({ parts: [0, 1], pieces: shuffle(r, [B.SO[n], ...x.map((k) => B.SO[k]), d[0][2], d[0][1], d[1][2]]), sol, kieu: [[n, ...x].map((k) => B.SO[k]), [d[0][2], d[0][1], d[1][2]]], canh: { kind: "count", pic: d[0][0], n }, dien: (a) => ({ kind: "count", pic: a[1] === d[1][2] ? d[1][0] : d[0][0], n: B.SO.indexOf(a[0]) }), ask: "Có bao nhiêu món đồ chơi?", done: `${sol.join(" ")}: ${n} ${d[0][3]}`, say: sol.join(" "), check: khac(sol),
    thay: (a) => a[1] === d[0][1] ? `"${a[1]}" chỉ dùng khi có một món` : `${a.join(" ")} là ${B.SO.indexOf(a[0])} ${a[1] === d[0][2] ? d[0][3] : d[1][3]}`, goi: (a, bad) => bad[0] === 0 ? `Đếm được ${n}. ${n} là ${B.SO[n]}` : a[1] === d[0][1] ? "Từ hai món trở lên thì thêm s ở cuối" : `Nhiều ${d[0][3]} là ${d[0][2]}` }); };
T.odau = (r, lv) => { const o = pick(r, Object.keys(B.DODAC)), p = pick(r, B.DODAC[o][1]), w = pick(r, CON), xo = sample(r, Object.keys(B.DODAC).filter((k) => k !== o), lv === 1 ? 1 : 2), sol = [p, o], vi = (a) => `${Hoa(B.CONVAT[w][1])} ở ${B.GIOITU[a[0]]} ${B.DODAC[a[1]][0]}`;
  return en({ parts: [`The ${w} is`, 0, "the", 1], pieces: shuffle(r, ["in", "on", "under", o, ...xo]), sol, kieu: [["in", "on", "under"], [o, ...xo]], cau: true, canh: { kind: "pos", who: w, prep: p, obj: o }, dien: (a) => ({ kind: "pos", who: w, prep: a[0], obj: a[1] }), ask: "Bạn ấy ở đâu? Nặn câu giống tranh!", done: `The ${w} is ${p} the ${o}. ${vi(sol)}.`, say: `The ${w} is ${p} the ${o}.`, check: khac(sol), thay: (a) => `Câu của con: ${vi(a).charAt(0).toLowerCase() + vi(a).slice(1)}`, goi: (a, bad) => bad[0] === 0 ? `Ở ${B.GIOITU[p]} là ${p}` : `${Hoa(B.DODAC[o][0])} là ${o}` }); };
T.isare = (r, lv) => { const n = r() < 0.4 ? 1 : int(r, 2, lv === 1 ? 4 : 8), w = pick(r, CON), [ws, vi] = [B.CONVAT[w][0], B.CONVAT[w][1]]; let m; do m = int(r, 1, lv === 1 ? 4 : 8); while (m === n || (m === 1 && n === 1)); const sol = [n === 1 ? "is" : "are", B.SO[n], n === 1 ? w : ws];
  return en({ parts: ["There", 0, 1, 2], pieces: shuffle(r, ["is", "are", B.SO[n], B.SO[m], w, ws]), sol, kieu: [["is", "are"], [B.SO[n], B.SO[m]], [w, ws]], cau: true, canh: { kind: "count", who: w, n }, dien: (a) => ({ kind: "count", who: w, n: B.SO.indexOf(a[1]) }), ask: "Trong tranh có mấy bạn? Nặn thành câu!", done: `There ${sol.join(" ")}. Có ${n} ${vi}.`, say: `There ${sol.join(" ")}.`, check: khac(sol),
    thay: (a) => `"There ${a.join(" ")}" chưa khớp`, goi: (a, bad) => bad.includes(1) ? `Đếm lại nhé: có ${n} bạn. ${n} là ${B.SO[n]}` : n === 1 ? `Chỉ có một nên dùng is và ${w}, không thêm s` : `Có nhiều hơn một nên dùng are và ${ws}, có s` }); };
T.can = (r, lv) => { const p = pick(r, B.LAMDUOC), ten = { fish: "con cá", bird: "con chim" }, vi = (w) => ten[w] || B.CONVAT[w][1], xw = sample(r, [...CON, "fish", "bird"].filter((k) => k !== p[0] && !(k === "bird" && ["duck", "penguin"].includes(p[0]))), lv === 1 ? 1 : 2), xv = sample(r, VIEC.filter((k) => k !== p[1] && k !== "sleep"), 2), sol = [p[0], p[1]];
  return en({ parts: ["The", 0, "can", 1], pieces: shuffle(r, [p[0], ...xw, p[1], ...xv]), sol, kieu: [[p[0], ...xw], [p[1], ...xv]], cau: true, canh: { kind: "act", who: p[0], act: p[1] }, dien: (a) => ({ kind: "act", who: a[0], act: a[1] }), ask: "Bạn ấy biết làm gì? Nặn câu giống tranh!", done: `The ${p[0]} can ${p[1]}. ${Hoa(vi(p[0]))} biết ${B.HANHDONG[p[1]][1]}.`, say: `The ${p[0]} can ${p[1]}.`, check: khac(sol), thay: (a) => `Câu của con: ${vi(a[0])} biết ${B.HANHDONG[a[1]][1]}`, goi: (a, bad) => bad[0] === 0 ? `Trong tranh là ${vi(p[0])}: ${p[0]}` : `${Hoa(B.HANHDONG[p[1]][1])} là ${p[1]}` }); };
T.nghe = (r, lv, lop, used) => { const u = used ? used.nghe = used.nghe || [] : [], n = lv === 1 ? 3 : 4, con = shuffle(r, B.NGHE.filter((x) => !u.includes(x[1]))), g = con.slice(0, n); if (g.length < n) { u.length = 0; for (const x of shuffle(r, B.NGHE)) if (g.length < n && !g.includes(x)) g.push(x); } u.push(...g.map((x) => x[1]));
  return pairs(r, g.map((x) => [tdon(x[1], { pic: x[0], en: true }), tdon(x[2], { en: true })]), { lang: "en", ask: "Ai làm việc ở đâu? Dính vào nhau!", done: g.map((x) => `${x[1]} – ${x[2]}`).join(", "), say: g.map((x) => `${x[1]}, ${x[2]}`).join(". "), goi: (a, c) => { const x = g[c.p]; return `${x[1]} là ${x[3]}, làm việc ${x[4]}: ${x[2]}`; } }); };
T.homqua = (r, lv, lop, used) => { const x = chon(r, B.HOMQUA, "homqua", used), [e, v, xv, o, vi] = x, xo = sample(r, uniq(B.HOMQUA.filter((y) => y[0] !== e && y[3] !== o && !(B.KHONGLAN[o] || []).includes(y[3])).map((y) => y[3])), 2), sol = [v, o];
  return en({ parts: ["Yesterday, I", 0, 1], pieces: shuffle(r, [v, ...xv, o, ...xo]), sol, kieu: [[v, ...xv], [o, ...xo]], cau: true, canh: { kind: "emoji", ds: [e], lich: true }, ask: "Hôm qua tớ làm gì? Nặn câu giống tranh!", done: `Yesterday, I ${v} ${o}. ${vi}`, say: `Yesterday, I ${v} ${o}.`, check: khac(sol), key: v + o, thay: (a) => `"${a.join(" ")}" chưa khớp với tranh hôm qua`, goi: (a, bad) => bad[0] === 0 ? `Chuyện hôm qua dùng thì quá khứ: ${xv[0].split(" ")[0]} đổi thành ${v.split(" ")[0]}` : `Nhìn tranh: ${o}` }); };
T.dibang = (r, lv) => { const n = sample(r, B.NOIDEN, 3), p = sample(r, B.PHUONGTIEN, 3), sol = [n[0][1], p[0][1]];
  return en({ parts: ["We will go to the", 0, "by", 1], pieces: shuffle(r, [...n.map((x) => x[1]), ...p.map((x) => x[1])]), sol, kieu: [n.map((x) => x[1]), p.map((x) => x[1])], cau: true, canh: { kind: "emoji", ds: [p[0][0], "→", n[0][0]] }, dien: (a) => ({ kind: "emoji", ds: [(p.find((x) => x[1] === a[1]) || n.find((x) => x[1] === a[1]))[0], "→", (n.find((x) => x[1] === a[0]) || p.find((x) => x[1] === a[0]))[0]] }), ask: "Mình sẽ đi đâu, bằng gì?", done: `We will go to the ${sol[0]} by ${sol[1]}. Mình sẽ đi ${n[0][2]} bằng ${p[0][2]}.`, say: `We will go to the ${sol[0]} by ${sol[1]}.`, check: khac(sol), thay: () => "Hai tranh chưa giống nhau", goi: (a, bad) => bad[0] === 0 ? `${Hoa(n[0][2])} là ${n[0][1]}` : `Đi bằng ${p[0][2]} là by ${p[0][1]}` }); };
T.trangtu = (r, lv) => { const w = sample(r, CON, 2), v = sample(r, ["run", "swim", "fly", "jump"], 2), a0 = pick(r, ["quickly", "slowly"]), sol = [w[0], B.HANHDONG[v[0]][0], a0], VI = { quickly: "nhanh", slowly: "chậm" }, dv = (ing) => VIEC.find((k) => B.HANHDONG[k][0] === ing);
  return en({ parts: ["The", 0, "is", 1, 2], pieces: shuffle(r, [...w, ...v.map((k) => B.HANHDONG[k][0]), "quickly", "slowly"]), sol, kieu: [w, v.map((k) => B.HANHDONG[k][0]), ["quickly", "slowly"]], cau: true, canh: { kind: "act", who: w[0], act: v[0], adv: a0 }, dien: (a) => ({ kind: "act", who: a[0], act: dv(a[1]), adv: a[2] }), ask: "Ai đang làm gì, nhanh hay chậm?", done: `The ${sol[0]} is ${sol[1]} ${a0}. ${Hoa(B.CONVAT[w[0]][1])} đang ${B.HANHDONG[v[0]][1]} ${VI[a0]}.`, say: `The ${sol[0]} is ${sol[1]} ${a0}.`, check: khac(sol), thay: (a) => `Câu của con: ${B.CONVAT[a[0]][1]} đang ${B.HANHDONG[dv(a[1])][1]} ${VI[a[2]]}`, goi: (a, bad) => [`Trong tranh là ${B.CONVAT[w[0]][1]}: ${w[0]}`, `Đang ${B.HANHDONG[v[0]][1]} là ${sol[1]}`, `${a0 === "quickly" ? "Có tia chớp là nhanh: quickly" : "Có ốc sên là chậm: slowly"}`][bad[0]] }); };

// ---------- Chương trình: mỗi môn, mỗi lớp ba dạng ----------
const MON = { toan: { ten: "Toán", lop: { 1: ["bu", "dung", "bot", "cap10"], 2: ["them", "tam", "tru"], 3: ["tam", "du", "phan"], 4: ["frac", "san", "bangnhau"], 5: ["dec", "pct", "bangnhau"] } },
  tv: { ten: "Tiếng Việt", lop: { 1: ["tieng", "luat"], 2: ["lamgi", "haicau", "dacdiem"], 3: ["trainghia", "daucau", "cungnghia"], 4: ["chuvi", "tuloai", "thanhngu"], 5: ["kettu", "thanhngu", "cungnghia"] } },
  ta: { ten: "Tiếng Anh", lop: { 1: ["mauvat", "demvat", "tuhinh"], 2: ["quanao", "dochoi", "tuhinh"], 3: ["odau", "isare", "tuhinh"], 4: ["can", "nghe", "homqua"], 5: ["dibang", "trangtu", "tuhinh"] } } };
const TENKN = { bu: "Bù cho đủ, tới 10", bot: "Bớt đi, tới 10", dung: "Chục và đơn vị", cap10: "Cặp số cộng lại", them: "Cộng có nhớ", tam: "Bảng nhân", tru: "Trừ có nhớ", du: "Chia có dư", phan: "Một phần mấy của một số", frac: "Phân số", san: "Trung bình cộng", bangnhau: "Phân số và số bằng nhau", dec: "Số thập phân", pct: "Tỉ số phần trăm",
  tieng: "Ghép âm, vần, thanh", luat: "Viết c/k, g/gh, ng/ngh", lamgi: "Từ chỉ sự vật, hoạt động", haicau: "Ngắt câu", dacdiem: "Từ chỉ đặc điểm", trainghia: "Từ trái nghĩa", cungnghia: "Từ đồng nghĩa", daucau: "Dấu cuối câu", chuvi: "Chủ ngữ, vị ngữ", tuloai: "Danh từ, động từ, tính từ", thanhngu: "Thành ngữ, tục ngữ", kettu: "Kết từ nối vế câu",
  mauvat: "Màu và con vật", demvat: "Số đếm và con vật", tuhinh: "Từ và hình", quanao: "Cỡ, màu, quần áo", dochoi: "Số đến 20, đồ chơi", odau: "in, on, under", isare: "There is, There are", can: "can + việc biết làm", nghe: "Nghề và nơi làm", homqua: "Thì quá khứ đơn", dibang: "will go, by + xe", trangtu: "Trạng từ quickly, slowly" };

function make(id, lop, lv, r, used) { const t = T[id](r, Math.max(1, Math.min(3, lv)), lop, used); t.skill = id; t.lop = lop; t.lv = lv; t.key = id + ":" + (t.key || t.done); return t; }
const SOBAI = 6; // mỗi lượt sáu miếng bột
// Kế hoạch một lượt: xen kẽ các dạng, miếng cuối quay lại dạng bé vướng.
function dang(mon, lop, buoc, vuong) { const k = MON[mon].lop[lop]; if (buoc === SOBAI - 1 && vuong && k.includes(vuong)) return vuong; return k[buoc % k.length]; }

// ---------- Tiến độ ----------
const BAN = [ // 12 bạn, mỗi khu bốn bạn
  { id: "trau", ten: "Trâu Mập", loai: "buffalo", mon: "toan" }, { id: "heo", ten: "Heo Hồng", loai: "pig", mon: "toan" }, { id: "voi", ten: "Voi Tơ", loai: "elephant", mon: "toan" }, { id: "khi", ten: "Khỉ Nghịch", loai: "monkey", mon: "toan" },
  { id: "meo", ten: "Mèo Mướp", loai: "cat", mon: "tv" }, { id: "vit", ten: "Vịt Vàng", loai: "duck", mon: "tv" }, { id: "ech", ten: "Ếch Cốm", loai: "frog", mon: "tv" }, { id: "rua", ten: "Rùa Rêu", loai: "turtle", mon: "tv" },
  { id: "tho", ten: "Thỏ Bông", loai: "rabbit", mon: "ta" }, { id: "gau", ten: "Gấu Mật", loai: "bear", mon: "ta" }, { id: "cun", ten: "Cún Nâu", loai: "dog", mon: "ta" }, { id: "cut", ten: "Cánh Cụt Lạch Bạch", loai: "penguin", mon: "ta" },
];
const DO = [ // 12 món đồ cho làng, mỗi khu bốn món
  { id: "coixay", ten: "Cối Xay Gió", mon: "toan" }, { id: "nhanam", ten: "Nhà Nấm", mon: "toan" }, { id: "xichdu", ten: "Xích Đu", mon: "toan" }, { id: "vuonhoa", ten: "Vườn Hoa", mon: "toan" },
  { id: "caycoi", ten: "Cây Cổ Thụ", mon: "tv" }, { id: "denlong", ten: "Đèn Lồng", mon: "tv" }, { id: "aosen", ten: "Ao Sen", mon: "tv" }, { id: "dieugiay", ten: "Diều Giấy", mon: "tv" },
  { id: "thuyen", ten: "Thuyền Buồm", mon: "ta" }, { id: "hainang", ten: "Hải Đăng", mon: "ta" }, { id: "khinhkhi", ten: "Khinh Khí Cầu", mon: "ta" }, { id: "cauvong", ten: "Cầu Vồng", mon: "ta" },
];
const MOI = () => ({ v: 1, lop: 0, xong: {}, dang: {}, kn: {}, used: {}, mute: false, nhac: true, doc: true, thay: {}, luot: 0, noi: {}, loi: {}, ngay: "", cuoi: 0 });
function docLuu(s) { try { const o = JSON.parse(s); if (!o || o.v !== 1) return MOI(); const m = MOI(); for (const k in m) if (typeof o[k] === typeof m[k] && o[k] !== null) m[k] = o[k]; if (![0, 1, 2, 3, 4, 5].includes(m.lop)) m.lop = 0; return m; } catch (e) { return MOI(); } }
function muc(S, lop, id) { const k = lop + id; return S.kn[k] || (S.kn[k] = { n: 0, dau: 0, lv: 1, run: 0, hut: 0 }); }
// Ghi một miếng xong. lan = số lần thử (1 là đúng ngay). Đúng ngay ba lần thì khó hơn; hai miếng liền phải thử từ ba lần thì dễ lại.
function ghi(S, lop, id, lan) { const k = muc(S, lop, id); k.n++; if (lan === 1) { k.dau++; k.hut = 0; if (++k.run >= 3 && k.lv < 3) { k.lv++; k.run = 0; } } else { k.run = 0; if (lan >= 3) { if (++k.hut >= 2 && k.lv > 1) { k.lv--; k.hut = 0; } } else k.hut = 0; } return k; }

const G = { rng, so, ghepTieng, viTri, TENTHANH, T, MON, TENKN, make, dang, SOBAI, BAN, DO, MOI, docLuu, muc, ghi, shuffle, pick, int, uniq, VAT, CON, VIEC, B, art, Hoa };
if (typeof module !== "undefined" && module.exports) module.exports = G; else root.BotDeo = G;
})(typeof window !== "undefined" ? window : globalThis);

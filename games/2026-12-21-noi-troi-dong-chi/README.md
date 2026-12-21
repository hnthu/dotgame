# Nồi Trôi Đông Chí · 21/12/2026

Game canh thời điểm tiếng Việt, chơi bằng một chạm trên điện thoại hoặc máy tính. Đêm Đông chí (22/12/2026), bạn đứng bên nồi nước sôi ở quán vỉa hè phố cổ, tuyết nhân tạo rơi, dây đèn Noel nhấp nháy. Bánh trôi chìm xuống rồi nổi lên và chín dần. Chạm vớt đúng lúc viên vừa chín tới để múc đủ bát cho khách, trước khi bánh nứt.

Mở `index.html` (giữ cùng thư mục với `game.js`, `ui.js`, `style.css`) hoặc chơi trên [GitHub Pages](https://hnthu.github.io/dotgame/games/2026-12-21-noi-troi-dong-chi/). Không cần mạng, tài khoản hay thư viện ngoài. Hình vẽ bằng canvas, âm thanh tự tổng hợp bằng Web Audio. Chỉ lưu điểm kỷ lục trong trình duyệt, không theo dõi, không quảng cáo, không thanh toán.

## Luật chơi

- Mỗi viên có một vòng tiến độ đầy dần theo độ chín. Viên còn chìm thì mờ và chưa vớt được.
- Chạm viên có dấu **✓** (vòng xanh) để vớt: **chín**, 10 điểm.
- Đợi tới dấu **★** (vòng vàng, viên phồng lên): **chín tới**, 30 điểm. Chín tới liên tiếp thì cộng chuỗi x2, x3… tối đa x5.
- Dấu **!** cạnh ★ nghĩa là bánh sắp nứt, vớt ngay vẫn được tính chín tới.
- Vớt lúc còn sống, hoặc để bánh nứt, là mất một lượt. Hết 3 lượt là dọn hàng. Riêng bát đầu tiên là lúc làm quen: vớt sớm chỉ bị nhắc, không mất lượt.
- Khách gọi một loại bánh (nếp trắng, gấc, lá dứa). Vớt đúng loại thì điểm ×2. Đủ 5 viên là bưng một bát, được thưởng theo số viên đúng món.
- Bát 5 viên toàn chín tới là **bát hoàn hảo**: +100 và được thêm một lượt (tối đa 3). Cứ khách thứ năm là khách quen, thưởng thêm 50 nếu có ít nhất 3 viên đúng món.
- Chạm chỗ nước trống để **khuấy**: cả nồi chín nhanh thêm một chút, nhưng khuấy không bao giờ làm bánh nứt. Chạm hụt sát một viên thì không tính là khuấy.
- Máy tính: phím 1–6 vớt theo chiều kim đồng hồ từ trên cùng bên trái, phím cách để khuấy.
- Rời tab thì nồi tạm dừng.

Độ khó tăng theo số bát đã bưng, không theo thời gian: bánh chín nhanh hơn (từ 5,2 giây xuống sàn 1,3 giây), nồi chứa nhiều viên hơn (3 lên 6), bánh thả dày hơn, và khoảng "chín" an toàn hẹp dần nên chơi chắc mãi cũng không trụ được vô tận. Luật sinh bánh không để quá 2 viên cùng tới lúc chín tới trong 0,8 giây.

## Cách làm game hôm nay

Một nhóm nhiều vai làm việc độc lập, mỗi vai là một phiên làm việc riêng, để tránh ý kiến chủ quan của một người.

### 1. Trend tham khảo (hai người tìm riêng)

Game và casual:
- Dòng xếp màu băng chuyền vẫn đứng đầu nhưng doanh thu giảm (Pixel Flow! giảm 26,6% so với quý trước). Hôm qua đã làm kiểu này nên tránh: [Mobidictum, 17/11/2026](https://mobidictum.com/?p=410614).
- Game giải đố mũi tên và khối tăng mạnh năm 2026: [PocketGamer.biz](https://www.pocketgamer.biz/puzzle-games-rise-as-mobile-genres-compete-for-attention-in-2026/).
- Game "lỗ nuốt vật" ăn và lớn dần đang tăng: [AppMagic, quý 3/2026](https://appmagic.rocks/blog/Hybridcasual-Puzzles-Q32026).
- Game idle bùng nổ trên Steam, Bongo Cat đạt 210 nghìn người chơi cùng lúc tháng 12: [DLCompare, 8/12/2026](https://www.dlcompare.com/gaming-news/bongo-cat-hits-210k-players-as-idle-games-take-over-steam).
- Game cào thẻ idle Scritchy Scratchy thành hit nhờ cảm giác chạm "đã tay": [Notebookcheck](https://www.notebookcheck.net/Steam-surprise-hit-This-quirky-scratch-off-idle-game-is-delighting-thousands.1258716.0.html).
- Danh sách nổi bật của Poki tháng 12 nghiêng về game một chạm canh thời điểm: [TheNews.pk](https://www.thenews.com.pk/latest/1426594-top-poki-games-to-play-for-free-in-december-2026).
- Kiểu thả bi plinko và ghép đôi Merge-2 đang lớn: [AppMagic, nửa đầu 2026](https://appmagic.rocks/research/casual-report-H12026).

Văn hóa Việt Nam:
- Đông chí năm 2026 rơi vào thứ ba 22/12, có tục ăn bánh trôi đoàn viên: [VTC News](https://vtcnews.vn/dong-chi-nam-2026-la-ngay-nao-ar1053223.html).
- Quán cà phê Hà Nội mua máy tạo tuyết cho mùa Noel, lan trên TikTok và Facebook: [Tiền Phong](https://tienphong.vn/quan-ca-phe-ha-noi-dau-tu-may-tao-tuyet-mua-noel-post1899342.tpo).
- Nhà thờ Đức Bà Sài Gòn lên đèn khoảng 1.000 km dây LED: [VietNamNet](https://vietnamnet.vn/en/saigon-notre-dame-cathedral-lights-up-for-christmas-with-1-000km-of-leds-2584329.html).
- Phố Hàng Mã kín đồ trang trí Noel: [VietnamPlus](https://www.vietnamplus.vn/khong-khi-chao-don-giang-sinh-2026-ngap-tran-pho-phuong-ha-noi-post1155230.vnp).
- Món ngon mùa đông Hà Nội, có bánh trôi tàu và chè: [CafeF](https://cafef.vn/7-mon-ngon-nhat-dinh-phai-thu-trong-mua-dong-ha-noi-188261214160219038.chn).
- Trào lưu hoài niệm "2026 là 2016 mới", lật chai quay lại: [VnEconomy](https://vneconomy.vn/2026-la-2016-moi-vi-sao-gioi-tre-lam-song-lai-mot-thap-ky-da-qua.htm).

Các nguồn trên là tín hiệu thị trường, không chứng minh người chơi Việt sẽ chơi hay trả tiền cho game này.

### 2. Ba ý tưởng và điểm hội đồng

Ba người thiết kế viết ý tưởng riêng, không xem bài nhau, mỗi người một hướng (kỹ năng một chạm, vòng lặp lớn dần, cảm giác chạm ấm cúng theo mùa). Hội đồng ba vai chấm 4 tiêu chí, mỗi tiêu chí 10 điểm: độ mới, độ cuốn, độ đẹp của hoạt họa và hiệu ứng, độ khả thi trong một ngày.

| Ý tưởng | Người chơi | Thiết kế | Kiếm tiền | Tổng |
|---|---|---|---|---|
| **Nồi Trôi Đông Chí**: vớt bánh trôi đúng lúc chín tới | 29 | 31 | 31 | **91** |
| Lật Ly Trà Đá: giữ lấy đà, lật ly trà đá đáp lên ghế nhựa đỏ vỉa hè | 32 | 29 | 29 | 90 |
| Nồi Bánh Trôi Đông Chí: thả viên bột, hai viên giống nhau chạm nhau thì nhập thành viên lớn hơn | 26 | 24 | 25 | 75 |

Lý do chọn: người thiết kế và người lo kiếm tiền cùng chọn Nồi Trôi Đông Chí. Cơ chế đọc độ chín rồi chạm đúng lúc là riêng nhất trong ba ý, đúng dịp Đông chí ngày mai, khác hẳn game hôm qua và ít rủi ro kỹ thuật nhất. Người chơi chọn Lật Ly Trà Đá vì cuốn và dễ chia sẻ, nhưng hai vai còn lại thấy lật chai là dòng game quen và phần vật lý dễ gây cảm giác "ăn may". Hai ý thua sát nhau, nên Lật Ly Trà Đá được để dành cho một ngày gần đây. Ý thả viên nhập viên bị chấm thấp vì quá giống một thể loại thả và ghép đã rất nổi tiếng, đổi hình món Việt không đủ tạo bản sắc riêng.

### 3. Phản biện và sửa trước khi làm

Người phản biện chỉ ra bảy điểm yếu, nhóm sửa như sau:
- **Dễ thành đập chuột, không phải chọn gì:** điểm theo độ chín (chín 10, chín tới 30, cộng chuỗi), khách gọi món nhân đôi điểm, nên phải chọn giữa an toàn và mạo hiểm, chọn viên nào trước.
- **Khó đọc màu, nhất là người khó phân biệt màu:** báo trạng thái bằng hình (vòng tiến độ, viên phồng lên, dấu ✓ ★ !, vết nứt). Mỗi loại bánh có hoa văn riêng (gấc có chấm, lá dứa có vệt lá).
- **Chạm trượt khi viên chồng nhau:** 6 chỗ nổi cố định, vùng chạm rộng 1,5 lần bán kính, chạm trúng nhiều viên thì ưu tiên viên chín nhất.
- **Thời gian chết:** viên đầu đã nấu sẵn, thêm thao tác khuấy để đẩy nhanh cả nồi.
- **Không công bằng khi nhiều viên chín cùng lúc:** luật sinh bánh chặn việc dồn viên, độ khó tăng theo bát chứ không theo thời gian, bát hoàn hảo trả lại một lượt.
- **Chán sau 2 phút:** khách quen, màn tổng kết có số bát, chuỗi dài nhất, phần trăm chín tới và kỷ lục.
- **Giật trên máy yếu:** một mảng hạt chung tối đa 160 hạt, canvas tối đa 2 lần mật độ điểm ảnh, tôn trọng cài đặt giảm chuyển động.

Cắt bỏ để kịp trong ngày: viên to nhân đậu chín chậm, lửa bùng ngẫu nhiên, hệ thống topping, khách có hoạt họa phức tạp.

### 4. Chơi thử và sửa sau khi làm

Người chơi thử đọc mã và chạy mô phỏng, báo lại các lỗi và chỗ chán. Nhóm đã sửa:
- Chạm lệch chỗ trên màn hình thấp hoặc nằm ngang, vì hình vẽ có cỡ tối thiểu khác cỡ hiển thị.
- Thanh trên cùng tràn ra ngoài trên điện thoại 320 px, nút bắt đầu bị khuất trên màn hình thấp.
- Viên thứ năm bay vào bát đã trống, người chơi không bao giờ thấy bát đầy. Giờ bát đầy hiện một nhịp rồi mới bưng.
- Lời báo bát hoàn hảo ghi nhầm "thêm một bát" thay vì "thêm một lượt".
- Người mới chạm ngay viên đầu (còn sống) là mất một lượt trong giây đầu. Giờ bát đầu tiên vớt sớm chỉ bị nhắc.
- Dấu ! che mất ★ làm người chơi tưởng đã thua. Giờ hiện cả hai.
- Chạm hụt sát một viên bị tính là khuấy, làm cả nồi chín nhanh.
- Mở đầu chậm: bát đầu mất khoảng 14 giây. Giờ nồi bắt đầu với 3 viên và chín nhanh hơn.
- Chỉ vớt lúc vừa chín thì trụ được vô tận. Giờ khoảng chín an toàn hẹp dần theo số bát.
- Thêm cảnh báo khi còn một lượt cuối, và âm thanh tự bật lại sau khi chuyển ứng dụng.

Sau khi sửa, người chơi máy bấm bừa thua trong khoảng 10 giây, người chơi máy phản xạ trung bình chơi khoảng 75 giây và bưng khoảng 14 bát, người chơi máy phản xạ tốt chơi khoảng 100 giây và bưng khoảng 24 bát. Người thật có thể nhanh hoặc chậm hơn máy.

### 5. Khác các game Dotgame trước

Bốn game đầu là câu đố tĩnh 4 màn. Pháo Hoa Đinh Mùi hôm qua là game xếp màu, chọn ống nào bắn trước. Nồi Trôi Đông Chí là game canh thời điểm: thử thách nằm ở việc đọc độ chín và chạm đúng khoảnh khắc, cân giữa vớt sớm cho chắc và đợi chín tới lấy điểm cao. Chủ đề chuyển từ Tết sang đêm Đông chí và mùa Noel ở phố cổ.

## Ý tưởng kiếm tiền và cách thử rẻ

Giả thuyết: một quán chè hoặc quán bánh trôi thật sẽ muốn có phiên bản game mang tên quán, đặt mã QR trên bàn cho khách chơi trong lúc chờ món, và trả một khoản nhỏ cho việc đổi tên quán, màu sắc và món trong game. Lối chơi giữ nguyên, không quảng cáo, không thu dữ liệu người chơi.

Cách thử: trong tuần Đông chí, in một tờ mã QR dẫn tới game này, xin đặt thử ở 1–2 quán chè quen trong 3 tối. Hỏi chủ quán có bao nhiêu khách quét mã và có muốn một bản mang tên quán với giá cố định thấp không. Chỉ làm bản cho quán khi ít nhất một quán nói muốn trả tiền. Đây mới là tín hiệu ý định, chưa phải doanh thu.

## Kiểm thử

`node test.js` kiểm tra:
- các mốc độ chín và trạng thái của viên;
- vớt chìm, vớt sớm ở bát đầu, vớt sống, chín, chín tới, chuỗi tối đa x5, đúng món ×2;
- bánh nứt, mất lượt và thua;
- bưng bát, bát hoàn hảo trả lượt (không quá 3), khách quen;
- khuấy không làm bánh nứt và có thời gian chờ;
- chọn viên chín nhất khi chạm trúng nhiều viên;
- độ khó tăng dần và có sàn, khoảng chín hẹp dần;
- không quá 2 viên cùng tới lúc chín tới trong 0,8 giây;
- người chơi máy: không làm gì thì thua sớm, bấm bừa thua nhanh, phản xạ trung bình chơi được khoảng 1–3 phút, chơi chắc hay chơi giỏi rồi cũng dọn hàng.

`node test-ui.js` chạy giao diện trong DOM giả lập bằng Node: bấm ngẫu nhiên qua nhiều ván, phím tắt, tạm dừng khi rời tab, tắt âm, đổi cỡ màn hình sang 320×560 và nằm ngang, không lỗi vẽ. Trang chủ Dotgame tự hiện game mới ở đầu danh sách khi chạy `python3 -m http.server`.

## Tệp

- `game.js`: luật chơi, sinh bánh, độ khó.
- `ui.js`: vẽ canvas, hoạt họa, hạt, âm thanh, thao tác.
- `style.css`, `index.html`: giao diện, màn mở đầu và màn tổng kết.
- `test.js`, `test-ui.js`: kiểm thử.

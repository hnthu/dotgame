# Hẻm Lên Đèn · 15/12/2026, làm lại 21/12/2026

Game chiếu đèn tiếng Việt, chơi bằng chạm trên điện thoại hoặc bàn phím trên máy tính. Khuya rồi, bé Út đi học thêm về, đi bộ đều đều từ đầu hẻm vào nhà. Bạn xoay những ngọn đèn gắn tường để rọi kịp từng bước cho bé, với số pin có hạn, và không được rọi vào cửa sổ nhà hàng xóm đang ngủ.

Mở `index.html` (giữ cùng thư mục với `game.js`, `ui.js`, `style.css`) hoặc chơi trên [GitHub Pages](https://hnthu.github.io/dotgame/games/2026-12-15-hem-len-den/). Không cần mạng, tài khoản hay thư viện ngoài. Hình vẽ bằng canvas, âm thanh tự tổng hợp bằng Web Audio, có nút tắt âm. Chỉ lưu điểm kỷ lục trong trình duyệt, không theo dõi, không quảng cáo, không thanh toán.

## Luật chơi

- Con hẻm nhìn từ trên xuống, lối đi có vạch nối từ **Đầu hẻm** (dưới) lên **Nhà bé Út** (trên). Đầu hẻm có đèn đường, cửa nhà có đèn chờ, nên hai ô này luôn sáng.
- **Chạm** một đèn để xoay: tắt → hướng thứ nhất → hướng thứ hai… → tắt. Chỉ xoay qua những hướng có rọi trúng lối (vạch mờ quanh đèn). **Vuốt** từ đèn để chọn thẳng một hướng, vuốt lại hướng đang bật thì tắt.
- Mỗi đèn rọi tối đa 3 ô. Tường nhà chắn tia, sân trống cho tia đi qua, cửa sổ chặn tia và bị rọi.
- Bé chỉ bước khi **ô kế tiếp sáng** (ô đó có viền vàng nhấp nháy khi còn tối). Ô kế tối thì bé đứng run, hiện dấu **?** với vòng sợ đầy dần. Đầy vòng là bé **vấp**: mất một lượt, rồi vẫn đi tiếp.
- Cửa sổ có chữ **zZ** là nhà đang ngủ. Rọi vào thì kính ấm dần và hiện vòng thức. Rọi liên tục quá lâu là hàng xóm **thức dậy**: mất một lượt. Tắt đèn kịp thì vòng thức tụt về. Luồng sáng đang chạm cửa sổ ngủ chuyển màu cam.
- Đèn bật là hao **pin**, càng nhiều đèn càng hao nhanh. Pin dùng chung cả đêm. Về tới nhà được nạp thêm, thỉnh thoảng có cục pin trên lối để bé nhặt. Hết pin là hết đêm. Hết 3 lượt cũng hết đêm.
- Điểm: mỗi bước trên ô sáng +5. Về nhà +50, không đánh thức ai +50, không vấp +50. Đủ cả ba là **★★★**. Hẻm ba sao liên tiếp nhân điểm x2, x3, x4, được nạp thêm 5 pin, và cứ ba hẻm ba sao liền thì được thêm một lượt (tối đa 3).
- Hẻm đầu tiên không có cửa sổ, và bé chỉ xuất phát khi ô kế tiếp đã sáng. Từ hẻm thứ hai, bé đứng đợi tối đa 2 giây để bạn xem bản đồ, rọi xong ô đầu là bé đi luôn. Lúc chuyển hẻm, chạm để đi tiếp ngay.
- Máy tính: phím 1–9 xoay đèn theo số in trên đèn, mũi tên chọn hướng cho đèn vừa bấm, phím 0 tắt đèn đó, phím cách bỏ qua lúc chuyển hẻm.
- Rời tab thì cả hẻm tạm dừng, pin không hao.

Độ khó tăng theo số hẻm đã đi, không theo thời gian: hẻm dài dần (7 lên 10 hàng), bé đi nhanh dần (0,95 xuống 0,42 giây một bước), vòng sợ ngắn dần (1,4 xuống 0,7 giây), hàng xóm dễ thức hơn (1,0 xuống 0,55 giây), cửa sổ nhiều dần (0 lên khoảng 4), pin nạp khi về nhà ít dần (32 xuống 4). Vì pin nạp cuối cùng ít hơn mức tối thiểu cần dùng, chơi hoàn hảo cũng không đi mãi được.

Mỗi hẻm được sinh tự động: lối đi rẽ ngang cách hàng để không tự chạm, đèn được đặt lần lượt sao cho ô nào trên lối cũng có ít nhất một tia an toàn (không chạm cửa sổ), rồi cửa sổ mới được đặt ở cuối những tia có rọi lối, miễn không làm mất tia an toàn nào. Nên cửa sổ nào cũng là một cám dỗ thật: một tia rọi được nhiều ô nhưng đánh thức hàng xóm, bên cạnh một cách khác an toàn hơn.

## Đã đổi gì so với bản cũ và vì sao

Bản cũ là câu đố tĩnh 4 màn làm sẵn: chọn đèn A, B…, bấm nút mũi tên chọn hướng, bấm Kiểm tra. Bản mới giữ đúng ý trên trang chủ (xoay đèn rọi lối về, pin có hạn, không rọi cửa sổ nhà đang ngủ) nhưng làm lại toàn bộ lối chơi và hình ảnh.

- **Từ câu đố tĩnh sang rọi đèn theo nhịp bước.** Bản cũ giải xong 4 màn là hết, không có lý do chơi lại. Giờ có một người đi thật trên lối, nên câu hỏi "rọi chỗ nào" trở thành "rọi chỗ nào, lúc nào, rồi tắt khi nào", và mỗi ván là một chuỗi hẻm mới.
- **Pin từ "số đèn được bật" thành pin hao theo giây, dùng chung cả đêm.** Bản cũ giới hạn số đèn bật một lần, chỉ là một ràng buộc đếm. Pin hao theo thời gian khiến tắt đèn sau lưng bé là một quyết định có giá trị, và tạo điểm kết thúc tự nhiên cho ván.
- **Cửa sổ từ "điều kiện thua khi kiểm tra" thành vòng thức có thời gian.** Rọi lỡ qua cửa sổ khi xoay không bị phạt ngay, nhưng để lâu thì hàng xóm dậy. Người chơi thấy trước nguy cơ (kính ấm dần, luồng sáng cam) thay vì chỉ biết sai khi bấm Kiểm tra.
- **Màn làm tay thành hẻm sinh tự động, độ khó tăng dần.** Bốn màn cố định không đủ cho vòng chơi lặp lại. Bộ sinh hẻm bảo đảm luôn có cách đi trọn ba sao (kiểm thử chạy hàng trăm hẻm).
- **Bấm nút ngoài bàn thành chạm và vuốt thẳng trên đèn.** Bản cũ phải chọn đèn rồi bấm nút hướng ở chỗ khác, quá chậm cho lối chơi mới và khó trên điện thoại.
- **Thêm điểm, sao, chuỗi, kỷ lục, lượt.** Bản cũ chỉ đếm số lần chỉnh. Giờ có phần thưởng nhỏ liên tục (mỗi bước +5, chuông cao dần theo bước), phần thưởng giữa (ba sao, chuỗi nhân điểm) và mục tiêu dài (kỷ lục lưu trong trình duyệt).
- **Hoạt họa và hiệu ứng.** Luồng sáng hình nón lung linh, bụi bay trong luồng sáng, bé Út có dáng đi, run khi sợ, nghiêng ngã khi vấp, cửa nhà mở ra khi về tới, sao bật lên, hạt sáng khi đèn bật và khi nhặt pin, rung nhẹ và chớp màn hình khi vấp hoặc đánh thức ai. Tất cả tắt bớt khi máy đặt giảm chuyển động.
- **Bỏ ô cần hai luồng sáng, gợi ý, hoàn tác, chọn màn, link thử thách.** Ô hai luồng làm lối chơi theo nhịp quá rối. Gợi ý, hoàn tác và chọn màn chỉ có nghĩa với câu đố tĩnh. Link thử thách cần màn cố định.
- **Bỏ giả thuyết kiếm tiền cũ** (gói in "Hẻm nhà mình"): chưa từng được thử, và không còn khớp với lối chơi mới. Không thay bằng giả thuyết mới.

## Cách làm lại

Môi trường làm lại không có công cụ tạo phiên con, nên các vai (người thiết kế, người phản biện, người chơi thử) được làm tuần tự trong cùng một phiên, mỗi vai ghi riêng ra giấy trước khi sang vai sau. Ý kiến vì thế không độc lập hoàn toàn như các game làm bằng nhiều phiên.

### Phản biện và sửa trước khi làm

- **Chạm xoay vòng sẽ quét tia qua cửa sổ trong chốc lát, phạt oan.** Sửa: cửa sổ có vòng thức khoảng 1 giây, hết rọi thì tụt lại; thêm vuốt để chọn thẳng hướng.
- **Thời gian chết giữa các hẻm.** Sửa: bé đợi tối đa 2 giây, rọi xong ô đầu là đi luôn; chuyển hẻm 1,6 giây và chạm để bỏ qua.
- **Bật hết đèn cho chắc thì không phải nghĩ gì.** Sửa: pin hao theo số đèn đang bật nhân thời gian; dòng trạng thái ghi số đèn đang bật; nhắc một lần khi bật từ 3 đèn.
- **Chơi giỏi mãi không thua.** Sửa: pin nạp giảm xuống dưới mức tối thiểu cần dùng, bé nhanh dần.
- **Người khó phân biệt màu.** Sáng và tối khác hẳn độ sáng; cửa sổ ngủ có chữ zZ, thức có người ló đầu và dấu !; bé sợ có dấu ? và vòng; đèn có số và vạch hướng; lối đi có vạch nối.
- **Điện thoại 320 px.** Lưới luôn 5 cột, mỗi ô ít nhất khoảng 44 px trên màn 320×560; chạm hụt gần đèn (trong 0,78 ô) vẫn nhận.
- **Không biết bé cần ô nào tiếp theo.** Sửa: ô kế tiếp còn tối có viền vàng nhấp nháy.

Đã cắt: ô cần hai luồng sáng, gợi ý và hoàn tác, chọn màn, link thử thách, mèo chạy ngang hẻm, đèn chập chờn ngẫu nhiên.

### Chơi thử và sửa sau khi làm

Người chơi thử đọc mã và chạy mô phỏng, báo lại; đã sửa:
- Ở hẻm đầu, chạm nhầm một đèn không rọi ô kế tiếp thì bé vẫn xuất phát và vấp sau 1,4 giây. Giờ bé chỉ đi khi ô kế tiếp đã sáng (hoặc hết 2 giây đợi từ hẻm thứ hai).
- Có đèn mà một hướng chỉ rọi trúng đầu hẻm hoặc cửa nhà (vốn luôn sáng), hướng đó vẫn nằm trong vòng xoay, làm phí một lần chạm lúc gấp. Đã loại.
- Kéo chuột ra ngoài khung hình thì mất lần vuốt. Giờ khung hình giữ con trỏ cho tới khi nhả.
- Thanh trên cùng có thể tràn trên màn 320 px. Giờ ô Kỷ lục ẩn khi màn hẹp hơn 350 px (kỷ lục vẫn hiện ở màn tổng kết).

Kết quả người chơi máy sau khi sửa (16 ván mỗi kiểu): bấm bừa thua sau khoảng 19 giây; bật hết đèn cạn pin sau khoảng 13 giây; người chơi trung bình (phản xạ 0,5 giây, chỉ chạm xoay vòng) chơi khoảng 110 giây và về được khoảng 9 hẻm; người chơi khéo (phản xạ 0,3 giây, vuốt) chơi khoảng 3 phút, khoảng 19 hẻm; người chơi gần hoàn hảo không bao giờ vấp hay đánh thức ai nhưng vẫn hết pin sau khoảng 4 phút, khoảng 25 hẻm. Người thật có thể nhanh hoặc chậm hơn máy. Chưa chơi thử trên trình duyệt thật.

## Kiểm thử

`node test.js` kiểm tra:
- tia rọi: tối đa 3 ô, tường chắn, cửa sổ bị rọi rồi chặn, ra mép thì dừng; hướng chỉ rọi đầu hẻm không tính;
- chạm xoay vòng, vuốt chọn hướng, vuốt lại thì tắt, hướng vô dụng bị bỏ qua;
- bé đứng đợi ở hẻm đầu, không xuất phát khi đèn bật sai chỗ, bước khi ô kế sáng, sợ rồi vấp khi tối, kịp rọi thì hết sợ;
- cửa sổ: vòng thức đầy thì mất lượt một lần, tắt kịp thì tụt về 0;
- pin hao theo số đèn, hết pin là thua, không bật đèn thì không hao; cục pin nhặt một lần;
- về nhà: sao, điểm, chuỗi nhân điểm, thêm lượt, nạp pin, đèn tự tắt, sang hẻm kế;
- 600 hẻm sinh tự động ở 24 mức khó: lối liền mạch, không tự chạm, đi từ đáy lên đỉnh, mọi ô có tia an toàn, đèn từ 2 tới 9, hẻm đầu không có cửa sổ, cửa sổ nhiều dần;
- độ khó tăng dần và có sàn;
- người chơi máy: không làm gì thì thua sớm, bấm bừa và bật hết đèn thua nhanh, chơi khéo đi xa hơn chơi trung bình, chơi gần hoàn hảo đi trọn ba sao mọi hẻm nhưng vẫn hết pin.

`node test-ui.js` chạy giao diện trong DOM giả lập bằng Node: màn mở đầu, phím tắt, chạm và vuốt ngẫu nhiên qua nhiều ván, một lượt chơi khéo bằng vuốt đúng chỗ đèn trên màn hình (về được nhiều hẻm), tạm dừng khi rời tab, tắt âm, đổi cỡ sang 320×560, 800×360 và 320×480, canvas tối đa 2 lần mật độ điểm ảnh, không có lệnh vẽ nào nhận số lỗi.

## Tệp

- `game.js`: luật chơi, sinh hẻm, độ khó (chạy được trong Node).
- `ui.js`: vẽ canvas, hoạt họa, hạt, âm thanh, chạm, vuốt, bàn phím.
- `style.css`, `index.html`: giao diện, màn mở đầu và màn tổng kết.
- `test.js`, `test-ui.js`: kiểm thử.

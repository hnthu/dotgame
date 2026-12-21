# In Tem Tết · 16/12/2026 (làm lại 21/12/2026)

Game giải đố nhanh tiếng Việt, chơi bằng chạm trên điện thoại hoặc chuột, bàn phím trên máy tính. Bạn đứng ở xưởng in tem đầu xuân: chọn khuôn gỗ, đóng lên tờ giấy dó, chồng lớp mực cho ra đúng mẫu. Một lớp ra đỏ, hai lớp lên vàng, ba lớp trở lên là lem. In xong tờ này thì tờ sau rộng hơn, cần nhiều khuôn hơn và có cả khuôn thừa để đánh lừa.

Mở `index.html` (giữ cùng thư mục với `game.js`, `ui.js`, `style.css`) hoặc chơi trên [GitHub Pages](https://hnthu.github.io/dotgame/games/2026-12-16-in-tem-tet/). Không cần mạng, tài khoản hay thư viện ngoài. Hình vẽ bằng canvas, âm thanh tự tổng hợp bằng Web Audio, có nút tắt âm. Chỉ lưu kỷ lục trong trình duyệt, không theo dõi, không quảng cáo, không thanh toán.

## Luật chơi

- Mỗi tờ có một mẫu. Ô có viền đứt là ô cần in, **mỗi chấm trên ô là một lớp mực còn thiếu**: một chấm là cần đỏ, hai chấm là cần vàng. Hình mẫu thu nhỏ ở góc trên bên phải.
- Chạm một khuôn trong khay, rồi chạm lên tờ giấy: khuôn đóng xuống, ô chạm là tâm khuôn. Giữ ngón tay và kéo để xem bóng khuôn trước khi thả. Trên máy tính, rê chuột là thấy bóng.
- Mực chỉ cộng thêm. Một lớp ra **đỏ**, hai lớp chồng lên ra **vàng**, ba lớp trở lên là **lem**.
- Đóng đè quá mẫu (mực dính ô trắng, ô chỉ cần đỏ bị chồng lớp thứ hai, hay ô vàng bị lớp thứ ba thành lem) thì khuôn bị **nhấc ra**, tờ giữ nguyên và bị trừ 3 giây.
- Mỗi khuôn trong khay dùng một lần mỗi tờ. Chạm lại khuôn đã dùng (có dấu ↺) để gỡ nó khỏi tờ. Nút **Gỡ khuôn** gỡ khuôn vừa đóng, **In lại tờ** gỡ hết.
- **Gợi ý** chỉ chỗ đặt một khuôn, hoặc chỉ khuôn cần gỡ nếu tờ đã vào ngõ cụt. Gợi ý trừ 6 giây.
- In xong tờ mà không bị nhấc khuôn, không gỡ, không gợi ý là **tờ sạch**. Tờ sạch liên tiếp nhân điểm ×2, ×3… tối đa ×5. Mỗi năm tờ là một xấp tem, có pháo giấy mừng.
- **Ca in** (chế độ chính): đồng hồ nén nhang bắt đầu 45 giây và chỉ chạy từ lần đóng khuôn đầu tiên. Xong mỗi tờ được cộng giờ, in nhanh dưới mức chuẩn được thêm điểm. Hết giờ là hết ca. Kỷ lục là điểm cao nhất.
- **In thong thả**: không tính giờ, không trừ giây, chơi tới khi bấm **Nghỉ tay**. Kỷ lục là chuỗi tờ sạch dài nhất.
- Máy tính: phím 1–7 chọn khuôn, mũi tên dời khuôn, Enter hoặc phím cách để đóng, Z gỡ, H gợi ý.
- Rời tab thì đồng hồ dừng.

Độ khó tăng theo số tờ đã in, không theo thời gian: tờ giấy từ 4×4 lên 5×5 rồi 6×6, số khuôn cần dùng từ 1 lên 5, khay thêm 1 rồi 2 khuôn thừa, số ô vàng tăng dần, khuôn mới (hoa mai, đèn lồng, cổng, sao…) mở dần. Giờ thưởng mỗi tờ giảm dần tới sàn, nên chơi giỏi mấy rồi cũng hết ca.

Mỗi tờ được sinh bằng cách đóng khuôn thật lên giấy trắng, nên luôn có lời giải. Lời giải không cần trùng với cách sinh: tờ in ra khớp mẫu là xong.

## Đã đổi gì so với bản cũ và vì sao

Bản cũ là câu đố tĩnh 4 bàn cố định: khuôn có vị trí sẵn, người chơi chỉ bật tắt khuôn trong khay, không có hoạt họa, âm thanh hay điểm. Bản làm lại giữ tên, chủ đề xưởng in Tết và luật đếm lớp mực (1 đỏ, 2 vàng, 3+ lem), còn lại làm mới:

- **Tự đặt khuôn lên giấy thay vì bật tắt khuôn có chỗ sẵn.** Bật tắt chỉ là thử tổ hợp; đặt khuôn bắt người chơi nhìn hình và suy ra chỗ chồng lớp, và cho cảm giác đóng dấu thật.
- **Chuỗi tờ sinh tự động thay cho 4 bàn cố định.** Bốn bàn chơi một lần là hết. Giờ chơi lại được mãi, tờ sau khó hơn tờ trước.
- **Hiện số lớp còn thiếu bằng chấm trên từng ô.** Bản cũ bắt so hai lưới đặt cạnh nhau, khó trên điện thoại. Chấm đọc được ngay tại chỗ, và không phụ thuộc màu nên người khó phân biệt đỏ và vàng vẫn chơi được.
- **Đè quá mẫu thì khuôn tự nhấc ra, trừ giây.** Bản cũ để người chơi tự tìm ô sai. Giờ lỗi được báo ngay bằng hình (dấu ✕, vết lem gạch chéo), rung và âm thanh, tờ không bị hỏng, nhưng có giá nên không đoán bừa được.
- **Có đồng hồ thật thuộc luật chơi, cộng giờ khi xong tờ, và chế độ không giờ.** Vòng chơi ngắn, có lý do để in nhanh. Chế độ thong thả cho người thích nghĩ chậm, không bị ép.
- **Điểm, tờ sạch nhân điểm, kỷ lục lưu trong trình duyệt.** Bản cũ không có mục tiêu sau khi xong 4 bàn.
- **Hoạt họa và hiệu ứng.** Khuôn gỗ hạ xuống rồi nhấc lên, mực nảy khi ăn vào giấy, hạt mực bắn, tờ rung nhẹ, con dấu "SẠCH" hoặc "ĐẠT" khi xong tờ, tờ trượt ra và tờ mới trượt vào, cánh mai rơi, nén nhang cháy có khói làm đồng hồ.
- **Gợi ý thông minh hơn.** Bản cũ gợi ý theo lời giải cố định. Giờ bộ giải tìm đường từ đúng trạng thái hiện tại, và nếu tờ đã vào ngõ cụt thì chỉ khuôn cần gỡ.
- **Bỏ phần nguồn tham khảo và giả thuyết kiếm tiền của bản cũ.** Đó là ghi chú cho bản câu đố tĩnh, chưa kiểm chứng và không còn khớp với game hiện tại.
- Tách mã như các game mới: `game.js` chỉ chứa luật (chạy được trong Node), `ui.js` lo vẽ và thao tác.

## Thiết kế và phản biện

Người thiết kế đề xuất vòng chơi trên: chọn khuôn, đóng lên giấy, đọc chấm, độ khó tăng theo tờ, đồng hồ có cộng giờ, tờ sạch nhân điểm. Người phản biện tìm điểm yếu, nhóm sửa như sau:

- **Đoán bừa vẫn qua được vì khuôn sai tự nhấc ra:** mỗi lần nhấc trừ 3 giây và đứt chuỗi tờ sạch. Bóng khuôn khi rê chỉ cho thấy chỗ, không báo trước đúng sai.
- **Ngón tay che bóng khuôn trên điện thoại:** đóng khi nhấc tay chứ không khi chạm, kéo được để chỉnh, kéo ra ngoài tờ là huỷ. Chạm vào bất kỳ ô nào của bóng đang hiện (ví dụ chỗ gợi ý) thì giữ đúng chỗ đó.
- **Đồng hồ gây căng khi đang đọc luật:** đồng hồ chỉ chạy từ lần đóng khuôn đầu tiên, dừng khi đổi tờ và khi rời tab. Có chế độ không giờ. Không có tiếng tích tắc hay lời thúc giục, chỉ đổi màu nén nhang khi còn dưới 10 giây.
- **Ngõ cụt làm người chơi kẹt:** gợi ý chỉ khuôn cần gỡ; gỡ khuôn bằng một chạm vào khay.
- **Khó đọc màu:** chấm lớp còn thiếu, ô vàng có viền đỏ bên trong, lem có gạch chéo, ô đè sai có dấu ✕. Đỏ đậm và vàng nhạt cũng khác nhau rõ về độ sáng.
- **Tờ đầu đã khó thì bỏ chơi:** tờ 1 chỉ một khuôn, tờ 2 mới có ô vàng, khuôn thừa từ tờ 5, khi lên mức có lời nhắc ngắn.
- **Máy yếu giật:** tối đa 170 hạt (60 khi giảm chuyển động), canvas tối đa 2 lần mật độ điểm ảnh, tôn trọng cài đặt giảm chuyển động (không rung, không nháy, cánh mai đứng yên).

Đã cắt: xoay khuôn (thêm nút và làm câu đố khó đọc trên màn nhỏ), kéo khuôn từ khay sang giấy (dễ chạm nhầm trên điện thoại hơn cách chạm hai lần), hình tem là tranh điểm ảnh vẽ sẵn (không sinh tự động được mà vẫn luôn giải được).

## Chơi thử

Người chơi thử đọc mã và chạy mô phỏng, báo lại các lỗi và chỗ chán. Đã sửa:
- Chạm vào ô không phải tâm của bóng gợi ý thì khuôn bị đóng lệch khỏi chỗ gợi ý. Giờ chạm vào bóng thì giữ đúng chỗ, kéo thì cả khuôn đi theo.
- Bắt đầu ca mới ngay sau khi hết ca có thể bị màn tổng kết của ca cũ hiện đè lên ca mới.
- Đứng trên một nút mà bấm Enter thì game nuốt mất phím, nút không bấm được.
- Mực của khuôn vừa gỡ có thể hiện lại nếu gỡ quá nhanh khi khuôn còn đang hạ.
- Giữa ca thiếu mốc thưởng: thêm mốc mỗi xấp năm tờ.

Kết quả mô phỏng (`node test.js`, mỗi kiểu 6 ván): bấm bừa hết ca sau khoảng 9 giây và gần như không in được tờ nào; người chơi máy chơi vừa (nghĩ lâu, nhầm 15%) chơi khoảng 2 phút và in khoảng 8 tờ; chơi giỏi (nghĩ nhanh, nhầm 6%) chơi khoảng 3,5 phút, in khoảng 16 tờ, khoảng 2.500 điểm. Người thật đọc hình chậm hơn máy nên có thể in ít tờ hơn. Chưa chơi thử trên trình duyệt thật.

## Kiểm thử

`node test.js` kiểm tra:
- hình khuôn hợp lệ, không có hai khuôn trùng hình, chạm sát mép thì khuôn vẫn nằm trong tờ;
- độ khó không bao giờ giảm theo số tờ;
- 1.200 tờ sinh ngẫu nhiên đều giải được, không có ô quá hai lớp, khuôn thừa khác hình khuôn cần dùng, bộ giải đủ nhanh cho nút gợi ý;
- đồng hồ chỉ chạy từ lần đóng đầu tiên; đóng đúng, thừa mực ở ô trắng, lem ở lớp thứ ba, khuôn đã dùng, khuôn thò ra ngoài, gỡ, in lại, xong tờ, cộng giờ, đổi tờ;
- tờ sạch nhân điểm tới ×5, gợi ý làm đứt chuỗi, chế độ thong thả không trừ giờ và không hết giờ;
- theo gợi ý luôn xong tờ; vào ngõ cụt thì gợi ý chỉ đúng khuôn cần gỡ;
- người chơi máy: đóng một khuôn rồi bỏ đó thì hết ca sau khoảng 45 giây, bấm bừa hết ca nhanh, chơi vừa và chơi giỏi đều in được nhiều tờ hơn nhưng rồi cũng hết ca, tờ cuối khó hơn tờ đầu.

`node test-ui.js` chạy giao diện trong DOM giả lập bằng Node, không thư viện: lái bằng bàn phím in xong năm tờ sạch liên tiếp, chạm bóng gợi ý, nút gỡ, in lại, gợi ý, bấm ngẫu nhiên khắp màn hình qua nhiều ca, hết giờ, chế độ thong thả và nút nghỉ tay, tạm dừng khi rời tab, tắt âm, đổi cỡ màn hình sang 320×560, 320×440 và nằm ngang, không lỗi vẽ và không có số NaN. Toàn bộ chạy lại một lần với cài đặt giảm chuyển động.

## Tệp

- `game.js`: luật chơi, khuôn, sinh tờ, bộ giải, độ khó.
- `ui.js`: vẽ canvas, hoạt họa, hạt, âm thanh, thao tác.
- `style.css`, `index.html`: giao diện, màn mở đầu và màn tổng kết.
- `test.js`, `test-ui.js`: kiểm thử.

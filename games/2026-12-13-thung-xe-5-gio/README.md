# Thùng Xe 5 Giờ · 13/12/2026, làm lại 21/12/2026

Game xếp đồ tiếng Việt, chơi bằng kéo thả trên điện thoại hoặc chuột và bàn phím trên máy tính. Chuyến cuối ngày, xe tải nhỏ chạy lúc 17:00. Mỗi chuyến có sáu món: phở nóng, chè đá, bao gạo, hộp bánh… Bạn xếp đủ sáu món vào thùng, giữ đồ nóng không kề đồ lạnh và để đơn giao đầu chạm cửa thùng cho dễ lấy. Xếp xong là xe chạy, chuyến sau thùng to hơn, chật hơn, thêm luật.

Mở `index.html` (giữ cùng thư mục với `game.js`, `ui.js`, `style.css`), mở `choi-ngay.html` (bản một tệp, không cần các tệp khác) hoặc chơi trên [GitHub Pages](https://hnthu.github.io/dotgame/games/2026-12-13-thung-xe-5-gio/). Không cần mạng, tài khoản hay thư viện ngoài. Hình vẽ bằng canvas, âm thanh tự tổng hợp bằng Web Audio, có nút tắt âm. Chỉ lưu kỷ lục trong trình duyệt, không theo dõi, không quảng cáo, không thanh toán.

## Luật chơi

- Kéo một món từ phiếu giao (sáu ô phía dưới) vào thùng. Chạm lại món đang chọn, hoặc bấm **↻ Xoay**, để xoay. Cũng có thể chọn món rồi chạm một ô trong thùng: món sẽ phủ ô đó nếu đặt được.
- Đồ **nóng** (màu cam, biểu tượng hơi bốc, sọc lượn) không được nằm chung cạnh với đồ **lạnh** (màu xanh, bông tuyết, chấm băng). Chéo góc thì được.
- Món có số **1** (và từ chuyến 12 thêm số **2**) là đơn giao đầu, phải có ít nhất một ô ở hàng cửa thùng.
- Từ chuyến 6, món **KG** là đồ nặng, phải có ít nhất một ô ở hàng sát vách cabin.
- Ô có kiện gửi sẵn (thùng giấy buộc dây) không đặt được.
- Đặt sai luật thì game không cho đặt, nói rõ lý do và viền đỏ món đang bị kề. Khi đang cầm đồ nóng, các ô kề đồ lạnh có dấu ✕ đỏ (và ngược lại). Khi cầm đơn giao đầu, hàng cửa sáng vàng; cầm đồ nặng thì hàng cabin sẫm lại.
- Chạm món đã xếp để nhấc ra. **↶ Nhấc lại** nhấc món vừa đặt.
- Đủ sáu món là xe chạy. Mỗi chuyến tối đa ba sao: một sao khi xong, một sao **gọn** (không nhấc lại món nào, không gợi ý), một sao **nhanh** (xong trong thời gian chuẩn của chuyến, không gợi ý).
- Điểm mỗi chuyến: 100 + 15 cho mỗi chuyến đã qua, cộng thưởng nhanh và thưởng gọn 50. Chuyến gọn liên tiếp nhân điểm ×1,25, ×1,5… tối đa ×2.
- **Gợi ý** chỉ chỗ cho món lớn nhất còn lại và xoay sẵn món đó. Nếu cách xếp hiện tại hết đường, gợi ý chỉ món nên nhấc ra. Gợi ý tốn 8 phút đồng hồ và chuyến đó chỉ được một sao.

### Hai cách chơi

- **Vào ca** (chạy giờ): đồng hồ bắt đầu ở 16:00, mỗi giây thật là một phút trong game. Đồng hồ chạm 17:00 là xe chạy, hết ca. Xong mỗi chuyến được thêm giờ: 18 phút ở chuyến đầu, giảm dần, về 0 ở chuyến 31. Chuyến gọn thêm 2 phút. Đồng hồ tối đa 120 phút. Đồng hồ dừng khi xe đang chạy giữa hai chuyến và khi rời tab.
- **Thong thả**: không tính giờ, chơi tới khi bấm **Kết ca**. Kỷ lục tính theo số chuyến.

Máy tính: phím 1–6 chọn món, R xoay (Shift+R xoay ngược), mũi tên di khung chọn ô rồi Enter để đặt, Z hoặc Backspace nhấc lại, H gợi ý, Esc bỏ chọn.

### Độ khó tăng theo chuyến

| Chuyến | Thùng | Kiện gửi sẵn | Ô thừa | Cỡ món | Luật |
|---|---|---|---|---|---|
| 1–2 | 4×4 | 1 | 4, rồi 3 | 1–3 ô | 1 nóng, 1 lạnh, 1 đơn đầu |
| 3–4 | 4×5 | 2 | 3 | 1–4 ô | như trên |
| 5 | 5×5 | 2 | 4 | 2–4 ô | 2 nóng |
| 6–8 | 5×5 | 2 | 3, rồi 2 | 2–4 ô | thêm đồ nặng sát cabin |
| 9–11 | 5×5 | 2 | 2, rồi 1 | 2–5 ô | 2 nóng, 2 lạnh |
| 12 trở đi | 5×6 | 3 | 3, rồi 2 từ chuyến 16 | 3–5 ô | thêm đơn giao số 2 |

Mỗi chuyến được sinh bằng cách chia thùng thành sáu món trước, rồi mới gắn nhãn nóng, lạnh, đơn đầu, đồ nặng theo đúng cách chia đó, nên chuyến nào cũng có lời giải. Từ chuyến 9, game chỉ chọn chuyến có ít nhất 3 cách xếp, để không thành câu đố một đáp án khi đồng hồ đang chạy. Món được đưa ra ở hướng xoay ngẫu nhiên.

## Đã đổi gì so với bản cũ và vì sao

Bản cũ là bốn câu đố cố định trên thùng 4×4, xếp bằng nút bấm, không hoạt họa, không âm thanh, không điểm. Bản mới giữ đúng ý "xếp sáu món vào thùng xe, đồ nóng không kề đồ lạnh, đơn giao đầu dễ lấy", nhưng làm lại lối chơi và hình ảnh:

- **Bốn ca cố định → chuỗi chuyến sinh tự động, khó dần.** Bốn ca chơi một lần là hết, không có lý do chơi lại. Chuỗi chuyến với thùng to dần, ít chỗ thừa dần và luật mới mở dần cho mỗi ván một đường cong riêng.
- **Thêm đồng hồ thật tới 17:00.** Tên game là "5 Giờ" nhưng bản cũ không có thời gian. Đồng hồ là luật chơi: xong chuyến được thêm giờ, giờ thưởng giảm dần nên ván nào cũng kết thúc. Người không thích bị tính giờ có cách chơi Thong thả.
- **Bỏ nút "Chốt chuyến", luật được kiểm tra ngay khi đặt.** Bản cũ cho đặt sai rồi mới báo ở cuối, người chơi phải dò lại. Giờ đặt sai thì món bật về, game nói lý do và chỉ đúng món đang bị kề, còn trước khi thả đã có bóng xanh hoặc đỏ.
- **Luật "thức uống chạm hàng dưới" đổi thành "đồ nặng sát vách cabin", mở từ chuyến 6.** Luật cũ chỉ là thêm một ô phải chạm mép, không có lý do đời thực. Đồ nặng để sát cabin là cách xếp xe thật và tạo thế giằng co với đơn giao đầu ở phía cửa. Luật mở dần để người mới không phải nhớ hết từ đầu.
- **Kéo thả thay cho chạm hai bước.** Kéo thả là thao tác tự nhiên nhất của game xếp đồ trên điện thoại. Món được nâng lên trên ngón tay để không bị che. Vẫn giữ cách chạm chọn rồi chạm ô, và thêm điều khiển hoàn toàn bằng bàn phím.
- **Có hoạt họa và hiệu ứng.** Xe chạy vào, đóng cửa, bấm còi rồi chạy đi, vạch đường trôi theo. Món đặt xuống nảy nhẹ, có bụi gỗ và tiếng "cộp" trầm dần theo cỡ món. Đồ nóng bốc hơi, đồ lạnh lấp lánh. Sao bật lên từng cái kèm tiếng chuông, chuyến ba sao có pháo giấy. Trời ngả dần sang hoàng hôn khi gần 5 giờ.
- **Có điểm, sao, chuỗi gọn và kỷ lục.** Bản cũ chỉ có dấu "đã giải". Ba sao mỗi chuyến và chuỗi gọn nhân điểm thưởng cho cách xếp chắc tay, không chỉ cho tốc độ.
- **Gợi ý có giá.** Bản cũ cho gợi ý miễn phí từng món nên dễ bấm tới hết. Giờ gợi ý tốn 8 phút và mất sao, nhưng vẫn cứu được người đang kẹt.
- **Bỏ "Hôm nay" luân phiên và nút sao chép kết quả.** Với chuyến sinh tự động, ca "hôm nay" xoay vòng bốn ca không còn ý nghĩa. Màn tổng kết thay cho việc chia sẻ.
- **Bỏ phần giả thuyết kiếm tiền và các link đối chiếu thị trường cũ.** Đó là giả thuyết chưa kiểm chứng cho bản câu đố bốn ca, không còn đúng với bản mới, và lần làm lại này không làm nghiên cứu thị trường mới.

## Thiết kế, phản biện và chơi thử

Môi trường làm lần này không có công cụ tạo phiên làm việc riêng cho từng vai, nên các vai được làm tuần tự trong một phiên, tách thành từng lượt riêng: thiết kế, phản biện thiết kế, làm, rồi đọc lại mã và chạy mô phỏng như người chơi thử. Người chơi thử vì vậy không thật sự "chưa thấy thiết kế".

### Phản biện trước khi làm, và cách sửa

- **Đồng hồ ép người nghĩ chậm, câu đố xếp hình cần suy nghĩ:** có cách chơi Thong thả không tính giờ; chuyến đầu có 60 phút; đồng hồ dừng giữa hai chuyến và khi rời tab; tiếng tích tắc chỉ ở 10 giây cuối và tắt được.
- **Người chơi rất nhanh có thể chơi vô tận:** giờ thưởng giảm về 0 ở chuyến 31 nên ván nào cũng có giới hạn.
- **Luật vô hình, chỉ biết khi bị từ chối:** bóng xanh hoặc đỏ trước khi thả, dấu ✕ ở ô kề đồ trái nhiệt, hàng cửa và hàng cabin sáng lên khi cầm đúng loại món, dải chú thích chỉ hiện luật đang áp dụng.
- **Ngón tay che món khi kéo:** món nổi lên trên ngón tay khoảng một ô; vị trí thả được kẹp vào trong thùng cho dễ khớp.
- **Khó tìm cách xoay:** món đang chọn có nút ↻ nhỏ ở góc, chạm lại món là xoay, có nút Xoay to ở thanh dưới và phím R.
- **Kẹt mà không biết vì sao:** gợi ý biết chỉ món nên nhấc ra khi cách xếp hiện tại hết đường.
- **Người khó phân biệt màu:** nóng và lạnh khác nhau cả biểu tượng (hơi bốc, bông tuyết) lẫn hoa văn (sọc lượn, chấm băng); đơn đầu là huy hiệu số; đồ nặng có chữ KG.
- **Thời gian chết giữa hai chuyến:** sao và điểm hiện trong khoảng nửa giây, xe chạy đi khoảng 0,6 giây, xe mới vào khoảng 0,3 giây, đồng hồ dừng suốt lúc đó.
- **Chuyến đầu quá dễ, chuyến sau quá khó:** đếm thử số cách xếp theo chuyến, chỉnh số ô thừa cho đường khó mượt hơn, và chặn chuyến chỉ có một hai cách xếp từ chuyến 9.
- **Màn hình 320 px:** sáu ô phiếu giao chia lưới 3×2, ô thùng tối thiểu khoảng 30 px ở 320×460; màn nằm ngang thì thùng bên trái, phiếu giao bên phải.

Cắt bỏ để giữ game gọn: đồ dễ vỡ, đơn gấp có thưởng riêng, lật đối xứng món, thứ tự giao đủ sáu điểm dừng, chia sẻ kết quả.

### Chơi thử và sửa sau khi làm

- Gợi ý ghi đè nhầm loại sự kiện nên giao diện không nhận ra gợi ý. Đã tách trường riêng.
- Bấm Kết ca giữa giờ vẫn báo "17:00 · xe chạy rồi". Giờ báo "Kết ca sớm".
- Hệ số nhân hiện dấu chấm thập phân ("1.5"), đổi sang dấu phẩy.
- Huy hiệu "1·2" trong dải chú thích quá nhỏ để đọc, đổi thành chữ "và 2 chạm cửa".
- Giao diện ghi lại bảng điểm mỗi khung hình, giờ chỉ ghi khi có thay đổi.
- Hiệu ứng nhấp nháy của viền gợi ý và hàng sáng vẫn chạy khi bật giảm chuyển động, giờ đứng yên.
- Kéo lệch 8 px đã tính là nhấc món (mất sao gọn), dễ xảy ra khi chỉ định chạm; nâng lên 10 px.
- Kỷ lục ở cách chơi Thong thả hiện "12 ch" khó hiểu, đổi nhãn thành "Nhiều nhất".
- Sinh chuyến 5×6 không còn ô thừa thường thất bại; giờ luôn chừa ít nhất một ô và tự nới khi cần.

Kết quả mô phỏng (người chơi máy biết lời giải, chỉ mô phỏng thời gian nghĩ tăng theo độ khó): bấm bừa không giao nổi chuyến nào; chơi khá giao khoảng 17 chuyến; chơi giỏi khoảng 29 chuyến; máy đặt mỗi món trong 0,3 giây (nhanh hơn người thật nhiều) vẫn hết ca sau khoảng 96 chuyến. Người thật phải tự tìm cách xếp nên nhiều khả năng giao ít chuyến hơn máy, nhất là từ chuyến 9. Chưa chơi thử trên trình duyệt hay điện thoại thật.

## Kiểm thử

`node test.js` kiểm tra:
- xoay món và kích thước sau khi xoay;
- độ khó tăng dần: thùng không nhỏ lại, thùng chật dần, giờ thưởng giảm về 0, luật mở đúng chuyến;
- 720 chuyến sinh ra (30 hạt giống × 24 chuyến): luôn sáu món, tên không trùng, đúng số nhãn, lời giải kèm theo đúng mọi luật, bộ giải tìm được lời giải;
- từng luật khi đặt: nóng kề lạnh cạnh bên và trên dưới, chéo góc được, kiện gửi sẵn, chồng món, lòi ra ngoài, đơn đầu, đồ nặng;
- ba sao, giờ thưởng, chuỗi gọn và hệ số nhân, nhấc lại thì đứt chuỗi, chậm thì mất sao nhanh, đồng hồ dừng khi xe chạy;
- hoàn tác, đặt sai không đổi gì;
- gợi ý dẫn tới đích, tốn giờ, chỉ một sao, và chỉ đúng món đặt sai khi hết đường;
- thong thả không chạy giờ, chạy giờ thì hết giờ là hết ca;
- người chơi máy: không làm gì, bấm bừa, chơi khá, chơi giỏi, đặt cực nhanh đều hết ca.

`node test-ui.js` chạy giao diện trong DOM giả lập bằng Node, hai lần: bản nhiều tệp và bản một tệp `choi-ngay.html`. Nó kéo thả từng món theo lời giải (có xoay bằng nút), chạm sai chỗ, dùng gợi ý, phím tắt, tạm dừng khi rời tab, tắt âm, bấm bừa nhiều ván tới hết giờ, đổi cỡ màn hình 320×460, 800×300, 320×560 giữa ván và kéo thả vẫn trúng, chơi Thong thả rồi Kết ca, và kiểm tra không lệnh vẽ nào nhận số lỗi. Nó cũng kiểm tra `choi-ngay.html` đúng là bản dựng mới nhất và không tải tệp ngoài.

Sửa `index.html`, `style.css`, `game.js` hoặc `ui.js` xong thì chạy `node build-choi-ngay.js` để dựng lại `choi-ngay.html`.

## Tệp

- `game.js`: luật chơi, sinh chuyến, bộ giải, độ khó, điểm.
- `ui.js`: vẽ canvas, hoạt họa, hạt, âm thanh, kéo thả, bàn phím.
- `style.css`, `index.html`: giao diện, màn mở đầu và màn tổng kết.
- `choi-ngay.html`: bản một tệp, dựng bằng `build-choi-ngay.js`.
- `test.js`, `test-ui.js`: kiểm thử.

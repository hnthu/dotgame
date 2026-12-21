# Bến Đò Chợ Nổi · làm lại 21/12/2026

Game chở đò tiếng Việt, chơi bằng chạm trên điện thoại hoặc bằng bàn phím. Sáng sớm ở một chợ nổi miền Tây hư cấu, bạn chèo chiếc đò ba ô qua lại giữa Bến Chợ và Bến Cồn. Đơn hàng hiện ra ở hai bờ, mỗi đơn có hạn giao. Nước lên xuống theo nhịp: nước lớn chở được 3 ô, nước ròng chỉ còn 1 ô. Giao xong một số đơn thì bờ bên kia có đơn phải chở về.

Mở `index.html` (giữ cùng thư mục với `game.js`, `ui.js`, `style.css`) hoặc chơi trên [GitHub Pages](https://hnthu.github.io/dotgame/games/2026-12-14-ben-do-cho-noi/). Không cần mạng, tài khoản hay thư viện ngoài. Hình vẽ bằng canvas, âm thanh tự tổng hợp bằng Web Audio, có nút tắt âm. Trình duyệt chỉ lưu điểm kỷ lục và lựa chọn tắt âm. Không theo dõi, không quảng cáo, không thanh toán.

## Luật chơi

- Chạm thùng hàng ở bến đang có đò để xếp lên. Đò chở tối đa 3 ô; thùng lớn chiếm 2 ô. Chạm lại thùng (trên đò hoặc chỗ cũ dưới bến) để dỡ xuống.
- Bấm **Qua sông** (hoặc phím cách). Đò qua sông mất khoảng một giây, chở càng nặng càng chậm một chút.
- **Nhịp nước:** cọc đo bên trái chia ba vùng ghi số 1, 2, 3. Mực nước lúc rời bến quyết định chở được mấy ô. Ô trên đò vượt giới hạn hiện gạch chéo, nút đổi thành "Quá tải". Thanh dưới cùng ghi mức nước, nước đang lên hay rút và bao lâu nữa nước lên đủ. Từ con nước 4 có lúc nước cạn hẳn, đò mắc cạn, phải đợi.
- **Hạn giao:** thanh dưới mỗi thùng ngắn dần (xanh, vàng, đỏ). Còn dưới 5 giây thì hiện số giây và thùng rung. Trễ một đơn là mất một **nón**, hết 3 nón là tan chợ. Hàng đã rời bến thì không trễ nữa.
- **Đơn chở về:** thùng có dấu **↩** giao xong thì bờ đó hiện một đơn chở về (rổ trả hoặc tiền hàng), điểm ×2. Chở nó về ngay chuyến kế tiếp được thưởng **Hai chiều** +25.
- **Chuỗi:** chuyến nào cũng có hàng thì hệ số điểm tăng ×2, ×3… tối đa ×5. Một chuyến đò trống là mất chuỗi. Đò đầy 3 ô được +15. Cập bến khi đơn còn hơn nửa hạn được +5.
- **Hẹn đón:** chạm hàng ở bờ bên kia (cả lúc đò đang chạy) để hẹn. Đò cập là hàng hẹn tự lên đò nếu còn chỗ.
- Mỗi 8 đơn là lên một **con nước** mới. Cứ hai con nước được trả lại một nón (tối đa 3).
- Máy tính: phím 1–5 chọn thùng ở bến có đò, Q W E R T hẹn đón bờ bên kia, phím cách hoặc Enter để qua sông.
- Rời tab thì sông đứng lại.

Độ khó tăng theo số đơn đã giao, không theo thời gian: đơn mới dày hơn (3,6 giây một đơn xuống sàn 1,2 giây), hạn giao ngắn dần (20 giây xuống sàn khoảng 8 giây), nước đổi nhanh hơn (chu kỳ 10 giây xuống 5,5 giây), có thùng 2 ô từ con nước 2, nhiều đơn chở về hơn, và nước cạn hẳn từ con nước 4. Hạn giao luôn đủ cho đò quay về đón và đợi nửa con nước.

## Đã đổi gì so với bản cũ và vì sao

Bản 14/12 là câu đố tĩnh 4 ca thủ công, bấm nút trên trang, theo nhịp rời rạc. Bản này giữ tên, chủ đề và ba ý chính (chở hàng qua sông bằng đò, nhịp nước, hạn giao, đơn chở về) nhưng làm lại lối chơi và hình ảnh.

- **Bốn ca cố định thành một phiên chơi liên tục, đơn sinh tự động, khó dần.** Thomas muốn game có lối chơi gây nghiện. Bốn ca giải xong là hết, không có lý do chơi lại. Giờ mỗi ván 1–3 phút, có điểm, kỷ lục, chuỗi và con nước để vượt.
- **Nhịp nước theo bước thành mực nước lên xuống liên tục.** Bản cũ ghi sẵn sức chở từng nhịp nên người chơi chỉ cần đếm. Giờ nước chảy thật trên cọc đo, nên mỗi lần rời bến là một quyết định: đi ngay với ít hàng hay đợi nước lên chở đầy mà có thể trễ đơn khác. Người chơi máy biết đợi nước được điểm cao hơn khoảng 30%.
- **Hạn giao theo nhịp thành đồng hồ thật trên từng thùng.** Đồng hồ là một phần của luật, hiện rõ bằng thanh và số giây, không có đếm ngược giả hay lời thúc ép.
- **Đơn "chờ món khác giao xong" thành dấu ↩ và đơn chở về ×2, thưởng Hai chiều.** Ý cũ (giao xong mở đơn quay về) trở thành phần thưởng chính, khiến chuyến về có hàng thay vì chạy trống, và nối với chuỗi điểm.
- **Thêm hẹn đón.** Lúc đò đang qua sông người chơi không phải ngồi chờ: có thể chọn trước hàng ở bờ sắp tới.
- **Bỏ Hoàn tác, Gợi ý và link chia sẻ theo ca.** Ba thứ này hợp với câu đố có lời giải, không hợp với game chạy theo thời gian thực. Thay bằng màn tổng kết và kỷ lục lưu trong trình duyệt.
- **Trang bấm nút thành cảnh vẽ bằng canvas:** sông có sóng, ghe bẹo trôi xa, bãi bùn lộ ra khi nước ròng, đò có mắt ghe và người chèo đội nón, thùng nảy lên đò, hạt nước bắn khi xếp hàng và khi rời bến, đồng xu và chữ điểm bay khi giao, rung nhẹ và chớp đỏ khi trễ hẹn, âm thanh riêng cho xếp hàng, rời bến, giao hàng, đơn chở về, nước lên, lên con nước và trễ hẹn.
- **Bỏ mục nghiên cứu ba game tham khảo và phép thử gói "Phiên chợ Tết" 29.000đ.** Mục nghiên cứu so sánh cơ chế câu đố của bản cũ, không còn đúng với lối chơi mới. Phép thử doanh thu chưa từng chạy và dựa trên gói ca thủ công đã bỏ. Cả hai vẫn còn trong lịch sử git của repo.
- **Bỏ dòng "Không giới hạn thời gian suy nghĩ"** vì không còn đúng.

## Thiết kế, phản biện và những gì đã cắt

Môi trường làm việc hôm nay không có công cụ tạo phiên con, nên các vai làm tuần tự trong cùng một phiên, mỗi vai viết riêng trước khi sang vai sau.

Người phản biện chỉ ra tám điểm yếu của bản thiết kế đầu, đã sửa như sau:
- **Thời gian chết lúc đò chạy và lúc chờ nước:** thêm hẹn đón; qua sông chỉ khoảng một giây.
- **Mực nước khó đọc trên điện thoại, khó cho người khó phân biệt màu:** cọc đo có số 1/2/3, ô đò vượt giới hạn gạch chéo, nút và thanh dưới ghi bằng chữ ("Nước lớn · chở 3 ô", "Quá tải 3/2"), có tiếng báo khi nước lên.
- **Đơn sinh ra không kịp giao:** hạn tối thiểu bằng hai lượt qua sông đầy cộng nửa chu kỳ nước cộng 3 giây; không sinh đơn vào bờ đã đầy; đơn chở về đợi chỗ trống mới hiện.
- **Hạn giao khó thấy:** thanh hạn dưới mỗi thùng, dưới 5 giây hiện số giây, thùng rung.
- **Bấm đi lúc quá tải mà không hiểu vì sao:** đò lắc, chữ báo "Nước ròng: chở tối đa N ô", nút đổi màu.
- **Hàng trễ giữa sông thì oan:** hàng đã rời bến không bị tính trễ.
- **Chơi chắc thì trụ vô tận:** ở sàn độ khó, đơn mới đến nhanh hơn sức chở trung bình của đò; kiểm thử người chơi máy phản xạ 0,05 giây rồi cũng tan chợ.
- **Loại hàng chỉ khác màu:** mỗi loại có hình riêng (lá, cá, quả, bánh lá, hũ, rổ, đồng xu) và chữ tên ngắn.

Cắt bỏ: lái đò né dòng chảy, nhiều đò cùng lúc, thời tiết, cửa hàng nâng cấp đò, thùng 3 ô.

## Chơi thử và sửa sau khi làm

Vai người chơi thử đọc lại mã như một người chơi, tính bố cục ở màn 320 px và màn nằm ngang, chạy mô phỏng. Đã sửa:
- Bản đầu quá dễ: người chơi máy bấm bừa trụ được 99 giây. Hạn giao rút từ 24 xuống 20 giây, đơn đến dày hơn, và nón chỉ được trả lại sau mỗi hai con nước thay vì mỗi con nước.
- Đò đậu ở Bến Chợ che mất thanh hạn và số giây của hàng trên bến. Hạ chỗ đậu xuống thấp hơn.
- Chữ "BẾN CỒN" đè lên số giây của thùng ô 1 trên màn thấp. Dời xuống dưới.
- Dòng trạng thái và chữ trên nút dài thì xuống dòng, làm khung vẽ đổi chiều cao mà tọa độ chạm không cập nhật. Cố định chiều cao, rút ngắn chữ, và đo lại khung vẽ mỗi khi bố cục đổi.
- Màn nằm ngang: đò cao gần bằng cả lòng sông. Giới hạn chiều cao đò theo lòng sông.
- Thùng trượt lên đò nhanh chậm theo tốc độ khung hình. Đổi sang theo thời gian thực.
- Lựa chọn tắt âm mất khi mở lại trang. Giờ được lưu.

Kết quả mô phỏng sau khi sửa (16 ván mỗi kiểu): không làm gì thì tan chợ sau khoảng 30 giây; bấm bừa khoảng 1 phút; người chơi máy phản xạ trung bình chơi khoảng 2 phút 10 giây, giao khoảng 62 đơn; người chơi máy biết hẹn đón và đợi nước chơi lâu hơn chút và được điểm cao hơn khoảng 30%; người chơi máy gần như hoàn hảo trụ khoảng 2,5–3,5 phút rồi cũng tan chợ. Người thật có thể nhanh hoặc chậm hơn máy. Chưa thử trên trình duyệt và điện thoại thật.

## Kiểm thử

`node test.js` kiểm tra:
- bốn vùng mực nước, nước cạn hẳn chỉ từ con nước 4, chu kỳ nước và dự báo lúc nước lên;
- ván mới có đơn rau mở màn với hạn rộng;
- xếp lên, dỡ xuống, đò hết chỗ, quá tải theo nước, mắc cạn, không chạm được bờ vừa rời;
- điểm giao hàng, cập sớm, đò đầy, đơn chở về ×2, Hai chiều, chuỗi và chuỗi tối đa ×5, chuyến trống mất chuỗi;
- hẹn đón, kể cả lúc đò đang chạy, và bỏ hẹn khi hết chỗ;
- trễ hẹn mất nón và đứt chuỗi, hàng trên đò đang chạy không trễ, hết nón là thua;
- lên con nước và trả nón;
- đơn chở về đợi chỗ khi bờ đầy;
- độ khó tăng dần có sàn, hạn giao luôn đủ cho đò quay về;
- người chơi máy: không làm gì, bấm bừa, chơi trung bình, chơi khá, chơi gần hoàn hảo.

`node test-ui.js` chạy giao diện trong DOM giả lập bằng Node: kiểm tra các thẻ trang chủ đọc, chơi chuyến đầu bằng phím, bấm ngẫu nhiên qua nhiều ván (chạm, nút, phím), tạm dừng khi rời tab, tắt âm, đổi cỡ sang 320×560, nằm ngang 800×360 và 320×480, canvas tối đa 2 lần mật độ điểm ảnh, không có số lỗi khi vẽ. Chế độ giảm chuyển động đã được chạy thử một lần bằng cách bật `matchMedia` trong bản sao của test này.

## Tệp

- `game.js`: luật chơi, nhịp nước, sinh đơn, độ khó.
- `ui.js`: vẽ canvas, hoạt họa, hạt, âm thanh, thao tác chạm và phím.
- `style.css`, `index.html`: giao diện, màn mở đầu, màn tổng kết, thanh qua sông.
- `test.js`, `test-ui.js`: kiểm thử.

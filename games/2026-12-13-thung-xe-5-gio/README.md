# Thùng Xe 5 Giờ

Puzzle tiếng Việt, chơi offline bằng trình duyệt. Giải nén nguyên thư mục và mở **index.html** (hoặc mở **choi-ngay.html**, bản một tệp có sẵn trong ZIP). Không cần cài đặt, tài khoản hay mạng. Nếu mở trực tiếp trên điện thoại bằng ứng dụng Tệp chỉ thấy bản xem trước, hãy thử trên máy tính hoặc chạy trên một máy chủ tĩnh theo lựa chọn của bạn.

## Một chuyến
Xếp đủ sáu món vào thùng 4×4, tránh hai ô khóa. Đơn giao đầu phải chạm hàng trên; thức uống quy định chạm hàng dưới; cặp nóng–lạnh không được chung cạnh. Chạm để chọn và đặt; chạm một ô đã xếp để nhấc món. Có xoay, hoàn tác, đặt lại, gợi ý tự tính và sao chép kết quả. Bốn ca mẫu luôn mở; “Hôm nay” luân phiên bốn ca theo múi giờ Việt Nam (không sinh ca vô hạn). Không nhuộm điểm theo thời gian. Hoàn thành không dùng gợi ý là cách tự đặt thử thách. Không có backend, phân tích hành vi, quảng cáo hoặc thanh toán. Lưu dấu đã giải của ca hôm nay trên thiết bị khi localStorage khả dụng.

## Đối chiếu ngày 13/12/2026
- [Snug Satchel](https://mikadilo.itch.io/snug-satchel/devlog/1848036/snug-satchel-is-out-24-packing-puzzles-free-in-your-browser) mới phát hành puzzle xếp túi trên web với mục tiêu tối đa giá trị. Thùng Xe đòi đủ món lẫn ba quy tắc giao hàng, không tính giá trị đồ mang.
- [Pack It Up: Tidy Sort](https://ridogames.itch.io/pack-it-up) vừa xuất hiện trên itch.io, lấy thao tác đóng đồ bằng chạm. Thùng Xe dùng sơ đồ ô, xoay hình và đối chiếu phiếu giao.
- [Room Tidy: Sort Puzzle](https://play.google.com/store/apps/details?id=com.lemjoy.oversea.google.roomsortpuzzle) cho thấy dòng xếp đồ đã có trên di động. Việc có game tương tự mới ra là tín hiệu nguồn cung, không chứng minh người Việt muốn trả tiền.
- [Seeing Stars](https://store.steampowered.com/app/2828160/A_Little_to_the_Left_Seeing_Stars/) cho thấy có tiền lệ bán gói màn xếp đồ. Đây là mô hình tham khảo, không phải doanh thu hay mức giá chuẩn cho puzzle web tiếng Việt.

## Giả thuyết kiếm tiền, chưa kiểm chứng
Người Việt mê câu đố ngắn có thể trả **29.000đ một lần** cho bộ **20 ca giao hàng mới**, có bảng kết quả cá nhân, không quảng cáo; bốn ca mẫu vẫn miễn phí. Test rẻ: cho 20 người thích puzzle chơi bản miễn phí trong 48 giờ sau khi được phép thử; hỏi đúng mức giá ngay sau khi họ chơi xong. Chỉ làm gói 20 ca nếu ít nhất 5 người muốn mua ở mức này; đó vẫn chỉ là ý định. Bước sau mới dùng bản thử 5 ca để tìm ít nhất 3 giao dịch có thật trong số người đã đồng ý, chỉ khi chủ dự án cho phép nhận tiền. Không làm thêm nếu dưới ngưỡng; hỏi xem mắc ở thao tác hay thiếu màn đủ khác nhau. Không thêm đo lường vào trò chơi mặc định.

## Kiểm thử
- `node test.js`: bốn ca có lời giải, không đè ô khóa, kiểm tra điều kiện và xoay.
- `node test-ui.js`: kiểm tra các nút và tiến độ bằng mô phỏng DOM.
- Giao diện kiểm bằng Chromium: màn desktop, viewport mobile và bản offline; không khẳng định đã test trên Safari iOS.


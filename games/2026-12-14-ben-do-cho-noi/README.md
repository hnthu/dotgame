# Bến Đò Chợ Nổi

Game tĩnh tiếng Việt về một bến đò miền Tây hư cấu. Sắp hàng qua hai bờ theo hạn giao, sức nước và chuỗi đơn hai chiều: hàng đi trước có thể mở món phải chở về. Bốn ca thủ công, không giới hạn thời gian suy nghĩ. Chơi bằng chạm hoặc bàn phím. Có hoàn tác, gợi ý theo trạng thái bàn và link chia sẻ đúng ca, không chứa lời giải.

Mở `index.html` (giữ cạnh `style.css` và `game.js`) hoặc chơi trên [GitHub Pages](https://hnthu.github.io/dotgame/games/2026-12-14-ben-do-cho-noi/). Không dùng thư viện, API hay tài nguyên bên ngoài. Bộ nhớ cục bộ chỉ lưu các ca đã thắng; không có theo dõi, quảng cáo, thanh toán hay máy chủ.

## Nghiên cứu lúc làm game (14/12/2026)

- [Ferry Bay, 05/12](https://lomivio.itch.io/ferry-bay) dùng cặp động vật/hàng không được để lại chung; nước đổi mở tuyến khác. Bến Đò không dùng xung đột cặp hay thay mạng tuyến.
- [Tideline, 29/11; devlog 02/12](https://cicada-tideline.itch.io/tideline) phối hợp nhiều đò, khách đến và kênh hẹp. Bến Đò dùng một đò và chuỗi giao/nhận trả giữa hai bến, với cửa sổ giao riêng cho từng món.
- [Beacon Ferry, 09/12](https://thienhuynh95.itch.io/beacon-ferry) là trò giữ thăng bằng khi xếp hàng; giá niêm yết tối thiểu 1,99 USD không chứng minh có người mua. Bến Đò không xếp hình hoặc cân tải như trò này hay game Thùng Xe 5 Giờ của Dotgame.

Các phát hành là tín hiệu nguồn cung của dòng puzzle ngắn trên trình duyệt, không chứng minh nhu cầu ở Việt Nam. Khác biệt thử nghiệm: giao xong đơn sang cồn mở ra đơn quay về, khiến chuyến đò trống có thể là nước đi đúng.

## Một phép thử doanh thu chưa chạy

Đối tượng: người thích giải đố ngắn đã tự chơi hết ít nhất hai ca. Đề nghị xem bản mẫu gói “Phiên chợ Tết” gồm 12 ca mới ở giá giả định 29.000đ, không thu tiền. Hỏi 12 người tự nguyện; chỉ thiết kế pilot khi có ít nhất 3 người chủ động để lại lời nhắn muốn mua đúng giá. Đây là tín hiệu ý định, chưa phải doanh thu; không đưa thanh toán lên GitHub Pages.

## Kiểm thử

`node test.js` chạy lời giải của cả bốn ca, kiểm tra khóa hàng, ô tải, nước cạn, quá hạn và hoàn tác theo trạng thái bất biến. Tài nguyên hình là SVG/CSS tự tạo.

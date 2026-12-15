# Hẻm Lên Đèn

Câu đố tĩnh bốn màn. Người chơi xoay từng đèn cố định để rọi lối đi với số pin giới hạn, nhưng không được rọi vào cửa sổ nhà đang ngủ. Có ô cần hai luồng sáng chồng nhau. Tường cản tia; đèn chỉ rọi ba ô và một hướng. Có gợi ý, hoàn tác, chơi lại và link đúng màn không lộ lời giải.

Mở `index.html` với CSS và JS cùng thư mục, hoặc [chơi trên GitHub Pages](https://hnthu.github.io/dotgame/games/2026-12-15-hem-len-den/). Hỗ trợ chạm và Tab/Enter, không mạng backend, không thu dữ liệu, không quảng cáo hay thanh toán. SVG/ảnh bên ngoài không cần thiết; màn hình dựng bằng CSS.

## Đối chiếu thị trường (15/12/2026)

- [Light Path (08/12)](https://nanairoworks.itch.io/light-path) và [RayBox (09/12)](https://tutul-abdurrahman.itch.io/raybox) là các câu đố trình duyệt thiên về đổi đường đi của tia. Hẻm Lên Đèn không có gương hoặc lăng kính; chọn hướng phát và đèn được cấp pin.
- [Lumi Logic (02/12)](https://beonn.itch.io/lumi-logic) đi theo Akari: đặt đèn để chiếu mọi ô mở. Hẻm Lên Đèn giới hạn vị trí đèn, cho phép chồng tia ở ô cần sáng mạnh, và yêu cầu giữ một số ô tối.
- [Lightmatter Full Game](https://store.steampowered.com/app/1179290/) cho thấy có sản phẩm giải đố ánh sáng dạng nâng cấp trả phí, nhưng game 3D này không phải đối thủ sát và không xác thực nhu cầu ở Việt Nam. Các phát hành tháng 12 nêu trên là tín hiệu nguồn cung, không phải doanh số. Khác với hai game Dotgame trước, vòng chơi không xếp hàng hay điều phối theo thời gian.

## Giả thuyết kiếm tiền

Thử gói in “Hẻm nhà mình”: 12 bàn A4 tiếng Việt, có trang lời giải riêng, giá giả định 25.000đ cho phụ huynh có con 8–12 tuổi thích đố giấy. Trước khi làm cả bộ, đưa bản PDF hai bàn và giá dự kiến cho 10 phụ huynh tự nguyện. Chỉ làm gói nếu ít nhất 3 người chủ động xin báo khi bán ở đúng giá. Chưa thử, chưa thu tiền, không triển khai giao dịch trên Pages.

## Kiểm thử

`node test.js` duyệt lời giải mỗi bàn và kiểm tra tường, tầm chiếu, pin, cửa sổ và ô hai tia.

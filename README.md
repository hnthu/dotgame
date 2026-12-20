# Dotgame

Những game đố ngắn bằng tiếng Việt, chơi ngay trên trình duyệt điện thoại hoặc máy tính. Không cần cài đặt, tài khoản hay kết nối mạng.

Mở `index.html` ở thư mục gốc để xem danh sách và chọn game.

## Các game

| Ngày | Game | Lối chơi |
| --- | --- | --- |
| 13/12/2026 | [Thùng Xe 5 Giờ](games/2026-12-13-thung-xe-5-gio/) | Xếp sáu món vào thùng xe 4×4 theo luật giao hàng |
| 14/12/2026 | [Bến Đò Chợ Nổi](games/2026-12-14-ben-do-cho-noi/) | Chở hàng qua sông theo nhịp nước và hạn giao |
| 15/12/2026 | [Hẻm Lên Đèn](games/2026-12-15-hem-len-den/) | Xoay đèn rọi lối đi, giữ tối cửa sổ nhà đang ngủ |
| 16/12/2026 | [In Tem Tết](games/2026-12-16-in-tem-tet/) | Chồng khuôn in sao cho ra đúng mẫu màu |

Mỗi game có bốn màn, kèm hoàn tác, gợi ý và chơi lại. Thư mục của từng game có README riêng mô tả luật chơi chi tiết.

## Cấu trúc

```
index.html              Trang chủ, liệt kê các game
games/<ngày>-<tên>/     Mỗi game một thư mục
  index.html            Trang chơi
  game.js               Luật chơi và các màn
  style.css             Giao diện
  test.js               Kiểm thử lời giải và luật chơi
```

Game viết bằng HTML, CSS và JavaScript thuần, không dùng thư viện ngoài, không có máy chủ, không quảng cáo và không thu thập dữ liệu. Tiến độ đã giải chỉ lưu trong trình duyệt của người chơi.

## Chạy và kiểm thử

Mở thẳng `index.html` của một game là chơi được. Nếu trình duyệt chặn khi mở file cục bộ, chạy một máy chủ tĩnh ở thư mục gốc rồi vào `http://localhost:8000`:

```
python3 -m http.server 8000
```

Kiểm thử cần Node.js. Chạy trong thư mục của từng game:

```
node test.js
```

Thùng Xe 5 Giờ có thêm `node test-ui.js` để kiểm tra các nút bấm.

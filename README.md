# Dotgame

Những game đố ngắn bằng tiếng Việt, chơi ngay trên trình duyệt điện thoại hoặc máy tính. Không cần cài đặt, tài khoản hay kết nối mạng.

Mở trang chủ `index.html` để xem danh sách và chọn game. Mỗi thư mục game có README riêng mô tả luật chơi.

## Thêm game mới

Chỉ cần thêm một thư mục mới trong `games/`, không phải sửa trang chủ hay file chung nào. Trang chủ tự tìm các thư mục trong `games/` và hiện game mới nhất lên đầu.

1. Đặt tên thư mục theo dạng `games/YYYY-MM-DD-ten-game/`, ví dụ `games/2026-12-17-ten-game/`. Ngày trong tên thư mục là ngày hiện trên thẻ game.
2. Trong thư mục có `index.html` của game. Trang chủ lấy thông tin từ phần `<head>` của file này:

```html
<title>Tên game</title>
<meta name="description" content="Một hai câu giới thiệu lối chơi.">
<meta name="dotgame:tag" content="Thể loại ngắn">
```

`<title>` là bắt buộc. Hai thẻ `meta` có thể bỏ, khi đó thẻ game chỉ hiện ngày và tên.

Thư mục không đúng dạng tên trên sẽ bị bỏ qua.

## Cấu trúc

```
index.html              Trang chủ, tự liệt kê các game
games/<ngày>-<tên>/     Mỗi game một thư mục
  index.html            Trang chơi
  game.js               Luật chơi và các màn
  style.css             Giao diện
  test.js               Kiểm thử lời giải và luật chơi
```

Game viết bằng HTML, CSS và JavaScript thuần, không dùng thư viện ngoài, không có máy chủ, không quảng cáo và không thu thập dữ liệu. Tiến độ đã giải chỉ lưu trong trình duyệt của người chơi.

## Trang chủ tìm game bằng cách nào

- **Trên GitHub Pages:** Pages không liệt kê được thư mục, nên trang chủ hỏi GitHub API danh sách thư mục trong `games/` của nhánh `main`. Kết quả được lưu tạm 10 phút trong trình duyệt. GitHub cho mỗi địa chỉ IP 60 lần hỏi mỗi giờ khi không đăng nhập; nếu vượt mức, trang chủ hiện lời nhắn kèm link tới thư mục `games` trên GitHub.
- **Trên máy:** chạy máy chủ tĩnh ở thư mục gốc rồi vào `http://localhost:8000`. Trang chủ đọc thẳng danh sách thư mục từ máy chủ này, không cần mạng.

```
python3 -m http.server 8000
```

Mở `index.html` trang chủ bằng cách nhấp đúp (đường dẫn `file://`) sẽ không hiện được danh sách. Riêng từng game vẫn mở trực tiếp được.

## Kiểm thử

Kiểm thử cần Node.js. Chạy trong thư mục của từng game:

```
node test.js
```

Thùng Xe 5 Giờ có thêm `node test-ui.js` để kiểm tra các nút bấm.

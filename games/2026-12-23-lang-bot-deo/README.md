# Làng Bột Dẻo

Game học Toán, Tiếng Việt và Tiếng Anh cho bé lớp 1 đến lớp 5. Bé nặn bột: **kéo hai cục cho dính, kéo dây trên thanh bột cho đứt**. Mỗi bài đúng là một phần của bạn tò he hiện ra, đủ sáu bài thì bạn mở mắt, hắt xì và dọn về làng.

Chơi bằng ngón tay, chuột hoặc bàn phím (Tab để chọn, Enter để chạm, mũi tên để đo chỗ ngắt). Không cần mạng sau khi tải trang.

## Bé luyện gì

Nội dung chọn theo Chương trình giáo dục phổ thông 2018, chỉ lấy những phần hợp với động tác dính và ngắt. Đây là game luyện tập, không thay bài học trên lớp và chưa được đo xem có giúp bé học tốt hơn hay không.

| Lớp | Toán | Tiếng Việt | Tiếng Anh |
|---|---|---|---|
| 1 | Bù cho đủ và bớt đi tới 10, chục và đơn vị, cặp số cộng lại | Ghép âm, vần, thanh; viết c/k, g/gh, ng/ngh | Màu và con vật, số đếm, từ và hình |
| 2 | Cộng, trừ có nhớ; bảng nhân 2 và 5 | Từ chỉ sự vật, hoạt động, đặc điểm; ngắt câu | Cỡ, màu, quần áo; số đến 20 và đồ chơi; từ và hình |
| 3 | Bảng nhân 3 đến 9, chia có dư, một phần mấy | Trái nghĩa, đồng nghĩa, dấu cuối câu | in/on/under, There is/are, từ và hình |
| 4 | Phân số, phân số bằng nhau, trung bình cộng | Chủ ngữ và vị ngữ; danh, động, tính từ; thành ngữ | can, nghề và nơi làm, thì quá khứ đơn |
| 5 | Số thập phân, phần trăm, số bằng nhau | Kết từ nối vế câu, thành ngữ, đồng nghĩa | will go by, quickly/slowly, từ và hình |

Toán tự sinh số. Tiếng Việt và Tiếng Anh có hơn 400 câu, cặp từ và từ soạn tay trong `bai.js`, cộng với các câu ghép từ con vật, màu, hành động. Vận tốc, thể tích, đổi yến tạ, từ nhiều nghĩa chưa có vì không hợp động tác nặn.

## Lối chơi

- **Một lượt sáu bài**, xen kẽ ít nhất hai kiểu. Miếng cuối quay lại dạng bé vướng, với số hoặc câu mới.
- **24 món biết trước:** 12 bạn và 12 đồ vật, thấy bóng mờ từ đầu, không có quà ngẫu nhiên. Đủ 24 thì làng mở hội.
- **Sai không mất gì.** Lần một cho thấy điều bé vừa nặn ("6 × 8 = 48, mà cần 42"), lần hai gợi ý đúng chỗ vướng, từ lần ba có bàn tay mờ làm mẫu.
- **Tự chỉnh mức:** đúng ngay ba bài thì khó hơn, vướng hai bài liền thì dễ lại.
- **Điểm dừng:** hết lượt chỉ có một nút Về làng. Sau ba lượt trong ngày làng tối, các bạn đi ngủ. Không khoá, không đếm ngược, không nhắc quay lại, không phạt nghỉ chơi.
- **Góc ba mẹ** (giữ nút một giây): đổi lớp, xem bé đã luyện gì, tắt nhạc, tắt giọng đọc, xoá dữ liệu.

Game không hỏi tên, không gửi gì đi đâu. Tiến độ nằm trong trình duyệt của máy.

## Cách làm

1. **Tìm hiểu:** đọc chương trình 2018 của ba môn, xem các game học được trẻ thích.
2. **Ba người thiết kế làm riêng**, cả ba đều ra ý tò he bột nặn với cách chơi khác nhau. Họ là ba phiên AI cùng loại, nên việc trùng ý không phải bằng chứng độc lập.
3. **Hội đồng ba vai** (bé, cô giáo, phụ huynh kiêm người lập trình) chấm 118, 114, 110 điểm. Lấy bản 118 làm nền, ghép phần hay của hai bản kia.
4. **Người soát nội dung riêng** đọc từng câu, vét mọi cách ghép và tìm ra 15 chỗ sai cùng 26 chỗ nên sửa. Đã sửa.
5. **Người chơi thử riêng** nêu 25 điểm, nặng nhất là chạm nhầm bị tính thành trả lời. Đã sửa.

Các vai trên đều là AI. Chưa có trẻ em hay giáo viên thật nào chơi thử.

## Tệp

```
bai.js      Câu hỏi soạn tay
game.js     Sinh bài, chấm, gợi ý, mức khó, tiến độ
art.js      Nét vẽ nhân vật, đồ vật, cảnh
ui.js       Màn hình, thao tác, âm thanh, giọng đọc
test.js     Vét 35.100 bài tự sinh: đúng một đáp án, đúng phạm vi lớp, không ghép ra tiếng tục
test-ui.js  Chơi trọn 15 lượt (3 môn × 5 lớp) bằng sự kiện chạm, ở 7 cỡ màn
```

```
node test.js
node test-ui.js
```

Thêm câu: sửa `bai.js` rồi chạy `node test.js`. Khi sửa tệp nào, tăng số `?v=` của tệp đó trong `index.html`.

Chữ dùng font Nunito (giấy phép SIL OFL, xem `OFL-Nunito.txt`), đã rút gọn còn chữ Latinh và chữ Việt. Biểu tượng đồ vật là emoji của máy nên hình có thể hơi khác giữa các máy. Giọng đọc dùng giọng có sẵn trong máy; máy không có giọng Việt hoặc Anh thì phần đó im lặng, bé vẫn chơi được nhờ hình và chữ.

## Chưa kiểm

Điện thoại thật, Safari iOS, âm thanh và giọng đọc nghe bằng tai, tốc độ trên máy yếu, trẻ em chơi thật.

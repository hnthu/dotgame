# Chó Cỏ Quây Vịt · 23/12/2026

Game vẽ vòng dây bằng tiếng Việt, chơi một ngón tay trên điện thoại hoặc máy tính. Đồng nước miền Tây từ sáng sớm tới chạng vạng: khoanh một vòng quanh bầy vịt, chú chó cỏ kéo dây chạy đúng theo vệt tay, vịt trong vòng nhảy hết lên lưng chó thành một cái tháp lắc lư. Giữ tay quây tiếp thì nhân điểm, nhấc tay thì lùa về chuồng.

Mở `index.html` (giữ cùng thư mục với `game.js`, `ui.js`, `style.css`) hoặc chơi trên [GitHub Pages](https://hnthu.github.io/dotgame/games/2026-12-23-cho-co-quay-vit/). Không cần mạng, tài khoản hay thư viện ngoài. Hình vẽ bằng canvas, âm thanh tự tổng hợp bằng Web Audio. Chỉ lưu kỷ lục, lựa chọn tắt âm, giảm chuyển động và vài dấu "đã chơi lần đầu" trong trình duyệt. Không theo dõi, không quảng cáo, không thanh toán.

## Luật chơi

**Vẽ vòng.** Đặt tay xuống và khoanh quanh bầy vịt. Chó chạy theo đúng vệt vừa vẽ, chỗ chưa chạy tới hiện bằng chấm kem. Dây cắt nhau hoặc gần chạm nhau là vòng tự thắt lại. Vòng còn hở một chút mà nhấc tay thì chó tự chạy nốt.

**Ăn hay thôi.** Đây là lựa chọn chính của cả ván.

- Vòng bắt được n con thì cộng 10 × n(n+1)/2 vào phần đang cõng: 3 con được 60, 5 con được 150, 8 con được 360.
- Mỗi vòng từ 3 con trở lên trong cùng một lần đặt tay thì lên một bậc nhân, tối đa ×5. Tiền cược là phần đang cõng nhân với bậc nhân, hiện ngay cạnh tháp vịt.
- Nhấc tay là chó lùa vịt về chuồng và điểm vào túi.
- Cõng càng nhiều chó chạy càng chậm, nên càng tham càng khó thoát.

**Ngỗng.** Chỉ có một luật: ngỗng đỏ mặt mới cắn đứt dây.

- Ngỗng mặt trắng đi lững thững và tự né dây. Đụng vào nó thì nó nhảy ra và quạu.
- Khi tháp đã lên ×2, ngỗng giận dần: cổ vươn thẳng, mặt đỏ, xì khói. Càng gần dây và bậc nhân càng cao thì càng mau giận. Từ phút thứ hai, tháp ×1 cũng làm nó giận nhưng rất chậm.
- Trước khi lao, nó hạ cổ, hiện dấu chấm than và một vạch đứt chỉ đúng chỗ sẽ lao tới.
- Dây bị cắn thì vịt văng hết ra đồng, chó choáng 0,9 giây. Nét vẽ trong lúc chó choáng vẫn được ghi lại và chạy bù.
- Đã nhấc tay thì không con ngỗng nào giận thêm hay bắt đầu lao nữa. Chỉ con đã báo trước đó mới còn kịp cắn.
- Khoanh ngỗng chung với từ 6 con vịt trở lên thì vịt úp sọt luôn ngỗng, thêm 200 vào phần đang cõng.

**Điểm thêm.** Vịt vàng thêm 100. Thoát khi ngỗng đang lao sát bên là "Sát nút!", thêm 50.

**Mặt trời là đồng hồ.** Ván bắt đầu với 60 giây. Gom về ở bậc nhân cao thì được thêm giờ, 1,1 giây mỗi bậc trên ×1. Mười hai giây cuối là "Chiều về", điểm gom nhân đôi. Mặt trời lặn mà vịt còn trên lưng thì chỉ tính ×1. Không ván nào quá 150 giây.

**Máy tính.** Chuột như ngón tay. Bàn phím: mũi tên hoặc WASD để chạy, giữ phím cách để thả dây, buông ra là gom. P tạm dừng, M tắt âm. Rời tab hay chuyển cửa sổ thì vịt đang cõng được gom về rồi game tạm nghỉ.

## Độ khó

| Giây | Có gì mới |
|---|---|
| 0 | 5 con vịt đứng túm giữa sân, vòng đầu rất dễ dãi |
| 8 | ngỗng thứ nhất |
| 20 | ngỗng thứ hai, vịt mẹ dắt bầy đi hàng một |
| 30 | vịt vàng, rồi cứ 20 giây một con |
| 42 | ngỗng thứ ba |
| 62 | bầy 8 con có ngỗng đi giữa, mồi ngon để úp sọt |
| 85 | ngỗng thứ tư, trời ngả vàng |
| 12 giây cuối | chiều về, bầy 8 tới 10 con, điểm nhân đôi |

Người chơi máy, 200 ván mỗi loại, khung dọc, số ở giữa:

| Người chơi máy | Điểm | Giây | Đứt dây mỗi phút |
|---|---|---|---|
| Vẽ bừa | 4.500 | 60 | 0,06 |
| Người mới | 16.870 | 69 | 0,35 |
| Trung bình | 52.470 | 100 | 0,48 |
| Giỏi, biết nhìn mặt ngỗng | 71.330 | 118 | 0,59 |
| Giỏi, vòng nào cũng gom ngay | 11.140 | 60 | 0 |
| Giỏi, cứ ×3 mới gom, không nhìn ngỗng | 62.820 | 119 | 0,34 |
| Giỏi, cứ ×4 mới gom, không nhìn ngỗng | 64.030 | 100 | 3,87 |
| Giỏi, cứ ×5 mới gom, không nhìn ngỗng | 51.570 | 81 | 5,91 |

Nhát quá thì ít điểm, tham quá cũng thua người biết nhìn ngỗng. Riêng cách "chờ tới ×5 nhưng thấy ngỗng báo là nhấc tay" ngang điểm với máy giỏi nhất. Máy không phải người, người thật có thể khác nhiều.

## Cách làm game hôm nay

Một nhóm nhiều vai làm việc độc lập, mỗi vai là một phiên làm việc riêng, để tránh ý kiến chủ quan của một người. Đây là game thứ hai trong ngày, nên hai người tìm trend được dặn bỏ qua các trend đã dùng.

### 1. Trend tham khảo

Đọc ngày 23/12/2026.

Game và casual:
- Vẽ một nét rồi hình vẽ thành nhân vật: Draw Cat ra tháng 11/2026, 4,7 trên 5 từ 11.080 lượt chấm, điểm cao nhất trong các game Poki mới mà nhóm mở xem: [Poki](https://poki.com/en/g/draw-cat).
- Chở đồ lắc lư, càng tham càng dễ đổ: Don't Drop 'Em! ra tháng 12/2026, 4,4 trên 5 từ 23.007 lượt chấm: [Poki](https://poki.com/en/g/dont-drop-em).

Việt Nam tuần này:
- Noel mà TP.HCM nắng tới 36 độ, là chuyện cười chung của cả tuần: [Tiền Phong, 22/12/2026](https://tienphong.vn/tphcm-nang-nong-dip-giang-sinh-nhieu-noi-len-toi-36-do-post1904755.tpo). Trong game chỉ còn lại bầu trời từ sáng tới tối và cái nón đỏ của chó.
- Tình thương dành cho mấy chú chó xấu lạ: [Tuổi Trẻ Cười, 19/12/2026](https://cuoi.tuoitre.vn/ngay-hoi-cua-nhung-chu-cho-xau-banh-nha-long-o-tphcm-100261219192706144.htm). Chú chó cỏ trong game là hình tự nghĩ ra, không vẽ theo con chó nào có thật.

Vịt chạy đồng là chuyện quen ở miền Tây, nhóm tự chọn chứ không lấy từ một trend. Các nguồn trên là tín hiệu thị trường, không chứng minh người chơi Việt sẽ chơi hay trả tiền cho game này.

### 2. Ba ý tưởng và điểm hội đồng

Ba người thiết kế viết ý tưởng riêng, không xem bài nhau. Hội đồng ba vai chấm riêng 5 tiêu chí, mỗi tiêu chí 10 điểm: độ mới, độ vui, độ cuốn, độ đẹp của hoạt họa và hiệu ứng, độ khả thi trong một ngày.

| Ý tưởng | Người chơi | Thiết kế | Kiếm tiền | Tổng |
|---|---|---|---|---|
| A. Quây Vịt 36 Độ: vẽ lưới quanh bầy vịt, càng đông càng nhiều điểm | 40 | 36 | 35 | **111** |
| C. Quây Vịt Chạy Đồng: chó kéo dây, quây tiếp để nhân điểm hay nhấc tay để gom | 32 | 38 | 40 | **110** |
| B. Muỗi Đốt Ông Noel: canh vợt điện cho sét nhảy hết đàn muỗi mà không đụng bụng ông Noel | 36 | 32 | 33 | 101 |

A và C do hai người nghĩ ra độc lập mà trùng đúng một cảnh. A hơn 1 điểm, còn hai trên ba vai chọn C. Cả hai bên đều khuyên mượn phần hay của bên kia, nên game này gộp lại: vòng dây đúng y nét tay như A, tháp vịt và lựa chọn ăn hay thôi như C. Người chơi thích A vì khỏi đọc luật. Người thiết kế và người lo kiếm tiền thích C vì tiền cược nằm ngay trên lưng chó, ai nhìn cũng hồi hộp.

### 3. Phản biện

Người phản biện dựng mô phỏng rồi mới chốt luật. Những điểm đổi lớn:

- **Dây dính liền ngón tay thì tay nhanh ăn hết:** máy giỏi khép thêm 47% số vòng và ván nào cũng chạm trần 150 giây. Đổi thành chó chạy theo vệt vẽ, có giới hạn tốc độ.
- **Chó đuổi theo ngón tay thì vòng bị co nhỏ:** chó chạy đúng vệt, vòng giữ được 97 tới gần 100% diện tích đã vẽ ở tốc độ tay thường.
- **Người cẩn thận vẫn bị đứt dây vì xui:** chỉ ngỗng đỏ mặt mới cắn, và ngỗng gần như chỉ giận khi có người tham.
- **Quây vòng tí hon để nuôi bậc nhân:** phải từ 3 con mới lên bậc.
- **Giống Rồng Rắn Lên Mây:** vịt chồng lên cao chứ không nối đuôi, dây biến mất sau mỗi vòng, không có số trên con vật.
- **Giống Dê Húc Niêu:** bỏ hàng lúa phải giữ, bỏ ngắm bắn, đổi hẳn sang đồng nước.

Cắt bỏ để kịp trong ngày: gió giật, vịt lặn, nhiệm vụ mỗi ngày, tủ đồ, nút chia sẻ, bậc ×6 trở lên.

### 4. Chơi thử

Người chơi thử không tham gia làm game, chạy game qua đúng thao tác con trỏ trong Node và xem từng khung hình. Người đó nêu 16 điểm, đã sửa cả 16. Những điểm nặng nhất:

1. 13 trên 22 lần đứt dây xảy ra sau khi đã nhấc tay. Giờ chó chạy nốt rất nhanh và ngỗng không giận thêm sau khi nhấc tay.
2. Âm thanh trên điện thoại dễ bị câm ở nét đầu. Giờ mở tiếng cả lúc nhấc tay.
3. Chó cõng nặng tụt xa sau ngón tay. Giờ bớt nặng, vệt dài thì chó tự rướn.
4. Nét vẽ lúc chó choáng bị mất. Giờ được ghi lại.
5. Ngỗng vừa đỏ mặt đã cắn trong 0,1 giây. Giờ có nửa giây để tránh.
6. Khoanh một vòng thật to thì không được gì. Giờ vòng đầu khoanh cả sân cũng được, về sau dây hết cỡ thì có lời nhắc.
7. Ngỗng đội nón Noel đỏ dễ nhầm với đỏ mặt. Giờ chỉ chó đội nón, từ 20 tới 26/12.

Lúc soát lại lần cuối còn thấy tiếng thắt dây không kêu vì nằm lọt trong một dòng ghi chú. Đã sửa và thêm bài test cho mọi tiếng trong game.

Sau khi đẩy lên, có mở trên GitHub Pages bằng Chromium trên máy chủ (khung 500×900 và 1100×600): màn mở đầu, chạy bằng phím, nét kéo thẳng, ngỗng tới, chiều về, màn tổng kết và chơi lại đều chạy. Trình duyệt đó không vẽ được nét cong, nên vòng dây mới chỉ được kiểm tra bằng thao tác con trỏ giả lập và khung hình vẽ trong Node. Lần đó thấy ba lỗi nhỏ và đã sửa: cái chuồng bị xén khi đổi từ khung dọc sang khung ngang, dòng chỉ phím đè lên chó ở màn mở đầu, và dòng số liệu toàn số 0 khi chưa đem con vịt nào về.

Chưa thử trên điện thoại thật, Safari iOS, và chưa nghe âm thanh bằng tai.

### 5. Một ý kiếm tiền

Tủ đồ của Chó Cỏ: khăn, nón, màu dây và mái chuồng, chỉ đổi vẻ ngoài. Vài món chơi là có, một gói Tết giá cố định, hoặc một bộ đồ ghi rõ tên đơn vị tài trợ như quỹ cứu hộ chó mèo. Không bán lượt hồi sinh, không hộp quà ngẫu nhiên. Cần có số lượt chơi thật trước khi làm. Bản này không làm phần đó.

## Kiểm thử

Chạy trong thư mục này, cần Node.js:

```
node test.js
node test-ui.js
```

- `test.js` kiểm tra luật và độ khó, khoảng 25 giây: khép vòng, tính điểm, bậc nhân, ngỗng giận và báo trước, nhấc tay an toàn, nét vẽ lúc choáng, vòng đầu của người vụng tay, giờ giấc, người chơi máy. `node test.js ky` chạy thêm 300 ván phá bừa, `node test.js bang 60` in bảng người chơi máy.
- `test-ui.js` chạy giao diện trong DOM giả lập, khoảng 20 giây: chạm, vuốt, hai ngón, mất ngón, bàn phím, tạm dừng, xoay màn hình, tắt âm, giảm chuyển động, màn tổng kết, chín cỡ màn hình, chữ không đè nhau, mọi tiếng đều có chỗ gọi.

## Tệp

- `game.js`: luật, vòng dây, vịt, ngỗng, điểm. Không đụng tới trang web.
- `ui.js`: vẽ canvas, con vật, hiệu ứng, âm thanh, thao tác, màn tổng kết.
- `index.html`, `style.css`: trang chơi và màn tổng kết.
- `test.js`, `test-ui.js`: kiểm thử.

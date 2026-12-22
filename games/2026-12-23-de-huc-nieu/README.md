# Dê Húc Niêu · 23/12/2026

Game húc vỡ dây chuyền bằng tiếng Việt, chơi một ngón tay trên điện thoại hoặc máy tính. Mười hai giờ trưa, nắng đổ xuống sân gạch, từng cụm niêu đất lăn từ dưới mái bạt về phía rào tre. Chú dê sừng xoắn đứng canh rào: chạm một cái là lao đi, húc niêu này văng trúng niêu kia, vỡ cả dây.

Mở `index.html` (giữ cùng thư mục với `game.js`, `ui.js`, `style.css`) hoặc chơi trên [GitHub Pages](https://hnthu.github.io/dotgame/games/2026-12-23-de-huc-nieu/). Không cần mạng, tài khoản hay thư viện ngoài. Hình vẽ bằng canvas, âm thanh tự tổng hợp bằng Web Audio. Chỉ lưu kỷ lục, nút tắt âm và nút giảm chuyển động trong trình duyệt, không theo dõi, không quảng cáo, không thanh toán.

## Luật chơi

**Cách điều khiển.** Chỉ có hướng, không có thanh lực và không phải canh thời điểm.

- Chạm vào niêu nào là dê húc niêu đó, kể cả niêu đã xuống sát rào.
- Vuốt nhanh thì dê chạy theo hướng vuốt, dù tay đặt ở đâu. Trong sân mà giữ tay lâu hơn 0,2 giây thì vạch ngắm xoay sang chỗ ngón tay, thả ra là dê lao tới đó.
- Đặt tay ở dải dưới cùng hoặc ngoài sân mà kéo xuống kiểu bắn ná cũng được, hướng sẽ tự đảo lại, kể cả lúc dê đang nhảy về rào.
- Kéo ra rồi đưa tay về chỗ cũ là huỷ. Đặt thêm một ngón khác thì ngón mới thay ngón cũ, nên gõ bằng hai ngón cái cũng được.
- Trong lúc giữ tay, vạch chấm chỉ đường dê chạy, vòng tròn đánh dấu niêu sẽ trúng đầu tiên, mũi tên chỉ hướng niêu đó văng. Thả tay lúc nào thì dê chạy đúng như vạch đang chỉ lúc ấy.
- Giữ lâu hơn 0,12 giây thì thời gian chậm lại còn 0,45 lần. Quỹ chậm có 0,5 giây, dùng rồi thì hồi dần khi thả tay. Chạm nhanh không bao giờ bị chậm.
- Máy tính: chuột, hoặc phím ← → để xoay hướng và phím cách để húc. Phím P tạm dừng, M tắt âm. Rời tab hay chuyển cửa sổ thì game tạm nghỉ.

**Hơi.** Dê có 2 hơi, là hai chấm xanh dưới chân. Mỗi hơi hồi trong 1,5 giây, chấm dâng dần từ dưới lên, đầy là húc được. Thả tay lúc hết hơi thì hai chấm rung lên và game nhớ cú đó 0,7 giây, kịp hồi hơi là húc luôn. Dê không cần về tới rào mới húc tiếp được.

**Niêu văng.** Niêu bị dê húc thì bay, niêu bị niêu bay trúng thì vỡ tại chỗ chứ không bay tiếp. Vì vậy muốn vỡ nhiều phải chọn góc.

**Trúng tim.** Húc gần đúng giữa niêu thì vạch ngắm chuyển sang vàng: dê không mất đà, niêu bay thẳng, nhanh hơn và xuyên thêm được một niêu.

| Niêu | Dáng | Cách vỡ | Điểm gốc |
|---|---|---|---|
| Niêu đất | tròn, có quai và nắp | một cú | 10 |
| Hũ sành | cao, có cổ, men xanh ngọc | cú đầu nứt rồi bay, bật tường, tự vỡ sau 0,9 giây | 20 |
| Niêu giấy | sọc màu, có chùm tua | nổ, vỡ cả cụm xung quanh | 30 |
| Lu nước | to bè, miệng đầy nước | ba cú (trúng tim tính hai), vỡ thì nước trào làm vỡ xung quanh; dê húc vào bị bật ra và choáng | 60 |

**Điểm.** Mỗi cú húc mở một chuỗi. Niêu thứ n trong chuỗi được điểm gốc × n, n tối đa 12. Chuỗi kết thúc 0,7 giây sau niêu vỡ cuối cùng, hoặc khi dê húc cú mới. Con số to trên mặt gạch luôn đúng bằng số niêu vừa vỡ. Từ 6 niêu thì được trả lại một hơi, từ 7 niêu thì rào thêm một cây.

**Thưởng chuỗi.** Chuỗi từ 5 niêu trở lên được cộng thêm 10 × n × n lúc kết thúc: 5 niêu thêm 250 điểm, 10 niêu thêm 1.000. Số thưởng hiện trên thân rào rồi bay lên ô điểm. Vì vậy chịu khó tìm góc đẹp lời hơn nhiều so với gõ vội niêu gần nhất.

**Dê Hăng.** Vỡ đủ 38 niêu thì cái sừng trên bảng số đầy và dê nổi máu trong 5 giây: to hơn, cú nào cũng trúng tim, lu cũng vỡ trong một phát, hơi hồi rất nhanh và niêu lăn chậm lại. Những lần sau cần 45 niêu.

**Rào tre** có 5 cây. Một niêu lăn tới rào làm gãy một cây, lu làm gãy hai. Mỗi lần gãy, cả sân bật lùi lại và có 0,9 giây không mất thêm. Hết tre là thua.

**Trời đổi nắng.** Ván bắt đầu giữa trưa. Giây 45 sang chiều vàng, giây 90 hoàng hôn, giây 130 chạng vạng, mỗi lần có một tiếng chuông nhỏ, bóng niêu cũng dài dần ra. Màu nắng không đổi luật, nhưng nhìn sân là biết mình đã trụ được bao lâu.

**Mưa niêu.** Từ giây 75, cứ 30 giây lại có một đợt 10 đến 12 niêu đổ ra gần kín bề ngang sân. Mái bạt rung lên báo trước 1,5 giây. Giữa dải mưa luôn có một niêu giấy, nhắm trúng nó thì nổ được cả mảng.

## Độ khó

- Mỗi ván mở đầu giống nhau: một tam giác 6 niêu đứng ngay trước mặt dê. Niêu chờ cú húc đầu tiên, tối đa 4 giây. Cú đầu lệch trong khoảng 20 độ quanh hướng thẳng lên đều vỡ từ 3 niêu trở lên.
- Ba cú đầu mỗi ván có tay đỡ: dê tự xoay vào niêu gần nhất trong góc 20 độ, và vạch ngắm vẽ đúng hướng đã xoay. Trước giây 22, ai đã húc từ 3 lần thì rào luôn giữ lại một cây.
- Niêu lúc nào cũng tới theo cụm (tam giác, hàng ngang, hàng chéo, vòng tròn), từ 3 niêu đầu ván tới 9 niêu về sau. Niêu giấy có từ giây 14, hũ từ giây 22, lu từ giây 50.
- Tốc độ lăn là 40 + 0,4 × số giây, từ giây 100 tăng nhanh gấp hơn bốn lần và không có trần. Khoảng cách giữa hai cụm rút dần từ 3 giây xuống 1,5 giây. Vì thế ván nào cũng có hồi kết.
- Trước mỗi đợt mưa niêu có khoảng 3,5 giây không ra cụm mới, sau đó gần 4 giây nữa cụm thường mới quay lại. Trong thử nghiệm, tay trung bình qua được đợt đầu tiên ở 89% số ván gặp mưa.
- Niêu chỉ húc được khi đã ló ra khỏi mái bạt, và niêu bay lên cao thì vỡ ngay trước bạt, nên gần như cú vỡ nào cũng nhìn thấy.

Người chơi máy trong `test.js`, 200 ván mỗi loại:

| Người chơi máy | Giây (giữa) | Điểm (giữa) | Cú vỡ từ 4 niêu | Chuỗi dài nhất | Dê Hăng đầu tiên |
|---|---|---|---|---|---|
| Không chạm | 16 | 0 | | | |
| Bừa 360 độ | 30 | 770 | 12% | 5 | thường không có |
| Vuốt lên bừa | 27 | 1.060 | 12% | 6 | thường không có |
| Gõ bừa dải dưới | 29 | 1.260 | 12% | 5 | thường không có |
| Người mới (lệch 12 độ) | 86 | 7.480 | 32% | 8 | giây 28 |
| Luôn gõ niêu thấp nhất (lệch 4 độ) | 115 | 15.140 | 36% | 10 | giây 25 |
| Biết ngắm (cũng lệch 4 độ) | 134 | 24.540 | 44% | 12 | giây 24 |
| Trung bình (lệch 6 độ) | 121 | 18.510 | 40% | 10 | giây 25 |
| Giỏi (lệch 2 độ, biết xếp hàng) | 139 | 31.130 | 45% | 13 | giây 24 |

Máy không phải người. Người thật có thể trụ ngắn hơn nhiều. Bấm bừa thỉnh thoảng gặp may, ván dài nhất tới 60 giây. Cùng một độ khéo tay, biết chọn góc được gấp 1,6 lần điểm so với cứ gõ niêu thấp nhất. Mưa niêu còn nặng với người mới: máy chơi kiểu người mới chỉ gặp nó ở khoảng một nửa số ván và qua được một phần ba. Chạng vạng là cảnh dành cho tay giỏi, khoảng một nửa số ván của máy giỏi tới được.

## Cách làm game hôm nay

Một nhóm nhiều vai làm việc độc lập, mỗi vai là một phiên làm việc riêng, để tránh ý kiến chủ quan của một người.

### 1. Trend tham khảo

Hai người tìm trend riêng, đọc ngày 23/12/2026.

Game và casual:
- Game phá khối bằng đại bác, ít đạn, sập dây chuyền: một game đạt 14 đến 15 triệu lượt cài, khoảng 50 trên 70 game "smash" mới ra từ tháng 6: [AppMagic, 19/8/2026](https://appmagic.rocks/blog/smash-fest-hybridcasual-trend).
- Hơn 30 nhà phát triển ra game cùng kiểu trong hè 2026. Lý do được nêu: không cần hướng dẫn, đập phá đã là phần thưởng, mỗi lần đổ một kiểu: [GameRefinery, 13/10/2026](https://www.gamerefinery.com/how-a-toon-blast-side-event-became-its-own-genre/).

Việt Nam tuần này:
- Linh vật dê Đinh Mùi ra sớm, dân mạng "chấm điểm" cặp sừng to: [Znews, 3/12/2026](https://znews.vn/linh-vat-de-khong-lo-gay-chu-y-o-tphcm-post1700781.html). Con dê trong game là hình tự vẽ.
- Tiếng lóng của năm như "khê", "chan đê", dùng cho màn thua và nút chơi lại: [Tuổi Trẻ, 14/12/2026](https://tuoitre.vn/nam-2026-co-gi-hot-diem-danh-nhung-cau-noi-trend-trieu-view-phu-song-mang-xa-hoi-100261213201422655.htm).

Các nguồn trên là tín hiệu thị trường, không chứng minh người chơi Việt sẽ chơi hay trả tiền cho game này. Tín hiệu của dòng game phá khối trong riêng tháng 12 còn mỏng.

### 2. Ba ý tưởng và điểm hội đồng

Ba người thiết kế viết ý tưởng riêng, không xem bài nhau. Hội đồng ba vai chấm riêng 5 tiêu chí, mỗi tiêu chí 10 điểm: độ mới, độ vui, độ cuốn, độ đẹp của hoạt họa và hiệu ứng, độ khả thi trong một ngày.

| Ý tưởng | Người chơi | Thiết kế | Kiếm tiền | Tổng |
|---|---|---|---|---|
| **Dê Húc Niêu**: dê húc niêu này văng vỡ niêu kia trước khi niêu lăn tới rào | 41 | 39 | 40 | **120** |
| Người Tuyết Lên Đà Lạt: người tuyết trốn nắng Sài Gòn, núp từ bóng râm này sang bóng râm khác | 34 | 34 | 36 | 104 |
| Tuyết Ơi Đừng Tan: lăn quả cầu tuyết giữa trưa, đắp ngay hay giữ lại để nhân điểm | 32 | 33 | 32 | 97 |

Cả ba vai cùng chọn Dê Húc Niêu. Người chơi thích vì ba giây đầu đã có niêu vỡ, khỏi đọc luật. Người thiết kế thấy động từ "húc" mạnh nhất và ngón tay không che mục tiêu. Người lo kiếm tiền thấy một cú vỡ cả dây là đoạn clip ai xem cũng hiểu, lại hợp Tết con dê. Câu thách bạn bè ở màn thua mượn từ ý về nhì. Chen Lên Tàu Tết, ý về nhì hôm qua, được một người thiết kế cân nhắc lại rồi bỏ vì không có gì để liều.

### 3. Phản biện

Người phản biện dựng mô phỏng vật lý trước khi vẽ và đổi mấy điểm lớn so với ý ban đầu:
- **Kéo ná giống Tung Cốc Trà Gừng và không đủ chỗ cho ngón cái:** đổi thành chạm hoặc vuốt về phía niêu, chỉ có hướng.
- **Sân thưa thì không có chuỗi:** niêu luôn ra theo cụm, mở màn bằng tam giác 6 niêu.
- **Vỡ dây chuyền không giới hạn thì bấm bừa cũng sống lâu:** chỉ niêu do dê húc mới bay.
- **Ngắm chuẩn chưa được thưởng:** thêm "Trúng tim".
- **Người mới thua ngay:** niêu chờ cú đầu, ba cú đầu có tay đỡ, giữ một cây rào tới giây 22.

Cắt bỏ để kịp trong ngày: cối đá, nền gạch ướt, hút niêu về phía nhau, sát thương theo tốc độ, thanh lực.

### 4. Chơi thử

Người chơi thử không tham gia làm game, chạy game qua đúng thao tác con trỏ trong Node và xem từng khung hình ở 360×590 và 844×340. Người đó nêu 14 điểm, đã sửa cả 14. Những điểm nặng nhất:
1. Chạm niêu sát rào thì dê chạy hướng khác (60% số cú vào niêu ở sát rào lệch hơn 25 độ). Giờ chạm đâu trúng đó.
2. Một ngón nằm yên trên màn thì ngón kia không điều khiển được. Giờ ngón mới thay ngón cũ.
3. Kéo ná lúc dê đang nhảy về thì dê lao xuống rào. Giờ hướng luôn tự đảo.
4. Vuốt giữa sân, dê không đi theo hướng vuốt. Giờ vuốt nhanh thì theo hướng vuốt.
5. Từ giây 54 không còn gì mới. Giờ có bốn màu nắng và mưa niêu.
6. Hơi của dê vẽ khó hiểu. Giờ là hai chấm xanh, có lời nhắc lần đầu.
7. Chữ đè lên niêu. Giờ số chuỗi nằm dưới lớp niêu, lời báo nằm sau rào.
8. 28% số niêu vỡ khuất dưới mái bạt. Giờ còn khoảng 4%.

Sau khi đẩy lên, có chơi thử trên GitHub Pages bằng Chromium trên máy chủ (khung 500×900 và 1100×600): chạm niêu, kéo tay, phím xoay và phím cách, tạm dừng, thua và chơi lại đều chạy. Lần đó thấy một lỗi nhỏ và đã sửa: dòng "Tạm nghỉ" vẫn còn trong trang cho trình đọc màn hình sau khi chơi tiếp.

Chưa thử trên điện thoại thật, Safari iOS, và chưa nghe âm thanh bằng tai.

### 5. Một ý kiếm tiền

Bản Tết đặt riêng cho thương hiệu nhỏ như tiệm gốm hay quán ăn: logo in trên lu và khăn của dê, trả một lần theo chiến dịch. Cần có số lượt chơi thật trước khi chào giá. Bản này không làm phần đó.

## Kiểm thử

Chạy trong thư mục này, cần Node.js:

```
node test.js
node test-ui.js
```

`test.js` kiểm tra luật và độ khó, khoảng 15 giây:

- cảnh mở màn, điểm theo chuỗi và trần x12, thưởng chuỗi, lúc chuỗi kết thúc;
- chỉ một đời văng, hũ nứt rồi mới vỡ, lu ba cú, niêu giấy nổ đúng bán kính, trúng tim giữ nguyên đà;
- lọt rào thì cả sân bật lùi, 0,9 giây an toàn mà niêu không dồn đè lên nhau, giữ cây cuối trước giây 22;
- Dê Hăng, hồi hơi, nhớ cú húc 0,7 giây, trả hơi, thêm cây rào;
- cách hiểu ngón tay: chạm niêu ở mọi độ cao kể cả sát rào, vuốt nhanh và giữ tay trong sân, vuốt từ dải dưới, kéo ná lúc dê ở xa rào, huỷ;
- nắng đổi màu và mưa niêu đúng giờ, dải mưa nằm gọn trong sân, không đè lên niêu khác, có quãng lặng trước và sau;
- vạch ngắm thật thà: hơn 1700 cú, vạch chỉ đúng niêu 98,7%, đúng trúng tim 97,4%, mũi tên lệch quá 5 độ ở 2,5% số cú, kể cả với hàng niêu vừa ló ra khỏi bạt; niêu không bao giờ chồng lên nhau;
- người chơi máy: bấm bừa trụ dưới 35 giây, giỏi hơn bừa ít nhất 5 lần điểm, biết ngắm hơn gõ niêu thấp ít nhất 1,5 lần, tay trung bình qua được đợt mưa niêu đầu tiên ở ít nhất 80% số ván, không ván nào quá 300 giây, cùng hạt giống thì cùng ván.

`test-ui.js` chạy giao diện trong DOM giả lập: bắt đầu, ngắm, huỷ, gõ hai ngón cái, mất một lần nhấc tay, thả lúc nào cũng chạy đúng vạch, húc, điểm thưởng bay lên bảng, bốn màu nắng, mưa niêu, làm chậm, khựng hình, bàn phím, tạm dừng, mất focus, thua, khoá nút "Chan đê!" 0,7 giây, phím giữ từ trước lúc thua không tự chơi lại, kỷ lục, tắt âm, giảm chuyển động, sáu cỡ màn hình, toạ độ ngón tay, trần số hạt, không lệnh vẽ nào nhận số lỗi.

## Tệp

- `game.js`: luật, vật lý, vạch ngắm, sinh niêu, cách hiểu ngón tay, câu chữ màn thua. Không đụng tới trang web.
- `ui.js`: vẽ canvas, con dê, hạt, âm thanh, thao tác, bảng số.
- `index.html`, `style.css`: trang chơi, màn mở đầu và màn thua.
- `test.js`, `test-ui.js`: kiểm thử.

# Tung Cốc Trà Gừng · 22/12/2026

Game tung cốc một ngón tay bằng tiếng Việt, chơi trên điện thoại hoặc máy tính. Hà Nội rét 10 độ, quán trà vỉa hè đông khách ngồi co ro trên ghế nhựa đỏ. Bạn giữ tay để lấy lực, thả ra để tung cốc trà gừng nóng lộn vòng trên không rồi đáp thẳng đứng lên ghế đẩu trước mặt khách, sưởi ấm từng người trước khi họ lạnh quá bỏ về.

Mở `index.html` (giữ cùng thư mục với `game.js`, `ui.js`, `style.css`) hoặc chơi trên [GitHub Pages](https://hnthu.github.io/dotgame/games/2026-12-22-tung-coc-tra-gung/). Không cần mạng, tài khoản hay thư viện ngoài. Hình vẽ bằng canvas, âm thanh tự tổng hợp bằng Web Audio. Chỉ lưu kỷ lục và nút tắt âm trong trình duyệt, không theo dõi, không quảng cáo, không thanh toán.

## Luật chơi

- **Giữ tay** ở bất kỳ đâu trên sân để lấy lực. Lực tăng đều từ 0 lên đầy trong 1,7 giây rồi đứng yên, không chạy ngược. **Thả ra** là tung.
- Lực càng lâu cốc bay càng xa, theo tỉ lệ thẳng. Cốc rơi gần ghế của khách nào thì là cốc của khách đó, không cần chọn trước.
- Rơi gần tâm ghế thì cốc lộn vòng rồi **đứng thẳng**. Rơi sát tâm là **Chuẩn!**: điểm gấp đôi và cộng chuỗi x2, x3, tối đa x4. Từ cú Chuẩn thứ ba liên tiếp chữ đổi thành **PEAK!**
- Rơi lệch thì cốc đổ, có chữ báo lý do: **Hụt!** (chưa tới), **Quá đà!** (quá tay), **Nghiêng!** (đáp mép ghế).
- Khách lạnh dần, thanh ấm trên đầu ngắn lại và đổi biểu tượng ♨ thành ❄ khi sắp cóng. Cốc đổ, hoặc khách cóng quá bỏ về, là mất một lượt. Hết 3 lượt là dọn quán.
- Ghế xa được nhiều điểm hơn (10 tới 30), ghế chồng được cộng thêm. Sưởi kịp khách sắp cóng được thêm 10 điểm. 5 cú Chuẩn liền được trả một lượt (tối đa 3).
- Từ giây 45 có **gió bấc** đẩy điểm rơi, mũi tên và số nấc hiện phía trên, gió đổi mỗi 20 giây.
- 5 cú đầu có quỹ đạo mờ và vòng điểm rơi. Ngay sau mỗi lần đổ, cú tiếp theo được hiện lại vòng điểm rơi. Vạch trắng trên thanh lực đánh dấu lực của cú trước.
- Máy tính: giữ phím cách để lấy lực, nhả ra để tung. Phím M tắt âm.
- Rời tab thì quán tạm nghỉ, chạm hoặc bấm phím cách để chơi tiếp.

Độ khó tăng theo thời gian chơi: khách đông dần (2, rồi 3, rồi 4 người cùng lúc), lạnh nhanh dần (từ 11 giây xuống sàn 5 giây), gió mạnh dần (2 nấc rồi 3 nấc), và từ giây 30 có ghế chồng 2 tầng, từ giây 75 có ghế 3 tầng. Ghế càng cao thì khoảng đứng được càng hẹp.

## Cách làm game hôm nay

Một nhóm nhiều vai làm việc độc lập, mỗi vai là một phiên làm việc riêng, để tránh ý kiến chủ quan của một người.

### 1. Trend tham khảo (hai người tìm riêng)

Game và casual:
- Dòng "đàn kiến ăn tranh" (chạm một màu, đàn kiến bò ra ăn hết ô cùng màu) vượt lên khỏi dòng băng chuyền. Colony Flow của studio Việt ABI đứng đầu doanh thu hybridcasual giải đố tháng 10: [Mobidictum, 17/11/2026](https://mobidictum.com/?p=410614), [PocketGamer.biz, 18/12/2026](https://www.pocketgamer.biz/the-mobile-games-industry-trends-that-shaped-2026/).
- Dòng "smash" bắn đổ tháp theo đường cong vật lý tăng mạnh, khoảng 50 game ra từ tháng 6: [AppMagic](https://appmagic.rocks/blog/smash-fest-hybridcasual-trend).
- Game đổ cát ASMR: [FoxData, 2/9/2026](https://foxdata.com/en/blogs/sand-blocks-how-rollic-turned-a-simple-drop-puzzle-into-a-global-hit/).
- Snake 2048 mới lên Poki tháng 12: [Poki](https://poki.com/en/g/snake-2048), [The News, 6/12/2026](https://www.thenews.com.pk/latest/1426594-top-poki-games-to-play-for-free-in-december-2026).
- Sudoku mèo Meowdoku!, khoảng 6 triệu người chơi mỗi ngày: [Sensor Tower](https://sensortower.com/blog/hyper-casual-spotlight-meowdoku).
- Ghép chữ thành quân lính (Towers of Babble): [Kotaku, 15/11/2026](https://kotaku.com/universal-paperclips-creator-blends-scrabble-and-strategy-in-towers-of-babble-2000757126).
- Giải đố xe buýt thay cho Parking Jam: [Mobidictum, 17/12/2026](https://mobidictum.com/parking-jam-bus-traffic-fever-7m-october/).

Việt Nam tuần này:
- Miền Bắc rét đậm, rét hại, Hà Nội 9 đến 15 độ từ 19 đến 22/12: [CafeF, 18/12/2026](https://cafef.vn/mien-bac-don-ret-hai-18826121806214625.chn).
- Món nóng mùa đông Hà Nội (bánh gối, bánh đúc nóng, chè sắn): [CafeF, 14/12/2026](https://cafef.vn/7-mon-ngon-nhat-dinh-phai-thu-trong-mua-dong-ha-noi-188261214160219038.chn).
- Noel 2026 ở phố Hàng Mã, Nhà thờ Lớn: [VietnamPlus, 18/12/2026](https://www.vietnamplus.vn/khong-khi-chao-don-giang-sinh-2026-ngap-tran-pho-phuong-ha-noi-post1155230.vnp).
- Cây thông hồng xoay 360 độ ở TP.HCM: [Tiền Phong, 9/12/2026](https://tienphong.vn/cay-thong-khong-lo-xoay-360-do-o-tphcm-post1901227.tpo).
- Countdown 2027 và pháo hoa đúng 0 giờ ở Hà Nội: [VietnamPlus, 3/12/2026](https://www.vietnamplus.vn/ha-noi-len-ke-hoach-to-chuc-cac-hoat-dong-don-nam-moi-2027-post1152192.vnp).
- Linh vật dê Đinh Mùi khổng lồ ở TP.HCM: [Việt Báo, 9/12/2026](https://vietbao.vn/can-canh-linh-vat-de-dinh-mui-khong-lo-len-den-ruc-ro-tai-tphcm-618509.html).
- Thẻ Recap cuối năm và từ lóng Gen Z 2026 ("peak", "chan đê"): [CafeF, 14/12/2026](https://cafef.vn/giai-ma-10-tu-khoa-duoc-gen-z-bung-no-tim-kiem-tren-google-nam-2026-188261214203502508.chn).
- Ý "Lật Ly Trà Đá" thua sát hôm qua. Người tìm trend không thấy tin mới nào về trà đá vỉa hè trong tháng 12, và trời đang rét nên đồ uống đá lạc mùa. Gợi ý của người tìm trend là đổi sang trà gừng nóng.

Các nguồn trên là tín hiệu thị trường, không chứng minh người chơi Việt sẽ chơi hay trả tiền cho game này.

### 2. Ba ý tưởng và điểm hội đồng

Ba người thiết kế viết ý tưởng riêng, không xem bài nhau, mỗi người một hướng: kỹ năng vật lý một ngón tay, cơ chế đang lên khoác áo Việt, cảm giác chạm theo mùa. Hội đồng ba vai (người chơi Việt, người thiết kế game, người lo kiếm tiền) chấm riêng 5 tiêu chí, mỗi tiêu chí 10 điểm: độ mới, độ vui, độ cuốn, độ đẹp của hoạt họa và hiệu ứng, độ khả thi trong một ngày.

| Ý tưởng | Người chơi | Thiết kế | Kiếm tiền | Tổng |
|---|---|---|---|---|
| **Tung Cốc Trà Gừng**: tung cốc trà gừng lộn vòng đáp đứng lên ghế nhựa đỏ | 38 | 35 | 38 | **111** |
| Rồng Rắn Rét Đậm: đoàn rồng rắn ăn món nóng mang số, gộp số kiểu 2048, né thầy thuốc bắt đuôi | 35 | 39 | 37 | 111 |
| Thông Hồng Xoay: chạm ném quả châu lên cây thông hồng đang quay | 31 | 32 | 33 | 96 |

Lý do chọn: hai ý đầu hòa 111 điểm. Người chơi và người lo kiếm tiền cùng chọn Tung Cốc Trà Gừng, nên ý này thắng 2 trên 3 phiếu. Người chơi thấy đây là game muốn mở lại và khoe bạn nhất, cú đổ văng nước cũng buồn cười. Người lo kiếm tiền thấy quán trà, quán cà phê dễ thay cốc và biển hiệu thành của mình, đổi món theo mùa nên chủ đề không hết hạn. Người thiết kế chọn Rồng Rắn Rét Đậm vì vòng chơi có quyết định thật mỗi vài giây. Cả ba vai cùng chỉ ra một rủi ro của Tung Cốc: một lần giữ tay quyết định cả quãng xa lẫn số vòng lộn thì người chơi thấy "hên xui". Rồng Rắn Rét Đậm được để dành cho một ngày gần đây. Thông Hồng Xoay bị chấm thấp vì quá giống dòng game ném dao vào khúc gỗ, và chủ đề hết thời sau 25/12.

### 3. Phản biện và sửa trước khi làm

Người phản biện chỉ ra 9 điểm yếu, nhóm làm game sửa như sau:
- **Hên xui:** chỉ còn một kỹ năng là lực. Điểm rơi tỉ lệ thẳng với lực, số vòng lộn tự khớp theo ghế nhắm tới. Tung thiếu thì cốc ngả về sau, quá tay thì chúi về trước, nên mỗi cú đổ đều có lý do nhìn thấy được.
- **Thanh lực chạy qua lại:** lực tăng đều rồi đứng yên, có vạch đánh dấu cú trước.
- **Một tay khó vừa chọn ghế vừa giữ lực:** nhóm làm game đi xa hơn đề xuất (tự ngắm khách lạnh nhất): bỏ hẳn bước chọn ghế, cốc rơi gần khách nào thì là cốc của khách đó. Chọn cứu ai trước nằm luôn trong việc giữ tay bao lâu.
- **Quá nhiều hệ thống:** bỏ xe đẩy hàng rong và cốc cacao nặng. Gió chỉ có từ giây 45, báo bằng mũi tên kèm số, đổi mỗi 20 giây.
- **Hai kiểu thua khó hiểu:** chỉ còn 3 lượt, màn tổng kết ghi lý do mất lượt cuối.
- **Thời gian chết:** cốc bay 0,55 đến 0,75 giây, giữ được cú sau ngay khi cốc trước còn đang bay.
- **Nhớ 3 mức lực là xong:** 6 chỗ ngồi, khách mới ngồi chỗ ngẫu nhiên, chuỗi Chuẩn nhân điểm.
- **Khó đọc:** cốc có viền đậm và vạch miệng cốc để thấy độ nghiêng. Thanh ấm đổi cả độ dài lẫn biểu tượng. Giảm chuyển động thì tắt rung, tắt mưa, giảm 70% hạt.
- **Giống Bottle Flip:** khách và thanh ấm là trung tâm màn hình. Thử thách là chọn cứu ai trước, cú lộn cốc chỉ là cách làm.

Cắt bỏ để kịp trong ngày: xe đẩy chạy qua lại, cốc nặng, cờ dây báo gió, lá bay, cốc lăn, tham số in tên quán, hình khách chi tiết.

### 4. Chơi thử và sửa sau khi làm

Người chơi thử đọc mã, chạy test và xem ảnh chụp từng khung hình ở cỡ 320×560, 390×700 và 800×360 (dựng bằng canvas thật trong Node, vì phiên làm việc không có trình duyệt cục bộ). Sau khi đẩy lên, nhóm chơi thử thêm bản trên GitHub Pages bằng Chromium đám mây ở cỡ 500×900: giữ phím cách và giữ chạm đều tung được cốc, cú Chuẩn tính điểm đúng, màn tổng kết và kỷ lục hiện đúng, trang chủ tự hiện game ở đầu danh sách. Nhóm đã sửa:
- Màn ngang chỉ còn sân chơi rộng khoảng 200 px. Giờ màn ngang cắt bớt phần mái hiên phía trên để sân chơi to hơn.
- Đang giữ phím cách mà chuyển cửa sổ thì lực bị kẹt, lần chạm sau tung hết lực và mất lượt oan. Giờ mất focus là huỷ lực.
- Cuối ván có lúc thua chắc dù tung không trượt, vì khách lạnh nhanh hơn tốc độ tay. Giờ độ lạnh có sàn 5 giây, độ khó về sau đến từ gió và ghế chồng (ghế càng cao khoảng đứng càng hẹp).
- Quay lại tab là chơi tiếp ngay, dễ mất lượt. Giờ quán tạm nghỉ, chạm mới chơi tiếp.
- Màn thua hiện lúc ngón tay còn đang bấm, dễ chạm nhầm "Đun ấm mới". Giờ nút bị khoá 0,7 giây.
- Phím cách không bắt đầu được ván. Giờ nút bắt đầu và nút chơi lại được chọn sẵn.
- Quỹ đạo mờ chỉ có 3 cú đầu. Giờ là 5 cú, và sau mỗi lần đổ cú tiếp theo hiện lại vòng điểm rơi.
- Lời báo gió đổi che mất ô gió. Giờ lời báo nằm cao hơn và ô gió luôn đậm.
- Chữ "Đứng!" dễ đọc thành "Dừng!", đổi thành "Ngon!". Biểu tượng ♨ và ❄ gần như mất khi thanh ấm cạn, giờ có màu riêng. Bảng thực đơn mờ đi để không đè lên thanh ấm.
- Chơi lại sau khi thua thì lời nhắc cũ "Chỉ còn một lượt!" vẫn còn trong ô thông báo cho trình đọc màn hình. Giờ chơi lại là xoá.
- Dòng trạng thái dễ xuống hai dòng trên màn 320 px làm hình bị méo. Giờ dòng này không xuống dòng và canvas tự đo lại cỡ. Nút tắt âm được nhớ cho lần sau.

Sau khi sửa, người chơi máy bấm bừa thua trong khoảng 6 giây, người chơi máy tay run (lệch khoảng 80 mili giây) trụ khoảng 20 giây, tay trung bình (lệch khoảng 45 mili giây) trụ khoảng 1 phút, tay chắc (lệch khoảng 25 mili giây) trụ khoảng 2 phút. Người thật có thể nhanh hoặc chậm hơn máy.

### 5. Khác các game Dotgame trước

Bốn game đầu là câu đố xếp và chọn. Pháo Hoa Đinh Mùi là game xếp màu, Nồi Trôi Đông Chí là game canh thời điểm chạm. Tung Cốc Trà Gừng là game kỹ năng lực tay đầu tiên trong bộ: người chơi giữ và thả để điều khiển quãng bay của một vật theo đường cong, có lộn vòng, đáp và đổ. Chủ đề chuyển từ Tết và Đông chí sang đợt rét đậm ở Hà Nội và văn hoá ghế nhựa đỏ vỉa hè.

## Ý tưởng kiếm tiền và cách thử rẻ

Giả thuyết (từ vai người lo kiếm tiền): một quán trà hoặc quán cà phê vỉa hè sẽ muốn có bản game in tên quán lên biển hiệu và lên màn tổng kết, dùng như trò vui cho khách lúc chờ món.

Cách thử: thêm một tham số trên đường link để in tên quán lên biển hiệu, không cần máy chủ hay theo dõi. Tặng miễn phí cho 2 đến 3 quán trà vỉa hè trong một tuần: dán mã QR lên bàn, khách đưa màn tổng kết có chữ PEAK! thì được quán giảm vài nghìn. Quán tự đếm số lần khách đưa màn hình. Nếu một quán có trên 20 lượt mỗi tuần thì mới làm bản có cốc in logo với giá cố định thấp. Đây mới là tín hiệu ý định, chưa phải doanh thu, và phần tham số in tên quán chưa làm trong bản hôm nay.

## Kiểm thử

`node test.js` kiểm tra:
- lực tăng đều và đứng ở 100%, không giữ hai lần;
- điểm rơi tỉ lệ thẳng với lực, gió đẩy đúng từng nấc, ghế xa nhất và gần nhất vẫn tới được ở gió mạnh nhất;
- đúng tâm là Chuẩn, lệch vừa vẫn đứng, lệch hơn thì Nghiêng, Hụt hoặc Quá đà và mất lượt;
- ghế chồng cao thì khoảng đứng hẹp hơn, cú đổ làm hiện lại điểm rơi cho cú sau;
- điểm theo ghế xa và ghế chồng, Chuẩn gấp đôi, chuỗi tới x4, cứu kịp cộng 10;
- 5 cú Chuẩn liền trả một lượt, không quá 3;
- khách cóng bỏ về, mất lượt, hết lượt là thua và dừng hẳn;
- cốc tới chỗ khách đã có cốc, hoặc khách bỏ đi lúc cốc đang bay, thì không bị phạt;
- độ khó tăng dần và có sàn; gió bắt đầu ở giây 45, đổi mỗi 20 giây, không lặp; khách không ngồi trùng chỗ;
- người chơi máy: bấm bừa thua nhanh, tay càng chắc trụ càng lâu, người trung bình chơi khoảng 1 đến 3 phút, người giỏi rồi cũng dọn quán.

`node test-ui.js` chạy giao diện trong DOM giả lập bằng Node: tung đúng lực thì có điểm, giữ và thả bằng chạm và phím cách, bấm giữ ngẫu nhiên qua nhiều ván, màn tổng kết có lý do thua, tạm nghỉ khi rời tab và chỉ chơi tiếp khi chạm, huỷ lực khi mất focus, tắt âm bằng nút và phím M, đổi cỡ màn hình sang 320×560 và nằm ngang, không lỗi vẽ.

## Tệp

- `game.js`: luật chơi, sinh khách, gió, độ khó.
- `ui.js`: vẽ canvas, hoạt họa, hạt, âm thanh, thao tác.
- `style.css`, `index.html`: giao diện, màn mở đầu và màn tổng kết.
- `test.js`, `test-ui.js`: kiểm thử.

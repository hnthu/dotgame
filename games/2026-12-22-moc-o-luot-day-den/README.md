# Móc Ô Lướt Dây Đèn · 22/12/2026

Game đu dây một ngón tay bằng tiếng Việt, chơi trên điện thoại hoặc máy tính. Đêm Noel rét đậm ở phố cổ Hà Nội, dây đèn nháy võng giữa các cột điện. Một em bé áo phao đỏ móc cán ô cong lên dây, lướt theo độ võng để lấy đà, rồi nhấc tay đúng lúc dây hất lên để bay vút sang dây kế tiếp, thắp sáng từng bóng đèn dưới chân.

Mở `index.html` (giữ cùng thư mục với `game.js`, `ui.js`, `style.css`) hoặc chơi trên [GitHub Pages](https://hnthu.github.io/dotgame/games/2026-12-22-moc-o-luot-day-den/). Không cần mạng, tài khoản hay thư viện ngoài. Hình vẽ bằng canvas, âm thanh tự tổng hợp bằng Web Audio. Chỉ lưu kỷ lục, nút tắt âm và nút giảm chuyển động trong trình duyệt, không theo dõi, không quảng cáo, không thanh toán.

## Luật chơi

- Đầu ván, bé treo yên trên dây đầu tiên. **Chạm giữ** ở bất kỳ đâu để bắt đầu lướt. **Nhấc tay** là buông dây và bay.
- Trên dây, xuống dốc thì nhanh lên, lên dốc thì chậm lại, nhưng không bao giờ trượt lùi hay đứng yên. Buông ở đoạn dây đang **hất lên** thì bay cao và xa. Mỗi lần buông có thêm một cú hất nhẹ, nên tốc độ tích dần qua từng dây.
- Đang bay thì **chạm giữ** để giơ ô. Vòng tròn đứt nét quanh cán ô là tầm móc. Dây nào vào vòng thì bé móc vào ngay, dây sắp được móc có viền sáng trắng. Giơ ô sớm không bị phạt.
- Không móc được đoạn cuối dây (10% cuối), và không móc lại dây vừa rời.
- Giữ tới tận cột (98% dây) là **Đâm cột!**: bé bật ngược ra và gần như chắc chắn rơi.
- **Tay đỡ:** dây đầu mỗi ván (3 dây đầu ở ván đầu tiên) đỡ người mới. Nhấc tay sớm quá thì bé chưa buông mà trượt tiếp tới giữa đoạn còn bay tới được dây sau. Giữ quá điểm cuối còn tới thì bé tự buông thay vì đâm cột (lần tự buông này không tính Bay Đẹp). Ở 3 cú bay đầu của ván đầu tiên, nếu sắp tới dây mà chưa giơ ô thì thời gian chậm lại và có chữ "Chạm giữ ngay!".
- Rơi xuống mặt phố là thua. Chỉ có một mạng, mỗi ván thường dài từ 20 giây tới hơn một phút.
- **Bay Đẹp:** buông ở đoạn **đèn vàng** gần cuối dây (từ 80% tới 90% dây, có dải vàng dọc dây), rồi móc được dây sau. Mỗi lần được 2 × hệ số, và hệ số tăng một bậc, tối đa x5. Buông ngoài đoạn đèn vàng mà vẫn móc được dây thì hệ số về x1, đâm cột cũng vậy. Buông trong vùng vàng còn được bay nhanh thêm 7%. Từ 90% tới 98% là khoảng đệm trước cột, buông ở đó vẫn bay bình thường.
- Điểm = số mét đi được + điểm thưởng Bay Đẹp. Kỷ lục lưu trong trình duyệt.
- 60 mét đầu mỗi ván (150 mét ở ván đầu tiên) có chấm quỹ đạo gợi ý: chấm xanh là buông lúc này sẽ tới dây sau.
- Máy tính: giữ phím cách hoặc mũi tên lên. Phím P tạm dừng, M tắt âm. Rời tab hay chuyển cửa sổ thì game tạm nghỉ. Nếu bé đang bám dây, game chờ bạn chạm giữ lại rồi mới lướt tiếp, không để bé tự rơi.

## Độ khó

Độ khó tăng theo quãng đường, nối mượt giữa các mốc chứ không nhảy bậc. Con phố cũng đổi tên và đổi màu trời theo quãng đường, có băng rôn khi sang phố mới: Hàng Mã (0 m), Hàng Gai (250 m), Nhà thờ Lớn (450 m), Bờ Hồ Gươm (800 m), Tràng Tiền (1200 m), Cầu Long Biên (1600 m).

- **0 tới 60 m (làm quen):** khe giữa hai dây 50 tới 80 đơn vị, dây sau thường thấp hơn dây trước (trừ khi đã chạm đáy dải dây), tầm móc rộng nhất.
- **60 tới 300 m:** khe rộng dần tới 120, bắt đầu có dây cao hơn dây trước.
- **Từ 250 m:** có **dây đóng băng**, trơn, không ma sát, lướt rất nhanh. Dây băng đầu tiên có lời báo.
- **Từ 300 m:** đầu dây xa có thể nghiêng lên hoặc xuống, khe tới 160.
- **Từ 450 m:** có **dây sờn** màu cam rỉ, đứt sau 0,9 giây bám. Lúc bám có vòng đếm ngược quanh cán ô, dây nháy đỏ từ 0,5 giây. Dây đứt thì bé bay theo đà hiện có, hệ số giữ nguyên.
- **Từ 800 m:** khe tới 190, dây hiểm có thể nối tiếp nhau.

Tầm móc thu hẹp từ 52 xuống 40 đơn vị khi đi từ 0 tới 1000 m. Thời gian buông tay còn kịp, đo ở tốc độ thấp nhất, giảm từ 0,22 giây xuống 0,10 giây khi đi từ 0 tới 1200 m.

Mỗi dây mới đều được bộ sinh màn thử trước bằng chính vật lý của game: bắt đầu bám ở 15% dây trước, với tốc độ thấp nhất, tốc độ giữa và tốc độ trần, thử buông ở từng khung hình rồi bay theo đúng luật. Dây chỉ được dùng khi có một khoảng buông liên tục đủ dài ở cả ba tốc độ. Thử 12 lần không được thì dùng dây dự phòng gần và thấp. Vì vậy màn chơi không bao giờ có khe không qua được.

## Cách làm game hôm nay

Một nhóm nhiều vai làm việc độc lập, mỗi vai là một phiên làm việc riêng, để tránh ý kiến chủ quan của một người.

### 1. Trend tham khảo

Game và casual:
- Stickman Hook (đu dây, canh đà, buông đúng lúc) nằm trong danh sách game Poki nên chơi tháng 12: [The News, đọc ngày 22/12/2026](https://www.thenews.com.pk/latest/1426594-top-poki-games-to-play-for-free-in-december-2026).
- Mục game mới của Poki ngày 22/12 nghiêng về vật lý và cảm giác tay: Crash Lab Sandbox, Jumpy Tower, Snake 2048: [Poki New, đọc ngày 22/12/2026](https://poki.com/en/new).
- Các cơ chế người chơi đang phản hồi tốt: phá khối bằng vật lý, gỡ khối theo thứ tự màu, chạm cho mũi tên thoát ra: [AppSamurai, đọc ngày 22/12/2026](https://appsamurai.com/blog/the-game-mechanics-players-are-responding-to-right-now/).

Việt Nam tuần này:
- Trend video "cầm ô" dạo phố London bằng AI và meme "người trứng" lan trên mạng xã hội tuần từ 15/12: [Advertising Vietnam, đọc ngày 22/12/2026](https://advertisingvietnam.com/article/nowtrending-giai-ma-nhung-lan-song-viral-tren-mang-xa-hoi-tuan-01-1512).
- Miền Bắc rét đậm đúng đêm Noel: [Báo Quốc tế, đọc ngày 22/12/2026](https://baoquocte.vn/mien-bac-ret-dam-trong-dem-noel-7100.html).
- Đỉnh Mẫu Sơn xuống 1,8 độ C, cả miền Bắc chìm trong giá rét: [Báo Lào Cai, đọc ngày 22/12/2026](https://baolaocai.vn/dinh-mau-son-18-do-c-khong-khi-lanh-khien-mien-bac-bao-trum-boi-gia-ret-post377490.html).

Các nguồn trên là tín hiệu thị trường, không chứng minh người chơi Việt sẽ chơi hay trả tiền cho game này.

### 2. Ba ý tưởng và điểm hội đồng

Ba người thiết kế viết ý tưởng riêng, không xem bài nhau. Hội đồng ba vai (người chơi Việt, người thiết kế game, người lo kiếm tiền) chấm riêng 5 tiêu chí, mỗi tiêu chí 10 điểm: độ mới, độ vui, độ cuốn, độ đẹp của hoạt họa và hiệu ứng, độ khả thi trong một ngày.

| Ý tưởng | Người chơi | Thiết kế | Kiếm tiền | Tổng |
|---|---|---|---|---|
| **Móc Ô Lướt Dây Đèn**: bé móc cán ô vào dây đèn Noel, lướt lấy đà rồi buông bay sang dây sau | 40 | 39 | 39 | **118** |
| Chen Lên Tàu Tết: sân ga ngày vé Tết, chạm đúng thứ tự để gỡ đám đông lên tàu | 35 | 37 | 38 | 110 |
| Che Rau Sương Muối: kéo bạt quây ruộng rau trước khi sương muối phủ trắng | 32 | 37 | 37 | 106 |

Cả ba vai cùng chọn Móc Ô Lướt Dây Đèn. Người chơi thấy cú buông đầu tiên đã có cảm giác văng người, và "buông muộn chút nữa thì bay xa hơn" là thứ khiến mình bấm chơi lại. Người thiết kế thấy chỉ một thao tác ở bất kỳ đâu trên màn hình, ngón tay không che mục tiêu, và trần hiệu ứng cao nhất trong ba ý. Người lo kiếm tiền thấy đây là đoạn clip 10 giây dễ khoe nhất: bé bay qua phố, đèn bật sáng dưới chân, xem không cần tiếng, lại đúng dịp Noel. Cả ba cùng chỉ ra ba rủi ro: cảm giác tay quyết định tất cả, thao tác giữ rồi thả dễ bị thấy giống Tung Cốc Trà Gừng, và bộ sinh màn có thể tạo khe không qua được.

### 3. Phản biện

Người phản biện chạy thử vật lý bằng Node trước khi làm, chỉ ra 4 lỗi lớn và đưa ra 15 sửa đổi kèm hằng số. Nhóm làm game áp dụng:
- **Không có nguồn năng lượng:** thêm cú hất khi buông và sàn tốc độ trên dây, nên không bao giờ kẹt ở đáy dây.
- **Giữ mãi thì kẹt:** giữ tới 98% dây là đâm cột, nên giữ mãi luôn kết thúc.
- **Bộ sinh màn hên xui:** mỗi dây được thử bằng chính vật lý của game trước khi dùng, có dây dự phòng, có kiểm thử 200 ván × 2000 m.
- **Giống Tung Cốc:** không có thanh lực. Giữ chỉ có nghĩa là bám. Camera cuộn liên tục. Tốc độ nhìn thấy được qua vệt bay, tia lửa ở cán ô và tiếng gió vù cao dần.
- **Khó đọc trên màn 360 px:** đèn vàng đánh dấu vùng Bay Đẹp từ xa, dây sắp móc sáng viền trắng, vòng tầm móc đứt nét, mũi tên khi bé bay quá mép trên, chế độ giảm chuyển động.

Cắt bỏ để kịp trong ngày: gió giật (trùng gió bấc của Tung Cốc và phá vỡ đảm bảo của bộ sinh màn), nhũ băng và 3 tim, ô bung khi tiếp đất, hơi thở phả khói, cửa sổ chi tiết từng nhà, mô phỏng dây thật, thưởng 50 điểm khi thắp hết một dây.

Khi đo bằng mã thật, nhóm làm game chỉnh thêm mấy hằng số so với bản phản biện:
- Giữ lại 80% tốc độ khi móc dây, thay cho 95%. Với 95%, tốc độ chạm trần 800 chỉ sau khoảng 25 m và đứng đó cả ván, trong khi bộ sinh màn chỉ đảm bảo 0,06 giây ở tốc độ trần. Với 80%, tốc độ dừng quanh 350 tới 480, đúng vùng có đảm bảo đầy đủ.
- Ở tốc độ giữa (550), bộ sinh đòi cửa sổ tối đa 0,15 giây thay cho 0,22 giây. Đo bằng mã thật, gần như không cặp dây làm quen nào đạt 0,22 giây ở tốc độ này. Ở tốc độ thấp nhất vẫn đòi đủ 0,22 giây.
- Dây dự phòng của bản phản biện hỏng ở tốc độ giữa với khoảng 7% dây trước, nên có thêm ba dây dự phòng gần hơn, thử lần lượt.
- Mỗi lần thử lại, bộ sinh thu hẹp khoảng đề xuất dần về phía dễ, nên chỉ khoảng 3% dây là dây dự phòng.
- Mất focus cửa sổ thì thả phím và tạm nghỉ, không buông dây giữa chừng. Nhờ vậy không có cú rơi oan.

### 4. Chơi thử

Chơi thử lần này làm trên máy, chưa phải trên điện thoại thật: dựng từng khung hình bằng canvas thật trong Node ở 360×640 dọc và 900×420 ngang (màn chờ, chạm nhẹ, 10 giây đầu, Bay Đẹp, sang phố mới, dây sờn, thua), và chạy một người chơi máy "người mới" 200 ván mỗi kiểu (nhắm đèn vàng với độ lệch tay, hoặc chờ chấm xanh rồi phản xạ, giơ ô lại sau 0,12 tới 0,45 giây). Sau khi đẩy lên, có chơi thử trên GitHub Pages bằng Chromium trên máy chủ (khung 500×900, phím cách): màn mở đầu, tay đỡ ở dây đầu, chữ "Chạm giữ ngay!", thua vì đâm cột đều chạy. Lần đó thấy hai lỗi và đã sửa: giữ phím cách qua lúc thua thì nhả phím tự bấm "Chơi lại", người chơi không kịp thấy thẻ điểm; và chữ đậm trong ba bước ở màn mở đầu bị tách cách quãng. Chưa thử trên điện thoại thật.

Trước đó, lúc làm, nhóm làm game đã xem ảnh chụp ở 360×590 và 900×380 và sửa hai lỗi: chữ "BAY ĐẸP!" trôi khỏi màn hình ngang khi camera chạy theo bé, và chấm quỹ đạo gợi ý vẽ lệch xuống thân bé thay vì theo cán ô.

Người chơi thử thấy thêm 12 chỗ cần sửa, đã sửa cả 12:
1. Chạm nhẹ (bấm rồi nhấc, thói quen đầu tiên trên điện thoại) làm bé buông ngay ở 10% dây và rơi sau 1 giây. Sửa: tay đỡ ở dây đầu mỗi ván, 3 dây đầu ở ván đầu tiên.
2. Vùng vàng 85% tới 98% sát cột: muộn hai khung hình là đâm cột. Người mới thua trong 3 giây đầu ở 24% tới 63% số ván, gần như toàn đâm cột. Sửa: vùng vàng 80% tới 90%, chừa 8% dây trước cột, cú hất giảm từ 10% xuống 7% để tốc độ không leo thang, thêm dải vàng dọc dây.
3. Người mới giơ ô lại chậm nên bay quá dây. Sửa: 3 cú bay đầu ván đầu tiên chậm lại 30% khi sắp tới dây, chữ vàng to "Chạm giữ ngay!".
4. Màn chờ không thấy dây kế tiếp. Sửa: lúc chờ, bé đứng sát mép trái.
5. Màn mở đầu 5 gạch đầu dòng, câu đầu gần giống Tung Cốc. Sửa: 3 bước đánh số, "giữ là bám dây" chứ không phải lấy lực.
6. Điểm Bay Đẹp lấn át số mét (646 m mà 1536 điểm). Sửa: 2 × hệ số thay cho 5 × hệ số.
7. Màn ngang bé chỉ khoảng 37 px. Sửa: phóng to màn ngang, bé vẽ to hơn 20% ở mọi cỡ.
8. Càng đi xa càng trông như cũ. Sửa: 6 đoạn phố đổi màu trời và màu nhà, băng rôn và tiếng chuông khi sang phố, dòng trạng thái ghi tên phố.
9. Dây sờn gần giống dây thường. Sửa: màu cam rỉ có quầng, vòng đếm ngược quanh cán ô.
10. Chữ "BAY ĐẸP!" đè lên bé và dây vừa móc. Sửa: chữ gắn với màn hình, ở khoảng trống phía trên (màn ngang: lệch phải).
11. Chậm thời gian sau mọi cú Bay Đẹp làm trò chơi khựng liên tục. Sửa: chỉ chậm khi chuỗi từ x3.
12. Thua thì bé rơi khỏi đáy khung. Sửa: bé ngồi bệt trên mặt phố, có sao xoay quanh đầu.

Người mới ở ván đầu tiên, sau khi sửa (chưa tính phần làm chậm ở mục 3): thua trong 3 giây đầu còn 0% tới 7% số ván (trước 24% tới 63%), quãng đường giữa 32 tới 234 m (trước 12 tới 33 m).

Người chơi máy trong `test.js` (30 ván mỗi loại, dừng ở 2000 m):
- Bấm bừa: thua sau khoảng 16 m, chừng 2 giây.
- Tay trung bình (buông giữa khoảng an toàn, lệch khoảng 40 mili giây): khoảng 385 m, 459 điểm, chừng 29 giây.
- Tay giỏi (lệch khoảng 25 mili giây, biết nhắm đèn vàng khi đủ rộng): khoảng 1427 m, 1876 điểm, chừng 2 phút, 97 lần Bay Đẹp.
- Buông đúng giữa khoảng an toàn, không lệch: qua 2000 m ở mọi ván thử.

Người thật có thể nhanh hoặc chậm hơn máy. Còn yếu: sau tay đỡ, đâm cột vẫn là cách thua phổ biến nhất của người mới; ván thứ hai khó hơn ván đầu thấy rõ; ở tốc độ trên 600 phần lớn vùng vàng bay quá đà mà chỉ chấm quỹ đạo 60 m đầu mới cho thấy; bộ sinh màn chưa tính cú hất Bay Đẹp khi kiểm tra (đo 7820 cặp dây: cửa sổ thật chỉ hẹp lại ở 0,7% cặp, không cặp nào dưới 0,05 giây).

## Kiểm thử

`node test.js` kiểm tra:
- độ dốc của dây khớp đạo hàm số, điểm gần nhất trên dây và điểm thấp nhất tính đúng;
- sàn và trần tốc độ, không bao giờ trượt lùi, dây băng trơn hơn dây thường;
- giữ mãi thì dây đầu tự buông, móc tiếp dây 2 rồi đâm cột ở 98% dây, không kẹt, rồi thua;
- cú hất Bay Đẹp chỉ có trong đoạn 80% tới 90% dây, có khoảng đệm trước cột, tốc độ buông không vượt trần;
- móc dây gần nhất, hoà thì lấy dây bên phải, không móc lại dây vừa rời, không móc đoạn cuối dây, giơ ô sẵn thì móc ngay khi dây vào tầm;
- điểm Bay Đẹp, hệ số tới x5, buông ngoài vùng hay đâm cột về x1, dây đứt giữ nguyên hệ số, buông trong vùng mà rơi thì không được thưởng;
- dây sờn đứt đúng 0,9 giây, giữ vận tốc, không móc lại được;
- mỗi khung 1/60 giây chạy đúng 2 bước vật lý;
- độ khó tăng dần và có sàn, dây dự phòng luôn qua kiểm tra sau 600 kiểu dây trước;
- 200 ván × 2000 m: mọi cặp dây đều qua kiểm tra cửa sổ buông tay, không dây nào vừa băng vừa sờn, trước 800 m không có hai dây hiểm liền nhau, dây hiểm đầu tiên có lời báo, cùng hạt giống thì cùng màn;
- tay đỡ: chạm nhẹ ở dây đầu thì bé buông đúng giữa đoạn còn tới được và giơ ô thì móc được dây 2, ván đầu tự buông 3 lần rồi mới đâm cột, hết tay đỡ thì nhấc tay là buông; báo sắp tới dây khi đang bay;
- người chơi máy: giữ mãi thì đâm cột, bấm bừa thua trong 15 giây, buông chuẩn qua 2000 m, thứ tự quãng đường và điểm là bấm bừa < tay trung bình < tay giỏi.

`node test-ui.js` chạy giao diện trong DOM giả lập bằng Node: chạm giữ thì lướt, ván đầu nhấc tay sớm ở dây đầu thì bé chờ rồi mới buông, cú bay đầu được làm chậm khi sắp tới dây, không giơ ô thì rơi và hiện mẹo, dòng trạng thái ghi tên phố, chơi qua giao diện có Bay Đẹp và điểm thưởng, tạm dừng bằng phím P và nút ▶, chơi tiếp trên dây thì chờ chạm giữ, mất focus khi đang giữ phím cách thì không kẹt phím, rời tab thì tạm nghỉ, giữ mãi thì hiện màn tổng kết có lý do và mẹo, nút chơi lại khoá 0,7 giây, điểm lăn đúng số, lưu kỷ lục, tắt âm bằng nút và phím M, giảm chuyển động, bấm bừa qua nhiều ván, đổi cỡ màn hình sang 360×640, 320×560, 900×420 và 800×360, không lỗi vẽ.

## Tệp

- `game.js`: vật lý dây và bay, luật móc, điểm, bộ sinh màn có kiểm tra, độ khó.
- `ui.js`: vẽ canvas, camera, hạt, âm thanh, thao tác.
- `style.css`, `index.html`: giao diện, màn mở đầu và màn tổng kết.
- `test.js`, `test-ui.js`: kiểm thử.

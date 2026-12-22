# Rồng Rắn Lên Mây · 22/12/2026

Game lái đoàn rồng rắn kết hợp gộp số, bằng tiếng Việt, chơi trên điện thoại hoặc máy tính. Đêm Đông chí, trăng sáng trên sân đình, một đoàn trẻ con quàng khăn len nắm áo nhau chơi rồng rắn lên mây. Mỗi bé mang một con số. Bạn lái bé đầu đội mũ rồng đi ăn những bát chè, cháo, phở, lẩu: ăn bát cùng số với một bé thì hai bé gộp đôi, gộp dây chuyền lên tới đầu, nhân điểm tăng dần, cho tới khi bé đầu đạt 128 và bay lên mây. Trong lúc đó ông thầy thuốc lượn quanh sân, khom người rồi lao vào bé cuối để "xin khúc đuôi". Phải lái đầu rồng dang tay chặn ông.

Mở `index.html` (giữ cùng thư mục với `game.js`, `ui.js`, `style.css`) hoặc chơi trên [GitHub Pages](https://hnthu.github.io/dotgame/games/2026-12-22-rong-ran-len-may/). Không cần mạng, tài khoản hay thư viện ngoài. Hình vẽ bằng canvas, âm thanh tự tổng hợp bằng Web Audio. Chỉ lưu kỷ lục, nút tắt âm và nút giảm chuyển động trong trình duyệt, không theo dõi, không quảng cáo, không thanh toán.

## Luật chơi

- Đầu rồng **chạy liên tục**, bạn chỉ lái hướng. Chạm giữ ở bất kỳ đâu rồi kéo: chỗ chạm là tâm cần lái ảo (có vòng mờ), kéo quá 50 điểm ảnh thì tâm trượt theo ngón tay, kéo dưới 10 điểm ảnh thì không đổi hướng. Đầu quay tối đa 270 độ mỗi giây. Nhả tay thì đầu đi thẳng.
- Máy tính: phím mũi tên hoặc WASD, đi được 8 hướng và vẫn qua cùng giới hạn quay như khi kéo. Phím P hoặc nút ⏸ trên thanh trên cùng để tạm dừng, phím M tắt âm.
- Đoàn bám theo vệt đường của đầu, các bé cách nhau đều. Đi xuyên qua chính mình không sao. Chạm tường thì trượt dọc tường.
- Trên sân luôn có 3 đến 4 bát, mỗi bát mang một số và **giữ nguyên số** cho tới khi nguội. Vòng quanh bát là đồng hồ nguội (8 giây, sau phút đầu còn 5 giây); bát nháy ba lần rồi tan. Luôn có một bát bằng số của bé đuôi và một bát bằng số của bé áp chót, nhưng bát bảo đảm không quá 8 trước lần lên mây đầu tiên và không quá 16 sau đó. Các bát còn lại là 2, 4 hoặc 8. Bát không mọc dưới mái đình (cách mép trên 64 điểm ảnh) và 12 giây đầu không mọc dưới hai dòng hướng dẫn.
- **Ăn bát:** bé mới chạy lên đứng ngay sau bé cuối cùng có số lớn hơn hoặc bằng mình, nên đoàn luôn giảm dần từ đầu xuống đuôi và không bao giờ kẹt. Có ba loại bát, nhìn là biết:
  - **Bát sáng** (cùng số với một bé): hai bé **gộp đôi**, rồi xét tiếp lên phía đầu (gộp dây chuyền). Bát cùng số với ĐUÔI sáng hơn và nảy nhẹ.
  - **Bát thường** (nhỏ hơn số của ĐUÔI): bé mới **nối đuôi**, không có điểm, nhân điểm giữ nguyên.
  - **Bát mờ** (to hơn ĐUÔI mà không cùng số với bé nào): bé mới **chen hàng** vào giữa đoàn, không có điểm, nhân điểm về ×1.
- **Nhân điểm:** bắt đầu ×1. Mỗi bát sáng ăn được thì nhân tăng một bậc cho lần sau, tối đa ×8. Ăn bát mờ (chen hàng) hoặc bị thầy thuốc xin thì về ×1. Nhân đang có hiện ở chip "NHÂN ×N" cạnh chip "ĐUÔI".
- **Điểm:** mỗi tầng gộp được số mới × số tầng × nhân (gộp tầng thứ ba là ×3). Mỗi lần ăn chỉ nổi một dòng điểm, gộp từ 3 tầng trở lên thì hiện "Gộp N tầng!". Dang tay và lên mây cũng được nhân.
- **Thầy thuốc:** 15 giây đầu ông chỉ đi rình (có tên "thầy thuốc" dưới chân, 12 giây đầu có hai dòng hướng dẫn mờ dần, giây 12 có lời báo trước). Lúc rình ông né vòng 90 điểm ảnh quanh đầu rồng. Từ giây 15, khi bé cuối ở gần và đoàn có từ hai bé, ông khom người báo trước: **vạch nét đứt** dừng ở chỗ ông sẽ chạm bé cuối, **vòng ngắm đỏ** quanh bé cuối, **dấu "!"** sau lưng ông và **tiếng trống**, rồi lao 180 điểm ảnh với tốc độ gấp 2,2 lần đầu rồng. Lần khom đầu tiên của ván báo trước 1,4 giây và cả sân chạy chậm lại còn 0,6 lần trong lúc đó.
- **Dang tay:** trong lúc ông đang lao, nếu đầu rồng nằm trong 30 điểm ảnh tính từ đoạn đường lao còn lại, đoạn này dừng trước bé cuối một khoảng bé (30 điểm ảnh), thì ông bật ngược, choáng 1,5 giây, bạn được 50 × mức × nhân. Đầu chỉ đứng sát ngay trước đuôi hay thẳng hàng phía sau đuôi thì không tính: phải đưa đầu lên chắn hẳn.
- **Bị xin:** ông chỉ bắt được **bé cuối**, đi xuyên qua các bé khác. Mỗi lần bắt lấy tối đa 3 bé cuối (các bé bị ông lôi đi), mất 1 khăn và nhân về ×1.
- **Chỉ còn bé đầu:** không có đuôi thì không có gì để xin, nên ông không vồ. Sau 2 giây có một bé út số 2 chạy vào nắm áo, rồng rắn lại có đuôi.
- Mất đủ 3 khăn, đúng như lời đồng dao "xin khúc đuôi, khúc giữa, khúc đầu", là thua: màn hình chậm lại, các bé ngã ra sân gạch. Thẻ thua ghi số cú chặn được trên số cú vồ, kèm một mẹo cho ván sau (cách chặn, bé đầu còn thiếu bao nhiêu để lên mây, hoặc nhắc bát mờ).
- **Lên mây:** bé đầu đạt mốc 128 thì bay lên trời giữa đám mây, được 128 × 5 × nhân điểm, đoàn còn lại giữ nguyên, cả sân nghỉ 1,5 giây (thầy thuốc không vồ). Mốc tiếp theo gấp đôi: 256, rồi 512. Nếu cả đoàn vừa gộp thành đúng bé bay lên thì một bé út số 2 chạy vào làm đầu.
- Rời tab hoặc chuyển cửa sổ là tạm nghỉ, chạm sân, bấm ▶ hoặc phím cách (hoặc P) mới chơi tiếp.

### Độ khó

Độ khó tăng theo thời gian chơi, không theo điểm. Tốc độ cả sân tăng 3% mỗi 10 giây (từ 120 lên 163 ở giây 120), sau giây 120 tăng 6% mỗi 10 giây, trần 175. Thời gian báo trước của thầy thuốc là 1,0 giây tới giây 60 (riêng lần đầu tiên là 1,4 giây), rút dần còn 0,7 giây ở giây 120. Hồi chiêu giữa hai lần vồ rút từ 4 giây xuống 2 giây ở giây 120. Từ giây 40 sân có 4 bát, từ giây 60 bát chỉ nóng 5 giây. Mốc lên mây gấp đôi sau mỗi lần nên đoàn ngày càng dài và đuôi ngày càng xa đầu. Mức hiện trên dòng trạng thái tăng mỗi 30 giây.

Ba quyết định thêm so với bản phản biện, đều rút ra từ người chơi máy: bát bảo đảm có trần (8 trước lần lên mây đầu, 16 sau đó; không có trần thì đoàn một bé cứ ăn bát bằng chính mình là gấp đôi liền, 6 miếng đã lên mây và số phình tới hàng nghìn), vùng chặn chỉ tính đoạn đường lao dừng trước bé cuối một khoảng bé (tính cả đường lao thì đoàn ngắn tự chặn được vì đầu luôn đứng sát đuôi, người lái bừa chặn trúng gần nửa số lần), và luật nhân điểm với bé chen hàng (không có luật này thì ăn bát gần nhất được điểm ngang hoặc hơn chọn bát, vì đoàn chỉ là cách viết nhị phân của tổng số đã ăn).

## Cách làm game hôm nay

Một nhóm nhiều vai làm việc độc lập, mỗi vai là một phiên làm việc riêng, để tránh ý kiến chủ quan của một người.

### 1. Trend tham khảo (hai người tìm riêng)

Game và casual:
- Snake 2048 (rắn ăn số rồi gộp) vẫn nằm trong danh sách game mới của Poki sáng 22/12: [Poki](https://poki.com/en/g/snake-2048), [Poki New](https://poki.com/en/new) (đọc ngày 22/12/2026), [The News, 6/12/2026](https://www.thenews.com.pk/latest/1426594-top-poki-games-to-play-for-free-in-december-2026).
- Dòng "hố ăn lớn dần" (kéo một cái hố nuốt vật nhỏ hơn mình) có khoảng 120 bản sao trong 2025–2026, All in Hole khoảng 130 triệu USD: [AppMagic, 5/8/2026](https://appmagic.rocks/blog/eat-and-grow), [AppMagic, 12/11/2026](https://appmagic.rocks/blog/Hybridcasual-Puzzles-Q32026).
- Paper.io 2, game chiếm đất mà ai chạm đuôi là chết, có tháng tốt nhất kể từ 2019 với khoảng 14 triệu lượt tải tháng 11: [MobileGamer.biz, 8/12/2026](https://mobilegamer.biz/novembers-mobile-game-download-chart-free-fire-block-blast-roblox-pubg-mobile-flash-more/).
- Dòng tính điểm dây chuyền kiểu Balatro (đặt một ô, các ô cạnh nhau kích nhau, điểm nhân lên): [GamesRadar, 24/9/2026](https://www.gamesradar.com/games/roguelike/even-after-palworld-1-0-pocketpair-lead-says-2026s-best-indie-could-be-this-overwhelmingly-positive-steam-roguelike-citybuilder-i-havent-played-a-game-more-addictive-since-balatro/).
- Game xếp khối vẫn là nền của thị trường đại trà, Block Blast 23,2 triệu lượt tải tháng 11: [PocketGamer.biz, 3/12/2026](https://www.pocketgamer.biz/november-2026-mobile-game-charts/).

Việt Nam tuần này:
- Đợt rét 19–22/12 là đợt mạnh nhất mùa, có cảnh báo rét hại và sương muối, Đông chí rơi vào 22/12: [CafeF, 21/12/2026](https://cafef.vn/dong-chi-2026-roi-dung-dot-khong-khi-lanh-manh-mien-bac-don-ngay-ngan-dem-dai-nhat-nam-trong-cai-ret-cuoi-thang-12-18826122023253934.chn), [VOV, 21/12/2026](https://vov.vn/xa-hoi/thoi-tiet-hom-nay-2212-mien-bac-ret-dam-vung-nui-cao-de-phong-bang-gia-post1360294.vov).
- Mẫu Sơn 0°C, bà con lùa trâu bò, lợn, gà vào chuồng kín chống rét (gợi ý cho hai ý "Lùa Đàn Tránh Rét"): [Afamily, 21/12/2026](https://afamily.vn/hinh-anh-mau-son-bang-gia-nguoi-dan-vung-cao-cang-minh-chong-gia-ret-236261221130202803.chn), [CafeF, 21/12/2026](https://cafef.vn/mien-bac-ret-dam-chi-phi-du-lich-san-bang-tuyet-the-nao-188261221144652846.chn).
- Món nóng mùa đông Hà Nội, thêm cháo sườn sụn, bánh trôi tàu: [CafeF, 14/12/2026](https://cafef.vn/7-mon-ngon-nhat-dinh-phai-thu-trong-mua-dong-ha-noi-188261214160219038.chn).

Các nguồn trên là tín hiệu thị trường, không chứng minh người chơi Việt sẽ chơi hay trả tiền cho game này.

### 2. Ba ý tưởng và điểm hội đồng

Ba người thiết kế viết ý tưởng riêng, không xem bài nhau. Hội đồng ba vai (người chơi Việt, người thiết kế game, người lo kiếm tiền) chấm riêng 5 tiêu chí, mỗi tiêu chí 10 điểm: độ mới, độ vui, độ cuốn, độ đẹp của hoạt họa và hiệu ứng, độ khả thi trong một ngày.

| Ý tưởng | Người chơi | Thiết kế | Kiếm tiền | Tổng |
|---|---|---|---|---|
| Lùa Đàn Tránh Rét: vòng chuồng ấm kéo đi khắp sườn đồi Mẫu Sơn, nuốt con vật nhỏ hơn mình để lớn dần | 39 | 37 | 39 | 115 |
| **Rồng Rắn Rét Đậm**: đoàn rồng rắn ăn bát nóng mang số, gộp kiểu 2048, chặn thầy thuốc xin khúc đuôi | 38 | 39 | 40 | **117** |
| Lùa Đàn Tránh Rét: đứa trẻ vùng cao chăn đàn gián tiếp, con vật sợ rồi chạy về chuồng trước khi sương muối xuống | 34 | 35 | 34 | 103 |

Lý do chọn: Rồng Rắn Rét Đậm có tổng điểm cao nhất, và hai vai người thiết kế và người lo kiếm tiền cùng chọn. Người thiết kế thấy đây là ý duy nhất có quyết định thật mỗi giây (ăn bát nào để gộp được, ham ăn thì đuôi dài dễ bị xin, quay đầu chặn là một động tác kỹ năng), và mốc 128, 256 "sắp tới" là móc "thêm ván nữa" mạnh nhất. Người lo kiếm tiền thấy mỗi bát món nóng là một chỗ đặt thương hiệu tự nhiên cho quán phở, chuỗi lẩu, và đồng dao "xin khúc đuôi" gợi tuổi thơ nên dễ chia sẻ. Người chơi chọn ý vòng chuồng nuốt lớn dần vì một ngón kéo là hiểu, và lo rằng trên điện thoại vừa lái, vừa canh gộp số, vừa né thầy thuốc là quá nhiều việc một lúc. Cả ba vai cùng nêu rủi ro khả thi (thân bám vệt, gộp dây chuyền, AI thầy thuốc, cần lái ảo trong một ngày), và hai vai nhắc phải tránh trùng chất "Hà Nội rét, đồ nóng" với Tung Cốc Trà Gừng ra buổi sáng. Tên game đổi thành Rồng Rắn Lên Mây, "rét đậm" chỉ còn ở dòng mô tả của trang.

### 3. Phản biện và sửa trước khi làm

Người phản biện chỉ ra 19 điểm, nhóm làm game nhận hết:
- **Đuôi thành ngõ cụt:** luật "nối vào cuối, chỉ gộp với bé liền trước" sinh dãy kẹt như …16, 2, 8. Giờ bé mới chạy lên đứng ngay sau bé cuối cùng có số lớn hơn hoặc bằng mình, đoàn luôn giảm dần, không còn trạng thái kẹt. Hàm `insertKid` là hàm thuần, có kiểm thử ngẫu nhiên hàng chục nghìn lần.
- **Bát khác số:** ghi một dòng trong hướng dẫn: cùng số thì gộp, khác số thì đoàn dài thêm.
- **Bát nguội đổi số phá kế hoạch:** bát giữ nguyên số, có vòng đếm ngược (8 giây, sau 60 giây còn 5 giây), nháy 3 lần trước khi tan.
- **Bát ngẫu nhiên gây thua may rủi:** luôn có 3–4 bát, có bát bằng số đuôi và bát bằng số bé áp chót, còn lại 2/4/8 với tỉ lệ 60/30/10. Không mọc trong 70 điểm ảnh quanh đầu hay thầy thuốc, không sát mép 40 điểm ảnh. Sân đủ 4 bát mà chưa có bát khớp thì bát cũ nhất không khớp nháy rồi tan để nhường chỗ.
- **Bị bắt phạt hai lần:** thầy chỉ chạm được bé cuối, mỗi lần lấy tối đa 3 bé cuối và 1 khăn. Ba khăn là đuôi, giữa, đầu.
- **Báo trước 0,6 giây quá ngắn:** báo 1,0 giây, rút dần còn 0,7 giây ở giây 120, báo bằng vạch nét đứt, dấu "!" và tiếng trống. Lao 180 điểm ảnh với tốc độ 2,2 lần, hồi chiêu 4 giây xuống 2 giây.
- **Luật chặn mơ hồ:** chặn chỉ tính khi ông đang lao, đầu cách đường lao 36 điểm ảnh (sau chơi thử hẹp lại còn 30, xem mục 4). Ông chỉ né vòng 90 điểm ảnh quanh đầu lúc đi rình.
- **Cảm giác lái:** tốc độ 120 lên trần 175, quay 270 độ mỗi giây, cần lái nổi có vùng chết 10 và neo trượt quá 50, có vòng mờ. Bỏ vuốt nhanh đặt hướng. Bàn phím 8 hướng qua cùng giới hạn quay.
- **Đọc số trên màn 360×640:** bé bán kính 17, cách nhau 30, chữ đậm 16 (13 cho số ba chữ số) viền tối 3 điểm ảnh. Mỗi số một màu áo kèm hoa văn khăn riêng (trơn, chấm, sọc, viền đôi, răng cưa, chấm to, cầu vồng). Bé cuối có vòng sáng nhấp nháy, dòng trạng thái có chip "ĐUÔI 8" mang màu của số. Bát trùng số đuôi nảy nhẹ. Thanh trên cùng cao khoảng 60 điểm ảnh, không đè lên sân.
- **Quá nhiều việc cùng lúc:** 15 giây đầu ông chỉ đi rình, có hai dòng hướng dẫn chồng lên sân rồi mờ dần, không có màn hướng dẫn riêng.
- **Ván kéo dài:** tốc độ +3% mỗi 10 giây, +6% sau 120 giây. Lên mây thì bé đó bay đi, đoàn ngắn lại, nghỉ 1,5 giây, rồi đuổi mốc mới.
- **Thứ tự cập nhật:** mỗi khung hình là di chuyển, ăn, chèn và gộp (tức thì về luật, hoạt ảnh trượt 150 mili giây chỉ là hình), rồi mới tới va chạm thầy thuốc. Bé bị bắt thành hình rời, không còn trong đoàn. Mỗi khung hình tối đa một lần bắt.
- **Điểm chồng nhau khó hiểu:** điểm là giá trị mới × độ sâu, combo đơn giản +10% mỗi lần, trần 50%, mỗi lần gộp một con số. Sau chơi thử, combo được thay bằng nhân điểm (xem mục 4).
- **Hà Nội không có tuyết:** không có tuyết ở đâu cả. Bản đầu dùng mưa phùn, sương muối, lá bàng đỏ bay; sau khi chơi thử, mưa phùn được thay bằng ánh trăng (xem mục 4). Thua thì các bé ngã ra sân gạch.
- **Trùng chất với game ly trà buổi sáng:** sân đình ban đêm tông chàm tím, đèn lồng đỏ, đống rơm, nhạc đồng dao, bát chỉ là vật nhỏ.
- **Trợ năng:** tôn trọng giảm chuyển động của hệ điều hành và có thêm nút trên màn mở đầu. Khi bật: không rung, không lóe, hạt giảm 70%, không rung máy, đèn lồng đứng yên. Lóe sáng tối đa 0,1 giây với độ đục 0,35. Tắt âm bằng nút hoặc M, nhớ cho lần sau. Tự tạm dừng khi rời tab hoặc mất focus. Âm thanh mở khoá ở lần chạm đầu.
- **Tự cắt chéo trông rối:** vẽ từ đuôi lên đầu, đầu luôn nằm trên, thân hơi trong.
- **Cắt hôm nay:** thầy thuốc thứ hai, bát đá, gió bấc, bát đổi số, vuốt đặt hướng, kéo chuột riêng (chuột dùng chung cần lái với cảm ứng), tham số `?menu=` và nút "Thách bạn".
- **Giữ lõi:** lái, ăn, chèn và gộp dây chuyền, vồ có báo trước, chặn bằng đầu, 3 khăn, lên mây, kỷ lục, tắt âm, giảm chuyển động. Bảng hằng số được khoá bằng người chơi máy trước khi làm hiệu ứng.

### 4. Chơi thử và sửa sau khi làm

Người làm game tự kiểm trước (phiên làm việc không có trình duyệt, nên khung hình được dựng bằng canvas thật trong Node với @napi-rs/canvas, cho người chơi máy lái qua đúng sự kiện chạm của cần lái ảo, ở cỡ 360×578 và 800×338, có bản giảm chuyển động). Nhóm đã sửa:
- Vạch lao của thầy thuốc bị thân đoàn che khi ông đứng ngay sau đuôi. Bản đầu vẽ vạch đè lên thân; cách này về sau lại che số (người chơi thử nêu ở dưới).
- Khăn xếp vẽ thành vòng xoắn trông như con ốc. Giờ là vành khăn vàng có nếp gấp chéo, thêm chòm râu bạc và gậy trúc.
- Chữ nổi sát mép bị cắt ("Xin khúc đ…"). Giờ chữ được kéo vào trong sân.
- Lên mây chồng ba dòng chữ lên nhau. Giờ lần gộp dẫn tới lên mây chỉ có hạt và tiếng, chữ "Lên mây!" đứng riêng.
- Màu món trong bát lẫn với màu số của các bé (bát khoai tím cạnh bé 32 tím). Giờ màu món nhạt đi, màu của số chỉ nằm ở vòng đếm ngược.

Sau đó một người chơi thử riêng đọc mã, cho người chơi máy bốn mức tay chơi 16 đến 30 ván mỗi mức, thử các biến thể hằng số và dựng khung hình ở 320×498, 360×578 và 800×298. Người này nêu 15 điểm, nhóm sửa hết:
- **Lái bừa vẫn "Dang tay!" được gần nửa số lần** (49%, riêng lúc đoàn hai bé là 69%), vì đầu luôn đứng sát đuôi nên đường lao hay đi ngang qua đầu. Giờ đoạn chặn dừng trước bé cuối một khoảng bé và vùng chặn hẹp lại từ 36 xuống 30 điểm ảnh. Lái bừa chỉ còn chặn trúng khoảng 30%, người trung bình khoảng 76%, người giỏi khoảng 85%.
- **Đoàn chỉ còn một bé thì bị vồ mà không chặn được.** Người mới làm đúng lời dặn mà vẫn mất khăn. Giờ không có đuôi thì thầy không vồ, và sau 2 giây có bé út số 2 chạy vào nắm áo, nên đoàn không đứng một mình mãi (trước đây người lái bừa núp ở trạng thái này để sống lâu).
- **Bát 16 nhấp nháy "khớp đuôi" khi đuôi là 32 hay 64, ăn vào lại không gộp.** Giờ chỉ bát cùng số thật mới sáng. Khi đuôi to hơn bát lớn nhất có thể có, chip ghi "ĐUÔI 32 · nối bát nhỏ".
- **Hai dòng hướng dẫn bị bát che,** ở màn ngang còn đè lên nhãn "thầy thuốc". Giờ chữ vẽ trên cùng, bát không mọc dưới chữ trong 12 giây đầu, màn ngang đặt chữ ngay dưới đèn lồng và thầy thuốc đứng góc dưới trái lúc mở ván.
- **Vạch báo lao đè lên số và chỉ thẳng vào đầu rồng**, người mới đọc thành "ông vồ đầu". Giờ vạch nằm dưới đoàn và dừng ở chỗ ông sẽ chạm bé cuối, có vòng ngắm đỏ nhấp nháy quanh bé cuối, dấu "!" chuyển ra sau lưng ông để không che các bé.
- **Lời dạy chặn hiện đúng lúc ông khom và che chính ông.** Giờ thông báo nằm gần đáy sân, giây 12 có lời báo trước, lần khom đầu tiên báo trước 1,4 giây và cả sân chạy chậm 0,6 lần trong lúc đó.
- **Điểm dây chuyền nổi chồng 3–4 dòng ngay trên đầu đoàn,** chữ "×1,3" khó hiểu. Giờ mỗi lần ăn chỉ một dòng, đặt lệch sang bên đoàn, gộp từ 3 tầng hiện "Gộp N tầng!". Combo theo giây được bỏ, thay bằng nhân điểm có chip riêng.
- **Lên mây lần đầu quá sớm** (trung vị 20 giây, trước khi thầy kịp vồ). Giờ bát bảo đảm chỉ tới 8 cho tới lần lên mây đầu, người chơi máy trung bình lên mây lần đầu vào khoảng giây 40.
- **Chọn bát gần như không quan trọng,** lời khuyên "ăn cùng số với ĐUÔI" còn kém hơn ăn bừa: đoàn chỉ là cách viết nhị phân của tổng số đã ăn, nên ăn bát nào tổng cũng tăng như nhau. Nhóm thử nhiều cách (bát lạc số không điểm, thầy vồ sớm hơn, điểm theo số tầng, điểm nhân đôi khi gộp từ đuôi), cách nào ăn bát gần nhất cũng vẫn ngang hoặc hơn. Cách được giữ là một luật: bát mờ là bé chen hàng, làm nhân điểm (tối đa ×8) về ×1. Với cùng tay chặn, người chơi máy làm theo lời dặn (ăn bát sáng, tránh bát mờ) được khoảng 52 nghìn điểm, ăn bát gần nhất được khoảng 33 nghìn; ở tay giỏi là 82 nghìn so với 47 nghìn.
- **Bát mọc dưới mái đình và đèn lồng.** Giờ bát cách mép trên 64 điểm ảnh.
- **Khó đọc trên màn nhỏ và màn ngang:** số trên bát chỉ còn khoảng 10 điểm ảnh, chip "ĐUÔI 2" chữ trắng trên nền vàng, vòng sáng ở bé cuối có lúc gần như biến mất. Giờ màn ngang không thu nhỏ dưới 0,9 lần, số trên bát luôn 14 điểm ảnh (12 với số ba chữ số), chip tự chọn chữ trắng hay tím đậm theo màu nền, vòng ở bé cuối màu trắng ngà, dày và luôn rõ.
- **Điện thoại không có nút tạm dừng;** rời tab lúc các bé đang ngã thì thông báo "Tạm nghỉ" nằm luôn trên thẻ thua; bấm phím cách lúc nút đang được chọn có thể bắt đầu ván hai lần; vòng cần lái vẫn vẽ sau khi thua. Giờ có nút ⏸ trên thanh trên cùng, thẻ thua xoá thông báo và trạng thái tạm nghỉ, phím cách trên nút để nút tự xử lý, cần lái tắt khi thua.
- **Thẻ thua không dạy được gì,** dòng "vì sao thua" lặp lại tiêu đề. Giờ thẻ ghi "Dang tay X/Y cú vồ" kèm mẹo cho ván sau và một câu đồng dao kết.
- **Thẻ mở đầu không vừa màn ngang,** nút bắt đầu bị khuất. Giờ màn ngang thấp chia thẻ làm hai cột (tên game và nút bên trái, luật bên phải), màn dọc dưới 740 điểm ảnh dùng chữ gọn hơn, nút bắt đầu bám đáy thẻ khi phải cuộn. Phần này chưa xem được trên máy thật.
- **Trùng chất với Tung Cốc Trà Gừng** (cùng nền xanh than tím, cùng mưa phùn xéo, cùng khói bốc trên đồ nóng, chữ "rét" ở màn đầu). Giờ bỏ mưa phùn và khói trên bát, thay bằng trăng tròn trên mái và vũng ánh trăng trên sân, đèn lồng chao và toả sáng rõ hơn. Màn đầu không còn chữ "rét", tiêu đề nhỏ là "ĐÊM ĐÔNG CHÍ · SÂN ĐÌNH · ĐỒNG DAO", tên game chuyển màu đỏ son sang vàng, viền thẻ đỏ son. Vẫn không có tuyết ở đâu cả.

Người chơi máy sau khi sửa (48 ván mỗi mức, sân 360×580): lái bừa trụ khoảng 48 giây và chặn trúng khoảng 30% số cú vồ, không biết chặn trụ khoảng 53 giây, người trung bình (phản ứng chậm 0,45 giây, tay run) làm theo lời dặn trụ khoảng 2 phút và chặn khoảng 76%, lên mây lần đầu vào khoảng giây 40, người giỏi (phản ứng 0,25 giây) trụ khoảng 2 phút 25 giây và chặn khoảng 85%, nhưng ván nào cũng thua trước 10 phút. Màn ngang cho người trung bình khoảng 2 phút. Người thật có thể nhanh hoặc chậm hơn máy.

Chơi thử sau khi đẩy lên GitHub Pages bằng Chromium đám mây ở cỡ 500×900 và 1100×600: lái bằng phím mũi tên được, ăn bát gộp số và tăng nhân điểm đúng, thầy thuốc khom người có vạch đứt, vòng ngắm và dấu "!", mất đủ 3 khăn thì hiện thẻ thua có số cú chặn, mẹo và kỷ lục mới. Thẻ mở đầu vừa khung ở cả hai cỡ, trang chủ hiện cả hai game ngày 22/12. Đã sửa thêm ba chỗ: biểu tượng ⏸ hiện thành ô vuông trên máy thiếu phông nên giờ vẽ bằng CSS, màn mở đầu chưa hiện 3 chiếc khăn, và lời báo "Còn 1 khăn" vẫn nằm trong ô thông báo cho trình đọc màn hình sau khi thua. Chưa thử trên điện thoại thật, Safari iOS và nghe âm thanh bằng tai.

### 5. Khác các game Dotgame trước

Bốn game đầu là câu đố xếp và chọn. Pháo Hoa Đinh Mùi là xếp màu, Nồi Trôi Đông Chí là chạm đúng lúc, Tung Cốc Trà Gừng buổi sáng là giữ rồi thả để tung một vật theo đường cong. Rồng Rắn Lên Mây là game đầu tiên trong bộ mà người chơi **lái liên tục** một nhân vật không bao giờ dừng, và là game đầu tiên có **gộp số dây chuyền**. Với Tung Cốc, mỗi cú là một quyết định rời rạc lúc thả tay; ở đây không có lúc nào thả tay, quyết định diễn ra liên tục: ăn bát nào, giữ đuôi xa thầy thuốc ra sao, khi nào quay đầu cắt ngang vạch lao. Bối cảnh cũng tách khỏi quán trà vỉa hè: sân đình ban đêm, trò chơi dân gian và đồng dao.

## Ý tưởng kiếm tiền và cách thử rẻ

Giả thuyết (từ vai người lo kiếm tiền): mỗi bát món nóng là một chỗ đặt thương hiệu tự nhiên, nên quán phở, chuỗi lẩu hay hãng mì có thể muốn "đặt bát" của mình vào game trong mùa rét và dịp Tết.

Cách thử: cho bộ món đọc từ tham số trên đường link (ví dụ `?menu=pho-ga,lau-de,che-ngo&ten=Quan-X`) để đổi tên và màu bát mà không cần thêm màn hình. Làm 2–3 bản demo nội bộ, gửi cho khoảng 5 quán lẩu, phở địa phương, đề nghị miễn phí bản thương hiệu nếu họ dán mã QR lên bàn trong tuần rét. Đo số lượt mở qua tham số `?src=qr-<quán>` và số quán gật đầu. Có ít nhất một quán nhận thì mới làm gói tài trợ Tết. Thêm nút "Thách bạn" chép link kèm điểm để đo độ lan truyền mà không cần máy chủ. Đây mới là tín hiệu ý định, chưa phải doanh thu, và **các tham số đường link cùng nút "Thách bạn" chưa làm trong bản hôm nay**.

## Kiểm thử

`node test.js` kiểm tra:
- chèn bé đứng đúng chỗ, đoàn giảm dần, gộp dây chuyền đúng độ sâu, gộp ở giữa đoàn thì phần đuôi giữ nguyên;
- không bao giờ kẹt: 40.000 bước chèn, bị bắt đuôi và lên mây ngẫu nhiên, cộng 3.000 đoàn ngẫu nhiên, đoàn luôn giảm dần và tổng giá trị đúng;
- đường khó: tốc độ +3% rồi +6% mỗi 10 giây, trần 175; báo trước 1,0 xuống 0,7 giây (lần đầu 1,4 giây); hồi chiêu 4 xuống 2 giây; bát 8 rồi 5 giây; mức theo 30 giây;
- lái có giới hạn quay 270 độ mỗi giây, chạm tường thì trượt dọc tường, các bé cách nhau đúng 30;
- trong 4 phút lái ngẫu nhiên: luôn có 3–4 bát, chậm nhất 1 giây là có lại bát khớp đuôi và bé áp chót (trần 8 rồi 16), bát mới không mọc sát đầu, thầy thuốc, mép, mái đình hay dưới dòng hướng dẫn (cả màn ngang);
- bát giữ nguyên số và tan đúng lúc hết giờ;
- thầy chỉ vồ từ giây 15 và chỉ khi đoàn có từ hai bé, khom người đúng thời gian rồi mới lao, lúc rình né vòng 90 quanh đầu; chỉ còn bé đầu thì 2 giây sau có bé út vào;
- chặn khi đầu nằm giữa thầy và đuôi (+50 × mức × nhân, choáng); đoạn chặn dừng trước đuôi một khoảng bé; đầu thẳng hàng sau đuôi thì vẫn bị bắt; không lao thì không có va chạm;
- bị bắt lấy tối đa 3 bé cuối và 1 khăn, thầy lao qua bé giữa thì không sao, đoàn hai bé chỉ mất đuôi, đang lao mà đoàn gộp còn một bé thì mất khăn mà không mất bé;
- ba khăn theo thứ tự đuôi, giữa, đầu là thua, ván dừng hẳn;
- lên mây ở 128, mốc mới 256, nghỉ 1,5 giây không bị vồ, bé út vào làm đầu khi cần, mốc 256 không lên mây ở 128;
- điểm gộp = số mới × độ sâu × nhân; bát sáng tăng nhân một bậc cho lần sau, trần ×8; bát nhỏ hơn đuôi nối đuôi, giữ nhân; bát mờ chen hàng, nhân về ×1; bị xin về ×1; lên mây và dang tay cũng nhân;
- đổi cỡ sân giữa ván;
- người chơi máy (lái bừa, không biết chặn, trung bình, giỏi, trung bình trên màn ngang, và hai kiểu chọn bát: làm theo lời dặn hay ăn bát gần nhất): lái bừa thua nhanh và ít khi chặn trúng, tay càng chắc trụ càng lâu, người trung bình chơi khoảng 1 đến 3 phút và lên mây lần đầu trong khoảng giây 35–60, người giỏi rồi cũng thua, làm theo lời dặn được điểm hơn ăn bát gần nhất ít nhất 20%.

`node test-ui.js` chạy giao diện trong DOM giả lập bằng Node: màn mở đầu có đoàn chạy thử, Enter để vào chơi, chip ĐUÔI chọn màu chữ dễ đọc, chip NHÂN, lái bằng cần ảo (vùng chết, neo trượt theo ngón tay, nhả tay đi thẳng), lái bằng mũi tên và WASD theo 8 hướng, lái bừa qua nhiều ván với thẻ thua đúng nội dung (số cú chặn, mẹo, câu kết, không còn thông báo đè lên), nút chơi lại khoá 0,7 giây rồi được chọn sẵn, chơi lại bằng nút, Enter hoặc phím cách, lưu kỷ lục, tạm nghỉ khi rời tab hoặc mất focus và chỉ chơi tiếp khi chạm, nút ▶, phím cách hoặc P, nút ⏸, rời tab lúc các bé đang ngã, phím cách trên nút không bắt đầu ván hai lần, lần vồ đầu chạy chậm 0,6 lần, tắt âm bằng nút và M, nút giảm chuyển động, đổi cỡ sang 320×500, nằm ngang 800×330 rồi về lại, không lệnh vẽ nào nhận số lỗi.

## Tệp

- `game.js`: luật chơi, chèn và gộp, bát, thầy thuốc, độ khó.
- `ui.js`: vẽ canvas, hoạt họa, hạt, âm thanh, cần lái ảo và phím.
- `style.css`, `index.html`: giao diện, màn mở đầu và màn tổng kết.
- `test.js`, `test-ui.js`: kiểm thử.

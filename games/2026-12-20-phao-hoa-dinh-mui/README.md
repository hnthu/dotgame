# Pháo Hoa Đinh Mùi · 20/12/2026

Game hành động ngắn tiếng Việt, chơi bằng một chạm trên điện thoại hoặc máy tính. Bức tranh Tết bị phủ giấy màu. Bạn chạm ống pháo cho chạy quanh dây đèn, ống tự bắn vỡ lớp giấy cùng màu để lộ dần con dê lửa, bánh chưng, cành mai, đèn lồng, bao lì xì. Mở xong một bức thì sang bức lớn hơn, nhiều màu hơn, ít sạp chờ hơn, cho tới khi hết bao lì xì.

Mở `index.html` (giữ cùng thư mục với `game.js`, `art.js`, `ui.js`, `style.css`) hoặc chơi trên [GitHub Pages](https://hnthu.github.io/dotgame/games/2026-12-20-phao-hoa-dinh-mui/). Không cần mạng, tài khoản hay thư viện ngoài. Âm thanh tự tổng hợp bằng Web Audio, hình vẽ bằng canvas. Chỉ lưu điểm kỷ lục trong trình duyệt, không theo dõi, không quảng cáo, không thanh toán.

## Luật chơi

- Chạm ống pháo trên cùng của một trong ba chồng. Ống chạy một vòng dây đèn quanh bức tranh. Đi tới đâu, ống bắn thẳng vào ô giấy đầu tiên trên đường bắn, nếu ô đó **cùng màu**. Ô bắn được có viền sáng.
- Bắn liên tiếp trong một vòng thì điểm tăng theo chuỗi (x3, x4…), chuỗi dài thì màn hình rung.
- Mỗi ống có ngòi **2 vòng** (hai chấm vàng dưới ống). Còn viên sau vòng đầu thì ống về **sạp chờ**, chạm sạp để bắn tiếp.
- Hết ngòi hoặc hết sạp mà ống vẫn còn viên là **xịt**: mất một bao lì xì, số viên còn lại quay về đáy chồng. Mất cả 3 bao là hết lượt.
- Mở một bức mà không xịt lần nào thì được thêm một bao (tối đa 3).
- Huy hiệu trên ống cho biết số ô đang bắn được: **xanh** là đủ để bắn hết, **cam** là chưa đủ, **xám** là chưa bắn được gì.
- Máy tính: phím 1–3 bắn từ chồng, Q W E R T bắn từ sạp.

Độ khó tăng theo bức: lưới từ 8×8 lên 12×12, từ 3 lên 5 màu, ống to dần, sạp chờ giảm từ 5 xuống 3. Thứ tự ống trên chồng được sinh bằng cách bóc thử bức tranh từ ngoài vào trong, nên luôn có đường thắng.

## Cách làm game hôm nay

Một nhóm nhiều vai làm việc độc lập để tránh ý kiến chủ quan của một người.

### 1. Trend tham khảo (hai người tìm riêng)

Game và casual:
- Dòng xếp màu kiểu "flow" (chạm thả đơn vị màu lên băng chuyền, tự bắn khối cùng màu, ô chờ có hạn) chiếm 6/10 game giải đố lai casual đứng đầu quý 3/2026: [AppMagic, 12/11/2026](https://appmagic.rocks/research/Hybridcasual-Puzzles-Q32026). Doanh thu dòng sắp xếp tăng hơn ba lần so với cùng kỳ: [AppMagic H1 2026](https://appmagic.rocks/research/casual-report-H12026).
- Game giải đố khối và mũi tên tăng 89% số bản phát hành nửa đầu 2026: [PocketGamer.biz, 25/8/2026](https://www.pocketgamer.biz/puzzle-games-rise-as-mobile-genres-compete-for-attention-in-2026/).
- Steam 2026 nghiêng về game "số tăng dần" và roguelike lượt ngắn: [GamesRadar, 1/12/2026](https://gamesradar.com/games/steam-in-2026-the-top-new-games-on-valves-store-are-a-shotgun-blast-of-dominant-trends-and-tropes-from-incrementals-to-roguelikes), [Choost, 29/5/2026](https://choostgames.com/blog/bullet-heaven-games-2026/).
- Danh sách nổi bật của Poki tháng 12 chủ yếu là game một thao tác: [TheNews.pk, 6/12/2026](https://www.thenews.com.pk/latest/1426594-top-poki-games-to-play-for-free-in-december-2026).

Văn hóa Việt Nam:
- Tết Đinh Mùi 2027 là năm con dê, mùng 1 rơi vào thứ bảy 6/2/2027: [VTC News](https://vtcnews.vn/tet-nguyen-dan-2027-la-ngay-nao-duong-lich-ar1053523.html). TP.HCM đã lên đèn linh vật dê khổng lồ: [Việt Báo, 9/12/2026](https://vietbao.vn/can-canh-linh-vat-de-dinh-mui-khong-lo-len-den-ruc-ro-tai-tphcm-618509.html).
- Phố Sài Gòn mùa Noel với ông già Noel đu ban công: [Tiền Phong, 4/12/2026](https://tienphong.vn/ong-gia-noel-du-ban-cong-vao-phat-qua-giang-sinh-giua-trung-tam-tphcm-post1899617.tpo). Hà Nội rực đèn trang trí: [VietnamPlus](https://www.vietnamplus.vn/khong-khi-chao-don-giang-sinh-2026-ngap-tran-pho-phuong-ha-noi-post1155230.vnp).
- Game Việt "Tiệm Phở Của Anh Hai" lan truyền nhờ vòng chơi đời thường Việt: [Automaton, 8/5/2026](https://automaton-media.com/articles/newsjp/20260508-441771/).

Các nguồn trên là tín hiệu thị trường, không chứng minh người chơi Việt sẽ chơi hay trả tiền cho game này.

### 2. Ba ý tưởng và điểm hội đồng

Ba người thiết kế viết ý tưởng riêng, không xem bài nhau. Hội đồng ba vai (người chơi Việt, người thiết kế game, người lo kiếm tiền) chấm 4 tiêu chí, mỗi tiêu chí 10 điểm: độ mới, độ cuốn, độ đẹp của hoạt họa và hiệu ứng, độ khả thi trong một ngày.

| Ý tưởng | Người chơi | Thiết kế | Kiếm tiền | Tổng |
|---|---|---|---|---|
| **Pháo Hoa Đinh Mùi**: bắn pháo xếp màu mở tranh Tết | 30 | 30 | 30 | **90** |
| Noel Đu Hẻm: ông già Noel đu dây qua ban công hẻm Sài Gòn | 29 | 25 | 29 | 83 |
| Quán Ghế Nhựa: Đêm Lên Đơn: quán vỉa hè, băng chuyền món ăn, thẻ nâng cấp | 27 | 27 | 28 | 82 |

Lý do chọn: cả ba giám khảo cùng chọn Pháo Hoa Đinh Mùi. Lối chơi dựa trên cơ chế casual đang mạnh nhất năm, khoảnh khắc mở tranh dưới pháo hoa đẹp và dễ chụp màn hình để khoe, chủ đề Tết còn hợp tới đầu tháng 2. Noel Đu Hẻm hợp thời nhưng cảm giác đu dây khó chỉnh trong một ngày và hết thời sau Noel. Quán Ghế Nhựa rất Việt nhưng nhiều hệ thống, dễ rối trên màn hình nhỏ.

### 3. Phản biện và sửa trước khi làm

Người phản biện chỉ ra sáu điểm yếu, nhóm sửa như sau:
- **Dễ thành bản sao Pixel Flow:** đổi ý nghĩa thành bóc giấy để *mở* bức tranh Tết phát sáng bên dưới, dây đèn có đèn lồng, ống pháo có ngòi, sạp chợ Tết. Không dùng chữ "flow".
- **Luật "ô lộ ra" khó đoán:** chia dây đèn thành rãnh rõ ràng, mỗi rãnh bắn thẳng vào trong; ô bắn được có viền sáng; ống có huy hiệu số ô bắn được.
- **Thời gian chết:** một vòng khoảng 2 giây, tối đa 3 ống cùng chạy.
- **Kẹt bàn:** thứ tự ống sinh từ việc bóc thử tranh, có kiểm thử bằng người chơi máy.
- **Khó nhìn trên điện thoại:** lưới tối đa 12×12, 5 màu, mỗi màu một biểu tượng riêng cho người khó phân biệt màu.
- **Hiệu ứng làm giật máy yếu:** giới hạn số hạt, rung nhẹ, tôn trọng cài đặt giảm chuyển động.

Cắt bỏ để kịp trong ngày: ống ẩn, chọn thẻ nâng cấp, album tranh.

Sau khi chạy thử, bản đầu quá dễ: người chơi máy bấm bừa vẫn mở được 7 bức mà không thua. Nhóm thêm luật ngòi 2 vòng, 3 bao lì xì và giảm sạp ở bức khó. Sau khi sửa, người chơi máy bấm bừa thường mở được khoảng 6 bức rồi hết lượt, người chơi máy biết chọn ống mở được khoảng 9 bức. Người thật bấm chậm hơn máy nên một lượt có thể kéo dài vài phút.

### 4. Khác các game Dotgame trước

Bốn game trước (Thùng Xe 5 Giờ, Bến Đò Chợ Nổi, Hẻm Lên Đèn, In Tem Tết) là câu đố tĩnh 4 màn, không giới hạn thời gian. Pháo Hoa Đinh Mùi chạy liên tục theo thời gian thực, chơi vô tận tới khi hết lượt, có điểm, chuỗi, kỷ lục, và dựa vào hoạt họa, hạt, rung, âm thanh để tạo cảm giác.

## Ý tưởng kiếm tiền và cách thử rẻ

Giả thuyết: người chơi thích lưu bức tranh vừa mở làm thiệp Tết gửi bạn bè, và một phần sẽ trả tiền cho bộ hình nền và thiệp in độ phân giải cao theo hình thức tùy tâm (trả bao nhiêu cũng được), lối chơi giữ nguyên dù có trả hay không.

Cách thử: bản này đã có nút **Lưu thiệp Tết** miễn phí. Gửi link cho 20 người quen thích game điện thoại trong tuần trước Noel, sau đó hỏi trực tiếp ai đã lưu thiệp, có gửi cho ai không, và có muốn mua bộ 10 hình nền Tết độ phân giải cao với giá tùy tâm không. Chỉ làm bộ hình nền khi ít nhất 5 người đã lưu thiệp và ít nhất 2 người chủ động nói muốn mua. Đây mới là tín hiệu ý định, chưa phải doanh thu. Không thêm đếm lượt, quảng cáo hay đồng hồ ép mua vào game.

## Kiểm thử

`node test.js` kiểm tra:
- năm bức tranh đủ 16×16 và đủ màu;
- đường bắn của từng rãnh trên cả bốn cạnh;
- màn sinh ra có đủ màu, tổng viên mỗi màu đúng bằng số ô, luôn có ống bắn được ngay;
- bắn, chuỗi điểm, về sạp, xịt vì hết ngòi, xịt vì hết sạp, thua, thắng và thưởng;
- người chơi máy tham lam luôn thắng bức 1 và thấy các bức sau khó dần.

Giao diện đã chạy trong DOM giả lập bằng Node (bấm ngẫu nhiên qua nhiều bức, không lỗi) và được chơi thử trên trình duyệt Chromium, khung 500×860, qua GitHub Pages. Lần chơi thử đó tìm ra và đã sửa ba chỗ: bảng thắng che mất bức tranh vừa mở, ống kế tiếp đè lên ống trên cùng, và một màu chiếm gần hết bức. Trang chủ Dotgame tự hiện game mới ở đầu danh sách. Chưa thử trên Safari iOS.

## Tệp

- `game.js`: luật chơi, sinh màn, độ khó.
- `art.js`: năm bức tranh Tết 16×16.
- `ui.js`: vẽ canvas, hoạt họa, hạt, âm thanh, thao tác.
- `style.css`, `index.html`: giao diện và các màn hình mở đầu, thắng, thua.

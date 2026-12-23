"use strict";
// Ngân hàng bài soạn tay của Làng Bột Dẻo: Tiếng Việt và Tiếng Anh, lớp 1 đến lớp 5.
// Toán do game.js tự sinh. Mọi câu ở đây tự soạn; thành ngữ, tục ngữ là lời dân gian.
(function (root) {
const NGANG = 0, SAC = 1, HUYEN = 2, HOI = 3, NGA = 4, NANG = 5;

// ---- Lớp 1: ghép tiếng. [hình, gợi ý ("_" là chỗ của tiếng), âm đầu, vần, thanh, âm đầu nhiễu, vần nhiễu, hai thanh nhiễu]
const TIENG = [
  ["🐟", "Con _", "c", "a", SAC, "k", "o", [NGANG, HUYEN]],
  ["🐔", "Con _", "g", "a", HUYEN, "gh", "e", [NGANG, SAC]],
  ["🐄", "Con _", "b", "o", HUYEN, "đ", "ô", [NGANG, SAC]],
  ["🐱", "Con _", "m", "eo", HUYEN, "n", "oe", [NGANG, SAC]],
  ["🐶", "Con _", "ch", "o", SAC, "tr", "ô", [NGANG, HUYEN]],
  ["🐰", "Con _", "th", "o", HOI, "t", "ô", [NGA, SAC]],
  ["🍬", "Viên _", "k", "eo", NANG, "c", "oe", [SAC, HUYEN]],
  ["ghe", "Cái _", "gh", "ê", SAC, "g", "e", [NGANG, HUYEN]],
  ["🐃", "Trâu con là con _", "ngh", "e", SAC, "ng", "ê", [HUYEN, HOI]],
  ["😴", "Bé đang _", "ng", "u", HOI, "ngh", "ư", [NGA, HUYEN]],
  ["🐴", "Con _", "ng", "ưa", NANG, "ngh", "ua", [SAC, HUYEN]],
  ["🍦", "Cây _", "k", "em", NGANG, "c", "en", [SAC, HUYEN]],
  ["✂️", "Cái _", "k", "eo", SAC, "c", "oe", [NGANG, NANG]],
  ["🦀", "Con _", "c", "ua", NGANG, "k", "ưa", [SAC, HUYEN]],
  ["🍊", "Quả _", "c", "am", NGANG, "k", "ăm", [SAC, HUYEN]],
  ["🍌", "Quả _", "ch", "uôi", SAC, "tr", "ui", [NGANG, HUYEN]],
  ["🍇", "Quả _", "nh", "o", NGANG, "n", "ô", [HOI, SAC]],
  ["🍎", "Quả _", "t", "ao", SAC, "th", "au", [HOI, HUYEN]],
  ["🍐", "Quả _", "l", "ê", NGANG, "n", "e", [HOI, HUYEN]],
  ["🍉", "Quả _ hấu", "d", "ưa", NGANG, "đ", "ua", [SAC, HUYEN]],
  ["🥚", "Quả _", "tr", "ưng", SAC, "ch", "âng", [HUYEN, NGANG]],
  ["🎂", "_ sinh nhật", "b", "anh", SAC, "đ", "an", [NGANG, HUYEN]],
  ["🥛", "Cốc _", "s", "ưa", NGA, "x", "ưi", [HOI, NGANG]],
  ["⭐", "Ngôi _", "s", "ao", NGANG, "x", "au", [SAC, HUYEN]],
  ["🌙", "Mặt _", "tr", "ăng", NGANG, "ch", "ăn", [SAC, HUYEN]],
  ["🌧️", "Trời đổ _", "m", "ưa", NGANG, "n", "ua", [SAC, HUYEN]],
  ["🚗", "Chiếc _", "x", "e", NGANG, "s", "ê", [SAC, HUYEN]],
  ["🏠", "Ngôi _", "nh", "a", HUYEN, "n", "e", [NGANG, HOI]],
  ["🍁", "Chiếc _", "l", "a", SAC, "n", "o", [NGANG, HUYEN]],
  ["🌸", "Bông _", "h", "oa", NGANG, "kh", "ao", [SAC, HUYEN]],
  ["🐘", "Con _", "v", "oi", NGANG, "d", "ôi", [SAC, HOI]],
  ["🐒", "Con _", "kh", "i", HOI, "h", "e", [NGANG, HUYEN]],
  ["🐻", "Con _", "g", "âu", SAC, "gh", "ao", [NGANG, HUYEN]],
  ["🐢", "Con _", "r", "ua", HUYEN, "d", "ưa", [NGANG, SAC]],
  ["🐐", "Con _", "d", "ê", NGANG, "r", "e", [SAC, HUYEN]],
  ["🚩", "Lá _", "c", "ơ", HUYEN, "k", "ô", [NGANG, SAC]],
  ["💡", "Bóng _", "đ", "en", HUYEN, "d", "em", [NGANG, SAC]],
  ["🌳", "Cái _", "c", "ây", NGANG, "k", "ay", [SAC, HUYEN]],
  ["👂", "Cái _", "t", "ai", NGANG, "th", "ay", [HUYEN, SAC]],
  ["📚", "Quyển _", "s", "ach", SAC, "x", "at", [NANG]],
  ["🎸", "Cây _", "đ", "an", HUYEN, "d", "ang", [NGANG, SAC]],
  ["🥁", "Cái _", "tr", "ông", SAC, "ch", "ong", [NGANG, HUYEN]],
  ["🦆", "Con _", "v", "it", NANG, "d", "ich", [SAC]],
  ["🍄", "Cây _", "n", "âm", SAC, "l", "ăm", [NGANG, HUYEN]],
  ["🔔", "Cái _", "ch", "uông", NGANG, "tr", "uôn", [SAC]],
  ["📝", "Bé _ bài", "gh", "i", NGANG, "g", "e", [HUYEN, SAC]],
];

// ---- Lớp 1: chọn cách viết c/k, g/gh, ng/ngh. Hai chỗ trống trong một cụm từ. [hình, cụm có "_", đúng thứ tự, mảnh nhiễu]
const LUAT = [
  ["🐟", "_á _iếm", ["c", "k"], ["kh", "ch"], "cá kiếm"],
  ["🐔", "_à _áy", ["g", "g"], ["gh", "kh"], "gà gáy"],
  ["🍬", "cái _ẹo _am", ["k", "c"], ["qu", "kh"], "cái kẹo cam"],
  ["ghe", "_ế _ỗ", ["gh", "g"], ["ng", "ngh"], "ghế gỗ"],
  ["😴", "bé _ủ _on", ["ng", "ng"], ["ngh", "nh"], "bé ngủ ngon"],
  ["👂", "_e _ỗng kêu", ["ngh", "ng"], ["nh", "g"], "nghe ngỗng kêu"],
  ["🌳", "_ây _ao", ["c", "c"], ["k", "ch"], "cây cao"],
  ["✂️", "_ái _éo", ["c", "k"], ["ch", "kh"], "cái kéo"],
  ["👓", "cái _ính _ũ", ["k", "c"], ["kh", "g"], "cái kính cũ"],
  ["🦀", "con _ua có _àng", ["c", "c"], ["k", "qu"], "con cua có càng"],
  ["🐴", "_ựa _ỉ trưa", ["ng", "ngh"], ["nh", "g"], "ngựa nghỉ trưa"],
  ["📝", "_i bài _ọn gàng", ["gh", "g"], ["ng", "ngh"], "ghi bài gọn gàng"],
  ["🐻", "_ấu bê _ế", ["g", "gh"], ["ng", "ngh"], "gấu bê ghế"],
  ["🌽", "bắp _ô _ọt", ["ng", "ng"], ["ngh", "nh"], "bắp ngô ngọt"],
  ["🐃", "_é ăn _ọn cỏ", ["ngh", "ng"], ["nh", "kh"], "nghé ăn ngọn cỏ"],
  ["🚩", "_éo lá _ờ", ["k", "c"], ["kh", "qu"], "kéo lá cờ"],
  ["🏠", "_õ nhỏ, nhà _ói", ["ng", "ng"], ["ngh", "gh"], "ngõ nhỏ, nhà ngói"],
  ["🌲", "bó _ủi, đống _ỗ", ["c", "g"], ["k", "gh"], "bó củi, đống gỗ"],
  ["🐜", "đàn _iến tha _ạo", ["k", "g"], ["c", "gh"], "đàn kiến tha gạo"],
  ["🍚", "bà _ói _ạo nếp", ["g", "g"], ["gh", "k"], "bà gói gạo nếp"],
  ["🤝", "_ề vai, _oác tay", ["k", "kh"], ["c", "g"], "kề vai, khoác tay"],
  ["🐸", "_on cóc _êu to", ["c", "k"], ["kh", "g"], "con cóc kêu to"],
  ["🌉", "đi qua _ầu, _é vào chợ", ["c", "gh"], ["k", "g"], "đi qua cầu, ghé vào chợ"],
  ["🍲", "bát _anh _ẹ", ["c", "gh"], ["k", "g"], "bát canh ghẹ"],
];

// ---- Lớp 2: ngắt chuỗi chữ thành hai câu, "|" là chỗ ngắt đúng.
const HAICAU = [
  "trời mưa to | em mặc áo mưa", "mẹ nấu cơm | bố rửa rau", "con mèo ngủ say | con chó chạy chơi",
  "em quét sân | chị gấp quần áo", "chim hót líu lo | hoa nở đỏ rực", "bà kể chuyện | cháu ngồi nghe",
  "trống trường vang lên | chúng em vào lớp", "ông tưới cây | em nhổ cỏ", "gió thổi mạnh | lá rụng đầy sân",
  "cô giáo giảng bài | cả lớp chăm chú nghe", "mặt trời lên cao | sương tan dần", "đàn gà nhặt thóc | mấy chú vịt xuống ao",
  "em học bài rất chăm | mẹ khen em ngoan", "hôm nay trời nắng | cả nhà đi dạo", "chú thỏ gặm cà rốt | chú sóc nhặt hạt dẻ",
  "xe buýt dừng lại | mọi người xuống xe", "anh đá bóng | em nhảy dây", "đèn xanh bật sáng | xe cộ đi tiếp",
  "quả cam chín vàng | quả ớt đỏ tươi", "cá bơi dưới nước | chim bay trên trời", "lớp em trồng cây | cây lớn rất nhanh",
  "con trâu gặm cỏ | đàn cò bay qua", "mùa hè đến | ve kêu râm ran", "em dậy sớm | em tập thể dục",
  "chú mèo leo lên cây | chú chó đứng sủa", "bé rửa tay sạch | bé ngồi vào bàn ăn",
];

// ---- Lớp 2: từ chỉ sự vật dính với từ chỉ đặc điểm. Mỗi nhóm ba cặp, không cặp nào dính chéo được.
const DACDIEM = [
  [["🌶️", "ớt", "cay"], ["🍋", "chanh", "chua"], ["🍬", "kẹo", "ngọt"]],
  [["🔥", "lửa", "nóng"], ["❄️", "băng tuyết", "lạnh"], ["🍋", "chanh", "chua"]],
  [["🐘", "voi", "to lớn"], ["🐜", "kiến", "nhỏ xíu"], ["🔥", "lửa", "nóng"]],
  [["🐢", "rùa", "chậm chạp"], ["🌶️", "ớt", "cay"], ["☁️", "mây", "trắng xoá"]],
  [["🌙", "trăng rằm", "tròn"], ["🦒", "cổ hươu cao cổ", "dài"], ["🍯", "mật ong", "ngọt"]],
  [["🧱", "viên gạch", "cứng"], ["🧸", "gấu bông", "mềm"], ["🍋", "chanh", "chua"]],
  [["🍌", "chuối chín", "vàng"], ["🍅", "cà chua chín", "đỏ"], ["🥬", "rau cải", "xanh"]],
  [["🎈", "bóng bay", "nhẹ"], ["🚚", "xe tải", "nặng"], ["🧂", "muối", "mặn"]],
  [["🧂", "muối", "mặn"], ["🍯", "mật ong", "ngọt"], ["❄️", "băng tuyết", "lạnh"]],
  [["🌊", "biển", "rộng mênh mông"], ["⛰️", "núi", "cao vút"], ["🐜", "kiến", "nhỏ xíu"]],
  [["🌃", "ban đêm", "tối"], ["🌞", "ban ngày", "sáng"], ["🌶️", "ớt", "cay"]],
  [["🚀", "tên lửa", "rất nhanh"], ["🐌", "ốc sên", "rất chậm"], ["🧂", "muối", "mặn"]],
];

// ---- Lớp 3: cặp trái nghĩa và cặp cùng nghĩa. Trong một bài chỉ lấy mỗi nhóm một cặp để không dính chéo.
const TRAINGHIA = {
  co: [["to", "nhỏ"], ["cao", "thấp"], ["dài", "ngắn"], ["rộng", "hẹp"], ["dày", "mỏng"], ["béo", "gầy"]],
  troi: [["ngày", "đêm"], ["sáng", "tối"], ["đen", "trắng"]],
  nhanh: [["nhanh", "chậm"]],
  cho: [["trên", "dưới"], ["trong", "ngoài"], ["trước", "sau"], ["lên", "xuống"], ["ra", "vào"], ["xa", "gần"]],
  long: [["vui", "buồn"], ["khóc", "cười"], ["yêu", "ghét"]],
  tuoi: [["già", "trẻ"], ["cũ", "mới"]],
  viec: [["mở", "đóng"], ["mua", "bán"], ["thắng", "thua"], ["hỏi", "đáp"], ["nhớ", "quên"]],
  chat: [["cứng", "mềm"], ["khô", "ướt"], ["nóng", "lạnh"], ["sạch", "bẩn"], ["đầy", "vơi"]],
  nguoi: [["chăm chỉ", "lười biếng"], ["khoẻ", "yếu"], ["dũng cảm", "nhút nhát"]],
  can: [["nặng", "nhẹ"]], dung: [["đúng", "sai"]], bung: [["đói", "no"]], dong: [["đông đúc", "vắng vẻ"]],
};
const CUNGNGHIA = {
  hoc: [["học sinh", "học trò"]], cham: [["chăm chỉ", "siêng năng"]], dep: [["đẹp", "xinh"]], be: [["nhỏ", "bé"], ["trẻ em", "thiếu nhi"]],
  tau: [["tàu hoả", "xe lửa"]], bay: [["máy bay", "phi cơ"]], me: [["mẹ", "má"]], lon: [["lợn", "heo"]], ngo: [["ngô", "bắp"]],
  mau: [["nhanh", "mau"]], gan: [["dũng cảm", "gan dạ"]], im: [["im lặng", "yên lặng"]], giup: [["giúp đỡ", "hỗ trợ"]],
  nuoc: [["đất nước", "non sông"]], bat: [["to", "lớn"]], thia: [["thìa", "muỗng"]],
  lac: [["lạc", "đậu phộng"]], dua: [["quả dứa", "trái thơm"]], mu: [["ô", "dù"]], bao: [["bảo vệ", "giữ gìn"]],
  vui: [["vui mừng", "phấn khởi"]], rong: [["mênh mông", "bao la"]], hien: [["hiền lành", "hiền hậu"]], coi: [["xem", "coi"]],
  chet: [["ngăn nắp", "gọn gàng"]], bo: [["bố", "cha"]], nha: [["nhà thơ", "thi sĩ"]],
};

// ---- Lớp 3: gắn dấu cuối câu. Câu cảm nào cũng có Ôi, Chà, A... nên không lẫn với câu kể.
const DAUCAU = {
  ".": ["Em đang tưới cây", "Bà em trồng nhiều rau", "Lớp em có ba mươi bạn", "Con mèo nằm trên ghế", "Sáng nay trời có sương", "Bố em sửa xe đạp", "Nhà em ở gần trường", "Chị em học lớp Năm", "Chúng em chơi ở sân trường", "Mẹ mua một bó hoa", "Tuần này em trực nhật", "Con thuyền trôi trên sông"],
  "?": ["Bạn tên là gì", "Mấy giờ rồi", "Vì sao lá rụng", "Ai trồng cây này", "Em thích môn nào", "Khi nào mình đi chơi", "Nhà bạn ở đâu", "Quyển sách này của ai", "Bạn đã ăn sáng chưa", "Con voi ăn gì", "Bao giờ đến Tết", "Vì sao em khóc"],
  "!": ["Ôi, bông hoa đẹp quá", "A, mẹ về rồi", "Chà, bánh thơm quá", "Ôi, con thỏ dễ thương quá", "Ồ, cầu vồng rực rỡ quá", "Chao ôi, biển rộng quá", "A, tuyết rơi rồi", "Ôi, em bé cười xinh quá", "Chà, bạn chạy nhanh thật", "Ôi, trời lạnh quá", "Ồ, bức tranh đẹp quá", "A, đội mình thắng rồi"],
};

// ---- Lớp 4: ngắt giữa chủ ngữ và vị ngữ.
const CHUVI = [
  "Chú mèo nhỏ | đang ngủ trên ghế", "Mẹ em | là bác sĩ", "Đàn cò trắng | đang bay về tổ", "Bạn Lan lớp em | hát rất hay",
  "Những bông hồng | đã nở đỏ rực", "Cô giáo chủ nhiệm | rất vui tính", "Ông nội | đang đọc báo", "Chiếc cặp mới của em | có màu xanh",
  "Các bác nông dân | đang gặt lúa", "Tiếng trống trường | vang lên giòn giã", "Hà Nội | là thủ đô của Việt Nam", "Chú bộ đội | đang canh gác ngoài đảo",
  "Quyển truyện này | rất hay", "Em bé nhà cô Hoa | đã biết đi", "Mấy chú chim non | đang tập bay", "Món canh chua bà nấu | rất ngon",
  "Cây bàng trước sân trường | đã thay lá", "Anh trai tôi | sẽ thi bơi vào chủ nhật", "Lớp chúng em | vừa trồng mười cây xanh", "Con đường làng | rất sạch đẹp",
  "Chú chó của bạn Minh | biết bắt tay", "Nước biển | có vị mặn", "Chị gái em | thích chơi đàn", "Cả khu vườn | đang ngập nắng",
  "Hai anh em Nam | đang thả diều", "Bầu trời quê em | có rất nhiều sao",
];
// ---- Lớp 4: danh từ, động từ, tính từ.
const TULOAI = {
  "Danh từ": ["bàn", "học sinh", "mèo", "bác sĩ", "sông", "sách", "nhà", "bút", "bầu trời", "xe đạp", "cánh đồng", "hoa"],
  "Động từ": ["chạy", "hát", "bơi", "viết", "nhảy", "ngủ", "trồng", "đọc", "nấu", "bay", "vẽ", "leo trèo"],
  "Tính từ": ["đẹp", "cao", "xanh biếc", "ngoan", "chăm chỉ", "ngọt", "dài", "hiền lành", "sạch sẽ", "rộng", "vui vẻ", "tròn xoe"],
};

// ---- Lớp 5: cặp kết từ. "_" là chỗ dính. Hai mảnh nhiễu không ghép được thành câu hợp nghĩa.
const KETTU = [
  ["_ trời mưa to _ trận bóng bị hoãn.", "Vì", "nên", ["Tuy", "nhưng"]],
  ["_ trời mưa to _ trận bóng vẫn diễn ra.", "Tuy", "nhưng", ["Vì", "nên"]],
  ["_ em ôn bài kĩ _ em làm bài rất tốt.", "Vì", "nên", ["Tuy", "nhưng"]],
  ["_ nhà ở xa _ Hoa chưa bao giờ đi học muộn.", "Tuy", "nhưng", ["Vì", "nên"]],
  ["_ ngày mai trời nắng _ cả lớp sẽ đi dã ngoại.", "Nếu", "thì", ["Tuy", "nhưng"]],
  ["_ em chăm tập luyện _ em sẽ bơi giỏi.", "Nếu", "thì", ["Tuy", "nhưng"]],
  ["Lan _ học giỏi _ hát hay.", "không những", "mà còn", ["tuy", "nên"]],
  ["_ đường trơn _ mọi người đi rất chậm.", "Vì", "nên", ["Tuy", "nhưng"]],
  ["_ còn nhỏ tuổi _ Nam đã biết nấu cơm.", "Tuy", "nhưng", ["Vì", "nên"]],
  ["_ chúng ta trồng nhiều cây _ không khí sẽ trong lành hơn.", "Nếu", "thì", ["Tuy", "nhưng"]],
  ["Cây tre _ đẹp _ rất có ích.", "không những", "mà còn", ["tuy", "nên"]],
  ["_ bị ốm _ hôm nay Minh nghỉ học.", "Vì", "nên", ["Tuy", "nhưng"]],
  ["_ đã khuya _ mẹ vẫn ngồi vá áo.", "Tuy", "nhưng", ["Vì", "nên"]],
  ["_ cả đội đoàn kết _ đội em sẽ mạnh hơn.", "Nếu", "thì", ["Tuy", "nhưng"]],
  ["Chú chó _ thông minh _ rất trung thành.", "không những", "mà còn", ["tuy", "nên"]],
  ["_ trời lặng gió _ cánh diều không bay lên được.", "Vì", "nên", ["Tuy", "nhưng"]],
  ["_ rùa bò chậm _ rùa đã thắng thỏ.", "Tuy", "nhưng", ["Vì", "nên"]],
  ["_ các em giữ trật tự _ cô sẽ kể chuyện.", "Nếu", "thì", ["Tuy", "nhưng"]],
  ["Bạn Tú _ vẽ đẹp _ đá bóng giỏi.", "không những", "mà còn", ["tuy", "nên"]],
  ["_ quên mang ô _ Bình bị ướt hết áo.", "Vì", "nên", ["Tuy", "nhưng"]],
  ["_ bài toán khó _ em vẫn giải được.", "Tuy", "nhưng", ["Vì", "nên"]],
  ["_ không tưới nước _ cây sẽ héo.", "Nếu", "thì", ["Tuy", "nhưng"]],
  ["Đọc sách _ vui _ giúp em hiểu biết nhiều.", "không những", "mà còn", ["tuy", "nên"]],
  ["_ trời rét đậm _ bà em đốt lò sưởi.", "Vì", "nên", ["Tuy", "nhưng"]],
  ["_ chân bị đau _ cầu thủ ấy vẫn cố chạy.", "Tuy", "nhưng", ["Vì", "nên"]],
  ["_ em thức quá khuya _ sáng mai em sẽ buồn ngủ.", "Nếu", "thì", ["Tuy", "nhưng"]],
];
// ---- Lớp 5: nối hai nửa thành ngữ, tục ngữ.
const THANHNGU = [
  ["Lá lành đùm", "lá rách"], ["Có chí", "thì nên"], ["Ăn quả", "nhớ kẻ trồng cây"], ["Uống nước", "nhớ nguồn"],
  ["Đi một ngày đàng", "học một sàng khôn", ","], ["Gần mực thì đen", "gần đèn thì rạng", ","], ["Tốt gỗ", "hơn tốt nước sơn"], ["Đói cho sạch", "rách cho thơm", ","],
  ["Một con ngựa đau", "cả tàu bỏ cỏ", ","], ["Kính trên", "nhường dưới"], ["Học ăn, học nói", "học gói, học mở", ","], ["Chị ngã", "em nâng"],
  ["Thương người như thể", "thương thân"], ["Có công mài sắt", "có ngày nên kim", ","], ["Kiến tha lâu", "cũng đầy tổ"], ["Máu chảy", "ruột mềm"],
  ["Ở hiền", "gặp lành"], ["Môi hở", "răng lạnh"], ["Cây ngay", "không sợ chết đứng"], ["Nước chảy", "đá mòn"],
  ["Lên thác", "xuống ghềnh"], ["Chân lấm", "tay bùn"], ["Một nắng", "hai sương"], ["Thức khuya", "dậy sớm"],
  ["Nhường cơm", "sẻ áo"], ["Đồng cam", "cộng khổ"], ["Chậm như", "rùa"], ["Đông như", "kiến"],
];
// Nối chéo vẫn nghe xuôi hoặc là dị bản: không cho xuất hiện chung.
const KHONGCHUNG = [["Ăn quả", "Uống nước"], ["Chậm như", "Đông như"], ["Lên thác", "Chân lấm", "Một nắng", "Thức khuya"], ["Có chí", "Có công mài sắt"], ["Kính trên", "Nhường cơm"], ["Lá lành đùm", "Đói cho sạch"], ["Đi một ngày đàng", "Học ăn, học nói"], ["Máu chảy", "Môi hở", "Nước chảy", "Chị ngã"], ["Thương người như thể", "Chậm như", "Đông như"], ["Có chí", "Ở hiền"], ["Kiến tha lâu", "Có công mài sắt", "Nước chảy"]];

// ================= TIẾNG ANH =================
const MAU = { red: ["đỏ", "#e8574e"], blue: ["xanh dương", "#5aa7e8"], green: ["xanh lá", "#6cbf5b"], yellow: ["vàng", "#ffd34d"], pink: ["hồng", "#ff9fc0"], orange: ["cam", "#ff9a3d"], purple: ["tím", "#a983e0"], brown: ["nâu", "#a9744a"] };
const MAUXA = { red: ["blue", "green", "yellow"], blue: ["red", "yellow", "pink", "orange"], green: ["red", "pink", "orange", "purple"], yellow: ["blue", "red", "purple", "pink"], pink: ["green", "blue", "yellow"], orange: ["blue", "green", "purple"], purple: ["yellow", "orange", "green"], brown: ["blue", "green", "pink"] };
const CONVAT = { cat: ["cats", "con mèo"], dog: ["dogs", "con chó"], rabbit: ["rabbits", "con thỏ"], bear: ["bears", "con gấu"], pig: ["pigs", "con lợn"], frog: ["frogs", "con ếch"], elephant: ["elephants", "con voi"], monkey: ["monkeys", "con khỉ"], duck: ["ducks", "con vịt"], penguin: ["penguins", "con chim cánh cụt"], turtle: ["turtles", "con rùa"] };
const SO = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const DOCHOI = [["⚽", "ball", "balls", "quả bóng"], ["🚗", "car", "cars", "ô tô"], ["🤖", "robot", "robots", "rô-bốt"], ["✈️", "plane", "planes", "máy bay"], ["🚲", "bike", "bikes", "xe đạp"], ["🚂", "train", "trains", "tàu hoả"], ["🎈", "balloon", "balloons", "bóng bay"]];
const QUANAO = { hat: "cái mũ", shirt: "cái áo", bag: "cái túi", shoes: "đôi giày" };
const HANHDONG = { // v: nguyên mẫu, ing, tiếng Việt
  sleep: ["sleeping", "ngủ"], swim: ["swimming", "bơi"], fly: ["flying", "bay"], jump: ["jumping", "nhảy"], run: ["running", "chạy"], sing: ["singing", "hát"], eat: ["eating", "ăn"], read: ["reading", "đọc sách"],
};
const LAMDUOC = [["fish", "swim"], ["duck", "swim"], ["penguin", "swim"], ["turtle", "swim"], ["rabbit", "jump"], ["frog", "jump"], ["bird", "fly"], ["duck", "fly"], ["dog", "run"], ["cat", "run"], ["cat", "jump"], ["bird", "sing"], ["rabbit", "run"], ["dog", "swim"], ["monkey", "jump"], ["elephant", "swim"]];
const DODAC = { box: ["cái hộp", ["in", "on", "under"]], table: ["cái bàn", ["on", "under"]], chair: ["cái ghế", ["on", "under"]], bed: ["cái giường", ["on", "under"]] };
const GIOITU = { in: "trong", on: "trên", under: "dưới" };

// ---- Từ và hình. Mỗi bài lấy ba từ khác nhóm nghĩa gần. [hình, từ, nghĩa]
const TUHINH = {
  1: [["🍎", "apple", "quả táo"], ["🍌", "banana", "quả chuối"], ["⚽", "ball", "quả bóng"], ["📕", "book", "quyển sách"], ["🚗", "car", "ô tô"], ["🥚", "egg", "quả trứng"], ["🐟", "fish", "con cá"], ["✋", "hand", "bàn tay"], ["👁️", "eye", "mắt"], ["👂", "ear", "tai"], ["👃", "nose", "mũi"], ["👄", "mouth", "miệng"], ["🏠", "house", "ngôi nhà"], ["🥛", "milk", "sữa"], ["☀️", "sun", "mặt trời"], ["⭐", "star", "ngôi sao"], ["🌳", "tree", "cái cây"], ["🌸", "flower", "bông hoa"], ["🍇", "grapes", "chùm nho"], ["✏️", "pencil", "bút chì"], ["🎒", "bag", "cặp sách"], ["🤖", "robot", "rô-bốt"], ["🐱", "cat", "con mèo"], ["🐶", "dog", "con chó"], ["🎂", "cake", "bánh kem"], ["🔔", "bell", "cái chuông"]],
  2: [["👕", "T-shirt", "áo phông"], ["👗", "dress", "váy liền"], ["👟", "shoe", "chiếc giày"], ["🧢", "cap", "mũ lưỡi trai"], ["🚌", "bus", "xe buýt"], ["🚆", "train", "tàu hoả"], ["🚲", "bike", "xe đạp"], ["✈️", "plane", "máy bay"], ["⛵", "boat", "thuyền"], ["😀", "happy", "vui"], ["😢", "sad", "buồn"], ["😡", "angry", "giận"], ["🥱", "sleepy", "buồn ngủ"], ["🔺", "triangle", "hình tam giác"], ["⚫", "circle", "hình tròn"], ["⬛", "square", "hình vuông"], ["❤️", "heart", "trái tim"], ["🌙", "moon", "mặt trăng"], ["🌧️", "rain", "mưa"], ["☁️", "cloud", "đám mây"], ["⛄", "snowman", "người tuyết"], ["🐵", "monkey", "con khỉ"], ["🐘", "elephant", "con voi"], ["🐸", "frog", "con ếch"], ["🍦", "ice cream", "kem"], ["🍕", "pizza", "bánh pizza"]],
  3: [["🏫", "school", "trường học"], ["⏰", "clock", "đồng hồ"], ["📏", "ruler", "thước kẻ"], ["✂️", "scissors", "cái kéo"], ["🛏️", "bed", "cái giường"], ["🚪", "door", "cửa ra vào"], ["🔑", "key", "chìa khoá"], ["📺", "TV", "ti vi"], ["📱", "phone", "điện thoại"], ["🖊️", "pen", "cái bút"], ["📓", "notebook", "vở"], ["👶", "baby", "em bé"], ["👵", "grandmother", "bà"], ["👴", "grandfather", "ông"], ["👦", "boy", "bạn trai"], ["👧", "girl", "bạn gái"], ["🎸", "guitar", "đàn ghi-ta"], ["📷", "camera", "máy ảnh"], ["🐰", "rabbit", "con thỏ"], ["🐢", "turtle", "con rùa"], ["🚿", "shower", "vòi sen"], ["💻", "computer", "máy tính"], ["🏀", "basketball", "bóng rổ"], ["🎨", "paint", "màu vẽ"]],
  5: [["🍜", "noodles", "mì"], ["🍚", "rice", "cơm"], ["🍞", "bread", "bánh mì"], ["🍔", "burger", "bánh burger"], ["🍵", "tea", "trà"], ["🧀", "cheese", "phô mai"], ["🤒", "fever", "sốt"], ["🤧", "cold", "cảm lạnh"], ["🎆", "fireworks", "pháo hoa"], ["🏮", "lantern", "đèn lồng"], ["🎁", "present", "món quà"], ["🌉", "bridge", "cây cầu"], ["⛰️", "mountain", "ngọn núi"], ["🌋", "volcano", "núi lửa"], ["🚑", "ambulance", "xe cứu thương"], ["🚁", "helicopter", "trực thăng"], ["🚢", "ship", "tàu thuỷ"], ["🚕", "taxi", "xe tắc-xi"], ["🚀", "rocket", "tên lửa"], ["🏝️", "island", "hòn đảo"], ["🏖️", "beach", "bãi biển"], ["🏍️", "motorbike", "xe máy"], ["🍗", "chicken", "thịt gà"], ["🥕", "carrot", "cà rốt"], ["💊", "medicine", "thuốc"], ["🌈", "rainbow", "cầu vồng"]],
};
const GANNHAU = [["shoe", "cap", "T-shirt", "dress"], ["grandmother", "grandfather", "baby", "boy", "girl"], ["fever", "cold", "medicine"], ["ship", "boat"], ["pen", "pencil", "paint"], ["notebook", "book"], ["mountain", "volcano"], ["island", "beach"], ["rain", "cloud"], ["computer", "TV", "phone"], ["bread", "burger"], ["rice", "noodles"], ["ambulance", "taxi", "car"], ["ball", "circle"], ["flower", "tree"]];

// ---- Lớp 4: nghề và nơi làm.
const NGHE = [["💊", "doctor", "hospital", "bác sĩ", "ở bệnh viện"], ["🌾", "farmer", "farm", "nông dân", "ở nông trại"], ["✈️", "pilot", "plane", "phi công", "trên máy bay"], ["🍳", "cook", "kitchen", "đầu bếp", "ở nhà bếp"], ["📚", "teacher", "school", "giáo viên", "ở trường học"], ["🎭", "actor", "theatre", "diễn viên", "ở nhà hát"], ["🏭", "factory worker", "factory", "công nhân nhà máy", "ở nhà máy"], ["⚓", "sailor", "ship", "thuỷ thủ", "trên tàu thuỷ"], ["👮", "police officer", "police station", "cảnh sát", "ở đồn cảnh sát"], ["✉️", "postman", "post office", "người đưa thư", "ở bưu điện"], ["🦁", "zookeeper", "zoo", "người chăm thú", "ở sở thú"], ["⚽", "footballer", "football pitch", "cầu thủ", "ở sân bóng"], ["💼", "office worker", "office", "nhân viên văn phòng", "ở văn phòng"], ["🚒", "firefighter", "fire station", "lính cứu hoả", "ở trạm cứu hoả"]];
// ---- Lớp 4: việc hôm qua. [hình, động từ quá khứ, hai dạng nhiễu, tân ngữ, nghĩa cả câu]
const HOMQUA = [
  ["⚽", "played", ["play", "playing"], "football", "Hôm qua tớ đá bóng."], ["📺", "watched", ["watch", "watching"], "TV", "Hôm qua tớ xem ti vi."],
  ["🍳", "cooked", ["cook", "cooking"], "an egg", "Hôm qua tớ rán một quả trứng."], ["🚲", "rode", ["ride", "riding"], "a bike", "Hôm qua tớ đi xe đạp."],
  ["🍜", "ate", ["eat", "eating"], "noodles", "Hôm qua tớ ăn mì."], ["🥛", "drank", ["drink", "drinking"], "milk", "Hôm qua tớ uống sữa."],
  ["🎨", "painted", ["paint", "painting"], "a picture", "Hôm qua tớ vẽ một bức tranh."], ["🎧", "listened to", ["listen to", "listening to"], "music", "Hôm qua tớ nghe nhạc."],
  ["🌳", "planted", ["plant", "planting"], "a tree", "Hôm qua tớ trồng một cái cây."], ["🏖️", "went to", ["go to", "going to"], "the beach", "Hôm qua tớ đi biển."],
  ["📷", "took", ["take", "taking"], "a photo", "Hôm qua tớ chụp một tấm ảnh."], ["🎂", "made", ["make", "making"], "a cake", "Hôm qua tớ làm một cái bánh."],
  ["✉️", "wrote", ["write", "writing"], "a letter", "Hôm qua tớ viết một lá thư."], ["👒", "bought", ["buy", "buying"], "a hat", "Hôm qua tớ mua một cái mũ."],
  ["🐯", "saw", ["see", "seeing"], "a tiger", "Hôm qua tớ nhìn thấy một con hổ."], ["🎤", "sang", ["sing", "singing"], "a song", "Hôm qua tớ hát một bài hát."],
  ["🎸", "played", ["play", "playing"], "the guitar", "Hôm qua tớ chơi đàn ghi-ta."], ["🎣", "caught", ["catch", "catching"], "a fish", "Hôm qua tớ câu được một con cá."],
  ["🏀", "played", ["play", "playing"], "basketball", "Hôm qua tớ chơi bóng rổ."], ["🚌", "took", ["take", "taking"], "a bus", "Hôm qua tớ đi xe buýt."],
  ["🍦", "ate", ["eat", "eating"], "ice cream", "Hôm qua tớ ăn kem."], ["🐶", "walked", ["walk", "walking"], "the dog", "Hôm qua tớ dắt chó đi dạo."],
  ["🏠", "cleaned", ["clean", "cleaning"], "the house", "Hôm qua tớ dọn nhà."], ["kite", "flew", ["fly", "flying"], "a kite", "Hôm qua tớ thả diều."],
];
// Tân ngữ nhiễu mà đứng với hình vẫn đúng thì không cho ra chung.
const KHONGLAN = { "a photo": ["a picture"], music: ["a song", "the guitar"], "the guitar": ["music", "a song"], TV: ["football", "basketball", "a tiger", "music", "a song", "the dog", "a fish"], "a picture": ["a tree", "the beach", "a bike", "a cake", "a letter", "a hat", "a tiger", "a fish", "a bus", "the dog", "the house", "a kite", "an egg", "the guitar", "noodles", "ice cream", "a photo"], "a song": ["music"], "a cake": ["noodles", "ice cream", "an egg", "a hat", "a kite"], "a tiger": ["the dog", "a fish", "a bus"], "a hat": ["ice cream", "milk", "a cake"], "the beach": [] };
// ---- Lớp 5: sẽ đi đâu bằng gì.
const NOIDEN = [["🏖️", "beach", "bãi biển"], ["⛰️", "mountains", "vùng núi"], ["🏙️", "city", "thành phố"], ["🏥", "hospital", "bệnh viện"], ["🛒", "supermarket", "siêu thị"], ["🦁", "zoo", "sở thú"], ["🏟️", "stadium", "sân vận động"], ["🌾", "farm", "nông trại"]];
const PHUONGTIEN = [["🚌", "bus", "xe buýt"], ["🚆", "train", "tàu hoả"], ["🚗", "car", "ô tô"], ["🚲", "bike", "xe đạp"], ["🚕", "taxi", "xe tắc-xi"], ["🏍️", "motorbike", "xe máy"]];

const BAI = { NGANG, SAC, HUYEN, HOI, NGA, NANG, TIENG, LUAT, HAICAU, DACDIEM, TRAINGHIA, CUNGNGHIA, DAUCAU, CHUVI, TULOAI, KETTU, THANHNGU, KHONGCHUNG, MAU, MAUXA, CONVAT, SO, DOCHOI, QUANAO, HANHDONG, LAMDUOC, DODAC, GIOITU, TUHINH, GANNHAU, NGHE, HOMQUA, KHONGLAN, NOIDEN, PHUONGTIEN };
if (typeof module !== "undefined" && module.exports) module.exports = BAI; else root.BotDeoBai = BAI;
})(typeof window !== "undefined" ? window : globalThis);

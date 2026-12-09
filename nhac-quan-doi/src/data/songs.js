function parseDurationToSeconds(durationStr) {
  if (!durationStr || typeof durationStr !== 'string') return 210;
  const parts = durationStr.split(':').map(Number);
  if (parts.length === 2 && !parts.some(Number.isNaN)) {
    return Math.max(30, parts[0] * 60 + parts[1]);
  }
  return 210;
}

function buildTimedLyrics(lyricsText, durationStr) {
  if (!lyricsText) return [];
  const lines = lyricsText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (!lines.length) return [];

  const totalSec = parseDurationToSeconds(durationStr);
  const step = totalSec / lines.length;

  return lines.map((text, index) => ({
    time: Math.round(index * step),
    text,
  }));
}

const rawSongsData = [
  {
    id: "1",
    title: "Quốc Tế Ca",
    artist: "Nhạc P.Degeyter, lời Eugène Potier",
    category: "Quốc tế ca - Hành khúc",
    duration: "03:30",
    cover: "https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=400&q=80",
    audioUrl: "/audio/quoc-te-ca.mp3",
    year: 1871,
    history: "Bài ca chính thức của phong trào công nhân và cộng sản quốc tế, được sử dụng trong các nghi lễ trang trọng của Đảng.",
    meaning: "Thể hiện tinh thần đoàn kết quốc tế vô sản, ý chí đấu tranh kiên cường vì bình đẳng, tự do và tương lai tươi sáng của người lao động.",
    lyrics: `Vùng lên hỡi các nô lệ ở thế gian!
Vùng lên hỡi ai cực khổ bần hàn!
Sục sôi nhiệt huyết trong tim đầy chứa rồi.
Quyết phen này sống chết mà thôi.
Chế độ xưa ta mau phá sạch tan tành
Toàn nô lệ vùng đứng lên đi.
Nay mai cuộc đời của toàn dần khác xưa
Bao nhiêu lợi quyền ắt qua tay mình.

Điệp khúc:
Đấu tranh này là trận cuối cùng
Kết đoàn lại để ngày mai
Lanh-téc-na-xi-on-na-lơ
Sẽ là xã hội tương lai.`
  },
  {
    id: "2",
    title: "Tiến Quân Ca",
    artist: "Văn Cao",
    category: "Quốc ca - Hành khúc",
    duration: "03:45",
    cover: "https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=400&q=80",
    audioUrl: "/audio/quoc-ca.mp3",
    year: 1944,
    history: "Sáng tác cuối năm 1944 tại Hà Nội, gắn liền với cao trào cách mạng giải phóng dân tộc.",
    meaning: "Khẳng định ý chí quật cường, tinh thần đoàn kết cứu quốc và niềm tin vững chắc vào nền độc lập, tự do bền vững của non sông Việt Nam.",
    lyrics: `Đoàn quân Việt Nam đi, chung lòng cứu quốc
Bước chân rộn vang trên đường gập ghềnh xa
Cờ in máu chiến thắng mang hồn nước
Súng ngoài xa chen khúc quân hành ca
Đường vinh quang xây xát quân thu
Thắng gian lao cùng nhau lập chiến khu
Vì nhân dân chiến đấu không ngừng
Tiến mau ra sa trường
Tiến lên... cùng tiến lên...
Nước non Việt Nam ta, vững bền.

Đoàn quân Việt Nam đi, Sao vàng phấp phới
Dắt giống nòi quê hương qua nơi lầm than
Cùng chung sức phấn đấu xây đời mới,
Đứng đều lên gông xích ta đập tan.

Từ bao lâu ta nuốt căm hờn,
Quyết hi sinh đời ta tươi thắm hơn.
Vì nhân dân chiến đấu không ngừng,
Tiến mau ra sa trường,
Tiến lên... cùng tiến lên...
Nước non Việt Nam ta vững bền`
  },
  {
    id: "3",
    title: "Ca Ngợi Hồ Chủ Tịch (Lãnh tụ ca)",
    artist: "Nhạc: Lưu Hữu Phước, lời Lưu Hữu Phước - Nguyễn Đình Thi",
    category: "Lãnh tụ ca",
    duration: "04:05",
    cover: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=400&q=80",
    audioUrl: "/audio/ca-ngoi-ho-chu-tich.mp3",
    year: 1947,
    history: "Ca khúc kinh điển ngợi ca công lao vĩ đại của Chủ tịch Hồ Chí Minh đối với sự nghiệp giải phóng dân tộc.",
    meaning: "Tôn vinh tư tưởng, đạo đức và sự dẫn dắt của Chủ tịch Hồ Chí Minh, khơi dậy lòng biết ơn sâu sắc và niềm tin vào con đường độc lập, hòa bình.",
    lyrics: `1. Sao vàng phấp phới ánh hồng sáng tươi
Toàn Việt Nam đón chào ngày mới
Hồ Chí Minh dắt toàn dân nước ta
Vững bền tranh đấu cho đời chúng ta
Hồ Chí Minh muôn năm!
Giải phóng cho nhân dân
Xây dựng non nước Việt Nam.

2. Tiếng Người tha thiết kêu gọi bốn phương
Cờ vùng lên quân thù gục xuống
Hồ Chí Minh sáng ngời gương đấu tranh
Vững bền đưa chúng ta vượt khó khăn
Hồ Chí Minh muôn năm!
Chỉ lối cho nhân dân
Đến ngày chiến thắng vẻ vang.

3. Muôn lòng sung sướng muôn lời hát ca
Trời Việt Nam hoà bình nở hoa
Hồ Chí Minh muốn toàn dân sướng vui
Vững bền xây đắp nên đời thắm tươi
Hồ Chí Minh muôn năm!
Ngời sáng cho tương lai
Ơn này ghi nhớ nào phai.`
  },
  {
    id: "4",
    title: "Chào Mừng Đảng Cộng Sản Việt Nam",
    artist: "Đỗ Minh",
    category: "Đảng ca",
    duration: "03:50",
    cover: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&q=80",
    audioUrl: "/audio/chao-mung-dang-cong-san-viet-nam.mp3",
    year: 1960,
    history: "Sáng tác chào mừng Đại hội Đại biểu toàn quốc lần thứ III của Đảng.",
    meaning: "Ngợi ca vai trò lãnh đạo của Đảng, sức mạnh đại đoàn kết toàn dân và khát vọng xây dựng cuộc sống ấm no, hòa bình, phát triển.",
    lyrics: `Vừng trời đông, ánh hồng tươi sáng bừng lên,
đàn bồ câu trắng bay về trong nắng mới,
ngàn triệu dân siết tay nhau đứng quanh
Đảng Cộng sản Việt Nam, khối kết đoàn công nông bền vững.

Đời cần lao ấm tình yêu chói niềm tin,
vì ngày mai, ấm no tự do hạnh phúc,
nào cầm tay sát vai nhau súng búa liềm lên đường tranh đấu,
tới hòa bình, nhà máy búa rền, lúa vàng ngập đồng.
Đảng Cộng sản Việt Nam vì nhân dân tiền phong đấu tranh.`
  },
  {
    id: "5",
    title: "Vì Nhân Dân Quên Mình",
    artist: "Doãn Quang Khải",
    category: "Hành khúc truyền thống",
    duration: "03:15",
    cover: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400&q=80",
    audioUrl: "/audio/vi-nhan-dan-quen-minh.mp3",
    year: 1951,
    history: "Sáng tác khi tác giả đang học tập tại Trường Lục quân Trần Quốc Tuấn, trở thành nhạc hiệu của chương trình Phát thanh Quân đội Nhân dân.",
    meaning: "Khắc họa bản chất 'từ nhân dân mà ra, vì nhân dân mà chiến đấu' và lời thề hy sinh, rèn luyện theo gương Bác Hồ của người quân nhân cách mạng.",
    lyrics: `Vì nhân dân quên mình
Vì nhân dân hy sinh
Anh em ơi, vì nhân dân quên mình
Đoàn Vệ quốc chúng ta ở nhân dân mà ra
Được dân mến, được dân tin muôn phần
Thề vì dân suốt đời
Thề tranh đấu không ngừng
Vì đất nước thân yêu mà hy sinh
Thề diệt hết đế quốc kia, giành tự do hòa bình
Đoàn Vệ quốc quên mình vì nhân dân
Thề noi gương Bác Hồ
Người vì dân gian lao
Trong bao năm Người tranh đấu không ngừng
Người chỉ biết có dân, ngày ngày lo sao cho
Toàn dân ấm, toàn dân no, được học hành
Người chỉ vui khi nào
Toàn dân hết đau thương
Người tranh đấu đem tương lai về cho dân
Đoàn Vệ quốc chúng ta là con yêu của Người
Thề noi gương suốt đời vì nhân dân.`
  },
  {
    id: "6",
    title: "Giải Phóng Điện Biên",
    artist: "Đỗ Nhuận",
    category: "Hành khúc lịch sử",
    duration: "03:40",
    cover: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=400&q=80",
    audioUrl: "/audio/giai-phong-dien-bien.mp3",
    year: 1954,
    history: "Sáng tác ngay trên chiến trường Điện Biên Phủ vào ngày chiến thắng lịch sử 7/5/1954.",
    meaning: "Ghi lại niềm tự hào hân hoan trong ngày chiến thắng lịch sử, tôn vinh tinh thần vượt gian khổ, kỷ luật và sức mạnh đoàn kết quân - dân - dân công.",
    lyrics: `Giải phóng Điện Biên bộ đội ta tiến quân trở về giữa mùa này hoa nở miền Tây Bắc tưng bừng vui. Bản mưỡng xưa nương lúa mới trồng kìa đàn em bé giữa đồng nắm tay xòe hoa. Dọc đường chiến thắng ta tiến về đoàn dân công tiền tuyến vẫy chào pháo binh vượt qua. Súng đại bác quấn la ngụy trang từng đàn bươm bướm trắng rỡn la ngụy trang. Xiết bao sướng vui từ ngày lên Tây Bắc đồng bào nao nức mong đòn ta trở về. Giờ chiến thắng ta đã về vui mừng đòn chúng ta tiến về Núi sông bừng lên. Đất nước ta sáng ngời cánh đồng Điện Biên cờ chiến thắng tưng bừng trên trời.

Giải phóng miền Tây bộ đội ta đã mau trưởng thành thắng trận Điện Biên Phủ càng tin quyết tâm ở trên. Đổ mồ hôi phá núi bắc cầu vượt đèo qua suối đắp đường thắng lợi về đây. Phương châm đánh chắc ta tiến lên lực lượng như bao táp quân thù mấy cũng phải tan. Vang lững tiếng súng khi mừng công thỏa lòng ta dâng Bác bấy lâu chờ mong.
Xiết bao sướng vui nhìn đồng quê phơi phới nông dân hăng hái khi chúng ta trở về. Ruộng đất chúng ta đã về vui mừng đón chúng ta tiến về. Chiến sĩ Điện Biên Thế giới đang đón mừng chiến dịch đại thắng lợi góp sức xây dựng hòa bình.

“Núi sông bừng lên Đất nước ta sáng ngời cánh đồng Điện Biên cờ chiến thắng tưng bừng trên trời”.`
  },
  {
    id: "7",
    title: "Tiến Bước Dưới Quân Kỳ",
    artist: "Doãn Nho",
    category: "Hành khúc",
    duration: "03:55",
    cover: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&q=80",
    audioUrl: "/audio/tien-buoc-duoi-quan-ky.mp3",
    year: 1958,
    history: "Sáng tác sau chuyến đi thực tế tại chiến trường Điện Biên Phủ, ngợi ca truyền thống chiến đấu của Quân đội Nhân dân Việt Nam.",
    meaning: "Khẳng định niềm tự hào đứng dưới lá cờ Quyết thắng, ý chí giữ vững hòa bình, bảo vệ Tổ quốc và tiếp nối truyền thống anh hùng của quân đội.",
    lyrics: `Vừng đông đã hửng sáng
núi non xanh ngàn trùng xa
Tổ quốc bao la hiền hòa tươi thắm
bóng cờ vờn bay trên cao
muôn trái tim này hòa nhịp
cùng ngàn lời ca
trong sóng lúa lấp lánh
sao bay trên quân kỳ
Nghe rung núi đồi từng bước ta đi
nhắc tới chiến công ngàn năm xưa
Nhìn cờ hồng bay rực rỡ
gương bao anh hùng bừng cháy trong tim
Quên thân mình một niềm tin
trong phong ba tô thắm tươi thêm màu cờ
Giữ vững hòa bình dựng xây tương lai
chân trời mới sáng ngời quân ta đi
Ghi sâu trong lòng từng bước ta đi
Mãi mãi vững tin Đảng tiền phong
Bộ đội của ta đã mạnh lớn
Lớp lớp sóng người vững bước
dưới cờ vinh quang này
là đoàn quân đã chiến thắng
đây ánh quân kỳ chiếu sáng ngời`
  },
  {
    id: "8",
    title: "Bác Đang Cùng Chúng Cháu Hành Quân",
    artist: "Huy Thục",
    category: "Hành khúc",
    duration: "04:20",
    cover: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=400&q=80",
    audioUrl: "/audio/bac-dang-cung-chung-chau-hanh-quan.mp3",
    year: 1969,
    history: "Sáng tác sau khi Chủ tịch Hồ Chí Minh qua đời, tiếp thêm sức mạnh tinh thần cho bộ đội trên đường hành quân vào Nam.",
    meaning: "Biến nỗi đau thương thành hành động cách mạng, hun đúc ý chí quyết chiến, quyết thắng để giải phóng miền Nam và thống nhất đất nước.",
    lyrics: `Đêm nay trên đường hành quân ra mặt trận, trùng trùng đoàn quân tiến bước theo con đường của Bác. Nở ngàn hoa chiến công ta dâng lên Người. Dâng lên tới Đảng cả niềm tin chiếu sáng ngời. Cờ sao quyết thắng lấp lánh soi sáng đường cháu đi. Đi ta đi giải phóng miền Nam khi quê hương nhà vẫn còn bóng quân xâm lược, thì ta còn chiến đấu quét sạch nó đi. Lời Bác thúc giục chúng ta, chiến đấu cho quê nhà Nam Bắc hòa lời ca.

Năm xưa Bác cùng đoàn con đi chiến dịch, núi rừng vẫn nhớ, suối vẫn trong in hình bóng Bác. Cả đoàn quân tiến theo Người như thác đổ. Điện Biên năm nào vọng lời Bác giữa chiến hào. Toàn quân hôm nay vẫn phất cao cờ đỏ Bác trao. Đi ta đi giải phóng miền Nam khi quê hương nhà vẫn còn bóng quân xâm lược, thì ta còn chiến đấu quét sạch nó đi. Lời Bác vang lệnh tiến công. Bác kính yêu đang cùng chúng cháu hành quân.

Hôm nay Bác gọi cả non sông đáp lời. Giương lê xốc tới quyết tiến lên ta giành chiến thắng. Đường hành quân dốc núi cao bao vực thẳm. Gian nan đâu bằng lòng hờn căm cao ngút trời. Miền Nam ta ơi, hãy phất cao cờ đỏ thắm tươi. Ta xông lên giải phóng thành đô, phá hết bót đồn, quét sạch bóng quân xâm lược. Vì độc lập tự do quyết giành ấm no, giành lấy những mùa xuân. Bác kính yêu đang cùng chúng cháu hành quân.`
  },
  {
    id: "9",
    title: "Thanh Niên Làm Theo Lời Bác",
    artist: "Hoàng Hòa",
    category: "Đoàn ca - Hành khúc",
    duration: "03:10",
    cover: "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=400&q=80",
    audioUrl: "/audio/thanh-nien-lam-theo-loi-bac.mp3",
    year: 1953,
    history: "Bài ca chính thức của Đoàn Thanh niên Cộng sản Hồ Chí Minh, phổ nhạc từ lời thơ của Bác Hồ tặng thanh niên xung phong.",
    meaning: "Cổ vũ tinh thần xung kích, dám nghĩ dám làm, vượt qua mọi khó khăn thử thách của tuổi trẻ để dựng xây và bảo vệ Tổ quốc.",
    lyrics: `Kết liên lại thanh niên chúng ta cùng nhau đi lên
Giơ nắm tay thề, gìn giữ hoà bình độc lập tự do
Kết liên lại thanh niên chúng ta cùng quyết tiến bước
Đánh tan quân thù xây đắp cuộc đời hạnh phúc ấm no.

Đi lên thanh niên chớ ngại ngần chi
Đi lên thanh niên làm theo lời Bác
“không có việc gì khó, chỉ sợ lòng không bền
Đào núi và lấp biển, quyết chí ắt làm nên.`
  },
  {
    id: "10",
    title: "Hát Mãi Khúc Quân Hành",
    artist: "Diệp Minh Tuyền",
    category: "Hành khúc",
    duration: "04:12",
    cover: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&q=80",
    audioUrl: "/audio/hat-mai-khuc-quan-hanh.mp3",
    year: 1984,
    history: "Sáng tác nhân dịp kỷ niệm 40 năm ngày thành lập Quân đội Nhân dân Việt Nam.",
    meaning: "Tôn vinh vẻ đẹp người lính gắn bó máu thịt với quê hương, đất nước, luôn vững vàng tay súng nơi biên cương, hải đảo.",
    lyrics: `Đời mình là một khúc quân hành
Đời mình là bài ca chiến sỹ
Ta ca vang, triền miên qua tháng ngày
Lượn bay trên núi rừng,
biên cương đến nơi đảo xa...

ĐK: Mãi mãi lòng chúng ta
Ca bài ca người lính
Mãi mãi lòng chúng ta
Vẫn hát khúc quân hành ca...
Dù rằng đời ta thích hoa hồng
Kẻ thù buộc ta ôm cây súng
Ta yêu sao làng quê non nước mình
Tình quê hương vút thành
thanh âm khúc quân hành ca...`
  },
  {
    id: "11",
    title: "Như Có Bác Hồ Trong Ngày Vui Đại Thắng",
    artist: "Phạm Tuyên",
    category: "Ca khúc cách mạng",
    duration: "03:35",
    cover: "https://images.unsplash.com/photo-1499415479124-43c32433a620?w=400&q=80",
    audioUrl: "/audio/nhu-co-bac-trong-ngay-dai-thang.mp3",
    year: 1975,
    history: "Sáng tác đêm 28/4/1975 và thu thanh phát sóng ngay chiều 30/4/1975 mừng ngày giải phóng miền Nam, thống nhất đất nước.",
    meaning: "Kết tinh niềm vui vỡ òa ngày non sông thu về một mối, khẳng định thắng lợi của hành trình đấu tranh vì độc lập, thống nhất của dân tộc.",
    lyrics: `Như có Bác Hồ trong ngày vui đại thắng
Lời bác nay đã giành chiến thắng huy hoàng
30 năm đấu tranh giành toàn vẹn non sông
30 năm dân chủ cộng hòa kháng chiến thành công
Việt Nam Hồ Chí Minh
Việt Nam Hồ Chí Minh
Việt Nam Hồ Chí Minh
Việt Nam Hồ Chí Minh`
  },
  {
    id: "12",
    title: "Trái Tim Người Chiến Sĩ",
    artist: "Trần Viết Được",
    category: "Ca khúc truyền thống",
    duration: "04:00",
    cover: "https://images.unsplash.com/photo-1487180144351-b8472da7d491?w=400&q=80",
    audioUrl: "/audio/trai-tim-chien-si.mp3",
    year: 1978,
    history: "Khắc họa tâm hồn lạc quan, yêu đời và tình cảm hậu phương của người lính nơi biên giới.",
    meaning: "Ngợi ca vẻ đẹp nhân ái, thủy chung và lòng dũng cảm của người chiến sĩ: yêu tha thiết quê hương, son sắt nghĩa tình đồng đội.",
    lyrics: `1. Là người chiến sĩ nhiệm vụ, đẹp biết bao.
Gìn giữ quê hương, gian khổ coi thường vì nhân dân chiến đấu
Là người chiến sĩ nhiệm vụ đẹp biết bao
Lời Bác đinh ninh vì nước quên mình giành chiến thắng vinh quang
Nêu cao truyền thống thời Trần Đinh xưa nay cháu Bác Hồ
Đảng cho anh một trái tim một trái tim biết yêu tha thiết đất nước quê hương
Một trái tim biết căm thù quân xâm lược một trái tim rực lửa anh hùng.

2. Cuộc đời chiến sĩ giản dị thật đáng yêu
Một chiếc bao lô, một khẩu súng trường một ngôi sao trên mũ
Cuộc đời chiến sĩ giản dị thật đáng yêu
Một túi lương khô, một tấm vải dù, một đôi dép cao su
Nhưng anh đẹp lắm, đẹp hồn nhiên như chân lý cuộc đời.
Vì anh có, một trái tim một trái tim biết yêu tha thiết đất nước quê hương
Một trái tim biết căm thù quân xâm lược một trái tim rực lửa anh hùng.

3. Vì người chiến sĩ dệt đẹp nhiều ước mơ
và trái tim anh mang nặng nghĩa tình của quê hương yêu dấu
Vì người chiến sĩ dệt đẹp nhiều ước mơ
và trái tim anh mang trái tim người mà anh nhớ anh thương
Ôi sao đời lính! vượt đường xa anh có trái tim hồng
Người chiến sĩ một trái tim một trái tim biết yêu tha thiết đất nước quê hương
Một trái tim biết căm thù quân xâm lược một trái tim rực lửa anh hùng
Có gì đẹp bằng trái tim đẹp bằng trái tim người chiến sĩ
Có gì đẹp bằng trái tim đẹp bằng trái tim người chiến sĩiii Việt Nammm.`
  },
  {
    id: "13",
    title: "Cuộc Đời Vẫn Đẹp Sao",
    artist: "Nhạc: Phan Huỳnh Điểu, thơ: Bùi Minh Quốc",
    category: "Ca khúc cách mạng",
    duration: "04:15",
    cover: "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=400&q=80",
    audioUrl: "/audio/cuoc-doi-van-dep-sao.mp3",
    year: 1971,
    history: "Sáng tác tại chiến trường khu V trong những năm kháng chiến chống Mỹ ác liệt, thể hiện tinh thần lạc quan cách mạng.",
    meaning: "Lan tỏa niềm tin yêu cuộc sống, sự lạc quan và tình đồng chí, tình yêu thương bền bỉ ngay giữa khói lửa chiến tranh.",
    lyrics: `Cuộc đời vẫn đẹp sao
Tình yêu vẫn đẹp sao
Dù đạn bom man rợ thét gào
Dù thân thể thiên nhiên mang đầy thương tích
Dù xa cách hai ngả đường chiến dịch
Ta vẫn còn chung nhau một ánh trăng ngần.
Một tiếng chim ngân, một làn gió biển
Một sớm mai xuân trước căn hầm dã chiến
Thấy trời xanh xao xuyến ở trên đầu
Ta vẫn thầm hái hoa tặng nhau.
Ôi trái tim Việt Nam như mặt trời trước ngực
Giữa thế kỷ hai mươi cháy rực
Sáng ngàn năm.. ngàn năm...`
  },
  {
    id: "14",
    title: "Ước Mơ Người Chiến Sĩ",
    artist: "Lưu Hà An",
    category: "Ca khúc quân đội hiện đại",
    duration: "04:30",
    cover: "https://images.unsplash.com/photo-1460723237483-7a6dc9d0b212?w=400&q=80",
    audioUrl: "/audio/uoc-mo-chien-si.mp3",
    year: 2012,
    history: "Tác phẩm tiêu biểu phản ánh khát vọng cống hiến, bảo vệ Tổ quốc của thế hệ quân nhân trẻ thời bình.",
    meaning: "Thể hiện nét trẻ trung, giàu ước mơ, gắn bó đồng đội và tinh thần trách nhiệm cống hiến vì bình yên đất nước của thế hệ trẻ hôm nay.",
    lyrics: `Nào cùng nhau ta hát vì lên chúng ta là chiến sĩ
Nào cùng nhau ta hát vì lên chúng ta yêu cuộc đời

Bạn hãy vui cùng những người lính trẻ
Rất yêu đời và luôn mơ ước
Ước mơ được giữ trong tim mình
Những tháng năm đồng đội bên nhau

Đời lính có khi thật nhớ nhà
Nhờ gió đem lời yêu thương
Gửi tới nơi quê nhà
Nơi có những vì sao đợi mong

Đời lính có cây đàn tâm tình
Hòa tiếng khi lòng buồn vui
Đàn theo ta đi khắp nơi
Theo bước chân hành quân suốt cuộc đời

Nào cùng nhau ta hát lên vì chúng ta là chiến sĩ
Nào cùng nhau ta hát lên vì chúng ta yêu cuộc đời.`
  },
  {
    id: "15",
    title: "Tổ Quốc Trong Tim",
    artist: "Trần Quốc Đạt",
    category: "Ca khúc quê hương - đất nước",
    duration: "04:18",
    cover: "https://images.unsplash.com/photo-1524678606370-a47ad25cb82a?w=400&q=80",
    audioUrl: "/audio/to-quoc-trong-tim.mp3",
    year: 2015,
    history: "Ca ngợi tình yêu quê hương biển đảo và trách nhiệm gìn giữ chủ quyền thiêng liêng của người chiến sĩ.",
    meaning: "Khẳng định tình yêu Tổ quốc khắc sâu trong trái tim người lính và ý chí kiên định bảo vệ chủ quyền biển đảo, non sông.",
    lyrics: `Ừm ơ….Ngàn trùng sóng, bạt ngàn trùng khơi xa, thềm lục địa của cha ông để lại. Trập trùng núi, ghềnh gập ghềnh sông, mẹ Việt Nam ta yêu dấu. Chúng con đi với tự hào truyền thống, nòi giống rồng tiên, người lính của Bác Hồ. Việt Nam ơi, Tổ quốc kính yêu khắc trong tim trên đường hành quân.

Ừm a… Quyết giữ vững độc lập, quyết giữ vững biển trời của cha ông ngàn năm. Quyết giữ vững chủ quyền, quyết giữ vững biển đảo, Việt Nam ơi Việt Nam. Giữ vững hòa bình, đất nước giàu mạnh vì tương lai Tổ quốc. Súng chắc không sờn lòng, trái tim dâng mẹ hiền, Việt Nam ơi Việt Nam.

Ừm ơ….Trùng trùng bước, trùng trùng đoàn quân đi vì độc lập tự do ta không sờn lòng. Lời của Bác vọng về từ năm xưa, mẹ Việt Nam ta yêu dấu. Chúng con đi với tự hào truyền thống, nòi giống rồng tiên, người lính của Bác Hồ. Việt Nam ơi, Tổ quốc kính yêu khắc trong tim trên đường hành quân.

Ừm ơ….Quyết giữ vững độc lập, quyết giữ vững biển trời của cha ông ngàn năm. Quyết giữ vững lời thề, chiến đấu dâng mẹ hiền, Việt Nam ơi Việt Nam. Chiến đấu cho hòa bình, chiến đấu cho giàu mạnh vì tương lai Tổ quốc. Súng chắc không sờn lòng, trái tim dâng mẹ hiền, Việt Nam ơi Việt Nam. Súng chắc không sờn lòng, trái tim dâng mẹ hiền, Việt Nam ơi Việt Nam. Súng chắc không sờn lòng, trái tim dâng mẹ hiền, Việt Nam vinh quang.`
  }
];

export const songsData = rawSongsData.map((song) => ({
  ...song,
  timedLyrics: buildTimedLyrics(song.lyrics, song.duration),
}));
# Thiệp mời tốt nghiệp

Trang thiệp mời tĩnh (HTML + CSS + JS thuần, không build, không framework).
Nội dung thiệp lấy từ `config.yaml`, danh sách khách lấy từ Google Sheet ở `people.url`. Sửa bảng tính rồi tải lại trang để cập nhật khách; trang không còn đọc `people.csv`.

## Chạy

```bat
serve.bat            :: hoặc: python -m http.server 8000
```
Mở http://localhost:8000

> Phải chạy qua web server. Mở thẳng `index.html` bằng `file://` sẽ bị trình duyệt chặn đọc `config.yaml`. Cần kết nối mạng để tải Google Sheet.

## Các đường dẫn

| URL | Hiển thị |
|---|---|
| `/` | Danh sách khách trong Google Sheet, mỗi người 1 link (nút **Copy** để gửi) |
| `/?to=nguyen-van-an` | Thiệp riêng của người đó (slug = tên bỏ dấu, nối bằng `-`) |
| `/?name=Nguyễn%20Văn%20A&role=bạn` | Thiệp cho người không có trong Google Sheet |

## Danh sách khách Google Sheet

Dùng [tab danh sách khách](https://docs.google.com/spreadsheets/d/1qaRxx2pAyjdk5Zq_PI2WFZmjU8GGdZI0nyqLWM2rDe4/edit?gid=1056802679#gid=1056802679). Hàng đầu tiên chứa `name`, `role`; mỗi hàng tiếp theo là một khách. Bảng tính cần cho phép bất kỳ ai có đường liên kết xem. URL xuất CSV của tab được cấu hình tại `people.url` trong `config.yaml`.

```csv
name,role
Nguyễn Văn An,bạn
Trần Thị Bình,chị
```

- `name`: tên hiển thị
- `role`: xưng hô (em / bạn / anh / chị) — ghép theo `invite.line` trong config, mặc định `{role} {name}` → “bạn Nguyễn Văn An”.

## `config.yaml`

Các nhóm chính:

- `person` — tên người tốt nghiệp (in trên vé và phần ký tên)
- `ticket` — chữ lớn trên vé (`title`), mã vé (`serial`), bật/tắt hình trang trí (`show_decor`)
- `event` — ngày giờ, địa điểm, địa chỉ, link bản đồ. `date` (ISO) dùng cho đếm ngược + nút thêm vào lịch; `date_text`, `time_text`, `venue` là chữ in trên vé.
  Bản đồ trong phần **Chỉ đường** lấy từ `campus_map_url` (đang dùng <https://hustmap.com/>); để trống thì quay về bản đồ Google nhúng theo `map_query`.
  Nút **Chỉ đường** ở trên vẫn đi tới `map_url` (Google Maps) vì hustmap chỉ là bản đồ trong trường, không dẫn đường từ nhà tới.
  `parking_bike` là danh sách bãi gửi xe máy, hiện thành các ô dưới bản đồ
- `contact` — điện thoại, email
- `invite` — lời mời (`greeting`, `line`, `note`, `closing`)
- `envelope` — màn vỏ vé mở đầu (`enabled`, `delivery`, `sleeve_note`, `seal`, `hint`)
- `schedule.items` — chương trình buổi lễ (`time`, `text`) + `schedule.note`.
  `schedule.note_warm` là dòng **in đậm màu đỏ** ngay dưới `note` (đang dùng để nhờ khách hạn chế hoa tươi) — bỏ trống là ẩn đi
- `guestbook` — mục lưu bút: chữ trên form + `endpoint` (link Google Apps Script)
- `thanks` — lời cảm ơn cuối trang
- `sections` — bật/tắt từng phần: `countdown`, `directions`, `schedule`, `guestbook`, `thanks`

Đổi dòng nào trong `config.yaml`, tải lại trang là thấy ngay.

## Bố cục khi cuộn xuống

0. **Kiki giao vé + vỏ vé** — vào trang là Kiki bay từ góc dưới trái vào giữa bầu trời mây trôi, tấm vé trong cặp tuột ra và rơi tự do xuống giữa màn hình; cuộn xuống thì nắp vỏ bật ra và tấm thiệp trượt sang phải (`envelope` trong config; bấm dòng gợi ý để bỏ qua)
1. Thiệp (vé mời) + tên khách
2. Đếm ngược tới giờ G
3. Thời gian & địa điểm
4. Chỉ đường + bản đồ Google nhúng (`event.map_query`)
5. Chương trình buổi lễ (`schedule`)
6. Lưu bút — khách viết lời nhắn, đọc lời của người khác (`guestbook`)
7. Lời cảm ơn (`thanks`) + chân trang

Các phần hiện dần khi cuộn tới; tự tắt hiệu ứng nếu máy bật *reduce motion*.

## Chữ xuống dòng trong các đoạn ghi chú

`.sec__note` dùng `text-wrap: balance` để chia đều độ dài các dòng, tránh cảnh vài chữ cuối câu
bị bỏ rơi xuống một dòng riêng. Máy cũ không hỗ trợ thì xuống dòng như bình thường, không vỡ gì.
Bề ngang tối đa là `62ch` (≈558px) — vừa đúng 2 dòng cho hai đoạn ghi chú ở mục Chương trình.

Số dòng thực tế đo được (font 13px):

| Bề ngang màn hình | `schedule.note` | `schedule.note_warm` |
|---|---|---|
| ≥ 540px | 2 dòng | 2 dòng |
| 430px | 2 dòng | 3 dòng |
| 390px | 2 dòng | 3 dòng |
| 360px | 3 dòng | 4 dòng |

`note_warm` dài 150 ký tự; muốn nó gói gọn 2 dòng trên điện thoại 390px thì phải hạ cỡ chữ
xuống ~9.8px (không đọc nổi) **hoặc rút bớt còn khoảng 110 ký tự**. Đây là giới hạn vật lý của
bề ngang màn hình, không phải lỗi CSS.

## Con mèo kéo trang xuống

Cả trang đi theo một ý: **cuộn xuống = con mèo ghim móng vào lề giấy và kéo từng tấm tụt xuống.**

| Chỗ | Cái gì | Nằm ở đâu |
|---|---|---|
| Lề phải màn hình | `.catrail` — con mèo bám cố định, trượt xuống **đúng bằng đoạn vừa cuộn** (0% = đỉnh trang, 100% = cuối trang); vết cào chạy từ mép trên màn hình xuống tận hai bàn chân trước, cuộn càng sâu vết càng dài | `initCatRail()` trong `assets/app.js` đặt biến `--y`, phần nhìn ở mục **CUON XUONG** trong `assets/style.css` |
| Dưới tấm thiệp | `.scroll-cue` — vẫn con mèo ấy, tụt xuống 14px rồi giật lên bám lại theo vòng lặp, vết cào dài ra đúng từng ấy | `@keyframes cue-slip` + `cue-claw` |
| Mọi mục bên dưới | `.reveal` — tấm giấy **rơi xuống** vào chỗ (trước đây là nổi lên) cho khớp với hướng kéo | `.reveal` / `.reveal.is-in` |

- Cuộn càng mạnh thì thân mèo càng bị kéo dài ra (`--pull` / `--squeeze`, JS tính theo vận tốc cuộn); dừng tay 180ms là nó về dáng cũ và đung đưa nhẹ (`cat-cling`).
- Mèo ở lề tự ẩn lúc Kiki còn đang giao thư và lúc trang chưa hề bị cuộn; màn ≤640px thì mèo nhỏ lại sát mép và vết cào mờ hẳn đi cho khỏi cắt ngang chữ.
- *Reduce motion*: mèo vẫn bám theo thanh cuộn (đó chính là cú cuộn của người đọc), chỉ bỏ phần tự động nhún nhảy.
- Vết cào là 6 nét gạch đứt vẽ bằng CSS, xếp từ dưới lên (`background-position: … bottom`) nên đoạn sát chân mèo lúc nào cũng liền mạch — nối thẳng vào mấy nét cào có sẵn trong ảnh.

## Đoạn mở đầu: Kiki giao vé

Kiki bay ngang bầu trời, **tấm vé nằm trong cái cặp cam** của cô; tới giữa màn hình vé tuột khỏi cặp và
**rơi tự do** xuống đúng chỗ, còn Kiki lượn một vòng rồi vút đi. Bật/tắt bằng `envelope.delivery` trong
`config.yaml`. Đường bay + cú rơi nằm ở `assets/delivery.js`, phần nhìn ở mục **KIKI GIAO THƯ** trong
`assets/style.css`.

| Lớp | Hiệu ứng |
|---|---|
| `.scene` | bầu trời nền: nắng ấm nhấp nháy, 4 đám mây trôi nhanh, 9 vệt gió quét ngang màn hình |
| `.bird` | 7 con chim chibi (`image/bird-chibi.svg`) bay ngang ở nhiều lớp xa gần, cánh vỗ ngay trong file SVG |
| `.courier__body` | Kiki nhún lên xuống và nghiêng người trong lúc bay (ảnh `image/kiki.png`, lật ngang cho hướng bay sang phải) |
| `.delivery__wind` | 6 vệt gió đậm bám sát đuôi chổi |
| `.courier__dust` | bụi phép thuật rắc ra từ bó chổi |
| `.delivery__trail` | vệt sao vàng rơi lại dọc đường bay (JS rắc theo vị trí thực của Kiki) |
| `.env.is-landing` | lúc vé chạm đất: vòng sóng + bụi tung lên, ánh sáng lướt qua mặt vé, dấu sáp dập xuống |
| `.delivery__title` | dòng chữ đổi theo chặng (đang trên đường → thả vé → đã đậu xuống), có mờ dần cho đỡ giật |

**Cú rơi** dựng theo trọng lực thật: phương ngang đi đều (quán tính), phương dọc đi theo `t²` nên các mốc
mỗi lúc một xa nhau — vì thế từng chặng trong `fall` đều dùng `easing: 'linear'`, gia tốc nằm ở khoảng cách
giữa các mốc chứ không nằm ở đường cong easing. Chạm đất thì lún một nhịp rồi nảy nhẹ hai lần.

Đoạn bay dài khoảng 4,7 giây (`5600 / 1.2` — sửa số chia trong `assets/delivery.js` là đổi tốc độ bay).
Bấm **Bỏ qua đoạn mở đầu**, cuộn chuột hay đổi kích thước cửa sổ là dừng ngay,
vé về đúng chỗ của nó. Máy bật *reduce motion* thì bỏ hẳn đoạn này.

## Vỏ vé và cách mở

Thứ Kiki thả xuống là **vỏ đựng vé nằm ngang** (`.env`), thiết kế kiểu vé cũ: giấy kraft có vân khắc chéo,
vết ố, viền kép, dải đỏ răng cưa in chữ dọc `envelope.sleeve_note`, hoa văn tròn kiểu guilloché,
logo `image/hust-wordmark.svg` và tên `ticket.title` in nổi ở giữa, dấu sáp đỏ ngay mép nắp.

Cuộn xuống thì:

1. **nắp bên phải bật ra phía người xem** (`rotateY` dương — mở từ trong màn hình hướng ra ngoài),
2. **tấm thiệp trượt sang phải** ra khỏi vỏ, lộ dần tên khách + cuống vé có barcode,
3. nắp dựng thẳng lại để không che chữ, cả cụm mờ dần rồi nhường chỗ cho thiệp thật.

Nội dung tấm thiệp bên trong được đẩy về nửa phải (`.env__card-main` có `padding-left`) để khi rút ra thì
chữ nằm trọn trong phần lộ ra. Màn hẹp (dưới 760px) thì cả cụm thu nhỏ dần trong lúc rút, nếu không tấm
thiệp sẽ thò ra ngoài mép màn hình.

## Nhạc nền

Nút loa tròn ở **góc dưới trái**, không có chữ. **Mặc định là bật**: ấn một cái là tắt, ấn nữa là bật lại.
Cái loa nói thật — dấu gạch chéo chỉ biến mất khi tiếng nhạc thực sự phát ra.

| Khoá trong `config.yaml` | Việc |
|---|---|
| `music.file` | đường dẫn file nhạc — **bỏ trống là gỡ hẳn nhạc lẫn nút** |
| `music.title` | chỉ để ghi chú, không hiện trên trang |
| `music.volume` | 0 tới 1, mặc định `0.45` |
| `music.start` | bỏ qua bao nhiêu giây đầu, kể cả lúc bài lặp lại |

### Vì sao intro Kiki bay lại chưa có nhạc

Trình duyệt cấm phát tiếng cho tới khi khách **bấm/chạm thật sự** vào trang. Đã đo bằng Chrome:

| Thao tác | `navigator.userActivation` | `audio.play()` |
|---|---|---|
| Cuộn chuột (desktop) | `false` | ❌ `NotAllowedError` |
| Vuốt để cuộn (mobile) | `false` | ❌ `NotAllowedError` |
| Bấm / chạm vào một chỗ nào đó | `true` | ✅ |

Intro thì tự chạy ngay lúc mở trang, khi khách chưa kịp chạm gì — nên **không cách nào có nhạc ngay từ
đầu intro**, trừ khi bắt khách chạm một cái trước (đã cân nhắc và quyết định không làm).
Vì vậy nút loa lúc mới mở nằm ở dạng tắt và **nhấp nháy một vòng sáng đỏ** để khách để ý — chạm phát nào
cũng đủ để nhạc lên tiếng, kể cả chạm ra chỗ trống.

Lưu ý kèm theo: **vuốt để cuộn không tính**, nên khách chỉ cuộn xem từ đầu tới cuối rồi thoát sẽ
không nghe thấy gì. Vòng sáng nhấp nháy là để giảm bớt chuyện đó.

### Mấy chỗ dễ tưởng là lỗi

- **Mở bằng `serve.bat` thì nhạc chạy từ đầu chứ không từ `music.start`.** `python -m http.server`
  không hỗ trợ **HTTP Range**, mà không có Range thì trình duyệt không nhảy tới giữa file được.
  Máy chủ tĩnh thật (GitHub Pages, Netlify, nginx…) đều có Range nên lên đó là đúng.
- Cách nhảy tới `music.start`: gắn `#t=<giây>` vào đường dẫn file. **Đừng gán thêm `audio.currentTime`
  trước lúc có metadata** — làm cả hai thì hai cái đập nhau và bài nhạc quay về chạy từ đầu (đã dính rồi).
  Trang giữ im tiếng tới khi nhạc vào đúng chỗ mới lên tiếng; thử 3 lần không được thì đành chạy từ đầu chứ không im luôn.
- Không dùng thuộc tính `loop`: hết bài thì bắt `ended` rồi quay về đúng `music.start`, chứ `loop` sẽ về giây 0.
- Khách ấn tắt thì lựa chọn được nhớ trong `localStorage` — lần sau vào không tự bật lại nữa.
- `preload="none"` nên 4 MB nhạc chỉ tải khi thật sự cần phát. Nút ẩn khi in, tắt hiệu ứng nếu máy bật *reduce motion*.

## Bản đồ khuôn viên

Phần **Chỉ đường** nhúng [HUSTMAP](https://hustmap.com/) (`event.campus_map_url`); bỏ trống ô đó thì quay về Google Maps nhúng (`event.map_query`).

HUSTMAP dính sẵn một nút quảng cáo **BK-AUTO** ở góc dưới trái, nút **FEEDBACK** và dòng **Terms & Copyrights** ở mép phải.
Iframe khác domain nên JS của trang không với tay vào xoá được. Cách làm: cho iframe **cao thêm 432px ở cả hai đầu**
(`--map-cut` trong `.map-frame--campus`) rồi để `overflow:hidden` của khung cắt đi — phần nhìn thấy chỉ còn dải giữa, là bản đồ sạch.

- 432px lấy theo thứ nằm sâu nhất: nút FEEDBACK cách đáy 240px và cao 180px. Cắt từng ấy thì đồng thời dọn luôn ô tìm kiếm, hai nút cờ và dây cờ ở trên đỉnh.
- Cắt mép trên/dưới nên mất dòng bản quyền của HUSTMAP → trả lại bằng `.map-credit` ngay dưới khung (HUSTMAP · MapLibre · © OpenStreetMap). **Đừng xoá dòng này.**
- Bản đồ giữ nguyên tâm và tỉ lệ (HUSTMAP dùng center + zoom cố định), nên dải giữa khớp đúng như khi mở trang gốc.
- Nếu một ngày HUSTMAP đổi vị trí mấy nút đó thì chỉ cần chỉnh lại `--map-cut`.

**Tấm ảnh điểm hẹn** (`.map-pin`) ghim ở góc phải trên bản đồ, kiểu ảnh dán lên giấy có băng dính:

| Khoá trong `config.yaml` | Việc |
|---|---|
| `event.meet_point_note` | dòng chú thích dưới ảnh — bỏ trống là ẩn hẳn tấm ảnh |
| `event.meet_point_photo` | đường dẫn ảnh, mặc định `image/meetup.jpg` (thu nhỏ từ `image/src_3.png`, 1 MB → 57 KB) |

Ảnh `pointer-events:none` nên vẫn kéo/thu phóng bản đồ xuyên qua nó được.

## Khung lưu bút

Khung viết lưu bút dựng theo kiểu `image/border.png`: khung vuông viền đỏ 2px (màu `--red`, không
pha trong suốt — để viền nổi rõ trên nền giấy kem), thêm một đường kẻ trong lùi vào 6px, và hai
góc chéo nhau (trên-trái, dưới-phải) đeo hoa văn.

| Thành phần | File | Ghi chú |
|---|---|---|
| Dải hoa sen trên khung (`.gb__crest`) | `image/divider-lotus.svg` | **vẽ tay lại** theo dáng `image/header.png` |
| Hoa văn góc (`.gb__corner`) | `image/corner-flourish.png` | cắt nền từ `image/corner.jpg` |

**Vì sao không dùng thẳng `image/header.png`:** ảnh đó là bản xem thử của Adobe Stock, có
watermark "Adobe Stock" lặp kín mặt ảnh (tăng tương phản lên là thấy rõ). Dán vào thiệp gửi cho
khách thì lộ chữ watermark, nên phần hoa sen được vẽ lại thành SVG sạch.

Dải sen dùng kiểu `mask` chứ không phải `<img>`, nên màu lấy thẳng từ `background` trong CSS —
đổi tông đỏ của thiệp là nó đổi theo. Muốn sửa hình thì sửa file SVG; nhớ là `currentColor`
trong file chỉ ăn khi nhúng thẳng vào HTML, còn ở đây nó chạy qua `mask` nên chỉ lấy phần đặc.

Ảnh `image/border.png` giữ lại làm tham chiếu, không nhúng vào trang (nhành hoa mai trong đó
dính liền vạch khung, gỡ vạch ra thì lẹm vào cánh hoa).

## Lưu bút

Khách viết lời nhắn ngay trên trang, lời nhắn rơi vào **một Google Sheet của bạn**. Trang không hiện lại lời của ai — chỉ mình bạn đọc trong sheet.
Không cần server riêng — trang vẫn là trang tĩnh.

Sheet đang dùng: <https://docs.google.com/spreadsheets/d/1qaRxx2pAyjdk5Zq_PI2WFZmjU8GGdZI0nyqLWM2rDe4/edit>
(ID của nó đã điền sẵn trong `apps-script/guestbook.gs`).

**Nối với Google Sheet (làm 1 lần):**

1. Mở sheet trên → **Extensions → Apps Script**, xoá code mẫu, dán toàn bộ `apps-script/guestbook.gs` vào, bấm lưu.
2. Chọn hàm **`setup`** rồi bấm **Run** một lần — Google hỏi cấp quyền thì đồng ý.
   Hàm này dựng tab `luubut` với 4 cột `id` / `created_at` / `name` / `message`, khoá dòng tiêu đề và set độ rộng cột.
3. **Deploy → New deployment → Web app**, chọn *Execute as: Me* và *Who has access: Anyone*.
4. Copy link `https://script.google.com/macros/s/.../exec`, dán vào `guestbook.endpoint` trong `config.yaml`.

> Link `/edit` của sheet **không** dùng làm `endpoint` được: trang tĩnh không ghi thẳng vào Google Sheet,
> phải đi qua link `/exec` của Web App. Chỉ bước Deploy mới sinh ra link đó, và chỉ chủ tài khoản Google làm được.

Sau đó mọi lời lưu bút nằm trong sheet (cột `id`, `created_at`, `name`, `message`) — muốn xóa lời nào thì xoá dòng đó trong sheet.
Sửa code trong Apps Script thì phải **Deploy lại** (Manage deployments → sửa → phiên bản mới), link `/exec` giữ nguyên.

**Chưa dán `endpoint`** thì mục lưu bút vẫn chạy, nhưng lời nhắn chỉ lưu trong trình duyệt của chính người viết
(dùng để xem thử ở localhost), và dưới nút gửi có ghi rõ điều đó.

Chống spam: form có một ô ẩn (`website`) — người thật không thấy nên luôn để trống; bản ghi nào điền ô đó sẽ bị bỏ qua.
Tên tối đa 60 ký tự, lời nhắn tối đa 1000 ký tự, trang hiện 300 lời gần nhất. Mục này không in ra khi bấm **In thiệp**.

## In thiệp

Nút **In thiệp** (hoặc Ctrl+P) in khổ A4 ngang, tự ẩn đếm ngược và các nút bấm.

## Font chữ

- Tiêu đề: **Dancing Script** (viết tay, có dấu tiếng Việt)
- Nội dung: **Be Vietnam Pro** (dự phòng: Lato)

Đổi trong `assets/style.css` ở hai biến `--display` (tiêu đề) và `--body` (nội dung), nhớ sửa luôn link Google Fonts ở đầu `index.html`.

## Cấu trúc

```
index.html        khung + template
assets/style.css  toàn bộ giao diện (font, màu, vé, responsive, bản in)
assets/app.js     đọc yaml/csv, render vé, đếm ngược, link lịch/bản đồ
assets/delivery.js đoạn Kiki bay vào giao thư
config.yaml       nội dung sự kiện
people.csv        danh sách khách mời
apps-script/      code dán vào Google Apps Script cho mục lưu bút
audio/            nhạc nền
image/            logo trường + hình Kiki, Jiji
favicon.ico       icon trên tab (trình duyệt tự đòi ở gốc site)
```

### Icon trên tab

Cái mũ tốt nghiệp đặt trên nền giấy kem bo góc, cùng tông với thiệp. Dựng từ `image/favicon.jpg`
(ảnh gốc nền carô, đã tách nền và trim sát) ra ba cỡ:

| File | Dùng khi |
|---|---|
| `favicon.ico` | tab trình duyệt — chứa sẵn 16/32/48px |
| `image/favicon.png` | bản 96px cho màn hình nét cao |
| `image/apple-touch-icon.png` | 180px, khi khách lưu thiệp ra màn hình chính iPhone |

`favicon.ico` **phải nằm ở gốc site** vì trình duyệt tự đòi `/favicon.ico` kể cả khi đã khai báo
thẻ `<link rel="icon">` — thiếu nó là log server đầy dòng 404.

## Hình trang trí quanh thiệp

| Hình | Vị trí | Hiệu ứng |
|---|---|---|
| `image/logo_hust.png` | huy hiệu trường trên đầu thiệp (`.school-badge`) + 2 bản mờ bên ngoài vé (`.hust-mark`) | tĩnh |
| `image/hust-wordmark.svg` | chữ HUST đỏ in trên vỏ vé ở đoạn mở đầu (`.env__logo`) | tĩnh |
| `image/bird-chibi.svg` | đàn chim chibi trong đoạn mở đầu (`.bird`) — dùng lại 1 file cho cả 7 con | bay ngang lượn sóng, cánh vỗ (animation nằm trong chính file SVG) |
| `image/kiki.png` | bay phía trên bên trái vé (`.deco--kiki`) và trong đoạn mở đầu — ảnh lật ngang cho hướng bay sang phải | nhún lên xuống, nghiêng người, lượn ngang + vệt gió phía sau |
| `image/scroll_cat.png` | con mèo bám lề phải màn hình (`.catrail`) + gợi ý "Cuộn xuống" dưới thiệp (`.scroll-cue`) — cắt nền xám và trim sát từ `image/scroll_trim.png` | trượt theo thanh cuộn, thân bị kéo dài khi cuộn mạnh |
| `image/corner-flourish.png` | hoa văn hai góc khung lưu bút (`.gb__corner`) — tách nền từ `image/corner.jpg` | tĩnh |
| `image/divider-lotus.svg` | dải hoa sen trên khung lưu bút (`.gb__crest`) — vẽ lại từ `image/header.png` cho sạch watermark | tĩnh |
| `image/cat_grad.png` | mèo đội mũ tốt nghiệp, nép góc phải đầu mục **Chương trình** (`.sched__cat`) — tách nền xám và trim sát từ `image/cat.png` | nhún lên xuống, nghiêng người |
| `image/favicon.jpg` | ảnh gốc của icon tab — nền carô, không nhúng thẳng vào trang | — |
| `image/meetup.jpg` | tấm ảnh điểm hẹn ghim ở góc phải bản đồ (`.map-pin`) — thu nhỏ từ `image/src_3.png` | tĩnh, hơi nghiêng như ảnh dán |
| `image/src_0_trim.png` + `image/jiji_2.png` | ô trang trí trong đầu vé (`.ticket__decor`) — thay cho hình SVG cuộn phim + mèo cũ | tĩnh |
| `image/jiji_2.png` | **chỉ ở màn ≤640px**: ngồi trên mép phải vé (`.deco--jiji`) | khẽ rung nhẹ |

- `.ticket__decor` bị ẩn ở màn ≤640px (đầu vé không còn chỗ), nên `.deco--jiji` chỉ bật ở đúng khoảng đó — **không bao giờ thấy 2 con Jiji cùng lúc**.
- `*_trim.png` là bản đã cắt sát nội dung (bản gốc viền trong suốt rộng, rất khó canh vị trí). Bản gốc vẫn giữ nguyên.
- `ticket.show_decor: false` trong `config.yaml` sẽ gỡ hẳn ô trang trí.
- Tất cả đều `pointer-events:none`, tự tắt hiệu ứng khi máy bật *reduce motion*, và tự ẩn khi in.
- Sửa vị trí / kích thước trong `assets/style.css`, mục **NHAN VAT + LOGO HUST**.

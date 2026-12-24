# Thiệp Giáng Sinh gửi Hằng

Bản Noel của thiệp tốt nghiệp ở thư mục gốc. Vẫn là trang tĩnh, không build. Thư mục này chạy độc lập
(có bản sao riêng của `assets/`, ảnh và nhạc), nên sửa ở đây không ảnh hưởng thiệp tốt nghiệp.

## Chạy

```bat
cd noel
python -m http.server 8000
```
Mở http://localhost:8000. Trên GitHub Pages thì vào `/graduation/noel/`.

Không cần Google Sheet: mở thẳng trang là ra thiệp của người nhận trong `recipient` (đang là **em yêu Hằng**).
`?name=...&role=...` vẫn dùng được nếu muốn gửi thêm người khác.

## Giữ lại gì từ thiệp tốt nghiệp

| Phần | Bản Noel |
|---|---|
| Kiki giao vé | **Ông già Noel cưỡi xe tuần lộc** (`image/santa-sleigh.svg`, vẽ mới) bay qua **trời đêm có trăng, sao, tuyết**, mây đêm, dãy nhà xa, dải tuyết ở đáy khung |
| Vỏ vé | Logo HUST đổi thành nhành tầm gửi (`image/holly.svg`), tem thư là cây thông + chữ `envelope.stamp`, dấu sáp `H♥C` |
| Vé | "Vé Giáng Sinh", có **dây đèn 3 màu** nhấp nháy dọc mép trên, ô trang trí là cây thông vẽ tay (`image/tree-deco.svg`) |
| Đếm ngược | Đếm tới **0h ngày 25/12** (`event.countdown_to`); hết giờ thì hiện `event.countdown_done` |
| Chương trình | Thành **lịch trình đêm Noel** (`schedule.items`), Jiji ngồi góc thay mèo đội mũ tốt nghiệp |
| Lưu bút | Thành **"Em ước gì đêm Noel?"**, ký tên sẵn `Hằng (Noel)`, gửi vào cùng Google Sheet (tab `luubut`) |
| Mèo bám lề, nhạc nền, hiện dần khi cuộn | Giữ nguyên |
| Chỉ đường + bản đồ | Bỏ (`sections.directions: false`) |

## Phần mới

- **Tuyết rơi cả trang** (canvas, có viền mờ để vẫn thấy trên nền giấy kem).
- **Lá thư** (`letter.paragraphs`): chữ viết tay hiện dần khi cuộn tới, chạm vào thư là hiện hết.
- **Cây thông**: chạm lá để treo quả châu, đủ `games.tree_goal` quả thì sao sáng, đèn nhấp nháy, pháo giấy.
- **Thẻ cào**: cào quá nửa lớp vàng là lộ quà `games.prize`.
- **Câu hỏi cuối**: nút "Không" chạy trốn và đổi chữ, nút "Có" to dần; bấm "Có" là pháo tim.

## Sửa nội dung

Mọi chữ nằm trong `config.yaml`. Mỗi giá trị viết trên **một dòng** (parser không đọc chuỗi nhiều dòng);
lá thư thì mỗi gạch đầu dòng trong `letter.paragraphs` là một đoạn.

Thiệp nằm trong túi quà sau lưng ông (`BAG_X/BAG_Y` trong `delivery.js`). Ảnh nhỏ bay trên vé cũng là ông già Noel.

Chữ của đoạn giao thư lấy từ `envelope.flying / dropped / landed / after / replay` (`delivery.js` đọc qua `data-say*`).

## Nhạc

Đang dùng lại `audio/nu-cuoi-18-20.mp3`. Muốn nhạc Giáng Sinh thì bỏ file mp3 vào `audio/` rồi sửa `music.file`.
Nhớ dùng bài mình có quyền dùng.

## File

```
index.html          khung + template (dựa trên index.html gốc)
config.yaml         nội dung thiệp Noel
assets/style.css    bản sao nguyên của style gốc
assets/noel.css     lớp chồng lên: trời đêm, dây đèn, lá thư, trò chơi
assets/app.js       bản gốc + recipient, countdown_to, ẩn nút Chỉ đường, sự kiện invite:ready
assets/delivery.js  bản gốc + chữ lấy từ config
assets/noel.js      tuyết, pháo giấy, lá thư, cây thông, thẻ cào, câu hỏi cuối
image/holly.svg, image/tree-deco.svg   vẽ mới cho bản Noel
```

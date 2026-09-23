/**
 * LƯU BÚT — Google Apps Script Web App
 *
 * Sheet đang dùng (đã điền sẵn ID ở dưới):
 * https://docs.google.com/spreadsheets/d/1qaRxx2pAyjdk5Zq_PI2WFZmjU8GGdZI0nyqLWM2rDe4/edit
 *
 * Cách nối (làm 1 lần, khoảng 3 phút):
 *  1. Mở sheet ở link trên → Tiện ích mở rộng (Extensions) → Apps Script.
 *  2. Xoá code mẫu, dán toàn bộ file này vào, bấm lưu.
 *  3. Chọn hàm `setup` trong thanh trên rồi bấm Chạy (Run) một lần.
 *     Lần đầu Google hỏi cấp quyền -> đồng ý. Hàm này tạo tab "luubut"
 *     với 4 cột id / created_at / name / message và định dạng sẵn.
 *  4. Bấm Triển khai (Deploy) → Tuỳ chọn triển khai mới (New deployment)
 *     → chọn loại "Ứng dụng web" (Web app):
 *        - Thực thi với tư cách (Execute as): Tôi (Me)
 *        - Người có quyền truy cập (Who has access): Bất kỳ ai (Anyone)
 *  5. Copy link dạng https://script.google.com/macros/s/..../exec
 *     dán vào `guestbook.endpoint` trong config.yaml.
 *
 * Lưu ý: link /edit của sheet KHÔNG dùng làm endpoint được — trang tĩnh không
 * ghi thẳng vào Google Sheet; phải qua link /exec của Web App này.
 *
 * Sửa code rồi thì phải Deploy lại (Quản lý triển khai → sửa → phiên bản mới),
 * link /exec vẫn giữ nguyên.
 */

// ID của sheet ở trên. Đổi sheet khác thì thay chuỗi này.
// Để trống -> script dùng chính sheet mà nó được gắn vào.
var SHEET_ID = '1qaRxx2pAyjdk5Zq_PI2WFZmjU8GGdZI0nyqLWM2rDe4';

var SHEET_NAME = 'luubut';
var MAX_RETURN = 300;       // số lời nhắn trả về cho trang
var MAX_MESSAGE = 1000;     // cắt bớt nếu ai đó dán cả quyển sách
var MAX_NAME = 60;

function doGet() {
  return json({ messages: readAll_() });
}

function doPost(e) {
  var body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) {}

  // Trường "website" là bẫy bot: người thật không thấy nó nên luôn để trống.
  if (body.website) return json({ ok: true });

  var message = String(body.message || '').trim().slice(0, MAX_MESSAGE);
  if (!message) return json({ ok: false, error: 'empty' });

  var row = {
    id: Utilities.getUuid(),
    created_at: new Date().toISOString(),
    name: String(body.name || '').trim().slice(0, MAX_NAME),
    message: message
  };

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    sheet_().appendRow([row.id, row.created_at, row.name, row.message]);
  } finally {
    lock.releaseLock();
  }
  return json({ ok: true, message: row });
}

/* ---------- phần dùng chung ---------- */

/** Chạy tay 1 lần sau khi dán code: dựng tab luubut cho đúng hình dạng. */
function setup() {
  var sh = sheet_();
  sh.getRange(1, 1, 1, 4).setValues([['id', 'created_at', 'name', 'message']])
    .setFontWeight('bold').setBackground('#efe3c8');
  sh.setFrozenRows(1);
  sh.setColumnWidth(1, 250);   // id
  sh.setColumnWidth(2, 180);   // created_at
  sh.setColumnWidth(3, 180);   // name
  sh.setColumnWidth(4, 620);   // message
  sh.getRange(1, 4, sh.getMaxRows(), 1).setWrap(true);
  Logger.log('Xong. Tab "%s" đã sẵn sàng trong sheet %s', SHEET_NAME, book_().getName());
}

function book_() {
  return SHEET_ID
    ? SpreadsheetApp.openById(SHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
}

function sheet_() {
  var book = book_();
  var sh = book.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = book.insertSheet(SHEET_NAME);
    sh.appendRow(['id', 'created_at', 'name', 'message']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function readAll_() {
  var sh = sheet_();
  var last = sh.getLastRow();
  if (last < 2) return [];
  var start = Math.max(2, last - MAX_RETURN + 1);
  var rows = sh.getRange(start, 1, last - start + 1, 4).getValues();
  var out = [];
  for (var i = rows.length - 1; i >= 0; i--) {   // mới nhất lên đầu
    var r = rows[i];
    if (!String(r[3] || '').trim()) continue;
    out.push({
      id: String(r[0] || ''),
      created_at: r[1] instanceof Date ? r[1].toISOString() : String(r[1] || ''),
      name: String(r[2] || ''),
      message: String(r[3] || '')
    });
  }
  return out;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

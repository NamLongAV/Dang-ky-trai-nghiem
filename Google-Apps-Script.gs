const BOOKING_TAB = 'Lịch hẹn';
const BOOKING_HEADERS = ['Thời gian gửi', 'Họ và tên', 'Số điện thoại', 'Ngày muốn đến', 'Mã yêu cầu'];

function setupBookingSheet() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('Mở Apps Script từ bảng tính Google Sheets.');
  const sheet = spreadsheet.getSheetByName(BOOKING_TAB) || spreadsheet.insertSheet(BOOKING_TAB);
  if (!sheet.getLastRow()) {
    sheet.getRange(1, 1, 1, BOOKING_HEADERS.length).setValues([BOOKING_HEADERS]);
    sheet.setFrozenRows(1);
  } else {
    const headers = sheet.getRange(1, 1, 1, BOOKING_HEADERS.length).getDisplayValues()[0];
    if (headers.some((header, index) => header !== BOOKING_HEADERS[index])) {
      throw new Error('Tab Lịch hẹn đang có cột khác. Hãy đổi tên tab đó hoặc dùng bảng tính mới.');
    }
  }
  PropertiesService.getScriptProperties().setProperty('BOOKING_SHEET_ID', spreadsheet.getId());
}

function doPost(event) {
  const params = (event && event.parameter) || {};
  const name = String(params.name || '').trim();
  const phone = String(params.phone || '').trim();
  const date = String(params.date || '');
  const requestId = String(params.requestId || '');
  const digits = phone.replace(/[^0-9]/g, '');
  if (!/^[a-f0-9]{32}$/.test(requestId) || !name || name.length > 100 ||
      phone.length > 24 || !/^\+?[0-9 ().-]+$/.test(phone) ||
      digits.length < 8 || digits.length > 15 || !validBookingDate_(date)) {
    return bookingResponse_({ ok: false });
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return bookingResponse_({ ok: false });
  try {
    const id = PropertiesService.getScriptProperties().getProperty('BOOKING_SHEET_ID');
    const sheet = SpreadsheetApp.openById(id).getSheetByName(BOOKING_TAB);
    const lastRow = sheet.getLastRow();
    const exists = lastRow > 1 && sheet.getRange(2, 5, lastRow - 1, 1)
      .createTextFinder(requestId).matchEntireCell(true).findNext();
    if (!exists) {
      sheet.appendRow([new Date(), "'" + name, "'" + phone, date ? "'" + date : '', requestId]);
      SpreadsheetApp.flush();
    }
    return bookingResponse_({ ok: true, requestId });
  } catch (error) {
    console.error('Không thể lưu lịch hẹn.');
    return bookingResponse_({ ok: false });
  } finally {
    lock.releaseLock();
  }
}

function validBookingDate_(date) {
  if (!date) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(date + 'T00:00:00Z');
  if (isNaN(parsed) || parsed.toISOString().slice(0, 10) !== date) return false;
  const today = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd');
  return date >= today;
}

function bookingResponse_(result) {
  return ContentService.createTextOutput(JSON.stringify(result));
}

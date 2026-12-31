// เก็บผลหน้า "พื้นฐาน Python" ลง Google Sheets
// เปิดชีต "ผลการเรียนพื้นฐาน Python" > ส่วนขยาย > Apps Script แล้ววางโค้ดนี้แทนของเดิม
// ถ้าใช้ชีตอื่น ระบบจะสร้างแผ่นสรุปและบันทึกให้เองเมื่อมีผลส่งมา
const LOG = 'บันทึก', SUM = 'สรุป';
const LOG_HEAD = ['เวลา', 'ชั้น', 'เลขที่', 'ชื่อ', 'รหัสรายการ', 'รายการ', 'ลองกี่ครั้ง', 'ดูเฉลย', 'โค้ด'];
const MISSION = {outfit: 'จัดชุด (ม.4)', choose: 'ตัวแทนห้อง (ม.4)', dice: 'ลูกเต๋า (ม.4)', sets: 'เซต (ม.4)', truth: 'ตรรกศาสตร์ (ม.4)', graph: 'พาราโบลา (ม.4 เพิ่มเติม)', growth: 'แบคทีเรีย (ม.4 เพิ่มเติม)', circle: 'วงกลม (ม.4 เพิ่มเติม)', ship: 'ค่าส่ง (ม.5)', series: 'ลำดับ (ม.5)', compound: 'ทบต้น (ม.5)', double: 'สองเท่า (ม.5)', median: 'มัธยฐาน (ม.6)', sd: 'ส่วนเบี่ยงเบน (ม.6)', check: 'ตรวจคำตอบ (ม.6)'};
const SUM_HEAD = ['ชั้น', 'เลขที่', 'ชื่อ', 'ผ่านกี่ด่าน'].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => 'ด่าน ' + n), Object.keys(MISSION).map(k => MISSION[k]), ['โครงงาน', 'ดูเฉลยกี่ข้อ', 'ล่าสุด']);

function setup() {
  const ss = SpreadsheetApp.getActive();
  [[LOG, LOG_HEAD, 3], [SUM, SUM_HEAD, 3]].forEach(([n, h]) => {
    const s = ss.getSheetByName(n) || ss.insertSheet(n);
    s.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold').setBackground('#ffd43b');
    s.setFrozenRows(1); s.getRange('A:C').setNumberFormat('@'); if (n === LOG) s.getRange('A:A').setNumberFormat('d/m/yyyy hh:mm');
  });
}
const clean = (v, n) => { const s = String(v == null ? '' : v).trim().slice(0, n); return /^[=+\-@]/.test(s) ? "'" + s : s; };
const reply = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
    const d = JSON.parse(e.postData.contents), room = clean(d.room, 10), no = clean(d.no, 3), name = clean(d.name, 80), item = clean(d.item, 20);
    // ข้อมูลที่ไม่ครบให้ข้ามไป คิวในเครื่องนักเรียนจะได้ไม่ค้าง
    if (d.act !== 'basic' || !room || !/^\d{1,2}$/.test(no) || !name || !/^(l([1-9]|10)-[gtfab]|m-[a-z]+|project)$/.test(item)) return reply({ok: true, skip: true});
    const ss = SpreadsheetApp.getActive(); if (!ss.getSheetByName(SUM) || !ss.getSheetByName(LOG)) setup();
    const log = ss.getSheetByName(LOG), sum = ss.getSheetByName(SUM), now = new Date();
    log.appendRow([now, "'" + room, "'" + no, name, item, clean(d.title, 100), Number(d.tries) || 1, d.peek ? 'ดู' : '', clean(d.code, 8000)]);
    const mine = log.getRange(2, 1, log.getLastRow() - 1, 8).getValues().filter(r => String(r[1]) === room && String(r[2]) === no), has = new Set(mine.map(r => r[4])), peek = new Set(mine.filter(r => r[7]).map(r => r[4]));
    const lv = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => ['f', 'a', 'b'].filter(x => has.has('l' + n + '-' + x)).length);
    const row = [room, no, name, lv.filter(n => n === 3).length].concat(lv.map(n => n === 3 ? 'ผ่าน' : n ? 'ทำแล้ว ' + n + ' ใน 3' : ''), Object.keys(MISSION).map(k => has.has('m-' + k) ? 'ผ่าน' : ''), [has.has('project') ? 'ส่งแล้ว' : '', peek.size, now]);
    const last = sum.getLastRow(), all = last > 1 ? sum.getRange(2, 1, last - 1, 2).getValues() : [], i = all.findIndex(r => String(r[0]) === room && String(r[1]) === no), at = i < 0 ? last + 1 : i + 2;
    sum.getRange(at, 1, 1, 3).setNumberFormat('@'); sum.getRange(at, 1, 1, row.length).setValues([row]);
    return reply({ok: true});
  } catch (x) { return reply({ok: false, msg: String(x)}); } finally { lock.releaseLock(); }
}
function doGet() { return reply({ok: true, msg: 'พร้อมรับผล'}); }

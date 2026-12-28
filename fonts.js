// ฟอนต์ในชิ้นงาน เลือกจากค่า FONT ในโค้ด
(() => {
  const N = window.PY_FONTS = ["Playpen Sans Thai", "Mali", "Itim", "Sriracha", "Kodchasan", "Mitr", "Kanit", "Pattaya", "Chakra Petch", "Chonburi", "Charm", "Srisakdi"], OPT = "FONT = 1    # แบบตัวอักษร [1 ลายมือวัยรุ่น|2 ลายมือน่ารัก|3 กลมนุ่ม|4 ตวัดเอียง|5 โค้งหวาน|6 เรียบมน|7 หนาทันสมัย|8 ป้ายหนา|9 หุ่นยนต์|10 หรูหรา|11 พู่กัน|12 อาลักษณ์]\n", PRE = "FONTS = [\"Playpen Sans Thai\", \"Mali\", \"Itim\", \"Sriracha\", \"Kodchasan\", \"Mitr\", \"Kanit\", \"Pattaya\", \"Chakra Petch\", \"Chonburi\", \"Charm\", \"Srisakdi\"]\nFONTNAME = FONTS[FONT - 1] + \", Mitr, Arial\"    # ฟอนต์ที่เลือกจาก FONT\n", old = /font=\("(?:Mitr, Kanit, Arial|Playpen Sans Thai, Mitr, Arial)",/g;
  // โหลดเฉพาะฟอนต์ที่โค้ดนี้ใช้ ให้เสร็จก่อนวาด
  window.fontReady = async src => {
    const m = src.match(/^FONT = (\d+)/m), body = m ? src.replace(/^FONTS = \[.*$/m, '') : src, L = new Set(N.filter(n => body.includes(n))); if (m) L.add(N[Math.min(N.length, Math.max(1, +m[1])) - 1]); if (/Kanit, Prompt/.test(src)) L.add('Kanit');
    try { await Promise.race([Promise.all([...L].map(n => document.fonts.load(`400 40px "${n}"`, 'กA'))), new Promise(r => setTimeout(r, 6000))]); } catch (e) {}
  };
  // โค้ดร่างเก่าที่ค้างในเครื่อง เติมตัวเลือกฟอนต์ให้
  window.fontUpgrade = s => { if (/^FONT = /m.test(s) || s.search(old) < 0 || !/^TAGSIZE = .*\n/m.test(s) || !s.includes('# ===== เตรียมปากกา =====\n')) return s; return s.replace(old, 'font=(FONTNAME,').replace(/^TAGSIZE = .*\n/m, l => l + OPT).replace('# ===== เตรียมปากกา =====\n', l => l + PRE); };
  window.fontSame = s => s.replace(old, 'font=(FONTNAME,');
})();

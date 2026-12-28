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
  // ที่คั่นหนังสือ: ร่างเก่าได้ปุ่มเปิดปิดรูเจาะด้วย
  const HOLD = "    dot(0, 264, 9, \"#ffffff\")\n    line(oval(0, 264, 9, 9), \"#bbbbbb\", 1)\n", HNEW = "    if HOLE:\n        r = HOLE * 1.93    # 1 มม. = 3.87 หน่วย\n        dot(0, 264, r, \"#ffffff\")\n        line(oval(0, 264, r, r), \"#bbbbbb\", 1)\n", HOPT = "HOLE = 5    # รูร้อยเชือก [0 ไม่เจาะ|4 รู 4 มม.|5 รู 5 มม.|6 รู 6 มม.]\n";
  window.holeUpgrade = s => /^HOLE = /m.test(s) || !s.includes(HOLD) || !/^TAGSIZE = .*\n/m.test(s) ? s : s.replace(HOLD, () => HNEW).replace(/^dot\(0, 264, 22, BACK\)$/m, 'if HOLE:\n    dot(0, 264, 22, BACK)').replace(/^TAGSIZE = .*\n/m, l => l + HOPT);
  // พวงกุญแจ: ร่างเก่าได้ปุ่มเลือกรูห่วงด้วย
  const K1 = "def base(shapes, y):\n    # ขอบขาวรอบตัวและเส้นรอยตัด y = ความสูงของห่วง\n    shapes = shapes + [oval(0, y, 27, 27)]\n", M1 = "def loop(y):\n    # ความสูง รัศมีรู และรัศมีหูห้อย (1 มม. = 11.88 หน่วย)\n    r = HOLE * 5.94\n    ear = max(27, r + 6)\n    return min(y, 276 - ear), r, ear\n\ndef base(shapes, y):\n    # ขอบขาวรอบตัวและเส้นรอยตัด y = ความสูงของห่วง\n    if HOLE:\n        y, r, ear = loop(y)\n        shapes = shapes + [oval(0, y, ear, ear)]\n", K2 = "    dot(0, y, 15, \"#ffffff\")\n    line(oval(0, y, 15, 15), \"#b5b5b5\", 2)\n", M2 = "    if HOLE:\n        y, r, ear = loop(y)\n        dot(0, y, r, \"#ffffff\")\n        line(oval(0, y, r, r), \"#b5b5b5\", 2)\n", KOPT = "HOLE = 4    # รูร้อยห่วง [0 ไม่เจาะ|3 รู 3 มม.|4 รู 4 มม.|5 รู 5 มม.]\n", keySwap = s => s.replace(K1, () => M1).replace(K2, () => M2);
  window.keyUpgrade = s => /^HOLE = /m.test(s) || !s.includes(K1) || !s.includes(K2) || !/^TAGSIZE = .*\n/m.test(s) ? s : keySwap(s).replace(/^TAGSIZE = .*\n/m, l => l + KOPT);
  window.PY_FONTOPT = OPT;
  window.fontSame = s => keySwap(s).replace(old, 'font=(FONTNAME,').replace(HOLD, () => HNEW).replace(/^dot\(0, 264, 22, BACK\)$/m, 'if HOLE:\n    dot(0, 264, 22, BACK)');
})();

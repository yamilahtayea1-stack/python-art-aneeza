// พวงกุญแจอะคริลิก: เปลี่ยนตัวการ์ตูนด้านหน้าให้เป็นช่องใส่รูปของเรา ใช้ได้กับทุกลายและทุกกรอบ
window.PySlot = (() => {
  const LINE = /^(hero\(FRONT, y, k\)|show\(FRONT, y, room, room\))$/m, VARS = `PHOTO = 2    # ทรงช่องรูป [1 เต็มกรอบ|2 วงกลม|3 หัวใจ|4 ดาว|5 สี่เหลี่ยมมน|6 ดอกไม้]
PSIZE = 100    # ขนาดช่องรูป (60-130)
RIM = "#ffffff"    # สีขอบรูป
SLOT = "#b9c6dc"    # สีช่องรูปตอนยังไม่ใส่รูป
`, HEAD = '# ---------- ช่องใส่รูปของเรา ----------\n', FN = HEAD + `def photo_shape(cx, cy, r):
    # จุดรอบช่องรูป ตามทรงที่เลือกใน PHOTO
    if PHOTO == 1:
        return outline(cx)
    pts = []
    for i in range(0, 360, 3):
        a = math.radians(i)
        c = math.cos(a)
        s = math.sin(a)
        q = r
        if PHOTO == 3:
            u = 13 * c - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)
            pts.append((cx + r * 1.02 * s ** 3, cy + (u + 2.5) * r / 13.6))
            continue
        if PHOTO == 4:
            b = a + math.pi / 4
            q = 0.72 * r * max(1 / max(abs(c), abs(s)), 1 / max(abs(math.cos(b)), abs(math.sin(b))))
        if PHOTO == 5:
            q = 0.95 * r / (abs(c) ** 6 + abs(s) ** 6) ** (1 / 6)
        if PHOTO == 6:
            q = r * (0.9 + 0.12 * abs(math.cos(a * 4)))
        pts.append((cx + q * c, cy + q * s))
    return pts

def slot(cx, cy, r):
    # ช่องรูป ใส่รูปแล้วรูปจะมาอยู่ตรงนี้
    if PHOTO > 1:
        fill(photo_shape(cx, cy, r + 5), RIM)
    fill(photo_shape(cx, cy, r), SLOT)

def smile(cx, cy, r):
    # หน้ายิ้มตอนยังไม่ใส่รูป
    for s in [-1, 1]:
        fill([at(cx + s * r * 0.45, cy + r * 0.25, r * 0.15, d) for d in range(0, 360, 20)], "#ffffff")
    line([at(cx, cy, r * 0.7, d) for d in range(210, 331, 10)], "#ffffff", r * 0.13)

`, FRONT = '# ---------- แผ่นหน้า ----------';
  const has = s => /^slot\(FRONT, /m.test(s), can = s => !has(s) && LINE.test(s) && s.includes(FRONT) && /^SIZE = .*\n/m.test(s);
  const add = (s, shape = 2) => can(s) ? s.replace(/^SIZE = .*\n/m, l => l + VARS.replace('PHOTO = 2', 'PHOTO = ' + shape)).replace(LINE, l => `slot(FRONT, y, [74, 70, 78, 60, 72][FRAME - 1] * PSIZE / 100)    # เดิม ${l}\nsmile(FRONT, y, 40)`).replace(FRONT, () => FN + FRONT) : s;
  const del = s => { if (!has(s)) return s; const a = s.indexOf(HEAD), b = s.indexOf(FRONT); if (a >= 0 && b > a) s = s.slice(0, a) + s.slice(b); return s.replace(/^(PHOTO|PSIZE|RIM|SLOT) = .*\n/gm, '').replace(/^slot\(FRONT, .*# เดิม (.*)$/m, '$1').replace(/^smile\(.*\n/m, ''); };
  return {has, can, add, del};
})();

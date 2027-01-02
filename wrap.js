// แปลงโค้ด turtle ทั่วไปให้เป็นลายของชุดต่าง ๆ จัดกลาง ย่อขยาย ใส่ขอบตัด และมีช่องให้แก้เหมือนลายอื่น
(() => {
  // กลาง x, กลาง y, รัศมีที่ลายควรพอดี, ทรงตัด
  const KIND = {
    'เข็มกลัด': [0, 0, 232, 'pin'], 'พวงกุญแจ': [0, -36, 196, 'cut'], 'แม่เหล็กติดตู้เย็น': [0, 0, 236, 'cut'], 'สติกเกอร์ครู': [0, 0, 236, 'cut'], 'การ์ด': [0, 0, 236, 'cut'], 'ลายเส้น': [0, 0, 226, 'cut'],
    'ที่คั่นหนังสือ': [0, 30, 88, 'mark'], 'พวงกุญแจอะคริลิก': [-146, 18, 74, 'acr'], 'ของใช้': [0, 0, 196, 'page']};
  const NEED = ['การ์ดป๊อปอัป', 'นามบัตร', 'ทรงเรขาคณิตพับได้', 'เกมคณิต', 'ชุดวันเด็ก'];
  const BEGIN = '# ===== โค้ดลาย =====\n', END = '\n# ===== จบโค้ดลาย =====\n', HEAD = '# ===== เปลี่ยนตรงนี้ได้ =====';
  const clean = s => s.replace(/\r\n?/g, '\n').replace(/[“”„]/g, '"').replace(/[‘’]/g, "'").replace(/\u00a0/g, ' ').replace(/[\u200b\ufeff]/g, '').replace(/^\s*```.*\n?/gm, '').replace(/\t/g, '    ').replace(/\s+$/, '') + '\n';
  // ตัดคำสั่งที่ใช้เฉพาะหน้าต่างบนคอมออก
  const tame = s => clean(s).replace(/^from __future__.*$/gm, '')
    .replace(/^(\s*)(?:[\w.]+(?:\(\))?\.)?(?:done|mainloop|exitonclick|bye|tracer|delay|setup|title|screensize|setworldcoordinates|listen|onkey|onkeypress|onclick|onscreenclick|bgpic|getcanvas)\(.*\)[ ;]*(#.*)?$/gm, '$1pass')
    .replace(/\babs\(\s*((?:\w+\.)?pos(?:ition)?\(\))\s*\)/g, 'art_far($1)').replace(/(^|[^\w.])(?:[\w.]+(?:\(\))?\.)?bgcolor\(/gm, '$1art_skip(').replace(/\b(?:time\.)?sleep\(/g, 'art_skip(');
  const unwrap = s => { const i = s.indexOf(BEGIN), j = s.indexOf(END); return i >= 0 && j > i ? s.slice(i + BEGIN.length, j).replace(/\s+$/, '') + '\n' : null; };
  const ready = s => s.includes(HEAD) && /^DESIGNER = /m.test(s);
  const hex = c => { const g = document.createElement('canvas').getContext('2d'); g.fillStyle = '#010203'; g.fillStyle = c; return /^#[0-9a-f]{6}$/i.test(g.fillStyle) && g.fillStyle !== '#010203' ? g.fillStyle : null; };
  const paperOf = s => { const m = s.match(/(?:bgcolor|art_skip)\(\s*["']([^"']+)["']/); return m && hex(m[1]) || '#ffffff'; };
  const lum = c => parseInt(c.slice(1, 3), 16) * .3 + parseInt(c.slice(3, 5), 16) * .59 + parseInt(c.slice(5, 7), 16) * .11;

  // วัดขนาดลาย: วาดบนผืนใหญ่ขึ้นเรื่อย ๆ จนเห็นครบ
  async function measure(src) {
    const m = src.match(/\bsetup\(\s*(?:width\s*=\s*)?(\d+)\s*,\s*(?:height\s*=\s*)?(\d+)/), w = m ? Math.max(+m[1], +m[2]) / 2 : 0; let H = Math.min(1200, Math.max(300, w || 300)), out;
    for (let k = 0; k < 4; k++) {
      let c; try { c = await Real.pic('เข็มกลัด', `import turtle as art_turtle\nart_turtle.setworldcoordinates(${-H}, ${-H}, ${H}, ${H})\nart_turtle.tracer(0, 0)\ndef art_skip(*a):\n    pass\ndef art_far(p):\n    return (p[0] ** 2 + p[1] ** 2) ** 0.5\n${tame(src)}\nfor art_i in art_turtle.Screen().turtles():\n    art_i.hideturtle()\nart_turtle.update()\n`); } catch (e) { throw String(e && e.message || e).replace(/on line (\d+)/, (_, n) => 'on line ' + Math.max(1, n - 7)); }
      const S = c.width, d = c.getContext('2d').getImageData(0, 0, S, S).data; let x0 = S, y0 = S, x1 = -1, y1 = -1; const n = new Map();
      for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) { const i = (y * S + x) * 4; if (d[i + 3] < 60) continue; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; const a = Math.max(d[i], d[i + 1], d[i + 2]), b = Math.min(d[i], d[i + 1], d[i + 2]); if (a - b > 60) { const q = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4; n.set(q, (n.get(q) || 0) + 1); } }
      if (x1 < 0) { if (k < 3) { H *= 2; continue; } throw 'EMPTY'; }
      const u = 2 * H / S; out = {x: ((x0 + x1) / 2 - S / 2) * u, y: (S / 2 - (y0 + y1) / 2) * u, half: Math.max(4, Math.max(x1 - x0, y1 - y0) / 2 * u, 1)};
      const top = [...n].sort((a, b) => b[1] - a[1])[0]; out.ink = top ? '#' + [top[0] >> 8, top[0] >> 4 & 15, top[0] & 15].map(v => (v * 17).toString(16).padStart(2, '0')).join('') : '#1f4490';
      if (x0 > 3 && y0 > 3 && x1 < S - 5 && y1 < S - 5) break; H *= 2; if (H > 5000) break;
    }
    return out;
  }

  async function wrap(set, src, name) {
    const K = KIND[set]; if (!K) throw 'KIND'; const m = await measure(src), [px, py, room, kind] = K, r1 = v => Math.round(v * 10) / 10, paper = paperOf(src);
    let edge = m.ink; if (Math.abs(lum(edge) - lum(paper)) < 45) edge = lum(paper) > 125 ? '#1f4490' : '#ffd43b'; const ink = lum(edge) > 150 ? '#1c1a17' : '#ffffff', q = s => '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
    const F = PY_FONTS, FL = window.PY_FONTOPT, box = kind !== 'pin' && kind !== 'page';
    let v = `DESIGNER = "ครูซา"    # ออกแบบโดย\n${FL}NAME = ${q(kind === 'page' ? '' : (name || '').slice(0, 24))}    # ข้อความบนชิ้นงาน เว้นว่างได้\n`;
    if (kind === 'acr') v += 'QUOTE1 = "วาดด้วยโค้ด"    # คำคมด้านหลัง บรรทัดแรก\nQUOTE2 = "ด้วยใจ"    # คำคมด้านหลัง บรรทัดสอง\nFRAME = 3    # ทรงกรอบ [1 แปดเหลี่ยม|2 สี่เหลี่ยม|3 ขอบโค้ง|4 เสื้อ|5 หัวใจ]\nSIZE = 100    # ย่อขยายให้พอดีกรอบ % (90-110)\n';
    if (kind === 'cut') v += 'CUT = 2    # ทรงชิ้นงาน [1 วงกลม|2 มุมมน|3 หัวใจ|4 ดอกไม้|5 แปดเหลี่ยม]\n';
    if (set === 'พวงกุญแจ') v += 'HOLE = 4    # รูร้อยห่วง [0 ไม่เจาะ|3 รู 3 มม.|4 รู 4 มม.|5 รู 5 มม.]\n'; if (kind === 'mark') v += 'HOLE = 5    # รูร้อยเชือก [0 ไม่เจาะ|4 รู 4 มม.|5 รู 5 มม.|6 รู 6 มม.]\n';
    v += `FIT = 100    # ขนาดลาย (20-300)\nMOVEX = 50    # เลื่อนลาย ซ้าย ขวา (0-100)\nMOVEY = 50    # เลื่อนลาย ล่าง บน (0-100)\nPAPER = "${paper}"    # สีพื้น\nEDGE = "${edge}"    # สีขอบและป้าย\nINK = "${ink}"    # สีข้อความ\n`;
    const S = {
      pin: `art_mask(art_oval(0, 0, 290, 290))
art_ring(art_oval(0, 0, 281, 281), art_edge, 18)\nart_sign(0, -186, 250, 54)\nart_credit(292, -296, "right")\n`,
      page: `if art_name:\n    art_sign(0, -246, 330, 62)\nart_credit(200, -290, "right")\n`,
      cut: `def art_shape(r):
    # ทรงชิ้นงาน r = ระยะจากกลางถึงขอบ
    if art_cut == 1:
        return art_oval(0, 0, r, r)
    if art_cut == 3:
        p = []
        for i in range(90):
            a = art_math.radians(i * 4)
            p.append((r * 1.04 * art_math.sin(a) ** 3, r * 1.04 * (13 * art_math.cos(a) - 5 * art_math.cos(2 * a) - 2 * art_math.cos(3 * a) - art_math.cos(4 * a) + 2.5) / 15.5))
        return p
    if art_cut == 4:
        return [((r - 12 + 12 * art_math.cos(art_math.radians(i * 20))) * art_math.cos(art_math.radians(i * 2)), (r - 12 + 12 * art_math.cos(art_math.radians(i * 20))) * art_math.sin(art_math.radians(i * 2))) for i in range(180)]
    if art_cut == 5:
        return [(r * 1.05 * art_math.cos(art_math.radians(22.5 + i * 45)), r * 1.05 * art_math.sin(art_math.radians(22.5 + i * 45))) for i in range(8)]
    return art_round(0, 0, 2 * r, 2 * r, r * 0.2)

art_r = ${set === 'พวงกุญแจ' ? 224 : set === 'ลายเส้น' ? 268 : 278}
art_off = ${set === 'พวงกุญแจ' ? -36 : 0}
art_body = [(x, y + art_off) for x, y in art_shape(art_r)]
art_in = [(x, y + art_off) for x, y in art_shape(art_r - 9)]
art_mask(art_body)
art_ring(art_in, art_edge, 16)
art_line(art_body + art_body[:1], "#a8a8a8", 2)
art_sign(0, art_off - art_r * (0.5 if art_cut == 3 else 0.74), art_r * (0.8 if art_cut == 3 else 1.25), 58)
${set === 'พวงกุญแจ' ? `
def hole(y):
    # หูห้อยและรูร้อยห่วง (1 มม. = 11.88 หน่วย)
    if art_hole:
        r = art_hole * 5.94
        ear = max(27, r + 6)
        y = min(y, 276 - ear)
        if art_cut == 3:
            art_fill(art_round(0, y - 60, 40, 130, 18), art_edge)
        art_fill(art_oval(0, y, ear + 20, ear + 20), "#a8a8a8")
        art_fill(art_oval(0, y, ear + 18, ear + 18), art_edge)
        art_fill(art_oval(0, y, r, r), "#ffffff")

hole(226)
` : ''}art_credit(292, -296, "right")\n`,
      mark: `art_body = art_round(0, 0, 194, 580, 26)
art_mask(art_body)
art_ring(art_round(0, 0, 182, 568, 22), art_edge, 12)
art_line(art_body + art_body[:1], "#cccccc", 1)
if art_name:
    art_sign(0, -196, 160, 52)
if art_hole:
    art_fill(art_oval(0, 264, art_hole * 1.93, art_hole * 1.93), "#ffffff")
    art_line(art_oval(0, 264, art_hole * 1.93, art_hole * 1.93), "#bbbbbb", 1)
art_credit(0, -276, "center")\n`,
      acr: `art_w, art_h = [(30, 47), (28, 47), (32, 46), (28, 37), (45.5, 43.5)][art_frame - 1]
art_w = art_w * 6 * art_size / 100
art_h = art_h * 6 * art_size / 100

def art_piece(cx, pad):
    # เส้นขอบแผ่นสอดตามทรงกรอบ
    w = art_w / 2 - pad
    h = art_h / 2 - pad
    if art_frame == 1:
        return [(cx - w + 15, h), (cx + w - 15, h), (cx + w, h - 15), (cx + w, 15 - h), (cx + w - 15, -h), (cx - w + 15, -h), (cx - w, 15 - h), (cx - w, h - 15)]
    if art_frame == 5:
        p = []
        for i in range(72):
            a = art_math.radians(i * 5)
            p.append((cx + w * (0.836 * art_math.sin(a) + 0.042 * art_math.sin(2 * a) - 0.161 * art_math.sin(3 * a) - 0.017 * art_math.sin(4 * a)), h * (0.143 + 1.022 * art_math.cos(a) - 0.112 * art_math.cos(2 * a) - 0.078 * art_math.cos(3 * a) - 0.058 * art_math.cos(4 * a))))
        return p
    return [(cx - w, h), (cx + w, h), (cx + w, -h), (cx - w, -h)]

art_front = art_piece(-146, 0)
art_back = art_piece(146, 0)
art_mask(art_front)
art_ring(art_piece(-146, 5), art_edge, 7)
art_line(art_front + art_front[:1], "#a8a8a8", 1)
art_sign(-146, -62 if art_frame == 5 else 26 - art_h / 2, art_w * (0.6 if art_frame == 5 else 0.82), 36)
art_fill(art_back, art_edge)
art_panel = 104
art_fill(art_round(146, 4, art_w * (0.62 if art_frame == 5 else 0.86), art_panel, 16), "#ffffff")
art_text(146, 24, art_quote1, 22, "#1c1a17", art_w * (0.54 if art_frame == 5 else 0.78))
art_text(146, -4, art_quote2, 22, "#1c1a17", art_w * (0.54 if art_frame == 5 else 0.78))
if art_by:
    art_text(146, -38, "ออกแบบโดย " + art_by, 11, "#1c1a17", art_w * (0.5 if art_frame == 5 else 0.74))
art_line(art_back + art_back[:1], "#a8a8a8", 1)\n`}[kind];
    return `import turtle as art_turtle
import math as art_math

${HEAD}
${v}
# ===== เตรียมปากกา =====
FONTS = [${F.map(q).join(', ')}]
FONTNAME = FONTS[FONT - 1] + ", Mitr, Arial"    # ฟอนต์ที่เลือกจาก FONT
# เก็บค่าที่ตั้งไว้ เผื่อโค้ดลายใช้ชื่อซ้ำ
art_by, art_name, art_paper, art_edge, art_ink, art_font = DESIGNER, NAME, PAPER, EDGE, INK, FONTNAME
${kind === 'cut' ? 'art_cut = CUT\n' : ''}${/^HOLE = /m.test(v) ? 'art_hole = HOLE\n' : ''}${kind === 'acr' ? 'art_frame, art_size, art_quote1, art_quote2 = FRAME, SIZE, QUOTE1, QUOTE2\n' : ''}# จัดลายให้อยู่กลางและพอดีชิ้นงาน
art_mid = (${r1(m.x)}, ${r1(m.y)})    # จุดกลางของลายเดิม
art_half = ${r1(m.half)}    # ครึ่งหนึ่งของขนาดลายเดิม
art_up, art_room = ${kind === 'page' ? '(40, 176) if NAME else (0, 196)' : kind === 'mark' ? `(0, ${room})` : kind === 'acr' ? `(0, ${room})` : `(${kind === 'pin' ? 40 : 34}, ${Math.round(room * .8)}) if NAME else (0, ${room})`}    # เว้นที่ให้ป้ายข้อความ
art_k = art_half / art_room * 100 / FIT
art_x = art_mid[0] - (${px} + (MOVEX - 50) * 4) * art_k
art_y = art_mid[1] - (${py} + art_up + (MOVEY - 50) * 4) * art_k
art_turtle.setworldcoordinates(art_x - 300 * art_k, art_y - 300 * art_k, art_x + 300 * art_k, art_y + 300 * art_k)
art_turtle.tracer(0, 0)
art_pen = art_turtle.Turtle()
art_pen.hideturtle()
art_pen.speed(0)

# ===== คำสั่งช่วยวาด (ไม่ต้องแก้) =====
def art_skip(*a):
    # คำสั่งของหน้าต่างบนคอม ไม่ใช้บนเว็บ
    pass

def art_far(p):
    # ระยะจากจุด (0, 0)
    return (p[0] ** 2 + p[1] ** 2) ** 0.5

def art_go(p):
    art_pen.goto(art_x + p[0] * art_k, art_y + p[1] * art_k)

def art_fill(points, color):
    art_pen.penup()
    art_pen.pensize(0.5 * art_k)
    art_go(points[0])
    art_pen.color(color)
    art_pen.begin_fill()
    for p in points:
        art_go(p)
    art_pen.end_fill()

def art_line(points, color, size):
    art_pen.penup()
    art_go(points[0])
    art_pen.color(color)
    art_pen.pensize(size * art_k)
    art_pen.pendown()
    for p in points:
        art_go(p)
    art_pen.penup()

def art_oval(x, y, rx, ry):
    return [(x + rx * art_math.cos(art_math.radians(i * 4)), y + ry * art_math.sin(art_math.radians(i * 4))) for i in range(91)]

def art_round(x, y, w, h, r):
    # สี่เหลี่ยมมุมมน
    p = []
    for sx, sy, a in [(1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)]:
        for i in range(0, 91, 10):
            d = art_math.radians(a + i)
            p.append((x + sx * (w / 2 - r) + r * art_math.cos(d), y + sy * (h / 2 - r) + r * art_math.sin(d)))
    return p

def art_ring(points, color, size):
    art_line(points + points[:2], color, size)

def art_mask(points):
    # ลบส่วนที่เกินรอยตัด
    turn = 0
    for i in range(len(points)):
        turn = turn + points[i - 1][0] * points[i][1] - points[i][0] * points[i - 1][1]
    if turn > 0:
        points = points[::-1]
    a = points[0]
    art_fill(points + [a, (a[0], 310), (-310, 310), (-310, -310), (310, -310), (310, 310), (a[0], 310), a], "#ffffff")

def art_pt(size):
    # ขนาดตัวอักษรตามขนาดลาย
    n = size * art_k
    return int(round(n)) if n >= 12 else round(n, 2)

def art_text(x, y, message, size, color, width):
    n = 0
    for c in message:
        k = ord(c)
        if not (k == 3633 or 3636 <= k <= 3642 or 3655 <= k <= 3662):
            n = n + 1
    size = min(size, width / (max(n, 1) * 0.8))
    art_pen.penup()
    art_go((x, y - size * 0.36))
    art_pen.color(color)
    art_pen.write(message, align="center", font=(art_font, art_pt(size), "normal"))

def art_sign(x, y, w, h):
    # ป้ายข้อความ
    if art_name:
        art_fill(art_round(x, y, w + 8, h + 8, h / 2 + 4), "#ffffff")
        art_fill(art_round(x, y, w, h, h / 2), art_edge)
        art_text(x, y, art_name, h * 0.64, art_ink, w - h * 0.5)

def art_credit(x, y, side):
    if art_by:
        art_pen.penup()
        art_go((x, y))
        art_pen.color("#444444")
        art_pen.write("ออกแบบโดย " + art_by, align=side, font=(art_font, art_pt(10), "normal"))

art_fill([(-310, 310), (310, 310), (310, -310), (-310, -310)], art_paper)
art_turtle.update()

${BEGIN}${tame(src).replace(/\s+$/, '')}${END}
# ===== กรอบชิ้นงาน =====
for art_i in art_turtle.Screen().turtles():
    art_i.hideturtle()
art_turtle.update()
${S}art_turtle.update()
`;
  }
  window.PyWrap = {KIND, NEED, HEAD, wrap, unwrap, ready, clean};
})();

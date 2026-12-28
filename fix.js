// เติมคำสั่ง turtle ที่ Skulpt ยังขาด ให้โค้ดทั่วไปรันได้ในทุกหน้า
(() => {
function patch() {
  const files = Sk.builtinFiles.files, T = 'src/lib/turtle.js';
  let s = files[T];
  const swap = (a, b) => { s = s.replace(a, () => b); };
  // สีแบบ 0-255 ใช้ได้เลยแม้ตั้ง colormode ที่จอหรือที่โมดูล
  swap('void 0!==n&&(t=[t,n,s,l]),', 'void 0!==n&&(t=[t,n,s,l]),t.constructor===Array&&(t=t.slice(),255!==e&&t.slice(0,3).some(function(q){return q>1})&&(e=255)),');
  // ขนาดจอกำหนดจากหน้าเว็บ (ดู sizeOf) ภาพจะได้ไม่บิด
  swap('e.$setup=function(e,t,r,n){', 'e.$colormode=function(e){},e.$colormode.minArgs=0,e.$colormode.co_varnames=["cmode"],e.$setup=function(e,t,r,n){return;');
  swap('e.$title=function(e){document.title=e}', 'e.$title=function(e){}');
  swap('e.$bye=function(){return Sk.TurtleGraphics.reset()}', 'e.$bye=function(){}');
  s = s.replace(/e\.\$exitonclick=function\(\)\{.*?\},!1\)\}/, 'e.$exitonclick=function(){}');
  swap('addModuleMethod(Screen,y,"$title",getScreen)', 'addModuleMethod(Screen,y,"$title",getScreen),Screen.prototype.$onkeypress=Screen.prototype.$onkeyrelease=Screen.prototype.$onkey,Screen.prototype.$onscreenclick=Screen.prototype.$onclick,["exitonclick","colormode","bgcolor","setup","onkey","onkeypress","onkeyrelease","listen","ontimer","onscreenclick","setworldcoordinates","register_shape","addshape"].forEach(function(n){Screen.prototype["$"+n]&&addModuleMethod(Screen,y,"$"+n,getScreen)})');
  swap('lineScale=a(s(l.xScale),s(l.yScale))', 'lineScale=1');
  swap('/^\\d+$/.test(l)', '/^[\\d.]+$/.test(l)');
  files[T] = s;
  files['src/lib/colorsys.py'] = `
def hsv_to_rgb(h, s, v):
    if s == 0:
        return (v, v, v)
    i = int(h * 6.0)
    f = h * 6.0 - i
    p = v * (1.0 - s)
    q = v * (1.0 - s * f)
    t = v * (1.0 - s * (1.0 - f))
    return [(v, t, p), (q, v, p), (p, v, t), (p, q, v), (t, p, v), (v, p, q)][i % 6]

def rgb_to_hsv(r, g, b):
    hi = max(r, g, b)
    d = hi - min(r, g, b)
    if d == 0:
        return (0.0, 0.0, hi)
    if hi == r:
        h = (g - b) / float(d)
    elif hi == g:
        h = 2.0 + (b - r) / float(d)
    else:
        h = 4.0 + (r - g) / float(d)
    return ((h / 6.0) % 1.0, d / float(hi), hi)

def hls_to_rgb(h, l, s):
    a = s * min(l, 1.0 - l)
    def f(n):
        k = (n + h * 12.0) % 12.0
        return l - a * max(-1.0, min(k - 3.0, 9.0 - k, 1.0))
    return (f(0), f(8), f(4))
`;
}

let done = false;
window.skFix = () => { if (done || typeof Sk === 'undefined' || !Sk.builtinFiles) return; done = true; patch(); };
skFix();
})();

"""用 img/logo/logo.jpg 產生網站各平台圖示到 frontend/public/。

換 LOGO 時覆蓋 logo.jpg 後執行：python scripts/make_icons.py
來源是白底 JPG：圓形杯身外的白色當背景去掉，邊緣依深咖啡色反推透明度。
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'img' / 'logo' / 'logo.jpg'
OUT = ROOT / 'frontend' / 'public'

BROWN = (73, 53, 44)      # LOGO 外框與杯耳
CREAM = (255, 247, 238)   # 實心底色用，接近 LOGO 的奶油色但更淡，外框才看得出來


def cut_logo():
    """回傳去背、裁到邊界的 RGBA LOGO。"""
    im = Image.open(SRC).convert('RGB')
    gray = im.convert('L')
    x0, y0, x1, y1 = gray.point(lambda v: 255 if v < 240 else 0).getbbox()
    # 杯身是正圓，高度即直徑；圓心在上下邊界中點、左邊界加半徑
    r = (y1 - y0) / 2
    cx, cy = x0 + r, y0 + r
    brown_l = 0.299 * BROWN[0] + 0.587 * BROWN[1] + 0.114 * BROWN[2]

    out = Image.new('RGBA', im.size)
    src, dst = im.load(), out.load()
    for y in range(im.height):
        for x in range(im.width):
            p = src[x, y]
            if math.hypot(x + 0.5 - cx, y + 0.5 - cy) < r - 3:
                dst[x, y] = p + (255,)
                continue
            # 圓外只有深咖啡（外框、杯耳）與白底，依亮度反推透明度
            l = 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]
            a = max(0.0, min(1.0, (255 - l) / (255 - brown_l)))
            dst[x, y] = BROWN + (round(a * 255),)
    return out.crop(out.getbbox())


def place(logo, size, box, bg=None):
    """把 LOGO 等比縮到 box×box 內、置中於 size×size 畫布。"""
    canvas = Image.new('RGBA', (size, size), bg + (255,) if bg else (0, 0, 0, 0))
    scale = box / max(logo.size)
    w, h = round(logo.width * scale), round(logo.height * scale)
    canvas.alpha_composite(logo.resize((w, h), Image.LANCZOS), ((size - w) // 2, (size - h) // 2))
    return canvas


def maskable(logo, size):
    """Android 會把 maskable 圖示裁成圓形等形狀，安全區是中央直徑 80% 的圓。"""
    diag = math.hypot(*logo.size)
    box = size * 0.78 * max(logo.size) / diag
    return place(logo, size, box, CREAM)


def og_image(logo):
    """社群分享縮圖 1200×630（LINE、Facebook、Discord 等）。"""
    W, H = 1200, 630
    img = Image.new('RGBA', (W, H), CREAM + (255,))
    mark = place(logo, 420, 400)
    img.alpha_composite(mark, (90, (H - 420) // 2))
    d = ImageDraw.Draw(img)
    fonts = Path('C:/Windows/Fonts')
    title = ImageFont.truetype(str(fonts / 'msjhbd.ttc'), 104)
    sub = ImageFont.truetype(str(fonts / 'msjh.ttc'), 44)
    d.text((560, 205), '啡你莫屬', font=title, fill=BROWN)
    d.text((566, 345), 'CafeMatch', font=sub, fill=(150, 116, 100))
    d.text((566, 410), '找到最適合你的咖啡廳', font=sub, fill=BROWN)
    return img.convert('RGB')


def main():
    logo = cut_logo()
    rgb = lambda im: im.convert('RGB')
    place(logo, 512, 480).save(OUT / 'favicon.png', optimize=True)
    place(logo, 256, 240).save(OUT / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (256, 256)])
    # iOS 會把透明處填黑，所以用實心底
    rgb(place(logo, 180, 148, CREAM)).save(OUT / 'apple-touch-icon.png', optimize=True)
    place(logo, 192, 180).save(OUT / 'pwa-192x192.png', optimize=True)
    place(logo, 512, 480).save(OUT / 'pwa-512x512.png', optimize=True)
    rgb(maskable(logo, 512)).save(OUT / 'pwa-maskable-512x512.png', optimize=True)
    og_image(logo).save(OUT / 'og-image.png', optimize=True)
    print('done')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
# Build 16 portrait slide frames (1080x1920) for the Khazna explainer video.
import json, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, H = 1080, 1920
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "slides")
os.makedirs(OUT, exist_ok=True)

def ar(text):
    # raqm does shaping + bidi natively; pass raw logical text
    return text

F_REG = "/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf"
F_BOLD = "/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf"
F_KUFI = "/usr/share/fonts/truetype/noto/NotoKufiArabic-Bold.ttf"
F_EMOJI = "/tmp/emoji-cbdt.ttf"
F_LATIN = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def font(path, size):
    return ImageFont.truetype(path, size)

def rtext(draw, cx, y, text, fnt, fill, anchor="mm"):
    draw.text((cx, y), ar(text), font=fnt, fill=fill, anchor=anchor, direction="rtl", language="ar")

def make_bg():
    img = Image.new("RGB", (W, H), "#f6f8fc")
    # soft premium gradient: white top -> pale mint bottom
    top = (255, 255, 255); bot = (222, 245, 236)
    grad = Image.new("RGB", (1, H))
    for i in range(H):
        t = i / H
        grad.putpixel((0, i), tuple(int(top[c] + (bot[c] - top[c]) * t) for c in range(3)))
    grad = grad.resize((W, H))
    img = Image.blend(img, grad, 0.85)
    # soft decorative blobs
    blob = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(blob)
    bd.ellipse([W-420, -220, W+220, 420], fill=(16, 163, 127, 26))
    bd.ellipse([-320, H-560, 260, H+60], fill=(16, 163, 127, 20))
    bd.ellipse([-200, 300, 200, 700], fill=(120, 200, 255, 16))
    blob = blob.filter(ImageFilter.GaussianBlur(60))
    img = Image.alpha_composite(img.convert("RGBA"), blob)
    return img

def draw_logo(draw):
    # simple brand mark: rounded square + خزنة wordmark
    x, y, s = 70, 66, 96
    draw.rounded_rectangle([x, y, x+s, y+s], radius=26, fill="#10a37f")
    draw.text((x+s/2, y+s/2), "خ", font=font(F_KUFI, 54), fill="white", anchor="mm", direction="rtl", language="ar")
    rtext(d if False else draw, x+s+28, y+s/2, "خزنة", font(F_KUFI, 58), "#123b31", anchor="lm")

def slide_frame(spec, total):
    img = make_bg()
    d = ImageDraw.Draw(img)
    draw_logo(d)
    # big icon chip
    cx, cy, r = W//2, 640, 210
    d.ellipse([cx-r, cy-r, cx+r, cy+r], fill=(255, 255, 255))
    d.ellipse([cx-r, cy-r, cx+r, cy+r], outline="#d7efe6", width=8)
    # subtle inner ring
    d.ellipse([cx-r+26, cy-r+26, cx+r-26, cy+r-26], outline="#eafaf4", width=4)
    icon_size = 109
    try:
        ef = ImageFont.truetype(F_EMOJI, icon_size)
        chip = Image.new("RGBA", (icon_size*2, icon_size*2), (0,0,0,0))
        cd = ImageDraw.Draw(chip)
        cd.text((icon_size, icon_size), spec["icon"], font=ef, anchor="mm", embedded_color=True)
        bbox = chip.getbbox()
        if bbox: chip = chip.crop(bbox)
        target = 300
        chip = chip.resize((target, target), Image.LANCZOS)
        img.alpha_composite(chip, (cx - target//2, cy - target//2))
    except Exception as e:
        print("emoji fallback:", e)
        rtext(d, cx, cy, spec["icon"], font(F_REG, icon_size), "#10a37f")
    # title
    rtext(d, W//2, 1000, spec["title"], font(F_KUFI, 96), "#0f2e26")
    # divider
    d.rounded_rectangle([W//2-90, 1064, W//2+90, 1072], radius=4, fill="#10a37f")
    # bullets (RTL: text right-aligned, check on right side)
    by = 1180
    for b in spec["bullets"]:
        d.text((W-120, by), "✓", font=font(F_LATIN, 54), fill="#10a37f", anchor="rm")
        rtext(d, W-190, by, b, font(F_REG, 52), "#28443b", anchor="rm")
        by += 108
    # footer progress dots
    n = spec["n"]
    dot_y = H - 150
    gap = 34
    total_w = (total-1)*gap
    for i in range(1, total+1):
        x = W//2 - total_w/2 + (i-1)*gap
        col = "#10a37f" if i == n else "#cfe8de"
        rr = 9 if i == n else 7
        d.ellipse([x-rr, dot_y-rr, x+rr, dot_y+rr], fill=col)
    rtext(d, W//2, H-90, "خزنة — شرح الموقع", font(F_REG, 34), "#9db8ae")
    return img.convert("RGB")

def main():
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "video-script.json"), encoding="utf-8") as f:
        data = json.load(f)
    slides = data["slides"]
    for s in slides:
        frame = slide_frame(s, len(slides))
        p = os.path.join(OUT, f"slide-{s['n']:02d}.png")
        frame.save(p, quality=92)
        print("wrote", p)
if __name__ == "__main__":
    main()

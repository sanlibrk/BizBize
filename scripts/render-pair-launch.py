"""Render the static iOS launch artwork from the existing in-app mascots (Pillow)."""
import math
from pathlib import Path

from PIL import Image, ImageDraw

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
image = Image.new('RGBA', (720, 720))
draw = ImageDraw.Draw(image)
draw.ellipse((52, 168, 668, 552), fill='#97557926')

def heart(x, y, width, color):
    points = [(16 * math.sin(t)**3,
               -(13*math.cos(t) - 5*math.cos(2*t) - 2*math.cos(3*t) - math.cos(4*t)))
              for t in (2 * math.pi * i / 96 for i in range(96))]
    draw.polygon([(x + a * width / 32, y + b * width / 32) for a, b in points], fill=color)

for x, y, width in [(110, 348, 18), (149, 210, 43), (194, 491, 30),
                    (286, 182, 21), (360, 353, 65), (432, 498, 18),
                    (555, 214, 33), (590, 463, 48), (633, 322, 17)]:
    heart(x, y, width, '#B65780' if x == 360 else '#C16B92AA')

for name, x in [('rex', 85), ('teddy', 394)]:
    with Image.open(ASSETS / 'pair-avatars' / f'{name}.png') as avatar:
        image.alpha_composite(avatar.convert('RGBA').resize((242, 242), Image.Resampling.LANCZOS), (x, 239))
image.save(ASSETS / 'pair-launch.png', optimize=True)

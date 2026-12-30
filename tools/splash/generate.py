import re
from pathlib import Path

FRONTEND = Path(__file__).resolve().parents[2] / 'frontend'
INDEX = FRONTEND / 'index.html'
IMAGES = FRONTEND / 'public' / 'splash'

SIZES = [(375, 667, 2), (375, 812, 3), (390, 844, 3), (393, 852, 3), (402, 874, 3), (414, 896, 2),
         (414, 896, 3), (420, 912, 3), (428, 926, 3), (430, 932, 3), (440, 956, 3)]
BACKGROUND = '#f5f5f5'
INK = '#0d0d0d'
LOGO_SIZE = 96
STROKE_RADIUS = 5
OVERSAMPLING = 3


def cubic(start, first, second, end, steps=400):
    return [tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d
                  for a, b, c, d in zip(start, first, second, end))
            for t in (step / steps for step in range(steps + 1))]


def quadratic(start, control, end):
    first = tuple(a + 2 / 3 * (b - a) for a, b in zip(start, control))
    second = tuple(a + 2 / 3 * (b - a) for a, b in zip(end, control))
    return cubic(start, first, second, end)


def line(start, end):
    return cubic(start, start, end, end)


MARK = (quadratic((33, 54), (61, 44), (63, 28)) + quadratic((63, 28), (64, 16), (54, 16))
        + quadratic((54, 16), (45, 16), (46, 32)) + line((46, 32), (46, 62))
        + quadratic((46, 62), (46, 74), (59, 74)))


def image_name(width, height, ratio):
    return f'{width * ratio}x{height * ratio}.png'


def link(width, height, ratio):
    media = f'(device-width: {width}px) and (-webkit-device-pixel-ratio: {ratio}) and (orientation: portrait)'
    href = f'/splash/{image_name(width, height, ratio)}'
    return f'    <link rel="apple-touch-startup-image" href="{href}" media="{media}" />'


def with_links(html):
    without = re.sub(r' *<link rel="apple-touch-startup-image"[^\n]*\n', '', html)
    links = ''.join(f'{link(*screen)}\n' for screen in SIZES)
    viewport = '    <meta name="viewport"'
    assert viewport in without, 'index.html lost the viewport tag the links go before'
    return without.replace(viewport, links + viewport)


def render(width, height, ratio):
    from PIL import Image, ImageDraw

    size = LOGO_SIZE * ratio
    logo = Image.new('RGB', (size * OVERSAMPLING, size * OVERSAMPLING), BACKGROUND)
    draw = ImageDraw.Draw(logo)
    unit = ratio * OVERSAMPLING
    radius = STROKE_RADIUS * unit
    for x, y in MARK:
        draw.ellipse((x * unit - radius, y * unit - radius, x * unit + radius, y * unit + radius), fill=INK)
    screen = Image.new('RGB', (width * ratio, height * ratio), BACKGROUND)
    screen.paste(logo.resize((size, size), Image.LANCZOS), ((width * ratio - size) // 2, (height * ratio - size) // 2))
    return screen.convert('P', palette=Image.ADAPTIVE, colors=64)


def main():
    IMAGES.mkdir(parents=True, exist_ok=True)
    for screen in SIZES:
        render(*screen).save(IMAGES / image_name(*screen), optimize=True)
    INDEX.write_text(with_links(INDEX.read_text(encoding='utf-8')), encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main()

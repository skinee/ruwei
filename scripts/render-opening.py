"""Render the original Ruwei prologue. Requires Pillow and imageio-ffmpeg."""

from array import array
import math
from pathlib import Path
import random
import subprocess
import tempfile
import wave

from PIL import Image, ImageChops, ImageDraw, ImageFilter
from imageio_ffmpeg import get_ffmpeg_exe


W, H, FPS, SECONDS = 960, 540, 24, 22
SCALE = 1.5
SIZE = (round(W * SCALE), round(H * SCALE))
TAU = math.tau
ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
TEAL = (108, 235, 209)
GOLD = (252, 202, 119)
INK = (5, 14, 25)
rng = random.Random(1229)
STARS = [(rng.random(), rng.random(), rng.random(), rng.random()) for _ in range(105)]


class Drawing:
    """Rasterize the original 960-unit composition directly at delivery resolution."""

    def __init__(self, image):
        self.draw = ImageDraw.Draw(image)

    @staticmethod
    def scale(points):
        if isinstance(points[0], (list, tuple)):
            return [tuple(round(p * SCALE) for p in point) for point in points]
        return tuple(round(p * SCALE) for p in points)

    def ellipse(self, xy, fill=None, outline=None, width=1):
        self.draw.ellipse(self.scale(xy), fill, outline, round(width * SCALE))

    def rounded_rectangle(self, xy, radius, fill=None, outline=None, width=1):
        self.draw.rounded_rectangle(self.scale(xy), round(radius * SCALE), fill, outline, round(width * SCALE))

    def polygon(self, xy, fill=None, outline=None, width=1):
        self.draw.polygon(self.scale(xy), fill, outline, round(width * SCALE))

    def line(self, xy, fill=None, width=1, joint=None):
        self.draw.line(self.scale(xy), fill, round(width * SCALE), joint)

    def arc(self, xy, start, end, fill=None, width=1):
        self.draw.arc(self.scale(xy), start, end, fill, round(width * SCALE))


def ease(x):
    x = max(0, min(1, x))
    return x * x * (3 - 2 * x)


def ellipse(d, x, y, rx, ry, fill=None, outline=None, width=1):
    d.ellipse((x - rx, y - ry, x + rx, y + ry), fill, outline, width)


def backdrop(x0, y0, color):
    image = Image.new("RGB", (240, 135))
    pixels = []
    for y in range(135):
        for x in range(240):
            r = ((x / 240 - x0) * 1.22) ** 2 + (y / 135 - y0) ** 2
            light = math.exp(-r * 6) * .92 + rng.random() * .035
            pixels.append(tuple(int(a + light * (b - a)) for a, b in zip(INK, color)))
    image.putdata(pixels)
    return image.resize(SIZE, Image.Resampling.BICUBIC)


LAB = backdrop(.58, .46, (37, 75, 96))
BAY = backdrop(.5, .48, (29, 83, 88))
TISSUE = backdrop(.52, .56, (55, 92, 112))


def layers(base):
    frame = base.copy()
    light = Image.new("RGB", frame.size)
    return frame, light, Drawing(frame), Drawing(light)


def composite(frame, light):
    return ImageChops.screen(frame, light.filter(ImageFilter.GaussianBlur(8 * SCALE)))


def flecks(d, time, expanding=False):
    for x, y, size, phase in STARS:
        glow = .42 + .45 * (1 + math.sin(time * 2.4 + phase * TAU)) / 2
        scale = 1 + ((time * .17 + phase) % 1) ** 2 * 2 if expanding else 1
        px = W * (.5 + (x - .5) * scale)
        py = H * (.47 + (y - .47) * scale) + math.sin(time + phase * TAU) * 7
        r = (.45 + size * 1.8) * scale
        tone = GOLD if phase < .16 else TEAL
        ellipse(d, px, py, r, r, tuple(int(c * glow) for c in tone))


def person(d, x, y, scale, guide=False, gaze=0, blink=0):
    """Draw consistent silhouettes and expressions in the lab and cabin."""
    def box(left, top, right, bottom):
        return (x + left * scale, y + top * scale, x + right * scale, y + bottom * scale)

    shell = (183, 221, 217) if guide else (243, 193, 123)
    fabric = (78, 132, 140) if guide else (149, 94, 63)
    visor = (27, 62, 77)
    d.rounded_rectangle(box(-61, 63, 61, 157), 29 * scale, fabric, INK, 3)
    d.rounded_rectangle(box(-49, 53, 49, 82), 12 * scale, shell, INK, 3)
    d.rounded_rectangle(box(-64, -60, 64, 60), 35 * scale, shell, INK, 4)
    d.rounded_rectangle(box(-52, -36, 52, 30), 25 * scale, visor, (110, 186, 180), 2)
    d.arc(box(-45, -31, 39, 18), 187, 280, (148, 222, 216), 2)
    for dx in (-19, 19):
        xx = x + (dx + gaze * 9) * scale
        ellipse(d, xx, y - 7 * scale, 5 * scale, (2.8 if blink else 8) * scale, TEAL if guide else GOLD)
    if guide:
        d.arc(box(-12, 4, 13, 21), 13, 166, (115, 234, 209), 2)
        d.line((x + 47 * scale, y - 53 * scale, x + 61 * scale, y - 79 * scale), shell, 3)
        ellipse(d, x + 61 * scale, y - 79 * scale, 6 * scale, 6 * scale, GOLD)
    else:
        d.line((x - 9 * scale, y + 72 * scale, x + 18 * scale, y + 90 * scale), GOLD, 6)
        d.rounded_rectangle(box(15, 95, 37, 111), 3 * scale, (230, 185, 112), INK, 2)


def arm(d, shoulder, elbow, hand, color):
    d.line((shoulder, elbow, hand), INK, 20, "curve")
    d.line((shoulder, elbow, hand), color, 14, "curve")
    ellipse(d, *hand, 9, 9, (205, 223, 217), INK, 2)


def notebook(d, x, y, opened=False):
    d.rounded_rectangle((x - 40, y - 27, x + 40, y + 27), 5, (41, 84, 85), INK, 3)
    if opened:
        d.polygon([(x - 35, y - 21), (x, y - 18), (x + 35, y - 21), (x + 35, y + 21),
                   (x, y + 24), (x - 35, y + 21)], fill=(242, 220, 167))
        d.line((x, y - 18, x, y + 23), (130, 102, 68), 2)
        for yy in (-9, 0, 9):
            d.line((x + 7, y + yy, x + 28, y + yy), (107, 127, 112), 1)
        d.arc((x - 28, y - 12, x - 9, y + 5), 190, 380, (81, 117, 109), 2)
        ellipse(d, x - 19, y + 12, 2, 2, (81, 117, 109))
    else:
        ellipse(d, x, y, 13, 13, outline=GOLD, width=2)
        ellipse(d, x, y, 4, 4, fill=GOLD)


def lab(time):
    frame, light, d, g = layers(LAB)
    x, y = 375 + 26 * ease(time / 3.6), 245
    flecks(d, time * .22)
    d.polygon([(0, 0), (W, 0), (W, 47), (753, 35), (41, 100), (0, 127)], fill=INK)
    d.polygon([(0, 320), (W, 366), (W, H), (0, H)], fill=(9, 24, 39))
    for i in range(6):
        yy = 369 + i * i * 6
        d.line((0, yy + 12, W, yy - 15), fill=(22, 48, 65))
    d.polygon([(55, 100), (631, 79), (676, 382), (57, 384)], fill=(9, 25, 42), outline=(60, 105, 117), width=3)
    for xx in range(93, 638, 32):
        d.line((xx, 112, xx, 354), fill=(22, 47, 62))
    for yy in range(126, 360, 26):
        d.line((72, yy, 631, yy), fill=(22, 47, 62))
    for k in range(6):
        ry, rx = 39 + k * 8, 118 + k * 10
        yy = y - 54 + k * 20
        shade = (55 + k * 9, 118 + k * 15, 132 + k * 12)
        if k == 3:
            for angle in range(22, 342, 22):
                d.arc((x - rx, yy - ry, x + rx, yy + ry), angle, angle + 10, GOLD, 2)
            ellipse(g, x, yy, 81, 17, fill=(42, 24, 4))
        else:
            ellipse(d, x, yy, rx, ry, outline=shade, width=2)
            d.arc((x - rx + 11, yy - ry + 5, x + rx - 11, yy + ry - 5), 25, 205, shade, 1)
    beam = int(120 + (time * 84) % 226)
    d.line((83, beam, 636, beam - 13), TEAL, 2)
    g.line((83, beam, 636, beam - 13), (21, 115, 96), 8)
    ellipse(d, 144, 153, 21, 21, outline=GOLD, width=2)
    d.line((144, 141, 144, 154), GOLD, 3)
    ellipse(d, 144, 161, 2, 2, GOLD)
    # Xiaoyu at the console, lit from the scan monitor.
    yy = 272 + 3 * math.sin(time * 2.5)
    d.polygon([(703, yy + 52), (804, yy + 44), (864, 409), (695, 433)], fill=(84, 118, 135), outline=(152, 198, 201), width=3)
    d.rounded_rectangle((687, yy - 59, 808, yy + 57), 31, (169, 206, 206), (5, 17, 30), 4)
    d.rounded_rectangle((687, yy - 43, 774, yy + 19), 18, (18, 51, 66), (104, 213, 200), 3)
    ellipse(d, 718, yy - 12, 4, 8, TEAL)
    ellipse(d, 740, yy - 12, 4, 8, TEAL)
    d.line((785, yy - 61, 796, yy - 87), (133, 175, 178), 3)
    ellipse(d, 796, yy - 87, 5, 5, GOLD)
    d.polygon([(661, 396), (814, 386), (898, 429), (742, 447)], fill=(21, 54, 67), outline=(96, 170, 167), width=2)
    g.line((653, 395, 790, 395), (11, 123, 97), 9)
    # The explorer steps close to the scan and points out the missing layer.
    x0 = 167 + 39 * ease(time / 1.4)
    lift = ease((time - .8) / .95)
    person(d, x0, 323, 1.14, gaze=1, blink=time % 3.2 > 3.03)
    arm(d, (x0 + 47, 418), (x0 + 91, 399 - lift * 68), (x0 + 130, 385 - lift * 101), (187, 142, 101))
    return composite(frame, light)


def briefing(time):
    frame, light, d, g = layers(LAB)
    flecks(d, time * .24)
    d.rounded_rectangle((283, 62, 683, 302), 22, (9, 28, 42), (61, 123, 129), 3)
    for n in range(6):
        yy = 91 + n * 33
        if n == 3:
            for segment in range(398, 565, 19):
                d.line((segment, yy, segment + 8, yy), GOLD, 2)
        else:
            d.line((343, yy, 618, yy), (47, 101, 112), 2)
        for x in (340, 618):
            ellipse(d, x, yy, 3, 3, TEAL if n != 3 else GOLD)
    ellipse(g, 480, 184, 144, 76, fill=(6, 49, 42))
    d.polygon([(0, 449), (W, 449), (W, H), (0, H)], fill=(8, 21, 33))
    x1 = 265 + 27 * ease(time / 2)
    x2 = 686 - 24 * ease(time / 2)
    person(d, x1, 265 + math.sin(time * 2) * 3, 1.24, gaze=1)
    person(d, x2, 250 + math.sin(time * 2 + 1) * 3, 1.25, guide=True, gaze=-1)
    d.polygon([(271, 396), (712, 390), (797, 469), (200, 469)], fill=(30, 68, 81), outline=(81, 143, 143), width=3)
    transfer = ease((time - .45) / 2.2)
    book_x = 589 - transfer * 175
    book_y = 391 - math.sin(transfer * math.pi) * 58
    arm(d, (x2 - 54, 345), (x2 - 85, 377), (max(book_x + 39, 516), book_y), (126, 178, 181))
    arm(d, (x1 + 57, 356), (x1 + 92, 396), (min(book_x - 38, 420), book_y + 7), (183, 129, 85))
    notebook(d, book_x, book_y, opened=time > 2.8)
    if time > 3:
        offset = 5 + math.sin(time * 11) * 4
        d.line((book_x + 17, book_y - 29, book_x + offset, book_y + 6), GOLD, 4)
    return composite(frame, light)


def cabin(time):
    frame, light, d, g = layers(BAY)
    d.rounded_rectangle((153, 38, 810, 465), 96, (9, 26, 40), (91, 144, 146), 6)
    d.rounded_rectangle((178, 56, 784, 440), 81, (22, 57, 68), (42, 110, 115), 3)
    for x in range(236, 750, 46):
        ellipse(d, x, 84, 7, 4, (41, 110, 108))
    for x in (316, 645):
        d.rounded_rectangle((x - 109, 150, x + 109, 449), 35, (10, 30, 49), (68, 115, 129), 3)
    person(d, 319, 244, 1.28, gaze=1)
    person(d, 641, 230, 1.28, guide=True, gaze=-1)
    notch = ease(time / 1.2)
    buckle_x, buckle_y = 350, 410
    belt_end = 284 + notch * 67
    d.line((247, 313, belt_end, buckle_y), (9, 20, 33), 21)
    d.line((247, 313, belt_end, buckle_y), (104, 173, 169), 12)
    d.line((567, 300, 680, 403), (9, 20, 33), 19)
    d.line((567, 300, 680, 403), (95, 143, 151), 11)
    arm(d, (586, 326), (504, 366), (405 + (1 - notch) * 19, 404), (128, 181, 185))
    notebook(d, 398, 379)
    d.rounded_rectangle((buckle_x - 14, buckle_y - 10, buckle_x + 14, buckle_y + 10), 4, GOLD, INK, 3)
    shine = max(0, 1 - abs(time - 1.35) * 2.8)
    if shine:
        ellipse(g, buckle_x, buckle_y, 30, 21, fill=(153, 96, 26))
        for dx, dy in ((-1, -1), (0, -1), (1, -1), (1, 1)):
            d.line((buckle_x + dx * 16, buckle_y + dy * 13,
                    buckle_x + dx * (20 + 16 * shine), buckle_y + dy * (18 + 15 * shine)), GOLD, 2)
    d.polygon([(0, 446), (960, 448), (960, 540), (0, 540)], fill=(7, 21, 35))
    return composite(frame, light)


def capsule(frame, x, y, scale, tilt=0):
    size = (182, 206)
    image = Image.new("RGBA", tuple(round(v * SCALE) for v in size))
    p = Drawing(image)
    p.polygon([(36, 121), (15, 172), (52, 165), (63, 129)], fill=(72, 119, 133), outline=(7, 27, 45), width=3)
    p.polygon([(145, 121), (165, 172), (130, 165), (120, 129)], fill=(72, 119, 133), outline=(7, 27, 45), width=3)
    p.rounded_rectangle((40, 20, 143, 165), 39, (165, 203, 203), (9, 28, 43), 4)
    p.rounded_rectangle((53, 38, 130, 104), 26, (24, 70, 86), (95, 200, 198), 3)
    p.arc((60, 43, 124, 88), 184, 305, (148, 228, 218), 3)
    for px, tint in ((75, GOLD), (105, TEAL)):
        ellipse(p, px, 73, 10, 9, tint, (7, 27, 45), 1)
        p.rounded_rectangle((px - 7, 71, px + 7, 77), 3, (27, 61, 75))
    p.rounded_rectangle((55, 117, 128, 140), 9, (46, 78, 95))
    for px in (71, 91, 112):
        ellipse(p, px, 128, 4, 4, GOLD)
    p.polygon([(67, 164), (115, 164), (101, 194), (91, 204), (80, 192)], fill=(*TEAL, 147))
    image = image.resize((round(size[0] * scale * SCALE), round(size[1] * scale * SCALE)), Image.Resampling.LANCZOS)
    if tilt:
        image = image.rotate(tilt, Image.Resampling.BICUBIC, expand=True)
    frame.paste(image, (round(x * SCALE - image.width / 2), round(y * SCALE - image.height / 2)), image)


def bay(time):
    frame, light, d, g = layers(BAY)
    phase = ease(time / 4.4)
    for side in (-1, 1):
        x = 480 + side * 237
        d.polygon([(x, 0), (x + side * 242, 0), (x + side * 242, H), (x - side * 35, H)], fill=(8, 23, 37))
        for n in range(8):
            d.line((x + n * side * 25, 9, x + n * side * 33 - side * 32, H), fill=(26, 62, 74), width=2)
    x, y, radius = 480, 261, 146 + 38 * phase
    for row in range(4):
        ellipse(d, x, y, radius - row * 11, (radius - row * 11) * .96, outline=(26 + row * 7, 96 + row * 13, 105 + row * 11), width=2)
    for n in range(36):
        a = n * TAU / 36 + time * .22
        u, v = math.cos(a), math.sin(a)
        color = GOLD if n % 6 == 0 else TEAL
        d.line((x + u * (radius - 4), y + v * (radius - 4), x + u * (radius + 5), y + v * (radius + 5)), color, 2)
    d.arc((x - radius, y - radius, x + radius, y + radius), 180 + time * 63, 265 + time * 63, TEAL, 5)
    ellipse(g, x, y, radius, radius, outline=(33, 167, 149), width=12)
    ellipse(d, x, 451, 167, 20, fill=(12, 37, 51), outline=(50, 109, 117), width=2)
    ellipse(g, x, 448, 110, 13, fill=(21, 107, 98))
    flecks(d, time)
    capsule(frame, x, y - 9 - phase * 21 + math.sin(time * 3) * 4, .85 + phase * .47)
    return composite(frame, light)


def tissue(time):
    frame, light, d, g = layers(TISSUE)
    progress = ease(time / 5.8)
    # Curved fibers pass near the lens while the smaller station resolves in the distance.
    for n in range(11):
        angle = n * TAU / 11 + .15
        phase = (n * .29 + time * .15) % 1
        ux, uy = math.cos(angle), math.sin(angle)
        vx, vy = -uy, ux
        start = 96 + phase * 63
        curve = [(480 + ux * (start + j * 13) + vx * math.sin(j * .19 + angle) * 29,
                  263 + uy * (start + j * 13) + vy * math.sin(j * .19 + angle) * 29) for j in range(37)]
        color = (43 + n * 2, 82 + n * 5, 106 + n * 4)
        d.line(curve, color, max(2, int(3 + phase * 19)))
        for j in (7, 16, 29):
            px, py = curve[j]
            d.line((px, py, px + vx * 54 + ux * 28, py + vy * 54 + uy * 28), color, 3)
            ellipse(d, px, py, 4 + phase * 4, 3 + phase * 3, outline=TEAL)
    flecks(d, time, expanding=True)
    x, y, s = 480, 305, .32 + progress * 1.15
    for i in range(3, -1, -1):
        dx, dy = (-118 + i * 79) * s, (36 + (i % 2) * 24) * s
        ellipse(d, x + dx, y + dy, 56 * s, 14 * s, fill=(23, 62, 74), outline=(98, 181, 176), width=2)
        ellipse(g, x + dx, y + dy, 30 * s, 6 * s, fill=(22, 104, 86))
    for n in (0, 1, 2):
        ellipse(d, x, y - 18 * s, (56 - n * 8) * s, (49 - n * 7) * s, outline=TEAL, width=2)
    ellipse(g, x, y - 18 * s, 49 * s, 42 * s, outline=(55, 159, 141), width=6)
    capsule(frame, 482 - 132 * (1 - progress), 220 + progress * 42, .23 + .45 * (1 - progress), -13 * (1 - progress))
    return composite(frame, light)


def frame_at(time):
    if time < 4.2:
        return lab(time)
    if time < 8.2:
        return briefing(time - 4.2)
    if time < 11.8:
        return cabin(time - 8.2)
    if time < 16.2:
        return bay(time - 11.8)
    if time < 16.62:
        blend = ease((time - 16.2) / .42)
        blend_frame = Image.blend(bay(4.4), tissue(time - 16.2), blend)
        return Image.blend(blend_frame, Image.new("RGB", SIZE, (172, 239, 221)), .14 * math.sin(blend * math.pi))
    return tissue(time - 16.2)


def score(path):
    rate = 32000
    samples = array("h")
    notes = [(0, 220), (2.1, 329.63), (4.2, 261.63), (6.1, 392), (8.2, 293.66),
             (9.55, 659.25), (13.4, 330), (14.4, 392), (15.4, 523.25), (16.2, 659.25),
             (17.9, 440), (19.3, 523.25), (20.5, 659.25)]
    for i in range(rate * SECONDS):
        t = i / rate
        env = ease(t / .65) * ease((SECONDS - t) / 1.2)
        bed = sum(math.sin(TAU * f * t + .15 * math.sin(TAU * .21 * t)) for f in (55, 82.41, 110)) * .034
        bell = 0
        for start, hz in notes:
            dt = t - start
            if 0 <= dt < 3:
                bell += ease(dt / .04) * math.exp(-dt * 2) * .105 * (
                    math.sin(TAU * hz * dt) + .23 * math.sin(TAU * hz * 2.01 * dt)
                )
        samples.append(int((bed + bell) * env * 32767))
    with wave.open(str(path), "wb") as f:
        f.setparams((1, 2, rate, 0, "NONE", "not compressed"))
        f.writeframes(samples.tobytes())


if __name__ == "__main__":
    ASSETS.mkdir(exist_ok=True)
    frame_at(6.8).save(ASSETS / "opening-poster.webp", quality=91)
    with tempfile.TemporaryDirectory() as scratch:
        audio = Path(scratch) / "score.wav"
        score(audio)
        args = [get_ffmpeg_exe(), "-hide_banner", "-loglevel", "error", "-y",
                "-f", "rawvideo", "-pixel_format", "rgb24", "-video_size", f"{SIZE[0]}x{SIZE[1]}",
                "-framerate", str(FPS), "-i", "-", "-i", str(audio), "-c:v", "libx264",
                "-crf", "17", "-preset", "fast", "-pix_fmt", "yuv420p", "-c:a", "aac",
                "-b:a", "80k", "-movflags", "+faststart", str(ASSETS / "opening.mp4")]
        with subprocess.Popen(args, stdin=subprocess.PIPE) as ffmpeg:
            for i in range(SECONDS * FPS):
                ffmpeg.stdin.write(frame_at(i / FPS).tobytes())
            ffmpeg.stdin.close()
            if ffmpeg.wait():
                raise RuntimeError("Opening video encoding failed")

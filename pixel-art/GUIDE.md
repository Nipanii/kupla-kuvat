# Habbo-style pixel art: guide for an AI assistant

Give this whole file to your AI assistant. It covers furni in general and wired boxes in detail.
Numbers marked "measured" come from real hotel sprites. The rest is practical advice.

Everything in one zip (guide, blank templates, example picture): https://nipanii.github.io/kupla-kuvat/pixel-art/pixel-art-kit.zip

## How to work (read this first)

1. **Draw with code, pixel by pixel** (for example Python + Pillow). Describe shapes as text grids, one character per pixel. Do not use an image generation model for the final sprite: it rarely lands on an exact pixel grid. It is fine for ideas.
2. **Start from a real sprite or a blank template** when you can. The case, light and outline are then already right, and you only draw the new part.
3. **Work at 1x.** One art pixel is one screen pixel. Never draw at half size and scale up.
4. **After every version, look at your own result**: enlarge it 5x with nearest-neighbour, put it next to a real hotel sprite, and also look at it at 1x. Fix what looks off and repeat. The first try is rarely good.
5. Save as PNG with a transparent background. No JPG, no resizing, no smoothing.

## General rules

| Rule | Value |
|---|---|
| Outline | pure black `#000000`, exactly 1 px, around the whole object (measured: 77-94 % of edge pixels on furni). Glass, ice, water and vapour may skip it |
| Projection | 2:1 isometric: slanted lines go 2 px sideways for every 1 px up or down. Never 45 degrees |
| Floor tile | 64 x 32 px diamond |
| Light | top face brightest, left face about 87 % of the top, right face about 70 % (measured on building blocks) |
| Shading | flat steps in narrow bands, often 1 px wide. No gradients, blur, glow or anti-aliasing |
| Colours | about 12-24 per furni plus black (measured medians) |
| Highlights | 1-4 light pixels on an edge or corner |
| Transparency | only for glass, water and light. Otherwise a pixel is fully solid or fully empty |
| Shadow | do not paint a floor shadow into the sprite, the game uses a separate layer |
| Dithering | rare |

**Sizes (measured):** standing avatar about 32 x 84 px, head 31 x 34 px, most chairs 40-80 px tall, sofa 85-93 px tall, shelf 117-125 px tall. Furni catalogue icons are about 30 x 30 px or smaller and are drawn separately, not shrunk from the big sprite.

### Common mistakes

- Everything drawn as 2x2 blocks (made at half size, then enlarged)
- Soft or semi-transparent edges
- Smooth gradients instead of flat bands
- 45 degree lines
- Too much detail: if it cannot be read at 1x, remove it
- Mirroring a sprite that has letters or numbers on it

## Wired boxes

The case tells the player the **type**. The front panel and the icon tell what the box **does**. Never invent a new case, only change the panel.

| Type | Case | Sprite size | Anchor x,y |
|---|---|---|---|
| Trigger | brown wood, glass lid | 64 x 51 | 32,34 (some 31,34) |
| Effect | grey metal, glass lid | 64 x 51 | 32,34 |
| Condition | white, glass lid | 64 x 49 | 32,33 |
| Negative condition | black, yellow tape on the lid | 64 x 49 | 32,33 |
| Add-on | low case, glass lid | 64 x 41 | 31,25 |
| Selector | tall dark case with a screen | 64 x 63 | 32,46 |
| Variable | tallest, grey | 64 x 71 | 32,54 |

The anchor is the point of the image that sits on the furni's position in the room. Keep the template's canvas size and the anchor stays right.

**A complete box needs:**

- **Idle** image
- **Triggered** image: same box, brighter glass and brighter panel symbols
- **Both angles**: panel facing left, and panel facing right
- **Icon**, 30 x 30 px

Glass colours, idle to triggered: `#029d95` to `#12c1b7`, `#66c1be` to `#75e5e2`, `#97d7d3` to `#9de6e2`.

### Blank templates (1x PNG)

| File | Panel or drawing area |
|---|---|
| [templates/effect_box_idle.png](https://nipanii.github.io/kupla-kuvat/pixel-art/templates/effect_box_idle.png), [templates/effect_box_triggered.png](https://nipanii.github.io/kupla-kuvat/pixel-art/templates/effect_box_triggered.png) | green screen: x0=4, y0=22, W=24, H=9 |
| [templates/condition_box_idle.png](https://nipanii.github.io/kupla-kuvat/pixel-art/templates/condition_box_idle.png), [templates/condition_box_triggered.png](https://nipanii.github.io/kupla-kuvat/pixel-art/templates/condition_box_triggered.png) | blue screen: x0=4, y0=19, W=27, H=13 |
| [templates/trigger_box_idle.png](https://nipanii.github.io/kupla-kuvat/pixel-art/templates/trigger_box_idle.png), [templates/trigger_box_triggered.png](https://nipanii.github.io/kupla-kuvat/pixel-art/templates/trigger_box_triggered.png) | wooden panel, no blank screen |
| [templates/effect_icon.png](https://nipanii.github.io/kupla-kuvat/pixel-art/templates/effect_icon.png) | x 4-25, y 6-23, background `#737373` |
| [templates/condition_icon.png](https://nipanii.github.io/kupla-kuvat/pixel-art/templates/condition_icon.png) | x 4-25, y 7-23, background `#d5d8e1` |

All templates enlarged 5x: https://nipanii.github.io/kupla-kuvat/pixel-art/templates-preview.png

![Blank wired templates](https://nipanii.github.io/kupla-kuvat/pixel-art/templates-preview.png)

### Drawing on the slanted panel

The panel is seen at an angle, so a flat picture must be skewed. Draw it as a normal flat grid with column `u` and row `v`, then place each pixel here:

```
x = x0 + u
y = y0 + (u + 1) // 2 + v
```

Even columns have H rows, odd columns have H - 1.

Tips that made the biggest difference:

- **Make vertical strokes 2 px wide and start them on an odd column** (1, 3, 5...). Both columns then sit at the same height and the stroke stays clean.
- Use at most 3-4 symbols, each about 4-8 px wide.
- **Do not put a box or frame around a letter** on the panel. It turns into a crooked blob.
- Letters built from straight strokes (N, H, 1) survive the skew. X falls apart and looks like a percent sign.
- Leave one empty row at the top and one empty column at the side.

### The other angle

Hotel boxes usually use a mirrored copy for the second angle. That turns letters and arrows backwards. To avoid it: reverse the columns of your panel drawing first, then mirror the finished image. The two flips cancel out on the panel, so it still reads from left to right. The furni must then use its own image for that direction and not the automatic flip.

### Panel colours

| Screen | Background | Symbols idle | Symbols triggered |
|---|---|---|---|
| Green (effect) | `#539101` | `#85be39`, `#c1f47e` | `#c1f47e`, `#eaffc4` |
| Blue (condition) | `#355291` | `#8a8de1`, `#b9bcf5` | `#c3d0ff`, `#f1f1f1` |
| Dark (effect) | `#262630` | `#959595`, `#b87a00`, `#d98a00` | `#fcfcfc`, `#ffe14d`, `#ffc62e` |

### Icons

- Icons are flat and seen from the front, not isometric. They have room for more colour and detail than the panel.
- Use the same symbols as on the panel, so the player connects the two.
- Give coloured objects a 1 px black outline. Simple arrows and letters can go without one.
- Reuse the hotel's own symbols: a chair means furni, a person means user.

## Working example (Python)

Needs Pillow (`pip install pillow`) and the templates in a folder named `templates`. It draws "furni that triggered -> N" on an effect box, in both states and both angles.

```python
from PIL import Image

def rgba(c):
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) + (255,)

def draw_panel(template, out, x0, y0, W, H, colours, rows, facing_right=False):
    im = Image.open(template).convert("RGBA")
    # keeps 2 px strokes starting on an odd column when the drawing is reversed
    last = W - 1 if W % 2 == 0 else W
    for v, row in enumerate(rows):
        for u, ch in enumerate(row):
            if ch not in colours:
                continue
            if facing_right:
                u = last - u
            assert 0 <= u < W and v < (H if u % 2 == 0 else H - 1), (u, v)
            im.putpixel((x0 + u, y0 + (u + 1) // 2 + v), rgba(colours[ch]))
    if facing_right:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    im.save(out)

# x = chair, y = lightning bolt, a = arrow, n = letter N
PANEL = [
    "",
    ".x.......yy......nn..nn",
    ".xx.....yy.......nnn.nn",
    ".xx....yyyy.aa...nnnnnn",
    ".xxxxx...yy.aaa..nn.nnn",
    ".xxxxx..yy..aa...nn..nn",
    ".x...x..y........nn..nn",
    ".x...x",
]
IDLE = {"x": "85be39", "a": "85be39", "y": "c1f47e", "n": "c1f47e"}
TRIGGERED = {"x": "c1f47e", "a": "c1f47e", "y": "eaffc4", "n": "eaffc4"}

for state, colours in (("idle", IDLE), ("triggered", TRIGGERED)):
    for right in (False, True):
        name = "my_effect_%s_%s.png" % (state, "right" if right else "left")
        draw_panel("templates/effect_box_%s.png" % state, name,
                   4, 22, 24, 9, colours, PANEL, right)

# enlarged preview for checking your own work
im = Image.open("my_effect_idle_left.png")
im.resize((im.width * 5, im.height * 5), Image.NEAREST).save("preview.png")
```

Small symbols you can reuse on icons (`#` black, letters are colours):

```
bolt        padlock       arrow     letter N
Y ffe14d    S cccccc      G c1f47e
o ffac00    D 959595
            L ffc62e
            M d98a00

..YY        ..SSSS..      ..G..     B...B
.YY.        .SS..DD.      ..GG.     BB..B
YYYY        .S....D.      GGGGG     BBB.B
..Yo        .S....D.      GGGGG     B.BBB
.Yo.        LLLLLLLL      ..GG.     B..BB
.o..        LLLLLLLM      ..G..     B...B
            LLL##LLM                B...B
            LLL##LLM
            LLL##LLM
            LMMMMMMM
```

## Finished example

Picture: https://nipanii.github.io/kupla-kuvat/pixel-art/example-wired-boxes.png

![Three finished wired boxes](https://nipanii.github.io/kupla-kuvat/pixel-art/example-wired-boxes.png)

The picture shows three finished boxes at 5x. From the left: idle, triggered, the same two from the other angle, and the icon.

1. Set the state of the furni that triggered the wired (chair, bolt, arrow, N)
2. Condition: the furni that triggered is in state N (chair, bolt, =, N)
3. The furni that triggered does not move (chair, bolt, padlock)

## Checklist before you say it is done

- [ ] Same canvas size as the template
- [ ] Case, outline and glass unchanged
- [ ] No semi-transparent pixels, no blurred edges
- [ ] Slanted lines are 2:1
- [ ] Letters read correctly in both angles
- [ ] Triggered image is clearly brighter than idle
- [ ] Icon is 30 x 30 px and readable at 1x
- [ ] Compared side by side with a real hotel sprite at 1x and 5x

## Good to know

A picture does not make a new wired work. New behaviour also needs code on the hotel's server.

#!/usr/bin/env python3
"""FeatherTranskript — gera os assets finais da identidade (SVG -> PNG)."""
import os, shutil, subprocess

BRAND_DIR = "/home/wenningtonda/Projetos/FeatherTranskript/brand"
ASSETS = "/home/wenningtonda/Projetos/FeatherTranskript/mobile/assets"
SVG = os.path.join(BRAND_DIR, "logo")
os.makedirs(SVG, exist_ok=True)
os.makedirs(os.path.join(BRAND_DIR, "exports"), exist_ok=True)

DEEP = "#2F5D33"
BRAND = "#4CAF50"
CREAM = "#F1F5EC"
INK = "#1B2A1D"
MUTED = "#5B6B5D"

VANE = (
    "M512 168 C 626 268, 706 404, 690 532 C 676 630, 628 706, 566 762 "
    "C 546 780, 528 794, 512 806 C 496 794, 478 780, 458 762 "
    "C 396 706, 348 630, 334 532 C 318 404, 398 268, 512 168 Z"
)
# fendas na pena: (y, lado, profundidade a partir do centro)
CUTS = [(360, "L", 70), (450, "R", 40), (540, "L", 10), (630, "R", 45)]
CUT_H = 50
STEM_W = 22


def cuts(h=CUT_H):
    out = []
    for y, side, d in CUTS:
        if side == "L":
            x, w = -60, 572 + d
        else:
            x, w = 512 - d, 572 + d
        out.append(
            f'<g transform="rotate(-13 512 {y})"><rect x="{x}" y="{y-h/2}" width="{w}" height="{h}" rx="{h/2}"/></g>'
        )
    return "".join(out)


def symbol(fill):
    return f'''<defs>
    <mask id="m">
      <rect width="1024" height="1024" fill="#000"/>
      <path d="{VANE}" fill="#fff"/>
      <g fill="#000">{cuts()}</g>
      <rect x="{512-STEM_W/2}" y="800" width="{STEM_W}" height="118" rx="{STEM_W/2}" fill="#fff"/>
    </mask>
  </defs>
  <g transform="rotate(-10 512 500)"><rect width="1024" height="1024" fill="{fill}" mask="url(#m)"/></g>'''


def svg_doc(body, w, h, viewbox="0 0 1024 1024", bg=None):
    background = f'<rect width="1024" height="1024" fill="{bg}"/>' if bg else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{viewbox}">{background}{body}</svg>'


def render(name, svg, out_dir, width):
    src = os.path.join(out_dir, name + ".svg")
    open(src, "w").write(svg)
    dst = os.path.join(out_dir, name + ".png")
    subprocess.run(["inkscape", src, "-o", dst, "-w", str(width)], check=True, capture_output=True)
    return dst


# --- Marca em SVG -----------------------------------------------------------------
render("mark-deep", svg_doc(symbol(DEEP), 1024, 1024), SVG, 1024)
render("mark-cream", svg_doc(symbol(CREAM), 1024, 1024), SVG, 1024)
render("mark-brand", svg_doc(symbol(BRAND), 1024, 1024), SVG, 1024)
render("mark-deep-on-cream", svg_doc(symbol(DEEP), 1024, 1024, bg=CREAM), SVG, 1024)

# Lockup horizontal (símbolo + wordmark + tagline)
render("lockup-horizontal", f'''<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="340" viewBox="0 0 1500 340">
  <g transform="translate(24 4) scale(0.32)">{symbol(DEEP)}</g>
  <text x="386" y="170" font-family="Manrope" font-weight="800" font-size="112" letter-spacing="-3" fill="{INK}">Feather<tspan fill="{DEEP}">Transkript</tspan></text>
  <text x="390" y="232" font-family="Manrope" font-weight="500" font-size="38" letter-spacing="0.2" fill="{MUTED}">Sua voz fica com você.</text>
</svg>''', SVG, 1500)

render("lockup-vertical", f'''<svg xmlns="http://www.w3.org/2000/svg" width="900" height="660" viewBox="0 0 900 660">
  <g transform="translate(268 -10) scale(0.37)">{symbol(DEEP)}</g>
  <text x="450" y="500" text-anchor="middle" font-family="Manrope" font-weight="800" font-size="92" letter-spacing="-2.5" fill="{INK}">Feather<tspan fill="{DEEP}">Transkript</tspan></text>
  <text x="450" y="556" text-anchor="middle" font-family="Manrope" font-weight="500" font-size="32" fill="{MUTED}">Transcrição local, palavra por palavra.</text>
</svg>''', SVG, 900)

render("monogram", f'''<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="{DEEP}"/>
  <g transform="translate(58 26) scale(0.386)">{symbol(CREAM)}</g>
</svg>''', SVG, 512)

# --- Assets do app ----------------------------------------------------------------
# Ícone legado/loja: fundo verde de marca + pena creme
render("icon", svg_doc(symbol(CREAM), 1024, 1024, bg=BRAND), ASSETS, 1024)
shutil.move(os.path.join(ASSETS, "icon.png"), os.path.join(ASSETS, "icon.png"))
# Foreground do ícone adaptativo (transparente, dentro da zona segura)
safe = f'<g transform="translate(512 512) scale(0.62) translate(-512 -512)">{symbol(CREAM)}</g>'
render("adaptive-icon", svg_doc(safe, 1024, 1024), ASSETS, 1024)
# Splash claro e escuro (só o símbolo)
render("splash", svg_doc(f'<g transform="translate(512 512) scale(0.5) translate(-512 -512)">{symbol(DEEP)}</g>', 1284, 1284), ASSETS, 1284)
render("splash-dark", svg_doc(f'<g transform="translate(512 512) scale(0.5) translate(-512 -512)">{symbol(CREAM)}</g>', 1284, 1284), ASSETS, 1284)
# Marca pequena usada na barra superior do app (duas versões de contraste)
render("feather-mark", svg_doc(symbol(DEEP), 512, 512), ASSETS, 512)
render("mark-deep", svg_doc(symbol(DEEP), 512, 512), ASSETS, 512)
render("mark-cream", svg_doc(symbol(CREAM), 512, 512), ASSETS, 512)

# --- Exportações de referência ----------------------------------------------------
for n in ("mark-deep-on-cream", "lockup-horizontal", "lockup-vertical", "monogram"):
    shutil.copy(os.path.join(SVG, n + ".png"), os.path.join(BRAND_DIR, "exports", n + ".png"))

print("assets prontos")

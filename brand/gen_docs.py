#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Gera o Guia de Identidade Visual e o Design Language System (PT-BR) em .docx."""
import os
from docx import Document
from docx.shared import Pt, Cm, RGBColor, Emu
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.section import WD_SECTION
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

BRAND = "/home/wenningtonda/Projetos/FeatherTranskript/brand"
OUT = os.path.join(BRAND, "docs")
os.makedirs(OUT, exist_ok=True)

DEEP = RGBColor(0x2F, 0x5D, 0x33)
GREEN = RGBColor(0x4C, 0xAF, 0x50)
INK = RGBColor(0x1B, 0x2A, 0x1D)
MUTED = RGBColor(0x5B, 0x6B, 0x5D)
CREAM = RGBColor(0xF1, 0xF5, 0xEC)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
TEAL = RGBColor(0x38, 0x65, 0x6A)

HEX = {
    "verde_getmep": "4CAF50",
    "verde_profundo": "2F5D33",
    "papel": "F1F5EC",
    "tinta": "1B2A1D",
    "oliva": "5B6B5D",
    "teal": "38656A",
    "erro": "BA1A1A",
    "superficie_escura": "10140F",
}

FONT = "Manrope"
FALLBACK = "Segoe UI"


def shade(cell, hex_color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_color)
    tcPr.append(shd)


def no_borders(table):
    tbl = table._tbl
    tblPr = tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), "nil")
        borders.append(el)
    tblPr.append(borders)


def page_number_footer(section, label):
    footer = section.footer
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = p.add_run(label + "   ·   ")
    run.font.size = Pt(8)
    run.font.color.rgb = MUTED
    run.font.name = FONT
    fld = OxmlElement("w:fldSimple")
    fld.set(qn("w:instr"), "PAGE")
    p._p.append(fld)


def base_styles(doc):
    st = doc.styles["Normal"]
    st.font.name = FONT
    st.font.size = Pt(10.5)
    st.font.color.rgb = INK
    st.paragraph_format.space_after = Pt(6)
    st.paragraph_format.line_spacing = 1.35
    rpr = st.element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.append(rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs"):
        rfonts.set(qn(attr), FONT)

    for name, size, color, before, after in (
        ("Heading 1", 22, DEEP, 26, 10),
        ("Heading 2", 14, DEEP, 18, 6),
        ("Heading 3", 11.5, GREEN, 12, 4),
    ):
        s = doc.styles[name]
        s.font.name = FONT
        s.font.size = Pt(size)
        s.font.bold = True
        s.font.color.rgb = color
        s.paragraph_format.space_before = Pt(before)
        s.paragraph_format.space_after = Pt(after)
        s.paragraph_format.keep_with_next = True


def cover(doc, title, subtitle, kind):
    section = doc.sections[0]
    section.top_margin = Cm(2)
    section.bottom_margin = Cm(2)
    section.left_margin = Cm(2.2)
    section.right_margin = Cm(2.2)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(40)
    p.add_run().add_picture(os.path.join(BRAND, "logo", "lockup-vertical.png"), width=Cm(11))

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(28)
    r = p.add_run(title)
    r.font.size = Pt(26)
    r.font.bold = True
    r.font.color.rgb = DEEP
    r.font.name = FONT

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(subtitle)
    r.font.size = Pt(12)
    r.font.color.rgb = MUTED

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(120)
    r = p.add_run(kind)
    r.font.size = Pt(9)
    r.font.color.rgb = MUTED

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("Versão 1.0  ·  2026  ·  GETMEP / UPE")
    r.font.size = Pt(9)
    r.font.color.rgb = MUTED
    doc.add_page_break()


def para(doc, text, size=10.5, color=INK, bold=False, space_after=6, align=None, italic=False):
    p = doc.add_paragraph()
    r = p.add_run(text)
    r.font.size = Pt(size)
    r.font.color.rgb = color
    r.font.bold = bold
    r.font.italic = italic
    p.paragraph_format.space_after = Pt(space_after)
    if align:
        p.alignment = align
    return p


def bullets(doc, items, size=10.5):
    for it in items:
        p = doc.add_paragraph(style="List Bullet")
        r = p.add_run(it)
        r.font.size = Pt(size)
        r.font.name = FONT
        p.paragraph_format.space_after = Pt(3)


def numbered(doc, items, size=10.5):
    for it in items:
        p = doc.add_paragraph(style="List Number")
        r = p.add_run(it)
        r.font.size = Pt(size)
        r.font.name = FONT
        p.paragraph_format.space_after = Pt(3)


def swatches(doc, rows, show_cmyk=False):
    """rows: [(nome, hex, descrição)]"""
    cols = 4 if show_cmyk else 3
    table = doc.add_table(rows=len(rows) + 1, cols=cols)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    no_borders(table)
    headers = ["Amostra", "Token", "Hex / RGB" + (" / CMYK" if show_cmyk else ""), "Uso"][:cols]
    for i, h in enumerate(headers):
        c = table.cell(0, i)
        c.text = ""
        p = c.paragraphs[0]
        r = p.add_run(h)
        r.font.size = Pt(8.5)
        r.font.bold = True
        r.font.color.rgb = MUTED
    for i, (name, hexv, usage) in enumerate(rows, start=1):
        r_, g_, b_ = (int(hexv[j:j+2], 16) for j in (0, 2, 4))
        cell = table.cell(i, 0)
        cell.text = ""
        shade(cell, hexv)
        cell.height = Cm(1.2)
        p = cell.paragraphs[0]
        p.add_run("  ")
        c2 = table.cell(i, 1)
        c2.text = ""
        r = c2.paragraphs[0].add_run(name)
        r.font.size = Pt(9)
        r.font.bold = True
        c3 = table.cell(i, 2)
        c3.text = ""
        txt = f"#{hexv}  ·  {r_}, {g_}, {b_}"
        if show_cmyk:
            k = 1 - max(r_, g_, b_) / 255
            c = (1 - r_ / 255 - k) / (1 - k) if k < 1 else 0
            m = (1 - g_ / 255 - k) / (1 - k) if k < 1 else 0
            y = (1 - b_ / 255 - k) / (1 - k) if k < 1 else 0
            txt += f"  ·  {round(c*100)}/{round(m*100)}/{round(y*100)}/{round(k*100)}"
        r = c3.paragraphs[0].add_run(txt)
        r.font.size = Pt(9)
        r.font.name = FONT
        if show_cmyk:
            c4 = table.cell(i, 3)
            c4.text = ""
            r = c4.paragraphs[0].add_run(usage)
            r.font.size = Pt(8.5)
            r.font.name = FONT
    return table


def key_values(doc, rows):
    table = doc.add_table(rows=len(rows), cols=2)
    no_borders(table)
    for i, (k, v) in enumerate(rows):
        c1 = table.cell(i, 0)
        c1.width = Cm(5)
        c1.text = ""
        r = c1.paragraphs[0].add_run(k)
        r.font.size = Pt(9.5)
        r.font.bold = True
        r.font.color.rgb = DEEP
        c2 = table.cell(i, 1)
        c2.text = ""
        r = c2.paragraphs[0].add_run(v)
        r.font.size = Pt(9.5)
    return table


def image(doc, path, width_cm, caption=None):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run().add_picture(path, width=Cm(width_cm))
    if caption:
        c = doc.add_paragraph()
        c.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = c.add_run(caption)
        r.font.size = Pt(8.5)
        r.font.color.rgb = MUTED
        c.paragraph_format.space_after = Pt(12)


def divider(doc):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(10)
    pPr = p._p.get_or_add_pPr()
    pbdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "6")
    bottom.set(qn("w:space"), "1")
    bottom.set(qn("w:color"), "C2C9BD")
    pbdr.append(bottom)
    pPr.append(pbdr)


# =====================================================================================
# DOC 1 — Guia de Identidade Visual
# =====================================================================================
doc = Document()
base_styles(doc)
cover(doc, "Guia de Identidade Visual",
      "A marca do FeatherTranskript — símbolo, cores, tipografia e voz",
      "Documento estratégico · para apresentar a marca a pessoas e instituições")

doc.add_heading("1. Posicionamento", level=1)
para(doc, "O FeatherTranskript é um instrumento de pesquisa, não um produto de produtividade genérica. "
          "Ele transcreve áudio de entrevistas, aulas e grupos focais inteiramente no aparelho — sem nuvem, "
          "sem conta, sem upload. A identidade traduz essa promessa: leve como papel, precisa como instrumento.")
doc.add_heading("Quem é o público", level=2)
bullets(doc, [
    "Pesquisadores e estudantes do GETMEP/UPE que gravam entrevistas semiestruturadas, rodas de conversa e aulas.",
    "Orientadores e bolsistas que precisam de texto confiável para análise qualitativa.",
    "Uso em campo: celular na mão, às vezes sem internet estável.",
])
doc.add_heading("O que nos diferencia", level=2)
para(doc, "Apps de IA vendem onipotência: robôs, brilhos, gradientes azul-violeta e promessas de produtividade. "
          "O FeatherTranskript vende o oposto — discrição, controle e método. A marca nunca parece um painel de SaaS; "
          "parece um caderno de campo bem cuidado.")
doc.add_heading("Personalidade", level=2)
key_values(doc, [
    ("Precisa e confiável", "Instrumento de laboratório: medida, exatidão, nada de enfeite."),
    ("Leve e artesanal", "Papel, traço manual, pena. O trabalho acadêmico é humano e paciente."),
    ("Discreta", "O áudio fica no aparelho. A marca também não grita."),
])
divider(doc)

doc.add_heading("2. Logo", level=1)
image(doc, os.path.join(BRAND, "exports", "lockup-horizontal.png"), 15,
      "Assinatura principal: símbolo + wordmark + tagline.")
doc.add_heading("Conceito do símbolo", level=2)
para(doc, "A pena é o gesto mais antigo de escrever à mão — e o gesto de quem pesquisa em campo. "
          "Suas fendas internas não são ornamentos: formam um ritmo de barras de áudio, do menor ao maior e de volta ao menor. "
          "É a pena fundida ao som, exatamente o que o app faz: transformar voz em texto.")
para(doc, "A inclinação de −10° dá movimento de escrita, sem virar um rabisco. O cálamo (haste) é curto e firme: "
          "um instrumento apoiado, não uma pluma decorativa de tinteiro.")
image(doc, os.path.join(BRAND, "exports", "mark-deep-on-cream.png"), 5.5,
      "Símbolo em verde profundo sobre papel.")
doc.add_heading("Construção e área de respiro", level=2)
bullets(doc, [
    "Grade de construção: 1024 × 1024 unidades. Vane (corpo da pena): 168–806; cálamo: até 918.",
    "Área de respiro mínima: metade da largura do corpo da pena em todos os lados.",
    "Tamanho mínimo digital: 24 dp de altura para o símbolo; 32 dp para o lockup horizontal.",
    "Tamanho mínimo impresso: 10 mm de altura para o símbolo; 22 mm para o lockup.",
])
doc.add_heading("Usos incorretos", level=2)
bullets(doc, [
    "Não esticar, comprimir ou inclinar além dos −10° previstos.",
    "Não recolorir o símbolo com cores fora da paleta (nada de degradês, neon ou contorno).",
    "Não aplicar sombra, brilho ou efeito 3D.",
    "Não colocar sobre fotografia movimentada; use a área de respiro ou o monograma em fundo sólido.",
    "Não separar as fendas do corpo da pena: elas são o significado, não decoração.",
])

doc.add_heading("3. Cor", level=1)
para(doc, "O verde GETMEP (#4CAF50) permanece como base — é a ponte institucional com o grupo e com o app. "
          "O que muda é o seu papel: ele deixa de ser \"cor de Android\" e passa a ser cor de marca, "
          "acompanhado de um verde profundo que dá peso editorial e um papel levemente esverdeado que aquece a interface.")
swatches(doc, [
    ("Verde GETMEP", HEX["verde_getmep"], "Botões principais, ícone, destaques. Cor de assinatura."),
    ("Verde profundo", HEX["verde_profundo"], "Símbolo, títulos, texto de marca. Substitui o preto."),
    ("Papel", HEX["papel"], "Fundo claro padrão. Nunca branco puro em áreas grandes."),
    ("Tinta", HEX["tinta"], "Texto corrido em modo claro."),
    ("Oliva", HEX["oliva"], "Texto secundário, legendas, metadados."),
    ("Teal de apoio", HEX["teal"], "Acento secundário (Pix, seções de apoio)."),
    ("Erro", HEX["erro"], "Apenas estados de erro e ação de parar gravação."),
    ("Superfície escura", HEX["superficie_escura"], "Fundo do modo escuro."),
], show_cmyk=True)
para(doc, "Contraste: texto tinta sobre papel = 13,8:1; oliva sobre papel = 5,1:1; papel sobre verde GETMEP = 2,6:1 "
          "(use apenas em títulos grandes e ícones, nunca em texto pequeno).", size=9, color=MUTED)
divider(doc)

doc.add_heading("4. Tipografia", level=1)
para(doc, "Manrope (licença OFL) é a tipografia da marca: geométrica, com terminações levemente arredondadas que "
          "combinam com a pena e com a interface Android. Os arquivos estão em brand/fonts (400, 500, 700, 800).")
bullets(doc, [
    "Wordmark e títulos de capa: Manrope ExtraBold (800), tracking −2,5%.",
    "Títulos de seção: Manrope Bold (700).",
    "Texto de interface e corpo: Manrope Regular (400) e Medium (500).",
    "Fallback do sistema: Roboto (Android), Segoe UI (Windows), Inter (web).",
])
para(doc, "Regra de marca: o wordmark \"FeatherTranskript\" é escrito sempre com F e T maiúsculos e sem espaço entre as palavras — "
          "a troca de cor no T marca a junção \"feather\" + \"transkript\".", size=9, color=MUTED)
divider(doc)

doc.add_heading("5. Imagem e iconografia", level=1)
bullets(doc, [
    "Ícones: Material Symbols Rounded, traço 2 dp, 24 dp. Nunca ícones ilustrados ou 3D.",
    "Fotografia: mãos, cadernos, gravadores, mesas de trabalho — luz natural, sem poses de banco de imagens.",
    "Proibido: robôs, cérebros brilhantes, circuitos, gradientes de IA, holografias.",
    "Ilustração: só a pena da marca. Não criar mascotes.",
])
divider(doc)

doc.add_heading("6. Aplicações", level=1)
image(doc, os.path.join(BRAND, "exports", "icon-scale.png"), 13,
      "Ícone do app em 160, 96, 64 e 48 dp. O símbolo sobrevive ao tamanho mínimo.")
image(doc, os.path.join(BRAND, "exports", "mock-splash.png"), 7,
      "Splash do Android em modo escuro.")
image(doc, os.path.join(BRAND, "exports", "hero-site.png"), 15,
      "Hero do site do projeto.")
image(doc, os.path.join(BRAND, "exports", "monogram.png"), 4.5,
      "Monograma para avatar social e favicon.")

doc.add_heading("7. Voz", level=1)
para(doc, "Falamos como um pesquisador experiente explica o método a um colega: direto, sem jargão de marketing.")
key_values(doc, [
    ("Diga", "\"Baixe o modelo uma vez. Depois, transcreva offline.\""),
    ("Não diga", "\"Potencialize sua produtividade com IA de última geração!\""),
    ("Diga", "\"O áudio não sai do seu aparelho.\""),
    ("Não diga", "\"Segurança de nível militar com criptografia de ponta.\""),
    ("Diga", "\"Funciona sem internet. É só o seu celular.\""),
    ("Não diga", "\"Solução revolucionária de speech-to-text.\""),
])
divider(doc)
doc.add_heading("Contato e propriedade", level=1)
para(doc, "FeatherTranskript · GETMEP — Grupo de Estudos Teórico-Metodológicos em Educação e Pesquisa, "
          "Universidade de Pernambuco (UPE).\n"
          "Site: getmep-study.vercel.app · E-mail: wenningtondiasx25@gmail.com\n"
          "Código e assets: github.com/Wennington123/FeatherTranskript (MIT).")
para(doc, "Arquivos de marca: brand/logo (SVG e PNG), brand/fonts (Manrope), brand/exports (mockups).",
     size=9, color=MUTED)

page_number_footer(doc.sections[0], "Guia de Identidade Visual · FeatherTranskript")
doc.save(os.path.join(OUT, "FeatherTranskript-Guia-de-Identidade.docx"))
print("doc1 ok")

# =====================================================================================
# DOC 2 — Design Language System
# =====================================================================================
doc = Document()
base_styles(doc)
cover(doc, "Design Language System",
      "Tokens, tipografia, espaçamento e componentes — para quem implementa o FeatherTranskript",
      "Documento técnico · para designers e desenvolvedores")

doc.add_heading("1. Como usar este documento", level=1)
para(doc, "Este é o companion técnico do Guia de Identidade. Tudo aqui está implementado em "
          "mobile/src/m3 (tokens, componentes e tema) e reflete o Material Design 3 adotado no app Android. "
          "Ao criar uma tela nova, use os tokens — nunca valores soltos.")
divider(doc)

doc.add_heading("2. Tokens de cor", level=1)
para(doc, "A paleta MD3 é gerada a partir do seed #4CAF50 (SchemeTonalSpot, Material Color Utilities). "
          "Os papéis abaixo são os que aparecem em produto.")
doc.add_heading("Marca (fixos, independem de tema)", level=2)
swatches(doc, [
    ("brand-primary", HEX["verde_getmep"], "Ações primárias, ícone, destaques"),
    ("brand-ink", HEX["verde_profundo"], "Símbolo, títulos"),
    ("brand-paper", HEX["papel"], "Fundo claro"),
    ("brand-teal", HEX["teal"], "Acento de apoio"),
])
doc.add_heading("Modo claro", level=2)
swatches(doc, [
    ("primary", "3B6939", "Botões filled, texto de ação"),
    ("on-primary", "FFFFFF", "Conteúdo sobre primary"),
    ("primary-container", "BCF0B4", "FAB, containers de destaque"),
    ("on-primary-container", "235024", "Conteúdo sobre primary-container"),
    ("secondary-container", "D5E8CF", "Chips e botões tonais selecionados"),
    ("tertiary", "38656A", "Acento secundário"),
    ("surface", "F7FBF1", "Fundo da tela"),
    ("surface-container", "ECEFE6", "Áreas de navegação"),
    ("surface-container-highest", "E0E4DB", "Cards preenchidos"),
    ("surface-container-lowest", "FFFFFF", "Campos e cartões elevados"),
    ("on-surface", "191D17", "Texto principal"),
    ("on-surface-variant", "424940", "Texto secundário"),
    ("outline", "72796F", "Bordas interativas"),
    ("outline-variant", "C2C9BD", "Divisores"),
    ("error", "BA1A1A", "Erro e ação destrutiva"),
    ("error-container", "FFDAD6", "FAB de parar gravação"),
])
doc.add_heading("Modo escuro", level=2)
swatches(doc, [
    ("primary", "A1D39A", "Ações primárias"),
    ("on-primary", "0A390F", "Conteúdo sobre primary"),
    ("primary-container", "235024", "FAB"),
    ("secondary-container", "3B4B38", "Chips selecionados"),
    ("surface", "10140F", "Fundo da tela"),
    ("surface-container-highest", "323630", "Cards preenchidos"),
    ("on-surface", "E0E4DB", "Texto principal"),
    ("on-surface-variant", "C2C9BD", "Texto secundário"),
    ("outline", "8C9388", "Bordas"),
    ("error-container", "93000A", "FAB de parar gravação"),
])
para(doc, "Nunca use hex direto nos componentes: importe de mobile/src/m3/colors.ts via useM3().colors.", size=9, color=MUTED)
divider(doc)

doc.add_heading("3. Escala tipográfica", level=1)
para(doc, "Manrope, com fallback Roboto do sistema. Tamanhos em sp (Android), entrelinha em sp, tracking em px.")
rows = [
    ("Display Large", "Manrope Regular", "57", "64", "−0,25", "Números-herói, capas"),
    ("Headline Medium", "Manrope Regular", "28", "36", "0", "Título de tela"),
    ("Headline Small", "Manrope Regular", "24", "32", "0", "Seções grandes"),
    ("Title Large", "Manrope Regular", "22", "28", "0", "Top app bar"),
    ("Title Medium", "Manrope Medium", "16", "24", "0,15", "Títulos de card"),
    ("Title Small", "Manrope Medium", "14", "20", "0,1", "Rótulos de bloco"),
    ("Body Large", "Manrope Regular", "16", "24", "0,5", "Texto principal"),
    ("Body Medium", "Manrope Regular", "14", "20", "0,25", "Apoio e descrição"),
    ("Body Small", "Manrope Regular", "12", "16", "0,4", "Legendas e metadados"),
    ("Label Large", "Manrope Medium", "14", "20", "0,1", "Botões e chips"),
    ("Label Medium", "Manrope Medium", "12", "16", "0,5", "Rótulos densos"),
    ("Label Small", "Manrope Medium", "11", "16", "0,5", "Sobrelinha de campo"),
]
t = doc.add_table(rows=len(rows) + 1, cols=6)
t.alignment = WD_TABLE_ALIGNMENT.CENTER
headers = ["Estilo", "Peso", "Tamanho", "Entrelinha", "Tracking", "Onde usar"]
for i, h in enumerate(headers):
    c = t.cell(0, i)
    c.text = ""
    r = c.paragraphs[0].add_run(h)
    r.font.size = Pt(8.5)
    r.font.bold = True
    r.font.color.rgb = MUTED
for i, row in enumerate(rows, start=1):
    for j, val in enumerate(row):
        c = t.cell(i, j)
        c.text = ""
        r = c.paragraphs[0].add_run(val)
        r.font.size = Pt(9)
        if j == 0:
            r.font.bold = True
divider(doc)

doc.add_heading("4. Espaçamento, forma e elevação", level=1)
key_values(doc, [
    ("Grid base", "8 dp. Todos os espaçamentos são múltiplos de 4, preferindo 8."),
    ("Padding de tela", "16 dp nas laterais; 24 dp entre blocos; 120 dp de respiro no fim de listas com FAB."),
    ("Raios", "4 (campo de texto), 8 (chip), 12 (card), 16 (FAB), 28 (bottom sheet), 999 (pílulas)."),
    ("Elevação", "Nível 0: cards preenchidos. Nível 1: cards elevados e botão elevado. Nível 2: FAB. Nível 3: snackbar e diálogos."),
    ("Motion", "Transições 200–300 ms, curva emphasized cubic-bezier(0.2, 0, 0, 1). Ripple de 12% da cor do conteúdo."),
])
divider(doc)

doc.add_heading("5. Componentes", level=1)
doc.add_heading("Botão", level=2)
bullets(doc, [
    "Altura 40 dp, raio 999, padding horizontal 24, ícone 18 dp + rótulo Label Large.",
    "Variantes: filled (ação principal), tonal (ação secundária), outlined, text, elevated.",
    "Estados: habilitado, pressionado (ripple 12%), desabilitado (opacidade 38%), carregando (spinner no lugar do conteúdo).",
])
doc.add_heading("Card", level=2)
bullets(doc, [
    "Filled: surface-container-highest. Outlined: surface + borda outline-variant. Elevated: surface-container-low + sombra nível 1.",
    "Raio 12 dp, padding 16 dp. Nunca aninhar card em card.",
])
doc.add_heading("Segmented buttons e chips", level=2)
bullets(doc, [
    "Segmentado: 40 dp, borda outline, selecionado em secondary-container com check de 18 dp.",
    "Filter chip: 32 dp, raio 8, selecionado em secondary-container com check de 16 dp; desabilitado 38%.",
])
doc.add_heading("Campo de texto", level=2)
bullets(doc, [
    "Variante filled, raio 4 dp no topo, borda inferior 1 dp (primary quando focado).",
    "Rótulo em Label Small sempre visível; altura mínima 56 dp; texto em Body Large.",
])
doc.add_heading("FAB, snackbar e progresso", level=2)
bullets(doc, [
    "Extended FAB: 56 dp, raio 16, ícone 24 + Label Large, elevação 2. Gravando: error-container. Processando: surface-container-highest.",
    "Snackbar: inverse-surface, raio 4, elevação 3, 88 dp acima da borda inferior (para não colidir com o FAB).",
    "Progresso linear: 4 dp, trilha primary a 24%, indicador arredondado; indeterminado com varredura de 1400 ms.",
])
divider(doc)

doc.add_heading("6. Layout e adaptação", level=1)
key_values(doc, [
    ("Compact", "< 600 dp — uma coluna, FAB, top app bar de 64 dp."),
    ("Medium", "600–839 dp — conteúdo com largura máxima de 600 dp, margens de 24 dp."),
    ("Expanded", "≥ 840 dp — duas colunas: configuração à esquerda, transcrição à direita."),
    ("Insets", "Respeitar status bar e navegação; FAB a 24 dp da borda inferior segura."),
])
divider(doc)

doc.add_heading("7. Iconografia", level=1)
bullets(doc, [
    "Material Symbols Rounded, 24 dp, traço 2 dp.",
    "Ícones só reforçam rótulos; nunca substituem texto em ações destrutivas.",
    "Emoji é permitido apenas em conteúdo editorial (bandeiras de idioma), não em navegação.",
])
divider(doc)

doc.add_heading("8. Assets e convenções", level=1)
key_values(doc, [
    ("Símbolo", "brand/logo/mark-deep.svg · mark-cream.svg · mark-brand.svg"),
    ("Lockups", "lockup-horizontal.svg (site, documentos) · lockup-vertical.svg (splash, capa)"),
    ("Monograma", "monogram.svg — avatar social e favicon"),
    ("App Android", "mobile/assets/icon.png (1024) · adaptive-icon.png (foreground 1024) · splash.png / splash-dark.png (1284)"),
    ("Tipografia", "brand/fonts/Manrope-Regular|Medium|Bold|ExtraBold.ttf"),
    ("Nomenclatura", "ft-<tipo>-<variante>-<cor>.<ext> · SVG para vetor, PNG para raster"),
    ("CSS/Compose", "Use os mesmos nomes de papel (primary, surface-container-high) nos dois lados."),
])
divider(doc)
doc.add_heading("9. Checklist de conformidade", level=1)
numbered(doc, [
    "Toda cor vem de um token MD3 — nenhum hex solto no componente.",
    "Todo texto usa a escala tipográfica (t.type.*) e a Manrope embarcada.",
    "Espaçamentos múltiplos de 4 dp, preferindo 8 dp.",
    "Alvos de toque com no mínimo 48 × 48 dp.",
    "Modo claro e escuro verificados no aparelho, não só no emulador.",
    "Ripple/estado de pressão presente em todo elemento tocável.",
    "Conteúdo essencial acessível sem depender de cor.",
])
para(doc, "FeatherTranskript · GETMEP/UPE · MIT · github.com/Wennington123/FeatherTranskript",
     size=9, color=MUTED)

page_number_footer(doc.sections[0], "Design Language System · FeatherTranskript")
doc.save(os.path.join(OUT, "FeatherTranskript-Design-Language-System.docx"))
print("doc2 ok")

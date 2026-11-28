# Identidade visual — FeatherTranskript

Marca do projeto: **pena fundida a som**. A pena é o gesto de quem pesquisa em campo;
as fendas internas formam um ritmo de barras de áudio.

Tagline: **“Sua voz fica com você.”**

## Estrutura

| Pasta | Conteúdo |
| --- | --- |
| `logo/` | SVGs e PNGs da marca (símbolo, lockups, monograma, ícone) |
| `exports/` | Mockups e imagens de apresentação (site, splash, escala de ícone) |
| `fonts/` | Manrope (OFL) — 400, 500, 700 e 800 |
| `docs/` | Guia de Identidade Visual e Design Language System (.docx) |
| `gen_assets.py` | Gera os SVGs e os assets usados pelo app |
| `gen_docs.py` | Gera os dois documentos .docx |

## Cores

| Token | Hex | Uso |
| --- | --- | --- |
| Verde GETMEP | `#4CAF50` | assinatura, ações primárias, ícone |
| Verde profundo | `#2F5D33` | símbolo, títulos |
| Papel | `#F1F5EC` | fundo claro |
| Tinta | `#1B2A1D` | texto principal |
| Oliva | `#5B6B5D` | texto secundário |
| Teal de apoio | `#38656A` | acento secundário |
| Superfície escura | `#10140F` | fundo do modo escuro |

A paleta do app (Material 3) é derivada do seed `#4CAF50` — ver `mobile/src/m3/colors.ts`.

## Regenerar

```bash
python3 brand/gen_assets.py                 # SVGs + assets do app (precisa de inkscape)
/tmp/opencode/venv/bin/python brand/gen_docs.py   # documentos .docx (precisa de python-docx)
```

## Documentos

- `docs/FeatherTranskript-Guia-de-Identidade.docx` — narrativa e regras da marca (stakeholders).
- `docs/FeatherTranskript-Design-Language-System.docx` — tokens e componentes (design/dev).

Licença dos assets: MIT, mesma do repositório. Manrope é distribuída sob SIL Open Font License 1.1.

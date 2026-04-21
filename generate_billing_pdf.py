from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import os

# Register Japanese font
font_paths = [
    "/usr/share/fonts/truetype/fonts-japanese-gothic.ttf",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
    "/usr/share/fonts/truetype/noto/NotoSansCJKjp-Regular.otf",
    "/usr/share/fonts/noto-cjk/NotoSansCJKjp-Regular.otf",
]

font_registered = False
for fp in font_paths:
    if os.path.exists(fp):
        pdfmetrics.registerFont(TTFont("Japanese", fp))
        font_registered = True
        break

if not font_registered:
    import subprocess
    result = subprocess.run(["fc-list", ":lang=ja"], capture_output=True, text=True)
    for line in result.stdout.splitlines():
        path = line.split(":")[0].strip()
        if path.endswith((".ttf", ".otf", ".ttc")) and os.path.exists(path):
            pdfmetrics.registerFont(TTFont("Japanese", path))
            font_registered = True
            break

if not font_registered:
    raise RuntimeError("日本語フォントが見つかりません。")

FONT = "Japanese"

billing_data = [
    {
        "month": "2026年3月利用分",
        "rows": [
            ["PRライト+ネット予約（固定費分）", "2026/03/01〜\n2026/03/31", "2026/02/01〜\n2026/07/31", "10,000", "1,000", "11,000", "ご入金待ち"],
            ["PRライト+ネット予約（ディナー従量費分）", "2026/03/01〜\n2026/03/31", "", "12,000", "1,200", "13,200", "ご入金待ち"],
            ["PRライト+ネット予約（ランチ従量費分）", "2026/03/01〜\n2026/03/31", "", "0", "0", "0", "ご入金待ち"],
        ],
        "total": ["22,000", "2,200", "24,200"],
    },
    {
        "month": "2026年2月利用分",
        "rows": [
            ["PRライト+ネット予約（固定費分）", "2026/02/01〜\n2026/02/28", "2026/02/01〜\n2026/07/31", "10,000", "1,000", "11,000", "ご入金済み"],
            ["PRライト+ネット予約（ディナー従量費分）", "2026/02/01〜\n2026/02/28", "", "10,600", "1,060", "11,660", "ご入金済み"],
            ["PRライト+ネット予約（ランチ従量費分）", "2026/02/01〜\n2026/02/28", "", "0", "0", "0", "ご入金済み"],
        ],
        "total": ["20,600", "2,060", "22,660"],
    },
    {
        "month": "2026年1月利用分",
        "rows": [
            ["PRライト+ネット予約（固定費分）", "2026/01/01〜\n2026/01/31", "2025/08/01〜\n2026/01/31", "10,000", "1,000", "11,000", "ご入金済み"],
            ["PRライト+ネット予約（ディナー従量費分）", "2026/01/01〜\n2026/01/31", "", "9,000", "900", "9,900", "ご入金済み"],
            ["PRライト+ネット予約（ランチ従量費分）", "2026/01/01〜\n2026/01/31", "", "0", "0", "0", "ご入金済み"],
        ],
        "total": ["19,000", "1,900", "20,900"],
    },
    {
        "month": "2025年12月利用分",
        "rows": [
            ["PRライト+ネット予約（固定費分）", "2025/12/01〜\n2025/12/31", "2025/08/01〜\n2026/01/31", "10,000", "1,000", "11,000", "ご入金済み"],
            ["PRライト+ネット予約（ディナー従量費分）", "2025/12/01〜\n2025/12/31", "", "17,600", "1,760", "19,360", "ご入金済み"],
            ["PRライト+ネット予約（ランチ従量費分）", "2025/12/01〜\n2025/12/31", "", "0", "0", "0", "ご入金済み"],
        ],
        "total": ["27,600", "2,760", "30,360"],
    },
    {
        "month": "2025年11月利用分",
        "rows": [
            ["PRライト+ネット予約（固定費分）", "2025/11/01〜\n2025/11/30", "2025/08/01〜\n2026/01/31", "10,000", "1,000", "11,000", "ご入金済み"],
            ["PRライト+ネット予約（ディナー従量費分）", "2025/11/01〜\n2025/11/30", "", "10,200", "1,020", "11,220", "ご入金済み"],
            ["PRライト+ネット予約（ランチ従量費分）", "2025/11/01〜\n2025/11/30", "", "0", "0", "0", "ご入金済み"],
        ],
        "total": ["20,200", "2,020", "22,220"],
    },
]

def make_cell(text, font=FONT, size=8, align="CENTER"):
    return Paragraph(
        f'<font name="{font}" size="{size}">{text}</font>',
        ParagraphStyle("cell", fontName=font, fontSize=size, alignment={"LEFT": 0, "CENTER": 1, "RIGHT": 2}[align]),
    )

def build_section(data):
    elements = []

    title_style = ParagraphStyle("title", fontName=FONT, fontSize=12, spaceAfter=4)
    elements.append(Paragraph(data["month"], title_style))

    header_style = ParagraphStyle("h", fontName=FONT, fontSize=8, alignment=1)
    headers = [
        [
            make_cell("商品名\nサービスプラン名"),
            make_cell("掲載期間"),
            make_cell("契約期間"),
            make_cell("金額（税抜）"),
            make_cell("消費税"),
            make_cell("金額（税込）"),
            make_cell("状態"),
        ]
    ]

    table_data = headers[:]
    for row in data["rows"]:
        table_data.append([make_cell(c, align="LEFT" if i == 0 else "CENTER") for i, c in enumerate(row)])

    total = data["total"]
    table_data.append([
        make_cell(""), make_cell(""), make_cell("合計", align="RIGHT"),
        make_cell(total[0], align="RIGHT"),
        make_cell(total[1], align="RIGHT"),
        make_cell(total[2], align="RIGHT"),
        make_cell(""),
    ])

    col_widths = [55*mm, 28*mm, 28*mm, 22*mm, 18*mm, 22*mm, 18*mm]
    t = Table(table_data, colWidths=col_widths, repeatRows=1)
    t.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (-1, -1), FONT),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1a3a5c")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("ROWBACKGROUNDS", (0, 1), (-1, -2), [colors.white, colors.HexColor("#f5f5f5")]),
        ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor("#e8e8e8")),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))

    elements.append(t)
    elements.append(Spacer(1, 8*mm))
    return elements


output_path = "/home/user/sakuragawa/食べログ_注文明細.pdf"
doc = SimpleDocTemplate(
    output_path,
    pagesize=A4,
    leftMargin=15*mm,
    rightMargin=15*mm,
    topMargin=15*mm,
    bottomMargin=15*mm,
)

title_style = ParagraphStyle("main_title", fontName=FONT, fontSize=16, spaceAfter=8, alignment=1)
subtitle_style = ParagraphStyle("subtitle", fontName=FONT, fontSize=10, spaceAfter=12, alignment=1)

story = [
    Paragraph("注文明細・ご契約情報", title_style),
    Paragraph("食べログ 店舗管理画面 ／ 酒処 さくらがわ", subtitle_style),
]

for section in billing_data:
    story.extend(build_section(section))

doc.build(story)
print(f"PDF生成完了: {output_path}")

"""Run python scripts/generate-resume.py with ReportLab 4 installed."""

from io import BytesIO
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

OUTPUT = Path(__file__).resolve().parents[1] / "public" / "christian-ortel-resume.pdf"
WIDTH, HEIGHT = letter
LEFT, RIGHT = 44, WIDTH - 44
INK = HexColor("#181818")
MUTED = HexColor("#494846")
RUST = HexColor("#A8430E")
RULE = HexColor("#D7D3CC")
NORMAL, BOLD = "Helvetica", "Helvetica-Bold"
BODY = ParagraphStyle("Body", fontName=NORMAL, fontSize=10.2, leading=14.0, textColor=INK)
GITHUB = "https://github.com/christianortel"

# Keep the text and link annotations in reading order for résumé parsers.
CONTACTS = [
    ("christian_ortel@yahoo.com", "mailto:christian_ortel@yahoo.com"),
    ("christianortel.com", "https://christianortel.com"),
    ("linkedin.com/in/christianortel", "https://linkedin.com/in/christianortel"),
    ("github.com/christianortel", GITHUB),
]

EXPERIENCE = [
    (
        "PwC via TEKsystems",
        "Data & Analytics Analyst, Learning Insights",
        "Aug 2026 - Present",
        [
            "Write SQL Server queries in Toad to investigate duplicate learner records, mismatched IDs and conflicting course completion data across systems.",
            "Run SQL extracts through Alteryx and check mandatory curriculum reports against learner transcripts and enrollment criteria.",
        ],
    ),
    (
        "Citi",
        "Assistant Vice President, Data Science Senior Analyst",
        "Jan 2023 - Mar 2026",
        [
            "Cut monthly compliance report preparation from <b>4 weeks to about 10 minutes</b> by using Python and pandas to turn Jira sprint data and performance metrics into PowerPoint slides.",
            "Helped build a Gemini workflow using retrieval-augmented generation (RAG) to turn plain-English questions into SQL for <b>1.5 million rows</b> in Snowflake. Ran A/B tests to improve query accuracy.",
            "Compared Tableau dashboards in test and production and flagged discrepancies for risk and engineering teams.",
        ],
    ),
    (
        "JPMorgan Chase via mThree",
        "Production Support Analyst",
        "Oct 2021 - Dec 2022",
        [
            "Built real-time Tableau dashboards with SQL to monitor payment processing. Used SQL and Excel VBA to automate pre-deployment checks for new clients.",
        ],
    ),
    (
        "iDecentralize Finance",
        "Co-Founder & Blockchain Developer",
        "2021 - 2025",
        [
            "Built OniGiri, a Python agent that used Llama 3.1 and CoinMarketCap data to publish market analysis. Developed Solidity contracts and a Node.js backend for an NFT collection on Polygon.",
        ],
    ),
]

PROJECTS = [
    ("ToxinMap", f"{GITHUB}/toxinmap", "Used Python to normalize EPA records and map U.S. toxic releases on a 3D globe."),
    ("Rockstar Games Sales", f"{GITHUB}/rockstar-games-sales", "Built a sales atlas with platform comparisons and an in-browser SQL lab."),
    ("Peptipedia", "https://peptipedia.xyz", "Created a searchable reference that explains peptide research in plain language."),
    ("Motionless Labs", "https://motionlesslabs.com", "Built a research catalog where buyers can look up lab reports by lot number."),
    ("Tallownaise", "https://tallownaise.com", "Developed a beef tallow mayonnaise brand and built its online storefront."),
]


def header(pdf):
    pdf.setFillColor(INK)
    pdf.setFont(BOLD, 29)
    pdf.drawString(LEFT, HEIGHT - 62, "Christian R. Ortel")
    pdf.setFont(NORMAL, 11.5)
    pdf.drawString(LEFT, HEIGHT - 81, "Data Analyst / Entrepreneur")
    pdf.setFillColor(MUTED)
    pdf.setFont(NORMAL, 10.5)
    pdf.drawRightString(RIGHT, HEIGHT - 81, "Tampa, FL")

    baseline, size = HEIGHT - 102, 9.4
    widths = [stringWidth(label, NORMAL, size) for label, _ in CONTACTS]
    gap = (RIGHT - LEFT - sum(widths)) / (len(CONTACTS) - 1)
    if gap < 10:
        raise ValueError("Contact links exceed the header width.")
    x = LEFT
    pdf.setFont(NORMAL, size)
    for (label, href), width in zip(CONTACTS, widths):
        if x > LEFT:
            pdf.setFillColor(RUST)
            pdf.circle(x - gap / 2, baseline + 3, 1.1, fill=1, stroke=0)
        pdf.setFillColor(MUTED)
        pdf.drawString(x, baseline, label)
        pdf.linkURL(href, (x, baseline - 3, x + width, baseline + size))
        x += width + gap
    return baseline


def section(pdf, y, title):
    y -= 26
    text = pdf.beginText(LEFT, y)
    text.setFillColor(RUST)
    text.setFont(BOLD, 9.5)
    text.setCharSpace(1.3)
    text.textOut(title.upper())
    text.setCharSpace(0)
    pdf.drawText(text)
    pdf.setStrokeColor(RULE)
    pdf.setLineWidth(0.65)
    pdf.line(text.getX() + 1.3 * len(title) + 12, y + 3.5, RIGHT, y + 3.5)
    return y - 10


def heading(pdf, y, name, detail, dates):
    y -= 10
    start = LEFT + stringWidth(name, BOLD, 11.3) + 15
    if start + stringWidth(detail, NORMAL, 10.1) > RIGHT - stringWidth(dates, NORMAL, 9.5) - 8:
        raise ValueError(f"Heading too wide for {name}.")
    pdf.setFillColor(INK)
    pdf.setFont(BOLD, 11.3)
    pdf.drawString(LEFT, y, name)
    pdf.setFont(NORMAL, 10.1)
    pdf.drawString(start, y, detail)
    pdf.setFillColor(MUTED)
    pdf.setFont(NORMAL, 9.5)
    pdf.drawRightString(RIGHT, y, dates)
    pdf.setStrokeColor(RULE)
    pdf.line(start - 7.5, y - 1, start - 7.5, y + 8)
    return y - 5


def paragraph(pdf, y, content, indent=0):
    block = Paragraph(content, BODY)
    _, height = block.wrap(RIGHT - LEFT - indent, HEIGHT)
    block.drawOn(pdf, LEFT + indent, y - height)
    return y - height


def detail_row(pdf, y, label, detail):
    pdf.setFont(BOLD, BODY.fontSize)
    pdf.setFillColor(INK)
    pdf.drawString(LEFT, y - BODY.fontSize, label)
    return paragraph(pdf, y, detail, indent=101)


def build():
    # Write only after layout checks pass, and keep repeated builds byte-identical.
    output = BytesIO()
    pdf = Canvas(output, pagesize=letter, invariant=1)
    pdf.setTitle("Christian R. Ortel | Resume")
    pdf.setAuthor("Christian R. Ortel")
    pdf.setSubject("Data Analyst / Entrepreneur")
    y = header(pdf)
    y = section(pdf, y, "Experience")
    for index, (company, role, dates, bullets) in enumerate(EXPERIENCE):
        y = heading(pdf, y - (8 if index else 0), company, role, dates)
        for item in bullets:
            pdf.setFillColor(MUTED)
            pdf.circle(LEFT + 3, y - 7.3, 1.25, fill=1, stroke=0)
            y = paragraph(pdf, y, item, indent=12) - 2

    y = paragraph(pdf, y - 5, "<b>Earlier roles</b> &nbsp; Nusr-Et, Accounting Analyst (2020 - 2021) &nbsp; · &nbsp; TD Bank, Bank Teller I (2019 - 2020)")
    y = section(pdf, y, "Selected projects & ventures")
    for name, url, description in PROJECTS:
        pdf.setFillColor(INK)
        pdf.setFont(BOLD, 10.2)
        pdf.drawString(LEFT, y - BODY.fontSize, name)
        edge = LEFT + stringWidth(name, BOLD, 10.2)
        pdf.linkURL(url, (LEFT, y - 13, edge, y))
        pdf.setStrokeColor(RUST)
        pdf.setLineWidth(0.6)
        pdf.line(LEFT, y - 12.5, edge, y - 12.5)
        y = paragraph(pdf, y, description, indent=124) - 4

    y = section(pdf, y, "Education & credentials")
    y = heading(pdf, y, "Suffolk University", "BS, Big Data & Business Analytics, Cybersecurity concentration", "May 2021")
    y = paragraph(pdf, y, "Dean’s List (2019 - 2021) &nbsp; · &nbsp; Trustee Scholarship &nbsp; · &nbsp; Transfer Excellence Award")
    y = detail_row(pdf, y - 6, "Python Institute", "PCAP - Certified Associate in Python Programming")
    y = detail_row(pdf, y - 2, "Google", "Data Analytics Professional Certificate")
    y = detail_row(pdf, y - 2, "mThree", "Production Support (SQL, Git, Kubernetes, R)")

    y = section(pdf, y, "Technical skills")
    y = detail_row(pdf, y, "Data & reporting", "SQL Server, Snowflake, Oracle SQL, Teradata, Alteryx, Tableau, Power BI, Excel VBA")
    y = detail_row(pdf, y - 3, "Programming & AI", "Python, pandas, NumPy, R, TypeScript, Git, Gemini, RAG, prompt evaluation")
    if y < 32:
        raise ValueError(f"Content extends past the bottom margin ({y:.1f} pt remaining).")
    pdf.showPage()
    pdf.save()
    OUTPUT.write_bytes(output.getvalue())
    print(f"Generated {OUTPUT} ({y:.1f} pt remaining).")


if __name__ == "__main__":
    build()

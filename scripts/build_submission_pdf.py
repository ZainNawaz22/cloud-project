"""Compile the combined Final Project submission PDF (RollNumber_FinalProject.pdf)."""

from __future__ import annotations

import json
import re
from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    Image,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = ROOT / "docs" / "submission_config.json"
ARCH_IMG_PATH = ROOT / "docs" / "architecture-diagram.png"
FINDINGS_PATH = ROOT / "docs" / "FINDINGS_REPORT.md"


def parse_findings_markdown(md_text: str) -> list[tuple[str, str]]:
    blocks: list[tuple[str, str]] = []
    para_lines: list[str] = []

    def flush_para():
        if para_lines:
            text = " ".join(para_lines).strip()
            text = re.sub(
                r"`([^`]+)`",
                r'<font name="Courier" size="8.8" color="#1e3a8a">\1</font>',
                text,
            )
            blocks.append(("p", text))
            para_lines.clear()

    for raw_line in md_text.splitlines():
        line = raw_line.strip()
        if not line:
            flush_para()
        elif line.startswith("# "):
            flush_para()
            blocks.append(("h1", line[2:].strip()))
        elif line.startswith("## "):
            flush_para()
            blocks.append(("h2", line[3:].strip()))
        else:
            para_lines.append(line)
    flush_para()
    return blocks


def make_screenshot_card(title: str, path: Path, caption: str, styles, max_h=1.95 * inch) -> list:
    items = [Paragraph(f"<b>{title}</b>", styles["SubSection"])]
    if path.exists():
        img = Image(str(path))
        max_w = 6.8 * inch
        scale = min(max_w / img.imageWidth, max_h / img.imageHeight, 1.0)
        img.drawWidth = img.imageWidth * scale
        img.drawHeight = img.imageHeight * scale
        items.append(img)
        items.append(Paragraph(caption, styles["Caption"]))
    else:
        placeholder = Table(
            [
                [
                    Paragraph(
                        f"<b>[Pending Cloud Deployment Screenshot]</b><br/>"
                        f"Save screenshot to <font name='Courier'>{path.relative_to(ROOT).as_posix()}</font> "
                        f"and run <font name='Courier'>python scripts/build_submission_pdf.py</font>.<br/>"
                        f"<i>{caption}</i>",
                        styles["Placeholder"],
                    )
                ]
            ],
            colWidths=[6.9 * inch],
            rowHeights=[1.12 * inch],
        )
        placeholder.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f8fafc")),
                    ("BOX", (0, 0), (-1, -1), 0.9, colors.HexColor("#94a3b8")),
                    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 12),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 12),
                ]
            )
        )
        items.append(placeholder)
    items.append(Spacer(1, 6))
    return items


def build_pdf():
    cfg = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    is_draft = bool(cfg.get("isDraft", True))
    roll = cfg["rollNumber"]
    out_path = (
        ROOT / "docs" / f"{roll}_FinalProject_DRAFT.pdf"
        if is_draft
        else ROOT / f"{roll}_FinalProject.pdf"
    )

    doc = SimpleDocTemplate(
        str(out_path),
        pagesize=letter,
        leftMargin=0.75 * inch,
        rightMargin=0.75 * inch,
        topMargin=0.65 * inch,
        bottomMargin=0.6 * inch,
        title=f"{roll} Final Project - {cfg['projectTitle']}",
        author=cfg["studentName"],
    )

    base = getSampleStyleSheet()
    styles = {
        "Title": ParagraphStyle(
            "TitleCustom",
            parent=base["Title"],
            fontName="Helvetica-Bold",
            fontSize=20,
            leading=24,
            textColor=colors.HexColor("#0f172a"),
            spaceAfter=5,
        ),
        "Subtitle": ParagraphStyle(
            "SubtitleCustom",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=10.5,
            leading=14,
            textColor=colors.HexColor("#475569"),
            alignment=1,
            spaceAfter=16,
        ),
        "Section": ParagraphStyle(
            "SectionCustom",
            parent=base["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=13.5,
            leading=17,
            textColor=colors.HexColor("#1e3a8a"),
            spaceBefore=4,
            spaceAfter=7,
        ),
        "SubSection": ParagraphStyle(
            "SubSectionCustom",
            parent=base["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=10.2,
            leading=13.5,
            textColor=colors.HexColor("#0f172a"),
            spaceBefore=5,
            spaceAfter=3,
        ),
        "Body": ParagraphStyle(
            "BodyCustom",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9.5,
            leading=13.6,
            textColor=colors.HexColor("#1e293b"),
            spaceAfter=6,
        ),
        "FindingsBody": ParagraphStyle(
            "FindingsBody",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9.4,
            leading=13.4,
            textColor=colors.HexColor("#1e293b"),
            spaceAfter=5.5,
        ),
        "Cell": ParagraphStyle(
            "CellCustom",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.5,
            leading=11.5,
            textColor=colors.HexColor("#1e293b"),
        ),
        "CellHeader": ParagraphStyle(
            "CellHeaderCustom",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=8.6,
            leading=11.5,
            textColor=colors.white,
        ),
        "Caption": ParagraphStyle(
            "CaptionCustom",
            parent=base["Normal"],
            fontName="Helvetica-Oblique",
            fontSize=8.2,
            leading=10.8,
            textColor=colors.HexColor("#475569"),
            spaceBefore=3,
        ),
        "Placeholder": ParagraphStyle(
            "PlaceholderCustom",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.5,
            leading=12.5,
            textColor=colors.HexColor("#475569"),
            alignment=1,
        ),
    }

    story = []

    # ------------------------------------------------------------------
    # PAGE 1: Cover Metadata, Clickable Links & Requirements Table
    # ------------------------------------------------------------------
    story.append(Spacer(1, 8))
    story.append(Paragraph(cfg["course"], styles["Title"]))
    story.append(
        Paragraph(
            f"Final Project Report — {cfg['projectTitle']}"
            + (" (Pre-Deployment Draft)" if is_draft else ""),
            styles["Subtitle"],
        )
    )

    meta_table = Table(
        [
            ["Student Name", cfg["studentName"], "Roll Number", roll],
            ["Instructor", cfg["instructor"], "Section", cfg["section"]],
            ["Teaching Assistant", cfg["teachingAssistant"], "Semester", cfg["semester"]],
            ["Institution", cfg["university"], "Hosting Platform", "AWS Amplify Gen 2"],
        ],
        colWidths=[1.35 * inch, 2.05 * inch, 1.35 * inch, 2.15 * inch],
    )
    meta_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f1f5f9")),
                ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#f1f5f9")),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9.0),
                ("GRID", (0, 0), (-1, -1), 0.6, colors.HexColor("#cbd5e1")),
                ("PADDING", (0, 0), (-1, -1), 5.5),
            ]
        )
    )
    story.append(meta_table)
    story.append(Spacer(1, 14))

    story.append(Paragraph("Project Links (Clickable)", styles["Section"]))
    gh_url = cfg["githubRepoUrl"]
    live_url = cfg["liveAppUrl"]
    links_table = Table(
        [
            [
                Paragraph("<b>GitHub Repository</b>", styles["Cell"]),
                Paragraph(f'<a href="{gh_url}" color="#2563eb"><u>{gh_url}</u></a>', styles["Cell"]),
            ],
            [
                Paragraph("<b>Live Deployed Application</b>", styles["Cell"]),
                Paragraph(
                    f'<a href="{live_url}" color="#2563eb"><u>{live_url}</u></a>', styles["Cell"]
                ),
            ],
            [
                Paragraph("<b>CI Workflow File</b>", styles["Cell"]),
                Paragraph(
                    f'<a href="{gh_url}/blob/main/.github/workflows/ci.yml" color="#2563eb">'
                    f"<u>.github/workflows/ci.yml</u></a>",
                    styles["Cell"],
                ),
            ],
        ],
        colWidths=[1.9 * inch, 5.0 * inch],
    )
    links_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#eff6ff")),
                ("GRID", (0, 0), (-1, -1), 0.6, colors.HexColor("#bfdbfe")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(links_table)
    story.append(Spacer(1, 14))

    story.append(Paragraph("Implemented Serverless Requirements", styles["Section"]))
    req_data = [
        ("1", "Authentication", "Amazon Cognito User Pool with Google OAuth 2.0 federation and email fallback."),
        (
            "2",
            "Cognito Groups & Trigger",
            "Groups: Admins and Users. PostConfirmation Lambda assigns new email sign-ups to Users; PostAuthentication Lambda idempotently assigns first-time Google logins to Users.",
        ),
        (
            "3",
            "Dual Serverless APIs",
            "GraphQL: AWS AppSync (Photo & Comment models with Cognito User Pool auth). REST: API Gateway + Lambda protected by CognitoUserPoolsAuthorizer (/profile, /stats, /photos/analyze, /admin/audit).",
        ),
        (
            "4",
            "Storage",
            "Amazon S3 bucket (cloudVaultPhotos) with authenticated upload/view under photos/*, private user folders, and owner/Admin deletion.",
        ),
        (
            "5",
            "CI/CD Hosting",
            "GitHub main branch linked to AWS Amplify Hosting using amplify.yml (ampx pipeline-deploy + frontend Vite build).",
        ),
        (
            "6",
            "CI Pipeline Checks",
            "GitHub Actions (.github/workflows/ci.yml): ESLint, Prettier, Gitleaks secret scan, CodeQL static analysis, Trivy + npm audit (+ optional Snyk), and Vitest tests.",
        ),
        (
            "7",
            "Monitoring",
            "AWS CDK monitoring stack provisioning CloudVault-Operations-Dashboard, 3 Free-Tier metric alarms, and structured JSON/EMF Lambda logging.",
        ),
        (
            "8",
            "Deployment",
            "Complete application deployed via AWS Amplify Hosting with Free Tier sizing and public HTTPS URL.",
        ),
    ]
    req_rows = [
        [
            Paragraph("#", styles["CellHeader"]),
            Paragraph("Requirement", styles["CellHeader"]),
            Paragraph("AWS Service & Implementation Summary", styles["CellHeader"]),
        ]
    ] + [
        [
            Paragraph(num, styles["Cell"]),
            Paragraph(f"<b>{name}</b>", styles["Cell"]),
            Paragraph(desc, styles["Cell"]),
        ]
        for num, name, desc in req_data
    ]

    req_table = Table(req_rows, colWidths=[0.35 * inch, 1.55 * inch, 5.0 * inch])
    req_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e3a8a")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("PADDING", (0, 0), (-1, -1), 5.5),
            ]
        )
    )
    story.append(req_table)

    # ------------------------------------------------------------------
    # PAGE 2: Architecture Diagram (Submission Item 1)
    # ------------------------------------------------------------------
    story.append(PageBreak())
    story.append(Paragraph("1. System Architecture Diagram", styles["Section"]))
    story.append(
        Paragraph(
            "The diagram below shows every AWS service provisioned for CloudVault and traces how requests "
            "flow from the user browser through Cognito authentication, dual GraphQL and REST APIs, "
            "DynamoDB and S3 storage, CloudWatch monitoring, and the GitHub CI/CD pipeline.",
            styles["Body"],
        )
    )

    if ARCH_IMG_PATH.exists():
        arch_img = Image(str(ARCH_IMG_PATH))
        max_w = 6.95 * inch
        max_h = 4.65 * inch
        scale = min(max_w / arch_img.imageWidth, max_h / arch_img.imageHeight)
        arch_img.drawWidth = arch_img.imageWidth * scale
        arch_img.drawHeight = arch_img.imageHeight * scale
        story.append(arch_img)
        story.append(
            Paragraph(
                "Figure 1: CloudVault serverless architecture on AWS Amplify Gen 2 (Mermaid source: docs/architecture.mmd).",
                styles["Caption"],
            )
        )
    story.append(Spacer(1, 8))

    flow_data = [
        ("0", "AWS Amplify Hosting builds on every push to main and serves the React + Vite SPA over HTTPS."),
        ("1 - 2", "Users sign in with Google via Amazon Cognito OAuth 2.0 federation (or Cognito email fallback)."),
        ("3a / 3b", "PostConfirmation (email sign-up) and PostAuthentication (Google first sign-in) Lambdas add new users to Users."),
        ("4", "Signed-in users query and mutate Photo and Comment records through AWS AppSync GraphQL backed by DynamoDB."),
        ("5", "Frontend sends Cognito ID token to API Gateway REST endpoints (/profile, /stats, /photos/analyze, /admin/audit)."),
        ("6", "Approved images upload directly to Amazon S3 (photos/*) using Cognito Identity Pool scoped IAM credentials."),
        ("7 - 8", "All Lambdas emit structured JSON and EMF metrics to CloudWatch Logs, feeding the dashboard and 3 metric alarms."),
    ]
    flow_rows = [
        [Paragraph("Step", styles["CellHeader"]), Paragraph("Request Flow Description", styles["CellHeader"])]
    ] + [
        [Paragraph(f"<b>{step}</b>", styles["Cell"]), Paragraph(desc, styles["Cell"])]
        for step, desc in flow_data
    ]
    flow_table = Table(flow_rows, colWidths=[0.65 * inch, 6.25 * inch])
    flow_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("PADDING", (0, 0), (-1, -1), 4.8),
            ]
        )
    )
    story.append(flow_table)

    # ------------------------------------------------------------------
    # PAGE 3: Proof of Deployment, CI Checks & Monitoring (Items 2 & 3)
    # ------------------------------------------------------------------
    story.append(PageBreak())
    story.append(Paragraph("2. Proof of Deployment, CI Pipeline Checks & Monitoring", styles["Section"]))
    story.append(
        Paragraph(
            "Verification screenshots covering AWS Amplify automatic deployment, GitHub Actions CI checks "
            "(ESLint, Prettier, Gitleaks, CodeQL, Trivy/npm audit), the live authenticated application, "
            "and Amazon CloudWatch monitoring.",
            styles["Body"],
        )
    )

    shots = cfg.get("screenshots", {})
    story.extend(
        make_screenshot_card(
            "2.1 AWS Amplify Build & Deployment Pipeline",
            ROOT / shots.get("amplifyPipeline", "docs/screenshots/01-amplify-pipeline.png"),
            "AWS Amplify Hosting pipeline connected to GitHub main executing backend pipeline-deploy and frontend build.",
            styles,
        )
    )
    story.extend(
        make_screenshot_card(
            "2.2 GitHub Actions CI Workflow (All 5 Required Security & Quality Checks)",
            ROOT / shots.get("githubActionsCi", "docs/screenshots/02-github-actions-ci.png"),
            "GitHub Actions run passing ESLint, Prettier, Gitleaks secret scanning, CodeQL static analysis, Trivy/npm audit, and Vitest.",
            styles,
        )
    )
    story.extend(
        make_screenshot_card(
            "2.3 Live Deployed Application (Google Cognito Auth + S3 Gallery + Dual APIs)",
            ROOT / shots.get("liveAppGallery", "docs/screenshots/03-live-app-gallery.png"),
            "Deployed CloudVault application signed in via Google through Amazon Cognito with S3 image uploads and group badges.",
            styles,
        )
    )
    story.extend(
        make_screenshot_card(
            "2.4 Amazon CloudWatch Monitoring (Dashboard, Lambda Logs & 3 Alarms)",
            ROOT / shots.get("cloudWatchMonitoring", "docs/screenshots/04-cloudwatch-monitoring.png"),
            "CloudVault-Operations-Dashboard, Lambda structured logs, and 3 Free-Tier CloudWatch alarms in OK state.",
            styles,
        )
    )

    # ------------------------------------------------------------------
    # PAGE 4: Short Findings Report — Strictly One Page (Submission Item 4)
    # ------------------------------------------------------------------
    story.append(PageBreak())
    story.append(Paragraph("3. Short Findings Report (One Page)", styles["Section"]))
    findings_blocks = parse_findings_markdown(FINDINGS_PATH.read_text(encoding="utf-8"))
    for kind, content in findings_blocks:
        if kind == "h1":
            continue
        elif kind == "h2":
            story.append(Paragraph(content, styles["SubSection"]))
        else:
            story.append(Paragraph(content, styles["FindingsBody"]))

    doc.build(story)
    print(f"Built submission PDF: {out_path}")


if __name__ == "__main__":
    build_pdf()

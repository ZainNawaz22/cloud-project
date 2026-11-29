"""Generate a clean, publication-quality AWS architecture diagram for CloudVault."""

from pathlib import Path
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

OUT_PATH = Path(__file__).resolve().parent.parent / "docs" / "architecture-diagram.png"


def draw_zone(ax, x, y, w, h, title, bg_color, border_color, title_color):
    box = FancyBboxPatch(
        (x, y),
        w,
        h,
        boxstyle="round,pad=0.008,rounding_size=0.012",
        facecolor=bg_color,
        edgecolor=border_color,
        linewidth=1.4,
        linestyle="--",
        zorder=1,
    )
    ax.add_patch(box)
    ax.text(
        x + 0.012,
        y + h - 0.008,
        title,
        fontsize=9.0,
        fontweight="bold",
        color=title_color,
        va="top",
        ha="left",
        zorder=2,
    )


def draw_node(ax, x, y, w, h, title, subtitle, fill, edge, title_color="#0f172a", tag=None):
    box = FancyBboxPatch(
        (x, y),
        w,
        h,
        boxstyle="round,pad=0.006,rounding_size=0.01",
        facecolor=fill,
        edgecolor=edge,
        linewidth=1.5,
        zorder=3,
    )
    ax.add_patch(box)
    if tag:
        ax.text(
            x + w - 0.006,
            y + h - 0.005,
            tag,
            fontsize=6.5,
            fontweight="bold",
            color=edge,
            ha="right",
            va="top",
            zorder=4,
        )
    ax.text(
        x + w / 2,
        y + h * 0.64,
        title,
        fontsize=8.3,
        fontweight="bold",
        color=title_color,
        ha="center",
        va="center",
        zorder=4,
    )
    ax.text(
        x + w / 2,
        y + h * 0.27,
        subtitle,
        fontsize=6.8,
        color="#334155",
        ha="center",
        va="center",
        linespacing=1.25,
        zorder=4,
    )


def draw_arrow(ax, p1, p2, label="", color="#334155", style="-|>", ls="-", rad=0.0, lpos=(0, 0)):
    arrow = FancyArrowPatch(
        p1,
        p2,
        connectionstyle=f"arc3,rad={rad}",
        arrowstyle=style,
        mutation_scale=11,
        linewidth=1.35,
        linestyle=ls,
        color=color,
        zorder=5,
    )
    ax.add_patch(arrow)
    if label:
        mx = (p1[0] + p2[0]) / 2 + lpos[0]
        my = (p1[1] + p2[1]) / 2 + lpos[1]
        ax.text(
            mx,
            my,
            label,
            fontsize=6.6,
            fontweight="bold",
            color=color,
            ha="center",
            va="center",
            bbox=dict(boxstyle="round,pad=0.16", facecolor="#ffffff", edgecolor=color, lw=0.7),
            zorder=6,
        )


def draw_ortho_arrow(ax, points, label="", label_idx=0, lpos=(0, 0), color="#334155", ls="-"):
    """Draw a clean orthogonal polyline ending with an arrowhead."""
    xs = [p[0] for p in points[:-1]]
    ys = [p[1] for p in points[:-1]]
    if len(points) > 2:
        ax.plot(xs, ys, color=color, linewidth=1.35, linestyle=ls, zorder=5)
    arrow = FancyArrowPatch(
        points[-2],
        points[-1],
        arrowstyle="-|>",
        mutation_scale=11,
        linewidth=1.35,
        linestyle=ls,
        color=color,
        zorder=5,
    )
    ax.add_patch(arrow)
    if label:
        p_a, p_b = points[label_idx], points[label_idx + 1]
        mx = (p_a[0] + p_b[0]) / 2 + lpos[0]
        my = (p_a[1] + p_b[1]) / 2 + lpos[1]
        ax.text(
            mx,
            my,
            label,
            fontsize=6.5,
            fontweight="bold",
            color=color,
            ha="center",
            va="center",
            bbox=dict(boxstyle="round,pad=0.16", facecolor="#ffffff", edgecolor=color, lw=0.7),
            zorder=6,
        )


def main():
    fig, ax = plt.subplots(figsize=(14.8, 9.6), dpi=300)
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")
    fig.patch.set_facecolor("#ffffff")

    # Title Banner
    ax.text(
        0.5,
        0.968,
        "CloudVault — Serverless AWS Amplify Gen 2 Architecture",
        fontsize=15.0,
        fontweight="bold",
        color="#0f172a",
        ha="center",
        va="center",
    )
    ax.text(
        0.5,
        0.941,
        "End-to-End Request Flow: Client & Google OAuth, Cognito Groups + Triggers, Dual APIs (GraphQL + REST), S3 Storage, CloudWatch & CI/CD",
        fontsize=8.5,
        color="#475569",
        ha="center",
        va="center",
    )

    # ------------------------------------------------------------------
    # Top Zone: CI/CD & Automated Security Pipeline (y: 0.785 .. 0.918)
    # ------------------------------------------------------------------
    draw_zone(ax, 0.025, 0.788, 0.95, 0.130, "CI/CD & Automated Security Pipeline", "#f8fafc", "#64748b", "#334155")
    draw_node(
        ax, 0.042, 0.803, 0.215, 0.078,
        "GitHub Repository", "main branch + PRs\namplify/ · src/ · amplify.yml",
        "#ffffff", "#334155", tag="VCS"
    )
    draw_node(
        ax, 0.335, 0.803, 0.325, 0.078,
        "GitHub Actions CI Workflow", "ESLint · Prettier · Gitleaks Secret Scan\nCodeQL Static Analysis · Trivy/npm audit · Vitest",
        "#eff6ff", "#2563eb", tag="5+ Checks"
    )
    draw_node(
        ax, 0.742, 0.803, 0.215, 0.078,
        "AWS Amplify Hosting CI/CD", "Auto-build on push to main\nampx pipeline-deploy + CloudFront CDN",
        "#fff7ed", "#ea580c", tag="CD"
    )
    draw_arrow(ax, (0.264, 0.842), (0.329, 0.842), "Push / PR", color="#2563eb")
    draw_arrow(ax, (0.667, 0.842), (0.736, 0.842), "Merge", color="#ea580c")

    # ------------------------------------------------------------------
    # Left Zone: Client & External IdP (x: 0.025 .. 0.228, y: 0.115 .. 0.748)
    # ------------------------------------------------------------------
    draw_zone(ax, 0.025, 0.275, 0.205, 0.470, "Client & External Identity", "#f0fdf4", "#16a34a", "#166534")
    draw_node(
        ax, 0.040, 0.560, 0.175, 0.135,
        "User Browser SPA", "React 19 + TypeScript + Vite\nAmplify Auth / Data / Storage\nREST + GraphQL Client",
        "#ffffff", "#16a34a", tag="HTTPS"
    )
    draw_node(
        ax, 0.040, 0.315, 0.175, 0.115,
        "Google OAuth 2.0", "External Identity Provider\nopenid · email · profile\nOAuth 2.0 Federation",
        "#ffffff", "#dc2626", tag="IdP"
    )

    # ------------------------------------------------------------------
    # AWS Cloud Outer Zone (x: 0.260 .. 0.975, y: 0.115 .. 0.748)
    # ------------------------------------------------------------------
    draw_zone(ax, 0.260, 0.115, 0.715, 0.633, "AWS Cloud Account (AWS Free Tier · Region us-east-1)", "#fffbeb", "#d97706", "#92400e")

    # Subzone 1: Authentication & Cognito Triggers (y: 0.552 .. 0.712)
    draw_zone(ax, 0.280, 0.550, 0.675, 0.162, "Authentication & Cognito Group Automation", "#fef2f2", "#e11d48", "#9f1239")
    draw_node(
        ax, 0.296, 0.578, 0.195, 0.096,
        "Amazon Cognito", "User Pool + Identity Pool\nGroups: Admins, Users",
        "#ffffff", "#e11d48", tag="Auth"
    )
    draw_node(
        ax, 0.532, 0.578, 0.195, 0.096,
        "Lambda: post-confirmation", "PostConfirmation_ConfirmSignUp\nAdminAddUserToGroup -> Users",
        "#fff1f2", "#be123c", tag="Trigger"
    )
    draw_node(
        ax, 0.752, 0.578, 0.188, 0.096,
        "Lambda: post-authentication", "Google OAuth first sign-in\nIdempotent -> Users group",
        "#fff1f2", "#be123c", tag="Trigger"
    )

    # Subzone 2: Dual Serverless APIs (y: 0.312 .. 0.520)
    draw_zone(ax, 0.280, 0.310, 0.435, 0.208, "Dual Serverless APIs (Cognito Protected)", "#eff6ff", "#2563eb", "#1e40af")
    draw_node(
        ax, 0.296, 0.418, 0.195, 0.068,
        "AWS AppSync GraphQL", "Photo & Comment CRUD\nuserPool + Owner/Admins",
        "#ffffff", "#2563eb", tag="GraphQL"
    )
    draw_node(
        ax, 0.296, 0.324, 0.195, 0.068,
        "Amazon API Gateway", "REST + Cognito Authorizer\n/health /profile /stats /analyze /admin",
        "#ffffff", "#0284c7", tag="REST"
    )
    draw_node(
        ax, 0.525, 0.324, 0.175, 0.068,
        "Lambda: gallery-rest-api", "Upload Validation · S3 Stats\nAdmin RBAC · EMF Metrics",
        "#fff7ed", "#ea580c", tag="Compute"
    )

    # Subzone 3: Data & Object Storage (y: 0.310 .. 0.518)
    draw_zone(ax, 0.732, 0.310, 0.223, 0.208, "Data & Object Storage", "#ecfdf5", "#059669", "#065f46")
    draw_node(
        ax, 0.748, 0.418, 0.192, 0.068,
        "Amazon DynamoDB", "Photo & Comment tables\nOn-demand serverless NoSQL",
        "#ffffff", "#059669", tag="NoSQL"
    )
    draw_node(
        ax, 0.748, 0.324, 0.192, 0.068,
        "Amazon S3 Bucket", "cloudVaultPhotos (SSE-S3)\nphotos/* · private/{entity_id}/*",
        "#ffffff", "#0d9488", tag="S3"
    )

    # Subzone 4: Monitoring & Observability (y: 0.130 .. 0.268)
    draw_zone(ax, 0.280, 0.130, 0.675, 0.138, "Observability & Monitoring (Provisioned via AWS CDK)", "#faf5ff", "#9333ea", "#6b21a8")
    draw_node(
        ax, 0.296, 0.145, 0.198, 0.088,
        "CloudWatch Log Groups", "Structured JSON logs + EMF\nREST & Auth Trigger Lambdas",
        "#ffffff", "#9333ea", tag="Logs"
    )
    draw_node(
        ax, 0.522, 0.145, 0.204, 0.088,
        "CloudWatch Dashboard", "CloudVault-Operations-Dashboard\nInvocations · p95 · 4XX/5XX · EMF",
        "#ffffff", "#7e22ce", tag="Metrics"
    )
    draw_node(
        ax, 0.752, 0.145, 0.188, 0.088,
        "CloudWatch Alarms (3)", "RestApi Lambda Errors\nAPI 5XX · Auth Trigger Errors",
        "#ffffff", "#a21caf", tag="Alerts"
    )

    # ------------------------------------------------------------------
    # Clean Non-Overlapping Request Flow Arrows
    # ------------------------------------------------------------------
    # 0. Amplify Hosting -> Browser (via horizontal corridor y=0.768)
    draw_ortho_arrow(
        ax,
        [(0.848, 0.797), (0.848, 0.768), (0.128, 0.768), (0.128, 0.701)],
        label="0. Serves Web App (HTTPS)",
        label_idx=1,
        color="#ea580c",
        ls="--",
    )

    # 1. Browser -> Cognito
    draw_arrow(ax, (0.221, 0.648), (0.290, 0.648), "1. Auth", color="#e11d48", lpos=(0.0, 0.022))

    # 2. Google OAuth <-> Cognito (through vertical gap x=0.244)
    draw_ortho_arrow(
        ax,
        [(0.221, 0.380), (0.244, 0.380), (0.244, 0.605), (0.290, 0.605)],
        label="2. Google OAuth",
        label_idx=1,
        lpos=(0.0, 0.0),
        color="#dc2626",
    )

    # 3a. Cognito -> post-confirmation
    draw_arrow(ax, (0.497, 0.626), (0.526, 0.626), "3a", color="#be123c", lpos=(0, 0.024))

    # 3b. Cognito -> post-authentication (routed cleanly below boxes at y=0.562)
    draw_ortho_arrow(
        ax,
        [(0.435, 0.572), (0.435, 0.558), (0.846, 0.558), (0.846, 0.572)],
        label="3b. Federated Login -> Users",
        label_idx=1,
        lpos=(0.04, 0.0),
        color="#be123c",
    )

    # 4. Browser -> AppSync -> DynamoDB
    draw_ortho_arrow(
        ax,
        [(0.221, 0.610), (0.252, 0.610), (0.252, 0.452), (0.290, 0.452)],
        label="4. GraphQL",
        label_idx=1,
        lpos=(-0.002, -0.02),
        color="#2563eb",
    )
    draw_arrow(ax, (0.497, 0.452), (0.742, 0.452), "Photo / Comment CRUD", color="#059669", lpos=(0, 0.017))

    # 5. Browser -> API Gateway -> Lambda -> S3
    draw_ortho_arrow(
        ax,
        [(0.221, 0.585), (0.236, 0.585), (0.236, 0.358), (0.290, 0.358)],
        label="5. REST",
        label_idx=1,
        lpos=(-0.004, -0.08),
        color="#0284c7",
    )
    # API Gateway -> Cognito (JWT verify along x=0.508 corridor)
    draw_ortho_arrow(
        ax,
        [(0.497, 0.376), (0.508, 0.376), (0.508, 0.592), (0.497, 0.592)],
        label="JWT",
        label_idx=1,
        lpos=(0.0, 0.03),
        color="#e11d48",
        ls=":",
    )
    draw_arrow(ax, (0.497, 0.350), (0.519, 0.350), "", color="#ea580c")
    draw_arrow(ax, (0.706, 0.358), (0.742, 0.358), "Stats", color="#0d9488", lpos=(0, 0.017))

    # 6. Browser -> S3 Direct Upload/View (routed cleanly down the left edge below Google OAuth at y=0.289!)
    draw_ortho_arrow(
        ax,
        [(0.040, 0.590), (0.031, 0.590), (0.031, 0.289), (0.844, 0.289), (0.844, 0.318)],
        label="6. Direct S3 Image Upload & View (Cognito Identity Pool IAM)",
        label_idx=2,
        lpos=(0.06, 0.0),
        color="#0d9488",
    )

    # 7. Telemetry -> CloudWatch Logs -> Dashboard -> Alarms
    draw_ortho_arrow(
        ax,
        [(0.612, 0.318), (0.612, 0.275), (0.395, 0.275), (0.395, 0.239)],
        label="7. Lambda & API Logs / EMF",
        label_idx=1,
        lpos=(0.0, 0.0),
        color="#9333ea",
        ls="--",
    )
    # Auth trigger telemetry down right edge (x=0.962) into Logs/Dashboard
    draw_ortho_arrow(
        ax,
        [(0.946, 0.626), (0.964, 0.626), (0.964, 0.275), (0.612, 0.275)],
        label="",
        color="#9333ea",
        ls="--",
    )
    draw_arrow(ax, (0.500, 0.189), (0.516, 0.189), "", color="#7e22ce")
    draw_arrow(ax, (0.732, 0.189), (0.746, 0.189), "8", color="#a21caf", lpos=(0, 0.02))

    # 2-Line Crisp Footer Legend (no horizontal clipping!)
    legend_text = (
        "Request Flow Legend:   [0] Amplify CDN serves React SPA   |   [1-2] Google OAuth 2.0 via Amazon Cognito   |   "
        "[3a/3b] PostConfirmation & PostAuthentication auto-assign Users group\n"
        "[4] AWS AppSync GraphQL -> DynamoDB   |   [5] API Gateway REST + Cognito Authorizer -> Lambda   |   "
        "[6] Direct S3 upload/view   |   [7-8] CloudWatch Logs, Dashboard & 3 Alarms"
    )
    ax.text(
        0.5,
        0.052,
        legend_text,
        fontsize=7.3,
        color="#334155",
        ha="center",
        va="center",
        linespacing=1.55,
        bbox=dict(boxstyle="round,pad=0.45", facecolor="#f1f5f9", edgecolor="#cbd5e1", lw=1.0),
    )

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    plt.tight_layout(pad=0.25)
    fig.savefig(OUT_PATH, dpi=300, facecolor="#ffffff")
    plt.close(fig)
    print(f"Saved architecture diagram to: {OUT_PATH}")


if __name__ == "__main__":
    main()

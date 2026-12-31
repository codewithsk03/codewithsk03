/**
 * Generates docs/index.html — the 100% video-exact Full-Page Interactive Live Profile
 * for GitHub Pages (includes Neo-Brutalist Left Sidebar, hover tooltips on projects,
 * live auto-synced SVGs, and the 2x3 Dark Neo-Brutalist Pinned Repositories grid).
 * Also copies generated SVGs into docs/assets/ so /docs is completely self-contained.
 */

import fs from "node:fs";
import path from "node:path";

function esc(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtNum(n) {
  return Number(n || 0).toLocaleString("en-US");
}

export function generateInteractiveSite(rootDir, data) {
  const docsDir = path.join(rootDir, "docs");
  const docsAssetsDir = path.join(docsDir, "assets");
  const srcAssetsDir = path.join(rootDir, "assets");

  fs.mkdirSync(docsAssetsDir, { recursive: true });

  // Copy all SVGs + optional avatar.png into docs/assets/
  for (const f of fs.readdirSync(srcAssetsDir)) {
    if (f.endsWith(".svg") || f === "avatar.png" || f === "avatar.jpg" || f === "avatar.webp") {
      fs.copyFileSync(path.join(srcAssetsDir, f), path.join(docsAssetsDir, f));
    }
  }

  // Save data snapshot inside docs/data.json
  fs.writeFileSync(path.join(docsDir, "data.json"), JSON.stringify(data, null, 2), "utf8");

  const c = data.config;
  const g = data.github;
  const lc = data.leetcode;
  const topSkill = g.thisMonthSkills[0] || { name: "DSA", pct: 0 };
  const activeMonthShort = g.activeMonthName.split(" ")[0].slice(0, 3);

  const hasCustomAvatar = ["avatar.png", "avatar.jpg", "avatar.webp"].find((f) =>
    fs.existsSync(path.join(srcAssetsDir, f))
  );
  const avatarSrc = hasCustomAvatar ? `./assets/${hasCustomAvatar}` : g.avatarUrl;

  // Order pinned repos like the video's bottom 2x3 grid: GEO AI, RETAIL ML, ML LAB, AGENTIC AI, ANALYTICS, JAVASCRIPT
  const pinnedOrder = ["GEO AI", "RETAIL ML", "ML LAB", "AGENTIC AI", "ANALYTICS", "JAVASCRIPT"];
  const pinnedProjects = [...(g.featuredProjects || [])].sort((a, b) => {
    const ia = pinnedOrder.indexOf(a.badge);
    const ib = pinnedOrder.indexOf(b.badge);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  const highlightIcons = {
    trophy: "🏆",
    chart: "📊",
    medal: "🥉",
  };

  const projectCardsHtml = (g.featuredProjects || [])
    .map(
      (p) => `
      <a class="proj-link" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" data-tooltip="↗ github.com/${esc(c.username)}/${esc(p.name)}">
        <img src="./assets/05-project-${esc(p.index)}.svg" alt="${esc(p.name)}" loading="lazy" />
      </a>`
    )
    .join("\n");

  const pinnedCardsHtml = pinnedProjects
    .map(
      (p) => `
      <a class="pinned-card" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">
        <div class="pinned-bar" style="background:${esc(p.pinnedAccent || "#FFD400")}">
          <span class="pinned-cat">● ${esc(p.badge)}</span>
          <span class="pinned-pub">PUBLIC</span>
        </div>
        <div class="pinned-body">
          <div class="pinned-title">${esc(p.name)}</div>
          <p class="pinned-desc">${esc(p.description)}</p>
          <div class="pinned-foot">
            <span class="pinned-lang"><i class="lang-dot" style="background:${esc(p.pinnedAccent || "#FFD400")}"></i>${esc(p.language)}</span>
            <span class="pinned-open" style="color:${esc(p.pinnedAccent || "#FFD400")}">OPEN ↗</span>
          </div>
        </div>
      </a>`
    )
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(c.displayName)} (@${esc(c.username)}) · Neo-Brutalist Live GitHub Profile</title>
  <meta name="description" content="${esc(c.bio)}" />
  <style>
    :root {
      --bg: #0d1117;
      --surface: #161b22;
      --border: #30363d;
      --text: #e6edf3;
      --muted: #8b949e;
      --yellow: #ffd400;
      --ink: #0a0a0a;
      --lime: #a3e635;
      --pink: #ff77a8;
      --blue: #60a5fa;
      --teal: #2dd4bf;
      --orange: #ff9f1c;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.5;
    }
    .mono { font-family: Consolas, "DejaVu Sans Mono", ui-monospace, monospace; }

    /* Top GitHub-inspired Nav */
    .topbar {
      background: #010409;
      border-bottom: 1px solid var(--border);
      position: sticky;
      top: 0;
      z-index: 40;
    }
    .topbar-inner {
      max-width: 1280px;
      margin: 0 auto;
      padding: 12px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .nav-left { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--text);
      text-decoration: none;
      font-weight: 800;
      font-size: 15px;
    }
    .nav-tabs { display: flex; align-items: center; gap: 16px; font-size: 13.5px; }
    .nav-tab {
      color: var(--muted);
      text-decoration: none;
      padding: 6px 2px;
      border-bottom: 2px solid transparent;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .nav-tab.active {
      color: var(--text);
      font-weight: 700;
      border-bottom-color: #f78166;
    }
    .nav-tab:hover { color: var(--text); }
    .pill-cnt {
      background: #21262d;
      color: var(--text);
      border-radius: 999px;
      padding: 1px 7px;
      font-size: 11px;
      font-weight: 700;
    }
    .live-badge {
      background: #141920;
      border: 1.5px solid var(--yellow);
      color: var(--yellow);
      padding: 4px 12px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.5px;
      text-decoration: none;
    }

    /* Main 2-column layout */
    .layout {
      max-width: 1280px;
      margin: 28px auto 64px;
      padding: 0 24px;
      display: grid;
      grid-template-columns: 292px minmax(0, 1fr);
      gap: 28px;
      align-items: start;
    }

    /* Left Sidebar */
    .sidebar { position: sticky; top: 72px; }
    .avatar-wrap {
      position: relative;
      width: 264px;
      height: 264px;
      margin-bottom: 16px;
    }
    .avatar-ring {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      padding: 8px;
      background: var(--yellow);
      border: 4px solid var(--ink);
      box-shadow: 0 0 0 2px var(--yellow);
      overflow: hidden;
    }
    .avatar-ring img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 50%;
      display: block;
      background: #1f2937;
    }
    .status-pill {
      position: absolute;
      right: 6px;
      bottom: 16px;
      background: #0d1117;
      border: 2px solid var(--yellow);
      color: var(--text);
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
    }
    .profile-name { font-size: 26px; font-weight: 800; line-height: 1.2; }
    .profile-login { color: var(--muted); font-size: 17px; margin-bottom: 14px; }
    .profile-bio { font-size: 14px; color: #c9d1d9; margin-bottom: 16px; }
    .follow-btn {
      display: block;
      width: 100%;
      text-align: center;
      background: var(--yellow);
      color: var(--ink);
      font-weight: 900;
      font-size: 14px;
      padding: 10px 14px;
      border: 2.5px solid var(--ink);
      box-shadow: 4px 4px 0 var(--ink);
      text-decoration: none;
      margin-bottom: 16px;
      transition: transform 0.12s ease;
    }
    .follow-btn:hover { transform: translate(-2px, -2px); box-shadow: 6px 6px 0 var(--ink); }
    .meta-list {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 7px;
      font-size: 13px;
      color: #c9d1d9;
      margin-bottom: 18px;
    }
    .meta-list a { color: #58a6ff; text-decoration: none; }
    .meta-list a:hover { text-decoration: underline; }
    .meta-list a.kaggle-link { color: var(--yellow); }

    .sidebar-stats {
      background: #0b0f14;
      border: 1.5px solid var(--border);
      border-radius: 6px;
      padding: 12px 14px;
      margin-bottom: 18px;
    }
    .stat-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 4px 0;
      font-size: 12px;
      font-weight: 800;
    }
    .stat-row .k { color: var(--muted); }
    .stat-row .v-yellow { color: var(--yellow); }
    .stat-row .v-lime { color: var(--lime); }
    .stat-row .v-pink { color: var(--pink); }
    .stat-row .v-blue { color: var(--blue); }

    .highlights-title { font-size: 14px; font-weight: 800; margin-bottom: 8px; }
    .highlights-list {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 13px;
      color: #c9d1d9;
    }

    /* Right README Frame */
    .readme-shell {
      border: 1px solid var(--border);
      border-radius: 8px;
      overflow: hidden;
      background: var(--yellow);
    }
    .readme-bar {
      background: #161b22;
      border-bottom: 1px solid var(--border);
      padding: 10px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      color: var(--muted);
    }
    .readme-bar b { color: var(--text); }
    .svg-stack {
      display: flex;
      flex-direction: column;
      background: var(--yellow);
      line-height: 0;
    }
    .svg-stack > img { width: 100%; height: auto; display: block; }

    /* CTA 5-button row */
    .cta-row {
      display: flex;
      width: 100%;
      background: #0b0b0b;
      line-height: 0;
    }
    .cta-row a { display: block; transition: filter 0.15s ease, transform 0.15s ease; }
    .cta-row a:hover { filter: brightness(1.08); transform: translateY(-1px); }
    .cta-row img { width: 100%; height: auto; display: block; }

    /* Featured Projects 2x3 interactive grid */
    .projects-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      background: var(--yellow);
      line-height: 0;
    }
    .proj-link {
      position: relative;
      display: block;
      transition: transform 0.14s ease;
    }
    .proj-link img { width: 100%; height: auto; display: block; }
    .proj-link:hover { transform: translate(-2px, -2px); z-index: 5; }
    .proj-link::after {
      content: attr(data-tooltip);
      position: absolute;
      top: 56px;
      right: 26px;
      background: #0b0b0b;
      color: var(--yellow);
      border: 2px solid var(--yellow);
      box-shadow: 4px 4px 0 #000;
      padding: 6px 10px;
      font-family: Consolas, ui-monospace, monospace;
      font-size: 11px;
      font-weight: 800;
      line-height: 1.2;
      opacity: 0;
      pointer-events: none;
      transform: translateY(4px);
      transition: opacity 0.15s ease, transform 0.15s ease;
      white-space: nowrap;
    }
    .proj-link:hover::after { opacity: 1; transform: translateY(0); }

    /* Bottom Upgraded 2x3 Dark Neo-Brutalist Pinned Repositories */
    .pinned-section { margin-top: 28px; }
    .pinned-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
      gap: 12px;
      flex-wrap: wrap;
    }
    .pinned-head h2 { font-size: 16px; font-weight: 800; }
    .pinned-head span.sub { font-size: 13px; color: var(--muted); font-weight: 500; }
    .pinned-tag {
      background: var(--yellow);
      color: var(--ink);
      border: 2px solid var(--ink);
      padding: 3px 10px;
      font-size: 11px;
      font-weight: 900;
    }
    .pinned-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }
    .pinned-card {
      display: flex;
      flex-direction: column;
      background: #0b0f16;
      border: 2.5px solid #263040;
      border-radius: 6px;
      overflow: hidden;
      text-decoration: none;
      color: var(--text);
      transition: transform 0.14s ease, border-color 0.14s ease;
    }
    .pinned-card:hover {
      transform: translate(-3px, -3px);
      border-color: var(--yellow);
      box-shadow: 5px 5px 0 var(--ink);
    }
    .pinned-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 7px 14px;
      color: var(--ink);
      font-family: Consolas, ui-monospace, monospace;
      font-size: 11.5px;
      font-weight: 900;
      border-bottom: 2.5px solid var(--ink);
    }
    .pinned-pub {
      background: #0b0b0b;
      color: #ffffff;
      padding: 2px 7px;
      font-size: 10px;
      letter-spacing: 0.4px;
    }
    .pinned-body {
      padding: 16px;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .pinned-title {
      color: #58a6ff;
      font-size: 16px;
      font-weight: 800;
      margin-bottom: 6px;
    }
    .pinned-desc {
      color: #9fb0c4;
      font-size: 13px;
      line-height: 1.45;
      margin-bottom: 16px;
      flex: 1;
    }
    .pinned-foot {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: Consolas, ui-monospace, monospace;
      font-size: 12px;
      font-weight: 800;
      padding-top: 10px;
      border-top: 1px solid #1f2937;
    }
    .pinned-lang { color: #9fb0c4; display: inline-flex; align-items: center; gap: 7px; }
    .lang-dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }

    @media (max-width: 960px) {
      .layout { grid-template-columns: 1fr; }
      .sidebar { position: static; }
      .avatar-wrap { width: 180px; height: 180px; }
    }
    @media (max-width: 640px) {
      .projects-grid, .pinned-grid { grid-template-columns: 1fr; }
      .cta-row { flex-wrap: wrap; }
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <div class="nav-left">
        <a class="brand" href="https://github.com/${esc(c.username)}" target="_blank" rel="noopener noreferrer">
          <svg height="26" width="26" viewBox="0 0 16 16" fill="#e6edf3"><path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg>
          <span>${esc(c.username)}</span>
        </a>
        <nav class="nav-tabs">
          <a class="nav-tab active" href="#top">Overview</a>
          <a class="nav-tab" href="https://github.com/${esc(c.username)}?tab=repositories" target="_blank" rel="noopener noreferrer">Repositories <span class="pill-cnt">${g.publicRepos}</span></a>
          <a class="nav-tab" href="https://github.com/${esc(c.username)}?tab=projects" target="_blank" rel="noopener noreferrer">Projects</a>
          <a class="nav-tab" href="https://github.com/${esc(c.username)}?tab=stars" target="_blank" rel="noopener noreferrer">Stars <span class="pill-cnt">${g.totalStars}</span></a>
        </nav>
      </div>
      <a class="live-badge mono" href="https://github.com/${esc(c.username)}" target="_blank" rel="noopener noreferrer">LIVE GITHUB PROFILE · AUTO-UPDATING ↗</a>
    </div>
  </header>

  <main class="layout" id="top">
    <!-- Left Profile Sidebar -->
    <aside class="sidebar">
      <div class="avatar-wrap">
        <div class="avatar-ring">
          <img src="${esc(avatarSrc)}" alt="${esc(c.displayName)}" />
        </div>
        <div class="status-pill">⚡ ${esc(c.status)}</div>
      </div>

      <h1 class="profile-name">${esc(c.displayName)}</h1>
      <div class="profile-login">${esc(c.username)} · ${esc(c.pronouns)}</div>
      <p class="profile-bio">${esc(c.bio)}</p>

      <a class="follow-btn" href="https://github.com/${esc(c.username)}" target="_blank" rel="noopener noreferrer">Follow on GitHub</a>

      <ul class="meta-list">
        <li>👥 <b>${g.followers}</b> followers · <b>${g.following}</b> following</li>
        <li>📍 ${esc(c.location)}</li>
        <li>✉ <a href="mailto:${esc(c.email)}">${esc(c.email)}</a></li>
        <li>in <a href="${esc(c.linkedin)}" target="_blank" rel="noopener noreferrer">${esc(c.linkedinHandle)}</a></li>
        <li><b>K</b> <a class="kaggle-link" href="${esc(c.kaggle)}" target="_blank" rel="noopener noreferrer">${esc(c.kaggleHandle)}</a></li>
      </ul>

      <div class="sidebar-stats mono">
        <div class="stat-row"><span class="k">1Y CONTRIBS</span><span class="v-yellow">${fmtNum(g.totalContributions1Y)}</span></div>
        <div class="stat-row"><span class="k">ACTIVE STREAK</span><span class="v-lime">${g.activeStreak} DAYS</span></div>
        <div class="stat-row"><span class="k">${esc(activeMonthShort)} TOP SKILL</span><span class="v-pink">${esc(topSkill.name)} ${topSkill.pct.toFixed(1)}%</span></div>
        <div class="stat-row"><span class="k">LEETCODE</span><span class="v-blue">${lc.solved} / ${fmtNum(lc.totalQuestions)}</span></div>
      </div>

      <div class="highlights-title">Highlights</div>
      <ul class="highlights-list">
        ${c.highlights.map((h) => `<li>${highlightIcons[h.icon] || "★"} ${esc(h.text)}</li>`).join("\n        ")}
      </ul>
    </aside>

    <!-- Main Neo-Brutalist Profile Column -->
    <section>
      <div class="readme-shell">
        <div class="readme-bar mono">
          <span>${esc(c.username)} / <b>README.md</b></span>
          <span>NB-1 PRO · Auto-Updating · Synced ${esc(data.generatedAt.slice(0, 10))}</span>
        </div>

        <div class="svg-stack">
          <img src="./assets/01-hero.svg" alt="Hero Banner" />

          <div class="cta-row">
            <a style="width:27.6%" href="mailto:${esc(c.email)}" title="Email ${esc(c.email)}"><img src="./assets/cta-email.svg" alt="Email" /></a>
            <a style="width:13.7%" href="${esc(c.linkedin)}" target="_blank" rel="noopener noreferrer" title="LinkedIn"><img src="./assets/cta-linkedin.svg" alt="LinkedIn" /></a>
            <a style="width:21.3%" href="${esc(c.kaggle)}" target="_blank" rel="noopener noreferrer" title="Kaggle"><img src="./assets/cta-kaggle.svg" alt="Kaggle" /></a>
            <a style="width:17.8%" href="https://leetcode.com/u/${esc(c.username)}/" target="_blank" rel="noopener noreferrer" title="LeetCode"><img src="./assets/cta-leetcode.svg" alt="LeetCode" /></a>
            <a style="width:19.6%" href="https://github.com/${esc(c.username)}" target="_blank" rel="noopener noreferrer" title="GitHub"><img src="./assets/cta-github.svg" alt="GitHub" /></a>
          </div>

          <img src="./assets/02-activity-graphs.svg" alt="01 / Live Data & Activity Graphs" />
          <img src="./assets/03-leetcode-dsa.svg" alt="02 / LeetCode & DSA Analytics" />
          <img src="./assets/04-tech-stack.svg" alt="03 / Complete Tech & Data Stack" />
          <img src="./assets/05-projects-header.svg" alt="04 / Featured Public Projects" />

          <div class="projects-grid">
            ${projectCardsHtml}
          </div>

          <img src="./assets/06-contribution-snake.svg" alt="05 / 52-Week Contribution Snake" />
          <img src="./assets/07-activity-prs.svg" alt="06 / Activity Overview & Pull Requests" />
          <img src="./assets/08-achievements-footer.svg" alt="07 / GitHub Achievements & Milestones" />
        </div>
      </div>

      <!-- Upgraded 2x3 Dark Neo-Brutalist Pinned Repositories -->
      <div class="pinned-section">
        <div class="pinned-head">
          <h2>Pinned Repositories <span class="sub">(6 recommended pins · 2×3)</span></h2>
          <span class="pinned-tag mono">DS/ML · BIG DATA · PWA</span>
        </div>
        <div class="pinned-grid">
          ${pinnedCardsHtml}
        </div>
      </div>
    </section>
  </main>
</body>
</html>
`;

  fs.writeFileSync(path.join(docsDir, "index.html"), html, "utf8");
  console.log("Generated docs/index.html + synced docs/assets/");
}

/**
 * Neo-Brutalist NB-1 PRO SVG Generator for GitHub Profile README.
 * Generates crisp, self-contained SVGs (with pure-CSS marquee & 52-week snake animations)
 * that render natively inside GitHub's README without any external dependencies.
 */

import fs from "node:fs";
import path from "node:path";

const W = 920;
const BG_YELLOW = "#FFD400";
const INK = "#0A0A0A";
const FONT_SANS = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const FONT_MONO = "'Consolas', 'DejaVu Sans Mono', 'Liberation Mono', ui-monospace, monospace";

function esc(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function fmtNum(n) {
  return Number(n || 0).toLocaleString("en-US");
}

function wrapText(text, maxChars, maxLines = 3) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  let consumed = 0;

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars) {
      cur = next;
      consumed = i + 1;
    } else {
      if (cur) {
        lines.push(cur);
        if (lines.length >= maxLines) {
          cur = "";
          break;
        }
        cur = w;
        consumed = i + 1;
      } else {
        lines.push(w.slice(0, maxChars));
        consumed = i + 1;
        if (lines.length >= maxLines) break;
      }
    }
  }
  if (cur && lines.length < maxLines) {
    lines.push(cur);
  }
  if (consumed < words.length && lines.length > 0) {
    let last = lines[lines.length - 1];
    if (last.length > maxChars - 3) last = last.slice(0, maxChars - 3).trimEnd();
    lines[lines.length - 1] = `${last}...`;
  }
  return lines;
}

function neoBox(x, y, w, h, { fill = "#FFFFFF", stroke = INK, sw = 3, shadow = 5, rx = 0 } = {}) {
  let out = "";
  if (shadow > 0) {
    out += `<rect x="${x + shadow}" y="${y + shadow}" width="${w}" height="${h}" rx="${rx}" fill="${INK}"/>`;
  }
  out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  return out;
}

function sectionHeader(y, title, badgeText = "", badgeFill = "#A3E635", badgeTextFill = INK) {
  let out = `
    <text x="24" y="${y + 22}" font-family="${FONT_SANS}" font-size="18" font-weight="900" fill="${INK}" letter-spacing="0.4">${esc(title)}</text>
    <line x1="24" y1="${y + 34}" x2="${W - 24}" y2="${y + 34}" stroke="${INK}" stroke-width="3"/>
  `;
  if (badgeText) {
    const bw = Math.max(120, Math.round(badgeText.length * 7.2 + 24));
    const bx = W - 24 - bw;
    out += neoBox(bx, y + 2, bw, 24, { fill: badgeFill, sw: 2, shadow: 3 });
    out += `<text x="${bx + bw / 2}" y="${y + 18}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="800" fill="${badgeTextFill}">${esc(badgeText)}</text>`;
  }
  return out;
}

function svgWrap(w, h, body, extraCss = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
  <style>
    text { font-variant-numeric: tabular-nums; }
    ${extraCss}
  </style>
  ${body}
</svg>`;
}

/* ============================================================================
 * 01 / HERO SVG (Animated Marquee + DATA. MODELS. IMPACT. + Lime Card + 4 KPIs)
 * ============================================================================ */
function renderHero(data) {
  const H = 446;
  const g = data.github;
  const c = data.config;

  const tickerUnit = c.tickerItems.map((t) => `★  ${t}  `).join(" ") + " ";
  const tickerTrack = tickerUnit.repeat(3);

  const css = `
    @keyframes nbMarquee {
      0% { transform: translateX(0); }
      100% { transform: translateX(-760px); }
    }
    .marquee-track { animation: nbMarquee 18s linear infinite; }
  `;

  // 4 KPI Cards
  const kpis = [
    {
      bg: "#60A5FA",
      label: "DS / ML CODE SHARE",
      val: `${g.dsMlShare.toFixed(1)}%`,
      sub: "Jupyter + Python",
    },
    {
      bg: "#FF77A8",
      label: "PEAK DAY (30D)",
      val: fmtNum(g.peakDay30.count),
      sub: g.peakDay30.label || "--",
    },
    {
      bg: "#FFFFFF",
      label: "ACTIVE STREAK",
      val: `${g.activeStreak}D`,
      sub: `Best: ${g.bestStreak}D (1Y)`,
    },
    {
      bg: "#FF9F1C",
      label: "PUBLIC TOOLS",
      val: `${g.totalLiveSkills}+`,
      sub: "Auto-scanned",
    },
  ];

  let kpiMarkup = "";
  const kpiW = 205;
  const kpiGap = 17;
  kpis.forEach((k, idx) => {
    const x = 24 + idx * (kpiW + kpiGap);
    const y = 324;
    kpiMarkup += neoBox(x, y, kpiW, 102, { fill: k.bg, sw: 3, shadow: 5 });
    kpiMarkup += `
      <text x="${x + 14}" y="${y + 24}" font-family="${FONT_MONO}" font-size="10.5" font-weight="800" fill="${INK}" letter-spacing="0.4">${esc(k.label)}</text>
      <text x="${x + 14}" y="${y + 67}" font-family="${FONT_SANS}" font-size="34" font-weight="900" fill="${INK}">${esc(k.val)}</text>
      <text x="${x + 14}" y="${y + 89}" font-family="${FONT_MONO}" font-size="11" font-weight="700" fill="${INK}" opacity="0.88">${esc(k.sub)}</text>
    `;
  });

  const subtitleLines = wrapText(c.heroSubtitle, 68, 2);

  const body = `
    <rect width="${W}" height="${H}" fill="${BG_YELLOW}"/>

    <!-- Top Dark Scrolling Marquee Ticker -->
    <defs>
      <clipPath id="tickerClip"><rect x="0" y="0" width="${W}" height="38"/></clipPath>
    </defs>
    <rect x="0" y="0" width="${W}" height="38" fill="#0B0B0B"/>
    <line x1="0" y1="38" x2="${W}" y2="38" stroke="${INK}" stroke-width="3"/>
    <g clip-path="url(#tickerClip)">
      <g class="marquee-track">
        <text x="16" y="24" font-family="${FONT_MONO}" font-size="12.5" font-weight="800" fill="${BG_YELLOW}" letter-spacing="1">${esc(tickerTrack)}</text>
      </g>
    </g>

    <!-- Open Badge -->
    ${neoBox(24, 58, 396, 30, { fill: "#FF77A8", sw: 2.5, shadow: 4 })}
    <circle cx="40" cy="73" r="4" fill="${INK}"/>
    <text x="52" y="77" font-family="${FONT_MONO}" font-size="11" font-weight="800" fill="${INK}" letter-spacing="0.4">${esc(c.openBadge)}</text>

    <!-- Giant Headline: DATA. MODELS. IMPACT. -->
    <text x="24" y="148" font-family="${FONT_SANS}" font-size="54" font-weight="900" fill="${INK}" letter-spacing="-1">${esc(c.heroHeadline[0] || "DATA.")}</text>
    <text x="24" y="200" font-family="${FONT_SANS}" font-size="54" font-weight="900" fill="#2563EB" letter-spacing="-1">${esc(c.heroHeadline[1] || "MODELS.")}</text>
    <text x="24" y="252" font-family="${FONT_SANS}" font-size="54" font-weight="900" fill="${INK}" letter-spacing="-1">${esc(c.heroHeadline[2] || "IMPACT.")}</text>

    <!-- Hero Subtitle -->
    <text x="24" y="280" font-family="${FONT_SANS}" font-size="14" font-weight="700" fill="${INK}">${esc(subtitleLines[0] || "")}</text>
    <text x="24" y="300" font-family="${FONT_SANS}" font-size="14" font-weight="700" fill="${INK}">${esc(subtitleLines[1] || "")}</text>

    <!-- Tilted Lime Stats Card -->
    <g transform="rotate(1.3 740 166)">
      ${neoBox(592, 60, 298, 222, { fill: "#A3E635", sw: 3, shadow: 6 })}
      <text x="616" y="136" font-family="${FONT_SANS}" font-size="64" font-weight="900" fill="${INK}" letter-spacing="-2">${esc(fmtNum(g.totalContributions1Y))}</text>
      <text x="616" y="160" font-family="${FONT_MONO}" font-size="12" font-weight="800" fill="${INK}" letter-spacing="0.6">CONTRIBUTIONS (1Y)</text>
      <line x1="616" y1="178" x2="866" y2="178" stroke="${INK}" stroke-width="2.5"/>
      <text x="616" y="232" font-family="${FONT_SANS}" font-size="38" font-weight="900" fill="${INK}">${esc(g.activeStreak)}D</text>
      <text x="616" y="254" font-family="${FONT_MONO}" font-size="11" font-weight="800" fill="${INK}">ACTIVE STREAK</text>
      <text x="760" y="232" font-family="${FONT_SANS}" font-size="38" font-weight="900" fill="${INK}">${esc(g.publicRepos)}</text>
      <text x="760" y="254" font-family="${FONT_MONO}" font-size="11" font-weight="800" fill="${INK}">PUBLIC REPOS</text>
    </g>

    <!-- 4 KPI Cards -->
    ${kpiMarkup}
  `;

  return svgWrap(W, H, body, css);
}

/* ============================================================================
 * CTA BUTTONS (5 individually clickable SVGs matching the video's dark strip)
 * ============================================================================ */
function renderCtaButtons(data) {
  const emailShort = data.config.email.split("@")[0].toUpperCase();
  const specs = [
    {
      file: "cta-email.svg",
      w: 254,
      label: `EMAIL · ${emailShort}`,
      bg: "#141414",
      text: BG_YELLOW,
      border: BG_YELLOW,
      padL: 16,
      padR: 6,
    },
    {
      file: "cta-linkedin.svg",
      w: 126,
      label: "in LINKEDIN",
      bg: "#60A5FA",
      text: INK,
      border: INK,
      padL: 5,
      padR: 5,
    },
    {
      file: "cta-kaggle.svg",
      w: 196,
      label: `K KAGGLE · ${data.config.kaggleHandle.split("/").pop().toUpperCase()}`,
      bg: "#2DD4BF",
      text: INK,
      border: INK,
      padL: 5,
      padR: 5,
    },
    {
      file: "cta-leetcode.svg",
      w: 164,
      label: `LC LEETCODE · ${data.leetcode.solved}`,
      bg: "#FF9F1C",
      text: INK,
      border: INK,
      padL: 5,
      padR: 5,
    },
    {
      file: "cta-github.svg",
      w: 180,
      label: `GITHUB · @${data.config.username.toUpperCase()}`,
      bg: BG_YELLOW,
      text: INK,
      border: INK,
      padL: 6,
      padR: 16,
    },
  ];

  const H = 68;
  return specs.map((s) => {
    const bw = s.w - s.padL - s.padR;
    const body = `
      <rect width="${s.w}" height="${H}" fill="#0B0B0B"/>
      <rect x="0" y="0" width="${s.w}" height="6" fill="${BG_YELLOW}"/>
      <rect x="0" y="${H - 6}" width="${s.w}" height="6" fill="${BG_YELLOW}"/>
      <rect x="${s.padL}" y="15" width="${bw}" height="38" fill="${s.bg}" stroke="${s.border}" stroke-width="2.5"/>
      <text x="${s.padL + bw / 2}" y="39" text-anchor="middle" font-family="${FONT_MONO}" font-size="11.5" font-weight="900" fill="${s.text}" letter-spacing="0.3">${esc(s.label)}</text>
    `;
    return { file: s.file, svg: svgWrap(s.w, H, body) };
  });
}

/* ============================================================================
 * 02 / SECTION 01 — LIVE DATA & ACTIVITY GRAPHS
 * ============================================================================ */
function renderActivityGraphs(data) {
  const g = data.github;
  const MONTHS_SHORT = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

  // --- Card 1: Daily Contributions (Last 30 Days) ---
  const c1Y = 64;
  const c1H = 264;
  const days30 = g.last30Days || [];
  const max30 = Math.max(10, ...days30.map((d) => d.count));
  const yMax = Math.ceil(max30 / 5) * 5;
  const chartX = 76;
  const chartY = c1Y + 46;
  const chartW = 796;
  const chartH = 156;

  let dailySvg = neoBox(24, c1Y, W - 48, c1H, { fill: "#FFFFFF", sw: 3, shadow: 5 });
  dailySvg += `<text x="42" y="${c1Y + 28}" font-family="${FONT_MONO}" font-size="12.5" font-weight="900" fill="${INK}">DAILY CONTRIBUTIONS (LAST 30 DAYS)</text>`;
  dailySvg += `<text x="42" y="${chartY + chartH / 2}" transform="rotate(-90 42 ${chartY + chartH / 2})" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.5" font-weight="800" fill="#2563EB">CONTRIBUTIONS</text>`;

  // Gridlines (4 steps)
  for (let i = 0; i <= 4; i++) {
    const val = Math.round((yMax * i) / 4);
    const py = chartY + chartH - (chartH * i) / 4;
    dailySvg += `<line x1="${chartX}" y1="${py}" x2="${chartX + chartW}" y2="${py}" stroke="${i === 0 ? INK : "#CBD5E1"}" stroke-width="${i === 0 ? 2 : 1}" ${i > 0 ? 'stroke-dasharray="4 4"' : ""}/>`;
    dailySvg += `<text x="${chartX - 8}" y="${py + 4}" text-anchor="end" font-family="${FONT_MONO}" font-size="10" font-weight="800" fill="${INK}">${val}</text>`;
  }
  dailySvg += `<line x1="${chartX}" y1="${chartY}" x2="${chartX}" y2="${chartY + chartH}" stroke="${INK}" stroke-width="2"/>`;

  const slotW = chartW / Math.max(1, days30.length);
  const barW = Math.min(18, Math.max(10, slotW - 7));
  let prevMonth = "";

  days30.forEach((d, idx) => {
    const bx = chartX + idx * slotW + (slotW - barW) / 2;
    const bh = d.count > 0 ? Math.max(4, (d.count / yMax) * (chartH - 12)) : 0;
    const by = chartY + chartH - bh;
    const isPeak = d.count > 0 && d.count === g.peakDay30.count;
    let fill = "#60A5FA";
    if (isPeak) fill = "#FF77A8";
    else if (d.count >= yMax * 0.45) fill = "#FF9F1C";
    else if (d.count >= yMax * 0.16) fill = "#FFD400";

    if (bh > 0) {
      dailySvg += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" fill="${fill}" stroke="${INK}" stroke-width="1.5"/>`;
      dailySvg += `<text x="${(bx + barW / 2).toFixed(1)}" y="${(by - 5).toFixed(1)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="9" font-weight="900" fill="${INK}">${d.count}</text>`;
    } else {
      dailySvg += `<text x="${(bx + barW / 2).toFixed(1)}" y="${chartY + chartH - 4}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" font-weight="700" fill="#94A3B8">0</text>`;
    }

    const dayNum = String(parseInt(d.date.slice(8, 10), 10));
    const mShort = MONTHS_SHORT[parseInt(d.date.slice(5, 7), 10) - 1] || "";
    dailySvg += `<text x="${(bx + barW / 2).toFixed(1)}" y="${chartY + chartH + 15}" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.5" font-weight="800" fill="${isPeak ? "#E11D48" : INK}">${dayNum}</text>`;
    if (mShort !== prevMonth) {
      dailySvg += `<text x="${(bx + barW / 2).toFixed(1)}" y="${chartY + chartH + 28}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" font-weight="900" fill="#2563EB">${mShort}</text>`;
      prevMonth = mShort;
    }
  });
  dailySvg += `<text x="${chartX + chartW / 2}" y="${c1Y + c1H - 12}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" font-weight="800" fill="#2563EB">DATE (DAY OF MONTH)</text>`;

  // --- Helper for Skill Breakdown Cards ---
  const skillColors = ["#FF77A8", "#60A5FA", "#FFD400", "#C4B5FD", "#2DD4BF"];
  function renderSkillCard(y, title, skills) {
    const rows = Math.max(1, Math.ceil(skills.length / 2));
    const h = 48 + rows * 58;
    let out = neoBox(24, y, W - 48, h, { fill: "#FFFFFF", sw: 3, shadow: 5 });
    out += `<text x="42" y="${y + 28}" font-family="${FONT_MONO}" font-size="12.5" font-weight="900" fill="${INK}">${esc(title)}</text>`;
    const colW = 406;
    skills.forEach((s, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 42 + col * (colW + 24);
      const sy = y + 48 + row * 58;
      const fill = skillColors[i % skillColors.length];
      const barFillW = Math.max(6, Math.round((Math.min(100, s.pct) / 100) * colW));
      out += `
        <text x="${x}" y="${sy + 12}" font-family="${FONT_MONO}" font-size="11.5" font-weight="900" fill="${INK}">#${i + 1} ${esc(s.name)}</text>
        <text x="${x + colW}" y="${sy + 12}" text-anchor="end" font-family="${FONT_MONO}" font-size="11.5" font-weight="900" fill="${INK}">${s.pct.toFixed(1)}% (${fmtNum(s.count)})</text>
        <rect x="${x}" y="${sy + 20}" width="${colW}" height="20" fill="#FFFFFF" stroke="${INK}" stroke-width="2"/>
        <rect x="${x}" y="${sy + 20}" width="${barFillW}" height="20" fill="${fill}" stroke="${INK}" stroke-width="2"/>
      `;
    });
    return { svg: out, height: h };
  }

  const c2Y = c1Y + c1H + 18;
  const c2 = renderSkillCard(c2Y, `THIS MONTH SKILL BREAKDOWN — ${g.activeMonthName}`, g.thisMonthSkills.slice(0, 4));
  const c3Y = c2Y + c2.height + 18;
  const c3 = renderSkillCard(c3Y, "LAST 6 MONTHS SKILL BREAKDOWN", g.last6MonthsSkills.slice(0, 5));

  // --- Row 4: Public Language Mix (Left) + Skill Focus Radar (Right) ---
  const r4Y = c3Y + c3.height + 18;
  const r4H = 252;
  const leftW = 486;
  const rightX = 24 + leftW + 18;
  const rightW = W - 24 - rightX;

  let row4Svg = neoBox(24, r4Y, leftW, r4H, { fill: "#FFFFFF", sw: 3, shadow: 5 });
  row4Svg += `<text x="42" y="${r4Y + 28}" font-family="${FONT_MONO}" font-size="12.5" font-weight="900" fill="${INK}">PUBLIC LANGUAGE MIX</text>`;

  const langColors = ["#FF9F1C", "#FF77A8", "#60A5FA", "#A3E635", "#FB923C"];
  const trackX = 186;
  const trackW = 240;
  g.languageMix.slice(0, 5).forEach((l, i) => {
    const ly = r4Y + 56 + i * 37;
    const fw = Math.max(6, Math.round((Math.min(100, l.pct) / 100) * trackW));
    row4Svg += `
      <text x="42" y="${ly + 14}" font-family="${FONT_MONO}" font-size="11.5" font-weight="800" fill="${INK}">${esc(l.name)}</text>
      <rect x="${trackX}" y="${ly}" width="${trackW}" height="19" fill="#F1F5F9" stroke="${INK}" stroke-width="2"/>
      <rect x="${trackX}" y="${ly}" width="${fw}" height="19" fill="${langColors[i % langColors.length]}" stroke="${INK}" stroke-width="2"/>
      <text x="${trackX + trackW + 58}" y="${ly + 14}" text-anchor="end" font-family="${FONT_MONO}" font-size="11.5" font-weight="900" fill="${INK}">${l.pct.toFixed(1)}%</text>
    `;
  });

  // Skill Focus Radar
  row4Svg += neoBox(rightX, r4Y, rightW, r4H, { fill: "#FFFFFF", sw: 3, shadow: 5 });
  row4Svg += `<text x="${rightX + 18}" y="${r4Y + 28}" font-family="${FONT_MONO}" font-size="12.5" font-weight="900" fill="${INK}">SKILL FOCUS RADAR</text>`;

  const cx = rightX + rightW / 2;
  const cy = r4Y + 140;
  const radR = 72;
  const radarAxes = g.skillRadar || [];
  const nAxes = radarAxes.length || 6;

  // Concentric hexagons
  [0.33, 0.66, 1.0].forEach((scale) => {
    const pts = [];
    for (let i = 0; i < nAxes; i++) {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / nAxes;
      pts.push(`${(cx + Math.cos(ang) * radR * scale).toFixed(1)},${(cy + Math.sin(ang) * radR * scale).toFixed(1)}`);
    }
    row4Svg += `<polygon points="${pts.join(" ")}" fill="none" stroke="${scale === 1 ? "#64748B" : "#CBD5E1"}" stroke-width="${scale === 1 ? 1.5 : 1}"/>`;
  });

  // Spokes + Labels
  const dataPts = [];
  radarAxes.forEach((ax, i) => {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / nAxes;
    const ox = cx + Math.cos(ang) * radR;
    const oy = cy + Math.sin(ang) * radR;
    row4Svg += `<line x1="${cx}" y1="${cy}" x2="${ox.toFixed(1)}" y2="${oy.toFixed(1)}" stroke="#CBD5E1" stroke-width="1"/>`;

    const px = cx + Math.cos(ang) * radR * ax.value;
    const py = cy + Math.sin(ang) * radR * ax.value;
    dataPts.push({ x: px, y: py });

    const lx = cx + Math.cos(ang) * (radR + 18);
    const ly = cy + Math.sin(ang) * (radR + 15);
    let anchor = "middle";
    if (Math.cos(ang) > 0.25) anchor = "start";
    else if (Math.cos(ang) < -0.25) anchor = "end";
    row4Svg += `<text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="${anchor}" font-family="${FONT_MONO}" font-size="9.5" font-weight="900" fill="${INK}">${esc(ax.label)}</text>`;
  });

  row4Svg += `<polygon points="${dataPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}" fill="#60A5FA" fill-opacity="0.58" stroke="${INK}" stroke-width="2.5"/>`;
  dataPts.forEach((p) => {
    row4Svg += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#FFD400" stroke="${INK}" stroke-width="2"/>`;
  });

  // --- Row 5: Commits by Day of Week (Left) + End-to-End ML Workflow (Right) ---
  const r5Y = r4Y + r4H + 18;
  const r5H = 250;
  const dowW = 432;
  const wfX = 24 + dowW + 18;
  const wfW = W - 24 - wfX;

  let row5Svg = neoBox(24, r5Y, dowW, r5H, { fill: "#FFFFFF", sw: 3, shadow: 5 });
  row5Svg += `<text x="42" y="${r5Y + 28}" font-family="${FONT_MONO}" font-size="12.5" font-weight="900" fill="${INK}">COMMITS BY DAY OF WEEK</text>`;

  const dowColors = ["#60A5FA", "#A3E635", "#FFD400", "#FF9F1C", "#FF77A8", "#C4B5FD", "#2DD4BF"];
  const maxDow = Math.max(1, ...g.commitsByDow.map((d) => d.count));
  const dowBaseY = r5Y + 206;
  const dowMaxH = 136;
  row5Svg += `<line x1="42" y1="${dowBaseY}" x2="${24 + dowW - 18}" y2="${dowBaseY}" stroke="${INK}" stroke-width="2.5"/>`;

  g.commitsByDow.forEach((d, i) => {
    const bw = 36;
    const gap = 18;
    const bx = 48 + i * (bw + gap);
    const bh = Math.max(8, Math.round((d.count / maxDow) * dowMaxH));
    const by = dowBaseY - bh;
    row5Svg += `
      <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${dowColors[i]}" stroke="${INK}" stroke-width="2"/>
      <text x="${bx + bw / 2}" y="${by - 7}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="900" fill="${INK}">${d.count}</text>
      <text x="${bx + bw / 2}" y="${dowBaseY + 20}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="900" fill="${INK}">${d.label}</text>
    `;
  });

  // End-to-End ML Workflow (Dark Card)
  row5Svg += neoBox(wfX, r5Y, wfW, r5H, { fill: "#0B0B0B", sw: 3, shadow: 5 });
  row5Svg += `<text x="${wfX + 18}" y="${r5Y + 28}" font-family="${FONT_MONO}" font-size="12.5" font-weight="900" fill="${BG_YELLOW}">MY END-TO-END ML WORKFLOW</text>`;
  row5Svg += `<text x="${wfX + 18}" y="${r5Y + 46}" font-family="${FONT_MONO}" font-size="10" font-weight="700" fill="#E2E8F0">Raw data → validated model → explainable shipped product</text>`;

  const wfSteps = data.config.mlWorkflow || [];
  const tileW = (wfW - 48) / 2;
  const tileH = 44;
  wfSteps.slice(0, 6).forEach((st, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const tx = wfX + 18 + col * (tileW + 12);
    const ty = r5Y + 64 + row * (tileH + 14);
    row5Svg += `
      <rect x="${tx}" y="${ty}" width="${tileW}" height="${tileH}" fill="${st.color}" stroke="${INK}" stroke-width="2"/>
      <text x="${tx + 10}" y="${ty + 26}" font-family="${FONT_MONO}" font-size="10.5" font-weight="900" fill="${st.textColor || INK}">${esc(st.num)} — ${esc(st.label)}</text>
    `;
  });

  const H = r5Y + r5H + 22;
  const body = `
    <rect width="${W}" height="${H}" fill="${BG_YELLOW}"/>
    ${sectionHeader(14, "01 / LIVE DATA & ACTIVITY GRAPHS")}
    ${dailySvg}
    ${c2.svg}
    ${c3.svg}
    ${row4Svg}
    ${row5Svg}
  `;

  return svgWrap(W, H, body);
}

/* ============================================================================
 * 03 / SECTION 02 — LEETCODE & DSA ANALYTICS
 * ============================================================================ */
function renderLeetCode(data) {
  const lc = data.leetcode;
  const H = 342;
  const y0 = 64;
  const cardH = 252;

  // Card 1: Questions Solved (Left)
  const w1 = 274;
  let c1 = neoBox(24, y0, w1, cardH, { fill: "#FFFFFF", sw: 3, shadow: 5 });
  c1 += `<text x="42" y="${y0 + 26}" font-family="${FONT_MONO}" font-size="11.5" font-weight="900" fill="${INK}">QUESTIONS SOLVED</text>`;
  c1 += `<text x="42" y="${y0 + 82}" font-family="${FONT_SANS}" font-size="50" font-weight="900" fill="${INK}" letter-spacing="-1">${lc.solved}</text>`;
  c1 += `<text x="${42 + String(lc.solved).length * 30 + 10}" y="${y0 + 80}" font-family="${FONT_MONO}" font-size="15" font-weight="700" fill="#64748B">/ ${fmtNum(lc.totalQuestions)}</text>`;

  const diffs = [
    { label: "EASY", s: lc.easy.solved, t: lc.easy.total, fill: "#A3E635" },
    { label: "MED", s: lc.medium.solved, t: lc.medium.total, fill: "#FFD400" },
    { label: "HARD", s: lc.hard.solved, t: lc.hard.total, fill: "#FF77A8" },
  ];
  diffs.forEach((d, i) => {
    const dy = y0 + 108 + i * 32;
    const tw = 128;
    const fw = Math.max(4, Math.round((d.s / Math.max(1, d.t)) * tw));
    c1 += `
      <text x="42" y="${dy + 13}" font-family="${FONT_MONO}" font-size="11" font-weight="900" fill="${INK}">${d.label}</text>
      <rect x="82" y="${dy}" width="${tw}" height="16" fill="#F1F5F9" stroke="${INK}" stroke-width="2"/>
      <rect x="82" y="${dy}" width="${fw}" height="16" fill="${d.fill}" stroke="${INK}" stroke-width="2"/>
      <text x="${24 + w1 - 14}" y="${dy + 13}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" font-weight="800" fill="${INK}">${d.s}/${d.t}</text>
    `;
  });

  const accText = `ACCEPTANCE: ${lc.acceptanceRate.toFixed(1)}% (${lc.acSubmissions}/${lc.totalSubmissions})`;
  c1 += `<rect x="40" y="${y0 + cardH - 42}" width="${w1 - 32}" height="28" fill="#0B0B0B"/>`;
  c1 += `<text x="${40 + (w1 - 32) / 2}" y="${y0 + cardH - 24}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="900" fill="${BG_YELLOW}">${esc(accText)}</text>`;

  // Card 2: Top LeetCode Topics (Middle)
  const x2 = 24 + w1 + 16;
  const w2 = 318;
  let c2 = neoBox(x2, y0, w2, cardH, { fill: "#FFFFFF", sw: 3, shadow: 5 });
  c2 += `<text x="${x2 + 16}" y="${y0 + 26}" font-family="${FONT_MONO}" font-size="11.5" font-weight="900" fill="${INK}">TOP LEETCODE TOPICS</text>`;
  c2 += `<text x="${x2 + w2 - 14}" y="${y0 + 26}" text-anchor="end" font-family="${FONT_MONO}" font-size="10" font-weight="800" fill="#64748B">SOLVED/TOTAL</text>`;

  const topicColors = ["#2DD4BF", "#60A5FA", "#A3E635", "#FFD400", "#FF9F1C", "#FF77A8", "#C4B5FD"];
  const topics = lc.topTopics.slice(0, 7);
  topics.forEach((t, i) => {
    const ty = y0 + 44 + i * 28;
    const bx = x2 + 114;
    const bw = 122;
    const ratio = Math.min(1, t.solved / Math.max(1, t.total));
    const fw = Math.max(5, Math.round(ratio * bw));
    const shortName = t.name.length > 13 ? t.name.slice(0, 12) + "…" : t.name;
    c2 += `
      <text x="${x2 + 16}" y="${ty + 13}" font-family="${FONT_MONO}" font-size="10.5" font-weight="800" fill="${INK}">${esc(shortName)}</text>
      <rect x="${bx}" y="${ty + 2}" width="${bw}" height="15" fill="#F1F5F9" stroke="${INK}" stroke-width="1.8"/>
      <rect x="${bx}" y="${ty + 2}" width="${fw}" height="15" fill="${topicColors[i % topicColors.length]}" stroke="${INK}" stroke-width="1.8"/>
      <text x="${x2 + w2 - 14}" y="${ty + 13}" text-anchor="end" font-family="${FONT_MONO}" font-size="10" font-weight="800" fill="${INK}">${t.solved}/${t.total}</text>
    `;
  });

  // Card 3: Rank & Contest Stats (Right, Dark)
  const x3 = x2 + w2 + 16;
  const w3 = W - 24 - x3;
  let c3 = neoBox(x3, y0, w3, cardH, { fill: "#0B0B0B", sw: 3, shadow: 5 });
  c3 += `<text x="${x3 + 18}" y="${y0 + 26}" font-family="${FONT_MONO}" font-size="11.5" font-weight="900" fill="${BG_YELLOW}">RANK &amp; CONTEST STATS</text>`;
  const rankStr = lc.ranking > 0 ? `#${fmtNum(lc.ranking)}` : "#--";
  c3 += `<text x="${x3 + 18}" y="${y0 + 74}" font-family="${FONT_SANS}" font-size="33" font-weight="900" fill="#A3E635" letter-spacing="-0.5">${esc(rankStr)}</text>`;
  c3 += `<text x="${x3 + 18}" y="${y0 + 95}" font-family="${FONT_MONO}" font-size="10.5" font-weight="800" fill="#94A3B8">GLOBAL LEETCODE RANK</text>`;
  c3 += `<line x1="${x3 + 18}" y1="${y0 + 110}" x2="${x3 + w3 - 18}" y2="${y0 + 110}" stroke="#334155" stroke-width="2"/>`;

  c3 += `
    <text x="${x3 + 18}" y="${y0 + 138}" font-family="${FONT_MONO}" font-size="12" font-weight="900" fill="#FFFFFF">LC STREAK: <tspan fill="#FF9F1C">${lc.streak} DAYS</tspan></text>
    <text x="${x3 + 18}" y="${y0 + 164}" font-family="${FONT_MONO}" font-size="12" font-weight="900" fill="#FFFFFF">ACTIVE DAYS: <tspan fill="#2DD4BF">${lc.activeDays} DAYS</tspan></text>
    <text x="${x3 + 18}" y="${y0 + 190}" font-family="${FONT_MONO}" font-size="12" font-weight="900" fill="#FFFFFF">CONTESTS: <tspan fill="#FF77A8">${lc.contestsAttended} ATTENDED</tspan></text>
  `;

  c3 += `<rect x="${x3 + 18}" y="${y0 + cardH - 44}" width="${w3 - 36}" height="28" fill="#FF9F1C" stroke="${INK}" stroke-width="2"/>`;
  c3 += `<text x="${x3 + w3 / 2}" y="${y0 + cardH - 25}" text-anchor="middle" font-family="${FONT_MONO}" font-size="12" font-weight="900" fill="${INK}">RATING: ${lc.rating}</text>`;

  const body = `
    <rect width="${W}" height="${H}" fill="${BG_YELLOW}"/>
    ${sectionHeader(14, "02 / LEETCODE & DSA ANALYTICS", `LIVE · LEETCODE @${lc.username.toUpperCase()}`, "#A3E635", INK)}
    ${c1}
    ${c2}
    ${c3}
  `;
  return svgWrap(W, H, body);
}

/* ============================================================================
 * 04 / SECTION 03 — COMPLETE TECH & DATA STACK (Auto-wrapping Neo-Brutalist pills)
 * ============================================================================ */
function renderTechStack(data) {
  const g = data.github;
  const cats = g.techStack || [];
  const colW = 426;
  const colGap = 20;
  const padX = 16;
  const pillH = 26;
  const pillGapX = 8;
  const pillGapY = 8;

  // Layout pills per category first so paired row heights match cleanly!
  const laidOut = cats.map((cat) => {
    let cx = 0;
    let cy = 0;
    const maxRowW = colW - padX * 2;
    const pills = [];
    for (const s of cat.skills) {
      const pw = Math.max(48, Math.round(s.name.length * 7.4 + 20));
      if (cx > 0 && cx + pw > maxRowW) {
        cx = 0;
        cy += pillH + pillGapY;
      }
      pills.push({ name: s.name, color: s.color, x: cx, y: cy, w: pw });
      cx += pw + pillGapX;
    }
    const contentH = cy + pillH;
    const cardH = 52 + contentH + 18;
    return { ...cat, pills, cardH };
  });

  // Pair into 2-column rows
  let curY = 66;
  let cardsSvg = "";
  for (let i = 0; i < laidOut.length; i += 2) {
    const left = laidOut[i];
    const right = laidOut[i + 1];
    const rowH = Math.max(left.cardH, right ? right.cardH : 0);

    [left, right].forEach((cat, col) => {
      if (!cat) return;
      const x = 24 + col * (colW + colGap);
      cardsSvg += neoBox(x, curY, colW, rowH, { fill: "#FFFFFF", sw: 3, shadow: 5 });
      cardsSvg += `<circle cx="${x + 22}" cy="${curY + 25}" r="4.5" fill="${cat.dotColor}"/>`;
      cardsSvg += `<text x="${x + 34}" y="${curY + 29}" font-family="${FONT_MONO}" font-size="12" font-weight="900" fill="#2563EB">${esc(cat.id)} / <tspan fill="${INK}">${esc(cat.title)}</tspan></text>`;

      cat.pills.forEach((p) => {
        const px = x + padX + p.x;
        const py = curY + 46 + p.y;
        cardsSvg += `<rect x="${px}" y="${py}" width="${p.w}" height="${pillH}" fill="${p.color}" stroke="${INK}" stroke-width="2"/>`;
        cardsSvg += `<text x="${px + p.w / 2}" y="${py + 17}" text-anchor="middle" font-family="${FONT_MONO}" font-size="11" font-weight="800" fill="${INK}">${esc(p.name)}</text>`;
      });
    });

    curY += rowH + 18;
  }

  const H = curY + 6;
  const body = `
    <rect width="${W}" height="${H}" fill="${BG_YELLOW}"/>
    ${sectionHeader(14, "03 / COMPLETE TECH & DATA STACK", `${g.totalLiveSkills} LIVE SKILLS · ${g.publicRepos} PUBLIC REPOS`, "#A3E635", INK)}
    ${cardsSvg}
  `;
  return svgWrap(W, H, body);
}

/* ============================================================================
 * 05 / SECTION 04 — FEATURED PUBLIC PROJECTS (Header + 6 Clickable Cards)
 * ============================================================================ */
function renderProjectsHeader() {
  const H = 62;
  const body = `
    <rect width="${W}" height="${H}" fill="${BG_YELLOW}"/>
    ${sectionHeader(14, "04 / FEATURED PUBLIC PROJECTS")}
  `;
  return svgWrap(W, H, body);
}

function renderProjectCards(data) {
  const projects = data.github.featuredProjects || [];
  const CW = 460;
  const CH = 224;

  return projects.slice(0, 6).map((p, idx) => {
    const isLeft = idx % 2 === 0;
    const x = isLeft ? 24 : 10;
    const w = CW - (isLeft ? 34 : 34); // 426px card width inside 460px canvas
    const y = 8;
    const h = 200;

    const badgeW = Math.max(76, Math.round(p.badge.length * 7.6 + 22));
    const titleSize = p.name.length > 26 ? 16.5 : 21;
    const descLines = wrapText(p.description, 52, 3);

    const body = `
      <rect width="${CW}" height="${CH}" fill="${BG_YELLOW}"/>
      ${neoBox(x, y, w, h, { fill: p.cardBg, sw: 3, shadow: 6 })}

      <!-- Top Row: Number + Category Badge -->
      <text x="${x + 18}" y="${y + 34}" font-family="${FONT_SANS}" font-size="22" font-weight="900" fill="${INK}">${esc(p.index)}</text>
      <rect x="${x + w - badgeW - 16}" y="${y + 14}" width="${badgeW}" height="24" fill="${p.badgeBg || "#FFFFFF"}" stroke="${INK}" stroke-width="2"/>
      <text x="${x + w - badgeW / 2 - 16}" y="${y + 30}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="900" fill="${INK}">${esc(p.badge)}</text>

      <!-- Repo Name -->
      <text x="${x + 18}" y="${y + 68}" font-family="${FONT_SANS}" font-size="${titleSize}" font-weight="900" fill="${INK}">${esc(p.name)}</text>

      <!-- Description -->
      ${descLines.map((ln, i) => `<text x="${x + 18}" y="${y + 94 + i * 18}" font-family="${FONT_SANS}" font-size="12.5" font-weight="600" fill="${INK}" opacity="0.9">${esc(ln)}</text>`).join("")}

      <!-- Bottom Meta + OPEN Button -->
      <line x1="${x + 18}" y1="${y + h - 46}" x2="${x + w - 18}" y2="${y + h - 46}" stroke="${INK}" stroke-width="1.5" opacity="0.35"/>
      <text x="${x + 18}" y="${y + h - 20}" font-family="${FONT_MONO}" font-size="11.5" font-weight="800" fill="${INK}">${esc(p.language)}  ·  ★ ${p.stars}</text>
      <rect x="${x + w - 98}" y="${y + h - 38}" width="82" height="26" fill="#0B0B0B"/>
      <text x="${x + w - 57}" y="${y + h - 21}" text-anchor="middle" font-family="${FONT_MONO}" font-size="11" font-weight="900" fill="#FFFFFF">OPEN ↗</text>
    `;

    return {
      file: `05-project-${p.index}.svg`,
      project: p,
      svg: svgWrap(CW, CH, body),
    };
  });
}

/* ============================================================================
 * 06 / SECTION 05 — ANIMATED 52-WEEK CONTRIBUTION SNAKE + MONTHLY BAR CHART
 * ============================================================================ */
function renderContributionSnake(data) {
  const g = data.github;
  const MONTHS_SHORT = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const H = 534;

  // Build 52 weeks x 7 rows grid from last 364 days
  const days = g.calendarDays || [];
  const padded = days.slice(-364);
  const weeks = [];
  for (let w = 0; w < 52; w++) {
    const col = [];
    for (let r = 0; r < 7; r++) {
      const idx = w * 7 + r;
      col.push(padded[idx] || { date: "", count: 0, level: 0 });
    }
    weeks.push(col);
  }

  const card1Y = 64;
  const card1H = 212;
  const gridX = 44;
  const gridY = card1Y + 42;
  const cell = 13;
  const gap = 3;
  const step = cell + gap; // 16px * 52 = 832px! Fits inside 872px card cleanly!

  const levelFill = ["#FFFFFF", "#FEF08A", "#FACC15", "#FB923C", "#111111"];

  // Month headers above columns
  let monthLabelsSvg = "";
  let lastM = -1;
  weeks.forEach((col, wIdx) => {
    const firstValid = col.find((c) => c.date);
    if (!firstValid) return;
    const m = parseInt(firstValid.date.slice(5, 7), 10) - 1;
    if (m !== lastM && wIdx < 50) {
      monthLabelsSvg += `<text x="${gridX + wIdx * step}" y="${gridY - 10}" font-family="${FONT_MONO}" font-size="10" font-weight="900" fill="${INK}">${MONTHS_SHORT[m]}</text>`;
      lastM = m;
    }
  });

  // Grid cells
  let cellsSvg = "";
  const activePoints = [];
  weeks.forEach((col, wIdx) => {
    col.forEach((d, rIdx) => {
      const cx = gridX + wIdx * step;
      const cy = gridY + rIdx * step;
      const fill = levelFill[Math.min(4, Math.max(0, d.level || 0))];
      cellsSvg += `<rect x="${cx}" y="${cy}" width="${cell}" height="${cell}" rx="2" fill="${fill}" stroke="${INK}" stroke-width="1"/>`;
      if (d.count > 0) activePoints.push({ w: wIdx, r: rIdx, count: d.count });
    });
  });

  // Build a CONTIGUOUS 1-cell-at-a-time Manhattan loop path across the 52-week grid
  // so all 6 snake segments stay tightly connected head-to-tail like a real arcade snake!
  const pathPts = [];
  const pushMove = (tw, tr) => {
    if (pathPts.length === 0) {
      pathPts.push({ w: tw, r: tr });
      return;
    }
    let { w, r } = pathPts[pathPts.length - 1];
    while (w !== tw) {
      w += tw > w ? 1 : -1;
      pathPts.push({ w, r });
    }
    while (r !== tr) {
      r += tr > r ? 1 : -1;
      pathPts.push({ w, r });
    }
  };

  // Sweep across active contribution zones in a smooth closed loop (cols 14..51, rows 0..6)
  pushMove(14, 1);
  pushMove(25, 1);
  pushMove(25, 5);
  pushMove(32, 5);
  pushMove(32, 2);
  pushMove(44, 2);
  pushMove(44, 0);
  pushMove(51, 0);
  pushMove(51, 3);
  pushMove(47, 3);
  pushMove(47, 6);
  pushMove(36, 6);
  pushMove(36, 4);
  pushMove(20, 4);
  pushMove(20, 6);
  pushMove(14, 6);
  pushMove(14, 1); // closes loop seamlessly back to start!

  // Generate 6 pure-CSS animated snake segments (Head = Hot Pink, Body = Blue, Purple, Black x3)
  const segColors = ["#FF4D8D", "#38BDF8", "#A855F7", "#111111", "#1F2937", "#334155"];
  const loopLen = pathPts.length - 1;
  let snakeCss = "";
  let snakeSvg = "";

  // Render tail-to-head so the pink head always sits cleanly on top
  for (let sIdx = segColors.length - 1; sIdx >= 0; sIdx--) {
    const color = segColors[sIdx];
    const kfName = `nbSnake${sIdx}`;
    let kf = `@keyframes ${kfName} {\n`;
    for (let f = 0; f <= loopLen; f++) {
      const pct = ((f / loopLen) * 100).toFixed(2);
      const ptIdx = (f - sIdx + loopLen * 4) % loopLen;
      const pt = pathPts[ptIdx];
      const tx = gridX + pt.w * step;
      const ty = gridY + pt.r * step;
      kf += `  ${pct}% { transform: translate(${tx}px, ${ty}px); }\n`;
    }
    kf += "}\n";
    snakeCss += kf + `.snake-seg-${sIdx} { animation: ${kfName} 16s linear infinite; }\n`;

    if (sIdx === 0) {
      snakeSvg += `
        <g class="snake-seg-0">
          <rect x="0" y="0" width="${cell}" height="${cell}" rx="3" fill="${color}" stroke="${INK}" stroke-width="1.5"/>
          <circle cx="4.5" cy="4.5" r="1.6" fill="#FFFFFF"/>
          <circle cx="9" cy="4.5" r="1.6" fill="#FFFFFF"/>
          <circle cx="4.8" cy="4.5" r="0.8" fill="${INK}"/>
          <circle cx="9.3" cy="4.5" r="0.8" fill="${INK}"/>
        </g>
      `;
    } else {
      const shrink = sIdx >= 4 ? 1 : 0;
      snakeSvg += `
        <g class="snake-seg-${sIdx}">
          <rect x="${shrink}" y="${shrink}" width="${cell - shrink * 2}" height="${cell - shrink * 2}" rx="2" fill="${color}" stroke="${INK}" stroke-width="1.4"/>
        </g>
      `;
    }
  }

  // Legend
  let legendSvg = `<text x="${W - 188}" y="${card1Y + card1H - 18}" font-family="${FONT_MONO}" font-size="9.5" font-weight="800" fill="${INK}">LESS</text>`;
  levelFill.forEach((c, i) => {
    legendSvg += `<rect x="${W - 154 + i * 16}" y="${card1Y + card1H - 27}" width="11" height="11" rx="1.5" fill="${c}" stroke="${INK}" stroke-width="1"/>`;
  });
  legendSvg += `<text x="${W - 68}" y="${card1Y + card1H - 18}" font-family="${FONT_MONO}" font-size="9.5" font-weight="800" fill="${INK}">MORE</text>`;

  // --- Card 2: Month-by-Month Contributions ---
  const card2Y = card1Y + card1H + 18;
  const card2H = 222;
  const mData = g.monthlyContributions || [];
  const maxM = Math.max(10, ...mData.map((m) => m.count));
  const mColors = ["#60A5FA", "#60A5FA", "#60A5FA", "#A3E635", "#C4B5FD", "#FEF08A", "#60A5FA", "#2DD4BF", "#A3E635", "#FFD400", "#C4B5FD", "#FF77A8"];
  const mBaseY = card2Y + 170;
  const mMaxH = 108;

  let monthBarsSvg = neoBox(24, card2Y, W - 48, card2H, { fill: "#FFFFFF", sw: 3, shadow: 5 });
  monthBarsSvg += `<text x="42" y="${card2Y + 28}" font-family="${FONT_MONO}" font-size="12.5" font-weight="900" fill="${INK}">MONTH-BY-MONTH CONTRIBUTIONS</text>`;
  monthBarsSvg += `<line x1="42" y1="${mBaseY}" x2="${W - 42}" y2="${mBaseY}" stroke="${INK}" stroke-width="2.5"/>`;

  mData.forEach((m, i) => {
    const slot = (W - 96) / 12;
    const bw = 42;
    const bx = 48 + i * slot + (slot - bw) / 2;
    const bh = m.count > 0 ? Math.max(4, Math.round((m.count / maxM) * mMaxH)) : 0;
    const by = mBaseY - bh;
    const isPeak = m.label === g.peakMonth.label && m.count > 0;
    const fill = isPeak ? "#FF77A8" : mColors[i % mColors.length];

    if (bh > 0) {
      monthBarsSvg += `<rect x="${bx.toFixed(1)}" y="${by}" width="${bw}" height="${bh}" fill="${fill}" stroke="${INK}" stroke-width="2"/>`;
    }
    monthBarsSvg += `<text x="${(bx + bw / 2).toFixed(1)}" y="${by - 6}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="900" fill="${INK}">${m.count}</text>`;
    monthBarsSvg += `<text x="${(bx + bw / 2).toFixed(1)}" y="${mBaseY + 18}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="900" fill="${isPeak ? "#E11D48" : INK}">${m.label}</text>`;
    monthBarsSvg += `<text x="${(bx + bw / 2).toFixed(1)}" y="${mBaseY + 34}" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.5" font-weight="700" fill="#475569">${m.pct.toFixed(1)}%</text>`;
  });

  const body = `
    <rect width="${W}" height="${H}" fill="${BG_YELLOW}"/>
    ${sectionHeader(14, "05 / 52-WEEK CONTRIBUTION SNAKE (LAST 1 YEAR)", `${fmtNum(g.totalContributions1Y)} REAL COMMITS`, "#0B0B0B", BG_YELLOW)}

    ${neoBox(24, card1Y, W - 48, card1H, { fill: "#FFFFFF", sw: 3, shadow: 5 })}
    ${monthLabelsSvg}
    ${cellsSvg}
    ${snakeSvg}
    <text x="44" y="${card1Y + card1H - 18}" font-family="${FONT_MONO}" font-size="10.5" font-weight="900" fill="${INK}">MONTH-WISE VIEW  ·  ${fmtNum(g.totalContributions1Y)} COMMITS</text>
    ${legendSvg}

    ${monthBarsSvg}
  `;
  return svgWrap(W, H, body, snakeCss);
}

/* ============================================================================
 * 07 / SECTION 06 — ACTIVITY OVERVIEW & PULL REQUESTS
 * ============================================================================ */
function renderActivityPRs(data) {
  const g = data.github;
  const am = g.activityMix;
  const prs = g.prs;
  const H = 342;
  const y0 = 64;
  const cardH = 256;
  const halfW = 426;
  const rightX = 24 + halfW + 20;

  // Left: Activity Mix 4-Axis Cross Chart
  let leftSvg = neoBox(24, y0, halfW, cardH, { fill: "#FFFFFF", sw: 3, shadow: 5 });
  leftSvg += `<text x="42" y="${y0 + 28}" font-family="${FONT_MONO}" font-size="12.5" font-weight="900" fill="${INK}">ACTIVITY MIX</text>`;

  const cx = 24 + halfW / 2;
  const cy = y0 + 144;
  const arm = 76;

  // Diamond grid rings
  [0.5, 1.0].forEach((sc) => {
    const r = arm * sc;
    leftSvg += `<polygon points="${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}" fill="none" stroke="#CBD5E1" stroke-width="1.2"/>`;
  });
  // Cross axes
  leftSvg += `<line x1="${cx}" y1="${cy - arm}" x2="${cx}" y2="${cy + arm}" stroke="${INK}" stroke-width="1.6"/>`;
  leftSvg += `<line x1="${cx - arm}" y1="${cy}" x2="${cx + arm}" y2="${cy}" stroke="${INK}" stroke-width="1.6"/>`;

  const norm = (pct) => (pct > 0 ? Math.max(0.1, pct / 100) : 0);
  const pTop = { x: cx, y: cy - arm * norm(am.codeReviews.pct) };
  const pRight = { x: cx + arm * norm(am.issues.pct), y: cy };
  const pBot = { x: cx, y: cy + arm * norm(am.pullRequests.pct) };
  const pLeft = { x: cx - arm * norm(am.commits.pct), y: cy };

  leftSvg += `<polygon points="${pTop.x},${pTop.y} ${pRight.x},${pRight.y} ${pBot.x},${pBot.y} ${pLeft.x},${pLeft.y}" fill="#60A5FA" fill-opacity="0.35" stroke="#2563EB" stroke-width="3"/>`;
  // Bold highlight lines for prominent axis
  leftSvg += `<line x1="${cx}" y1="${cy}" x2="${pLeft.x}" y2="${pLeft.y}" stroke="#2563EB" stroke-width="4"/>`;

  [
    { p: pLeft, c: "#60A5FA" },
    { p: pRight, c: "#FF9F1C" },
    { p: pBot, c: "#FF77A8" },
    { p: pTop, c: "#2DD4BF" },
  ].forEach(({ p, c }) => {
    leftSvg += `<circle cx="${p.x}" cy="${p.y}" r="5.5" fill="${c}" stroke="${INK}" stroke-width="2"/>`;
  });

  // Labels around axes
  leftSvg += `
    <text x="${cx}" y="${cy - arm - 20}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="900" fill="${INK}">CODE REVIEW</text>
    <text x="${cx}" y="${cy - arm - 7}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" font-weight="800" fill="#64748B">${am.codeReviews.pct.toFixed(1)}% (${am.codeReviews.count})</text>

    <text x="${cx - arm - 14}" y="${cy - 4}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" font-weight="900" fill="${INK}">COMMITS</text>
    <text x="${cx - arm - 14}" y="${cy + 11}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" font-weight="900" fill="#2563EB">${am.commits.pct.toFixed(1)}% (${fmtNum(am.commits.count)})</text>

    <text x="${cx + arm + 14}" y="${cy - 4}" text-anchor="start" font-family="${FONT_MONO}" font-size="10.5" font-weight="900" fill="${INK}">ISSUES</text>
    <text x="${cx + arm + 14}" y="${cy + 11}" text-anchor="start" font-family="${FONT_MONO}" font-size="10.5" font-weight="900" fill="#EA580C">${am.issues.pct.toFixed(1)}% (${am.issues.count})</text>

    <text x="${cx}" y="${cy + arm + 18}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="900" fill="${INK}">PULL REQUESTS</text>
    <text x="${cx}" y="${cy + arm + 32}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" font-weight="800" fill="#E11D48">${am.pullRequests.pct.toFixed(1)}% (${am.pullRequests.count})</text>
  `;

  // Right: Pull Requests Breakdown (Dark Card)
  let rightSvg = neoBox(rightX, y0, halfW, cardH, { fill: "#0B0B0B", sw: 3, shadow: 5 });
  rightSvg += `<text x="${rightX + 18}" y="${y0 + 28}" font-family="${FONT_MONO}" font-size="12.5" font-weight="900" fill="${BG_YELLOW}">PULL REQUESTS BREAKDOWN</text>`;

  const prTiles = [
    { label: "TOTAL PRs", val: prs.total, bg: "#FFFFFF" },
    { label: "MERGED", val: prs.merged, bg: "#A3E635" },
    { label: "OPEN", val: prs.open, bg: "#2DD4BF" },
    { label: "CLOSED", val: prs.closed, bg: "#FF77A8" },
  ];
  const tileW = 88;
  const tileGap = 12;
  prTiles.forEach((t, i) => {
    const tx = rightX + 18 + i * (tileW + tileGap);
    const ty = y0 + 44;
    rightSvg += `
      <rect x="${tx}" y="${ty}" width="${tileW}" height="62" fill="${t.bg}" stroke="${INK}" stroke-width="2"/>
      <text x="${tx + tileW / 2}" y="${ty + 18}" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.5" font-weight="900" fill="${INK}">${t.label}</text>
      <text x="${tx + tileW / 2}" y="${ty + 49}" text-anchor="middle" font-family="${FONT_SANS}" font-size="26" font-weight="900" fill="${INK}">${t.val}</text>
    `;
  });

  // Merged vs Closed split bar
  const splitW = halfW - 36;
  const mergedPct = prs.total > 0 ? Math.round((prs.merged / prs.total) * 100) : 0;
  const closedPct = Math.max(0, 100 - mergedPct);
  const splitY = y0 + 118;
  const mergedW = Math.round((mergedPct / 100) * splitW);
  rightSvg += `
    <rect x="${rightX + 18}" y="${splitY}" width="${mergedW}" height="20" fill="#A3E635" stroke="${INK}" stroke-width="2"/>
    <rect x="${rightX + 18 + mergedW}" y="${splitY}" width="${splitW - mergedW}" height="20" fill="#FF77A8" stroke="${INK}" stroke-width="2"/>
    ${mergedW > 65 ? `<text x="${rightX + 18 + mergedW / 2}" y="${splitY + 14}" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.5" font-weight="900" fill="${INK}">MERGED ${mergedPct}%</text>` : ""}
    ${splitW - mergedW > 65 ? `<text x="${rightX + 18 + mergedW + (splitW - mergedW) / 2}" y="${splitY + 14}" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.5" font-weight="900" fill="${INK}">CLOSED ${closedPct}%</text>` : ""}
  `;

  // 4 horizontal 0-100% activity bars
  const bars = [
    { label: "COMMITS (1Y)", pct: am.commits.pct, count: am.commits.count, fill: "#60A5FA" },
    { label: "ISSUES (1Y)", pct: am.issues.pct, count: am.issues.count, fill: "#FF9F1C" },
    { label: "PRs OPENED (1Y)", pct: am.pullRequests.pct, count: am.pullRequests.count, fill: "#FF77A8" },
    { label: "CODE REVIEWS (1Y)", pct: am.codeReviews.pct, count: am.codeReviews.count, fill: "#2DD4BF" },
  ];
  const barX = rightX + 148;
  const barW = 148;
  bars.forEach((b, i) => {
    const by = y0 + 152 + i * 21;
    const fw = b.pct > 0 ? Math.max(4, Math.round((b.pct / 100) * barW)) : 0;
    rightSvg += `
      <rect x="${rightX + 18}" y="${by + 2}" width="8" height="8" fill="${b.fill}"/>
      <text x="${rightX + 32}" y="${by + 10}" font-family="${FONT_MONO}" font-size="9.5" font-weight="800" fill="#E2E8F0">${b.label}</text>
      <rect x="${barX}" y="${by}" width="${barW}" height="12" fill="#1E293B" stroke="#475569" stroke-width="1"/>
      ${fw > 0 ? `<rect x="${barX}" y="${by}" width="${fw}" height="12" fill="${b.fill}"/>` : ""}
      <text x="${rightX + halfW - 18}" y="${by + 10}" text-anchor="end" font-family="${FONT_MONO}" font-size="9.5" font-weight="800" fill="#FFFFFF">${fmtNum(b.count)} (${b.pct.toFixed(1)}%)</text>
    `;
  });
  rightSvg += `
    <text x="${barX}" y="${y0 + cardH - 8}" font-family="${FONT_MONO}" font-size="8.5" font-weight="700" fill="#94A3B8">0%</text>
    <text x="${barX + barW / 2}" y="${y0 + cardH - 8}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" font-weight="700" fill="#94A3B8">50%</text>
    <text x="${barX + barW}" y="${y0 + cardH - 8}" text-anchor="end" font-family="${FONT_MONO}" font-size="8.5" font-weight="700" fill="#94A3B8">100%</text>
  `;

  const body = `
    <rect width="${W}" height="${H}" fill="${BG_YELLOW}"/>
    ${sectionHeader(14, "06 / ACTIVITY OVERVIEW & PULL REQUESTS")}
    ${leftSvg}
    ${rightSvg}
  `;
  return svgWrap(W, H, body);
}

/* ============================================================================
 * 08 / SECTION 07 — GITHUB ACHIEVEMENTS & MILESTONES + DARK FOOTER
 * ============================================================================ */
function achievementIconSvg(kind, cx, cy) {
  if (kind === "shark") {
    return `
      <path d="M${cx - 10} ${cy + 7} C${cx - 9} ${cy - 6}, ${cx + 2} ${cy - 12}, ${cx + 10} ${cy - 7} C${cx + 4} ${cy - 2}, ${cx + 6} ${cy + 3}, ${cx + 11} ${cy + 7} Z" fill="#2563EB" stroke="${INK}" stroke-width="1.8"/>
      <circle cx="${cx + 2}" cy="${cy - 4}" r="1.5" fill="#FFFFFF"/>
    `;
  }
  if (kind === "target") {
    return `
      <circle cx="${cx}" cy="${cy}" r="11" fill="#FFFFFF" stroke="${INK}" stroke-width="2"/>
      <circle cx="${cx}" cy="${cy}" r="6.5" fill="#FF9F1C" stroke="${INK}" stroke-width="1.8"/>
      <circle cx="${cx}" cy="${cy}" r="2.5" fill="${INK}"/>
    `;
  }
  if (kind === "bolt") {
    return `<polygon points="${cx + 2},${cy - 11} ${cx - 8},${cy + 1} ${cx - 1},${cy + 1} ${cx - 3},${cy + 11} ${cx + 8},${cy - 1} ${cx + 1},${cy - 1}" fill="${BG_YELLOW}" stroke="${INK}" stroke-width="1.8"/>`;
  }
  return `<polygon points="${cx},${cy - 10} ${cx + 3},${cy - 3} ${cx + 10},${cy - 3} ${cx + 4.5},${cy + 2} ${cx + 6.5},${cy + 9} ${cx},${cy + 5} ${cx - 6.5},${cy + 9} ${cx - 4.5},${cy + 2} ${cx - 10},${cy - 3} ${cx - 3},${cy - 3}" fill="${BG_YELLOW}" stroke="${INK}" stroke-width="1.8"/>`;
}

function renderAchievementsFooter(data) {
  const g = data.github;
  const c = data.config;
  const H = 374;

  // Row 1: 3 Achievement Cards
  const achs = g.achievements.length
    ? g.achievements.slice(0, 3)
    : [
        { title: "PULL SHARK", subtitle: "Merged pull requests", bg: "#60A5FA", icon: "shark", tier: "X1" },
        { title: "QUICKDRAW", subtitle: "Closed issue/PR within 5m", bg: "#FF9F1C", icon: "target", tier: "X1" },
        { title: "YOLO", subtitle: "Merged PR without review", bg: "#FF77A8", icon: "bolt", tier: "X1" },
      ];

  const achY = 64;
  const achH = 98;
  const achW = 280;
  const achGap = 16;

  let achSvg = "";
  achs.forEach((a, i) => {
    const x = 24 + i * (achW + achGap);
    achSvg += neoBox(x, achY, achW, achH, { fill: a.bg, sw: 3, shadow: 5 });
    achSvg += `<circle cx="${x + 38}" cy="${achY + 49}" r="22" fill="#FFFFFF" stroke="${INK}" stroke-width="2.5"/>`;
    achSvg += achievementIconSvg(a.icon, x + 38, achY + 49);
    achSvg += `
      <text x="${x + 72}" y="${achY + 34}" font-family="${FONT_SANS}" font-size="16" font-weight="900" fill="${INK}">${esc(a.title)}</text>
      <text x="${x + 72}" y="${achY + 52}" font-family="${FONT_SANS}" font-size="11.5" font-weight="700" fill="${INK}" opacity="0.9">${esc(a.subtitle)}</text>
      <rect x="${x + 72}" y="${achY + 64}" width="48" height="20" fill="#0B0B0B"/>
      <text x="${x + 96}" y="${achY + 78}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="900" fill="#FFFFFF">${esc(a.tier)}</text>
    `;
  });

  // Row 2: 5 Summary Milestone Tiles
  const mY = achY + achH + 18;
  const mH = 96;
  const tiles = [
    { label: "PRs MERGED", val: `${g.prs.merged} / ${g.prs.total}`, sub: "Live GraphQL", bg: "#FFFFFF" },
    { label: "ISSUES CLOSED", val: `${g.issues.closed} / ${g.issues.total}`, sub: "Live GraphQL", bg: "#60A5FA" },
    { label: "TOTAL STARS", val: `${g.totalStars}`, sub: "Public repos", bg: "#A3E635" },
    { label: "REPOS SHIPPED", val: `${g.reposCreatedThisYear}`, sub: "Created this year", bg: "#FF77A8" },
    { label: "PEAK MONTH (1Y)", val: `${g.peakMonth.label} · ${g.peakMonth.count}`, sub: "Best month", bg: "#FF9F1C" },
  ];
  const mW = 164;
  const mGap = 13;

  let tilesSvg = "";
  tiles.forEach((t, i) => {
    const x = 24 + i * (mW + mGap);
    const valSize = t.val.length > 7 ? 20 : 28;
    tilesSvg += neoBox(x, mY, mW, mH, { fill: t.bg, sw: 3, shadow: 5 });
    tilesSvg += `
      <text x="${x + 12}" y="${mY + 23}" font-family="${FONT_MONO}" font-size="10" font-weight="900" fill="${INK}">${esc(t.label)}</text>
      <text x="${x + 12}" y="${mY + 60}" font-family="${FONT_SANS}" font-size="${valSize}" font-weight="900" fill="${INK}">${esc(t.val)}</text>
      <text x="${x + 12}" y="${mY + 82}" font-family="${FONT_MONO}" font-size="10" font-weight="700" fill="${INK}" opacity="0.85">${esc(t.sub)}</text>
    `;
  });

  // Row 3: Dark Footer Bar
  const fY = mY + mH + 22;
  const fH = 60;
  const updatedStr = data.generatedAt.slice(0, 16).replace("T", " ") + " UTC";

  const footerSvg = `
    <rect x="24" y="${fY}" width="${W - 48}" height="${fH}" fill="#0B0B0B" stroke="${INK}" stroke-width="3"/>
    <text x="42" y="${fY + 24}" font-family="${FONT_MONO}" font-size="11.5" font-weight="800" fill="#FF9F1C">✉  ${esc(c.email)}</text>
    <text x="42" y="${fY + 44}" font-family="${FONT_MONO}" font-size="11" font-weight="800" fill="#60A5FA">${esc(c.linkedinHandle)}     <tspan fill="#2DD4BF">${esc(c.kaggleHandle)}</tspan></text>
    <text x="${W - 42}" y="${fY + 28}" text-anchor="end" font-family="${FONT_MONO}" font-size="13" font-weight="900" fill="${BG_YELLOW}">@${esc(c.username.toUpperCase())}</text>
    <text x="${W - 42}" y="${fY + 45}" text-anchor="end" font-family="${FONT_MONO}" font-size="9.5" font-weight="700" fill="#94A3B8">AUTO-SYNCED · ${esc(updatedStr)}</text>
  `;

  const body = `
    <rect width="${W}" height="${H}" fill="${BG_YELLOW}"/>
    ${sectionHeader(14, "07 / GITHUB ACHIEVEMENTS & MILESTONES", `${g.achievementsTotalUnlocked || achs.length} UNLOCKED`, "#0B0B0B", BG_YELLOW)}
    ${achSvg}
    ${tilesSvg}
    ${footerSvg}
  `;
  return svgWrap(W, H, body);
}

export function generateAllSvgs(rootDir, data) {
  const assetsDir = path.join(rootDir, "assets");
  fs.mkdirSync(assetsDir, { recursive: true });

  const outputs = [
    ["01-hero.svg", renderHero(data)],
    ...renderCtaButtons(data).map((b) => [b.file, b.svg]),
    ["02-activity-graphs.svg", renderActivityGraphs(data)],
    ["03-leetcode-dsa.svg", renderLeetCode(data)],
    ["04-tech-stack.svg", renderTechStack(data)],
    ["05-projects-header.svg", renderProjectsHeader()],
    ...renderProjectCards(data).map((c) => [c.file, c.svg]),
    ["06-contribution-snake.svg", renderContributionSnake(data)],
    ["07-activity-prs.svg", renderActivityPRs(data)],
    ["08-achievements-footer.svg", renderAchievementsFooter(data)],
  ];

  for (const [filename, content] of outputs) {
    fs.writeFileSync(path.join(assetsDir, filename), content, "utf8");
  }
  console.log(`Generated ${outputs.length} Neo-Brutalist SVGs in assets/`);
  return outputs.map(([name]) => name);
}

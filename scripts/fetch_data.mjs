/**
 * Live data fetcher for GitHub + LeetCode analytics.
 * Zero external dependencies — runs natively on Node 18+ / 24+ and GitHub Actions.
 *
 * Uses GITHUB_TOKEN / GH_PAT (GraphQL + REST) when available, and seamlessly
 * falls back to + merges with GitHub's public endpoints so all metrics stay
 * accurate even when running locally without a token.
 */

import fs from "node:fs";
import path from "node:path";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const FULL_MONTHS = [
  "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
  "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
];
const DOW_LABELS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

const LEETCODE_TOPIC_TOTALS_FALLBACK = {
  "Array": 2288,
  "String": 900,
  "Hash Table": 846,
  "Dynamic Programming": 680,
  "Math": 712,
  "Sorting": 520,
  "Greedy": 485,
  "Depth-First Search": 345,
  "Binary Search": 350,
  "Database": 310,
  "Matrix": 285,
  "Tree": 265,
  "Breadth-First Search": 270,
  "Bit Manipulation": 275,
  "Two Pointers": 245,
  "Prefix Sum": 240,
  "Heap (Priority Queue)": 225,
  "Simulation": 215,
  "Binary Tree": 195,
  "Stack": 183,
  "Graph": 185,
  "Counting": 190,
  "Sliding Window": 175,
  "Backtracking": 120,
  "Linked List": 82,
  "Queue": 55,
  "Recursion": 60,
  "Divide and Conquer": 55,
  "Union Find": 95,
  "Trie": 60,
  "Monotonic Stack": 75,
  "Number Theory": 80,
};

const ACHIEVEMENT_META = {
  "pull-shark": {
    title: "PULL SHARK",
    subtitle: "Merged pull requests",
    bg: "#60A5FA",
    icon: "shark",
  },
  "quickdraw": {
    title: "QUICKDRAW",
    subtitle: "Closed issue/PR within 5m",
    bg: "#FF9F1C",
    icon: "target",
  },
  "yolo": {
    title: "YOLO",
    subtitle: "Merged PR without review",
    bg: "#FF77A8",
    icon: "bolt",
  },
  "pair-extraordinaire": {
    title: "PAIR EXTRAORDINAIRE",
    subtitle: "Co-authored merged PR",
    bg: "#A3E635",
    icon: "pair",
  },
  "starstruck": {
    title: "STARSTRUCK",
    subtitle: "Repo earned stars",
    bg: "#FFE135",
    icon: "star",
  },
  "galaxy-brain": {
    title: "GALAXY BRAIN",
    subtitle: "Accepted discussion answer",
    bg: "#C4B5FD",
    icon: "brain",
  },
};

function ghHeaders(token, accept = "application/vnd.github+json") {
  const headers = {
    "User-Agent": "codewithsk03-neo-brutalist-profile",
    "Accept": accept,
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, options);
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} for ${url}: ${txt.slice(0, 200)}`);
  }
  return res.json();
}

async function fetchText(url, options = {}) {
  const res = await fetch(url, options);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.text();
}

/**
 * Fetch exact contribution calendar from GitHub's public contributions fragment.
 * Works even without a PAT and includes private contributions if user enabled them on profile.
 */
async function fetchPublicContributions(username) {
  const html = await fetchText(`https://github.com/users/${username}/contributions`, {
    headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
  });

  // Extract total from heading
  let headingTotal = 0;
  const headingMatch = html.match(/([0-9,]+)\s+contributions?\s+in\s+the\s+last\s+year/i);
  if (headingMatch) {
    headingTotal = parseInt(headingMatch[1].replace(/,/g, ""), 10) || 0;
  }

  // Parse tooltips: <tool-tip ... for="contribution-day-component-X-Y">17 contributions on December 19th.</tool-tip>
  const tooltipById = new Map();
  const tipRegex = /<tool-tip[^>]*for="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g;
  let m;
  while ((m = tipRegex.exec(html)) !== null) {
    const id = m[1];
    const text = m[2].replace(/\s+/g, " ").trim();
    const numMatch = text.match(/^([0-9,]+)\s+contribution/i);
    const count = numMatch ? parseInt(numMatch[1].replace(/,/g, ""), 10) : 0;
    tooltipById.set(id, count);
  }

  // Parse td cells: id="contribution-day-component-..." data-date="YYYY-MM-DD" data-level="0..4"
  const days = [];
  const tdRegex = /<td\b([^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*)>/g;
  while ((m = tdRegex.exec(html)) !== null) {
    const attrs = m[1];
    const date = m[2];
    const idMatch = attrs.match(/\bid="([^"]+)"/);
    const levelMatch = attrs.match(/data-level="(\d)"/);
    const id = idMatch ? idMatch[1] : "";
    const level = levelMatch ? parseInt(levelMatch[1], 10) : 0;
    const count = tooltipById.has(id) ? tooltipById.get(id) : 0;
    days.push({ date, count, level });
  }

  days.sort((a, b) => a.date.localeCompare(b.date));
  const sumDays = days.reduce((acc, d) => acc + d.count, 0);
  return {
    totalContributions: Math.max(headingTotal, sumDays),
    days,
  };
}

/**
 * Scrape unlocked achievements from public GitHub profile page.
 */
async function fetchPublicAchievements(username) {
  try {
    const html = await fetchText(`https://github.com/${username}`, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
    });

    const found = new Map();
    const linkRegex = /href="[^"]*achievement=([a-z0-9-]+)[^"]*"[\s\S]*?<\/a>/gi;
    let m;
    while ((m = linkRegex.exec(html)) !== null) {
      const slug = m[1].toLowerCase();
      const block = m[0];
      const tierMatch = block.match(/achievement-tier-label[^>]*>\s*x(\d+)\s*</i) || block.match(/>\s*x(\d+)\s*</i);
      const tier = tierMatch ? `X${tierMatch[1]}` : "X1";
      if (!found.has(slug)) {
        const meta = ACHIEVEMENT_META[slug] || {
          title: slug.replace(/-/g, " ").toUpperCase(),
          subtitle: "GitHub milestone unlocked",
          bg: "#A3E635",
          icon: "star",
        };
        found.set(slug, { slug, ...meta, tier });
      }
    }

    // Order cleanly like the video: Pull Shark, Quickdraw, YOLO first
    const preferredOrder = ["pull-shark", "quickdraw", "yolo", "pair-extraordinaire", "starstruck", "galaxy-brain"];
    const list = Array.from(found.values()).sort((a, b) => {
      const ia = preferredOrder.indexOf(a.slug);
      const ib = preferredOrder.indexOf(b.slug);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    return list;
  } catch (err) {
    console.warn("Could not fetch public achievements:", err.message);
    return [
      { slug: "pull-shark", ...ACHIEVEMENT_META["pull-shark"], tier: "X1" },
      { slug: "quickdraw", ...ACHIEVEMENT_META["quickdraw"], tier: "X1" },
      { slug: "yolo", ...ACHIEVEMENT_META["yolo"], tier: "X1" },
    ];
  }
}

/**
 * Fetch GitHub GraphQL summary when GH_PAT or GITHUB_TOKEN is available.
 */
async function fetchGitHubGraphQL(username, token) {
  if (!token) return null;
  const query = `
    query($login: String!) {
      user(login: $login) {
        name
        login
        bio
        avatarUrl
        followers { totalCount }
        following { totalCount }
        repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
          totalCount
          nodes {
            name
            description
            stargazerCount
            forkCount
            createdAt
            pushedAt
            url
            primaryLanguage { name color }
            languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
              edges { size node { name color } }
            }
          }
        }
        pullRequests(first: 1) { totalCount }
        mergedPRs: pullRequests(states: MERGED) { totalCount }
        openPRs: pullRequests(states: OPEN) { totalCount }
        closedPRs: pullRequests(states: CLOSED) { totalCount }
        issues(first: 1) { totalCount }
        closedIssues: issues(states: CLOSED) { totalCount }
        contributionsCollection {
          totalCommitContributions
          totalIssueContributions
          totalPullRequestContributions
          totalPullRequestReviewContributions
          restrictedContributionsCount
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
          commitContributionsByRepository(maxRepositories: 50) {
            repository { name primaryLanguage { name } isPrivate }
            contributions(first: 1) { totalCount }
          }
        }
      }
    }
  `;

  try {
    const res = await fetchJson("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        ...ghHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query, variables: { login: username } }),
    });
    if (res.errors) {
      console.warn("GitHub GraphQL errors:", JSON.stringify(res.errors).slice(0, 300));
      return null;
    }
    return res.data?.user || null;
  } catch (err) {
    console.warn("GitHub GraphQL failed, falling back to REST/public:", err.message);
    return null;
  }
}

/**
 * Fetch GitHub REST user + repos + languages + PR/Issue search counts + recent repo commits.
 */
async function fetchGitHubRest(username, token) {
  const headers = ghHeaders(token);
  const user = await fetchJson(`https://api.github.com/users/${username}`, { headers });
  const repos = await fetchJson(
    `https://api.github.com/users/${username}/repos?per_page=100&sort=updated&type=owner`,
    { headers }
  );

  // Fetch per-repo language bytes (for non-fork public repos)
  const ownRepos = repos.filter((r) => !r.fork);
  const langTotals = {};
  const repoLanguages = {};

  for (const repo of ownRepos) {
    try {
      const langs = await fetchJson(repo.languages_url, { headers });
      repoLanguages[repo.name] = langs;
      for (const [lang, bytes] of Object.entries(langs)) {
        langTotals[lang] = (langTotals[lang] || 0) + bytes;
      }
    } catch {
      if (repo.language) {
        langTotals[repo.language] = (langTotals[repo.language] || 0) + 1000;
      }
    }
  }

  // PR & Issue counts via Search API (works without token too!)
  let prTotal = 0, prMerged = 0, prOpen = 0, prClosed = 0;
  let issuesTotal = 0, issuesClosed = 0;
  try {
    const [qPrAll, qPrMerged, qPrOpen, qIssAll, qIssClosed] = await Promise.all([
      fetchJson(`https://api.github.com/search/issues?q=author:${username}+type:pr&per_page=1`, { headers }),
      fetchJson(`https://api.github.com/search/issues?q=author:${username}+type:pr+is:merged&per_page=1`, { headers }),
      fetchJson(`https://api.github.com/search/issues?q=author:${username}+type:pr+is:open&per_page=1`, { headers }),
      fetchJson(`https://api.github.com/search/issues?q=author:${username}+type:issue&per_page=1`, { headers }),
      fetchJson(`https://api.github.com/search/issues?q=author:${username}+type:issue+is:closed&per_page=1`, { headers }),
    ]);
    prTotal = qPrAll.total_count || 0;
    prMerged = qPrMerged.total_count || 0;
    prOpen = qPrOpen.total_count || 0;
    prClosed = Math.max(0, prTotal - prMerged - prOpen);
    issuesTotal = qIssAll.total_count || 0;
    issuesClosed = qIssClosed.total_count || 0;
  } catch (err) {
    console.warn("Search API rate limited:", err.message);
  }

  // Fetch commits over last 6 months across active repos for genuine skill breakdown!
  const now = new Date();
  const sixMonthsAgo = new Date(now);
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  const sinceIso = sixMonthsAgo.toISOString();
  const thisMonthPrefix = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;

  const activeRepos = ownRepos
    .filter((r) => r.pushed_at && new Date(r.pushed_at) >= sixMonthsAgo)
    .slice(0, 14);

  const repoCommitsMonth = {};
  const repoCommits6m = {};

  for (const repo of activeRepos) {
    try {
      // Paginate commits cleanly so high-activity repos aren't artificially capped at 200
      let page = 1;
      let count6m = 0;
      let countMonth = 0;
      const maxPages = token ? 10 : 5;
      while (page <= maxPages) {
        const commits = await fetchJson(
          `https://api.github.com/repos/${username}/${repo.name}/commits?since=${encodeURIComponent(sinceIso)}&per_page=100&page=${page}`,
          { headers }
        );
        if (!Array.isArray(commits) || commits.length === 0) break;
        for (const c of commits) {
          const dt = c.commit?.author?.date || c.commit?.committer?.date || "";
          count6m++;
          if (dt.startsWith(thisMonthPrefix)) countMonth++;
        }
        if (commits.length < 100) break;
        page++;
      }
      if (count6m > 0) repoCommits6m[repo.name] = count6m;
      if (countMonth > 0) repoCommitsMonth[repo.name] = countMonth;
    } catch {
      // Ignore empty repos or rate-limit
    }
  }

  // Scan public repo metadata + root dependency files for live tech stack detection
  const repoTextCorpus = [];
  for (const repo of ownRepos) {
    repoTextCorpus.push(
      `${repo.name} ${repo.description || ""} ${(repo.topics || []).join(" ")} ${Object.keys(repoLanguages[repo.name] || {}).join(" ")}`
    );
  }
  // When running with token (in GitHub Actions), also scan requirements.txt & package.json of top 10 repos
  if (token) {
    for (const repo of ownRepos.slice(0, 10)) {
      for (const file of ["requirements.txt", "package.json", "pyproject.toml"]) {
        try {
          const raw = await fetchText(
            `https://raw.githubusercontent.com/${username}/${repo.name}/${repo.default_branch}/${file}`,
            { headers: { "User-Agent": "codewithsk03-profile" } }
          );
          repoTextCorpus.push(raw.slice(0, 4000));
        } catch {
          // file not present
        }
      }
    }
  }

  return {
    user,
    repos,
    ownRepos,
    langTotals,
    repoLanguages,
    prs: { total: prTotal, merged: prMerged, open: prOpen, closed: prClosed },
    issues: { total: issuesTotal, closed: issuesClosed },
    repoCommitsMonth,
    repoCommits6m,
    repoTextCorpus: repoTextCorpus.join(" ").toLowerCase(),
  };
}

/**
 * Fetch live LeetCode GraphQL stats for username.
 */
async function fetchLeetCode(username) {
  const query = `
    query userProfile($username: String!) {
      allQuestionsCount { difficulty count }
      matchedUser(username: $username) {
        username
        profile { ranking }
        submitStatsGlobal {
          acSubmissionNum { difficulty count submissions }
        }
        submitStats {
          totalSubmissionNum { difficulty count submissions }
        }
        tagProblemCounts {
          advanced { tagName tagSlug problemsSolved }
          intermediate { tagName tagSlug problemsSolved }
          fundamental { tagName tagSlug problemsSolved }
        }
        userCalendar {
          streak
          totalActiveDays
        }
      }
      userContestRanking(username: $username) {
        attendedContestsCount
        rating
        globalRanking
      }
    }
  `;

  try {
    const res = await fetchJson("https://leetcode.com/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
        "Referer": "https://leetcode.com/",
      },
      body: JSON.stringify({ query, variables: { username } }),
    });

    const data = res.data || {};
    const allCounts = {};
    for (const row of data.allQuestionsCount || []) {
      allCounts[row.difficulty] = row.count;
    }

    const user = data.matchedUser;
    if (!user) throw new Error("LeetCode user not found");

    const acMap = {};
    for (const row of user.submitStatsGlobal?.acSubmissionNum || []) {
      acMap[row.difficulty] = { count: row.count, submissions: row.submissions };
    }
    const totMap = {};
    for (const row of user.submitStats?.totalSubmissionNum || []) {
      totMap[row.difficulty] = { count: row.count, submissions: row.submissions };
    }

    const solvedAll = acMap.All?.count || 0;
    const totalAll = allCounts.All || 4157;
    const acSubs = acMap.All?.submissions || 0;
    const totSubs = totMap.All?.submissions || 0;
    const acceptanceRate = totSubs > 0 ? Number(((acSubs / totSubs) * 100).toFixed(1)) : 0;

    // Merge & deduplicate tags across fundamental/intermediate/advanced
    const tagMap = new Map();
    const groups = user.tagProblemCounts || {};
    for (const tier of ["fundamental", "intermediate", "advanced"]) {
      for (const t of groups[tier] || []) {
        const existing = tagMap.get(t.tagName);
        if (!existing || t.problemsSolved > existing.solved) {
          tagMap.set(t.tagName, {
            name: t.tagName,
            slug: t.tagSlug,
            solved: t.problemsSolved,
            total: LEETCODE_TOPIC_TOTALS_FALLBACK[t.tagName] || Math.max(t.problemsSolved * 4, 100),
          });
        }
      }
    }

    const topTopics = Array.from(tagMap.values())
      .sort((a, b) => b.solved - a.solved)
      .slice(0, 7);

    // Fetch exact live totals for the top 7 topic slugs
    await Promise.all(
      topTopics.map(async (topic) => {
        if (!topic.slug) return;
        try {
          const tRes = await fetchJson("https://leetcode.com/graphql", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "User-Agent": "Mozilla/5.0",
              "Referer": "https://leetcode.com/",
            },
            body: JSON.stringify({
              query: `query($slug: String!) { topicTag(slug: $slug) { questions { questionId } } }`,
              variables: { slug: topic.slug },
            }),
          });
          const qList = tRes?.data?.topicTag?.questions;
          if (Array.isArray(qList) && qList.length > 0) {
            topic.total = qList.length;
          }
        } catch {
          // keep fallback total
        }
      })
    );

    const contest = data.userContestRanking || {};
    return {
      username,
      solved: solvedAll,
      totalQuestions: totalAll,
      easy: { solved: acMap.Easy?.count || 0, total: allCounts.Easy || 983 },
      medium: { solved: acMap.Medium?.count || 0, total: allCounts.Medium || 2168 },
      hard: { solved: acMap.Hard?.count || 0, total: allCounts.Hard || 1006 },
      acSubmissions: acSubs,
      totalSubmissions: totSubs,
      acceptanceRate,
      ranking: user.profile?.ranking || 0,
      streak: user.userCalendar?.streak || 0,
      activeDays: user.userCalendar?.totalActiveDays || 0,
      contestsAttended: contest.attendedContestsCount || 0,
      rating: Math.round(contest.rating || 0),
      topTopics,
    };
  } catch (err) {
    console.warn("LeetCode API failed:", err.message);
    return {
      username,
      solved: 0,
      totalQuestions: 4157,
      easy: { solved: 0, total: 983 },
      medium: { solved: 0, total: 2168 },
      hard: { solved: 0, total: 1006 },
      acSubmissions: 0,
      totalSubmissions: 0,
      acceptanceRate: 0,
      ranking: 0,
      streak: 0,
      activeDays: 0,
      contestsAttended: 0,
      rating: 0,
      topTopics: [],
    };
  }
}

function levelFromCount(count, maxDay) {
  if (count <= 0) return 0;
  if (maxDay <= 4) return Math.min(4, count);
  const r = count / Math.max(maxDay, 1);
  if (r <= 0.15) return 1;
  if (r <= 0.4) return 2;
  if (r <= 0.7) return 3;
  return 4;
}

function computeStreaks(days) {
  // days is sorted ascending YYYY-MM-DD
  let best = 0;
  let cur = 0;
  for (const d of days) {
    if (d.count > 0) {
      cur++;
      if (cur > best) best = cur;
    } else {
      cur = 0;
    }
  }

  // Active streak: allow today to still be 0 if yesterday > 0
  let active = 0;
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].count === 0) idx--;
  while (idx >= 0 && days[idx].count > 0) {
    active++;
    idx--;
  }
  return { activeStreak: active, bestStreak: best };
}

function buildSkillBreakdown(repoCommits, repoSkillMap, repos) {
  const repoLangLookup = {};
  for (const r of repos) repoLangLookup[r.name] = r.language || "Other";

  const bucket = {};
  for (const [repoName, count] of Object.entries(repoCommits)) {
    let skill = repoSkillMap[repoName];
    if (!skill) {
      const lang = repoLangLookup[repoName] || "Other";
      if (lang === "Jupyter Notebook") skill = "ML";
      else if (lang === "HTML" || lang === "CSS") skill = "JavaScript";
      else skill = lang;
    }
    bucket[skill] = (bucket[skill] || 0) + count;
  }

  const total = Object.values(bucket).reduce((a, b) => a + b, 0);
  if (total === 0) return [];

  return Object.entries(bucket)
    .map(([name, count]) => ({
      name,
      count,
      pct: Number(((count / total) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

export async function collectProfileData(rootDir) {
  const configPath = path.join(rootDir, "config", "profile.config.json");
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const token = process.env.GH_PAT || process.env.GITHUB_TOKEN || "";

  console.log(`Fetching live data for @${config.username} (token=${token ? "present" : "public-mode"})...`);

  const [publicContrib, achievements, gqlUser, restData, leetcode] = await Promise.all([
    fetchPublicContributions(config.username),
    fetchPublicAchievements(config.username),
    fetchGitHubGraphQL(config.username, token),
    fetchGitHubRest(config.username, token),
    fetchLeetCode(config.leetcodeUsername),
  ]);

  // 1. Merge daily calendar (GraphQL + Public HTML — take max per date so private contribs are never lost!)
  const dayMap = new Map();
  for (const d of publicContrib.days) {
    dayMap.set(d.date, { date: d.date, count: d.count, level: d.level });
  }
  if (gqlUser?.contributionsCollection?.contributionCalendar?.weeks) {
    const gqlLevelMap = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
    for (const w of gqlUser.contributionsCollection.contributionCalendar.weeks) {
      for (const cd of w.contributionDays) {
        const prev = dayMap.get(cd.date);
        const count = Math.max(prev?.count || 0, cd.contributionCount || 0);
        const level = Math.max(prev?.level || 0, gqlLevelMap[cd.contributionLevel] || 0);
        dayMap.set(cd.date, { date: cd.date, count, level });
      }
    }
  }

  const allDays = Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  const maxDayOverall = Math.max(1, ...allDays.map((d) => d.count));
  for (const d of allDays) {
    if (d.count > 0 && d.level === 0) d.level = levelFromCount(d.count, maxDayOverall);
  }

  const calendarSum = allDays.reduce((s, d) => s + d.count, 0);
  const gqlTotal = gqlUser?.contributionsCollection?.contributionCalendar?.totalContributions || 0;
  const totalContributions1Y = Math.max(publicContrib.totalContributions, gqlTotal, calendarSum);

  const { activeStreak, bestStreak } = computeStreaks(allDays);

  // Last 30 days
  const last30Days = allDays.slice(-30);
  let peakDay30 = { date: "", count: 0, label: "--" };
  for (const d of last30Days) {
    if (d.count >= peakDay30.count) {
      peakDay30 = { date: d.date, count: d.count, label: d.date.slice(5) };
    }
  }

  // Day-of-week distribution (MON..SUN)
  const dowCounts = [0, 0, 0, 0, 0, 0, 0];
  for (const d of allDays) {
    const dt = new Date(`${d.date}T00:00:00Z`);
    const jsDow = dt.getUTCDay(); // 0=Sun..6=Sat
    const monIdx = jsDow === 0 ? 6 : jsDow - 1;
    dowCounts[monIdx] += d.count;
  }
  const commitsByDow = DOW_LABELS.map((label, i) => ({ label, count: dowCounts[i] }));

  // Month-by-month contributions (12 calendar months of the latest active year, or rolling 12 months)
  const latestDateStr = allDays.length ? allDays[allDays.length - 1].date : new Date().toISOString().slice(0, 10);
  const latestDate = new Date(`${latestDateStr}T00:00:00Z`);
  const activeYear = latestDate.getUTCFullYear();
  const activeMonthName = `${FULL_MONTHS[latestDate.getUTCMonth()]} ${activeYear}`;

  const monthlyTotals = Array(12).fill(0);
  for (const d of allDays) {
    const mIdx = parseInt(d.date.slice(5, 7), 10) - 1;
    const y = parseInt(d.date.slice(0, 4), 10);
    // Bucket into the 12 months ending at latestDate
    if (y === activeYear || (y === activeYear - 1 && mIdx > latestDate.getUTCMonth())) {
      monthlyTotals[mIdx] += d.count;
    }
  }
  const monthSum = Math.max(1, monthlyTotals.reduce((a, b) => a + b, 0));
  let peakMonth = { label: "DEC", count: 0 };
  const monthlyContributions = MONTHS.map((label, idx) => {
    const count = monthlyTotals[idx];
    if (count >= peakMonth.count) peakMonth = { label, count };
    return {
      label,
      count,
      pct: Number(((count / monthSum) * 100).toFixed(1)),
    };
  });

  // 2. Public language mix & DS/ML code share
  const langTotals = { ...restData.langTotals };
  const totalBytes = Math.max(1, Object.values(langTotals).reduce((a, b) => a + b, 0));
  const languageMix = Object.entries(langTotals)
    .map(([name, bytes]) => ({
      name,
      bytes,
      pct: Number(((bytes / totalBytes) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 5);

  const dsMlBytes = (langTotals["Jupyter Notebook"] || 0) + (langTotals["Python"] || 0);
  const dsMlShare = Number(((dsMlBytes / totalBytes) * 100).toFixed(1));

  // 3. This Month & Last 6 Months Skill Breakdown
  let thisMonthSkills = buildSkillBreakdown(restData.repoCommitsMonth, config.repoSkillMap, restData.repos);
  let last6MonthsSkills = buildSkillBreakdown(restData.repoCommits6m, config.repoSkillMap, restData.repos);

  // Fallback if API commit listing was rate-limited: derive from repo languages
  if (thisMonthSkills.length === 0) {
    thisMonthSkills = languageMix.slice(0, 4).map((l) => ({
      name: l.name === "Jupyter Notebook" ? "ML" : l.name,
      count: Math.round((l.pct / 100) * Math.max(1, monthlyTotals[latestDate.getUTCMonth()])),
      pct: l.pct,
    }));
  }
  if (last6MonthsSkills.length === 0) {
    last6MonthsSkills = thisMonthSkills;
  }

  // 4. Tech stack auto-scanner (merges verified stack + any newly detected tools from public repos)
  const corpus = restData.repoTextCorpus;
  const techStack = config.techStackCategories.map((cat) => ({
    id: cat.id,
    title: cat.title,
    dotColor: cat.dotColor,
    skills: cat.skills.map((s) => ({ name: s.name, color: s.color })),
  }));
  const existingSkillNames = new Set(
    techStack.flatMap((c) => c.skills.map((s) => s.name.toLowerCase()))
  );
  for (const extra of config.extraAutoDetectSkills || []) {
    if (existingSkillNames.has(extra.name.toLowerCase())) continue;
    const matched = (extra.keywords || []).some((kw) => corpus.includes(kw.toLowerCase()));
    if (matched) {
      const targetCat = techStack.find((c) => c.id === extra.category);
      if (targetCat) {
        targetCat.skills.push({ name: extra.name, color: extra.color });
        existingSkillNames.add(extra.name.toLowerCase());
      }
    }
  }
  const totalLiveSkills = techStack.reduce((sum, c) => sum + c.skills.length, 0);

  // 5. Skill Focus Radar (6 axes dynamically normalized 0.45..0.98 from real activity)
  const hasGeo = restData.ownRepos.some((r) => r.name.toLowerCase() === "gtis");
  const mlRepoCount = restData.ownRepos.filter((r) => config.repoSkillMap[r.name] === "ML").length;
  const dbSolved = leetcode.topTopics.find((t) => t.name === "Database")?.solved || 0;
  const cppPct = languageMix.find((l) => l.name === "C++")?.pct || 0;
  const webBytes = (langTotals["JavaScript"] || 0) + (langTotals["TypeScript"] || 0) + (langTotals["HTML"] || 0) + (langTotals["CSS"] || 0);
  const webPct = (webBytes / totalBytes) * 100;

  const clamp = (v, lo = 0.42, hi = 0.96) => Number(Math.max(lo, Math.min(hi, v)).toFixed(2));
  const skillRadar = [
    { label: "ML / MODELS", value: clamp(0.6 + dsMlShare / 240 + mlRepoCount * 0.04) },
    { label: "EDA & STATS", value: clamp(0.58 + dsMlShare / 220 + mlRepoCount * 0.03) },
    { label: "GEO AI", value: clamp(hasGeo ? 0.72 : 0.45) },
    { label: "APIs / WEB", value: clamp(0.52 + webPct / 65 + 0.15) },
    { label: "C++ / DSA", value: clamp(0.48 + cppPct / 50 + Math.min(0.28, leetcode.solved / 500)) },
    { label: "SQL / DATA", value: clamp(0.56 + Math.min(0.35, dbSolved / 180)) },
  ];

  // 6. Featured Public Projects (resolve live repo data + smart fallback so zero 404 links!)
  const repoByName = new Map(restData.repos.map((r) => [r.name.toLowerCase(), r]));
  const usedRepos = new Set();
  const featuredProjects = [];

  for (let i = 0; i < config.featuredRepos.length; i++) {
    const spec = config.featuredRepos[i];
    const candidates = [spec.name, spec.fallbackRepo, spec.secondFallbackRepo].filter(Boolean);
    let matchedRepo = null;
    for (const c of candidates) {
      const r = repoByName.get(c.toLowerCase());
      if (r && !usedRepos.has(r.name.toLowerCase())) {
        matchedRepo = r;
        break;
      }
    }
    if (!matchedRepo) {
      // Pick next best non-fork repo not yet used
      matchedRepo = restData.ownRepos.find((r) => !usedRepos.has(r.name.toLowerCase())) || null;
    }

    if (matchedRepo) {
      usedRepos.add(matchedRepo.name.toLowerCase());
      const desc = (matchedRepo.description && matchedRepo.description.trim().length > 35)
        ? matchedRepo.description.trim()
        : spec.fallbackDesc;
      featuredProjects.push({
        index: String(i + 1).padStart(2, "0"),
        name: matchedRepo.name,
        url: matchedRepo.html_url,
        badge: spec.badge,
        cardBg: spec.cardBg,
        badgeBg: spec.badgeBg,
        pinnedAccent: spec.pinnedAccent,
        description: desc,
        language: matchedRepo.language || Object.keys(restData.repoLanguages[matchedRepo.name] || {})[0] || "Python",
        stars: matchedRepo.stargazers_count || 0,
      });
    }
  }

  // 7. Activity Mix, PRs, Issues, Stars, Repos shipped this year
  const prTotal = Math.max(gqlUser?.pullRequests?.totalCount || 0, restData.prs.total);
  const prMerged = Math.max(gqlUser?.mergedPRs?.totalCount || 0, restData.prs.merged);
  const prOpen = Math.max(gqlUser?.openPRs?.totalCount || 0, restData.prs.open);
  const prClosed = Math.max(0, prTotal - prMerged - prOpen);

  const issuesTotal = Math.max(gqlUser?.issues?.totalCount || 0, restData.issues.total);
  const issuesClosed = Math.max(gqlUser?.closedIssues?.totalCount || 0, restData.issues.closed);

  const codeReviews1Y = gqlUser?.contributionsCollection?.totalPullRequestReviewContributions || 0;
  const commits1Y = gqlUser?.contributionsCollection?.totalCommitContributions
    ? gqlUser.contributionsCollection.totalCommitContributions
    : Math.max(0, totalContributions1Y - prTotal - issuesTotal - codeReviews1Y);

  const activityDenominator = Math.max(1, commits1Y + issuesTotal + prTotal + codeReviews1Y);
  const activityMix = {
    commits: { count: commits1Y, pct: Number(((commits1Y / activityDenominator) * 100).toFixed(1)) },
    issues: { count: issuesTotal, pct: Number(((issuesTotal / activityDenominator) * 100).toFixed(1)) },
    pullRequests: { count: prTotal, pct: Number(((prTotal / activityDenominator) * 100).toFixed(1)) },
    codeReviews: { count: codeReviews1Y, pct: Number(((codeReviews1Y / activityDenominator) * 100).toFixed(1)) },
  };

  const totalStars = restData.repos.reduce((s, r) => s + (r.stargazers_count || 0), 0);
  const reposCreatedThisYear = restData.repos.filter(
    (r) => r.created_at && r.created_at.startsWith(String(activeYear))
  ).length;

  const profileData = {
    generatedAt: new Date().toISOString(),
    config: {
      username: config.username,
      displayName: config.displayName,
      pronouns: config.pronouns,
      status: config.status,
      bio: config.bio,
      location: config.location,
      email: config.email,
      linkedin: config.linkedin,
      linkedinHandle: config.linkedinHandle,
      kaggle: config.kaggle,
      kaggleHandle: config.kaggleHandle,
      pagesUrl: config.pagesUrl,
      openBadge: config.openBadge,
      heroHeadline: config.heroHeadline,
      heroSubtitle: config.heroSubtitle,
      tickerItems: config.tickerItems,
      highlights: config.highlights,
      mlWorkflow: config.mlWorkflow,
    },
    github: {
      avatarUrl: restData.user.avatar_url,
      followers: restData.user.followers || 0,
      following: restData.user.following || 0,
      publicRepos: restData.user.public_repos || restData.repos.length,
      ownPublicRepos: restData.ownRepos.length,
      totalContributions1Y,
      activeStreak,
      bestStreak,
      dsMlShare,
      peakDay30,
      totalStars,
      reposCreatedThisYear,
      activeYear,
      activeMonthName,
      peakMonth,
      last30Days,
      calendarDays: allDays,
      commitsByDow,
      monthlyContributions,
      languageMix,
      thisMonthSkills,
      last6MonthsSkills,
      skillRadar,
      techStack,
      totalLiveSkills,
      featuredProjects,
      prs: { total: prTotal, merged: prMerged, open: prOpen, closed: prClosed },
      issues: { total: issuesTotal, closed: issuesClosed },
      activityMix,
      achievements: achievements.slice(0, 3),
      achievementsTotalUnlocked: achievements.length,
    },
    leetcode,
  };

  return profileData;
}

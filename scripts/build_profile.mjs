/**
 * Master entrypoint for auto-updating the Neo-Brutalist GitHub Profile + Live Pages site.
 * Usage: node scripts/build_profile.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { collectProfileData } from "./fetch_data.mjs";
import { generateAllSvgs } from "./render_svgs.mjs";
import { generateReadme } from "./render_readme.mjs";
import { generateInteractiveSite } from "./render_site.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

async function main() {
  const start = Date.now();
  const dataDir = path.join(ROOT_DIR, "data");
  const dataPath = path.join(dataDir, "profile-data.json");
  const renderOnly = process.argv.includes("--render-only");

  let data;
  if (renderOnly && fs.existsSync(dataPath)) {
    console.log("Render-only mode: loading cached data/profile-data.json...");
    data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  } else {
    data = await collectProfileData(ROOT_DIR);
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), "utf8");
  }

  generateAllSvgs(ROOT_DIR, data);
  generateReadme(ROOT_DIR, data);
  generateInteractiveSite(ROOT_DIR, data);

  const ms = Date.now() - start;
  console.log(`\nDone in ${(ms / 1000).toFixed(2)}s!`);
  console.log(
    `Summary: 1Y Contribs=${data.github.totalContributions1Y}, Streak=${data.github.activeStreak}D, ` +
      `DS/ML=${data.github.dsMlShare}%, LeetCode=${data.leetcode.solved}/${data.leetcode.totalQuestions}, ` +
      `Skills=${data.github.totalLiveSkills}, PublicRepos=${data.github.publicRepos}`
  );
}

main().catch((err) => {
  console.error("Build failed:", err);
  process.exit(1);
});

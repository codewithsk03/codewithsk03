# 2-Minute Live Setup Guide — `@codewithsk03` Neo-Brutalist Profile

Everything in this repository is **100% auto-updating** (every 6 hours via GitHub Actions) from real live **GitHub** and **LeetCode** APIs — zero manual updates needed.

## 1. Create the Special Profile Repository on GitHub
1. Go to [https://github.com/new](https://github.com/new).
2. Set **Repository name** to **`codewithsk03`** (exact same as your username — GitHub will show a green banner: *"codewithsk03/codewithsk03 is a special repository"*).
3. Keep it **Public**, do **not** initialize with README/gitignore, and click **Create repository**.

## 2. Push This Folder to GitHub
Run these commands inside `C:\Users\shubh\.gemini\antigravity\scratch\codewithsk03`:

```powershell
git init -b main
git add .
git commit -m "feat: initialize auto-updating Neo-Brutalist profile"
git remote add origin https://github.com/codewithsk03/codewithsk03.git
git push -u origin main
```

As soon as you push, open **https://github.com/codewithsk03** — your entire Neo-Brutalist yellow dashboard (Hero + Sections 01–07 + animated marquee + animated 52-week contribution snake) will be live at the very top!

## 3. Enable Full-Page Interactive Live Version (GitHub Pages)
To ALSO get the **100% video-exact full-page interactive site** (with Neo-Brutalist sidebar, hover tooltips, and upgraded 2×3 dark Pinned Repositories):
1. Open `https://github.com/codewithsk03/codewithsk03/settings/pages`.
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Select Branch **`main`** and folder **`/docs`**, then click **Save**.
4. Your full-page interactive live profile goes live at:
   **`https://codewithsk03.github.io/codewithsk03/`** (auto-updated every 6 hours too!).

## 4. Optional (Recommended): Add `GH_PAT` Secret for Full Private + GraphQL Accuracy
The workflow already works with **zero secrets**, but adding a Personal Access Token lets GitHub Actions also read exact private commit stats & code review totals:
1. Open **GitHub Settings → Developer settings → Personal access tokens → Tokens (classic)** → Generate new token with `read:user` and `repo` scopes.
2. Go to `https://github.com/codewithsk03/codewithsk03/settings/secrets/actions` → **New repository secret** → Name: `GH_PAT`, Value: your token.

## 5. Match Your GitHub Native Sidebar & Pins (1 Minute)
1. **Yellow-Ring Profile Picture**: Open `assets/avatar-ring-generator.html` in your browser, select your portrait photo, download `avatar.png`, and upload it in GitHub Profile Settings (and optionally save it as `assets/avatar.png` so the GitHub Pages site uses it too!).
2. **Profile Bio & Links** (on `github.com/settings/profile`):
   - **Name**: `Shubham Kumar`
   - **Bio**: `Data Scientist & ML Builder · Predictive Analytics, Big Data, Python, SQL & DSA (C++) · Open to DS/ML Internships.`
   - **Location**: `India`
   - **Website**: `https://codewithsk03.github.io/codewithsk03/`
   - **Social links**: `https://www.linkedin.com/in/shubham-kumar-m08` & `https://www.kaggle.com/thinkunique`
   - **Status**: `⚡ Focusing`
3. **Customize Your Pins** (on `github.com/codewithsk03` → *Customize your pins*):
   Select your 6 showcase repos (`GTIS`, `ecommerce-sales-customer-behaviour`, `Smart-Retail-Intelligence` or `predictiveAnalysis`, `razorpay-recovery-agent`, `DecodeLabs-Data-Analytics-Internship`, `Pocketry`).
4. **Contribution settings**: Enable *"Include private contributions on my profile"* (already on) and optionally uncheck *"Activity overview"* for a cleaner bottom section.

## Local Manual Refresh Anytime
```powershell
node scripts/build_profile.mjs
```

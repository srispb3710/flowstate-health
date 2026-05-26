# 🌿 FlowState Health

Family health tracking — meals, movement, metrics. Built for the kitchen fridge screen.

## Features
- 👨‍👩‍👧‍👦 **Family profiles** — everyone tracks together, switch between people with tabs
- 🧠 **Smart meal logging** — type "dal rice" or "2 idli chutney" → auto-estimates calories & macros (great for Indian food!)
- 🔥 **Calorie ring** — net calories (eaten − burned) vs. each person's target
- 🏃 **Activity burn** — logs walks, yoga, steps, etc. with calorie estimates
- 💧 **Water, mood, custom metrics** — blood sugar, BP, weight, whatever each person tracks
- 📊 **Trends** — real charts that build as you log over days
- ☁️ **Cloud synced** — one Google login for the whole family

## Setup (5 min)

### 1. Firebase (reuse your flowstate-prod project!)
1. Open your existing `flowstate-prod` Firebase project
2. Settings → Your apps → copy the config → paste into `src/firebase.js`
   (You can register a NEW web app in the same project, or reuse the existing config)
3. Make sure **Authentication → Google** is enabled
4. Make sure **Firestore Database** exists (test mode is fine)

### 2. Run locally
```bash
npm install
npm run dev
```
Open http://localhost:5173/flowstate-health/

### 3. Deploy to GitHub Pages
```bash
# Create a GitHub repo named "flowstate-health", then:
git init
git add .
git commit -m "FlowState Health"
git remote add origin https://github.com/YOUR_USERNAME/flowstate-health.git
git branch -M main
git push -u origin main
npm run deploy
```
Live at `https://YOUR_USERNAME.github.io/flowstate-health/`

### 4. Authorize domain
Firebase Console → Authentication → Settings → Authorized domains → add `YOUR_USERNAME.github.io`

## 📺 Using it on the Samsung Family Hub FE2
1. Open the fridge's web browser app
2. Go to your GitHub Pages URL
3. Sign in with the family Google account (one account for everyone)
4. Bookmark it / add to the home screen for one-tap access
5. Everyone taps their profile tab and logs throughout the day!

## How the family model works
- One Google login = one family account
- Each family member is a "profile" under that account
- Anyone at the fridge taps their name tab and logs — no individual logins needed
- The **Family** tab shows everyone's day at a glance for accountability
- (Later, you can add per-person logins if you want privacy)

## First run
On first load you'll go through Setup: add each family member with their emoji,
calorie target (auto-calculated or manual), health goals, metrics to track, and
favorite meals for quick-logging. You can revisit Setup anytime via the ⚙️ button.

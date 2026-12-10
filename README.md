# SpendWise — Habit-First Personal Finance & Goal Dashboard

> **Scored on how you spend — never how much you make.**

SpendWise is a **Neo-Brutalist Fintech Pop** personal finance web app built with **React 19, Vite, Tailwind CSS v4, Framer Motion, and Firebase (Auth + Cloud Firestore)**. It adapts its scoring formula, budget targets, categories, and emergency fund math to your exact stage of life—without ever requiring bank logins.

---

## Core Highlights

- **Income-Agnostic Habit Finance Score (`0–100`):** Scored purely on ratios, consistency, on-time bills/EMIs, and daily habits—never raw income. Brand-new accounts start strictly at `₹0` and `0/100`.
- **7 Adaptive Life Modes + 7 Guided Transitions:** Morphs between **Student, Salaried, Freelancer, Family, Between Jobs, Retired, and Custom** while preserving all existing data.
- **Net Worth & Accurate Emergency Fund Engine:** Tracks Bank Accounts (with bank picker), Liquid Cash, Investments, and Property minus Loans—calculating risk-adjusted Emergency Fund months.
- **Typo-Tolerant Smart Quick Entry (`SmartCoachBar`):** Type naturally (e.g., `"swigyy 450 splt 225 wth rohan"`, `"converted 3k into cash"`, `"lent 50k to rahul at 12%"`, `"add goal shoes 5k"`).
- **Loans & Money Lent Out (Monthly Interest / EMI):** Good vs. Bad Loan remarks, Snowball vs. Avalanche payoff simulator, and receivable loan tracking with monthly interest & repayment history.
- **Investments, FDs, RDs, PPF, Gold & SIPs:** 12 asset types with a 1–25 year compounding growth bar chart (plus adaptive Tax Regime Estimator for earning modes).
- **Credit Card 30% CIBIL Guard, Financial Calendar, UPI SMS/CSV Importer & Analytics Report Card.**
- **Power UX:** `Ctrl + K` Command Palette, 1-click **Global Privacy Mode (`₹•••••`)**, **Midnight Ink Dark Mode**, **Hardware Passkeys (WebAuthn)**, and **PWA** install support.

---

## Quick Start (Local Development)

```bash
npm install
npm run dev
```

Open **http://localhost:5173/** (Landing Page) and **http://localhost:5173/#/dashboard** (Dashboard).

---

## Optional: Enable Live Firebase Cloud Sync & Google Analytics 4

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Fill in your Firebase Web App credentials (`VITE_FIREBASE_*`), your contact email (`VITE_CONTACT_EMAIL`), and your GA4 Measurement ID (`VITE_GA_MEASUREMENT_ID`).
3. Deploy Firestore security rules:
   ```bash
   npx firebase-tools deploy --only firestore:rules
   ```

---

## Deploy to GitHub Pages (Automatic via GitHub Actions)

1. Push this repo to GitHub (`main` branch).
2. In your GitHub repo, go to **Settings → Pages → Source** and choose **GitHub Actions**.
3. Every push to `main` automatically runs `.github/workflows/deploy.yml` and publishes SpendWise live!

*(Also ready for 1-click deployment on **Vercel** via `vercel.json` or **Firebase Hosting** via `firebase.json`.)*

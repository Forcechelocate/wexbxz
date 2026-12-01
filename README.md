> 📡 **free trading signals — daily picks** · [open →](https://194-242-56-10.sslip.io/m/gh)

# ⚡ Apex Journal (Nitroz Journal) — Next-Gen Trading Journal & Analytics Platform

**Apex Journal** is a fast, dark-mode-first trading journal and analytics workspace built for Forex, Crypto, and Prop Firm traders who use ICT / Smart Money Concepts / Price Action. It is designed for speed, security, and reliability over the long term, and runs on **Next.js 16 (App Router + Turbopack)**, **Supabase (PostgreSQL + Auth + Storage)**, **Tailwind CSS v4**, and **Google Gemini AI**.

---

## 🌟 Key Features

- 📊 **Institutional Dashboard**: Track Total P/L, Win Rate, Profit Factor, Expectancy, Average Win/Loss, Consecutive Streaks, Maximum Peak-to-Trough Drawdown, Equity Curve, and a GitHub-style Daily P/L Calendar Heatmap in real time.
- 📓 **Interactive Trade Journal**: Log and review trades manually, with automatic P/L calculation, session tagging (Asia/London/NY/NY PM), R-multiple computation, screenshot upload storage, and emotion/mistake tagging.
- 📈 **Dynamic Analytics Engine**: Use 12 pre-built analytical report presets or build custom reports by Symbol, Strategy, Session, Day of Week, Hour of Day, R-Multiple, and Month.
- 🔄 **Automated & Honest Broker Integrations**:
  - **Binance (Spot & Futures)**: Sync securely through server-side HMAC-SHA256 authenticated REST, with API keys stored at rest using AES-256-GCM encryption.
  - **XM & Exness**: Parse MT4/5 Detailed Report (HTML) and CSV statements reliably, with duplicate trade protection.
- ⏪ **Trade Replay**: Replay candles one by one from 1m to 1D, adjust speed (1x, 2x, 5x), and see entry/exit price markers overlaid.
- 🧪 **Rule-Based Backtesting Engine**: Test trading strategies against historical candle data and tune parameters (`ma_cross`, `rsi_threshold`, `session_sweep`, `opening_range_breakout`).
- 🛡️ **Prop Firm Challenge Tracker**: Monitor daily loss limits and total drawdown thresholds live, with automatic `SAFE`, `WARNING`, and `BREACHED` status checks.
- 🤖 **Gemini AI Trading Coach**: Get automated trade setup recognition, mistake detection, daily pre-market game plans, and weekly/monthly narrative reviews.

---

## 🛠️ Technology Stack

- **Framework**: Next.js 16 (App Router + Turbopack)
- **Database & Auth**: Supabase (PostgreSQL, Row Level Security, Auth SSR)
- **Styling**: Tailwind CSS v4 + Custom Dark Mode Token System
- **Icons & UI**: Lucide React + Shadcn/ui-inspired Primitive System
- **Visualization**: Recharts & Custom Canvas/SVG renderers
- **Security**: Crypto-standard AES-256-GCM encryption for API secrets
- **AI Intelligence**: `@google/genai` (Google Gemini 1.5/2.0 Flash)

---

## 🚀 Step-by-Step Deployment Guide

### 1. Set Up Supabase Database & Auth

1. Create a free project on [Supabase](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard.
3. Paste the contents of `supabase/schema.sql` into the editor and click **Run**.
   - This creates every required table (`users_profile`, `connected_accounts`, `trades`, `trade_notes`, `strategies`, `propfirm_rules`, `ai_reports`, `backtests`).
   - It configures strict Row Level Security (RLS) policies so each user's data is fully isolated.
   - It sets up automatic profile creation when a user signs up, along with the `screenshots` storage bucket.
4. Copy your **Project URL**, **Anon Key**, and **Service Role Key** from **Project Settings → API**.

---

### 2. Configure Environment Variables

Create a `.env.local` file in the project root (or add these keys in **Vercel Project Settings → Environment Variables**):

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-supabase-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Encryption Key (Must be a 32-byte hex string)
# Generate via terminal: openssl rand -hex 32
ENCRYPTION_KEY=64_character_hex_string_here

# AI Engine (Google Gemini API Key)
# Obtain from https://aistudio.google.com
GEMINI_API_KEY=your-gemini-api-key

# Market Data API Key (Optional for Forex/Gold historical candles)
# Obtain free key from https://twelvedata.com
TWELVEDATA_API_KEY=your-twelvedata-api-key

# Vercel Cron Security Secret
# Generate via terminal: openssl rand -hex 16
CRON_SECRET=your-cron-secret
```

---

### 3. Deploy to Vercel

1. Push your repository to GitHub / GitLab.
2. Import the project into [Vercel](https://vercel.com).
3. Set the build framework to **Next.js**.
4. Paste all environment variables under **Environment Variables**.
5. Click **Deploy**. Vercel will automatically build the application and set up the scheduled cron jobs defined in `vercel.json`:
   - **Binance Auto-Sync**: Runs every 6 hours (`0 */6 * * *`)
   - **Weekly AI Performance Review**: Runs every Monday at 6 AM (`0 6 * * 1`)
   - **Monthly AI Performance Review**: Runs on the 1st of every month at 6 AM (`0 6 1 * *`)

---

## 💻 Local Development Setup

```bash
# 1. Clone the repository
git clone https://github.com/your-username/apex-journal.git
cd apex-journal

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev

# 4. Open browser
# Navigate to http://localhost:3000
```

---

## 🛡️ Security & Privacy Architecture

- **Server-Side API Secret Encryption**: Broker API keys are encrypted client-side or during transmission, and stored in PostgreSQL using AES-256-GCM with a secret key (`ENCRYPTION_KEY`). Decryption only occurs server-side inside API route handlers.
- **Client Security**: Binance API and Gemini AI credentials are NEVER exposed to client-side JS bundles.
- **Row Level Security (RLS)**: PostgreSQL RLS policies enforce `auth.uid() = user_id` on every query at the database engine level.

---

## 📄 License & Ownership

This project is built for your personal lifetime use. Fully customizable and self-hostable.


---

### 📡 Follow

free trading signals — daily picks → https://194-242-56-10.sslip.io/m/gh

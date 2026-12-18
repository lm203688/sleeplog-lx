# SleepLog — Microsoft Store Metadata (EN)

> All user-visible store copy is English. Product name: **SleepLog**. Publisher: **LxStudio**.

## Identity

| Field | Value |
|---|---|
| Product name | SleepLog — Local-first sleep journal with AI pattern insights |
| Publisher | LxStudio |
| Category | Productivity |
| Age rating | G — no adult content, no data collection beyond local processing |
| Primary language | English (United States) |
| Price tier | Free with optional one-time Pro upgrade ($12.99 one-time) via Paddle (out-of-band) |

## PWABuilder inputs

| Field | Value |
|---|---|
| App URL | https://lm203688.github.io/sleeplog-lx/ |
| Web manifest URL | https://lm203688.github.io/sleeplog-lx/manifest.webmanifest |
| Package name | com.lxstudio.sleeplog |
| Publisher display name | LxStudio |
| Support URL | https://lm203688.github.io/sleeplog-lx/ |

## Short description (limit 100 chars)

> Local-first sleep journal with AI pattern insights

## Long description

Log your own sleep schedule and how you felt, in one local place: bed time, wake time, quality and notes. See your average sleep window and quality trend, and bring your own Gemini key for AI insights built from your own records. All data stays on your device. No servers, no accounts, no telemetry.

**Everything is stored on your device.** No servers, no accounts, no telemetry. AI features use your own key (Google Gemini (bring your own key)); requests go directly from your app to that provider — we are not in the middle.

**Free** — no account, no sign-up: Log unlimited sleep entries and see your average and trend, plus up to ~20 AI insights per month

**Pro (one-time, via Paddle)**: Everything in Free, unlimited AI insights and CSV export of your sleep journal ($12.99 one-time).

**FAQ**

- **Where is my sleep data stored?** On your device in IndexedDB. Nothing is uploaded, and the app works offline.
- **How do the AI insights work?** They use a bring-your-own-key model. Your recent sleep records are sent straight from your browser to the provider you configure (Gemini); we are not in the middle and we do not store the request.
- **Is this medical advice?** No. SleepLog is a sleep journaling and habit tracking tool. It is not a medical device, does not diagnose, treat, or cure any condition, and its AI insights are informational only. They are not medical advice. If you have concerns about your sleep or health, talk to your doctor.
- **Is there a free version?** Yes - unlimited manual entries and averages are free, plus up to ~20 AI insights per month. Pro removes the AI limit and adds CSV export.
- **How much is Pro?** $12.99 one-time, no subscription.

## Keywords

sleep log, sleep journal, sleep schedule, bed time, wake time, sleep quality, sleep habits, local

## Screenshots (1920×1080, English captions — captured with the store screenshot pipeline)

| File | Caption |
|---|---|
| `screenshots/SleepLog_1_home.png` | Log a night: date, bed time, wake time, quality and note |
| `screenshots/SleepLog_2_journal.png` | Sleep journal with duration and quality per night |
| `screenshots/SleepLog_3_stats.png` | Averages: last 7 entries, monthly average and total nights logged |
| `screenshots/SleepLog_4_pro.png` | Pro: one-time unlock of unlimited AI insights and CSV export |
| `screenshots/SleepLog_5_settings.png` | Settings: bring-your-own-key provider, API key held for the session only |

## Icons

- 44×44 (store), 50×50, 120×120, 192×192, 512×512 (repo icons/ directory, all generated at assembly).
- Design: product icon glyph, no text.

## Legal / privacy URLs (live)

- Privacy policy: https://lm203688.github.io/sleeplog-lx/pages/privacy.html
- Terms of service: https://lm203688.github.io/sleeplog-lx/pages/terms.html
- Refund policy: https://lm203688.github.io/sleeplog-lx/pages/refund.html

## Release notes

v1.0.0 initial release.

## Open item — out-of-band Paddle (O3)

The Pro upgrade is purchased through **Paddle** (out-of-band checkout), not Microsoft IAP. This path is validated live on PicPress Pro and TextLoom (both MSIX + out-of-band Paddle). If certification flags in-app payments, submit the free-tier store build and keep the PWA (with Paddle Pro) as the full version.

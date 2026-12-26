# US IRS Mileage Log (`us-mileage-log`)

A privacy-first, **zero-GPS** manual business mileage logbook for US taxpayers (`data-region="US"`). Log trips in seconds using miles or odometer readings, see live annual IRS standard mileage deduction savings, and export audit-ready CSV or print sheets — 100% locally in your browser with zero accounts, zero subscriptions, and zero background location tracking.

> **Beta Notice (`v001 · Beta`)**: Currently scoped to US English (`en-US`) for US IRS Standard Mileage Rates.
> **Tax Disclaimer**: Calculations are provided for local record-keeping and estimation only and do not constitute formal tax, accounting, or legal advice. Always confirm deduction eligibility against IRS Publication 463 or with a qualified tax professional.

## Built-in IRS Standard Mileage Rates

| Period | Business | Medical | Moving (Active-Duty Military / Eligible Intel) | Charity |
| --- | --- | --- | --- | --- |
| **Jul 1 – Dec 31, 2026** (IRS mid-year update) | $0.760 / mi | $0.235 / mi | $0.235 / mi | $0.140 / mi |
| **Jan 1 – Jun 30, 2026** | $0.725 / mi | $0.205 / mi | $0.205 / mi | $0.140 / mi |
| **2025** | $0.700 / mi | $0.210 / mi | $0.210 / mi | $0.140 / mi |
| **2024** | $0.670 / mi | $0.210 / mi | $0.210 / mi | $0.140 / mi |
| **2023** | $0.655 / mi | $0.220 / mi | $0.220 / mi | $0.140 / mi |

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/us-mileage-log/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, trip logs, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. Both modes can use their last complete copy offline.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a portable single-file copy (`offline.html`) that works from `file://` without an internet connection.

For iPhone and iPad, use Safari's Share menu and **Add to Home Screen** (you can add multiple Home Screen icons to keep separate local logbooks per vehicle on iOS). For Android phones and tablets, open Chrome's menu and choose **Install** or **Add to Home screen**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Open [the local preview](http://127.0.0.1:4173/). Public directory catalog: [TaiOne Web Apps](https://peterkuo.github.io/webApps/).

## Author and license

Written under the pen name **TaiOne**, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)

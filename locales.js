'use strict';

const messages = {
  "en": {
    "name": "English (US)",
    "appTitle": "IRS Mileage Log",
    "betaTag": "· Beta",
    "regionBadge": "US · Zero-GPS",
    "pastTitle": "Version history",
    "pastCurrent": "Current version",
    "pastHint": "Open a fixed version in a new tab with separate settings, or download its HTML file. Your current app stays unchanged.",
    "openPast": "Open",
    "savePast": "Download",
    "pastAll": "Show all versions",
    "pastLoading": "Loading…",
    "pastEmpty": "No earlier versions available.",
    "pastUnavailable": "Connect to the internet and reopen version history to retry.",
    "language": "Language",
    "auto": "Automatic",
    "help": "Help",
    "close": "Close",
    "installApple": "In Safari, tap Share → Add to Home Screen → Add. On iPhone and iPad, you can add multiple Home Screen icons to keep separate local logbooks for different vehicles.",
    "installAndroid": "In Chrome, open the ⋮ menu and choose Install or Add to Home screen. Follow the prompts.",
    "download": "Download offline HTML",
    "browserUpdates": "Your browser checks for updates when you open this page.",
    "updates": "To update this installed app, select “Check for updates and install”. The new version takes effect next time you open it.",
    "downloadHelp": "Save the current version as an offline HTML file. This does not update the installed app. Download again for a newer version.",
    "fixedVersion": "The HTML file never updates itself, even online. Download it again for a newer version.",
    "author": "TaiOne sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.",
    "feedback": "Report issue / suggestion / wish",
    "moreApps": "More apps by TaiOne ↗",
    "clear": "Clear",
    "checkUpdate": "Check for updates and install",
    "checking": "Checking…",
    "latest": "Already up to date.",
    "updated": "Update saved. It will apply next time you open the app.",
    "updateFailed": "Update failed. Try again when online.",
    "taxDisclaimer": "Local estimate only — not formal tax or legal advice. Uses 2023–2026 IRS Standard Mileage Rates (incl. mid-2026 $0.76/mi).",
    "taxDisclaimerFull": "Local calculation only — not formal tax, accounting, or legal advice. Verify deduction eligibility (Schedule C business use, active-duty military moving rules, itemized medical or charitable limits) against IRS Publication 463 or with a qualified CPA.",
    "shareApp": "Share App",
    "shareCopied": "App link copied.",
    "shareText": "Zero-GPS IRS Mileage Log — Privacy-first manual US mileage logbook with live IRS deduction estimates and audit-ready CSV/print export.",
    "guideTitle": "Help & IRS Rates",
    "ratesTitle": "IRS Standard Mileage Rates (US)",
    "ratesNote": "Rates are selected automatically by each trip's date, including the IRS mid-year 2026 adjustment (Jan–Jun vs. Jul–Dec 2026).",
    "auditGuideTitle": "IRS Audit-Ready Logging",
    "auditGuide1": "To substantiate standard mileage deductions under IRS Publication 463, record four details for every trip: **Date**, **Miles (or start/end odometer)**, **Destination / Route**, and **Business Purpose**.",
    "auditGuide2": "This logbook stores **100% of your data locally** on your device with **zero GPS tracking, zero accounts, and zero cloud uploads**. Export CSV backups regularly before clearing browser data.",
    "settingsTitle": "Vehicle & Local Backup"
  }
};

function matchLanguage() {
  return 'en';
}

function detectLanguage() {
  return 'en';
}

if (typeof module !== 'undefined') module.exports = { messages, matchLanguage, detectLanguage };

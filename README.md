# Huntly

Browser version of `job_hunter.py`: fetch LinkedIn jobs through Apify, filter and rank them
against your CV, hide postings you've already seen, and download an Excel file. No AI, no tokens.

    npm install
    npm run dev

- **Storage**: a Zustand store persisted to IndexedDB (per browser): theme, search settings, profile, CV text, seen IDs, raw data and results.
- **Apify token**: kept in memory unless you tick "Remember on this browser".
- **CV and profile**: upload a PDF/DOCX/TXT on the profile page; skills it mentions can be added to your ranking keywords. Weights, title boosts and negative words are editable there.
- **Offline mode**: use "Load raw JSON" with files named `<group>.json` (same files the Python script saves) and press Process.
- **Search setup**: Your home country (Egypt by default, any country can be typed) is the main focus (onsite, remote or all). Visa/relocation searches are optional and chosen by region and country. Positions can be picked from a list, read from your CV, or both.
- **Your settings**: edit `src/config/` (search limits, regions, position presets, skills, title boosts, negatives).

## Layout
    src/config/   settings.js, search.js, regions.js, positions.js, profile.js (skills + title rules), visaSignals.js
    src/lib/      pure logic: jobId, experience, scoring, remote, visa, processJobs, apify, excel, seenStore
    src/store/    useAppStore.js (persisted Zustand store)
    src/hooks/    useJobHunter.js (run state + actions), useTheme.js
    src/views/    HuntView, ProfileView
    src/components/  Sidebar, TokenField, GroupPicker, FileButtons, LogPanel, ResultsTabs, JobTable, SummaryPanel

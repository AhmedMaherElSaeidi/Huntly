# Huntly

Client-side LinkedIn job hunter and CV builder/parser built with **React**, **Vite**, **React Router**, **Zustand**, and **SCSS**. Fetch LinkedIn postings through Apify, score and rank jobs against your CV completely in the browser, filter out already-seen listings, edit or build an ATS-friendly CV PDF, and export ranked results to Excel.

## Getting Started

```bash
npm install
npm run dev
```

Other scripts from `package.json`:

- `npm run build` — production bundle to `dist/`
- `npm run preview` — preview the production build locally

## Tech Stack

- **UI & Routing**: React 18, Vite 7, React Router DOM 7
- **State & Storage**: Zustand 5 persisted to IndexedDB (`idb-keyval`)
- **Styling**: Component-scoped SCSS + shared CSS variables (`Light` / `Dark` theme)
- **Document & Export Processing**:
  - `pdfjs-dist` (browser PDF text/coordinate extraction via `pdf.worker.min.mjs`)
  - `mammoth` (DOCX to HTML conversion)
  - Custom client-side PDF generator (`cvPdf.js`)
  - `exceljs` (multi-sheet `.xlsx` export and workbook import)

---

## Project Architecture

The codebase follows a clean feature-based modular structure separated by domain (`cv` and `search`), shared UI/utilities, and app shell:

```text
src/
├── app/
│   ├── App.jsx              # Root RouterProvider
│   ├── router.jsx           # Route definitions (/ -> /search, /search, /cv)
│   └── Layout.jsx           # App shell: Header, Hero, Outlet, RightDrawer
├── assets/
│   └── huntly-logo.svg
├── modules/
│   ├── cv/
│   │   ├── cvService.js     # PDF/DOCX/TXT reading, section updates, PDF export
│   │   ├── cvStore.js       # Zustand store (persisted to IndexedDB as "huntly-cv")
│   │   ├── pages/
│   │   │   └── CvPage/      # Two-column CV upload/builder + section preview/editor
│   │   ├── components/      # CvPanel, CvPreview, SectionCard, PersonalInfoCard,
│   │   │                    # SummaryCard, ExperienceCard, EducationCard,
│   │   │                    # SkillsCard, AdditionalCard, DateRangeFields, CvBlocks
│   │   └── utils/           # pdfLines, docxLines, cvParse, cvSections, cvPdf,
│   │                        # skillVocabulary, highlight
│   └── search/
│       ├── searchService.js # Plan building, Apify calls, CV profile extraction, exports
│       ├── searchStore.js   # Zustand store (persisted to IndexedDB as "huntly-search")
│       ├── pages/
│       │   └── SearchPage/  # Two-column Search (left filters, right unified results)
│       ├── components/      # RunCard, LogPanel, PositionsCard, SitesCard,
│       │                    # FineTuneCard, ResultsTabs, JobCard, ApifyConfig, OfflineCard
│       ├── config/          # settings, search, regions, countries, positions,
│       │                    # profile, visaSignals
│       └── utils/           # searchPlan, apify, processJobs, scoring, experience,
│                            # remote, visa, positions, jobId, seenStore, excel
├── shared/
│   ├── components/          # Header, Hero, RightDrawer, ThemeToggle, Card, FilePick,
│   │                        # Icon, Toggle
│   ├── styles/              # _variables.scss, global.scss
│   └── utils/               # idbStorage, download, termMatch
└── main.jsx
```

### Architectural Boundaries

- **Stores (`cvStore.js`, `searchStore.js`)**: Hold reactive state, persistence config, and actions. Stores call service functions rather than containing heavy parsing/network algorithms or JSX.
- **Services (`cvService.js`, `searchService.js`)**: Pure integration and orchestration layer independent of React and Zustand.
- **Utils (`modules/*/utils/`)**: Pure domain logic for CV parsing/PDF generation, search query planning, job scoring, filtering, and Excel creation.
- **Config (`modules/search/config/`)**: Editable constants (`LIMITS`, `WINDOWS`, `REGIONS`, `COUNTRY_LIST`, `PRESET_POSITIONS`, `CV_ROLE_RULES`, `visaSignals`).

---

## How It Works

### 1. App Shell & Navigation (`src/app/`)

- **Routes**:
  - `/` redirects to `/search`
  - `/search` renders the combined Search & Results workspace (with `/search/results` redirecting to `/search`)
  - `/cv` renders the CV manager and editor
- **Responsive Navbar & Right Sidenav (`Layout.jsx`, `Header.jsx`, `RightDrawer.jsx`)**:
  - Desktop displays brand, `Search` / `CV` tabs, and the profile initial button. Below `720px`, tabs wrap cleanly into a full-width row.
  - Clicking the top-right avatar opens `RightDrawer`, housing:
    - **Theme Toggle (`ThemeToggle`)**: Light / Dark mode synced to `localStorage` (`jh-theme`) and OS preferences.
    - **Apify Configuration (`ApifyConfig`)**: API token input (kept in memory unless **Remember on this browser** is checked) plus a **Test connection** button (`GET /v2/users/me`).
    - **Offline Tools (`OfflineCard`)**: Load raw Apify JSON files, re-process stored raw data locally, import previously exported `.xlsx` files to populate the seen-jobs list, or clear seen IDs.

### 2. CV Processing & Builder (`src/modules/cv/`)

1. **Upload or Build from Scratch**:
   - Upload `.pdf`, `.docx`, `.txt`, or `.md` files in `CvPanel` (or directly inside `PositionsCard` on the Search page), or start a blank CV with **Build from scratch**.
2. **Extraction Pipeline**:
   - `pdfLines.js` / `docxLines.js` extract lines with positioning/style cues.
   - `cvParse.js` and `cvSections.js` parse structured sections: `personal` (contact details & clickable links), `summary`, `experience` (with parsed `MMM YYYY` month ranges and duration calculation), `education`, `skills` groups, and dynamic additional sections (`projects` with multi-URL extraction, `certifications` with name/provider/issue date, `languages` with language/level pairs, courses, publications, etc.).
3. **Editing & PDF Export**:
   - Sections are rendered as independent editable cards (`CvPreview`), supporting adding/removing entries or hiding unwanted sections, and exporting an ATS-friendly black-and-white PDF (`cvPdf.js`) with clickable links.
4. **Search Integration**:
   - Uploading or syncing a CV extracts skills (`skills.groups` + `skillVocabulary.js` matches) and role titles (`personal.title`, `experience[].jobTitle`, and `CV_ROLE_RULES`) to populate **Positions** and **Fine-tune ranking**.

### 3. Job Search, Filtering & Ranking (`src/modules/search/`)

The `/search` page uses a two-column layout: **controls and filters on the left**, and **ranked search results on the right**.

1. **Target Positions (`PositionsCard`)**:
   - Switch between **My titles** (preset chips + custom add/delete), **From my CV** (extracted titles & implied roles), or **Both**.
2. **Sites, Region Looping & Relocation (`SitesCard`)**:
   - **By region**: Select one or more regions (`regions.js`). Expand each selected region to view/toggle individual countries, quickly select **All** / **None**, or add custom countries. `buildSearchPlan` loops through all active countries in each selected region.
   - **Single country**: Target one country and an optional onsite city/area.
   - **Work mode**: Filter normal searches by `Onsite`, `Remote`, or `All`.
   - **Visa & relocation support toggle**:
     - When **On**: appends `"visa sponsorship relocation"` queries across the selected sites (up to `MAX_VISA_POSITIONS`) and filters postings through `visa.js` (`visaSignals.js`) to confirm sponsorship or relocation wording.
     - When **Off**: fetches standard onsite and/or remote postings across the selected sites.
3. **Fine-Tune Ranking (`FineTuneCard`)**:
   - Auto-populated from your CV (`extractProfileFromCv`) with a **Sync from CV** button, plus inline editing for **Max years of experience**, **Skills & keywords**, and **Exclude title words**.
4. **Apify Execution & Live Cost Log (`RunCard`, `apify.js`, `LogPanel`)**:
   - Select a LinkedIn time window from **Past 24 hours** up to **Past year** (`WINDOWS`: `r86400` to `r31536000`).
   - `fetchGroups` runs search groups in parallel (`MAX_PARALLEL_RUNS = 4`), polling `/actor-runs/{id}` and fetching cleaned dataset items on completion.
   - `LogPanel` renders live per-step run status, URL count, elapsed duration, fetched item count, step USD cost (`usageTotalUsd`), and total cost.
5. **Local Filtering, Scoring & Export (`processJobs.js`, `ResultsTabs`, `excel.js`)**:
   - Deduplicates against `seen` job IDs (unless **Include postings I've already seen** is checked) and across title/company pairs.
   - Scores each posting via `scoring.js` (matched skill keywords, title boosts, seniority level, excluded title words, and years-experience fit via `experience.js`) and checks remote eligibility (`remote.js`).
   - Displays all ranked results on the right sorted by score with category badges (`Onsite`, `Remote`, `Visa & Relocation`), alongside **Raw JSON** backup downloads and formatted **Download Excel** export (`excel.js`).

---

## Privacy & Local Storage

- All CV parsing, job filtering, scoring, PDF generation, and Excel exports run locally in your browser.
- Application state (`huntly-cv` and `huntly-search`) is saved in browser IndexedDB (`src/shared/utils/idbStorage.js`).
- Your Apify API token is kept in memory only unless **Remember on this browser** is enabled.

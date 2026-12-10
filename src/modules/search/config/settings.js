export const ACTOR = "curious_coder~linkedin-jobs-scraper";
export const MAX_PARALLEL_RUNS = 4; // Apify free plan allows 5 at once
export const FIELDS = ["title", "companyName", "location", "postedAt", "seniorityLevel", "employmentType",
  "applicantsCount", "link", "descriptionText"];
export const WINDOWS = { day: "r86400", "3days": "r259200", week: "r604800" };
export const WINDOW_LABELS = { day: "Past 24 hours", "3days": "Past 3 days", week: "Past 7 days" };
export const SENIOR = /\b(senior|sr\.?|staff|principal|lead|head|director|supervisor|manager)\b/;

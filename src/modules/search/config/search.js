// Building blocks for the search plan. The plan itself is built in lib/searchPlan.js from the person's choices.
export const S = (keywords, location, extra = "") =>
  `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(keywords)}` +
  `&location=${encodeURIComponent(location)}&f_TPR={TPR}${extra}`;

// Postings fetched per search URL. Apify bills per result, so these keep a run affordable.
export const LIMITS = { home: 50, remote: 40, visa: 30 };
export const MAX_VISA_POSITIONS = 2; // visa searches multiply by country, so only the first positions are used
export const VISA_SUFFIX = "visa sponsorship relocation";

// Raw files are named after their group; the name decides which list the postings go to.
export const kindOf = (name) => (name.startsWith("visa") ? "visa" : name.includes("remote") ? "remote" : "home");

// Where onsite searches start when a country is picked (anything else just uses the country name).
export const DEFAULT_CITY = { Egypt: "Cairo, Egypt" };

export const DEFAULT_SEARCH = {
  positionSource: "selected", // "selected" | "cv" | "both"
  positions: ["Full Stack Developer", "Software Engineer", "AI Engineer"],
  cvOff: [], // positions found in the CV that the person switched off
  home: { enabled: true, country: "Egypt", mode: "all", city: "Cairo, Egypt" }, // mode: "onsite" | "remote" | "all"
  visa: { enabled: false, countries: ["Germany", "Netherlands", "United Kingdom", "United Arab Emirates", "Saudi Arabia", "Qatar"] },
};

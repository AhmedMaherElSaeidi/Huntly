// Your profile: keyword -> weight (matched in the posting text and in the title)
export const SKILLS = { javascript: 3, react: 4, "react.js": 4, node: 3, "node.js": 3, express: 3, python: 3, flask: 3,
  django: 1, mongodb: 2, postgresql: 2, postgres: 2, sql: 1, redux: 2, bootstrap: 1, git: 1, "rest api": 2, restful: 2,
  graphql: 3, jwt: 2, firebase: 1, fullstack: 3, "full-stack": 3, "full stack": 3, tensorflow: 2, numpy: 1, pandas: 1,
  "machine learning": 2, maximo: 4, db2: 3, itil: 2, typescript: 2, angular: 2, opencv: 2, "computer vision": 2,
  "deep learning": 2, fastapi: 1 };
export const TITLE_BOOST = { "full stack": 5, fullstack: 5, "full-stack": 5, "software engineer": 3, "software developer": 3,
  backend: 2, frontend: 2, "back end": 2, "front end": 2, react: 3, node: 3, python: 3, junior: 3, graduate: 3, entry: 2,
  "web developer": 2, "ai engineer": 3, "machine learning": 2, "computer vision": 2, angular: 2, typescript: 2 };
export const SOFT_NEG = ["ios developer", ".net developer", "devops", "android", "kotlin", "oracle", "erp", "crm", "sap ",
  "automotive", "data integration", "business intelligence", "architect", "zoho", "mendix", "kafka", "ui/ux", "tibco", "rpa",
  "servicenow", "power platform", "embedded", "consultant", "sales", "manager", "recruit", "intern ", "mobile", "java ",
  ".net", "c#", "sre", "cyber", "qa ", "test engineer", "support engineer", "data scientist", "hardware", "firmware"];
export const HARD_NEG = ["quality engineer", "test automation", "sharepoint", "artist", "designer", "analyst", "officer",
  "wordpress", "php", "laravel", "salesforce"];
export const OFF_TOPIC = /mechanical|electrical|civil|chemical|autosar|presales|ios developer|math expert/i;

export const DEFAULT_PROFILE = { skills: SKILLS, titleBoost: TITLE_BOOST, softNeg: SOFT_NEG, hardNeg: HARD_NEG, maxYears: 3 };

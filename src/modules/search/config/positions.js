export const PRESET_POSITIONS = ["Full Stack Developer", "Software Engineer", "Frontend Developer", "Backend Developer", "Web Developer",
  "Python Developer", "React Developer", "Node.js Developer", "AI Engineer", "Machine Learning Engineer", "Computer Vision Engineer", "Data Engineer"];

// Positions suggested from a CV: a title is suggested when the CV mentions any of its skills.
export const CV_ROLE_RULES = [
  { title: "Frontend Developer", any: ["react", "vue", "angular", "svelte", "next.js", "redux", "html", "css", "tailwind"] },
  { title: "Backend Developer", any: ["node", "node.js", "express", "nestjs", "django", "flask", "fastapi", "spring", "laravel", "rails"] },
  { title: "React Developer", any: ["react", "react.js", "redux", "next.js"] },
  { title: "Python Developer", any: ["python", "django", "flask", "fastapi"] },
  { title: "AI Engineer", any: ["ai", "llm", "langchain", "openai", "nlp", "deep learning"] },
  { title: "Machine Learning Engineer", any: ["tensorflow", "pytorch", "scikit-learn", "machine learning", "deep learning"] },
  { title: "Computer Vision Engineer", any: ["opencv", "computer vision"] },
  { title: "Data Engineer", any: ["airflow", "spark", "etl", "kafka", "data pipeline"] },
];
export const MAX_CV_POSITIONS = 8;

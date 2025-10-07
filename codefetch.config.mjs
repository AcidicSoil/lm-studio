/** @type {import('codefetch').CodefetchConfig} */
export default {
  "extensions": [
    ".ts",
    ".js",
    ".md",
    ".json"
  ],
  "tokenEncoder": "simple",
  "excludeDirs": ["test", "dist", "codefetch", "docs"]
};

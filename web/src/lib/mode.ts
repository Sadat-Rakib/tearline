// A static build (VITE_STATIC=1) is the landing page alone, for hosts with no server behind it:
// no playground, no API calls, and setup steps that point at running your own copy.
export const STATIC = import.meta.env.VITE_STATIC === "1";

// The product's name on the page. The engine underneath is sharp-search (Belluxx, MIT).
export const BRAND = "Tearline";
export const SLUG = "tearline";
export const REPO = "https://github.com/Sadat-Rakib";
// Where this web app's own code lives.
export const APP_REPO = "https://github.com/Sadat-Rakib/sharp-search-web";
export const ENGINE = "https://github.com/Belluxx/sharp-search";
export const IMAGE = "ghcr.io/belluxx/sharp-search-mcp";

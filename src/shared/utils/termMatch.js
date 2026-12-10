export const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const termPattern = (k) => new RegExp("(?<![a-z])" + esc(k) + "(?![a-z])", "i");

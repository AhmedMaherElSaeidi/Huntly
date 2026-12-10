export function jobId(link) {
  const m = /-(\d{9,})/.exec(link || "");
  return m ? m[1] : link || "";
}
export const cleanUrl = (u) => (u || "").split("?")[0];

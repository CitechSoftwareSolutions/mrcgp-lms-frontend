/** What is wrong with an online class link as typed, or null when it is fine (blank means no link) */
export function liveClassUrlError(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    if (url.protocol === "https:" && !url.username && !url.password) return null;
  } catch {
    // Not a web address: same message
  }
  return "Enter the full link, starting with https://, e.g. https://zoom.us/j/123456789";
}

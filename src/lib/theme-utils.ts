export type ThemeMode = "light" | "dark" | "system";
export type AccentColor = "emerald" | "teal" | "sapphire" | "violet" | "amber" | "black";

/**
 * Get stored Admin theme
 */
export function getStoredAdminTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  return (localStorage.getItem("mrcgp_admin_theme_mode") as ThemeMode) || "light";
}

/**
 * Get stored Admin accent color
 */
export function getStoredAdminAccent(): AccentColor {
  if (typeof window === "undefined") return "emerald";
  return (localStorage.getItem("mrcgp_admin_accent_color") as AccentColor) || "emerald";
}

/**
 * Get stored Student theme
 */
export function getStoredStudentTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  return (localStorage.getItem("mrcgp_student_theme_mode") as ThemeMode) || "light";
}

/**
 * Get stored Student accent color
 */
export function getStoredStudentAccent(): AccentColor {
  if (typeof window === "undefined") return "emerald";
  return (localStorage.getItem("mrcgp_student_accent_color") as AccentColor) || "emerald";
}

/**
 * Apply Admin theme mode
 */
export function applyAdminTheme(theme: ThemeMode = "light") {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("mrcgp_admin_theme_mode", theme);
  } catch (e) {}
  applyDomTheme(theme);
}

/**
 * Apply Admin accent color
 */
export function applyAdminAccent(accent: string = "emerald") {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("mrcgp_admin_accent_color", accent);
    window.dispatchEvent(new Event("mrcgp_accent_updated"));
  } catch (e) {}
  document.documentElement.setAttribute("data-accent", accent);
}

/**
 * Apply Student theme mode
 */
export function applyStudentTheme(theme: ThemeMode = "light") {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("mrcgp_student_theme_mode", theme);
  } catch (e) {}
  applyDomTheme(theme);
}

/**
 * Apply Student accent color
 */
export function applyStudentAccent(accent: string = "emerald") {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("mrcgp_student_accent_color", accent);
    window.dispatchEvent(new Event("mrcgp_accent_updated"));
  } catch (e) {}
  document.documentElement.setAttribute("data-accent", accent);
}

/**
 * Apply dark/light class and color-scheme to document.documentElement
 */
export function applyDomTheme(theme: ThemeMode) {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  const isDark =
    theme === "dark" ||
    (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  if (isDark) {
    root.classList.add("dark");
    root.classList.remove("light");
    root.style.colorScheme = "dark";
  } else {
    root.classList.remove("dark");
    root.classList.add("light");
    root.style.colorScheme = "light";
  }
}

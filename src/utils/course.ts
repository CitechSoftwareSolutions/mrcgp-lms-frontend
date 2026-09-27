/**
 * Utilities for course data formatting and sanitization.
 */

/**
 * Strips hidden metadata comments (e.g. <!-- METADATA: {...} -->) from course descriptions,
 * leaving only clean human-readable text.
 */
export function stripCourseMetadata(description?: string | null): string {
  if (!description) return "";
  return description.replace(/<!--\s*METADATA:[\s\S]*?-->/gi, "").trim();
}

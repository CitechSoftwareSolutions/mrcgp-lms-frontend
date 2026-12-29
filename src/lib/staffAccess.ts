import { ADMIN_NAV_ITEMS, ADMIN_NAV_SECTIONS, type NavItem, type NavSection } from "@/config/adminNavigation";
import type { UserSession } from "@/lib/auth-api";

/**
 * Which admin pages a staff account is shown. This only tidies the screens: the API
 * enforces the same areas on every request.
 */
function mayOpen(user: UserSession | null, item: NavItem): boolean {
  if (item.superAdminOnly) return user?.staffRole === "SUPER_ADMIN";
  if (user?.staffRole !== "MANAGER" || !item.areas) return true;
  return item.areas.some((area) => user.staffPermissions?.includes(area));
}

export function navSectionsFor(user: UserSession | null): NavSection[] {
  return ADMIN_NAV_SECTIONS.map((section) => ({ ...section, items: section.items.filter((item) => mayOpen(user, item)) })).filter(
    (section) => section.items.length > 0
  );
}

/** Pages outside the menu are left to the API */
export function mayOpenPath(user: UserSession | null, pathname: string): boolean {
  const item = ADMIN_NAV_ITEMS.find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`));
  return !item || mayOpen(user, item);
}

/** The first page this staff account may open */
export function staffHome(user: UserSession | null): string {
  return ADMIN_NAV_ITEMS.find((item) => mayOpen(user, item))?.href ?? "/admin/settings";
}

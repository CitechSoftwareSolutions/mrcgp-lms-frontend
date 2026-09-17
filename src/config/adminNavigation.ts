import React from "react";
import {
  LayoutDashboardIcon,
  LayersIcon,
  BookOpenIcon,
  FileTextIcon,
  UsersIcon,
  GraduationCapIcon,
  CheckCircleIcon,
  VideoIcon,
  CreditCardIcon,
  ShieldCheckIcon,
  SettingsIcon,
} from "../components/ui/Icons";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  section: string;
  badge?: string;
  isImplemented: boolean;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const ADMIN_NAV_SECTIONS: NavSection[] = [
  {
    title: "Overview",
    items: [
      {
        label: "Dashboard",
        href: "/admin/dashboard",
        icon: LayoutDashboardIcon,
        section: "Overview",
        isImplemented: true,
      },
    ],
  },
  {
    title: "Academic Management",
    items: [
      {
        label: "Batches",
        href: "/admin/batches",
        icon: LayersIcon,
        section: "Academic Management",
        isImplemented: true,
      },
      {
        label: "Courses",
        href: "/admin/courses",
        icon: BookOpenIcon,
        section: "Academic Management",
        isImplemented: true,
      },
      {
        label: "Students",
        href: "/admin/students",
        icon: UsersIcon,
        section: "Academic Management",
        isImplemented: true,
      },
      {
        label: "Question Bank",
        href: "/admin/question-bank",
        icon: GraduationCapIcon,
        section: "Academic Management",
        isImplemented: true,
      },
      {
        label: "Quizzes",
        href: "/admin/quizzes",
        icon: CheckCircleIcon,
        section: "Academic Management",
        isImplemented: true,
      },
      {
        label: "Recordings",
        href: "/admin/recordings",
        icon: VideoIcon,
        section: "Academic Management",
        isImplemented: true,
      },
      {
        label: "Materials",
        href: "/admin/materials",
        icon: FileTextIcon,
        section: "Academic Management",
        badge: "Upcoming",
        isImplemented: false,
      },
    ],
  },
  {
    title: "Finance",
    items: [
      {
        label: "Payments",
        href: "/admin/payments",
        icon: CreditCardIcon,
        section: "Finance",
        badge: "Upcoming",
        isImplemented: false,
      },
    ],
  },
  {
    title: "System",
    items: [
      {
        label: "Administration",
        href: "/admin/administration",
        icon: ShieldCheckIcon,
        section: "System",
        badge: "Upcoming",
        isImplemented: false,
      },
      {
        label: "Settings",
        href: "/admin/settings",
        icon: SettingsIcon,
        section: "System",
        isImplemented: true,
      },
    ],
  },
];

/** Flat list of all admin navigation items */
export const ADMIN_NAV_ITEMS: NavItem[] =
  ADMIN_NAV_SECTIONS.flatMap((sec) => sec.items);


import React from "react";
import {
  LayoutDashboardIcon,
  LayersIcon,
  BookOpenIcon,
  FileTextIcon,
  UsersIcon,
  GraduationCapIcon,
  VideoIcon,
  CreditCardIcon,
  ShieldCheckIcon,
  SettingsIcon,
  MessageSquareIcon,
  BellIcon,
  CalendarIcon,
  BarChartIcon,
  LockIcon,
  AlertCircleIcon,
} from "../components/ui/Icons";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  section: string;
  badge?: string;
  isImplemented: boolean;
  /** Manager areas that open it; a manager needs any one of them. Absent: open to all staff */
  areas?: string[];
  /** Only the super admin sees it */
  superAdminOnly?: boolean;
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
        areas: ["FINANCE"],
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
        areas: ["COURSES"],
      },
      {
        label: "Courses",
        href: "/admin/courses",
        icon: BookOpenIcon,
        section: "Academic Management",
        isImplemented: true,
        areas: ["COURSES"],
      },
      {
        label: "Students",
        href: "/admin/students",
        icon: UsersIcon,
        section: "Academic Management",
        isImplemented: true,
        areas: ["STUDENTS"],
      },
      {
        label: "Unpaid Registrations",
        href: "/admin/unpaid-registrations",
        icon: AlertCircleIcon,
        section: "Academic Management",
        isImplemented: true,
        areas: ["STUDENTS", "FINANCE"],
      },
      {
        label: "Question Bank",
        href: "/admin/question-bank",
        icon: GraduationCapIcon,
        section: "Academic Management",
        isImplemented: true,
        areas: ["EXAMS"],
      },
      {
        label: "Mock Exams",
        href: "/admin/mock-exams",
        icon: CalendarIcon,
        section: "Academic Management",
        isImplemented: true,
        areas: ["EVENTS"],
      },
      {
        label: "Workshops",
        href: "/admin/workshops",
        icon: UsersIcon,
        section: "Academic Management",
        isImplemented: true,
        areas: ["EVENTS"],
      },
      {
        label: "Recordings",
        href: "/admin/recordings",
        icon: VideoIcon,
        section: "Academic Management",
        isImplemented: true,
        areas: ["CONTENT"],
      },
      {
        label: "Materials",
        href: "/admin/materials",
        icon: FileTextIcon,
        section: "Academic Management",
        isImplemented: true,
        areas: ["CONTENT"],
      },
      {
        label: "Feedback",
        href: "/admin/feedback",
        icon: MessageSquareIcon,
        section: "Academic Management",
        isImplemented: true,
        areas: ["COMMUNICATION"],
      },
      {
        label: "Announcements",
        href: "/admin/announcements",
        icon: BellIcon,
        section: "Academic Management",
        isImplemented: true,
        areas: ["COMMUNICATION"],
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
        isImplemented: true,
        areas: ["FINANCE"],
      },
      {
        label: "Bank Slips",
        href: "/admin/payment-slips",
        icon: ShieldCheckIcon,
        section: "Finance",
        isImplemented: true,
        areas: ["FINANCE"],
      },
    ],
  },
  {
    title: "LMS Owner",
    items: [
      {
        label: "LMS Earnings",
        href: "/admin/lms-earnings",
        icon: BarChartIcon,
        section: "LMS Owner",
        isImplemented: true,
        superAdminOnly: true,
      },
      {
        label: "LMS Charge",
        href: "/admin/lms-charge",
        icon: CreditCardIcon,
        section: "LMS Owner",
        isImplemented: true,
        superAdminOnly: true,
      },
      {
        label: "Staff Accounts",
        href: "/admin/staff",
        icon: LockIcon,
        section: "LMS Owner",
        isImplemented: true,
        superAdminOnly: true,
      },
    ],
  },
  {
    title: "System",
    items: [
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


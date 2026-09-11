"use client";

import { useEffect } from "react";
import {
  applyAdminTheme,
  applyAdminAccent,
  getStoredAdminTheme,
  getStoredAdminAccent,
} from "@/lib/theme-utils";

export function AdminThemeSync() {
  useEffect(() => {
    applyAdminTheme(getStoredAdminTheme());
    applyAdminAccent(getStoredAdminAccent());
  }, []);

  return null;
}

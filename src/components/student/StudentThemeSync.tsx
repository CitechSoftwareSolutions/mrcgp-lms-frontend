"use client";

import { useEffect } from "react";
import {
  applyStudentTheme,
  applyStudentAccent,
  getStoredStudentTheme,
  getStoredStudentAccent,
} from "@/lib/theme-utils";

export function StudentThemeSync() {
  useEffect(() => {
    applyStudentTheme(getStoredStudentTheme());
    applyStudentAccent(getStoredStudentAccent());
  }, []);

  return null;
}

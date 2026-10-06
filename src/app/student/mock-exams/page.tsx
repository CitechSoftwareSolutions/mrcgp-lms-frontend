"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function MockExamsRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/student/practice-questions");
  }, [router]);

  return null;
}

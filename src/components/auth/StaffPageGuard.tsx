"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { mayOpenPath, staffHome } from "@/lib/staffAccess";

/** Sends staff who open a page outside their areas to the first page they can use */
export function StaffPageGuard({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const allowed = mayOpenPath(user, pathname);
  const home = staffHome(user);

  useEffect(() => {
    if (!allowed) router.replace(home);
  }, [allowed, home, router]);

  return allowed ? <>{children}</> : null;
}

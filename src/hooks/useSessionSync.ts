"use client";

import { useEffect, useRef } from "react";
import { UserSession } from "@/lib/auth-api";

interface SessionSyncOptions {
  user: UserSession | null;
  role: "ADMIN" | "STUDENT" | "INSTRUCTOR" | null;
  onDuplicateSession: (reason: "concurrent_tab") => void;
}

/**
 * useSessionSync manages cross-tab single session enforcement.
 * Tabs of the same user role communicate via a role-scoped BroadcastChannel.
 * Opening a second tab of the same role automatically logs out the earlier tab.
 * Admin and Student tabs operate on completely separate channels, allowing both to coexist simultaneously.
 */
export function useSessionSync({ user, role, onDuplicateSession }: SessionSyncOptions) {
  const tabIdRef = useRef<string>("");

  useEffect(() => {
    if (typeof window === "undefined" || !user || !role) return;

    if (!tabIdRef.current) {
      let existingTabId = typeof window !== "undefined" ? sessionStorage.getItem("mrcgp_tab_instance_id") : null;
      if (!existingTabId) {
        existingTabId = Math.random().toString(36).substring(2, 9) + "_" + Date.now().toString(36);
        if (typeof window !== "undefined") {
          sessionStorage.setItem("mrcgp_tab_instance_id", existingTabId);
        }
      }
      tabIdRef.current = existingTabId;
    }
    const currentTabId = tabIdRef.current;

    // Isolate by role so Admin and Student channels never cross
    const channelName = `mrcgp_session_channel_${role.toLowerCase()}`;
    let channel: BroadcastChannel | null = null;

    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel(channelName);

        channel.onmessage = (event) => {
          if (!event.data) return;
          const { type, tabId, userId } = event.data;

          // If another tab of the exact same role and same user claims the session
          if (type === "CLAIM_TAB" && tabId !== currentTabId && userId === user.userId) {
            onDuplicateSession("concurrent_tab");
          }
        };

        // Notify existing tabs of this role that this tab has claimed active status
        channel.postMessage({
          type: "CLAIM_TAB",
          tabId: currentTabId,
          userId: user.userId,
        });
      }
    } catch (err) {
      console.warn("BroadcastChannel not supported in this browser environment:", err);
    }

    return () => {
      if (channel) {
        channel.close();
      }
    };
  }, [user?.userId, role, onDuplicateSession]);
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { NOT_HYDRATED, STORAGE_KEYS, useStoredValue } from "@/lib/storage";
import { ShellSkeleton } from "@/components/shell/ShellSkeleton";

/** "/" sends signed-in visitors to the overview and everyone else to the demo login. */
export function RootRedirect() {
  const [auth] = useStoredValue(STORAGE_KEYS.auth);
  const router = useRouter();
  useEffect(() => {
    if (auth === NOT_HYDRATED) return;
    router.replace(auth === "1" ? "/overview" : "/login");
  }, [auth, router]);
  return <ShellSkeleton />;
}

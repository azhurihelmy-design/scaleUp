"use client";

import { useSession } from "next-auth/react";

export type AppRole = "owner" | "kasir";

/** Peran pengguna yang sedang login: "owner" | "kasir" | null (belum login). */
export function useRole(): AppRole | null {
  const { data } = useSession();
  const role = data?.user?.role;
  return role === "owner" ? "owner" : role === "kasir" ? "kasir" : null;
}

export function useIsOwner(): boolean {
  return useRole() === "owner";
}

export function useCurrentUser(): { name: string; username: string; role: AppRole } | null {
  const { data } = useSession();
  const user = data?.user;
  if (!user?.username) return null;
  return {
    name: user.name ?? user.username,
    username: user.username,
    role: user.role === "owner" ? "owner" : "kasir",
  };
}

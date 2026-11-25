"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { FullScreenLoader } from "@/components/layout/RoleGuard";
import { useAuth } from "@/lib/auth";
import { roleHome } from "@/lib/nav";

export default function Root() {
  const { user, status } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (status === "anonymous") router.replace("/login");
    else if (user) router.replace(user.must_change_password ? "/change-password" : roleHome(user.role.code));
  }, [status, user, router]);
  return <FullScreenLoader />;
}

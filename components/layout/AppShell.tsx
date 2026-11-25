"use client";
import { useState, type ReactNode } from "react";
import type { User } from "@/lib/types";
import { Drawer } from "../ui/Overlay";
import { Header } from "./Header";
import { Sidebar, SidebarContent } from "./Sidebar";

export function AppShell({ user, children }: { user: User; children: ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  return (
    <div className="min-h-screen bg-app">
      <Sidebar role={user.role.code} />
      <Drawer open={drawer} onClose={() => setDrawer(false)} side="left" width={280}>
        <SidebarContent role={user.role.code} onNavigate={() => setDrawer(false)} />
      </Drawer>
      <div className="lg:pl-[260px]">
        <Header user={user} onMenu={() => setDrawer(true)} />
        <main className="mx-auto w-full max-w-[1400px] px-4 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}

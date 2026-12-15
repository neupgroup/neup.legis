
import { SidebarProvider, Sidebar } from "@neup/components/ui/sidebar";
import { SidebarNav } from "./sidebar-nav";
import { Avatar, AvatarFallback, AvatarImage } from "@neup/components/ui/avatar";

import { Landmark } from "lucide-react";
import Link from "next/link";

export function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-white">
      {/* Header Full Width */}
      <header className="fixed top-0 z-50 h-16 w-full flex-none border-b bg-white shadow-sm">
        <div className="relative mx-auto flex h-full w-full max-w-[1440px] items-center justify-between px-4 sm:px-6">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <Landmark className="h-6 w-6 text-primary" />
            <span className="text-lg font-bold font-headline">NeupLegis</span>
          </div>

          {/* Centered Nav */}
          <nav className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-6 md:flex">
            <Link href="/" className="text-sm font-medium text-foreground/80 transition-colors hover:text-foreground">
              Overview
            </Link>
            <Link href="/cases" className="text-sm font-medium text-foreground/80 transition-colors hover:text-foreground">
              Cases
            </Link>
            <Link href="/team" className="text-sm font-medium text-foreground/80 transition-colors hover:text-foreground">
              Team
            </Link>
          </nav>

          {/* Action Button */}
          <div className="flex items-center gap-4">
            <Avatar className="h-8 w-8">
              <AvatarImage src="https://placehold.co/40x40.png" alt="User" />
              <AvatarFallback>U</AvatarFallback>
            </Avatar>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 pt-16 px-4 sm:px-6">
        <SidebarProvider className="w-full">
          <Sidebar collapsible="none" className="sticky top-16 hidden h-[calc(100vh-4rem)] border-r pt-4 md:flex bg-white">
            <SidebarNav />
          </Sidebar>
          <div className="min-w-0 flex-1 bg-white">
            <main className="flex-1 p-6 scroll-smooth">
              {children}
            </main>
          </div>
        </SidebarProvider>
      </div>
    </div>
  );
}

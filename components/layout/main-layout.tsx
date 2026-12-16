
"use client";

import { HeaderAddSidebarFullScreenV1 } from '@neup/components/layout/header.addSidebar.fullScreen.v1';
import { SidebarNav } from "./sidebar-nav";
import { Landmark } from "lucide-react";
import Link from "next/link";
import { usePathname } from 'next/navigation';

// Provide the app branding, navigation, and profile destination to the shared workspace shell.
export function MainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (/^\/templates\/[^/]+\/edit\/?$/.test(pathname)) return <>{children}</>;
  const navigation = <SidebarNav />;

  return (
    <HeaderAddSidebarFullScreenV1
      brand={
        <Link href="/" className="flex items-center gap-2 font-headline text-lg font-bold">
          <Landmark className="h-6 w-6 text-primary" aria-hidden="true" />
          <span>Neup.Legis</span>
        </Link>
      }
      profileHref="/profile"
      profile={{ displayName: 'User', displayImage: null, neupId: null }}
      navigation={navigation}
    >
      {children}
    </HeaderAddSidebarFullScreenV1>
  );
}

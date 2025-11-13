'use client';

import {
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import { Landmark, Home, Bot, FileText, Users, Gavel, BookOpen, FilePlus, LayoutDashboard, Settings, ShieldAlert, FolderKanban } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { href: '/', label: 'Dashboard', icon: Home },
  { href: '/legal-assistant', label: 'AI Legal Assistant', icon: Bot },
  { href: '/document-generator', label: 'Document Generator', icon: FileText },
  { href: '/lawyers', label: 'Lawyer Marketplace', icon: Users },
  { href: '/legal-actions', label: 'Legal Actions', icon: Gavel },
  { href: '/knowledge-base', label: 'Knowledge Base', icon: BookOpen },
  { href: '/file-case', label: 'File a Case', icon: FilePlus },
  { href: '/drive', label: 'Drive', icon: FolderKanban },
];

const secondaryNavItems = [
    { href: '/manage/document', label: 'Manage Documents', icon: Settings },
    { href: '/manage/errors', label: 'Error Logs', icon: ShieldAlert },
    { href: '/landing', label: 'Landing Page', icon: LayoutDashboard },
]

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <>
      <SidebarHeader>
        <div className="flex items-center gap-2">
          <Landmark className="w-8 h-8 text-primary" />
          <div className="flex flex-col">
            <h2 className="text-lg font-semibold font-headline text-sidebar-foreground">NeupLegis</h2>
            <p className="text-xs text-sidebar-foreground/70">AI Legal Partner</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarSeparator />
      <SidebarContent>
        <SidebarMenu>
          {navItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                asChild
                isActive={pathname.startsWith(item.href) && (item.href !== '/' || pathname === '/')}
                tooltip={item.label}
              >
                <Link href={item.href}>
                  <item.icon />
                  <span>{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
        <SidebarMenu className="mt-auto">
           <SidebarSeparator />
           {secondaryNavItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                asChild
                isActive={pathname.startsWith(item.href) && (item.href !== '/' || pathname === '/')}
                tooltip={item.label}
              >
                <Link href={item.href}>
                  <item.icon />
                  <span>{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
    </>
  );
}

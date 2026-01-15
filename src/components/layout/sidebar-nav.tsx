"use client";

import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,

} from '@/components/ui/sidebar';
import { Landmark, Home, Bot, FileText, Users, Gavel, BookOpen, FilePlus, LayoutDashboard, Settings, ShieldAlert, FolderKanban } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const dashboardItem = { href: '/', label: 'Dashboard', icon: Home };

const rootNavItems = [
  { href: '/root/document', label: 'Documents', icon: FileText },
  { href: '/legal-assistant', label: 'AI Legal Assistant', icon: Bot },
  { href: '/document-generator', label: 'Document Generator', icon: FileText },
  { href: '/lawyers', label: 'Lawyer Marketplace', icon: Users },
  { href: '/legal-actions', label: 'Legal Actions', icon: Gavel },
  { href: '/knowledge-base', label: 'Knowledge Base', icon: BookOpen },
  { href: '/file-case', label: 'File a Case', icon: FilePlus },
  { href: '/drive', label: 'Drive', icon: FolderKanban },
];

const settingsNavItems = [
  { href: '/manage/document', label: 'Manage Documents', icon: Settings },
  { href: '/manage/errors', label: 'Error Logs', icon: ShieldAlert },
]

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === dashboardItem.href}
                tooltip={dashboardItem.label}
                size="lg"
              >
                <Link href={dashboardItem.href}>
                  <dashboardItem.icon />
                  <span>{dashboardItem.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      <SidebarGroup>
        <SidebarGroupLabel>Root</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {rootNavItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname.startsWith(item.href)}
                  tooltip={item.label}
                  size="lg"
                >
                  <Link href={item.href}>
                    <item.icon />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      <SidebarGroup>
        <SidebarGroupLabel>Settings</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {settingsNavItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname.startsWith(item.href)}
                  tooltip={item.label}
                  size="lg"
                >
                  <Link href={item.href}>
                    <item.icon />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>
  );
}

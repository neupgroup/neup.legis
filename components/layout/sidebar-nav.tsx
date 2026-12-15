"use client";

import {
  SidebarMenuButton,
} from '@neup/components/ui/sidebar';
import { Home, Bot, FileText, Users, BookOpen, FilePlus, ShieldAlert, FolderKanban, Calendar, ShoppingBag, Briefcase, Gavel, Book, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const topNavItems = [
  { href: '/', label: 'Dashboard', icon: Home },
  { href: '/documents', label: 'Documents', icon: FileText },
  { href: '/timeline', label: 'Timeline', icon: Calendar },
  { href: '/templates', label: 'Templates', icon: FileText },
  { href: '/drive', label: 'Drive', icon: FolderKanban },
  { href: '/assist', label: 'Assist', icon: Bot },
];

const marketplaceNavItems = [
  { href: '/marketplace/documents', label: 'Documents', icon: FileText },
  { href: '/marketplace/lawyers', label: 'Lawyers', icon: Briefcase },
  { href: '/marketplace/filecase', label: 'File a Case', icon: FilePlus },
];

const knowledgeNavItems = [
  { href: '/knowledge/books', label: 'Books', icon: Book },
  { href: '/knowledge/cases', label: 'Cases', icon: Gavel },
];

const rootNavItems = [
  { href: '/root/errors', label: 'Error Logs', icon: ShieldAlert },
];

const accountNavItems = [
  { href: '/profile', label: 'Profile', icon: User },
  { href: '/switch', label: 'Switch Account', icon: Users },
];

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <div className="w-full overflow-y-auto">
      <section className="p-2">
        <div>
          <nav className="grid gap-1">
            {topNavItems.map((item) => (
              <div key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)}
                  tooltip={item.label}
                  size="lg"
                >
                  <Link href={item.href}>
                    <item.icon />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </div>
            ))}
          </nav>
        </div>
      </section>

      <section className="p-2">
        <h2 className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Marketplace</h2>
        <div>
          <nav className="grid gap-1">
            {marketplaceNavItems.map((item) => (
              <div key={item.href}>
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
              </div>
            ))}
          </nav>
        </div>
      </section>

      <section className="p-2">
        <h2 className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Knowledge Base</h2>
        <div>
          <nav className="grid gap-1">
            {knowledgeNavItems.map((item) => (
              <div key={item.href}>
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
              </div>
            ))}
          </nav>
        </div>
      </section>

      <section className="p-2">
        <h2 className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Root</h2>
        <div>
          <nav className="grid gap-1">
            {rootNavItems.map((item) => (
              <div key={item.href}>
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
              </div>
            ))}
          </nav>
        </div>
      </section>

      <section className="p-2">
        <h2 className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Account</h2>
        <div>
          <nav className="grid gap-1">
            {accountNavItems.map((item) => (
              <div key={item.href}>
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
              </div>
            ))}
          </nav>
        </div>
      </section>
    </div>
  );
}

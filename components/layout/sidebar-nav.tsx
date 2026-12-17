"use client";

import { Home, Bot, FileText, Users, BookOpen, FilePlus, ShieldAlert, FolderKanban, Calendar, ShoppingBag, Briefcase, Gavel, Book, User } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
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
  const [profile, setProfile] = useState<string | null>(null);
  useEffect(() => { setProfile(new URLSearchParams(window.location.search).get('profile')); }, [pathname]);
  const isActive = (href: string) => href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
  const withProfile = (href: string) => profile && href !== '/switch' ? `${href}?profile=${encodeURIComponent(profile)}` : href;
  const groups = [
    { links: topNavItems },
    { label: 'Marketplace', links: marketplaceNavItems },
    { label: 'Knowledge Base', links: knowledgeNavItems },
    { label: 'Root', links: rootNavItems },
    { label: 'Account', links: accountNavItems },
  ];

  return (
    <nav aria-label="Main navigation" className="space-y-1 py-4">
      {groups.map((group) => (
        <div key={group.label ?? 'primary'} className="space-y-1">
          {group.label && <p className="px-3 pt-4 text-xs font-semibold uppercase text-muted-foreground">{group.label}</p>}
          {group.links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={withProfile(href)}
              aria-current={isActive(href) ? 'page' : undefined}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted ${isActive(href) ? 'bg-primary/15 font-semibold text-primary' : ''}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}

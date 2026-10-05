'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  PlusCircle,
  Map,
  Calendar,
  FileText,
  Settings,
  ShieldCheck,
  Layers,
} from 'lucide-react';
import { SessionUser } from '@/lib/auth';

interface SidebarProps {
  user: SessionUser | null;
}

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  if (pathname === '/login') return null;

  const navGroups = [
    {
      group: 'MAIN DASHBOARD',
      items: [
        { label: 'Dashboard Overview', href: '/dashboard', icon: LayoutDashboard },
      ],
    },
    {
      group: 'INFRASTRUCTURE & SITES',
      items: [
        { label: 'Permanent Sites', href: '/sites', icon: Building2 },
        { label: 'Division Site Map', href: '/map', icon: Map },
        { label: 'Inspection Calendar', href: '/calendar', icon: Calendar },
      ],
    },
    {
      group: 'REPORTS & DOCUMENTS',
      items: [
        { label: 'PDF Audit Reports', href: '/reports', icon: FileText },
        { label: 'System Settings', href: '/settings', icon: Settings },
      ],
    },
  ];

  return (
    <aside className="hidden md:flex sticky top-16 z-30 flex-col w-[270px] h-[calc(100vh-4rem)] min-h-0 bg-white text-[#2A3547] border-r border-[#EAEFF4] shrink-0 overflow-hidden shadow-xs">
      {/* Sidebar Header Section */}
      <div className="p-4 mx-3 my-3 rounded-xl bg-[#ECF2FF] border border-[#5D87FF]/20">
        <div className="flex items-center gap-2 text-xs text-[#5D87FF] font-bold uppercase tracking-wider">
          <ShieldCheck className="h-4 w-4 text-[#5D87FF]" />
          <span>JAMNAGAR QC SUB-DIV</span>
        </div>
        <div className="text-[11px] text-[#5A6A85] mt-1 font-medium leading-tight">
          Narmada Water Resources Dept.
        </div>
      </div>

      {/* Grouped Navigation Links */}
      <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-1 space-y-4">
        {navGroups.map((group, idx) => (
          <div key={idx} className="space-y-1">
            <div className="px-3 text-[10px] font-bold text-[#7C8FAC] tracking-widest uppercase mb-1.5">
              {group.group}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-[#ECF2FF] text-[#5D87FF] shadow-2xs font-bold'
                      : 'text-[#2A3547] hover:bg-[#F4F7FB] hover:text-[#5D87FF]'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? 'text-[#5D87FF]' : 'text-[#5A6A85]'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Quick Add Button in Sidebar for Officers */}
      {user && (user.role === 'ADMIN' || user.role === 'OFFICER') && (
        <div className="p-3">
          <Link
            href="/sites/new"
            className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-[#5D87FF] text-white hover:bg-[#4570EA] text-xs font-bold shadow-xs transition-colors"
          >
            <PlusCircle className="h-4 w-4 text-white" />
            Create Site Record
          </Link>
        </div>
      )}

      {/* Core Domain Reminder Banner */}
      <div className="mx-3 mb-3 p-3 rounded-xl bg-[#E8F7FF] border border-[#49BEFF]/30 text-xs text-[#2A3547]">
        <div className="font-bold text-[#23afdb] flex items-center gap-1.5 mb-1">
          <Layers className="h-3.5 w-3.5 text-[#49BEFF]" /> SITE = PERMANENT RECORD
        </div>
        <p className="text-[11px] text-[#5A6A85] leading-relaxed">
          Site is created once. All future visit logs, photos, and defects stay connected permanently.
        </p>
      </div>

      {/* Officer Footer Badge */}
      {user && (
        <div className="p-3 border-t border-[#EAEFF4] bg-[#F8FAFC] text-xs flex items-center justify-between">
          <div>
            <div className="font-bold text-[#2A3547] truncate">{user.fullName}</div>
            <div className="text-[10px] text-[#5A6A85] truncate font-medium">{user.designation || user.role}</div>
          </div>
          <span className="h-2.5 w-2.5 rounded-full bg-[#13DEB9] ring-2 ring-white" />
        </div>
      )}
    </aside>
  );
}

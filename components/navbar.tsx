'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Building2,
  Bell,
  LogOut,
  Menu,
  X,
  FileText,
  Calendar as CalendarIcon,
  LayoutDashboard,
  Map,
  Settings,
  PlusCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { logoutAction } from '@/app/actions/auth';
import { SessionUser } from '@/lib/auth';

interface NavbarProps {
  user: SessionUser | null;
}

export function Navbar({ user }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const isLoginPage = pathname === '/login';
  if (isLoginPage) return null;

  return (
    <header className="sticky top-0 z-40 w-full shadow-xs bg-white">
      {/* Modernize Header Bar */}
      <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4 border-b border-[#EAEFF4]">
        {/* Brand & Logo */}
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="flex items-center gap-3 group">
            <div className="h-10 w-10 rounded-xl bg-[#5D87FF] text-white flex items-center justify-center font-bold shadow-md group-hover:bg-[#4570EA] transition-colors">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <div className="font-extrabold text-[#2A3547] text-lg leading-tight tracking-tight group-hover:text-[#5D87FF] transition-colors">
                MODERNIZE <span className="text-[#5D87FF] font-bold">QC</span>
              </div>
              <div className="text-[10px] text-[#5A6A85] font-semibold tracking-wider uppercase">
                Site Inspection & Quality Monitoring
              </div>
            </div>
          </Link>
        </div>

        {/* Header Action Controls */}
        <div className="flex items-center gap-3">
          {/* Quick Create Site Button */}
          {user && (user.role === 'ADMIN' || user.role === 'OFFICER') && (
            <Button asChild size="sm" className="hidden sm:inline-flex bg-[#5D87FF] hover:bg-[#4570EA] text-white font-semibold shadow-xs rounded-lg text-xs px-3.5">
              <Link href="/sites/new">
                <PlusCircle className="h-4 w-4 mr-1.5" />
                Create Site Record
              </Link>
            </Button>
          )}

          {/* Notifications Bell Popover */}
          <Popover>
            <PopoverTrigger>
              <div className="relative p-2 text-[#5A6A85] hover:text-[#5D87FF] hover:bg-[#ECF2FF] rounded-full transition-colors cursor-pointer">
                <Bell className="h-5 w-5" />
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#FA896B] ring-2 ring-white animate-pulse" />
              </div>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0 rounded-xl border-[#EAEFF4] shadow-xl" align="end">
              <div className="p-3.5 border-b border-[#EAEFF4] bg-[#F8FAFC] flex items-center justify-between rounded-t-xl">
                <div className="font-bold text-sm text-[#2A3547]">Division Notifications</div>
                <span className="text-[11px] bg-[#ECF2FF] text-[#5D87FF] px-2 py-0.5 rounded-full font-bold">3 Unread</span>
              </div>
              <div className="divide-y divide-[#EAEFF4] max-h-80 overflow-y-auto bg-white dark:bg-[#1C2536]">
                <div className="p-3.5 hover:bg-[#ECF2FF]/40 transition-colors cursor-pointer text-xs">
                  <div className="font-bold text-[#2A3547]">Re-inspection Due</div>
                  <div className="text-[#5A6A85] mt-0.5">Ruparel Dam Spillway mortar joint repair.</div>
                  <div className="text-[10px] text-[#7C8FAC] mt-1 font-medium">2 hours ago</div>
                </div>
                <div className="p-3.5 hover:bg-[#ECF2FF]/40 transition-colors cursor-pointer text-xs">
                  <div className="font-bold text-[#2A3547]">New Quality Defect Logged</div>
                  <div className="text-[#5A6A85] mt-0.5">Lalpur Canal Ch 8+400m joint sealant displacement.</div>
                  <div className="text-[10px] text-[#7C8FAC] mt-1 font-medium">Yesterday</div>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {/* User Profile Avatar Menu */}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger>
                <div className="flex items-center gap-2.5 p-1 pr-3 rounded-full hover:bg-[#F4F7FB] transition-colors cursor-pointer border border-[#EAEFF4]">
                  <div className="h-8 w-8 rounded-full bg-[#ECF2FF] text-[#5D87FF] flex items-center justify-center font-bold text-sm border border-[#5D87FF]/30">
                    {user.fullName.charAt(0)}
                  </div>
                  <div className="hidden lg:block text-left">
                    <div className="text-xs font-bold text-[#2A3547] leading-none">{user.fullName}</div>
                    <div className="text-[10px] text-[#5A6A85] mt-0.5 font-medium">{user.role} • {user.designation || 'Officer'}</div>
                  </div>
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-xl border-[#EAEFF4] p-1.5 shadow-xl">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="p-2">
                    <div className="font-bold text-[#2A3547]">{user.fullName}</div>
                    <div className="text-xs text-[#5A6A85] font-normal">{user.email}</div>
                    <div className="text-[10px] font-bold text-[#5D87FF] mt-1.5 bg-[#ECF2FF] px-2 py-0.5 rounded-full inline-block">
                      Role: {user.role}
                    </div>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator className="bg-[#EAEFF4]" />
                <DropdownMenuItem className="rounded-lg">
                  <Link href="/settings" className="flex items-center w-full text-xs font-semibold text-[#2A3547]">
                    <Settings className="h-4 w-4 mr-2 text-[#5D87FF]" /> Settings & Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-[#EAEFF4]" />
                <DropdownMenuItem onClick={() => logoutAction()} className="rounded-lg text-[#FA896B] focus:text-[#FA896B] focus:bg-[#FDEDE8] text-xs font-semibold">
                  <LogOut className="h-4 w-4 mr-2" /> Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild size="sm" className="bg-[#5D87FF] hover:bg-[#4570EA]">
              <Link href="/login">Login</Link>
            </Button>
          )}

          {/* Mobile Navigation Toggle Button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden text-[#2A3547]"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </Button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[#EAEFF4] bg-white px-4 pt-2 pb-4 space-y-1.5 shadow-xl">
          <Link
            href="/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#2A3547] hover:bg-[#ECF2FF] hover:text-[#5D87FF]"
          >
            <LayoutDashboard className="h-4 w-4 text-[#5D87FF]" /> Dashboard
          </Link>
          <Link
            href="/sites"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#2A3547] hover:bg-[#ECF2FF] hover:text-[#5D87FF]"
          >
            <Building2 className="h-4 w-4 text-[#5D87FF]" /> Permanent Sites Directory
          </Link>
          <Link
            href="/map"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#2A3547] hover:bg-[#ECF2FF] hover:text-[#5D87FF]"
          >
            <Map className="h-4 w-4 text-[#5D87FF]" /> Division Site Map
          </Link>
          <Link
            href="/calendar"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#2A3547] hover:bg-[#ECF2FF] hover:text-[#5D87FF]"
          >
            <CalendarIcon className="h-4 w-4 text-[#5D87FF]" /> Inspection Calendar
          </Link>
          <Link
            href="/reports"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#2A3547] hover:bg-[#ECF2FF] hover:text-[#5D87FF]"
          >
            <FileText className="h-4 w-4 text-[#5D87FF]" /> PDF Reports Archive
          </Link>
          <Link
            href="/laboratory"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#2A3547] hover:bg-[#ECF2FF] hover:text-[#5D87FF]"
          >
            <FileText className="h-4 w-4 text-[#5D87FF]" /> Material Testing Laboratory
          </Link>
          <Link
            href="/settings"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#2A3547] hover:bg-[#ECF2FF] hover:text-[#5D87FF]"
          >
            <Settings className="h-4 w-4 text-[#5D87FF]" /> Settings
          </Link>
        </div>
      )}
    </header>
  );
}

'use client';
import {
  BellIcon,
  ChevronDownIcon,
  CircleHelpIcon,
  LogOutIcon,
  MessageCircleIcon,
  SearchIcon,
  SettingsIcon,
  UserIcon,
  CalendarIcon,
  UsersIcon,
  SparklesIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function DashboardNavbar() {
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 w-full bg-white border-b border-slate-100 px-4 md:px-6 py-3">
      <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-4">
        {/* Left: Logo */}
        <div className="flex items-center gap-2 shrink-0">
          <Link href="/dashboard" className="flex items-center gap-1.5">
            <div className="w-9 h-9 bg-[#F65858] rounded-full flex items-center justify-center shadow-sm shadow-[#F65858]/20">
              <span className="text-white font-black text-xl leading-none -mt-0.5">
                m
              </span>
            </div>
            <span className="text-[#F65858] font-black text-2xl tracking-tighter hidden sm:block">
              meetup
            </span>
          </Link>
        </div>

        {/* Center: Search Bar */}
        <div className="hidden lg:flex flex-1 max-w-2xl items-center bg-white border border-slate-200 rounded-full h-11 px-1 shadow-sm">
          <div className="flex-[1.5] flex items-center px-4">
            <input
              type="text"
              placeholder="Search events..."
              className="w-full text-sm font-medium bg-transparent outline-none placeholder:text-slate-400"
            />
          </div>
          <div className="h-6 w-px bg-slate-200" />
          <div className="flex-1 flex items-center px-4">
            <input
              type="text"
              placeholder="Kathmandu, NP"
              className="w-full text-sm font-medium bg-transparent outline-none placeholder:text-slate-400"
            />
          </div>
          <button className="bg-[#212121] text-white p-2 rounded-full hover:bg-black transition-colors shrink-0">
            <SearchIcon size={18} strokeWidth={3} />
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1 sm:gap-3 md:gap-5">
          {/* Action Buttons */}
          <div className="hidden md:flex items-center gap-4">
            <div className="relative">
              <button className="px-4 py-2 text-sm font-bold text-[#1F2428] rounded-lg bg-[#E9E1FF]/50 hover:bg-[#E9E1FF] transition-colors">
                Start a new group
              </button>
              <span className="absolute -top-2.5 -right-1 px-1.5 py-0.5 bg-white border border-slate-100 shadow-sm rounded-md text-[9px] font-bold text-slate-800 whitespace-nowrap">
                30% off
              </span>
            </div>

            <div className="relative">
              <button className="px-5 py-2 text-sm font-bold text-[#1F2428] rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors">
                Try Pro
              </button>
              <span className="absolute -top-2.5 -right-1 px-1.5 py-0.5 bg-[#F65858] rounded-full text-[9px] font-bold text-white whitespace-nowrap">
                Free
              </span>
            </div>
          </div>

          <div className="h-6 w-px bg-slate-200 hidden sm:block" />

          {/* Icons */}
          <div className="flex items-center gap-1 sm:gap-4 text-slate-600">
            <button className="p-2 hover:bg-slate-50 rounded-full transition-colors relative">
              <MessageCircleIcon size={22} />
            </button>
            <button className="p-2 hover:bg-slate-50 rounded-full transition-colors relative">
              <BellIcon size={22} />
              <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-[#F65858] rounded-full border-2 border-white" />
            </button>
            <button className="p-2 hover:bg-slate-50 rounded-full transition-colors hidden sm:block">
              <CircleHelpIcon size={22} />
            </button>
          </div>

          {/* Profile Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center gap-1.5 p-1 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <div className="w-9 h-9 rounded-full bg-[#E9E1FF] border border-[#D7C7FF] flex items-center justify-center shadow-sm">
                <span className="text-[#6441FF] font-bold text-lg">S</span>
              </div>
              <ChevronDownIcon
                size={18}
                className={`text-slate-400 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {/* Dropdown Menu */}
            {isProfileOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsProfileOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-50 animate-in fade-in zoom-in duration-200">
                  <div className="p-2">
                    <button className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition-colors">
                      <CalendarIcon size={18} className="text-slate-400" />
                      <span>Your events</span>
                    </button>
                    <button className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition-colors">
                      <UsersIcon size={18} className="text-slate-400" />
                      <span>Your groups</span>
                    </button>
                    <button className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition-colors border-b border-slate-50 mb-1">
                      <UserIcon size={18} className="text-slate-400" />
                      <span>View profile</span>
                    </button>

                    <button className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition-colors">
                      <SettingsIcon size={18} className="text-slate-400" />
                      <span>Settings</span>
                    </button>
                    <button className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-rose-600 hover:bg-rose-50 rounded-xl transition-colors">
                      <LogOutIcon size={18} />
                      <span>Log out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

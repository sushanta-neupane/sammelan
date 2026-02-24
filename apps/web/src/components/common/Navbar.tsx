'use client';
import { MenuIcon, XIcon, SparklesIcon } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { navLinks } from '@/lib/data/navLinks';

export default function Navbar({
  isAuthenticated,
}: {
  isAuthenticated: boolean;
}) {
  const [openMobileMenu, setOpenMobileMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (openMobileMenu) {
      document.body.classList.add('max-md:overflow-hidden');
    } else {
      document.body.classList.remove('max-md:overflow-hidden');
    }
  }, [openMobileMenu]);

  return (
    <nav
      className={`fixed z-50 top-0 w-full transition-all duration-300 px-6 md:px-16 lg:px-24 xl:px-32 py-4 ${
        scrolled
          ? 'bg-white/80 backdrop-blur-lg border-b border-slate-200 py-3 shadow-sm'
          : 'bg-transparent border-b border-transparent'
      } ${openMobileMenu ? 'bg-white' : ''}`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center group-hover:rotate-6 transition-transform shadow-lg shadow-indigo-200">
            <SparklesIcon size={20} className="text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900 hidden sm:block">
            Evently<span className="text-indigo-600">OS</span>
          </span>
        </Link>

        <div className="hidden items-center md:gap-8 lg:gap-10 md:flex">
          {navLinks.map((link: { name: string; href: string }) => (
            <Link
              key={link.name}
              href={link.href}
              className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
            >
              {link.name}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-4">
          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs border border-indigo-200">
                U
              </div>
              <span className="hidden lg:block text-sm font-medium text-slate-700">
                Account
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <button className="hidden sm:block text-sm font-semibold text-slate-700 hover:text-indigo-600 transition-colors px-4 py-2">
                Log In
              </button>
              <button className="hidden sm:block bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-md shadow-indigo-200">
                Get Started
              </button>
            </div>
          )}

          <button
            onClick={() => setOpenMobileMenu(!openMobileMenu)}
            className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition"
          >
            {openMobileMenu ? <XIcon size={24} /> : <MenuIcon size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        className={`fixed inset-0 top-[72px] flex flex-col items-center gap-8 pt-20 text-lg font-bold bg-white md:hidden transition-all duration-300 ${
          openMobileMenu
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none -translate-y-4'
        }`}
      >
        {navLinks.map((link: { name: string; href: string }) => (
          <Link
            key={link.name}
            href={link.href}
            onClick={() => setOpenMobileMenu(false)}
            className="text-slate-800 hover:text-indigo-600"
          >
            {link.name}
          </Link>
        ))}
        <div className="mt-4 flex flex-col gap-4 w-full px-10">
          <button className="w-full py-4 rounded-2xl border border-slate-200 font-bold text-slate-800 hover:bg-slate-50 transition">
            Sign In
          </button>
          <button className="w-full py-4 rounded-2xl bg-indigo-600 text-white font-bold shadow-lg shadow-indigo-200 transition">
            Get Started
          </button>
        </div>
      </div>
    </nav>
  );
}

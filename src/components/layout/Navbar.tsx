'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AuthModal } from '@/components/auth/AuthModal';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/lib/auth';

export const DEMO_HREF = `mailto:rivernova.ai@gmail.com?subject=${encodeURIComponent('Rivernova institutional pilot')}`;

const NAV_LINKS = [
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'For Institutions', href: '/#institutions' },
  { label: 'Pricing', href: '/pricing' },
];

// Display is set per button (inline-flex / hidden) so breakpoint classes never fight a base display.
const btnBase =
  'items-center justify-center gap-1.5 h-9 px-3.5 rounded-[10px] text-[14px] font-medium whitespace-nowrap transition-[background-color,transform] duration-150 active:scale-[0.985] outline-none focus-visible:ring-2 focus-visible:ring-[#8C2D35]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5EDE5] [-webkit-tap-highlight-color:transparent]';

export const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const solid = scrolled || menuOpen;
  const openStudent = () => {
    setMenuOpen(false);
    setAuthModalOpen(true);
  };

  return (
    <>
      <nav
        className="fixed top-0 left-0 right-0 z-50 transition-[background-color,box-shadow] duration-300"
        style={{
          background: solid ? 'rgba(245,237,229,0.92)' : 'rgba(245,237,229,0)',
          backdropFilter: solid ? 'blur(16px) saturate(160%)' : 'none',
          WebkitBackdropFilter: solid ? 'blur(16px) saturate(160%)' : 'none',
          boxShadow: solid ? '0 1px 0 rgba(28,10,12,0.1)' : '0 1px 0 rgba(28,10,12,0)',
        }}
      >
        <div className="max-w-[1240px] mx-auto h-16 px-4 sm:px-5 md:px-8 grid grid-cols-[1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 justify-self-start min-w-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#8C2D35]/40">
            <svg viewBox="0 0 100 100" className="w-7 h-7 flex-shrink-0" aria-hidden="true">
              <polygon points="31.4,5 68.6,5 95,31.4 95,68.6 68.6,95 31.4,95 5,68.6 5,31.4" fill="#8C2D35" />
              <text x="50" y="71" fontSize="58" fontFamily="Georgia, 'Times New Roman', serif" fill="#F5EDE5" textAnchor="middle" fontWeight="bold">R</text>
            </svg>
            <span className="text-[17px] font-semibold tracking-tight" style={{ color: '#1C0A0C' }}>Rivernova</span>
          </Link>

          <div className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map(link => (
              <Link
                key={link.label}
                href={link.href}
                className="px-3 py-2 rounded-lg text-[14px] font-medium text-[#1C0A0C]/75 transition-colors duration-150 hover:text-[#1C0A0C] hover:bg-[#1C0A0C]/[0.05]"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2 justify-self-end">
            {user ? (
              <Link href="/dashboard" className={`${btnBase} hidden md:inline-flex text-[#1C0A0C] bg-transparent hover:bg-[#1C0A0C]/[0.06]`}>
                Student Portal
              </Link>
            ) : (
              <button
                type="button"
                onClick={openStudent}
                className={`${btnBase} hidden md:inline-flex text-[#1C0A0C] bg-transparent hover:bg-[#1C0A0C]/[0.06]`}
                style={{ boxShadow: 'inset 0 0 0 1px rgba(28,10,12,0.16)' }}
              >
                Student Portal <span className="text-[#1C0A0C]/55">(Free)</span>
              </button>
            )}
            <a href={DEMO_HREF} className={`${btnBase} inline-flex group bg-[#8C2D35] text-[#F5EDE5] hover:bg-[#6E222A]`}>
              <span className="hidden sm:inline">Book Institutional Pilot</span>
              <span className="sm:hidden">Book Pilot</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.75} />
            </a>
            <button
              type="button"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen(o => !o)}
              className="lg:hidden relative w-9 h-9 rounded-[10px] text-[#1C0A0C] hover:bg-[#1C0A0C]/[0.06] outline-none focus-visible:ring-2 focus-visible:ring-[#8C2D35]/40 [-webkit-tap-highlight-color:transparent]"
            >
              {/* Two bars that cross into an X */}
              <span
                aria-hidden
                className="absolute left-[10px] right-[10px] h-[1.5px] bg-current rounded-full transition-transform duration-300 motion-reduce:transition-none"
                style={{ top: '50%', transform: menuOpen ? 'translateY(-50%) rotate(45deg)' : 'translateY(-4px)' }}
              />
              <span
                aria-hidden
                className="absolute left-[10px] right-[10px] h-[1.5px] bg-current rounded-full transition-transform duration-300 motion-reduce:transition-none"
                style={{ top: '50%', transform: menuOpen ? 'translateY(-50%) rotate(-45deg)' : 'translateY(3px)' }}
              />
            </button>
          </div>
        </div>

        <div
          id="mobile-menu"
          inert={!menuOpen}
          className="lg:hidden grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none"
          style={{ gridTemplateRows: menuOpen ? '1fr' : '0fr' }}
        >
          <div className="overflow-hidden">
            <div className="px-4 sm:px-5 md:px-8 pb-5 pt-1 flex flex-col">
              {NAV_LINKS.map(link => (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="py-3 text-[17px] font-medium text-[#1C0A0C] border-b border-[#1C0A0C]/10"
                >
                  {link.label}
                </Link>
              ))}
              {user ? (
                <Link
                  href="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className="py-3 text-[17px] font-medium text-[#1C0A0C] border-b border-[#1C0A0C]/10"
                >
                  Student Portal
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={openStudent}
                  className="py-3 text-left text-[17px] font-medium text-[#1C0A0C] border-b border-[#1C0A0C]/10"
                >
                  Student Portal <span className="text-[#1C0A0C]/55">(Free)</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>

      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
    </>
  );
};
export default Navbar;

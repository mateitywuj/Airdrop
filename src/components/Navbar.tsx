import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, Menu, User, Wallet, X } from 'lucide-react';
import { useAuth } from './FirebaseProvider';
import { ASSET_PATHS } from '../config/contracts';
import { shortenAddress } from '../utils/wardLogic';
import type { AppView, WalletSession } from '../types';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  wallet: WalletSession | null;
  onOpenWallet: () => void;
  unreadCount: number;
}

export function Navbar({
  activeView,
  onNavigate,
  wallet,
  onOpenWallet,
  unreadCount,
}: NavbarProps) {
  const { user, isAdmin, signInWithGoogle, signOutUser } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'explore', label: 'Explore' },
    { id: 'calendar', label: 'Calendar' },
    { id: 'shield', label: 'Shield' },
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'membership', label: 'Membership' },
  ];

  const handleNav = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#09090b]/84 backdrop-blur-xl shadow-[0_1px_0_rgba(212,175,55,0.08)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="inline-flex items-center gap-3 cursor-pointer group shrink-0"
          aria-label="WARD home"
        >
          <span className="relative w-8 h-8 rounded-full overflow-hidden border border-[#d4af37]/50 bg-[#111114] shadow-[0_0_20px_-6px_rgba(212,175,55,0.55)] ring-1 ring-white/5 shrink-0">
            <img
              src={ASSET_PATHS.medallion}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-110 transition-transform duration-500 group-hover:scale-125"
            />
          </span>
          <span className="font-display text-lg font-bold tracking-[0.22em] text-[#f4f4f5] group-hover:text-[#e6c968] transition-colors">
            WARD
          </span>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const active =
              activeView === item.id ||
              (item.id === 'explore' && activeView === 'campaign') ||
              (item.id === 'dashboard' && activeView === 'drops');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative px-3.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active ? 'text-[#f4f4f5]' : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="ward-nav-active"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-[#17171c] border border-[#d4af37]/30 shadow-[inset_0_1px_0_rgba(230,201,104,0.12)]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {item.label}
                  {item.id === 'dashboard' && unreadCount > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37]" />
                  )}
                </span>
              </button>
            );
          })}
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className={`relative px-3.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                activeView === 'admin'
                  ? 'text-[#e6c968] bg-[#d4af37]/18 border border-[#d4af37]/45'
                  : 'text-[#e6c968]/85 hover:text-white'
              }`}
            >
              Admin
            </button>
          )}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          {user ? (
            <div className="hidden sm:flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#111114] px-2.5 py-1.5">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover"
                />
              ) : (
                <User className="w-4 h-4 text-[#a1a1aa]" />
              )}
              <span className="text-xs text-[#f4f4f5] max-w-[96px] truncate">
                {user.displayName?.split(' ')[0] || 'Account'}
              </span>
              <button
                type="button"
                onClick={() => signOutUser()}
                className="text-[#a1a1aa] hover:text-white cursor-pointer"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/[0.08] bg-[#111114] hover:border-[#d4af37]/50 text-xs font-medium text-[#f4f4f5] transition-colors cursor-pointer"
            >
              <User className="w-3.5 h-3.5 text-[#a1a1aa]" />
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={onOpenWallet}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              wallet
                ? 'border border-[#d4af37]/45 bg-[#17171c] text-[#f4f4f5] hover:border-[#d4af37]'
                : 'ward-gold-btn'
            }`}
          >
            <Wallet className="w-4 h-4 shrink-0" />
            <span className={wallet ? 'font-mono-tabular' : ''}>
              {wallet ? shortenAddress(wallet.address) : 'Connect Wallet'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg border border-white/[0.08] bg-[#111114] text-[#f4f4f5] cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden border-t border-white/[0.08] bg-[#0e0e11] overflow-hidden"
            aria-label="Mobile navigation"
          >
            <div className="px-4 py-4 space-y-1.5">
              <button
                type="button"
                onClick={() => handleNav('overview')}
                className={`w-full text-left px-4 py-3 min-h-[48px] rounded-xl text-sm font-medium transition-colors ${
                  activeView === 'overview'
                    ? 'bg-[#17171c] text-[#f3dc92] border border-[#d4af37]/35'
                    : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
                }`}
              >
                Home
              </button>
              {navItems.map((item) => {
                const active =
                  activeView === item.id ||
                  (item.id === 'explore' && activeView === 'campaign') ||
                  (item.id === 'dashboard' && activeView === 'drops');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full text-left px-4 py-3 min-h-[48px] rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#17171c] text-[#f3dc92] border border-[#d4af37]/35'
                        : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleNav('admin')}
                  className="w-full text-left px-4 py-3 min-h-[48px] rounded-xl text-sm font-medium text-[#e6c968]"
                >
                  Admin Console
                </button>
              )}
              <div className="pt-3 mt-2 border-t border-white/[0.08]">
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      signOutUser();
                      setMobileOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-4 py-3 min-h-[48px] rounded-xl text-sm text-[#a1a1aa] bg-[#111114] border border-white/[0.08]"
                  >
                    <span className="truncate pr-2">Signed in: {user.email}</span>
                    <LogOut className="w-4 h-4 shrink-0" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      signInWithGoogle();
                      setMobileOpen(false);
                    }}
                    className="w-full px-4 py-3 min-h-[48px] rounded-xl text-sm font-medium text-[#f4f4f5] bg-[#17171c] border border-[#d4af37]/35"
                  >
                    Sign in with Google
                  </button>
                )}
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

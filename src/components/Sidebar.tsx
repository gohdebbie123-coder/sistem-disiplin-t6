/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LogOut, Sun, Moon, LayoutDashboard, Search, Shield, GraduationCap, ShieldAlert, AlignJustify, X, BookOpen, RefreshCw } from 'lucide-react';
import { Role } from '../types';

interface SidebarProps {
  currentRole: Role | null;
  currentUser: string | null;
  onLogout: () => void;
  activeView: string;
  setActiveView: (view: string) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
  preselectedRole?: Role | null;
  setPreselectedRole?: (role: Role | null) => void;
  isSyncing?: boolean;
  onPullFromSheets?: () => Promise<void>;
  gasUrlConfigured?: boolean;
}

export default function Sidebar({
  currentRole,
  currentUser,
  onLogout,
  activeView,
  setActiveView,
  isDarkMode,
  onToggleDarkMode,
  isSidebarOpen,
  setIsSidebarOpen,
  preselectedRole,
  setPreselectedRole,
  isSyncing = false,
  onPullFromSheets,
  gasUrlConfigured = false
}: SidebarProps) {
  
  const handleNavClick = (view: string) => {
    setActiveView(view);
    setIsSidebarOpen(false); // Close drawer on mobile
  };

  const handleNavLoginClick = (role: Role) => {
    if (setPreselectedRole) {
      setPreselectedRole(role);
    }
    setActiveView('login');
    setIsSidebarOpen(false);
  };

  return (
    <>
      {/* Sticky top header bar for ALL views */}
      <div className="sticky top-0 bg-gradient-to-r from-indigo-900 via-indigo-950 to-teal-950 text-white flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-teal-500/20 shrink-0 w-full z-30 shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="bg-white/10 p-2 border border-white/10 rounded-xl text-teal-300 shadow-xs flex items-center justify-center">
            <GraduationCap className="h-5.5 w-5.5" />
          </div>
          <div>
            <span className="text-xs sm:text-sm font-black leading-tight font-sans tracking-widest uppercase block text-white">STPM Attendance</span>
            <span className="text-[9px] font-bold text-teal-300/80 uppercase tracking-widest leading-none font-mono">PORTAL TINGKATAN 6</span>
          </div>
        </div>
        
        <div className="flex items-center gap-2.5">
          {/* Quick status role badge inside mobile header */}
          {currentRole ? (
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex flex-col items-end text-right select-none">
                <span className="text-[9px] text-teal-300/70 font-mono font-bold uppercase tracking-wider">PENGGUNA AKTIF</span>
                <span className="text-[11px] font-black leading-tight text-white/90">{currentUser || currentRole}</span>
              </div>
              <span className="text-[9px] font-black bg-teal-500 text-teal-950 px-2.5 py-1 rounded font-mono uppercase border border-teal-400/20 shadow-xs">
                {currentRole === 'Ketua Kelas / Pengawas' ? 'KK/Pgt' : currentRole}
              </span>
            </div>
          ) : (
            <div className="hidden sm:flex flex-col items-end text-right select-none mr-1">
              <span className="text-[9px] text-teal-300/60 font-mono font-bold uppercase tracking-wider leading-none">STATUS</span>
              <span className="text-[11px] font-black leading-tight text-teal-200 mt-0.5">Paparan Awam</span>
            </div>
          )}

          {/* Cloud Sync button */}
          {gasUrlConfigured && (
            <button
              id="header-cloud-sync-btn"
              onClick={onPullFromSheets}
              disabled={isSyncing}
              className={`p-2 hover:bg-white/10 rounded-xl text-slate-100 transition-all active:scale-95 cursor-pointer flex items-center justify-center border border-white/5 bg-white/5 shadow-xs relative ${
                isSyncing ? 'opacity-40 select-none' : ''
              }`}
              title="Ambil Data Terbaharu dari Google Sheets (Live)"
            >
              <RefreshCw className={`h-4.5 w-4.5 text-teal-300 ${isSyncing ? 'animate-spin text-amber-300' : ''}`} />
              <span className="absolute -top-1 -right-1 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            </button>
          )}

          {/* Dark Mode toggle */}
          <button
            id="mobile-theme-toggle"
            onClick={onToggleDarkMode}
            className="p-2 hover:bg-white/10 rounded-xl text-slate-100 transition-all active:scale-95 cursor-pointer flex items-center justify-center border border-white/5 bg-white/5 shadow-xs"
            title="Tukar Tema"
          >
            {isDarkMode ? <Sun className="h-4.5 w-4.5 text-amber-300" /> : <Moon className="h-4.5 w-4.5 text-teal-350" />}
          </button>
          
          {/* Menu button */}
          <button
            id="mobile-drawer-toggle"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-white/10 rounded-xl text-slate-100 transition-all active:scale-95 cursor-pointer flex items-center justify-center border border-white/5 bg-white/5 shadow-xs bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/20"
            title="Buka Menu Navigasi"
          >
            {isSidebarOpen ? <X className="h-4.5 w-4.5 text-teal-300" /> : <AlignJustify className="h-4.5 w-4.5 text-emerald-400" />}
          </button>
        </div>
      </div>

      {/* Drawer backdrop overlay for mobile/tablet/desktop */}
      {isSidebarOpen && (
        <div
          id="mobile-drawer-overlay"
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 animate-fade-in"
        />
      )}

      {/* Sidebar navigation drawer */}
      <aside
        id="side-drawer"
        className={`fixed inset-y-0 left-0 transform transition-transform duration-300 ease-out bg-gradient-to-b from-indigo-950 via-slate-900 to-indigo-950 text-white w-72 p-6 z-55 flex flex-col justify-between h-full overflow-y-auto border-r border-teal-500/10 shadow-2xl shrink-0 ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-6">
          
          {/* Top Logo and Title */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/10 border border-white/10 text-teal-300 rounded-2xl flex items-center justify-center shadow-xs">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-sm font-extrabold tracking-wider leading-none text-white">STPM PORTAL</h1>
                <p className="text-[9px] text-teal-300 font-bold uppercase mt-1">Attendance & Disiplin</p>
              </div>
            </div>

            {/* Close drawer button for mobile/tablet/desktop */}
            <button
              id="close-drawer-btn"
              onClick={() => setIsSidebarOpen(false)}
              className="hover:opacity-75 p-1 rounded-lg hover:bg-white/10"
            >
              <X className="h-5 w-5 text-slate-300" />
            </button>
          </div>

          {/* User Logged-in Profile Tag */}
          {currentRole && (
            <div className="bg-white/10 p-4 border border-white/10 rounded-2xl">
              <p className="text-[10px] font-bold text-teal-300 uppercase tracking-widest leading-none mb-1">PENGGUNA AKTIF</p>
              <h4 className="text-xs font-bold truncate leading-snug">{currentUser || currentRole}</h4>
              <span className="inline-block mt-2 px-2 py-0.5 rounded-md text-[9px] font-bold uppercase font-mono bg-teal-400/20 text-teal-200 border border-teal-400/25">
                {currentRole}
              </span>
            </div>
          )}

          {/* Nav List */}
          <nav className="space-y-1.5 pt-4">
            <button
              id="nav-btn-dashboard"
              onClick={() => handleNavClick('dashboard')}
              className={`w-full text-left py-2.5 px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-3 relative border-l-4 ${
                activeView === 'dashboard'
                  ? 'bg-white/15 text-teal-300 border-teal-400 font-bold shadow-xs'
                  : 'text-indigo-100 border-transparent hover:bg-white/10 hover:text-white'
              }`}
            >
              <LayoutDashboard className="h-4 w-4 text-teal-300" />
              Dashboard Utama
            </button>

            {!currentRole ? (
              <div className="pt-2.5 space-y-2 border-t border-white/5">
                <div className="px-4 text-[9px] font-black text-teal-300/80 uppercase tracking-widest leading-none mb-1 select-none">
                  Pilihlah Peranan Anda
                </div>
                
                {/* 1. Ketua Kelas / Pengawas */}
                <button
                  id="side-login-kk"
                  onClick={() => handleNavLoginClick('Ketua Kelas / Pengawas')}
                  className={`w-full text-left py-2.5 px-4 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-3 relative border-l-4 ${
                    activeView === 'login' && preselectedRole === 'Ketua Kelas / Pengawas'
                      ? 'bg-blue-500/10 text-blue-300 border-blue-400 font-bold shadow-xs'
                      : 'text-indigo-100 border-transparent hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <GraduationCap className={`h-4.5 w-4.5 ${activeView === 'login' && preselectedRole === 'Ketua Kelas / Pengawas' ? 'text-blue-300' : 'text-teal-450'}`} />
                  <div className="flex flex-col">
                    <span className="font-extrabold leading-none">Ketua Kelas / Pengawas</span>
                    <span className="text-[9px] opacity-70 mt-0.5 font-mono">Akses Pelajar</span>
                  </div>
                </button>

                {/* 2. Guru */}
                <button
                  id="side-login-guru"
                  onClick={() => handleNavLoginClick('Guru')}
                  className={`w-full text-left py-2.5 px-4 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-3 relative border-l-4 ${
                    activeView === 'login' && preselectedRole === 'Guru'
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-400 font-bold shadow-xs'
                      : 'text-indigo-100 border-transparent hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <BookOpen className={`h-4.5 w-4.5 ${activeView === 'login' && preselectedRole === 'Guru' ? 'text-emerald-300' : 'text-teal-400'}`} />
                  <div className="flex flex-col">
                    <span className="font-extrabold leading-none">Guru Tingkatan 6</span>
                    <span className="text-[9px] opacity-70 mt-0.5 font-mono">Akses Pensyarah</span>
                  </div>
                </button>

                {/* 3. Admin */}
                <button
                  id="side-login-admin"
                  onClick={() => handleNavLoginClick('Admin')}
                  className={`w-full text-left py-2.5 px-4 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-3 relative border-l-4 ${
                    activeView === 'login' && preselectedRole === 'Admin'
                      ? 'bg-indigo-500/10 text-indigo-300 border-indigo-400 font-bold shadow-xs'
                      : 'text-indigo-100 border-transparent hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Shield className={`h-4.5 w-4.5 ${activeView === 'login' && preselectedRole === 'Admin' ? 'text-indigo-300' : 'text-teal-400'}`} />
                  <div className="flex flex-col">
                    <span className="font-extrabold leading-none">Urus Setia (Admin)</span>
                    <span className="text-[9px] opacity-70 mt-0.5 font-mono">Sistem Admin</span>
                  </div>
                </button>
              </div>
            ) : (
              <>
                {currentRole === 'Ketua Kelas / Pengawas' && (
                  <button
                    id="nav-btn-monitor"
                    onClick={() => handleNavClick('ketua-kelas')}
                    className={`w-full text-left py-2.5 px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-3 relative border-l-4 ${
                      activeView === 'ketua-kelas'
                        ? 'bg-white/15 text-teal-300 border-teal-400 font-bold shadow-xs'
                        : 'text-indigo-100 border-transparent hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <ShieldAlert className="h-4 w-4 text-teal-300" />
                    Perekodan Kehadiran
                  </button>
                )}

                {currentRole === 'Guru' && (
                  <button
                    id="nav-btn-guru"
                    onClick={() => handleNavClick('guru')}
                    className={`w-full text-left py-2.5 px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-3 relative border-l-4 ${
                      activeView === 'guru'
                        ? 'bg-white/15 text-teal-300 border-teal-400 font-bold shadow-xs'
                        : 'text-indigo-100 border-transparent hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Search className="h-4 w-4 text-teal-300" />
                    Daftar & Penuras (Guru)
                  </button>
                )}

                {currentRole === 'Admin' && (
                  <button
                    id="nav-btn-admin"
                    onClick={() => handleNavClick('admin')}
                    className={`w-full text-left py-2.5 px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-3 relative border-l-4 ${
                      activeView === 'admin'
                        ? 'bg-white/15 text-teal-300 border-teal-400 font-bold shadow-xs'
                        : 'text-indigo-100 border-transparent hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Shield className="h-4 w-4 text-teal-300" />
                    Urus Setia (Admin)
                  </button>
                )}
              </>
            )}
          </nav>
        </div>

        {/* Bottom Panel: Logout / Dark Mode Selector */}
        <div className="space-y-4 pt-6 border-t border-indigo-850">
          
          {/* Light/Dark mode toggler for Desktop */}
          <button
            id="desktop-theme-toggle"
            onClick={onToggleDarkMode}
            className="w-full flex items-center justify-between text-left py-2 px-3 border border-white/10 rounded-xl text-xs text-indigo-200 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <span className="font-semibold select-none">Tukar Tema</span>
            {isDarkMode ? (
              <div className="flex items-center gap-1.5 text-amber-300 font-bold">
                <Sun className="h-4 w-4" />
                <span className="text-[10px]">Cerah</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-teal-300 font-bold">
                <Moon className="h-4 w-4" />
                <span className="text-[10px]">Gelap</span>
              </div>
            )}
          </button>

          {/* Authentication Action Trigger button */}
          {currentRole ? (
            <button
              id="logout-btn"
              onClick={onLogout}
              className="w-full flex items-center gap-3 text-left py-3 px-4 rounded-xl text-xs font-bold text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <LogOut className="h-4.5 w-4.5" />
              Log Keluar Portal
            </button>
          ) : (
            <button
              id="login-view-btn"
              onClick={() => handleNavClick('login')}
              className={`w-full flex items-center gap-3 text-left py-3 px-4 rounded-xl text-xs font-bold transition-all border-l-4 cursor-pointer ${
                activeView === 'login'
                  ? 'bg-white/15 text-teal-300 border-teal-400 shadow-xs font-bold'
                  : 'text-indigo-105 border-transparent hover:bg-white/10 hover:text-white'
              }`}
            >
              <LogOut className="h-4.5 w-4.5 rotate-180 text-teal-300" />
              Log Masuk Portal
            </button>
          )}

          <p className="text-[9px] text-teal-400 font-mono text-center select-none pt-2 uppercase">
            STPM v1.0.0 &bull; MoE Malaysia
          </p>
        </div>
      </aside>
    </>
  );
}

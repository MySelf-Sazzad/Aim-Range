import React, { useState } from 'react';
import { Navbar } from '../components/Navbar/Navbar.jsx';
import { Sidebar } from '../components/Sidebar/Sidebar.jsx';

export function AppLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-void">
      <Navbar onToggleMobileNav={() => setMobileOpen((value) => !value)} />
      <div className="mx-auto flex w-full max-w-[1500px] flex-1">
        <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
        <div className="app-canvas flex min-w-0 flex-1 flex-col">
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-4 sm:px-6 lg:px-8">
            <div className="mono flex items-center gap-3 text-[9px] uppercase tracking-[0.12em] text-faint">
              <span>AIMRANGE © 2026</span>
              <span className="hidden h-3 w-px bg-line sm:block" />
              <span className="hidden sm:inline">Browser-native training system</span>
            </div>
            <div className="mono text-[9px] uppercase tracking-[0.12em] text-faint">
              Fan-made · Not affiliated with Riot Games
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}

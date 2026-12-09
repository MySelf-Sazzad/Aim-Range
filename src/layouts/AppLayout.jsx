import React, { useState } from 'react';
import { Navbar } from '../components/Navbar/Navbar.jsx';
import { Sidebar } from '../components/Sidebar/Sidebar.jsx';

export function AppLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#090b0f] tactical-grid">
      <Navbar onToggleMobileNav={() => setMobileOpen((v) => !v)} />
      <div className="flex flex-1 mx-auto w-full max-w-[1600px]">
        <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

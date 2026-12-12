import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext.jsx';
import { LandingPage } from './pages/Home/LandingPage.jsx';
import { DashboardPage } from './pages/Dashboard/DashboardPage.jsx';
import { TrainingSelectPage } from './pages/Training/TrainingSelectPage.jsx';
import { TrainingArenaPage } from './pages/Training/TrainingArenaPage.jsx';
import { WeaponsPage } from './pages/Weapons/WeaponsPage.jsx';
import { CrosshairPage } from './pages/Settings/CrosshairPage.jsx';
import { SensitivityPage } from './pages/Settings/SensitivityPage.jsx';
import { SettingsPage } from './pages/Settings/SettingsPage.jsx';
import { StatisticsPage } from './pages/Statistics/StatisticsPage.jsx';
import { HistoryPage } from './pages/Statistics/HistoryPage.jsx';
import { LeaderboardPage } from './pages/Leaderboard/LeaderboardPage.jsx';
import { ProfilePage } from './pages/Profile/ProfilePage.jsx';
import { AuthPage } from './pages/Auth/AuthPage.jsx';
import { AdminPage } from './pages/Admin/AdminPage.jsx';
import { pingVisitorActivity } from './services/analytics.js';

function VisitorActivityTracker() {
  const location = useLocation();

  useEffect(() => {
    if (location.pathname.startsWith('/admin')) return undefined;
    // The arena page owns its own presence/play-state reporting; counting a
    // route visit here would log a drill before the player ever starts one.
    const isArena = location.pathname === '/arena';

    pingVisitorActivity({
      page: location.pathname,
      isPlaying: false,
      eventType: 'visit',
    });

    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible' || isArena) return;
      pingVisitorActivity({
        page: location.pathname,
        isPlaying: false,
        eventType: 'heartbeat',
      });
    }, 30_000);

    return () => clearInterval(timer);
  }, [location.pathname]);

  return null;
}

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <VisitorActivityTracker />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/training" element={<TrainingSelectPage />} />
          <Route path="/arena" element={<TrainingArenaPage />} />
          <Route path="/weapons" element={<WeaponsPage />} />
          <Route path="/crosshair" element={<CrosshairPage />} />
          <Route path="/sensitivity" element={<SensitivityPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/statistics" element={<StatisticsPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;

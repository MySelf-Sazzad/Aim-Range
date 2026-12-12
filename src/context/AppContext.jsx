import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { DEFAULT_SENSITIVITY_SETTINGS } from '../game/systems/SensitivitySystem.js';
import {
  CROSSHAIR_PRESETS,
  DEFAULT_CROSSHAIR,
  VALORANT_CUSTOM_PRESETS,
  VALORANT_PRO_CYAN_1422,
  sanitizeCrosshairConfig,
} from '../game/systems/CrosshairSystem.js';
import { AudioManager, DEFAULT_AUDIO_SETTINGS } from '../game/systems/AudioManager.js';
import { apiRequest, getStoredToken, setStoredToken } from '../services/api.js';
import { fetchCurrentUser, logoutUser } from '../services/auth.js';

const STORAGE_KEYS = {
  SENSITIVITY: 'aimforge_sensitivity',
  CROSSHAIRS: 'aimforge_crosshairs',
  ACTIVE_CROSSHAIR: 'aimforge_active_crosshair',
  AUDIO: 'aimforge_audio',
  GRAPHICS: 'aimforge_graphics',
  GAMEPLAY: 'aimforge_gameplay',
  GUEST_HISTORY: 'aimforge_guest_history',
};

const DEFAULT_GRAPHICS = {
  quality: 'high',
  resolutionScale: 1.0,
  showFps: true,
  vsyncNote: true,
};

const DEFAULT_GAMEPLAY = {
  defaultWeapon: 'vandal',
  defaultMode: 'static',
  defaultDuration: 60,
  defaultDifficulty: 'normal',
  minimalHud: false,
  enemyOutlineColor: 'red',
  arenaTheme: 'aimlab-studio',
  requireReload: true,
  targetDistanceMode: 'dynamic',
  targetDistanceMeters: 18,
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(getStoredToken()));

  const [sensitivity, setSensitivity] = useState(() => ({
    ...DEFAULT_SENSITIVITY_SETTINGS,
    ...readStorage(STORAGE_KEYS.SENSITIVITY, {}),
  }));

  const [crosshairProfiles, setCrosshairProfiles] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.CROSSHAIRS, null);
    if (Array.isArray(saved) && saved.length > 0) {
      const required = [VALORANT_PRO_CYAN_1422, ...VALORANT_CUSTOM_PRESETS];
      const missing = required.filter((req) => !saved.some((p) => p.id === req.id));
      if (missing.length > 0) {
        const hadCyan = saved.some((p) => p.id === VALORANT_PRO_CYAN_1422.id);
        const merged = [...saved, ...missing];
        localStorage.setItem(STORAGE_KEYS.CROSSHAIRS, JSON.stringify(merged));
        if (!hadCyan) {
          localStorage.setItem(STORAGE_KEYS.ACTIVE_CROSSHAIR, JSON.stringify(VALORANT_PRO_CYAN_1422.id));
        }
        return merged;
      }
      return saved;
    }
    return CROSSHAIR_PRESETS;
  });

  const [activeCrosshairId, setActiveCrosshairId] = useState(() =>
    readStorage(STORAGE_KEYS.ACTIVE_CROSSHAIR, VALORANT_PRO_CYAN_1422.id)
  );

  const [audio, setAudio] = useState(() => ({
    ...DEFAULT_AUDIO_SETTINGS,
    ...readStorage(STORAGE_KEYS.AUDIO, {}),
  }));

  const [graphics, setGraphics] = useState(() => ({
    ...DEFAULT_GRAPHICS,
    ...readStorage(STORAGE_KEYS.GRAPHICS, {}),
  }));

  const [gameplay, setGameplay] = useState(() => ({
    ...DEFAULT_GAMEPLAY,
    ...readStorage(STORAGE_KEYS.GAMEPLAY, {}),
  }));

  const [sessions, setSessions] = useState(() =>
    readStorage(STORAGE_KEYS.GUEST_HISTORY, [])
  );

  const activeCrosshair =
    crosshairProfiles.find((p) => p.id === activeCrosshairId) ||
    crosshairProfiles[0] ||
    DEFAULT_CROSSHAIR;

  // Keep the latest user available to stable callbacks (engine event handlers can
  // outlive the auth bootstrap and would otherwise capture a null user).
  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Keep AudioManager synced
  useEffect(() => {
    AudioManager.setSettings(audio);
  }, [audio]);

  const syncFromServer = useCallback(async () => {
    try {
      const [settingsData, historyData] = await Promise.all([
        apiRequest('/settings'),
        apiRequest('/training/history?limit=100'),
      ]);

      if (settingsData?.settings) {
        if (settingsData.settings.sensitivity && Object.keys(settingsData.settings.sensitivity).length > 0) {
          setSensitivity((prev) => ({ ...prev, ...settingsData.settings.sensitivity }));
        }
        if (settingsData.settings.audio && Object.keys(settingsData.settings.audio).length > 0) {
          setAudio((prev) => ({ ...prev, ...settingsData.settings.audio }));
        }
        if (settingsData.settings.graphics && Object.keys(settingsData.settings.graphics).length > 0) {
          setGraphics((prev) => ({ ...prev, ...settingsData.settings.graphics }));
        }
        if (settingsData.settings.gameplay && Object.keys(settingsData.settings.gameplay).length > 0) {
          setGameplay((prev) => ({ ...prev, ...settingsData.settings.gameplay }));
        }
      }

      if (Array.isArray(settingsData?.crosshairProfiles) && settingsData.crosshairProfiles.length > 0) {
        // Capture the server-active profile before sanitizing (sanitization drops isActive).
        const serverActive = settingsData.crosshairProfiles.find((c) => c.isActive);
        const sanitized = settingsData.crosshairProfiles.map(sanitizeCrosshairConfig);
        const required = [VALORANT_PRO_CYAN_1422, ...VALORANT_CUSTOM_PRESETS];
        const missing = required.filter((req) => !sanitized.some((p) => p.id === req.id));
        const withValorantPresets = missing.length > 0 ? [...sanitized, ...missing] : sanitized;
        setCrosshairProfiles(withValorantPresets);
        if (serverActive?.id) {
          setActiveCrosshairId(serverActive.id);
          localStorage.setItem(STORAGE_KEYS.ACTIVE_CROSSHAIR, JSON.stringify(serverActive.id));
        }
      }

      if (settingsData?.defaultWeapon) {
        setGameplay((prev) => ({ ...prev, defaultWeapon: settingsData.defaultWeapon }));
      }

      if (Array.isArray(historyData?.sessions)) {
        setSessions(historyData.sessions);
      }
    } catch {
      // Keep local settings if server unreachable
    }
  }, []);

  // Bootstrap auth session on load
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }
    fetchCurrentUser()
      .then((res) => {
        setUser(res.user);
        return syncFromServer();
      })
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => setAuthLoading(false));
  }, [syncFromServer]);

  const persistToServerIfAuth = useCallback(
    async (partial) => {
      if (!user) return;
      try {
        await apiRequest('/settings', {
          method: 'PUT',
          body: JSON.stringify(partial),
        });
      } catch {
        // Ignore offline sync errors gracefully
      }
    },
    [user]
  );

  const updateSensitivity = useCallback(
    (next) => {
      setSensitivity((prev) => {
        const merged = { ...prev, ...next };
        localStorage.setItem(STORAGE_KEYS.SENSITIVITY, JSON.stringify(merged));
        persistToServerIfAuth({ sensitivity: merged, audio, graphics, gameplay });
        return merged;
      });
    },
    [audio, graphics, gameplay, persistToServerIfAuth]
  );

  const updateAudio = useCallback(
    (next) => {
      setAudio((prev) => {
        const merged = { ...prev, ...next };
        localStorage.setItem(STORAGE_KEYS.AUDIO, JSON.stringify(merged));
        persistToServerIfAuth({ sensitivity, audio: merged, graphics, gameplay });
        return merged;
      });
    },
    [sensitivity, graphics, gameplay, persistToServerIfAuth]
  );

  const updateGraphics = useCallback(
    (next) => {
      setGraphics((prev) => {
        const merged = { ...prev, ...next };
        localStorage.setItem(STORAGE_KEYS.GRAPHICS, JSON.stringify(merged));
        persistToServerIfAuth({ sensitivity, audio, graphics: merged, gameplay });
        return merged;
      });
    },
    [sensitivity, audio, gameplay, persistToServerIfAuth]
  );

  const updateGameplay = useCallback(
    (next) => {
      setGameplay((prev) => {
        const merged = { ...prev, ...next };
        localStorage.setItem(STORAGE_KEYS.GAMEPLAY, JSON.stringify(merged));
        persistToServerIfAuth({
          sensitivity,
          audio,
          graphics,
          gameplay: merged,
          defaultWeapon: merged.defaultWeapon,
        });
        return merged;
      });
    },
    [sensitivity, audio, graphics, persistToServerIfAuth]
  );

  const saveCrosshairProfile = useCallback(
    (profile, makeActive = true) => {
      const clean = sanitizeCrosshairConfig(profile);
      setCrosshairProfiles((prev) => {
        const idx = prev.findIndex((p) => p.id === clean.id);
        const nextList = idx >= 0 ? prev.map((p, i) => (i === idx ? clean : p)) : [...prev, clean];
        localStorage.setItem(STORAGE_KEYS.CROSSHAIRS, JSON.stringify(nextList));
        const nextActiveId = makeActive ? clean.id : activeCrosshairId;
        if (makeActive) {
          setActiveCrosshairId(clean.id);
          localStorage.setItem(STORAGE_KEYS.ACTIVE_CROSSHAIR, JSON.stringify(clean.id));
        }
        persistToServerIfAuth({
          crosshairProfiles: nextList,
          activeCrosshairId: nextActiveId,
        });
        return nextList;
      });
      return clean;
    },
    [activeCrosshairId, persistToServerIfAuth]
  );

  const selectCrosshairProfile = useCallback(
    (id) => {
      setActiveCrosshairId(id);
      localStorage.setItem(STORAGE_KEYS.ACTIVE_CROSSHAIR, JSON.stringify(id));
      persistToServerIfAuth({
        crosshairProfiles,
        activeCrosshairId: id,
      });
    },
    [crosshairProfiles, persistToServerIfAuth]
  );

  const deleteCrosshairProfile = useCallback(
    (id) => {
      setCrosshairProfiles((prev) => {
        if (prev.length <= 1) return prev;
        const nextList = prev.filter((p) => p.id !== id);
        localStorage.setItem(STORAGE_KEYS.CROSSHAIRS, JSON.stringify(nextList));
        const nextActive = activeCrosshairId === id ? nextList[0].id : activeCrosshairId;
        if (nextActive !== activeCrosshairId) {
          setActiveCrosshairId(nextActive);
          localStorage.setItem(STORAGE_KEYS.ACTIVE_CROSSHAIR, JSON.stringify(nextActive));
        }
        persistToServerIfAuth({
          crosshairProfiles: nextList,
          activeCrosshairId: nextActive,
        });
        return nextList;
      });
    },
    [activeCrosshairId, persistToServerIfAuth]
  );

  const recordCompletedSession = useCallback(
    async (summary) => {
      const currentUser = userRef.current;
      const entry = {
        sessionId: `local-${Date.now()}`,
        createdAt: new Date().toISOString(),
        ...summary,
      };

      // Always store locally immediately
      setSessions((prev) => {
        const next = [entry, ...prev].slice(0, 200);
        if (!currentUser) {
          localStorage.setItem(STORAGE_KEYS.GUEST_HISTORY, JSON.stringify(next));
        }
        return next;
      });

      if (currentUser) {
        try {
          const res = await apiRequest('/training/results', {
            method: 'POST',
            body: JSON.stringify(summary),
          });
          return { savedToServer: true, ...res };
        } catch (err) {
          return { savedToServer: false, error: err.message };
        }
      }
      return { savedToServer: false, isGuest: true };
    },
    []
  );

  const handleAuthSuccess = useCallback(
    async (authUser) => {
      setUser(authUser);
      await syncFromServer();
    },
    [syncFromServer]
  );

  const handleLogout = useCallback(() => {
    logoutUser();
    setUser(null);
    setSessions(readStorage(STORAGE_KEYS.GUEST_HISTORY, []));
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        isGuest: !user,
        authLoading,
        setUser,
        handleAuthSuccess,
        handleLogout,
        sensitivity,
        updateSensitivity,
        crosshairProfiles,
        activeCrosshair,
        activeCrosshairId,
        saveCrosshairProfile,
        selectCrosshairProfile,
        deleteCrosshairProfile,
        audio,
        updateAudio,
        graphics,
        updateGraphics,
        gameplay,
        updateGameplay,
        sessions,
        recordCompletedSession,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

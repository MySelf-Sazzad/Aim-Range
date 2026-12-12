import { execute, query, queryOne } from '../config/db.js';

export async function getUserSettings(req, res) {
  try {
    const settingsRow = await queryOne(
      'SELECT sensitivity_json, audio_json, graphics_json, gameplay_json FROM player_settings WHERE user_id = ?',
      [req.user.id]
    );

    const crosshairs = await query(
      'SELECT profile_key, name, config_json, is_active FROM crosshair_profiles WHERE user_id = ? ORDER BY id ASC',
      [req.user.id]
    );

    const weaponPref = await queryOne(
      'SELECT default_weapon, weapon_stats_json FROM weapon_preferences WHERE user_id = ?',
      [req.user.id]
    );

    const savedConfigs = await query(
      'SELECT id, name, config_type, payload_json, created_at FROM saved_configurations WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );

    return res.json({
      settings: settingsRow
        ? {
            sensitivity: JSON.parse(settingsRow.sensitivity_json),
            audio: JSON.parse(settingsRow.audio_json),
            graphics: JSON.parse(settingsRow.graphics_json),
            gameplay: JSON.parse(settingsRow.gameplay_json),
          }
        : null,
      crosshairProfiles: crosshairs.map((c) => ({
        ...JSON.parse(c.config_json),
        id: c.profile_key,
        name: c.name,
        isActive: Boolean(c.is_active),
      })),
      defaultWeapon: weaponPref?.default_weapon || 'vandal',
      savedConfigurations: savedConfigs.map((sc) => ({
        id: sc.id,
        name: sc.name,
        configType: sc.config_type,
        payload: JSON.parse(sc.payload_json),
        createdAt: sc.created_at,
      })),
    });
  } catch (err) {
    console.error('[Settings Get]', err);
    return res.status(500).json({ error: 'Failed to retrieve settings' });
  }
}

export async function saveUserSettings(req, res) {
  try {
    const { sensitivity, audio, graphics, gameplay, crosshairProfiles, activeCrosshairId, defaultWeapon } =
      req.body || {};

    if (sensitivity || audio || graphics || gameplay) {
      const existing = await queryOne(
        'SELECT sensitivity_json, audio_json, graphics_json, gameplay_json FROM player_settings WHERE user_id = ?',
        [req.user.id]
      );

      const mergeJson = (existingJson, update) => {
        let base = {};
        try {
          const parsed = JSON.parse(existingJson);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) base = parsed;
        } catch {
          // Ignore malformed legacy JSON and start from an empty object
        }
        const patch =
          update && typeof update === 'object' && !Array.isArray(update) ? update : {};
        return JSON.stringify({ ...base, ...patch });
      };

      // Partial PUTs must not wipe the settings columns they don't include.
      const sensJson = mergeJson(existing?.sensitivity_json, sensitivity);
      const audioJson = mergeJson(existing?.audio_json, audio);
      const gfxJson = mergeJson(existing?.graphics_json, graphics);
      const gpJson = mergeJson(existing?.gameplay_json, gameplay);

      if (existing) {
        await execute(
          `UPDATE player_settings
           SET sensitivity_json = ?, audio_json = ?, graphics_json = ?, gameplay_json = ?, updated_at = CURRENT_TIMESTAMP
           WHERE user_id = ?`,
          [sensJson, audioJson, gfxJson, gpJson, req.user.id]
        );
      } else {
        await execute(
          `INSERT INTO player_settings (user_id, sensitivity_json, audio_json, graphics_json, gameplay_json)
           VALUES (?, ?, ?, ?, ?)`,
          [req.user.id, sensJson, audioJson, gfxJson, gpJson]
        );
      }
    }

    if (Array.isArray(crosshairProfiles)) {
      await execute('DELETE FROM crosshair_profiles WHERE user_id = ?', [req.user.id]);
      for (const profile of crosshairProfiles.slice(0, 20)) {
        await execute(
          `INSERT INTO crosshair_profiles (user_id, profile_key, name, config_json, is_active)
           VALUES (?, ?, ?, ?, ?)`,
          [
            req.user.id,
            String(profile.id || 'default'),
            String(profile.name || 'Custom').slice(0, 64),
            JSON.stringify(profile),
            profile.id === activeCrosshairId ? 1 : 0,
          ]
        );
      }
    }

    if (defaultWeapon) {
      const existingWp = await queryOne('SELECT id FROM weapon_preferences WHERE user_id = ?', [
        req.user.id,
      ]);
      if (existingWp) {
        await execute(
          'UPDATE weapon_preferences SET default_weapon = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
          [defaultWeapon, req.user.id]
        );
      } else {
        await execute(
          'INSERT INTO weapon_preferences (user_id, default_weapon, weapon_stats_json) VALUES (?, ?, ?)',
          [req.user.id, defaultWeapon, JSON.stringify({})]
        );
      }
    }

    return res.json({ ok: true });
  } catch (err) {
    console.error('[Settings Save]', err);
    return res.status(500).json({ error: 'Failed to save settings' });
  }
}

export async function saveNamedConfiguration(req, res) {
  try {
    const { name, configType, payload } = req.body || {};
    if (!name || !configType || !payload) {
      return res.status(400).json({ error: 'name, configType, and payload are required' });
    }
    const result = await execute(
      'INSERT INTO saved_configurations (user_id, name, config_type, payload_json) VALUES (?, ?, ?, ?)',
      [req.user.id, String(name).slice(0, 64), String(configType).slice(0, 32), JSON.stringify(payload)]
    );
    return res.status(201).json({ id: result.insertId, name, configType, payload });
  } catch (err) {
    console.error('[Saved Config Create]', err);
    return res.status(500).json({ error: 'Failed to save configuration' });
  }
}

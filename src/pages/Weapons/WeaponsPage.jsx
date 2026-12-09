import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { WEAPON_LIST, getWeaponConfig } from '../../game/weapons/WeaponConfig.js';
import { createVandalModel } from '../../game/weapons/Vandal.js';
import { createPhantomModel } from '../../game/weapons/Phantom.js';
import { createGhostModel } from '../../game/weapons/Ghost.js';
import { createSheriffModel } from '../../game/weapons/Sheriff.js';
import { WeaponCard } from '../../components/WeaponSelector/WeaponCard.jsx';
import { useApp } from '../../context/AppContext.jsx';

export function WeaponsPage() {
  const { gameplay, updateGameplay } = useApp();
  const navigate = useNavigate();
  const [inspectId, setInspectId] = useState(gameplay.defaultWeapon || 'vandal');
  const previewMountRef = useRef(null);

  const inspectedWeapon = getWeaponConfig(inspectId);

  useEffect(() => {
    const mount = previewMountRef.current;
    if (!mount) return;

    const w = mount.clientWidth || 500;
    const h = mount.clientHeight || 260;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x283447);

    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 20);
    camera.position.set(0.55, 0.22, 1.15);
    camera.lookAt(0, 0.02, -0.12);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x475569, 2.0));
    const dir = new THREE.DirectionalLight(0xffffff, 2.2);
    dir.position.set(2, 3, 2);
    scene.add(dir);

    const fill = new THREE.DirectionalLight(0xe0f2fe, 1.2);
    fill.position.set(-2, 1, 2);
    scene.add(fill);

    const builders = {
      vandal: createVandalModel,
      phantom: createPhantomModel,
      ghost: createGhostModel,
      sheriff: createSheriffModel,
    };
    const { group } = (builders[inspectId] || createVandalModel)();
    group.rotation.y = Math.PI * 0.38;
    group.position.set(0, -0.02, 0);
    scene.add(group);

    let rafId = null;
    const animate = () => {
      group.rotation.y += 0.008;
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.dispose();
    };
  }, [inspectId]);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-white uppercase">Weapon Arsenal</h1>
            <p className="text-sm text-zinc-400">
              Four Valorant-inspired weapons with independent firing modes, recoil patterns, spread recovery, and damage multipliers.
            </p>
          </div>
        </div>

        {/* Interactive 3D Weapon Showcase */}
        <div className="esports-panel rounded-xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-widest text-red-400">
                Real-Time 3D Viewmodel Inspector
              </span>
              <div className="flex gap-1.5">
                {WEAPON_LIST.map((w) => (
                  <button
                    key={w.id}
                    onClick={() => setInspectId(w.id)}
                    className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      inspectId === w.id
                        ? 'bg-red-600 text-white'
                        : 'bg-white/5 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {w.name}
                  </button>
                ))}
              </div>
            </div>
            <div ref={previewMountRef} className="h-64 w-full rounded-lg border border-white/10 overflow-hidden" />
          </div>

          <div className="lg:col-span-5 space-y-3">
            <h2 className="font-display text-3xl font-bold text-white uppercase">{inspectedWeapon.name}</h2>
            <p className="text-xs text-zinc-400 leading-relaxed">{inspectedWeapon.description}</p>
            <div className="grid grid-cols-2 gap-2.5 text-xs pt-2">
              <div className="rounded-lg border border-white/10 bg-black/35 p-3">
                <div className="text-zinc-500">Firing Mode</div>
                <div className="font-semibold text-white mt-0.5">{inspectedWeapon.firingModeLabel}</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/35 p-3">
                <div className="text-zinc-500">Headshot Multiplier</div>
                <div className="font-mono-num font-semibold text-cyan-400 mt-0.5">
                  {inspectedWeapon.headshotMultiplier}x ({inspectedWeapon.headDamage} DMG)
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/35 p-3">
                <div className="text-zinc-500">Recoil Recovery</div>
                <div className="font-mono-num font-semibold text-white mt-0.5">
                  {inspectedWeapon.recoil?.recoveryTimeSeconds?.value}s • Tap Eff. {inspectedWeapon.recoil?.tapEfficiency?.value}x
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/35 p-3">
                <div className="text-zinc-500">Movement Error (Walk / Run)</div>
                <div className="font-mono-num font-semibold text-amber-400 mt-0.5">
                  {inspectedWeapon.movementError?.walking?.speedFractionToDegrees?.at(-1)?.[1] ?? 0}° / {inspectedWeapon.movementError?.running ?? 0}°
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Weapon Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {WEAPON_LIST.map((weapon) => (
            <WeaponCard
              key={weapon.id}
              weapon={weapon}
              isSelected={gameplay.defaultWeapon === weapon.id}
              onSelect={(id) => updateGameplay({ defaultWeapon: id })}
              onTrainWithWeapon={(id) => navigate(`/arena?mode=${gameplay.defaultMode || 'static'}&weapon=${id}`)}
            />
          ))}
        </div>

        <p className="text-center text-xs text-zinc-500">
          Weapon firing, recoil curves, and spread parameters derived from VALORANT build 13.10.00.5893614 data via{' '}
          <a
            href="https://valorant.gs"
            target="_blank"
            rel="noreferrer"
            className="text-zinc-300 underline hover:text-white"
          >
            valorant.gs
          </a>
          . Fan-made training tool, not affiliated with Riot Games.
        </p>
      </div>
    </AppLayout>
  );
}

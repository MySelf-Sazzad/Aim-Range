import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import * as THREE from 'three';
import { ArrowUpRight, Crosshair, Play } from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { WEAPON_LIST, getWeaponConfig } from '../../game/weapons/WeaponConfig.js';
import { createVandalModel } from '../../game/weapons/Vandal.js';
import { createPhantomModel } from '../../game/weapons/Phantom.js';
import { createGhostModel } from '../../game/weapons/Ghost.js';
import { createSheriffModel } from '../../game/weapons/Sheriff.js';
import { WeaponCard } from '../../components/WeaponSelector/WeaponCard.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { Badge, Button, PageHeader } from '../../components/ui/index.jsx';

export function WeaponsPage() {
  const { gameplay, updateGameplay } = useApp();
  const navigate = useNavigate();
  const [inspectId, setInspectId] = useState(gameplay.defaultWeapon || 'vandal');
  const [previewError, setPreviewError] = useState(false);
  const previewMountRef = useRef(null);

  const inspectedWeapon = getWeaponConfig(inspectId);

  useEffect(() => {
    const mount = previewMountRef.current;
    if (!mount) return undefined;

    setPreviewError(false);
    let renderer = null;
    let rafId = null;
    let group = null;

    try {
      const w = mount.clientWidth || 500;
      const h = mount.clientHeight || 280;
      const aspect = w / h;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0c0d0a);

      const camera = new THREE.PerspectiveCamera(38, aspect, 0.1, 20);
      camera.position.set(aspect < 1.6 ? 0.42 : 0.55, 0.22, aspect < 1.6 ? 1.62 : 1.15);
      camera.lookAt(0, 0.02, -0.12);

      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      mount.innerHTML = '';
      mount.appendChild(renderer.domElement);

      scene.add(new THREE.HemisphereLight(0xffffff, 0x32352a, 2.0));
      const dir = new THREE.DirectionalLight(0xffffff, 2.2);
      dir.position.set(2, 3, 2);
      scene.add(dir);

      const fill = new THREE.DirectionalLight(0xe8f7c5, 1.0);
      fill.position.set(-2, 1, 2);
      scene.add(fill);

      const floor = new THREE.GridHelper(6, 30, 0x313427, 0x1b1d16);
      floor.position.y = -0.32;
      scene.add(floor);

      const builders = {
        vandal: createVandalModel,
        phantom: createPhantomModel,
        ghost: createGhostModel,
        sheriff: createSheriffModel,
      };
      const built = (builders[inspectId] || createVandalModel)();
      group = built.group;
      group.rotation.y = Math.PI * 0.38;
      group.position.set(0, -0.02, 0);
      scene.add(group);

      const animate = () => {
        group.rotation.y += 0.006;
        renderer.render(scene, camera);
        rafId = requestAnimationFrame(animate);
      };
      animate();
    } catch (error) {
      console.error('Weapon preview could not initialise:', error);
      renderer?.dispose();
      renderer?.forceContextLoss?.();
      renderer?.domElement?.remove();
      setPreviewError(true);
      return undefined;
    }

    return () => {
      cancelAnimationFrame(rafId);
      renderer?.dispose();
      // Navigating between weapons remounts this effect; without releasing the
      // context each switch leaks a WebGL context (browsers cap them at ~16).
      renderer?.forceContextLoss?.();
      renderer?.domElement?.remove();
    };
  }, [inspectId]);

  return (
    <AppLayout>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Armory / live viewmodels"
          title="The arsenal."
          description="Four Valorant-inspired weapons with independent firing behaviour, exact recoil curves, and damage models. Inspect each model, compare the numbers, then train with it."
          actions={
            <Button
              variant="accent"
              onClick={() =>
                navigate(`/arena?mode=${gameplay.defaultMode || 'static'}&weapon=${inspectId}`)
              }
            >
              <Crosshair className="h-3.5 w-3.5" strokeWidth={1.7} />
              Train with {inspectedWeapon.name}
            </Button>
          }
        />

        <div className="panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <span className="mono inline-flex items-center gap-2 text-[9px] uppercase tracking-[0.14em] text-faint">
              <span className="h-1 w-1 rounded-full bg-accent animate-pulse-soft" />
              Live 3D inspector
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {WEAPON_LIST.map((weapon, index) => {
                const active = inspectId === weapon.id;
                return (
                  <button
                    key={weapon.id}
                    onClick={() => setInspectId(weapon.id)}
                    className={`relative rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                      active ? 'text-ink' : 'text-faint hover:text-muted'
                    }`}
                  >
                    <span className="mono mr-1.5 text-[8.5px] text-faint">0{index + 1}</span>
                    {weapon.name}
                    {active && <span className="absolute inset-x-2.5 bottom-0 h-px bg-accent" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-0 lg:grid-cols-12">
            <div className="relative border-b border-line lg:col-span-7 lg:border-b-0 lg:border-r">
              <div ref={previewMountRef} className="h-[300px] w-full sm:h-[340px]" />
              {previewError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0c0d0a]">
                  <Crosshair className="h-5 w-5 text-faint" strokeWidth={1.5} />
                  <p className="font-display text-sm font-medium text-muted">3D preview unavailable</p>
                  <p className="max-w-[260px] text-center text-[10.5px] leading-relaxed text-faint">
                    A WebGL context could not be created in this browser. Specs and recoil data remain available.
                  </p>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0">
                <div className="absolute left-4 top-4 space-y-1">
                  <p className="mono text-[8px] uppercase tracking-[0.16em] text-faint">Viewmodel / auto-rotate</p>
                  <p className="mono text-[8px] uppercase tracking-[0.16em] text-faint">Render / webgl</p>
                </div>
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                  <p className="mono text-[8px] uppercase tracking-[0.16em] text-faint">
                    {inspectedWeapon.category} / {inspectedWeapon.firingModeLabel}
                  </p>
                  <p className="mono text-[8px] uppercase tracking-[0.16em] text-faint">Build 13.10</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="flex h-full flex-col justify-between p-5 sm:p-6">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="eyebrow">{inspectedWeapon.category}</div>
                      <h2 className="mt-2 font-display text-[32px] font-medium leading-none tracking-[-0.03em] text-ink">
                        {inspectedWeapon.name}
                      </h2>
                    </div>
                    <Badge tone="neutral">{inspectedWeapon.firingModeLabel}</Badge>
                  </div>

                  <p className="mt-4 text-[12px] leading-relaxed text-muted">{inspectedWeapon.description}</p>

                  <div className="mt-5 grid grid-cols-2 divide-x divide-y divide-line border border-line [&>div:nth-child(-n+2)]:border-t-0">
                    {[
                      { label: 'Head damage', value: `${inspectedWeapon.headDamage}`, hint: `${inspectedWeapon.headshotMultiplier}× multiplier` },
                      { label: 'Body damage', value: `${inspectedWeapon.bodyDamage}`, hint: '0–50 m' },
                      { label: 'Fire rate', value: `${inspectedWeapon.fireRate}/s`, hint: `${Math.round(1000 / inspectedWeapon.fireRate)} ms interval` },
                      { label: 'Magazine', value: inspectedWeapon.magazineSize, hint: `${inspectedWeapon.reloadDuration}s reload` },
                    ].map((stat) => (
                      <div key={stat.label} className="p-3.5">
                        <div className="eyebrow text-[8px]">{stat.label}</div>
                        <div className="mono mt-1.5 text-[17px] font-medium text-ink">{stat.value}</div>
                        <div className="mono mt-0.5 text-[8.5px] uppercase tracking-[0.08em] text-faint">
                          {stat.hint}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 space-y-2">
                    {[
                      {
                        label: 'Recoil recovery',
                        value: `${inspectedWeapon.recoil?.recoveryTimeSeconds?.value}s · tap efficiency ${inspectedWeapon.recoil?.tapEfficiency?.value}×`,
                      },
                      {
                        label: 'First-shot spread',
                        value: `${inspectedWeapon.error?.firstShotDegrees}° · movement error ${inspectedWeapon.movementError?.running}°`,
                      },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center justify-between gap-3 border-b border-line pb-2">
                        <span className="text-[10.5px] text-faint">{row.label}</span>
                        <span className="mono text-right text-[10.5px] text-muted">{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex gap-2">
                  <Button
                    variant="accent"
                    size="md"
                    className="flex-1"
                    onClick={() =>
                      navigate(`/arena?mode=${gameplay.defaultMode || 'static'}&weapon=${inspectedWeapon.id}`)
                    }
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Enter range
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => updateGameplay({ defaultWeapon: inspectedWeapon.id })}
                  >
                    {gameplay.defaultWeapon === inspectedWeapon.id ? 'Default' : 'Set default'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-end justify-between gap-4 pt-2">
          <div>
            <div className="eyebrow">Full comparison</div>
            <h2 className="mt-1.5 font-display text-xl font-medium text-ink">Recoil, recovery, damage</h2>
          </div>
          <Link to="/training" className="link-arrow hidden sm:inline-flex">
            Take one into a drill <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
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

        <p className="mx-auto max-w-2xl border-t border-line pt-5 text-center text-[10.5px] leading-relaxed text-faint">
          Weapon firing, recoil curves and spread parameters derived from VALORANT build 13.10.00.5893614 data via{' '}
          <a
            href="https://valorant.gs"
            target="_blank"
            rel="noreferrer"
            className="text-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink"
          >
            valorant.gs
          </a>
          . Fan-made training tool, not affiliated with Riot Games.
        </p>
      </div>
    </AppLayout>
  );
}

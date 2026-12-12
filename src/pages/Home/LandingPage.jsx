import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Check, Crosshair, Play } from 'lucide-react';
import { Navbar } from '../../components/Navbar/Navbar.jsx';
import { Button, LogoMark, SectionHeading } from '../../components/ui/index.jsx';
import { TRAINING_MODE_LIST } from '../../game/modes/ModeConfig.js';
import { WEAPON_LIST } from '../../game/weapons/WeaponConfig.js';
import { calculateCmPer360, calculateEDPI } from '../../game/systems/SensitivitySystem.js';
import { useApp } from '../../context/AppContext.jsx';
import { AudioManager } from '../../game/systems/AudioManager.js';

const FEATURES = [
  {
    index: '01',
    title: 'True 3D raycasting',
    description:
      'Pointer Lock camera, head and body hitboxes, per-weapon recoil, movement error, tracers and pooled impact effects. The range behaves like a game because it runs like one.',
  },
  {
    index: '02',
    title: 'Calibrated to your mouse',
    description:
      "Valorant's 0.07°/count yaw scale, live eDPI and cm/360° conversion, ADS and FOV multipliers. Bring your exact setup and keep the same feel.",
  },
  {
    index: '03',
    title: 'Telemetry, not vibes',
    description:
      'Every shot is counted. Accuracy, headshot rate, reaction time and score per minute are recorded per session and charted across your history.',
  },
  {
    index: '04',
    title: 'A board that holds up',
    description:
      'Server-validated runs checked against fire-rate ceilings, accuracy math and reaction thresholds. Only real performances reach the top.',
  },
];

const FOOTER_LINKS = [
  {
    label: 'Train',
    links: [
      { to: '/training', label: 'Drill catalog' },
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/leaderboard', label: 'Leaderboard' },
    ],
  },
  {
    label: 'Calibrate',
    links: [
      { to: '/sensitivity', label: 'Mouse & sensitivity' },
      { to: '/crosshair', label: 'Crosshair studio' },
      { to: '/weapons', label: 'Arsenal' },
    ],
  },
  {
    label: 'Account',
    links: [
      { to: '/profile', label: 'Profile' },
      { to: '/statistics', label: 'Statistics' },
      { to: '/auth', label: 'Sign in' },
    ],
  },
];

function CornerBracket({ className }) {
  return <span className={`pointer-events-none absolute h-3 w-3 border-line-strong ${className}`} />;
}

function OpticPanel({ edpi, cm360, fov }) {
  const ticks = Array.from({ length: 24 }, (_, index) => index * 15);

  return (
    <div className="relative mx-auto w-full max-w-[430px]">
      <div className="panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <span className="mono text-[9px] uppercase tracking-[0.16em] text-faint">Optic / live zero</span>
          <span className="mono inline-flex items-center gap-2 text-[9px] uppercase tracking-[0.14em] text-accent">
            <span className="h-1 w-1 rounded-full bg-accent animate-pulse-soft" />
            Calibrated
          </span>
        </div>

        <div className="relative aspect-[5/4] overflow-hidden bg-[#0c0d0a]">
          <div className="range-grid-fine absolute inset-0 opacity-60 [mask-image:radial-gradient(circle_at_center,black_15%,transparent_78%)]" />
          <div className="scan-line" />

          <CornerBracket className="left-3 top-3 border-l border-t" />
          <CornerBracket className="right-3 top-3 border-r border-t" />
          <CornerBracket className="bottom-3 left-3 border-b border-l" />
          <CornerBracket className="bottom-3 right-3 border-b border-r" />

          <div className="absolute left-5 top-5 space-y-1">
            <p className="mono text-[8px] uppercase tracking-[0.16em] text-faint">Target plane / 18 m</p>
            <p className="mono text-[8px] uppercase tracking-[0.16em] text-faint">Input / raw</p>
          </div>
          <div className="absolute right-5 top-5 text-right">
            <p className="mono text-[8px] uppercase tracking-[0.16em] text-accent">Ready</p>
            <p className="mono mt-1 text-[8px] uppercase tracking-[0.16em] text-faint">Drill 01 — static</p>
          </div>

          <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <circle cx="200" cy="200" r="150" fill="none" stroke="rgba(241,242,233,0.13)" strokeWidth="1" />
            <circle cx="200" cy="200" r="96" fill="none" stroke="rgba(205,255,63,0.28)" strokeWidth="1" strokeDasharray="2 6" />
            <circle cx="200" cy="200" r="1.8" fill="#cdff3f" />

            {ticks.map((angle) => (
              <line
                key={angle}
                x1="200"
                y1="43"
                x2="200"
                y2={angle % 45 === 0 ? '55' : '49'}
                stroke={angle % 45 === 0 ? 'rgba(241,242,233,0.45)' : 'rgba(241,242,233,0.18)'}
                strokeWidth="1"
                transform={`rotate(${angle} 200 200)`}
              />
            ))}

            <path d="M200 106v60M200 234v60M106 200h60M234 200h60" stroke="rgba(241,242,233,0.65)" strokeWidth="1" />
            <path d="M196 200h8M200 196v8" stroke="#cdff3f" strokeWidth="1.4" strokeLinecap="round" />

            <circle cx="292" cy="148" r="13" fill="none" stroke="rgba(241,242,233,0.35)" strokeWidth="1" />
            <circle cx="292" cy="148" r="2" fill="rgba(241,242,233,0.7)" />
            <circle cx="108" cy="268" r="9" fill="none" stroke="rgba(241,242,233,0.25)" strokeWidth="1" />
            <circle cx="108" cy="268" r="1.6" fill="rgba(241,242,233,0.5)" />

            <path d="M282 138l-5-5M302 138l5-5M282 158l-5 5M302 158l5 5" stroke="#cdff3f" strokeWidth="1.2" />

            <path d="M258 122h14v14" fill="none" stroke="rgba(205,255,63,0.45)" strokeWidth="1" />
            <path d="M142 286h-14v-14" fill="none" stroke="rgba(205,255,63,0.25)" strokeWidth="1" />
          </svg>

          <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between">
            <span className="mono text-[8px] uppercase tracking-[0.16em] text-faint">Crosshair / 1:1</span>
            <span className="mono text-[8px] uppercase tracking-[0.16em] text-faint">Score / —</span>
          </div>
        </div>

        <div className="grid grid-cols-3 divide-x divide-line border-t border-line">
          {[
            { label: 'eDPI', value: edpi },
            { label: 'cm / 360°', value: cm360 },
            { label: 'HFOV', value: `${fov}°` },
          ].map((readout) => (
            <div key={readout.label} className="px-4 py-3">
              <div className="eyebrow text-[8.5px]">{readout.label}</div>
              <div className="mono mt-1 text-[13px] font-medium text-ink">{readout.value}</div>
            </div>
          ))}
        </div>
      </div>

      <span className="absolute -left-2 top-1/2 hidden h-12 w-px -translate-y-1/2 bg-line md:block" />
    </div>
  );
}

function Protocol() {
  return (
    <section className="border-b border-line">
      <div className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <div className="eyebrow">The system / 01—04</div>
            <h2 className="mt-4 font-display text-[34px] font-medium leading-[1] tracking-[-0.035em] text-ink sm:text-[42px]">
              Built like an instrument,
              <br />
              <span className="font-serif font-normal italic tracking-[-0.01em] text-muted">not a toy.</span>
            </h2>
            <p className="mt-5 max-w-sm text-[13px] leading-relaxed text-muted">
              No XP bars. No unlock grind. Just a clean measurement loop: configure your setup, run the drill,
              read the data, adjust. Everything else is noise.
            </p>
            <Link to="/training" className="link-arrow mt-6">
              See the full protocol <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid border-l border-t border-line sm:grid-cols-2 lg:col-span-8">
            {FEATURES.map((feature) => (
              <div key={feature.index} className="border-b border-r border-line p-6 sm:p-7">
                <div className="flex items-center gap-3">
                  <span className="mono text-[10px] tracking-[0.1em] text-accent">{feature.index}</span>
                  <span className="h-px w-6 bg-line-strong" />
                </div>
                <h3 className="mt-5 font-display text-[17px] font-medium tracking-[-0.015em] text-ink">
                  {feature.title}
                </h3>
                <p className="mt-2 text-[12px] leading-relaxed text-muted">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Drills({ onLaunch }) {
  return (
    <section className="border-b border-line">
      <div className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <SectionHeading
          eyebrow={`Drill library / ${TRAINING_MODE_LIST.length} scenarios`}
          title={
            <>
              Practice with <span className="font-serif font-normal italic text-accent">intent.</span>
            </>
          }
          description="Precision, flicking, tracking, reflex, speed. Every scenario isolates a specific input problem — choose the one you actually need to solve."
          action={
            <Button to="/training" variant="outline" size="md">
              Full drill selector <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          }
        />

        <div className="mt-10 grid gap-x-12 md:grid-cols-2">
          {[TRAINING_MODE_LIST.slice(0, 7), TRAINING_MODE_LIST.slice(7)].map((column, columnIndex) => (
            <div key={columnIndex} className="border-t border-line">
              {column.map((mode) => (
                <button
                  key={mode.id}
                  onClick={() => onLaunch(mode.id)}
                  className="group flex w-full items-center gap-4 border-b border-line py-3.5 text-left transition-colors hover:border-line-strong"
                >
                  <span className="mono w-5 text-[10px] text-faint transition-colors group-hover:text-accent">
                    {String(mode.number).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-[14px] font-medium tracking-[-0.01em] text-ink">
                      {mode.shortName}
                    </span>
                    <span className="mt-0.5 block truncate text-[10.5px] text-faint">{mode.name}</span>
                  </span>
                  <span className="mono hidden text-[8.5px] uppercase tracking-[0.12em] text-faint sm:block">
                    {mode.category}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-faint transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" strokeWidth={1.6} />
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Arsenal() {
  return (
    <section className="border-b border-line">
      <div className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <div className="eyebrow">Arsenal / {String(WEAPON_LIST.length).padStart(2, '0')} weapons</div>
            <h2 className="mt-4 font-display text-[34px] font-medium leading-[1] tracking-[-0.035em] text-ink sm:text-[42px]">
              Four models.
              <br />
              <span className="font-serif font-normal italic tracking-[-0.01em] text-muted">Real numbers.</span>
            </h2>
            <p className="mt-5 max-w-sm text-[13px] leading-relaxed text-muted">
              Recoil curves, fire rates and damage values are derived from Valorant build 13.10 game files.
              Inspect each 3D viewmodel and train with the weapon you actually carry.
            </p>
            <Button to="/weapons" variant="outline" size="md" className="mt-6">
              Open the armory <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="grid border-l border-t border-line sm:grid-cols-2 lg:col-span-8">
            {WEAPON_LIST.map((weapon) => (
              <Link
                key={weapon.id}
                to="/weapons"
                className="group border-b border-r border-line p-6 transition-colors hover:bg-white/[0.02]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="eyebrow text-[8.5px]">{weapon.category}</div>
                    <h3 className="mt-2 font-display text-[22px] font-medium tracking-[-0.025em] text-ink">
                      {weapon.name}
                    </h3>
                  </div>
                  <span
                    className="mt-1.5 h-1.5 w-1.5 rounded-full opacity-80"
                    style={{ backgroundColor: weapon.accentColor }}
                  />
                </div>
                <p className="mt-2.5 line-clamp-2 min-h-[32px] text-[11.5px] leading-relaxed text-muted">
                  {weapon.firingModeLabel} · {weapon.description.split('.')[0]}.
                </p>
                <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-3">
                  {[
                    { label: 'Head', value: weapon.headDamage },
                    { label: 'Mag', value: weapon.magazineSize },
                    { label: 'Rate', value: `${weapon.fireRate}/s` },
                  ].map((stat) => (
                    <div key={stat.label}>
                      <div className="mono text-[8px] uppercase tracking-[0.12em] text-faint">{stat.label}</div>
                      <div className="mono mt-1 text-[11.5px] text-ink">{stat.value}</div>
                    </div>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function ClosingCta({ onLaunch }) {
  return (
    <section className="bg-accent text-void">
      <div className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mono flex items-center gap-2 text-[9px] uppercase tracking-[0.16em] text-void/55">
              <span className="h-1 w-1 rounded-full bg-void" />
              Range open / no queue
            </div>
            <h2 className="mt-4 max-w-2xl font-display text-[42px] font-medium leading-[0.92] tracking-[-0.045em] sm:text-[58px]">
              Stop warming up.
              <br />
              <span className="font-serif font-normal italic tracking-[-0.01em]">Start training.</span>
            </h2>
          </div>
          <div className="flex flex-col items-start gap-4">
            <div className="flex flex-wrap gap-2">
              <Button
                size="lg"
                onClick={() => onLaunch('static')}
                className="bg-void text-ink hover:bg-[#171912]"
              >
                <Crosshair className="h-4 w-4" strokeWidth={1.7} />
                Enter 3D range
              </Button>
              <Button
                to="/training"
                variant="ghost"
                size="lg"
                className="border border-void/25 text-void hover:bg-void/[0.06] hover:text-void"
              >
                Pick a drill
              </Button>
            </div>
            <p className="mono text-[9px] uppercase tracking-[0.12em] text-void/55">
              No download · no account required · desktop recommended
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-void">
      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-[7px] border border-line bg-surface text-accent">
                <LogoMark className="h-[18px] w-[18px]" />
              </span>
              <span className="font-display text-[16px] font-semibold tracking-[-0.025em] text-ink">
                AIMRANGE
              </span>
            </div>
            <p className="mt-4 max-w-xs text-[12px] leading-relaxed text-muted">
              A browser-native precision training system. Built for players who would rather measure
              the work than guess at it.
            </p>
            <div className="mono mt-5 inline-flex items-center gap-2 text-[8.5px] uppercase tracking-[0.14em] text-faint">
              <span className="h-1 w-1 rounded-full bg-accent" />
              Systems nominal
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            {FOOTER_LINKS.map((column) => (
              <div key={column.label}>
                <div className="eyebrow">{column.label}</div>
                <ul className="mt-3 space-y-2">
                  {column.links.map((link) => (
                    <li key={link.to}>
                      <Link to={link.to} className="text-[12px] text-muted transition-colors hover:text-ink">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mono mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 text-[8.5px] uppercase tracking-[0.12em] text-faint">
          <span>© 2026 AIMRANGE — all rights reserved</span>
          <span>Data source: valorant.gs · build 13.10 · fan-made, not affiliated with Riot Games</span>
        </div>
      </div>
    </footer>
  );
}

export function LandingPage() {
  const navigate = useNavigate();
  const { user, isGuest, sensitivity } = useApp();

  const edpi = calculateEDPI(sensitivity.dpi, sensitivity.sensitivity);
  const cm360 = calculateCmPer360(sensitivity.dpi, sensitivity.sensitivity);

  const handleLaunch = (modeId = 'static') => {
    AudioManager.init();
    AudioManager.playMenuClick();
    navigate(`/arena?mode=${modeId}`);
  };

  return (
    <div className="min-h-screen bg-void text-ink">
      <Navbar />

      <main>
        <section className="relative overflow-hidden border-b border-line">
          <div className="range-grid absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_top,black,transparent_74%)]" />
          <div className="pointer-events-none absolute -right-40 -top-40 h-[560px] w-[560px] rounded-full bg-accent/[0.045] blur-[130px]" />

          <div className="relative mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
            <div className="grid items-center gap-12 py-14 lg:grid-cols-12 lg:gap-10 lg:py-24">
              <div className="lg:col-span-7">
                <div className="flex items-center gap-3">
                  <span className="status-dot" />
                  <span className="eyebrow text-muted">Browser-native aim training · build 13.10</span>
                </div>

                <h1 className="mt-7 font-display text-[54px] font-medium leading-[0.9] tracking-[-0.05em] text-ink sm:text-[76px] lg:text-[94px]">
                  Every miss
                  <br />
                  has a{' '}
                  <span className="font-serif font-normal italic tracking-[-0.02em] text-accent">
                    reason.
                  </span>
                </h1>

                <p className="mt-6 max-w-xl text-[14px] leading-relaxed text-muted sm:text-[15px]">
                  A browser-native FPS range for deliberate practice. Raw pointer-lock input,
                  Valorant-calibrated sensitivity, and thirteen drills that turn instinct into a
                  measurable habit.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Button size="lg" variant="accent" onClick={() => handleLaunch('static')}>
                    <Play className="h-4 w-4 fill-current" />
                    Enter the range
                  </Button>
                  <Button size="lg" variant="outline" to="/training">
                    Browse {TRAINING_MODE_LIST.length} drills
                    <ArrowUpRight className="h-4 w-4" />
                  </Button>
                </div>

                <div className="mono mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[9px] uppercase tracking-[0.12em] text-faint">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3 w-3 text-accent" strokeWidth={2} />
                    No install
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3 w-3 text-accent" strokeWidth={2} />
                    Raw input
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3 w-3 text-accent" strokeWidth={2} />
                    Guest mode ready
                  </span>
                  <Link
                    to={isGuest ? '/auth' : '/dashboard'}
                    className="text-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink"
                  >
                    {isGuest ? 'Sign in to sync' : `Return to ${user.username}'s dashboard`}
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <OpticPanel edpi={edpi} cm360={cm360} fov={sensitivity.fov} />
              </div>
            </div>

            <div className="grid grid-cols-2 border-t border-line md:grid-cols-4">
              {[
                { value: String(TRAINING_MODE_LIST.length).padStart(2, '0'), label: 'Measured drills' },
                { value: String(WEAPON_LIST.length).padStart(2, '0'), label: 'Weapon models' },
                { value: '0.07°', label: 'Yaw per count' },
                { value: '1:1', label: 'Crosshair sync' },
              ].map((stat) => (
                <div key={stat.label} className="border-r border-line px-2 py-5 last:border-r-0 sm:px-6 sm:py-6">
                  <div className="font-display text-xl font-medium tracking-[-0.03em] text-ink sm:text-2xl">
                    {stat.value}
                  </div>
                  <div className="mono mt-1 text-[8.5px] uppercase tracking-[0.13em] text-faint">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <Protocol />
        <Drills onLaunch={handleLaunch} />
        <Arsenal />
        <ClosingCta onLaunch={handleLaunch} />
      </main>

      <Footer />
    </div>
  );
}

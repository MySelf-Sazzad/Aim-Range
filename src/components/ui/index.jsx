import React from 'react';
import { Link } from 'react-router-dom';

export function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

const BUTTON_VARIANTS = {
  primary: 'bg-ink text-void hover:bg-white',
  accent: 'bg-accent text-void hover:bg-[#dcff6b]',
  outline: 'border border-line-strong bg-transparent text-ink hover:border-faint hover:bg-white/[0.03]',
  soft: 'border border-line bg-white/[0.04] text-ink hover:border-line-strong hover:bg-white/[0.07]',
  ghost: 'text-muted hover:bg-white/[0.04] hover:text-ink',
  danger: 'border border-danger/30 bg-danger/10 text-danger hover:bg-danger/[0.16]',
};

const BUTTON_SIZES = {
  sm: 'h-8 gap-1.5 rounded-md px-3 text-[11.5px]',
  md: 'h-9 gap-2 rounded-lg px-3.5 text-xs',
  lg: 'h-11 gap-2 rounded-lg px-5 text-[13px]',
  icon: 'h-9 w-9 rounded-lg p-0',
};

export function Button({
  as,
  to,
  href,
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}) {
  const classes = cx(
    'inline-flex items-center justify-center font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-45',
    BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.primary,
    BUTTON_SIZES[size] || BUTTON_SIZES.md,
    className
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    );
  }

  const Component = as || 'button';
  return (
    <Component className={classes} {...props} type={Component === 'button' ? props.type || 'button' : props.type}>
      {children}
    </Component>
  );
}

export function LogoMark({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="6.25" stroke="currentColor" strokeWidth="1.1" opacity="0.5" />
      <circle cx="12" cy="12" r="1.15" fill="currentColor" />
      <path d="M12 2.25v5.1M12 16.65v5.1M2.25 12h5.1M16.65 12h5.1" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      <path d="M4.7 4.7l2.4 2.4M16.9 16.9l2.4 2.4M19.3 4.7l-2.4 2.4M7.1 16.9l-2.4 2.4" stroke="currentColor" strokeWidth="0.9" opacity="0.35" strokeLinecap="round" />
    </svg>
  );
}

export function PageHeader({ eyebrow, title, description, actions, className }) {
  return (
    <header
      className={cx(
        'flex flex-col gap-5 border-b border-line pb-6 lg:flex-row lg:items-end lg:justify-between',
        className
      )}
    >
      <div className="max-w-3xl">
        {eyebrow && <div className="eyebrow mb-3">{eyebrow}</div>}
        <h1 className="font-display text-[30px] font-medium leading-[1.05] tracking-[-0.03em] text-ink sm:text-[38px]">
          {title}
        </h1>
        {description && (
          <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-muted">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function SectionHeading({ eyebrow, title, description, action, className }) {
  return (
    <div className={cx('flex flex-wrap items-end justify-between gap-4', className)}>
      <div>
        {eyebrow && <div className="eyebrow mb-2.5">{eyebrow}</div>}
        <h2 className="font-display text-xl font-medium tracking-[-0.02em] text-ink sm:text-2xl">
          {title}
        </h2>
        {description && <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatTile({ label, value, hint, emphasis = false, className, icon: Icon }) {
  return (
    <div className={cx('panel p-4 sm:p-5', className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="eyebrow">{label}</span>
        {Icon && <Icon className="h-3.5 w-3.5 text-faint" strokeWidth={1.6} />}
      </div>
      <div
        className={cx(
          'mono mt-3 truncate text-[24px] font-medium leading-none sm:text-[28px]',
          emphasis ? 'text-accent' : 'text-ink'
        )}
      >
        {value}
      </div>
      {hint && <div className="mt-2.5 text-[11px] leading-relaxed text-faint">{hint}</div>}
    </div>
  );
}

const BADGE_TONES = {
  neutral: 'border-line bg-white/[0.03] text-muted',
  accent: 'border-accent/25 bg-accent/[0.08] text-accent',
  ok: 'border-ok/25 bg-ok/[0.08] text-ok',
  warn: 'border-warn/25 bg-warn/[0.08] text-warn',
  danger: 'border-danger/25 bg-danger/[0.08] text-danger',
};

export function Badge({ children, tone = 'neutral', className }) {
  return (
    <span
      className={cx(
        'inline-flex h-5 items-center gap-1 rounded border px-1.5 font-mono text-[9px] font-medium uppercase tracking-[0.08em]',
        BADGE_TONES[tone] || BADGE_TONES.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}

export function Segmented({ options, value, onChange, className, size = 'md' }) {
  return (
    <div
      className={cx(
        'inline-flex rounded-lg border border-line bg-black/20 p-0.5',
        className
      )}
      role="group"
    >
      {options.map((option) => {
        const id = option.id ?? option.value ?? option;
        const label = option.label ?? option;
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange?.(id)}
            aria-pressed={active}
            className={cx(
              'rounded-[6px] font-medium transition-colors',
              size === 'sm' ? 'px-2.5 py-1 text-[10.5px]' : 'px-3 py-1.5 text-[11.5px]',
              active ? 'bg-white/[0.08] text-ink' : 'text-faint hover:text-ink'
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({ checked, onChange, label, description, className }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      onClick={() => onChange?.(!checked)}
      className={cx(
        'flex w-full items-center justify-between gap-4 rounded-lg border border-line bg-black/20 p-3 text-left transition-colors hover:border-line-strong',
        className
      )}
    >
      <span>
        <span className="block text-[12px] font-medium text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-[11px] leading-relaxed text-faint">{description}</span>}
      </span>
      <span
        className={cx(
          'relative h-[18px] w-8 shrink-0 rounded-full border transition-colors',
          checked ? 'border-accent/60 bg-accent/25' : 'border-line-strong bg-white/[0.03]'
        )}
      >
        <span
          className={cx(
            'absolute top-[2px] h-3 w-3 rounded-full transition-all',
            checked ? 'left-[15px] bg-accent' : 'left-[2px] bg-faint'
          )}
        />
      </span>
    </button>
  );
}

export function RangeControl({
  label,
  value,
  valueLabel,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  className,
  hint,
}) {
  return (
    <div className={className}>
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <span className="text-[11.5px] text-muted">{label}</span>
        <span className="mono text-[11.5px] font-medium text-ink">{valueLabel ?? value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange?.(Number(event.target.value))}
        className="range"
      />
      {hint && <p className="mt-1 text-[10.5px] leading-relaxed text-faint">{hint}</p>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cx('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      {Icon && (
        <div className="mb-4 grid h-10 w-10 place-items-center rounded-full border border-line bg-white/[0.02]">
          <Icon className="h-4 w-4 text-faint" strokeWidth={1.6} />
        </div>
      )}
      <p className="font-display text-base font-medium text-ink">{title}</p>
      {description && <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-faint">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function InlineStat({ label, value, className }) {
  return (
    <div className={className}>
      <span className="eyebrow block">{label}</span>
      <span className="mono mt-1.5 block text-sm font-medium text-ink">{value}</span>
    </div>
  );
}

"use client";

import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

/** Scrolls the phone screen back to the top whenever `screenKey` changes. */
export function useScrollTopOn(screenKey: string) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.closest(".phone-screen");
    if (el) el.scrollTop = 0;
    else window.scrollTo({ top: 0 });
  }, [screenKey]);
  return ref;
}

export function Icon({ name, className = "", filled = false }: { name: string; className?: string; filled?: boolean }) {
  return (
    <span className={`material-symbols-outlined ${filled ? "filled" : ""} ${className}`} aria-hidden="true">
      {name}
    </span>
  );
}

type Tone = "success" | "warning" | "error" | "neutral";
const toneClass: Record<Tone, string> = {
  success: "bg-primary-container text-on-primary-container",
  warning: "bg-warning-container text-on-warning-container",
  error: "bg-error-container text-on-error-container",
  neutral: "bg-surface-container-low text-neutral-muted",
};
export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span role="status" className={`inline-flex shrink-0 items-center rounded-full px-sm py-xs text-label-sm ${toneClass[tone]}`}>
      {children}
    </span>
  );
}

export function PrimaryButton({ className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-[44px] w-full items-center justify-center gap-sm rounded-md bg-primary px-lg py-md text-label-lg text-on-primary transition-opacity hover:opacity-95 active:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
      {...rest}
    />
  );
}

export function SecondaryButton({ className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-[44px] w-full items-center justify-center gap-sm rounded-md border border-outline-variant bg-surface-container-lowest px-lg py-md text-label-lg text-on-surface transition-colors hover:bg-surface-container-low disabled:opacity-40 ${className}`}
      {...rest}
    />
  );
}

export function BackHeader({ title, onBack, right }: { title: ReactNode; onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 flex items-center gap-sm border-b border-outline-variant bg-surface px-lg py-md">
      {onBack && (
        <button type="button" onClick={onBack} aria-label="Back" className="-ml-sm inline-flex h-9 w-9 items-center justify-center rounded-sm hover:bg-surface-container-low">
          <Icon name="arrow_back" className="text-[22px]" />
        </button>
      )}
      <h1 className="flex-1 truncate text-title-md">{title}</h1>
      {right}
    </header>
  );
}

/** A phone-shaped frame for the side-by-side demo; full-bleed on small screens. */
export function Phone({ label, children, bare = false }: { label?: string; children: ReactNode; bare?: boolean }) {
  if (bare) return <div className="phone-screen mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-surface">{children}</div>;
  return (
    <div className="flex flex-col items-center gap-sm">
      {label && <div className="text-label-md text-on-surface-variant">{label}</div>}
      <div className="phone-shell relative h-[clamp(560px,calc(100dvh-230px),780px)] w-[375px] overflow-hidden rounded-[44px] border-[10px] border-[#1d1f24] bg-surface shadow-xl">
        <div className="phone-screen flex h-full flex-col overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

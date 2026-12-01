"use client";

// A1: the agent's run sheet for a day. One row per slot that has (or had) a
// booking, plus faint "open slot" rows so you can see gaps fill in live.

import { useState } from "react";
import { useDemo } from "@/lib/store";
import { addMin, DAYS, isActive, slotsFor, VIEWING_DAYS, type DayKey, type Property, type State, type Viewing } from "@/lib/model";
import { Badge, Icon, PrimaryButton } from "../ui";

type Row =
  | { kind: "viewing"; time: string; property: Property; viewing: Viewing }
  | { kind: "cancelled"; time: string; property: Property; viewing: Viewing; offeredTo: number | null }
  | { kind: "open"; time: string; property: Property };

function rowsFor(s: State, day: DayKey): Row[] {
  const rows: Row[] = [];
  for (const p of s.properties) {
    for (const time of slotsFor(p, day)) {
      const here = s.viewings.filter((v) => v.propertyId === p.id && v.day === day && v.time === time);
      const active = here.find(isActive);
      if (active) {
        rows.push({ kind: "viewing", time, property: p, viewing: active });
        continue;
      }
      const cancelled = here.sort((a, b) => b.updatedAt - a.updatedAt)[0];
      if (cancelled) {
        const offer = s.offers.find((o) => o.propertyId === p.id && o.day === day && o.time === time && o.status === "open");
        rows.push({ kind: "cancelled", time, property: p, viewing: cancelled, offeredTo: offer ? offer.tenantIds.length : null });
      } else {
        rows.push({ kind: "open", time, property: p });
      }
    }
  }
  return rows.sort((a, b) => a.time.localeCompare(b.time));
}

export function RunSheet({ onSendLink }: { onSendLink: () => void }) {
  const s = useDemo();
  const [day, setDay] = useState<DayKey>("sat");
  const rows = rowsFor(s, day);
  const booked = rows.filter((r) => r.kind === "viewing");
  const confirmed = booked.filter((r) => r.kind === "viewing" && r.viewing.status !== "awaiting").length;
  const awaiting = booked.length - confirmed;
  const i = VIEWING_DAYS.indexOf(day);
  const name = (id: string) => s.tenants.find((t) => t.id === id)?.name ?? "";

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-outline-variant bg-surface px-lg pb-md pt-lg">
        <div className="flex flex-col gap-sm">
          <h1 className="text-headline-lg">{s.clock.day === day ? "Today" : "Viewings"}</h1>
          <div className="flex items-center justify-between gap-sm">
            <DayButton icon="chevron_left" label="Previous day" disabled={i === 0} onClick={() => setDay(VIEWING_DAYS[i - 1])} />
            <span className="text-title-md">{DAYS[day].long}</span>
            <DayButton icon="chevron_right" label="Next day" disabled={i === VIEWING_DAYS.length - 1} onClick={() => setDay(VIEWING_DAYS[i + 1])} />
          </div>
          <p className="text-body-sm tabular-nums text-on-surface-variant">
            {booked.length} viewing{booked.length === 1 ? "" : "s"} · {confirmed} confirmed{awaiting ? ` · ${awaiting} awaiting` : ""}
          </p>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-sm px-lg py-md">
        {rows.length === 0 && <p className="py-xl text-center text-body-sm text-on-surface-variant">No viewing windows on this day.</p>}
        {rows.map((r) => (
          <RunRow key={`${r.property.id}-${r.time}`} row={r} tenantName={name} />
        ))}
      </main>

      <div className="sticky bottom-0 z-10 border-t border-outline-variant bg-surface px-lg py-sm">
        <PrimaryButton onClick={onSendLink}>
          <Icon name="send" className="text-[20px]" />
          Send booking link
        </PrimaryButton>
      </div>
    </>
  );
}

function DayButton({ icon, label, onClick, disabled }: { icon: string; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low disabled:opacity-30"
    >
      <Icon name={icon} className="text-[20px]" />
    </button>
  );
}

function RunRow({ row, tenantName }: { row: Row; tenantName: (id: string) => string }) {
  if (row.kind === "open") {
    return (
      <article className="flex items-center justify-between gap-md rounded-md border border-dashed border-outline-variant px-md py-sm">
        <span className="text-body-sm tabular-nums text-on-surface-variant">
          {row.time} · Open slot · {row.property.shortLabel}
        </span>
      </article>
    );
  }

  const v = row.viewing;
  const recent = Date.now() - v.updatedAt < 4000;
  const muted = row.kind === "cancelled";
  let badge: React.ReactNode;
  let extra: React.ReactNode = null;

  if (row.kind === "cancelled") {
    badge = <Badge tone="error">Cancelled</Badge>;
    extra =
      row.offeredTo !== null ? (
        <p className="flex items-center gap-xs text-body-sm text-neutral-muted">
          <span className="pulse-dot" /> Slot re-offered to {row.offeredTo} waiting tenant{row.offeredTo > 1 ? "s" : ""}
        </p>
      ) : (
        <p className="text-body-sm text-neutral-muted">Slot is free again on the booking link</p>
      );
  } else {
    switch (v.status) {
      case "confirmed":
        badge = <Badge tone="success">Confirmed</Badge>;
        break;
      case "awaiting":
        badge = <Badge tone="warning">Awaiting confirmation</Badge>;
        break;
      case "onway":
        badge = <Badge tone="success">On the way</Badge>;
        break;
      case "late":
        badge = <Badge tone="warning">Running late</Badge>;
        extra = (
          <p className="text-label-md tabular-nums text-amber-text">
            Running {v.lateMinutes} min late - arriving {addMin(v.time, v.lateMinutes ?? 0)}
          </p>
        );
        break;
      case "done":
        badge =
          v.verdict === "interested" ? (
            <Badge tone="success">Interested</Badge>
          ) : v.verdict === "maybe" ? (
            <Badge tone="warning">Maybe</Badge>
          ) : v.verdict === "no" ? (
            <Badge tone="neutral">Not for me</Badge>
          ) : (
            <Badge tone="neutral">Viewed</Badge>
          );
        break;
    }
    if (v.fromWaitlist) extra = <><p className="text-label-md text-primary">Filled from waiting list</p>{extra}</>;
    if (v.rebookedFrom) extra = <><p className="text-label-md text-primary">Moved from {v.rebookedFrom}</p>{extra}</>;
  }

  return (
    <article
      key={v.updatedAt}
      className={`flex min-h-[64px] items-start justify-between gap-md rounded-md border border-outline-variant p-md ${
        muted ? "bg-surface-container-low" : "bg-surface-container-lowest"
      } ${recent ? "flash" : ""}`}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-xs">
        <div className="flex items-center justify-between gap-sm">
          <span className={`text-title-md tabular-nums ${muted ? "text-neutral-muted" : ""}`}>{row.time}</span>
          {badge}
        </div>
        <h2 className={`text-body-lg ${muted ? "text-neutral-muted" : ""}`}>{row.property.label}</h2>
        <p className={`text-body-sm ${muted ? "text-neutral-muted" : "text-on-surface-variant"}`}>{tenantName(v.tenantId)}</p>
        {extra}
      </div>
      <button type="button" aria-label={`Call ${tenantName(v.tenantId)}`} className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-on-surface-variant hover:bg-surface-container-low">
        <Icon name="call" className="text-[18px]" />
      </button>
    </article>
  );
}


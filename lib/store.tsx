"use client";

// The demo's "database". It lives in the browser (localStorage) so the demo
// works with zero setup, and every open tab stays in sync. Every change the
// agent or tenant makes goes through one of the actions below, which is where
// the business rules live (one tenant per slot, waiting-list refills, alerts).

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import {
  addMin,
  arrivalTime,
  DAYS,
  isActive,
  slotsFor,
  toMin,
  type AlertIcon,
  type Channel,
  type DayKey,
  type Message,
  type Property,
  type State,
  type Verdict,
  type Viewing,
} from "./model";
import { seedState } from "./seed";

const KEY = "slotted-demo-v1";
const REFILL_DELAY_MS = 4000; // how long before a waiting tenant "taps" the offered slot

// ---------- tiny external store ----------
let state: State = seedState();
let loaded = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as State;
      if (parsed.version === 1) state = parsed;
    }
  } catch {
    /* ignore: fall back to seed */
  }
}
function save() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}
function update(fn: (s: State) => void) {
  const next = structuredClone(state);
  fn(next);
  state = next;
  save();
  emit();
}

// ---------- helpers used inside actions ----------
const nextId = (s: State, prefix: string) => `${prefix}-${++s.seq}`;
const tenantName = (s: State, id: string) => s.tenants.find((t) => t.id === id)?.name ?? "Tenant";
const firstName = (s: State, id: string) => tenantName(s, id).split(" ")[0];
const prop = (s: State, id: string) => s.properties.find((p) => p.id === id)!;
const slotLabel = (day: DayKey, time: string) => `${DAYS[day].short.split(" ")[0]} ${time}`;

function alert(s: State, icon: AlertIcon, text: string) {
  s.alerts.unshift({ id: nextId(s, "a"), day: s.clock.day, time: s.clock.time, icon, text, read: false });
}
function message(s: State, tenantId: string, body: string, action?: Message["action"]) {
  s.messages.push({ id: nextId(s, "m"), tenantId, day: s.clock.day, time: s.clock.time, body, action });
}
export function slotTaken(s: State, propertyId: string, day: DayKey, time: string) {
  return s.viewings.some((v) => v.propertyId === propertyId && v.day === day && v.time === time && isActive(v));
}
function activeViewingFor(s: State, tenantId: string, propertyId?: string) {
  return s.viewings.find((v) => v.tenantId === tenantId && isActive(v) && (!propertyId || v.propertyId === propertyId));
}

// A slot has just become free. If the property auto-offers, text everyone on
// its waiting list; the first to tap gets it (simulated a few seconds later).
function releaseSlot(s: State, propertyId: string, day: DayKey, time: string, excludeTenantId: string) {
  const p = prop(s, propertyId);
  const waiting = s.waitlist.filter((w) => w.propertyId === propertyId && w.tenantId !== excludeTenantId).map((w) => w.tenantId);
  if (!p.autoOffer || waiting.length === 0) return;
  s.offers.push({ id: nextId(s, "o"), propertyId, day, time, tenantIds: waiting, createdAt: Date.now(), status: "open" });
  for (const t of waiting) {
    message(s, t, `A ${slotLabel(day, time)} viewing just opened at ${p.shortLabel}. First to tap gets it.`);
  }
  alert(s, "event_repeat", `${slotLabel(day, time)} re-offered to ${waiting.length} waiting tenant${waiting.length > 1 ? "s" : ""} - ${p.shortLabel}`);
}

// ---------- actions ----------
export const actions = {
  reset() {
    state = seedState();
    save();
    emit();
  },

  sendLink(propertyId: string, name: string, phone: string, channel: Channel) {
    update((s) => {
      let t = s.tenants.find((t) => t.phone.replace(/\s/g, "") === phone.replace(/\s/g, ""));
      if (!t) {
        t = { id: nextId(s, "t"), name: name.trim() || "New tenant", phone };
        s.tenants.push(t);
      } else if (name.trim()) {
        t.name = name.trim();
      }
      const p = prop(s, propertyId);
      const linkId = nextId(s, "l");
      s.links.unshift({ id: linkId, propertyId, tenantId: t.id, channel, sentDay: s.clock.day, sentTime: s.clock.time, status: "sent" });
      message(s, t.id, `Hi ${t.name.split(" ")[0]}, thanks for calling ${s.agency}. Pick a viewing time for ${p.label} here:`, {
        kind: "booking",
        linkId,
        label: `slotted.app/v/${linkId.replace("l-", "")}`,
      });
      s.demoTenantId = t.id;
    });
  },

  openLink(linkId: string) {
    update((s) => {
      const l = s.links.find((l) => l.id === linkId);
      if (l && l.status === "sent") l.status = "opened";
    });
  },

  /** Tenant books (or moves to) a slot. Returns false if someone else holds it. */
  book(linkId: string, day: DayKey, time: string): boolean {
    let ok = true;
    update((s) => {
      const l = s.links.find((l) => l.id === linkId)!;
      const p = prop(s, l.propertyId);
      if (slotTaken(s, p.id, day, time)) {
        ok = false;
        return;
      }
      const existing = s.viewings.find((v) => v.tenantId === l.tenantId && v.propertyId === p.id && isActive(v) && v.status !== "done");
      const name = tenantName(s, l.tenantId);
      if (existing) {
        existing.status = "cancelled";
        existing.updatedAt = Date.now();
      }
      s.viewings.push({
        id: nextId(s, "v"),
        propertyId: p.id,
        day,
        time,
        tenantId: l.tenantId,
        status: "confirmed",
        rebookedFrom: existing ? slotLabel(existing.day, existing.time) : undefined,
        updatedAt: Date.now(),
      });
      l.status = "booked";
      s.waitlist = s.waitlist.filter((w) => !(w.propertyId === p.id && w.tenantId === l.tenantId));
      if (existing) {
        alert(s, "event_repeat", `${name} rebooked - ${slotLabel(existing.day, existing.time)} to ${slotLabel(day, time)}, ${p.shortLabel}`);
        message(s, l.tenantId, `Moved: you're now booked for ${DAYS[day].short} Dec at ${time}, ${p.shortLabel}.`);
        releaseSlot(s, p.id, existing.day, existing.time, l.tenantId);
      } else {
        alert(s, "event_available", `${name} booked ${slotLabel(day, time)} - ${p.shortLabel}`);
        message(s, l.tenantId, `Booked: ${DAYS[day].short} Dec at ${time}, ${p.shortLabel}. Need to change it? Use the same link any time.`);
      }
    });
    return ok;
  },

  joinWaitlist(linkId: string) {
    update((s) => {
      const l = s.links.find((l) => l.id === linkId)!;
      if (s.waitlist.some((w) => w.propertyId === l.propertyId && w.tenantId === l.tenantId)) return;
      s.waitlist.push({ propertyId: l.propertyId, tenantId: l.tenantId });
      alert(s, "group_add", `${tenantName(s, l.tenantId)} joined the waiting list - ${prop(s, l.propertyId).shortLabel}`);
    });
  },

  onMyWay(viewingId: string) {
    update((s) => {
      const v = s.viewings.find((v) => v.id === viewingId)!;
      v.status = "onway";
      v.lateMinutes = undefined;
      v.updatedAt = Date.now();
      alert(s, "directions_walk", `${tenantName(s, v.tenantId)} is on the way - ${prop(s, v.propertyId).shortLabel} ${v.time}`);
    });
  },

  runningLate(viewingId: string, minutes: number) {
    update((s) => {
      const v = s.viewings.find((v) => v.id === viewingId)!;
      v.status = "late";
      v.lateMinutes = minutes;
      v.updatedAt = Date.now();
      alert(s, "schedule", `${tenantName(s, v.tenantId)} running ${minutes} min late - arriving ${addMin(v.time, minutes)}`);
    });
  },

  cancel(viewingId: string) {
    update((s) => {
      const v = s.viewings.find((v) => v.id === viewingId)!;
      if (!isActive(v)) return;
      v.status = "cancelled";
      v.updatedAt = Date.now();
      const p = prop(s, v.propertyId);
      alert(s, "event_busy", `${tenantName(s, v.tenantId)} cancelled ${slotLabel(v.day, v.time)} - ${p.shortLabel}`);
      releaseSlot(s, v.propertyId, v.day, v.time, v.tenantId);
    });
  },

  verdict(viewingId: string, verdict: Verdict) {
    update((s) => {
      const v = s.viewings.find((v) => v.id === viewingId)!;
      v.status = "done";
      v.verdict = verdict;
      v.updatedAt = Date.now();
      const word = verdict === "interested" ? "Interested" : verdict === "maybe" ? "Maybe" : "Not for me";
      alert(s, "thumb_up", `${tenantName(s, v.tenantId)}: ${word} - ${prop(s, v.propertyId).shortLabel}`);
    });
  },

  addProperty(p: Omit<Property, "id">) {
    update((s) => {
      s.properties.push({ ...p, id: nextId(s, "p") });
    });
  },

  markAlertsRead() {
    if (!state.alerts.some((a) => !a.read)) return;
    update((s) => s.alerts.forEach((a) => (a.read = true)));
  },

  // ---------- demo controls (stand-ins for time passing / other people acting) ----------
  skipToViewingMorning() {
    update((s) => {
      const v = s.demoTenantId ? activeViewingFor(s, s.demoTenantId) : undefined;
      if (!v) return;
      s.clock = { day: v.day, time: addMin(v.time, -25) };
      const p = prop(s, v.propertyId);
      message(s, v.tenantId, `Reminder: your viewing at ${p.shortLabel} is today at ${v.time}. Running late or can't make it? Tell us in one tap:`, {
        kind: "day",
        viewingId: v.id,
        label: "Open viewing details",
      });
    });
  },

  skipToAfterViewing() {
    update((s) => {
      const v = s.demoTenantId ? activeViewingFor(s, s.demoTenantId) : undefined;
      if (!v) return;
      s.clock = { day: v.day, time: addMin(arrivalTime(v), 25) };
      v.status = "done";
      v.updatedAt = Date.now();
      const p = prop(s, v.propertyId);
      message(s, v.tenantId, `Thanks for viewing ${p.shortLabel}. How was it? One tap tells ${s.agency}:`, {
        kind: "verdict",
        viewingId: v.id,
        label: "Give your verdict",
      });
    });
  },

  /** Someone other than the demo tenant cancels, to show a waiting-list refill on its own. */
  otherTenantCancels() {
    const v = state.viewings.find((v) => v.id === "v-5" && isActive(v)) ?? state.viewings.find((v) => isActive(v) && v.tenantId !== state.demoTenantId && v.status !== "done");
    if (v) actions.cancel(v.id);
  },

  /** Fill any offers whose delay has passed: first waiting tenant takes the slot. */
  processOffers() {
    const due = state.offers.filter((o) => o.status === "open" && Date.now() - o.createdAt >= REFILL_DELAY_MS);
    if (due.length === 0) return;
    update((s) => {
      for (const o of s.offers.filter((o) => due.some((d) => d.id === o.id))) {
        const p = prop(s, o.propertyId);
        const taker = o.tenantIds.find(
          (t) => s.waitlist.some((w) => w.propertyId === o.propertyId && w.tenantId === t) && !activeViewingFor(s, t, o.propertyId),
        );
        if (!taker || slotTaken(s, o.propertyId, o.day, o.time)) {
          o.status = "expired";
          continue;
        }
        o.status = "filled";
        s.viewings.push({
          id: nextId(s, "v"),
          propertyId: o.propertyId,
          day: o.day,
          time: o.time,
          tenantId: taker,
          status: "confirmed",
          fromWaitlist: true,
          updatedAt: Date.now(),
        });
        s.waitlist = s.waitlist.filter((w) => !(w.propertyId === o.propertyId && w.tenantId === taker));
        message(s, taker, `It's yours: ${slotLabel(o.day, o.time)}, ${p.shortLabel}.`);
        alert(s, "person_check", `Slot filled from waiting list - ${tenantName(s, taker)} took ${slotLabel(o.day, o.time)}, ${p.shortLabel}`);
      }
    });
  },
};

// ---------- React glue ----------
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const seedSnapshot = seedState();

export function useDemo(): State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => seedSnapshot,
  );
}

export function DemoProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    load();
    emit();
    // keep tabs in sync
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY) return;
      try {
        state = e.newValue ? (JSON.parse(e.newValue) as State) : seedState();
        emit();
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("storage", onStorage);
    const timer = window.setInterval(() => actions.processOffers(), 500);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.clearInterval(timer);
    };
  }, []);
  return <>{children}</>;
}

// ---------- read-side helpers for screens ----------
export function minutesUntil(clock: { day: DayKey; time: string }, day: DayKey, time: string) {
  if (clock.day !== day) return null;
  return toMin(time) - toMin(clock.time);
}
export { slotsFor, slotLabel, tenantName, firstName };

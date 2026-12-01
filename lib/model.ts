// The shapes of everything the demo keeps track of, plus small time helpers.
// Plain-English summary: a Property has viewing windows; windows are cut into
// slots; each slot holds at most ONE tenant's Viewing at a time.

export type DayKey = "tue" | "sat" | "sun" | "mon";

export const DAYS: Record<DayKey, { long: string; short: string; dayNum: string }> = {
  tue: { long: "Tuesday 1 December", short: "Tue 1", dayNum: "1" },
  sat: { long: "Saturday 5 December", short: "Sat 5", dayNum: "5" },
  sun: { long: "Sunday 6 December", short: "Sun 6", dayNum: "6" },
  mon: { long: "Monday 7 December", short: "Mon 7", dayNum: "7" },
};

// Days on which viewings can happen in the demo (the agent's run sheet pages through these).
export const VIEWING_DAYS: DayKey[] = ["sat", "sun", "mon"];

export type Window = { day: DayKey; start: string; end: string };

export type Property = {
  id: string;
  label: string; // e.g. "2-bed flat, 14 Station Road HA1"
  shortLabel: string; // e.g. "14 Station Road"
  area: string; // e.g. "Harrow, HA1 2TR"
  rent: number; // pcm
  listingUrl: string;
  slotMinutes: number;
  windows: Window[];
  autoOffer: boolean; // offer cancelled slots to the waiting list automatically
  walkMinutes: number; // used for the "leave in N minutes" card
};

export type Tenant = { id: string; name: string; phone: string };

export type ViewingStatus = "confirmed" | "awaiting" | "late" | "onway" | "cancelled" | "done";
export type Verdict = "interested" | "maybe" | "no";

export type Viewing = {
  id: string;
  propertyId: string;
  day: DayKey;
  time: string; // "HH:MM"
  tenantId: string;
  status: ViewingStatus;
  lateMinutes?: number;
  verdict?: Verdict;
  fromWaitlist?: boolean;
  rebookedFrom?: string; // e.g. "Sat 10:20"
  updatedAt: number; // ms, used to flash the row on the run sheet when it changes
};

export type Offer = {
  id: string;
  propertyId: string;
  day: DayKey;
  time: string;
  tenantIds: string[];
  createdAt: number;
  status: "open" | "filled" | "expired";
};

export type WaitlistEntry = { propertyId: string; tenantId: string };

export type LinkStatus = "sent" | "opened" | "booked";
export type Channel = "SMS" | "WhatsApp" | "Email";
export type BookingLink = {
  id: string;
  propertyId: string;
  tenantId: string;
  channel: Channel;
  sentDay: DayKey;
  sentTime: string;
  status: LinkStatus;
};

export type MessageAction =
  | { kind: "booking"; linkId: string }
  | { kind: "day"; viewingId: string }
  | { kind: "verdict"; viewingId: string };

export type Message = {
  id: string;
  tenantId: string;
  day: DayKey;
  time: string;
  body: string;
  action?: MessageAction & { label: string };
};

export type AlertIcon =
  | "event_available"
  | "event_repeat"
  | "event_busy"
  | "person_check"
  | "schedule"
  | "directions_walk"
  | "thumb_up"
  | "group_add"
  | "send";

export type Alert = {
  id: string;
  day: DayKey;
  time: string;
  icon: AlertIcon;
  text: string;
  read: boolean;
};

export type Clock = { day: DayKey; time: string };

export type State = {
  version: number;
  seq: number;
  clock: Clock;
  agency: string;
  properties: Property[];
  tenants: Tenant[];
  viewings: Viewing[];
  offers: Offer[];
  waitlist: WaitlistEntry[];
  links: BookingLink[];
  messages: Message[];
  alerts: Alert[];
  demoTenantId: string | null; // whose phone the "tenant phone" shows
};

// ---------- time helpers ----------
export const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
export const fromMin = (n: number) => {
  const h = Math.floor(n / 60);
  const m = n % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};
export const addMin = (t: string, n: number) => fromMin(toMin(t) + n);

export function slotsFor(p: Property, day: DayKey): string[] {
  const out: string[] = [];
  for (const w of p.windows.filter((w) => w.day === day)) {
    for (let t = toMin(w.start); t + p.slotMinutes <= toMin(w.end); t += p.slotMinutes) out.push(fromMin(t));
  }
  return out.sort();
}

export function daysFor(p: Property): DayKey[] {
  return VIEWING_DAYS.filter((d) => p.windows.some((w) => w.day === d));
}

export const isActive = (v: Viewing) => v.status !== "cancelled";

export function arrivalTime(v: Viewing) {
  return v.status === "late" && v.lateMinutes ? addMin(v.time, v.lateMinutes) : v.time;
}

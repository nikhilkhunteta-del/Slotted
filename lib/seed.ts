import type { Property, State, Tenant, Viewing } from "./model";

// Sample data for the demo. Rules it follows so the story stays believable:
//  - one tenant per slot, and no tenant appears in two places at once
//  - one agent does every viewing, so no two viewings overlap on a day
//  - 14 Station Road has a free 10:20 slot on Saturday for the demo tenant to book

const P = (p: Omit<Property, "autoOffer" | "listingUrl"> & Partial<Property>): Property => ({
  autoOffer: true,
  listingUrl: "https://www.rightmove.co.uk/properties/154829301",
  ...p,
});

const properties: Property[] = [
  P({
    id: "p-station",
    label: "2-bed flat, 14 Station Road HA1",
    shortLabel: "14 Station Road",
    area: "Harrow, HA1 2TR",
    rent: 1850,
    slotMinutes: 20,
    walkMinutes: 14,
    windows: [
      { day: "sat", start: "10:00", end: "11:20" },
      { day: "sun", start: "11:00", end: "12:00" },
      { day: "mon", start: "17:30", end: "18:30" },
    ],
  }),
  P({
    id: "p-market",
    label: "1-bed flat, 8 Market Street HA1",
    shortLabel: "8 Market Street",
    area: "Harrow, HA1 1BG",
    rent: 1350,
    slotMinutes: 30,
    walkMinutes: 9,
    windows: [{ day: "sat", start: "11:30", end: "12:00" }],
  }),
  P({
    id: "p-victoria",
    label: "Studio, 5a Victoria Terrace HA1",
    shortLabel: "5a Victoria Terrace",
    area: "Harrow, HA1 3EW",
    rent: 1050,
    slotMinutes: 30,
    walkMinutes: 11,
    windows: [{ day: "sat", start: "12:15", end: "12:45" }],
  }),
  P({
    id: "p-elm",
    label: "3-bed terrace, 27 Elm Grove HA2",
    shortLabel: "27 Elm Grove",
    area: "Harrow, HA2 0QS",
    rent: 2300,
    slotMinutes: 30,
    walkMinutes: 18,
    windows: [{ day: "sat", start: "13:15", end: "13:45" }],
  }),
  P({
    id: "p-high",
    label: "2-bed flat, 41 High Street HA3",
    shortLabel: "41 High Street",
    area: "Wealdstone, HA3 7AE",
    rent: 1700,
    slotMinutes: 30,
    walkMinutes: 12,
    windows: [{ day: "sat", start: "14:00", end: "14:30" }],
  }),
  P({
    id: "p-oak",
    label: "3-bed semi, 19 Oakfield Road HA2",
    shortLabel: "19 Oakfield Road",
    area: "Harrow, HA2 8LP",
    rent: 2150,
    slotMinutes: 30,
    walkMinutes: 16,
    windows: [{ day: "sat", start: "15:00", end: "15:30" }],
  }),
  P({
    id: "p-london",
    label: "1-bed flat, 62 London Road HA1",
    shortLabel: "62 London Road",
    area: "Harrow, HA1 3JJ",
    rent: 1400,
    slotMinutes: 30,
    walkMinutes: 10,
    windows: [{ day: "sat", start: "16:00", end: "16:30" }],
  }),
];

const names: [string, string, string][] = [
  ["t-hannah", "Hannah Patel", "07700 900184"],
  ["t-oliver", "Oliver Bennett", "07700 900233"],
  ["t-priya", "Priya Nair", "07700 900517"],
  ["t-liam", "Liam Murphy", "07700 900329"],
  ["t-marcus", "Marcus Reid", "07700 900671"],
  ["t-chloe", "Chloe Gallagher", "07700 900745"],
  ["t-daniel", "Daniel Okafor", "07700 900298"],
  ["t-sophie", "Sophie Turner", "07700 900856"],
  ["t-ella", "Ella Brooks", "07700 900903"],
  // waiting lists
  ["t-tom", "Tom Bradley", "07700 900117"],
  ["t-mei", "Mei Lin", "07700 900462"],
  ["t-aisha", "Aisha Rahman", "07700 900538"],
  ["t-ravi", "Ravi Shah", "07700 900614"],
  ["t-grace", "Grace Kim", "07700 900780"],
  // links sent but not booked yet
  ["t-noah", "Noah Price", "07700 900349"],
  ["t-zara", "Zara Ahmed", "07700 900925"],
];
const tenants: Tenant[] = names.map(([id, name, phone]) => ({ id, name, phone }));

const V = (id: string, propertyId: string, day: Viewing["day"], time: string, tenantId: string, status: Viewing["status"] = "confirmed"): Viewing => ({
  id,
  propertyId,
  day,
  time,
  tenantId,
  status,
  updatedAt: 0,
});

const viewings: Viewing[] = [
  V("v-1", "p-station", "sat", "10:00", "t-hannah"),
  // 10:20 Sat is deliberately left free for the demo tenant
  V("v-2", "p-station", "sat", "10:40", "t-oliver", "awaiting"),
  V("v-3", "p-market", "sat", "11:30", "t-priya", "awaiting"),
  V("v-4", "p-victoria", "sat", "12:15", "t-liam"),
  V("v-5", "p-elm", "sat", "13:15", "t-marcus"),
  V("v-6", "p-high", "sat", "14:00", "t-chloe"),
  V("v-7", "p-oak", "sat", "15:00", "t-daniel"),
  V("v-8", "p-london", "sat", "16:00", "t-sophie"),
  V("v-9", "p-station", "sun", "11:00", "t-ella"),
];

export function seedState(): State {
  return {
    version: 1,
    seq: 100,
    clock: { day: "tue", time: "14:05" },
    agency: "Harrowgate Residential",
    properties,
    tenants,
    viewings,
    offers: [],
    waitlist: [
      { propertyId: "p-station", tenantId: "t-tom" },
      { propertyId: "p-station", tenantId: "t-mei" },
      { propertyId: "p-elm", tenantId: "t-aisha" },
      { propertyId: "p-elm", tenantId: "t-ravi" },
      { propertyId: "p-elm", tenantId: "t-grace" },
    ],
    links: [
      { id: "l-hannah", propertyId: "p-station", tenantId: "t-hannah", channel: "SMS", sentDay: "tue", sentTime: "09:42", status: "booked" },
      { id: "l-ella", propertyId: "p-station", tenantId: "t-ella", channel: "WhatsApp", sentDay: "tue", sentTime: "11:15", status: "booked" },
      { id: "l-noah", propertyId: "p-oak", tenantId: "t-noah", channel: "SMS", sentDay: "tue", sentTime: "12:50", status: "opened" },
      { id: "l-zara", propertyId: "p-high", tenantId: "t-zara", channel: "SMS", sentDay: "tue", sentTime: "13:30", status: "sent" },
    ],
    messages: [],
    alerts: [
      { id: "a-1", day: "tue", time: "11:21", icon: "event_available", text: "Ella Brooks booked Sun 11:00 - 14 Station Road", read: true },
      { id: "a-2", day: "tue", time: "09:47", icon: "event_available", text: "Hannah Patel booked Sat 10:00 - 14 Station Road", read: true },
      { id: "a-3", day: "tue", time: "09:05", icon: "group_add", text: "Mei Lin joined the waiting list - 14 Station Road", read: true },
    ],
    demoTenantId: null,
  };
}

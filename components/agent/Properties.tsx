"use client";

// Properties list + A2 "Add property": the agent pastes the listing link, names
// it, and sets when they are free to do viewings. Slots are cut from those windows.

import { useState } from "react";
import { actions, useDemo } from "@/lib/store";
import { DAYS, isActive, slotsFor, VIEWING_DAYS, type DayKey, type Window } from "@/lib/model";
import { BackHeader, Icon, PrimaryButton, SecondaryButton } from "../ui";

export function PropertyList({ onAdd }: { onAdd: () => void }) {
  const s = useDemo();
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-outline-variant bg-surface px-lg pb-md pt-lg">
        <h1 className="text-headline-lg">Properties</h1>
      </header>
      <main className="flex flex-1 flex-col gap-sm px-lg py-md">
        {s.properties.map((p) => {
          const total = VIEWING_DAYS.reduce((n, d) => n + slotsFor(p, d).length, 0);
          const booked = s.viewings.filter((v) => v.propertyId === p.id && isActive(v)).length;
          const waiting = s.waitlist.filter((w) => w.propertyId === p.id).length;
          return (
            <article key={p.id} className="flex flex-col gap-xs rounded-md border border-outline-variant bg-surface-container-lowest p-md">
              <div className="flex items-start justify-between gap-sm">
                <h2 className="text-body-lg">{p.label}</h2>
                <span className="shrink-0 text-body-sm tabular-nums text-on-surface-variant">£{p.rent.toLocaleString()} pcm</span>
              </div>
              <p className="text-body-sm tabular-nums text-on-surface-variant">
                {booked} of {total} slots booked{waiting ? ` · ${waiting} on waiting list` : ""}
              </p>
            </article>
          );
        })}
      </main>
      <div className="sticky bottom-0 z-10 border-t border-outline-variant bg-surface px-lg py-sm">
        <PrimaryButton onClick={onAdd}>
          <Icon name="add" className="text-[20px]" /> Add property
        </PrimaryButton>
      </div>
    </>
  );
}

export function AddProperty({ onDone }: { onDone: () => void }) {
  const [url, setUrl] = useState("https://www.rightmove.co.uk/properties/154900218");
  const [label, setLabel] = useState("2-bed flat, 3 Kenton Lane HA3");
  const [rent, setRent] = useState("1650");
  const [day, setDay] = useState<DayKey>("sat");
  const [windows, setWindows] = useState<Window[]>([{ day: "sat", start: "17:00", end: "18:00" }]);
  const [slot, setSlot] = useState(20);
  const [autoOffer, setAutoOffer] = useState(true);
  const urlOk = /rightmove\.co\.uk|zoopla\.co\.uk/.test(url);
  const dayWindows = windows.filter((w) => w.day === day);

  const setWin = (idx: number, patch: Partial<Window>) => {
    const target = dayWindows[idx];
    setWindows(windows.map((w) => (w === target ? { ...w, ...patch } : w)));
  };

  const save = () => {
    const street = label.split(",").slice(-1)[0].trim().replace(/\s+[A-Z]{1,2}\d.*$/, "");
    actions.addProperty({
      label,
      shortLabel: street || label,
      area: "Harrow",
      rent: Number(rent) || 0,
      listingUrl: url,
      slotMinutes: slot,
      windows: windows.filter((w) => w.start < w.end),
      autoOffer,
      walkMinutes: 12,
    });
    onDone();
  };

  return (
    <>
      <BackHeader title="Add property" onBack={onDone} />
      <main className="flex flex-1 flex-col gap-xl px-lg py-lg">
        <section className="flex flex-col gap-md">
          <label className="flex flex-col gap-xs">
            <span className="text-label-md text-on-surface-variant">Rightmove or Zoopla listing URL</span>
            <input value={url} onChange={(e) => setUrl(e.target.value)} className="rounded-md border border-outline-variant bg-surface-container-lowest px-md py-md text-body-sm" />
            {urlOk && (
              <span className="flex items-center gap-xs text-label-md text-primary">
                <Icon name="check_circle" className="text-[16px]" filled /> Link saved
              </span>
            )}
          </label>
          <label className="flex flex-col gap-xs">
            <span className="text-label-md text-on-surface-variant">Short label</span>
            <input value={label} onChange={(e) => setLabel(e.target.value)} className="rounded-md border border-outline-variant bg-surface-container-lowest px-md py-md text-body-lg" />
          </label>
          <label className="flex flex-col gap-xs">
            <span className="text-label-md text-on-surface-variant">Rent (£ pcm)</span>
            <input value={rent} inputMode="numeric" onChange={(e) => setRent(e.target.value)} className="rounded-md border border-outline-variant bg-surface-container-lowest px-md py-md text-body-lg tabular-nums" />
          </label>
        </section>

        <section className="flex flex-col gap-md">
          <h2 className="text-title-md">Viewing windows</h2>
          <div className="grid grid-cols-3 gap-xs">
            {VIEWING_DAYS.map((d) => {
              const has = windows.some((w) => w.day === d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDay(d)}
                  className={`rounded-sm border py-sm text-label-md ${
                    d === day ? "border-primary bg-primary text-on-primary" : "border-outline-variant bg-surface-container-lowest"
                  }`}
                >
                  {DAYS[d].short}
                  {has && d !== day ? " ·" : ""}
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-sm rounded-md border border-outline-variant bg-surface-container-lowest p-md">
            {dayWindows.length === 0 && <p className="text-body-sm text-on-surface-variant">No viewings on {DAYS[day].long}.</p>}
            {dayWindows.map((w, i) => (
              <div key={i} className="flex items-center gap-sm">
                <input type="time" step={300} value={w.start} onChange={(e) => setWin(i, { start: e.target.value })} className="rounded-sm border border-outline-variant px-sm py-xs tabular-nums" />
                <span className="text-on-surface-variant">to</span>
                <input type="time" step={300} value={w.end} onChange={(e) => setWin(i, { end: e.target.value })} className="rounded-sm border border-outline-variant px-sm py-xs tabular-nums" />
                <button type="button" aria-label="Remove window" onClick={() => setWindows(windows.filter((x) => x !== w))} className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-sm hover:bg-surface-container-low">
                  <Icon name="close" className="text-[18px]" />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => setWindows([...windows, { day, start: "10:00", end: "11:00" }])} className="flex items-center gap-xs self-start text-label-md text-primary">
              <Icon name="add" className="text-[18px]" /> Add window
            </button>
          </div>

          <div className="flex items-center justify-between gap-sm">
            <span className="text-body-lg">Slot length</span>
            <div className="flex gap-xs rounded-md bg-surface-container-low p-xs">
              {[15, 20, 30].map((m) => (
                <button key={m} type="button" onClick={() => setSlot(m)} className={`rounded-sm px-md py-xs text-label-md ${slot === m ? "bg-surface-container-lowest shadow-sm" : "text-on-surface-variant"}`}>
                  {m} min
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="flex items-center justify-between gap-md rounded-md border border-outline-variant bg-surface-container-lowest p-md">
          <div>
            <div className="text-body-lg">Auto-offer cancelled slots</div>
            <div className="text-body-sm text-on-surface-variant">Text the waiting list automatically</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={autoOffer}
            onClick={() => setAutoOffer(!autoOffer)}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${autoOffer ? "bg-primary" : "bg-outline-variant"}`}
          >
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${autoOffer ? "left-6" : "left-1"}`} />
          </button>
        </section>
      </main>
      <div className="sticky bottom-0 z-10 flex gap-sm border-t border-outline-variant bg-surface px-lg py-sm">
        <SecondaryButton onClick={onDone} className="w-1/3">
          Cancel
        </SecondaryButton>
        <PrimaryButton onClick={save} disabled={!label.trim() || windows.length === 0}>
          Save and publish
        </PrimaryButton>
      </div>
    </>
  );
}

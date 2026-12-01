"use client";

// A4: a plain feed of everything tenants did without phoning the office.

import { useEffect } from "react";
import { actions, useDemo } from "@/lib/store";
import { DAYS, type Alert, type DayKey } from "@/lib/model";
import { Icon } from "../ui";

export function Alerts() {
  const s = useDemo();
  // mark as read a moment after the agent opens the tab, so the unread dots are visible first
  useEffect(() => {
    const t = setTimeout(() => actions.markAlertsRead(), 2500);
    return () => clearTimeout(t);
  }, [s.alerts.length]);

  const groups: [DayKey, Alert[]][] = [];
  for (const a of s.alerts) {
    const g = groups.find(([d]) => d === a.day);
    if (g) g[1].push(a);
    else groups.push([a.day, [a]]);
  }

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-outline-variant bg-surface px-lg pb-md pt-lg">
        <h1 className="text-headline-lg">Alerts</h1>
        <p className="mt-xs text-body-sm text-on-surface-variant">Changes tenants made themselves. No phone calls.</p>
      </header>
      <main className="flex flex-1 flex-col gap-lg px-lg py-md">
        {groups.map(([day, list]) => (
          <section key={day} className="flex flex-col gap-sm">
            <h2 className="text-label-md text-on-surface-variant">{day === s.clock.day ? "Today" : DAYS[day].long}</h2>
            <div className="flex flex-col divide-y divide-outline-variant overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest">
              {list.map((a) => (
                <article key={a.id} className={`flex items-start gap-md px-md py-md ${a.read ? "" : "bg-primary-container/40"}`}>
                  <Icon name={a.icon} className={`mt-[1px] text-[20px] ${a.read ? "text-on-surface-variant" : "text-primary"}`} />
                  <p className={`flex-1 text-body-sm ${a.read ? "text-on-surface-variant" : "font-medium text-on-surface"}`}>{a.text}</p>
                  <span className="shrink-0 text-label-md tabular-nums text-on-surface-variant">{a.time}</span>
                  {!a.read && <span className="mt-[6px] h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                </article>
              ))}
            </div>
          </section>
        ))}
      </main>
    </>
  );
}

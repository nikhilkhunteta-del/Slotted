"use client";

// The strip above the two phones. These buttons stand in for things the demo
// can't show for real: time passing, and other tenants acting.

import { actions, useDemo } from "@/lib/store";
import { DAYS, isActive } from "@/lib/model";
import { Icon } from "./ui";

export function DemoControls() {
  const s = useDemo();
  const mine = s.demoTenantId ? s.viewings.find((v) => v.tenantId === s.demoTenantId && isActive(v)) : undefined;
  const otherCancelled = !s.viewings.some((v) => v.id === "v-5" && isActive(v));

  const steps = [
    { n: 1, text: "Agent sends the booking link", done: !!s.demoTenantId },
    { n: 2, text: "Tenant books a slot", done: !!mine },
    { n: 3, text: "Viewing morning: tenant runs late or cancels", done: !!mine && mine.status !== "confirmed" },
    { n: 4, text: "After the viewing: one-tap verdict", done: !!mine?.verdict },
  ];

  return (
    <div className="flex w-full flex-col gap-md rounded-lg border border-outline-variant bg-surface-container-lowest p-md md:p-lg">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex items-center gap-sm">
          <Icon name="schedule" className="text-[20px] text-on-surface-variant" />
          <span className="hidden text-label-md text-on-surface-variant md:inline">Demo clock</span>
          <span className="text-title-md tabular-nums">
            {DAYS[s.clock.day].long}, {s.clock.time}
          </span>
        </div>
        <div className="grid w-full grid-cols-2 gap-sm md:flex md:w-auto md:flex-wrap">
          <Ctl icon="wb_sunny" disabled={!mine || mine.status === "done"} onClick={actions.skipToViewingMorning}>
            Skip to viewing morning
          </Ctl>
          <Ctl icon="done_all" disabled={!mine || mine.status === "done"} onClick={actions.skipToAfterViewing}>
            Skip to after the viewing
          </Ctl>
          <Ctl icon="event_busy" disabled={otherCancelled} onClick={actions.otherTenantCancels}>
            Another tenant cancels
          </Ctl>
          <Ctl icon="restart_alt" onClick={actions.reset}>
            Reset demo
          </Ctl>
        </div>
      </div>
      <ol className="hidden gap-sm md:grid md:grid-cols-4">
        {steps.map((st) => (
          <li key={st.n} className={`flex items-center gap-sm text-body-sm ${st.done ? "text-primary" : "text-on-surface-variant"}`}>
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-label-sm ${st.done ? "bg-primary text-on-primary" : "bg-surface-container-low"}`}>
              {st.done ? <Icon name="check" className="text-[14px]" /> : st.n}
            </span>
            {st.text}
          </li>
        ))}
      </ol>
      <p className="text-body-sm text-on-surface-variant">All messages are simulated. Nothing is sent to real phones.</p>
    </div>
  );
}

function Ctl({ icon, children, onClick, disabled }: { icon: string; children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center justify-center gap-xs rounded-sm border border-outline-variant bg-surface px-md py-sm text-label-md hover:bg-surface-container-low disabled:opacity-40"
    >
      <Icon name={icon} className="text-[18px]" />
      {children}
    </button>
  );
}

"use client";

// The demo: agent phone and tenant phone side by side, with demo controls above.
// On a narrow screen you switch between the two phones with tabs.

import { useEffect, useState } from "react";
import { AgentApp } from "@/components/agent/AgentApp";
import { TenantApp } from "@/components/tenant/TenantApp";
import { DemoControls } from "@/components/DemoControls";
import { Phone } from "@/components/ui";
import { useDemo } from "@/lib/store";

export default function DemoPage() {
  const s = useDemo();
  const [view, setView] = useState<"agent" | "tenant">("agent");
  const wide = useWide();
  const tenant = s.tenants.find((t) => t.id === s.demoTenantId);
  const tenantLabel = tenant ? `Tenant · ${tenant.name}'s phone` : "Tenant's phone";

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1100px] flex-col gap-md px-lg py-md md:gap-lg md:py-lg">
      <div className="flex items-baseline justify-between gap-md">
        <h1 className="text-title-md md:text-headline-lg">
          Slotted <span className="hidden font-normal text-on-surface-variant md:inline">· your reminders already go out. Now tenants can answer them.</span>
        </h1>
      </div>
      <DemoControls />

      {/* wide screens: both phones */}
      {wide ? (
      <div className="flex justify-center gap-2xl">
        <Phone label={`Agent · ${s.agency}`}>
          <AgentApp />
        </Phone>
        <Phone label={tenantLabel}>
          <TenantApp />
        </Phone>
      </div>
      ) : (
      <div className="flex flex-col gap-md">
        <div className="grid grid-cols-2 gap-xs rounded-md bg-surface-container-low p-xs">
          {(["agent", "tenant"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`rounded-sm py-sm text-label-md ${view === v ? "bg-surface-container-lowest shadow-sm" : "text-on-surface-variant"}`}
            >
              {v === "agent" ? "Agent phone" : "Tenant phone"}
            </button>
          ))}
        </div>
        <div className="overflow-hidden rounded-lg border border-outline-variant">
          <div className={view === "agent" ? "flex min-h-[70dvh] flex-col" : "hidden"}>
            <AgentApp />
          </div>
          <div className={view === "tenant" ? "flex min-h-[70dvh] flex-col" : "hidden"}>
            <TenantApp />
          </div>
        </div>
      </div>
      )}
    </div>
  );
}

function useWide() {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 820px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

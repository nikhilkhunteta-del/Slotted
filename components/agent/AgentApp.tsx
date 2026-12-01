"use client";

import { useState } from "react";
import { useDemo } from "@/lib/store";
import { Icon, useScrollTopOn } from "../ui";
import { RunSheet } from "./RunSheet";
import { SendLink } from "./SendLink";
import { AddProperty, PropertyList } from "./Properties";
import { Alerts } from "./Alerts";

type Screen = "today" | "send" | "properties" | "add-property" | "alerts";

export function AgentApp() {
  const s = useDemo();
  const [screen, setScreen] = useState<Screen>("today");
  const unread = s.alerts.filter((a) => !a.read).length;
  const top = useScrollTopOn(screen);
  const tab = screen === "send" ? "today" : screen === "add-property" ? "properties" : screen;

  return (
    <div ref={top} className="flex min-h-full flex-1 flex-col">
      <div className="flex flex-1 flex-col">
        {screen === "today" && <RunSheet onSendLink={() => setScreen("send")} />}
        {screen === "send" && <SendLink onBack={() => setScreen("today")} onSent={() => setScreen("today")} />}
        {screen === "properties" && <PropertyList onAdd={() => setScreen("add-property")} />}
        {screen === "add-property" && <AddProperty onDone={() => setScreen("properties")} />}
        {screen === "alerts" && <Alerts />}
      </div>

      {screen !== "send" && screen !== "add-property" && (
        <nav aria-label="Agent navigation" className="sticky bottom-0 z-30 border-t border-outline-variant bg-surface-container-lowest">
          <div className="grid grid-cols-3 px-xs py-xs">
            <Tab icon="calendar_today" label="Today" active={tab === "today"} onClick={() => setScreen("today")} />
            <Tab icon="apartment" label="Properties" active={tab === "properties"} onClick={() => setScreen("properties")} />
            <Tab icon="notifications" label="Alerts" active={tab === "alerts"} onClick={() => setScreen("alerts")} badge={unread} />
          </div>
        </nav>
      )}
    </div>
  );
}

function Tab({ icon, label, active, onClick, badge }: { icon: string; label: string; active: boolean; onClick: () => void; badge?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`relative flex flex-col items-center justify-center gap-xs py-xs ${active ? "text-primary" : "text-on-surface-variant hover:text-on-surface"}`}
    >
      <span className="relative">
        <Icon name={icon} className="text-[22px]" filled={active} />
        {!!badge && (
          <span className="absolute -right-2 -top-1 min-w-[16px] rounded-full bg-error px-[4px] text-center text-[10px] font-semibold leading-4 text-white">{badge}</span>
        )}
      </span>
      <span className="text-label-sm">{label}</span>
    </button>
  );
}

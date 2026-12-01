"use client";

// A3: after qualifying the tenant on the phone, the agent picks the property,
// types the mobile number and sends the booking link. Messages are simulated:
// nothing is actually texted; it appears on the tenant phone in the demo.

import { useState } from "react";
import { actions, useDemo } from "@/lib/store";
import { DAYS, type Channel, type LinkStatus } from "@/lib/model";
import { BackHeader, Icon, PrimaryButton } from "../ui";

const statusStyle: Record<LinkStatus, [string, string]> = {
  booked: ["Booked", "bg-primary-container text-on-primary-container"],
  opened: ["Link opened", "bg-warning-container text-on-warning-container"],
  sent: ["Not opened yet", "bg-surface-container-low text-neutral-muted"],
};

export function SendLink({ onBack, onSent }: { onBack: () => void; onSent: () => void }) {
  const s = useDemo();
  const [propertyId, setPropertyId] = useState("p-station");
  const [name, setName] = useState("James Carter");
  const [phone, setPhone] = useState("07700 900412");
  const [channel, setChannel] = useState<Channel>("SMS");
  const [showPreview, setShowPreview] = useState(false);
  const [sent, setSent] = useState(false);
  const p = s.properties.find((p) => p.id === propertyId) ?? s.properties[0];
  const digits = phone.replace(/\D/g, "");
  const valid = digits.length >= 10;

  const preview = `Hi ${name.split(" ")[0] || "there"}, thanks for calling ${s.agency}. Pick a viewing time for ${p.label} here: slotted.app/v/…`;

  const send = () => {
    actions.sendLink(p.id, name, phone, channel);
    setSent(true);
    setTimeout(() => {
      setSent(false);
      onSent();
    }, 900);
  };

  return (
    <>
      <BackHeader title="Send booking link" onBack={onBack} />
      <main className="flex flex-1 flex-col gap-lg px-lg py-lg">
        <label className="flex flex-col gap-xs">
          <span className="text-label-md text-on-surface-variant">Property</span>
          <div className="relative">
            <select
              value={p.id}
              onChange={(e) => setPropertyId(e.target.value)}
              className="w-full appearance-none rounded-md border border-outline-variant bg-surface-container-lowest px-md py-md pr-xl text-body-lg"
            >
              {s.properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <Icon name="expand_more" className="pointer-events-none absolute right-md top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant" />
          </div>
        </label>

        <label className="flex flex-col gap-xs">
          <span className="text-label-md text-on-surface-variant">Tenant name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-md border border-outline-variant bg-surface-container-lowest px-md py-md text-body-lg"
          />
        </label>

        <label className="flex flex-col gap-xs">
          <span className="text-label-md text-on-surface-variant">Tenant mobile number</span>
          <div className="flex items-center gap-sm rounded-md border-2 border-primary bg-surface-container-lowest px-md py-md">
            <input
              value={phone}
              inputMode="tel"
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-transparent text-[24px] font-semibold tabular-nums tracking-wide outline-none"
            />
            <Icon name="call" className="text-[22px] text-on-surface-variant" />
          </div>
        </label>

        <div className="grid grid-cols-3 gap-xs rounded-md bg-surface-container-low p-xs" role="radiogroup" aria-label="Send by">
          {(["SMS", "WhatsApp", "Email"] as Channel[]).map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={channel === c}
              onClick={() => setChannel(c)}
              className={`rounded-sm py-sm text-label-md ${channel === c ? "bg-surface-container-lowest text-on-surface shadow-sm" : "text-on-surface-variant"}`}
            >
              {c}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowPreview(!showPreview)}
          className="flex items-start justify-between gap-sm rounded-md border border-outline-variant bg-surface-container-lowest px-md py-md text-left"
        >
          <span className={`text-body-sm text-on-surface-variant ${showPreview ? "" : "line-clamp-1"}`}>{preview}</span>
          <Icon name={showPreview ? "expand_less" : "expand_more"} className="shrink-0 text-[20px] text-on-surface-variant" />
        </button>

        <PrimaryButton onClick={send} disabled={!valid || sent}>
          {sent ? (
            <>
              <Icon name="check" className="text-[20px]" /> Sent
            </>
          ) : (
            "Send link"
          )}
        </PrimaryButton>

        <section className="flex flex-col gap-sm">
          <h2 className="text-title-md">Recently sent</h2>
          <div className="flex flex-col divide-y divide-outline-variant rounded-md border border-outline-variant bg-surface-container-lowest">
            {s.links.slice(0, 5).map((l) => {
              const t = s.tenants.find((t) => t.id === l.tenantId);
              const [label, cls] = statusStyle[l.status];
              return (
                <article key={l.id} className="flex items-center justify-between gap-sm px-md py-sm">
                  <div className="min-w-0">
                    <div className="truncate text-body-lg">{t?.name}</div>
                    <div className="text-body-sm tabular-nums text-on-surface-variant">
                      {t?.phone} · {l.sentDay === s.clock.day ? l.sentTime : DAYS[l.sentDay].short}
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full px-sm py-xs text-label-sm ${cls}`}>{label}</span>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </>
  );
}

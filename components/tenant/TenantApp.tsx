"use client";

// Everything the tenant sees. No account, no app install: it starts as a text
// message with a link. Screens: Messages -> T1 booking -> booked -> T4 viewing
// day -> T5 verdict.

import { useEffect, useRef, useState } from "react";
import { actions, minutesUntil, slotTaken, useDemo } from "@/lib/store";
import { addMin, daysFor, DAYS, isActive, slotsFor, toMin, type DayKey, type MessageAction, type State, type Verdict } from "@/lib/model";
import { BackHeader, Icon, PrimaryButton, SecondaryButton, useScrollTopOn } from "../ui";

type Screen =
  | { name: "inbox" }
  | { name: "booking"; linkId: string }
  | { name: "booked"; linkId: string }
  | { name: "day"; viewingId: string }
  | { name: "verdict"; viewingId: string }
  | { name: "thanks"; viewingId: string };

export function TenantApp() {
  const s = useDemo();
  const [screen, setScreenRaw] = useState<Screen>({ name: "inbox" });
  const [banner, setBanner] = useState<string | null>(null);
  const setScreen = (next: Screen) => {
    setBanner(null);
    setScreenRaw(next);
  };
  const tenantId = s.demoTenantId;
  const top = useScrollTopOn(screen.name);
  const mine = s.messages.filter((m) => m.tenantId === tenantId);
  const seen = useRef(mine.length);

  // reset to the inbox whenever the demo tenant changes (new link sent / demo reset)
  useEffect(() => {
    setScreen({ name: "inbox" });
    seen.current = s.messages.filter((m) => m.tenantId === tenantId).length;
  }, [tenantId]); // eslint-disable-line react-hooks/exhaustive-deps

  // pop a notification banner when a new text arrives while on another screen
  useEffect(() => {
    if (mine.length > seen.current) {
      const latest = mine[mine.length - 1];
      seen.current = mine.length;
      if (screen.name !== "inbox") {
        setBanner(latest.body);
        const t = setTimeout(() => setBanner(null), 5000);
        return () => clearTimeout(t);
      }
    }
  }, [mine.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = (a: MessageAction) => {
    if (a.kind === "booking") {
      actions.openLink(a.linkId);
      setScreen({ name: "booking", linkId: a.linkId });
    } else if (a.kind === "day") setScreen({ name: "day", viewingId: a.viewingId });
    else setScreen({ name: "verdict", viewingId: a.viewingId });
  };

  if (!tenantId) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-md px-xl text-center">
        <Icon name="sms" className="text-[40px] text-on-surface-variant" />
        <p className="text-body-lg">No messages yet</p>
        <p className="text-body-sm text-on-surface-variant">On the agent phone, tap “Send booking link”. The text will arrive here.</p>
      </div>
    );
  }

  return (
    <div ref={top} className="relative flex min-h-full flex-1 flex-col">
      {banner && (
        <button
          type="button"
          onClick={() => {
            setBanner(null);
            setScreen({ name: "inbox" });
          }}
          className="banner absolute inset-x-sm top-sm z-50 flex items-start gap-sm rounded-lg bg-on-surface/95 p-md text-left text-white shadow-lg"
        >
          <Icon name="sms" className="mt-[1px] text-[20px]" />
          <span className="flex-1">
            <span className="block text-label-sm opacity-70">{s.agency}</span>
            <span className="line-clamp-2 text-body-sm">{banner}</span>
          </span>
        </button>
      )}
      {screen.name === "inbox" && <Inbox state={s} tenantId={tenantId} onOpen={open} />}
      {screen.name === "booking" && (
        <Booking state={s} linkId={screen.linkId} onBack={() => setScreen({ name: "inbox" })} onBooked={() => setScreen({ name: "booked", linkId: screen.linkId })} />
      )}
      {screen.name === "booked" && (
        <Booked state={s} linkId={screen.linkId} onChange={() => setScreen({ name: "booking", linkId: screen.linkId })} onInbox={() => setScreen({ name: "inbox" })} />
      )}
      {screen.name === "day" && (
        <ViewingDay
          state={s}
          viewingId={screen.viewingId}
          onBack={() => setScreen({ name: "inbox" })}
          onRebook={(linkId) => setScreen({ name: "booking", linkId })}
        />
      )}
      {screen.name === "verdict" && (
        <VerdictScreen state={s} viewingId={screen.viewingId} onDone={() => setScreen({ name: "thanks", viewingId: screen.viewingId })} />
      )}
      {screen.name === "thanks" && <Thanks state={s} viewingId={screen.viewingId} onInbox={() => setScreen({ name: "inbox" })} />}
    </div>
  );
}

// ---------------- Messages (simulated SMS thread) ----------------
function Inbox({ state: s, tenantId, onOpen }: { state: State; tenantId: string; onOpen: (a: MessageAction) => void }) {
  const msgs = s.messages.filter((m) => m.tenantId === tenantId);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // scroll the phone's own screen to the newest text (not the whole page)
    const screen = end.current?.closest(".phone-screen");
    if (screen && screen.scrollHeight > screen.clientHeight) screen.scrollTo({ top: screen.scrollHeight });
  }, [msgs.length]);
  return (
    <>
      <header className="sticky top-0 z-20 flex flex-col items-center gap-xs border-b border-outline-variant bg-surface-container-lowest px-lg pb-sm pt-md">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-label-lg text-on-primary">HR</span>
        <span className="text-label-md">{s.agency}</span>
        <span className="text-label-sm font-normal text-on-surface-variant">Text message</span>
      </header>
      <main className="flex flex-1 flex-col gap-md bg-surface-container-lowest px-md py-lg">
        {msgs.map((m) => (
          <div key={m.id} className="flex flex-col items-start gap-xs">
            <span className="self-center text-label-sm font-normal text-on-surface-variant">
              {DAYS[m.day].short} Dec · {m.time}
            </span>
            <div className="max-w-[85%] rounded-[18px] rounded-bl-[4px] bg-surface-container-low px-md py-sm text-body-lg">
              {m.body}
              {m.action && (
                <button type="button" onClick={() => onOpen(m.action!)} className="mt-xs block text-left font-medium text-primary underline underline-offset-2">
                  {m.action.label}
                </button>
              )}
            </div>
          </div>
        ))}
        <div ref={end} />
      </main>
    </>
  );
}

// ---------------- T1: pick a slot ----------------
function Booking({ state: s, linkId, onBack, onBooked }: { state: State; linkId: string; onBack: () => void; onBooked: () => void }) {
  const link = s.links.find((l) => l.id === linkId)!;
  const p = s.properties.find((p) => p.id === link.propertyId)!;
  const current = s.viewings.find((v) => v.tenantId === link.tenantId && v.propertyId === p.id && isActive(v) && v.status !== "done");
  const days = daysFor(p);
  const firstFree = days.find((d) => slotsFor(p, d).some((t) => !slotTaken(s, p.id, d, t))) ?? days[0];
  const [day, setDay] = useState<DayKey>(current?.day ?? firstFree);
  const [time, setTime] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const onWaitlist = s.waitlist.some((w) => w.propertyId === p.id && w.tenantId === link.tenantId);

  const confirm = () => {
    if (!time) return;
    if (actions.book(linkId, day, time)) onBooked();
    else {
      setError("Someone just took that slot. Pick another.");
      setTime(null);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-20 flex flex-col gap-xs border-b border-outline-variant bg-surface px-lg pb-md pt-md">
        <div className="flex items-center gap-sm">
          <button type="button" onClick={onBack} aria-label="Back to messages" className="-ml-sm inline-flex h-8 w-8 items-center justify-center rounded-sm hover:bg-surface-container-low">
            <Icon name="arrow_back" className="text-[20px]" />
          </button>
          <span className="text-label-md text-on-surface-variant">{s.agency}</span>
        </div>
        <h1 className="text-headline-lg">{p.label}</h1>
        <div className="flex items-center justify-between">
          <span className="text-body-sm tabular-nums text-on-surface-variant">£{p.rent.toLocaleString()} pcm</span>
          <a href={p.listingUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-xs text-label-md text-primary">
            View listing on Rightmove <Icon name="open_in_new" className="text-[16px]" />
          </a>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-md px-lg py-lg">
        {current && (
          <div className="flex flex-col gap-sm rounded-md bg-primary-container p-md text-on-primary-container">
            <p className="text-body-sm">
              You&apos;re booked for <strong>{DAYS[current.day].short} Dec at {current.time}</strong>. Pick a new time below to move it.
            </p>
            {!confirmCancel ? (
              <button type="button" onClick={() => setConfirmCancel(true)} className="self-start text-label-md text-error underline underline-offset-2">
                Cancel my viewing
              </button>
            ) : (
              <div className="flex gap-sm">
                <button
                  type="button"
                  onClick={() => {
                    actions.cancel(current.id);
                    setConfirmCancel(false);
                  }}
                  className="rounded-sm bg-error px-md py-xs text-label-md text-white"
                >
                  Yes, cancel it
                </button>
                <button type="button" onClick={() => setConfirmCancel(false)} className="rounded-sm px-md py-xs text-label-md">
                  Keep it
                </button>
              </div>
            )}
          </div>
        )}

        <h2 className="text-title-md">{current ? "Move to another time" : "Pick a viewing time"}</h2>
        <div className="flex gap-sm overflow-x-auto">
          {days.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDay(d);
                setTime(null);
              }}
              className={`shrink-0 rounded-full border px-lg py-sm text-label-md ${d === day ? "border-primary bg-primary text-on-primary" : "border-outline-variant bg-surface-container-lowest"}`}
            >
              {DAYS[d].short}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-sm">
          {slotsFor(p, day).map((t) => {
            const yours = current?.day === day && current.time === t;
            const taken = !yours && slotTaken(s, p.id, day, t);
            const selected = time === t;
            return (
              <button
                key={t}
                type="button"
                disabled={taken || yours}
                onClick={() => {
                  setTime(t);
                  setError(null);
                }}
                className={`flex min-h-[52px] flex-col items-center justify-center rounded-md border text-label-lg tabular-nums transition-colors ${
                  selected
                    ? "border-primary bg-primary text-on-primary"
                    : yours
                      ? "border-primary bg-primary-container text-on-primary-container"
                      : taken
                        ? "border-outline-variant bg-surface-container-low text-neutral-muted"
                        : "border-outline-variant bg-surface-container-lowest hover:border-primary"
                }`}
              >
                {t}
                {taken && <span className="text-label-sm font-medium">Taken</span>}
                {yours && <span className="text-label-sm font-medium">Yours</span>}
              </button>
            );
          })}
        </div>
        {error && <p className="text-body-sm text-error">{error}</p>}

        <div className="mt-sm text-center text-body-sm text-on-surface-variant">
          {onWaitlist ? (
            <span className="inline-flex items-center gap-xs text-primary">
              <Icon name="check" className="text-[16px]" /> You&apos;re on the waiting list. We&apos;ll text you if a slot opens.
            </span>
          ) : (
            <>
              None of these work?{" "}
              <button type="button" onClick={() => actions.joinWaitlist(linkId)} className="text-primary underline underline-offset-2">
                Join the waiting list
              </button>
            </>
          )}
        </div>
      </main>

      <footer className="sticky bottom-0 z-10 flex flex-col gap-sm border-t border-outline-variant bg-surface px-lg py-md">
        <PrimaryButton onClick={confirm} disabled={!time}>
          {time ? `${current ? "Move to" : "Confirm"} ${time}, ${DAYS[day].short} Dec` : "Pick a time"}
        </PrimaryButton>
        <p className="text-center text-body-sm text-on-surface-variant">Need a different time later? You can change it yourself any time.</p>
      </footer>
    </>
  );
}

function Booked({ state: s, linkId, onChange, onInbox }: { state: State; linkId: string; onChange: () => void; onInbox: () => void }) {
  const link = s.links.find((l) => l.id === linkId)!;
  const p = s.properties.find((p) => p.id === link.propertyId)!;
  const v = s.viewings.find((v) => v.tenantId === link.tenantId && v.propertyId === p.id && isActive(v));
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-lg px-xl text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-container text-primary">
        <Icon name="check" className="text-[36px]" />
      </span>
      <div className="flex flex-col gap-xs">
        <h1 className="text-headline-lg">{v ? "You're booked" : "Viewing cancelled"}</h1>
        {v && (
          <p className="text-body-lg tabular-nums">
            {DAYS[v.day].long} at {v.time}
          </p>
        )}
        <p className="text-body-sm text-on-surface-variant">
          {p.label} · {s.agency}
        </p>
      </div>
      <p className="text-body-sm text-on-surface-variant">We&apos;ll text you a reminder on the day. No account or app needed.</p>
      <div className="flex w-full flex-col gap-sm">
        <SecondaryButton onClick={onChange}>Change or cancel</SecondaryButton>
        <button type="button" onClick={onInbox} className="text-label-md text-primary">
          Back to messages
        </button>
      </div>
    </main>
  );
}

// ---------------- T4: viewing day ----------------
function ViewingDay({ state: s, viewingId, onBack, onRebook }: { state: State; viewingId: string; onBack: () => void; onRebook: (linkId: string) => void }) {
  const v = s.viewings.find((v) => v.id === viewingId)!;
  const p = s.properties.find((p) => p.id === v.propertyId)!;
  const link = s.links.find((l) => l.tenantId === v.tenantId && l.propertyId === v.propertyId);
  const [lateOpen, setLateOpen] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const mins = minutesUntil(s.clock, v.day, v.time);
  const arriveBy = addMin(v.time, -2);
  const leaveIn = mins === null ? null : toMin(arriveBy) - p.walkMinutes - toMin(s.clock.time);

  if (v.status === "cancelled") {
    const moved = s.viewings.find((x) => x.tenantId === v.tenantId && x.propertyId === v.propertyId && isActive(x));
    return (
      <>
        <BackHeader title={DAYS[v.day].long} onBack={onBack} />
        <main className="flex flex-1 flex-col items-center justify-center gap-lg px-xl text-center">
          <Icon name="event_busy" className="text-[40px] text-on-surface-variant" />
          <div className="flex flex-col gap-xs">
            <h1 className="text-headline-lg">{moved ? "Viewing moved" : "Viewing cancelled"}</h1>
            <p className="text-body-sm text-on-surface-variant">
              {moved
                ? `You're now booked for ${DAYS[moved.day].short} Dec at ${moved.time}.`
                : `${s.agency} has been told. No need to call. Your slot has gone to the next person waiting.`}
            </p>
          </div>
          {link && !moved && <PrimaryButton onClick={() => onRebook(link.id)}>Book another time</PrimaryButton>}
        </main>
      </>
    );
  }

  return (
    <>
      <BackHeader
        onBack={onBack}
        title={
          <span className="text-body-sm font-normal text-on-surface-variant">
            {DAYS[v.day].long}
            {mins !== null && mins > 0 ? ` · In ${mins} min` : ""}
          </span>
        }
      />
      <main className="flex flex-1 flex-col gap-lg px-lg py-lg">
        <section className="flex flex-col gap-xs">
          <h1 className="text-[44px] font-semibold leading-[48px] tracking-tight tabular-nums">{v.time}</h1>
          <p className="text-title-md">{p.label}</p>
          <p className="text-body-sm text-on-surface-variant">
            {p.area} · {s.agency}
          </p>
        </section>

        {v.status === "late" || v.status === "onway" ? (
          <section className="flex items-start gap-md rounded-md bg-primary-container p-lg text-on-primary-container">
            <Icon name="check_circle" className="text-[24px]" filled />
            <p className="text-body-lg">
              {v.status === "late"
                ? `The agent knows you're arriving at ${addMin(v.time, v.lateMinutes ?? 0)}.`
                : "The agent knows you're on your way."}
            </p>
          </section>
        ) : (
          leaveIn !== null && (
            <section className="flex items-start gap-md rounded-md bg-surface-container-low p-lg">
              <Icon name="directions_walk" className="text-[24px] text-primary" />
              <p className="text-body-lg">
                {leaveIn > 0 ? `Leave in ${leaveIn} minutes` : "Leave now"} to arrive by {arriveBy} - {p.walkMinutes} min walk
              </p>
            </section>
          )
        )}

        <section className="flex flex-col gap-sm">
          {v.status !== "onway" && <PrimaryButton onClick={() => actions.onMyWay(v.id)}>I&apos;m on my way</PrimaryButton>}
          <SecondaryButton onClick={() => setLateOpen(!lateOpen)} aria-expanded={lateOpen}>
            Running late
          </SecondaryButton>
          {lateOpen && (
            <div className="grid grid-cols-3 gap-sm">
              {[10, 15, 30].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    actions.runningLate(v.id, m);
                    setLateOpen(false);
                  }}
                  className={`rounded-md border py-sm text-label-md tabular-nums ${
                    v.status === "late" && v.lateMinutes === m ? "border-amber bg-warning-container text-on-warning-container" : "border-outline-variant bg-surface-container-lowest"
                  }`}
                >
                  +{m} min
                </button>
              ))}
            </div>
          )}
          {!confirmCancel ? (
            <button type="button" onClick={() => setConfirmCancel(true)} className="py-sm text-label-md text-error">
              Can&apos;t make it
            </button>
          ) : (
            <div className="flex flex-col gap-sm rounded-md border border-error/30 bg-error-container p-md">
              <p className="text-body-sm text-on-error-container">Cancel this viewing? The slot will be offered to people on the waiting list.</p>
              <div className="flex gap-sm">
                <button type="button" onClick={() => actions.cancel(v.id)} className="flex-1 rounded-sm bg-error py-sm text-label-md text-white">
                  Yes, cancel
                </button>
                <button type="button" onClick={() => setConfirmCancel(false)} className="flex-1 rounded-sm bg-surface-container-lowest py-sm text-label-md">
                  Keep it
                </button>
              </div>
            </div>
          )}
          <p className="text-center text-body-sm text-on-surface-variant">The agent is told automatically. Your location is never shared.</p>
        </section>
      </main>
      {link && (
        <footer className="border-t border-outline-variant px-lg py-md text-center">
          <button type="button" onClick={() => onRebook(link.id)} className="text-label-md text-primary underline underline-offset-2">
            Change this viewing
          </button>
        </footer>
      )}
    </>
  );
}

// ---------------- T5: one-tap verdict (simple) ----------------
const VERDICTS: { key: Verdict; label: string; icon: string }[] = [
  { key: "interested", label: "Interested", icon: "thumb_up" },
  { key: "maybe", label: "Maybe", icon: "help" },
  { key: "no", label: "Not for me", icon: "thumb_down" },
];

function VerdictScreen({ state: s, viewingId, onDone }: { state: State; viewingId: string; onDone: () => void }) {
  const v = s.viewings.find((v) => v.id === viewingId)!;
  const p = s.properties.find((p) => p.id === v.propertyId)!;
  const [choice, setChoice] = useState<Verdict | null>(v.verdict ?? null);
  const [note, setNote] = useState("");
  return (
    <>
      <header className="sticky top-0 z-20 flex flex-col gap-xs border-b border-outline-variant bg-surface px-lg pb-md pt-lg">
        <span className="text-label-md text-on-surface-variant">{p.label}</span>
        <h1 className="text-headline-lg">How was it?</h1>
      </header>
      <main className="flex flex-1 flex-col gap-xl px-lg py-lg">
        <section className="flex flex-col gap-md">
          <h2 className="text-title-md">Interested?</h2>
          <div className="grid grid-cols-3 gap-sm">
            {VERDICTS.map((o) => (
              <button
                key={o.key}
                type="button"
                aria-pressed={choice === o.key}
                onClick={() => setChoice(o.key)}
                className={`flex flex-col items-center gap-sm rounded-md border px-sm py-lg text-label-md ${
                  choice === o.key ? "border-primary bg-primary text-on-primary" : "border-outline-variant bg-surface-container-lowest"
                }`}
              >
                <Icon name={o.icon} className="text-[28px]" filled={choice === o.key} />
                {o.label}
              </button>
            ))}
          </div>
        </section>
        <section className="flex flex-col gap-sm">
          <label htmlFor="note" className="text-title-md">
            Your private notes
          </label>
          <textarea
            id="note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Damp patch in back bedroom..."
            className="rounded-md border border-outline-variant bg-surface-container-lowest p-md text-body-lg"
          />
          <p className="text-body-sm text-on-surface-variant">Your verdict goes to the agent. Notes stay private to you.</p>
        </section>
      </main>
      <footer className="sticky bottom-0 border-t border-outline-variant bg-surface px-lg py-md">
        <PrimaryButton
          disabled={!choice}
          onClick={() => {
            actions.verdict(v.id, choice!);
            onDone();
          }}
        >
          Done
        </PrimaryButton>
      </footer>
    </>
  );
}

function Thanks({ state: s, viewingId, onInbox }: { state: State; viewingId: string; onInbox: () => void }) {
  const v = s.viewings.find((v) => v.id === viewingId)!;
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-lg px-xl text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-container text-primary">
        <Icon name="check" className="text-[36px]" />
      </span>
      <h1 className="text-headline-lg">Thanks</h1>
      <p className="text-body-sm text-on-surface-variant">
        {v.verdict === "interested" ? `${s.agency} has your verdict and will be in touch about next steps.` : `${s.agency} has your verdict.`}
      </p>
      <button type="button" onClick={onInbox} className="text-label-md text-primary">
        Back to messages
      </button>
    </main>
  );
}

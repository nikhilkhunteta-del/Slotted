# Slotted: clickable demo

A working demo of one flow: **the agent sends a link, the tenant books, the tenant runs late or cancels, the agent's run sheet updates, and the waiting list refills the gap.**

Every message is simulated. Nothing is sent to a real phone.

## What you'll see

Open the home page. You get two phones side by side, with a strip of demo controls above them.

- **Left phone: the agent.** The tabs are Today (run sheet), Properties, and Alerts.
- **Right phone: the tenant.** It starts as a text-message thread. The tenant never makes an account.

On a narrow screen, like a phone, you switch between the two phones with tabs. To film each phone full screen, use `/agent` and `/tenant`. They share data only when both are open in the same browser.

## The demo script (about 90 seconds)

1. **Agent:** on Today, tap **Send booking link**. James Carter's number is already filled in. Tap **Send link**.
2. **Tenant:** the text arrives. Tap the link. 10:00 and 10:40 show as Taken. Pick **10:20** and tap **Confirm**.
   The agent's run sheet fills the 10:20 gap, and the row glows.
3. **Controls:** tap **Skip to viewing morning**. A reminder text arrives. Tap **Open viewing details**.
4. **Tenant:** tap **Running late**, then **+15 min**. The agent's row changes to "Running 15 min late - arriving 10:35".
5. **Waiting list:** either tap **Can't make it** on the tenant phone, or tap **Another tenant cancels** in the controls.
   The row shows "Slot re-offered to N waiting tenants". After about 4 seconds the first person on the waiting list takes it, and the row shows their name with "Filled from waiting list".
6. **Controls:** tap **Skip to after the viewing**. Tap **Give your verdict**, then **Interested** and **Done**.
7. **Agent:** open **Alerts** to see every change listed with no phone calls. Tap **Reset demo** to start again.

## What's in and what's cut

| Screen | In the demo |
|---|---|
| A1 Run sheet | Yes. It shows every slot, with open slots as dashed rows so you can watch them fill |
| A2 Add property | Yes. A new property's slots appear straight away |
| A3 Send link | Yes. A name field is added. The on-screen keypad is dropped because the phone's own keypad does that job |
| A4 Alerts | Yes |
| T1 Booking | Yes, including "move my booking", "cancel", and "join the waiting list" |
| T4 Viewing day | Yes |
| T5 Verdict | Simple version: verdict plus private notes. No photos or voice notes |
| T2, T3, A5, AI voice fallback, group viewings | Cut |

## Sample data rules

- One tenant per slot. A slot can never hold two people.
- One agent does every viewing, so no two viewings overlap on the same day.
- No tenant is booked in two places at once.
- 14 Station Road leaves 10:20 on Saturday free, so the demo tenant has a slot to book.

## Technical choices, in plain English

- **Next.js** builds the screens. **Vercel** hosts it. To put it online, sign in to vercel.com with GitHub, choose "Add New Project", and pick this repository. There are no settings to change.
- **No Supabase yet, on purpose.** The demo's "database" lives in your browser's own storage. That means it works with zero setup, nobody else's clicks change your demo, and **Reset demo** always takes you back to the start.
  The one thing it can't do is sync two *different* devices, such as the agent on a laptop and the tenant on your real phone. That's when Supabase is needed. Adding it is a small, separate step, and the rules all sit in one file, `lib/store.tsx`, so the screens won't change.
- **Design tokens** come straight from the Stitch screens (`stitch-reference/`), so colours, type and spacing match.

## Where things live

- `lib/seed.ts`: the sample agency, properties, tenants, bookings and waiting lists
- `lib/store.tsx`: the rules (book, move, cancel, running late, waiting-list refill, alerts)
- `components/agent/`: agent screens
- `components/tenant/`: tenant screens
- `components/DemoControls.tsx`: the demo strip (clock, skip buttons, reset)

## Running it locally (optional)

```
npm install
npm run dev
```

Then open http://localhost:3000.

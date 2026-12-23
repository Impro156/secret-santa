"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function NewRoomForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function createRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const values = new FormData(event.currentTarget);
    const supabase = createClient();
    const { data, error: createError } = await supabase.rpc("create_secret_santa_room", {
      p_name: String(values.get("name")),
      p_pin: String(values.get("pin")),
      p_event_date: values.get("event_date") ? String(values.get("event_date")) : undefined,
      p_budget_amount: values.get("budget") ? Number(values.get("budget")) : undefined,
      p_currency_code: String(values.get("currency")),
      p_instructions: String(values.get("instructions") || ""),
    });
    setBusy(false);
    if (createError || !data) {
      setError(createError?.message.includes("PIN") ? "Choose a PIN with 4 to 8 digits." : "Couldn’t create the room. Check the details and try again.");
      return;
    }
    router.push(`/organizer/rooms/${data}`);
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-2xl bg-[#b63e32] px-5 py-3 font-extrabold text-white shadow-lg shadow-[#b63e32]/15 transition hover:-translate-y-0.5 hover:bg-[#9f3228]">＋ Create a room</button>
      {open && <div className="fixed inset-0 z-50 grid place-items-center bg-[#17251f]/45 p-4" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="new-room-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[2rem] bg-[#fffdf7] p-6 shadow-2xl sm:p-8">
          <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-extrabold uppercase tracking-[.18em] text-[#b63e32]">Start something lovely</p><h2 id="new-room-title" className="mt-2 text-2xl font-black">Create your room</h2></div><button aria-label="Close create room form" onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full border border-[#e8e4d8] text-xl">×</button></div>
          <form onSubmit={createRoom} className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-bold sm:col-span-2">Event name<input name="name" required minLength={2} maxLength={100} placeholder="The gang’s gift exchange" className="mt-2 min-h-12 w-full rounded-xl border border-[#d9ded3] bg-white px-4 outline-none focus:border-[#b63e32]" /></label>
            <label className="block text-sm font-bold">Event date<input name="event_date" type="date" className="mt-2 min-h-12 w-full rounded-xl border border-[#d9ded3] bg-white px-4 outline-none focus:border-[#b63e32]" /></label>
            <label className="block text-sm font-bold">Gift budget<input name="budget" type="number" min="0" step="0.01" placeholder="25" className="mt-2 min-h-12 w-full rounded-xl border border-[#d9ded3] bg-white px-4 outline-none focus:border-[#b63e32]" /></label>
            <label className="block text-sm font-bold">Currency<select name="currency" defaultValue="USD" className="mt-2 min-h-12 w-full rounded-xl border border-[#d9ded3] bg-white px-4"><option>USD</option><option>INR</option><option>EUR</option><option>GBP</option><option>CAD</option><option>AUD</option></select></label>
            <label className="block text-sm font-bold">Room PIN<input name="pin" inputMode="numeric" pattern="[0-9]{4,8}" minLength={4} maxLength={8} required placeholder="4–8 digits" className="mt-2 min-h-12 w-full rounded-xl border border-[#d9ded3] bg-white px-4 outline-none focus:border-[#b63e32]" /><span className="mt-1 block text-xs font-medium text-[#788178]">Shared with invitees to keep the room private.</span></label>
            <label className="block text-sm font-bold sm:col-span-2">A note for the group<textarea name="instructions" maxLength={4000} rows={3} placeholder="Anything your friends should know?" className="mt-2 w-full rounded-xl border border-[#d9ded3] bg-white px-4 py-3 outline-none focus:border-[#b63e32]" /></label>
            {error && <p role="alert" className="rounded-xl bg-[#f7e8df] px-4 py-3 text-sm text-[#8c342b] sm:col-span-2">{error}</p>}
            <button disabled={busy} className="min-h-12 rounded-xl bg-[#b63e32] px-5 font-extrabold text-white disabled:opacity-60 sm:col-span-2">{busy ? "Making your room…" : "Create room"}</button>
          </form>
        </section>
      </div>}
    </>
  );
}

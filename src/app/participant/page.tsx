"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

type Status = { room_name: string; event_date: string | null; budget_amount: number | null; currency_code: string; room_status: "open" | "draw_locked" | "completed" | "reset"; nickname: string; editable: boolean; wishlist: string | null };
type Reveal = { giver_nickname: string; recipient_nickname: string; recipient_wishlist: string | null };

export default function ParticipantPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [wishlist, setWishlist] = useState("");
  const [nickname, setNickname] = useState("");
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/participant/status", { cache: "no-store" }).then(async (response) => {
      const data = await response.json();
      if (!active) return;
      if (!response.ok) { setMessage(data.error ?? "This participant link is unavailable."); return; }
      setStatus(data);
      setWishlist(data.wishlist ?? "");
      setNickname(data.nickname);
    }).catch(() => active && setMessage("Couldn’t load your room. Check your connection and refresh."));
    return () => { active = false; };
  }, []);

  async function saveWishlist(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const response = await fetch("/api/participant/wishlist", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: wishlist }) });
    const data = await response.json(); setBusy(false);
    setMessage(response.ok ? "Wishlist saved. Your gift-giver will appreciate the hints!" : data.error ?? "Couldn’t save your wishlist.");
  }

  async function showReveal() {
    setBusy(true); setMessage("");
    const response = await fetch("/api/participant/reveal", { cache: "no-store" });
    const data = await response.json(); setBusy(false);
    if (!response.ok) return setMessage(data.error ?? "Your reveal isn’t ready yet.");
    setReveal(data);
  }

  async function updateNickname(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const response = await fetch("/api/participant/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nickname }) });
    const data = await response.json(); setBusy(false);
    setMessage(response.ok ? "Nickname updated." : data.error ?? "Couldn’t update your nickname.");
  }

  return <main className="min-h-screen bg-[#f8f5ec] px-5 py-8 text-[#17251f] sm:px-8"><div className="mx-auto max-w-2xl"><Link href="/" className="font-extrabold">secret santa ✳</Link>{status ? <><section className="mt-8 rounded-3xl border border-[#e8e4d8] bg-[#fffdf7] p-6 sm:p-9"><p className="text-xs font-extrabold uppercase tracking-[.18em] text-[#b63e32]">Hey, {status.nickname} ✨</p><h1 className="mt-2 text-3xl font-black">{status.room_name}</h1><p className="mt-2 text-sm text-[#69746b]">{status.event_date ? `Gift day · ${new Date(`${status.event_date}T12:00:00`).toLocaleDateString(undefined,{month:"long",day:"numeric"})}` : "Your gift exchange is taking shape"}{status.budget_amount != null ? ` · Budget ${status.currency_code} ${status.budget_amount}` : ""}</p>
      {status.room_status === "open" ? <><div className="mt-6 rounded-2xl bg-[#e8eee2] p-5"><h2 className="font-extrabold">The surprise is still under wraps.</h2><p className="mt-1 text-sm leading-6 text-[#58645c]">Add a few gift ideas below. Your organizer will let everyone know when it’s time to reveal.</p></div><form onSubmit={updateNickname} className="mt-6 flex flex-wrap items-end gap-2"><label htmlFor="nickname" className="min-w-48 flex-1 text-sm font-extrabold">Your nickname<input id="nickname" required maxLength={50} value={nickname} onChange={(e) => setNickname(e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-[#d9ded3] bg-white px-3 outline-none focus:border-[#b63e32]" /></label><button disabled={busy} className="min-h-11 rounded-xl border border-[#d9ded3] px-4 text-sm font-bold disabled:opacity-50">Update name</button></form><form onSubmit={saveWishlist} className="mt-6"><label htmlFor="wishlist" className="block text-sm font-extrabold">Your wishlist</label><p className="mt-1 text-xs text-[#788178]">Keep it within the group budget. Sizes, colors, favorite snacks, or links all help.</p><textarea id="wishlist" maxLength={5000} rows={7} value={wishlist} onChange={(e) => setWishlist(e.target.value)} placeholder="A book I’ve been wanting, cozy socks, anything about plants…" className="mt-3 w-full rounded-2xl border border-[#d9ded3] bg-white p-4 text-sm leading-6 outline-none focus:border-[#b63e32]" /><button disabled={busy} className="mt-3 rounded-xl bg-[#b63e32] px-5 py-3 font-extrabold text-white disabled:opacity-60">{busy ? "Saving…" : "Save wishlist"}</button></form></> : <><div className="mt-6 rounded-2xl bg-[#f8edcf] p-5"><h2 className="font-extrabold">Your secret match is ready.</h2><p className="mt-1 text-sm leading-6 text-[#695738]">Only you can see your recipient. Take a breath, then unwrap the surprise.</p></div>{reveal ? <div className="reveal-card mt-5 rounded-3xl border border-[#ead6b0] bg-[#fff9eb] p-6 text-center"><p className="text-xs font-extrabold uppercase tracking-[.18em] text-[#8d5422]">You’re shopping for</p><p className="mt-3 font-serif text-4xl font-bold italic text-[#b63e32]">{reveal.recipient_nickname}</p><div className="mx-auto mt-5 max-w-lg rounded-2xl bg-white p-4 text-left"><h3 className="font-extrabold">Their wishlist</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#58645c]">{reveal.recipient_wishlist || "No hints yet. Time to get creative!"}</p></div></div> : <button onClick={showReveal} disabled={busy} className="mt-5 min-h-12 rounded-xl bg-[#b63e32] px-5 font-extrabold text-white disabled:opacity-60">{busy ? "Unwrapping…" : "Reveal my person"}</button>}</>}
      {message && <p role="status" className="mt-4 rounded-xl bg-[#e8eee2] px-4 py-3 text-sm text-[#35563a]">{message}</p>}</section></> : <section className="mt-8 rounded-3xl border border-[#e8e4d8] bg-[#fffdf7] p-7"><h1 className="text-2xl font-black">Your room is waiting</h1><p role="status" className="mt-3 text-sm leading-6 text-[#69746b]">{message || "Checking your personal participant link…"}</p>{message && <Link href="/join" className="mt-5 inline-flex rounded-xl bg-[#b63e32] px-4 py-3 font-extrabold text-white">Ask organizer for a fresh invite</Link>}</section>}</div></main>;
}

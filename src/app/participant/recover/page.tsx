"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Room = { room_id: string; room_name: string; event_date: string | null };

export default function ParticipantRecoveryPage() {
  const router = useRouter();
  const db = useMemo(() => createClient(), []);
  const [email, setEmail] = useState("");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [message, setMessage] = useState("Sign in with the verified email address you used to join.");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user } } = await db.auth.getUser();
      if (!user) return;
      const { data, error } = await db.rpc("participant_list_recoverable_rooms");
      if (!active) return;
      setRooms(data ?? []);
      setMessage(error ? "Couldn’t find your exchanges." : data?.length ? "Choose an exchange to restore your private link." : "No recoverable exchange was found for this account.");
    }
    void load();
    return () => { active = false; };
  }, [db]);

  async function sendSignIn(event: FormEvent) {
    event.preventDefault(); setBusy(true);
    const { error } = await db.auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=%2Fparticipant%2Frecover` } });
    setBusy(false); setMessage(error ? "Couldn’t send a sign-in link. Check your email and try again." : "Check your inbox and open the sign-in link in this browser.");
  }

  async function recover(roomId: string) {
    setBusy(true); setMessage("");
    const { data, error } = await db.rpc("participant_recover_session", { p_room_id: roomId });
    if (error || !data) { setBusy(false); setMessage("This account can’t recover that participant link."); return; }
    const response = await fetch("/api/participant/recover", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: data }) });
    setBusy(false);
    if (!response.ok) { setMessage("Couldn’t restore the participant session. Try again."); return; }
    router.replace("/participant?recovered=1");
    router.refresh();
  }

  return <main className="min-h-screen bg-[#f8f5ec] px-5 py-10 text-[#17251f]"><section className="mx-auto mt-10 max-w-lg rounded-3xl border border-[#e8e4d8] bg-[#fffdf7] p-7"><Link href="/" className="font-extrabold">secret santa ✳</Link><h1 className="mt-6 text-3xl font-black">Find your exchange</h1><p role="status" className="mt-3 text-sm leading-6 text-[#69746b]">{message}</p>{rooms.length ? <ul className="mt-5 space-y-2">{rooms.map((room) => <li key={room.room_id} className="flex items-center justify-between gap-3 rounded-xl bg-[#f8f5ec] p-3"><span className="min-w-0"><strong className="block truncate">{room.room_name}</strong>{room.event_date && <small>{new Date(`${room.event_date}T12:00:00`).toLocaleDateString()}</small>}</span><button onClick={() => void recover(room.room_id)} disabled={busy} className="rounded-lg bg-[#b63e32] px-3 py-2 text-xs font-bold text-white">Restore link</button></li>)}</ul> : <form onSubmit={sendSignIn} className="mt-5"><label className="block text-sm font-bold">Verified email<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border bg-white px-3" /></label><button disabled={busy} className="mt-3 min-h-11 w-full rounded-xl bg-[#263b2d] px-4 font-bold text-white">{busy ? "Sending…" : "Send sign-in link"}</button></form>}</section></main>;
}

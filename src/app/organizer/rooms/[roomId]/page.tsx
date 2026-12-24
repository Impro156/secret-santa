import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { InvitationList, RoomActions } from "../room-actions";
import { V2Controls } from "../v2-controls";

export const instant = false;

export default async function OrganizerRoom({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(roomId)) notFound();
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/organizer/sign-in");
  const { data: room } = await supabase.from("rooms").select("id,name,event_date,budget_amount,currency_code,instructions,status,draw_version,theme_key,avoid_same_group,allowed_email_domains,reveal_at,party_mode_enabled").eq("id", roomId).maybeSingle();
  if (!room) notFound();
  const [{ data: people }, { data: exclusions }, { data: draw }, { data: wishlists }, { data: invitations }] = await Promise.all([
    supabase.from("participants").select("id,nickname,joined_at,removed_at,group_label").eq("room_id", roomId).is("removed_at", null).order("joined_at"),
    supabase.from("exclusions").select("giver_id,recipient_id").eq("room_id", roomId),
    supabase.from("draws").select("mapping,locked_at").eq("room_id", roomId).maybeSingle(),
    supabase.from("wishlists").select("participant_id,items,updated_at"),
    supabase.from("invitations").select("id,status,expires_at").eq("room_id", roomId).order("created_at", { ascending: false }),
  ]);
  const names = new Map((people ?? []).map((person) => [person.id, person.nickname]));
  const rawMap = draw?.mapping && typeof draw.mapping === "object" ? draw.mapping as Record<string, string> : {};
  const initialMapping = Object.entries(rawMap).map(([giver, recipient]) => ({ giver: names.get(giver) ?? "Participant", recipient: names.get(recipient) ?? "Participant" }));
  const activeIds = new Set((people ?? []).map((person) => person.id));
  const completeWishlists = (wishlists ?? []).filter((row) => activeIds.has(row.participant_id) && row.items.trim()).length;

  return <main className="min-h-screen bg-[#f8f5ec] px-5 py-8 text-[#17251f] sm:px-8 lg:px-12"><div className="mx-auto max-w-6xl">
    <header className="flex items-center justify-between"><Link href="/organizer" className="text-sm font-extrabold text-[#526250] hover:text-[#b63e32]">← All rooms</Link><Link href="/" className="font-extrabold">secret santa ✳</Link></header>
    <section className="mt-9 rounded-3xl border border-[#e8e4d8] bg-[#fffdf7] p-5 sm:p-8"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start"><div><p className="text-xs font-extrabold uppercase tracking-[.18em] text-[#b63e32]">{room.status === "open" ? "Room is getting ready" : room.status === "draw_locked" ? "Draw is locked" : room.status}</p><h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{room.name}</h1><p className="mt-2 text-sm text-[#69746b]">{room.event_date ? new Date(`${room.event_date}T12:00:00`).toLocaleDateString(undefined,{month:"long",day:"numeric",year:"numeric"}) : "Choose a date when you’re ready"} · {room.budget_amount == null ? "Set your own budget" : `${room.currency_code} ${room.budget_amount} budget`}</p></div><span className="w-fit rounded-full bg-[#e8eee2] px-4 py-2 text-xs font-extrabold text-[#35563a]">{people?.length ?? 0} participants</span></div>{room.instructions && <p className="mt-5 rounded-2xl bg-[#f8f5ec] px-4 py-3 text-sm leading-6 text-[#58645c]">{room.instructions}</p>}</section>
    <section className="mt-5 grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-[#e8e4d8] bg-[#fffdf7] p-4"><p className="text-xs font-bold text-[#788178]">Friends joined</p><p className="mt-1 text-2xl font-black">{people?.length ?? 0}</p></div><div className="rounded-2xl border border-[#e8e4d8] bg-[#fffdf7] p-4"><p className="text-xs font-bold text-[#788178]">Wishlists ready</p><p className="mt-1 text-2xl font-black">{completeWishlists} <span className="text-sm font-semibold text-[#788178]">of {people?.length ?? 0}</span></p></div><div className="rounded-2xl border border-[#e8e4d8] bg-[#fffdf7] p-4"><p className="text-xs font-bold text-[#788178]">Draw status</p><p className="mt-1 text-lg font-black">{draw?.locked_at ? "Locked and ready" : draw ? "Private draft ready" : "Not drawn yet"}</p></div></section>
    <section className="mt-6 grid gap-6 lg:grid-cols-[.85fr_1.15fr]"><div className="rounded-3xl border border-[#e8e4d8] bg-[#fffdf7] p-5 sm:p-7"><h2 className="text-xl font-extrabold">Your people</h2>{people?.length ? <ul className="mt-4 divide-y divide-[#eeeae0]">{people.map((person) => <li key={person.id} className="flex items-center justify-between py-3"><span className="font-bold">{person.nickname}{person.group_label && <small className="ml-2 font-normal text-[#788178]">· {person.group_label}</small>}</span><span className="text-xs text-[#788178]">Joined {new Date(person.joined_at).toLocaleDateString()}</span></li>)}</ul> : <p className="mt-3 text-sm leading-6 text-[#69746b]">No one has joined yet. Create an invite link to get the group together.</p>}<h3 className="mt-7 font-extrabold">Invitation links</h3><InvitationList items={invitations ?? []} openRoom={room.status === "open"} /></div><RoomActions roomId={room.id} people={people ?? []} initialExclusions={exclusions ?? []} locked={room.status !== "open"} initialMapping={initialMapping} /><V2Controls roomId={room.id} people={people ?? []} locked={room.status !== "open"} drawLocked={room.status === "draw_locked"} settings={{ theme_key: room.theme_key, avoid_same_group: room.avoid_same_group, allowed_email_domains: room.allowed_email_domains, reveal_at: room.reveal_at, party_mode_enabled: room.party_mode_enabled }} /></section>
  </div></main>;
}

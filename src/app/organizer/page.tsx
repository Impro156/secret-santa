import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { NewRoomForm } from "./new-room-form";

export const instant = false;

export default async function OrganizerDashboard() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/organizer/sign-in");
  const { data: rooms, error } = await supabase.from("rooms").select("id,name,event_date,status,created_at").order("created_at", { ascending: false });
  if (error) throw new Error("We couldn’t load your rooms. Refresh to try again.");

  return (
    <main className="min-h-screen bg-[#f8f5ec] px-5 py-8 text-[#17251f] sm:px-8 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between"><Link href="/" className="flex items-center gap-2 font-extrabold"><span className="grid size-9 place-items-center rounded-xl bg-[#b63e32] text-white">✳</span> secret santa</Link><form action="/auth/sign-out" method="post"><button className="rounded-full border border-[#d9ded3] bg-white/70 px-4 py-2.5 text-sm font-bold hover:bg-white">Sign out</button></form></header>
        <section className="mt-12 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-xs font-extrabold uppercase tracking-[.18em] text-[#b63e32]">Your organizer space</p><h1 className="mt-2 text-4xl font-black tracking-tight">Hey, organizer ✨</h1><p className="mt-2 text-[#69746b]">All the little details for a very big surprise.</p></div><NewRoomForm /></section>
        <section className="mt-9">
          <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-extrabold">Your rooms</h2><span className="text-sm font-semibold text-[#788178]">{rooms?.length ?? 0} {rooms?.length === 1 ? "exchange" : "exchanges"}</span></div>
          {rooms?.length ? <div className="grid gap-3">{rooms.map((room) => <Link key={room.id} href={`/organizer/rooms/${room.id}`} className="group flex flex-col justify-between gap-4 rounded-2xl border border-[#e8e4d8] bg-[#fffdf7] p-5 transition hover:border-[#c6d1c3] hover:shadow-lg hover:shadow-[#31442f]/5 sm:flex-row sm:items-center"><div><h3 className="text-lg font-extrabold group-hover:text-[#b63e32]">{room.name}</h3><p className="mt-1 text-sm text-[#788178]">{room.event_date ? new Date(`${room.event_date}T12:00:00`).toLocaleDateString(undefined,{month:"long",day:"numeric",year:"numeric"}) : "Date not set"} · {room.status === "open" ? "Taking shape" : room.status === "draw_locked" ? "Draw locked" : room.status}</p></div><span className="text-sm font-extrabold text-[#b63e32]">Manage room <span aria-hidden="true">→</span></span></Link>)}</div> : <div className="rounded-3xl border border-dashed border-[#d9ded3] bg-[#fffdf7]/60 px-6 py-12 text-center"><span className="text-4xl" aria-hidden="true">🎁</span><h3 className="mt-4 text-xl font-extrabold">A blank slate for some holiday magic.</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#69746b]">Create your first room, add the date and budget, and send an invite to your favorite people.</p></div>}
        </section>
      </div>
    </main>
  );
}

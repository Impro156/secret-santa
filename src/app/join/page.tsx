import Link from "next/link";
import { JoinForm } from "./join-form";

export const instant = false;

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  const { invite = "" } = await searchParams;
  return <main className="min-h-screen bg-[#f8f5ec] px-5 py-10 text-[#17251f]"><div className="mx-auto max-w-md"><Link href="/" className="inline-flex items-center gap-2 font-extrabold"><span className="grid size-9 place-items-center rounded-xl bg-[#b63e32] text-white">✳</span> secret santa</Link><section className="mt-10 rounded-[2rem] border border-[#e8e4d8] bg-[#fffdf7] p-6 shadow-xl shadow-[#31442f]/5 sm:p-9"><p className="text-xs font-extrabold uppercase tracking-[.18em] text-[#b63e32]">You’re invited</p><h1 className="mt-3 text-3xl font-black tracking-tight">Come join the fun.</h1><p className="mt-2 text-sm leading-6 text-[#69746b]">Enter the invite code and room PIN from your organizer, then choose a nickname your friends will recognize.</p><JoinForm invitation={invite} /><p className="mt-5 text-xs leading-5 text-[#788178]">Your match stays private. This link is personal; don’t share it after joining.</p></section></div></main>;
}

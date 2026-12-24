"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

function AcceptInvite() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("Checking your organizer invitation…");
  const [busy, setBusy] = useState(false);
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    let active = true;
    async function accept() {
      if (!/^[a-f0-9]{64}$/i.test(token)) { setMessage("This organizer invitation link is invalid."); return; }
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;
      if (!user) { setMessage("Sign in with the verified email address that received this invitation."); return; }
      const { data, error } = await supabase.rpc("organizer_accept_member_invitation", { p_token: token });
      if (!active) return;
      if (error || !data) setMessage("This invitation is expired, revoked, or belongs to a different email.");
      else { setMessage("Organizer access added. Opening the room…"); router.replace(`/organizer/rooms/${data}`); router.refresh(); }
    }
    void accept();
    return () => { active = false; };
  }, [router, supabase, token]);

  async function signIn(event: FormEvent) {
    event.preventDefault(); setBusy(true);
    const callback = `${window.location.origin}/auth/callback?next=${encodeURIComponent(`/organizer/accept-invite?token=${token}`)}`;
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: callback } });
    setBusy(false); setMessage(error ? "Couldn’t send a sign-in link. Check the email and try again." : "Check your inbox and open the sign-in link in this browser.");
  }

  return <main className="min-h-screen bg-[#f8f5ec] px-5 py-10 text-[#17251f]"><section className="mx-auto mt-12 max-w-md rounded-3xl border border-[#e8e4d8] bg-[#fffdf7] p-7"><Link href="/" className="font-extrabold">secret santa ✳</Link><h1 className="mt-6 text-2xl font-black">Join as co-organizer</h1><p role="status" className="mt-3 text-sm leading-6 text-[#69746b]">{message}</p><form onSubmit={signIn} className="mt-5"><label className="block text-sm font-bold">Invited email<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border bg-white px-3" /></label><button disabled={busy || !/^[a-f0-9]{64}$/i.test(token)} className="mt-3 min-h-11 w-full rounded-xl bg-[#b63e32] px-4 font-bold text-white disabled:opacity-50">{busy ? "Sending…" : "Send verified sign-in link"}</button></form></section></main>;
}

export default function AcceptInvitePage() {
  return <Suspense><AcceptInvite /></Suspense>;
}

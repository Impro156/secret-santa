"use client";

import Link from "next/link";
import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function OrganizerSignIn() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      setMessage("We couldn’t sign you in. Check your email and password, then try again.");
      return;
    }
    router.replace("/organizer");
    router.refresh();
  }

  async function signUp() {
    if (!formRef.current?.reportValidity()) return;
    setBusy(true);
    setMessage("");
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${window.location.origin}/auth/callback` } });
    setBusy(false);
    if (error) {
      setMessage("We couldn’t create the organizer account. Check the details and try again.");
      return;
    }
    if (!data.session) {
      setMessage("Check your inbox for the confirmation link, then come back to sign in.");
      return;
    }
    router.replace("/organizer");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-[#f8f5ec] px-5 py-10 text-[#17251f]">
      <div className="mx-auto max-w-md">
        <Link href="/" className="inline-flex items-center gap-2 font-extrabold"><span className="grid size-9 place-items-center rounded-xl bg-[#b63e32] text-white">✳</span> secret santa</Link>
        <section className="mt-10 rounded-[2rem] border border-[#e8e4d8] bg-[#fffdf7] p-6 shadow-[0_24px_80px_-54px_#344b37] sm:p-9">
          <p className="text-xs font-extrabold uppercase tracking-[.18em] text-[#b63e32]">Organizer space</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight">Let’s get the gang together.</h1>
          <p className="mt-2 text-sm leading-6 text-[#69746b]">Sign in or create your organizer account to make a private gift exchange.</p>
          <form ref={formRef} onSubmit={signIn} className="mt-7 space-y-4">
            <label className="block text-sm font-bold">Email<input autoComplete="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-[#d9ded3] bg-white px-4 outline-none focus:border-[#b63e32] focus:ring-2 focus:ring-[#b63e32]/15" /></label>
            <label className="block text-sm font-bold">Password<input autoComplete="current-password" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-[#d9ded3] bg-white px-4 outline-none focus:border-[#b63e32] focus:ring-2 focus:ring-[#b63e32]/15" /></label>
            {message && <p role="status" className="rounded-xl bg-[#f8edcf] px-4 py-3 text-sm text-[#62472a]">{message}</p>}
            <button disabled={busy} className="min-h-12 w-full rounded-xl bg-[#b63e32] px-4 font-extrabold text-white transition hover:bg-[#9f3228] disabled:opacity-60">{busy ? "One sec…" : "Sign in"}</button>
            <button disabled={busy} type="button" onClick={() => void signUp()} className="min-h-12 w-full rounded-xl border border-[#d9ded3] px-4 font-bold transition hover:bg-[#f8f5ec] disabled:opacity-60">Create an organizer account</button>
          </form>
          <p className="mt-5 text-xs leading-5 text-[#788178]">Organizer accounts are protected by Supabase Auth. Participants do not need an account.</p>
        </section>
      </div>
    </main>
  );
}

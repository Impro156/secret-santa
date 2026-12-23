"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function JoinForm({ invitation }: { invitation: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [joined, setJoined] = useState(false);
  const inviteInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const code = fragment.get("invite");
    if (code && inviteInput.current) inviteInput.current.value = code;
  }, []);

  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError("");
    const values = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/participant/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ invite: String(values.get("invite")), pin: String(values.get("pin")), nickname: String(values.get("nickname")) }) });
      const result = await response.json();
      if (!response.ok) {
        setBusy(false);
        return setError(result.error ?? "Couldn’t join this room.");
      }
      setJoined(true);
      window.setTimeout(() => router.replace("/participant"), 680);
    } catch {
      setBusy(false);
      setError("We couldn’t reach the exchange. Check your connection and try again.");
    }
  }

  if (joined) return <div role="status" className="join-success mt-6 rounded-2xl border border-[#cad6c7] bg-[#e8eee2] px-5 py-6 text-center"><span className="text-3xl" aria-hidden="true">🎁</span><p className="mt-2 font-extrabold">You’re in!</p><p className="mt-1 text-sm text-[#5f6c62]">Opening your exchange…</p></div>;

  return <form onSubmit={join} className="mt-6 space-y-4">
    <label className="block text-sm font-bold">Invite code<input ref={inviteInput} name="invite" required pattern="[a-fA-F0-9]{64}" defaultValue={invitation} className="mt-2 min-h-12 w-full rounded-xl border border-[#d9ded3] bg-white px-4 font-mono text-sm outline-none focus:border-[#b63e32]" /></label>
    <label className="block text-sm font-bold">Room PIN<input name="pin" inputMode="numeric" pattern="[0-9]{4,8}" required minLength={4} maxLength={8} autoComplete="off" placeholder="4–8 digits" className="mt-2 min-h-12 w-full rounded-xl border border-[#d9ded3] bg-white px-4 outline-none focus:border-[#b63e32]" /></label>
    <label className="block text-sm font-bold">Your nickname<input name="nickname" required minLength={1} maxLength={50} autoComplete="nickname" placeholder="What your friends call you" className="mt-2 min-h-12 w-full rounded-xl border border-[#d9ded3] bg-white px-4 outline-none focus:border-[#b63e32]" /></label>
    {error && <p role="alert" className="rounded-xl bg-[#f7e8df] px-4 py-3 text-sm text-[#8c342b]">{error}</p>}
    <button disabled={busy} className="min-h-12 w-full rounded-xl bg-[#b63e32] px-4 font-extrabold text-white disabled:opacity-60">{busy ? "Joining…" : "Join the exchange"}</button>
  </form>;
}

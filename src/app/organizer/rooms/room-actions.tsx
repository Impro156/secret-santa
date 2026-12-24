"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { createInvitation, generateDraft, lockDraw } from "./actions";

type Person = { id: string; nickname: string };
type Exclusion = { giver_id: string; recipient_id: string };
type Mapping = { giver: string; recipient: string }[];
type Invitation = { id: string; status: string; expires_at: string };

export function InvitationList({ items, openRoom }: { items: Invitation[]; openRoom: boolean }) {
  const [invitations, setInvitations] = useState(items);
  const [message, setMessage] = useState("");

  async function revoke(item: Invitation) {
    if (!window.confirm("Revoke this invite? Anyone using it will no longer be able to join.")) return;
    const { data, error } = await createClient().rpc("organizer_revoke_invitation", { p_invitation_id: item.id });
    if (error || !data) return setMessage("Couldn’t revoke that invitation.");
    setInvitations(invitations.map((entry) => entry.id === item.id ? { ...entry, status: "revoked" } : entry));
    setMessage("Invitation revoked.");
  }

  return <><ul className="mt-2 space-y-2">{invitations.length ? invitations.map((item) => <li key={item.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#f8f5ec] px-3 py-2 text-xs"><span>{item.status === "active" && new Date(item.expires_at) > new Date() ? `Active · expires ${new Date(item.expires_at).toLocaleDateString()}` : item.status === "revoked" ? "Revoked" : "Expired"}</span>{item.status === "active" && openRoom && new Date(item.expires_at) > new Date() && <button onClick={() => revoke(item)} className="font-bold text-[#a63b31]">Revoke</button>}</li>) : <li className="text-xs text-[#788178]">No invites yet.</li>}</ul>{message && <p role="status" className="mt-2 text-xs text-[#35563a]">{message}</p>}</>;
}

export function RoomActions({ roomId, people, initialExclusions, locked, initialMapping }: {
  roomId: string; people: Person[]; initialExclusions: Exclusion[]; locked: boolean; initialMapping: Mapping;
}) {
  const [exclusions, setExclusions] = useState(initialExclusions);
  const [participants, setParticipants] = useState(people);
  const [mapping, setMapping] = useState(initialMapping);
  const [giver, setGiver] = useState("");
  const [recipient, setRecipient] = useState("");
  const [invite, setInvite] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const names = new Map(people.map((person) => [person.id, person.nickname]));

  async function addExclusion() {
    setError("");
    if (!giver || !recipient || giver === recipient) return setError("Choose two different people.");
    setBusy(true);
    const supabase = createClient();
    const { error: writeError } = await supabase.from("exclusions").insert({ room_id: roomId, giver_id: giver, recipient_id: recipient });
    setBusy(false);
    if (writeError) return setError("Couldn’t add that exclusion. Check the room status and try again.");
    setExclusions([...exclusions, { giver_id: giver, recipient_id: recipient }]);
    setNotice("Exclusion added.");
  }

  async function removeExclusion(item: Exclusion) {
    const supabase = createClient();
    const { error: writeError } = await supabase.from("exclusions").delete().eq("room_id", roomId).eq("giver_id", item.giver_id).eq("recipient_id", item.recipient_id);
    if (writeError) return setError("Couldn’t remove that exclusion.");
    setExclusions(exclusions.filter((entry) => entry.giver_id !== item.giver_id || entry.recipient_id !== item.recipient_id));
    setNotice("Exclusion removed.");
  }

  async function makeInvite() {
    setBusy(true); setError(""); setInvite("");
    const result = await createInvitation(roomId);
    setBusy(false);
    if (result.error) return setError(result.error);
    setInvite(result.inviteUrl ?? "");
  }

  async function makeDraft() {
    const warning = mapping.length ? "This replaces the current draft. Participants will not be notified until you lock the draw. Continue?" : "Generate a private draft using the current participants and exclusions?";
    if (!window.confirm(warning)) return;
    setBusy(true); setError(""); setNotice("");
    const result = await generateDraft(roomId);
    setBusy(false);
    if (result.error) return setError(result.error);
    setMapping(result.mapping ?? []);
    setNotice("Valid private draw saved. Review the pairs before locking.");
  }

  async function confirmLock() {
    if (!window.confirm("Lock this draw now? This is irreversible. Participants can reveal their recipient, and rerolling will be disabled.")) return;
    setBusy(true); setError("");
    const result = await lockDraw(roomId);
    setBusy(false);
    if (result.error) return setError(result.error);
    window.location.reload();
  }

  async function removePerson(person: Person) {
    if (!window.confirm(`Remove ${person.nickname} from this room? Any draft draw will be cleared.`)) return;
    setBusy(true); setError("");
    const { data, error: removeError } = await createClient().rpc("organizer_remove_participant", { p_room_id: roomId, p_participant_id: person.id });
    setBusy(false);
    if (removeError || !data) return setError("Couldn’t remove this participant. The room may already be locked.");
    setParticipants(participants.filter((entry) => entry.id !== person.id));
    setMapping([]);
    setNotice(`${person.nickname} was removed. Create a fresh draft when you’re ready.`);
  }

  async function completeRoom() {
    if (!window.confirm("Mark this exchange complete? Participants will still be able to view their own match.")) return;
    const { data, error: completeError } = await createClient().rpc("organizer_complete_room", { p_room_id: roomId });
    if (completeError || !data) return setError("This room can only be completed after its draw is locked.");
    window.location.reload();
  }

  async function resetRoom() {
    if (!window.confirm("Reset this room? This revokes invites, disables participant links, and removes the draw. This cannot be undone.")) return;
    const { data, error: resetError } = await createClient().rpc("organizer_reset_room", { p_room_id: roomId });
    if (resetError || !data) return setError("Couldn’t reset this room.");
    window.location.reload();
  }

  return <div className="grid gap-6 lg:grid-cols-2">
    {!locked && <section className="rounded-3xl border border-[#e8e4d8] bg-[#fffdf7] p-5 sm:p-7">
      <h2 className="text-xl font-extrabold">Invite your people</h2><p className="mt-1 text-sm text-[#69746b]">Share the link and your room PIN separately. The link expires in 14 days.</p>
      <button onClick={makeInvite} disabled={busy} className="mt-4 rounded-xl bg-[#263b2d] px-4 py-3 text-sm font-extrabold text-white disabled:opacity-60">{busy ? "Working…" : "Create invite link"}</button>
      {invite && <div className="mt-4 rounded-2xl bg-[#e8eee2] p-4"><p className="break-all text-sm font-semibold">{invite}</p><button onClick={() => void navigator.clipboard.writeText(new URL(invite, location.origin).toString()).then(() => setNotice("Invite link copied."))} className="mt-3 rounded-lg border border-[#cad6c7] bg-white px-3 py-2 text-xs font-extrabold">Copy invite</button></div>}
    </section>}
    {!locked && <section className="rounded-3xl border border-[#e8e4d8] bg-[#fffdf7] p-5 sm:p-7">
      <h2 className="text-xl font-extrabold">Give the draw a few guardrails</h2><p className="mt-1 text-sm text-[#69746b]">Add pairs who shouldn’t draw each other. Only you can see these rules.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]"><label className="sr-only" htmlFor="giver">Giver</label><select id="giver" value={giver} onChange={(e) => setGiver(e.target.value)} className="min-h-11 rounded-xl border border-[#d9ded3] bg-white px-3"><option value="">Giver…</option>{participants.map((p) => <option key={p.id} value={p.id}>{p.nickname}</option>)}</select><label className="sr-only" htmlFor="recipient">Recipient</label><select id="recipient" value={recipient} onChange={(e) => setRecipient(e.target.value)} className="min-h-11 rounded-xl border border-[#d9ded3] bg-white px-3"><option value="">Can’t draw…</option>{participants.map((p) => <option key={p.id} value={p.id}>{p.nickname}</option>)}</select><button onClick={addExclusion} disabled={busy} className="rounded-xl border border-[#d9ded3] px-4 text-sm font-extrabold disabled:opacity-50">Add</button></div>
      <ul className="mt-4 space-y-2">{exclusions.map((item) => <li key={`${item.giver_id}:${item.recipient_id}`} className="flex items-center justify-between rounded-xl bg-[#f8f5ec] px-3 py-2 text-sm"><span>{names.get(item.giver_id)} <span className="text-[#788178">can’t draw</span> {names.get(item.recipient_id)}</span><button onClick={() => removeExclusion(item)} aria-label={`Remove ${names.get(item.giver_id)} exclusion for ${names.get(item.recipient_id)}`} className="rounded-lg px-2 py-1 font-bold text-[#a63b31]">Remove</button></li>)}</ul>
    </section>}
    <section className="rounded-3xl border border-[#e8e4d8] bg-[#fffdf7] p-5 sm:p-7 lg:col-span-2">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h2 className="text-xl font-extrabold">The secret draw</h2><p className="mt-1 text-sm text-[#69746b]">Private preview for you. Everyone gives and receives once; no one draws themselves.</p></div>{!locked && <div className="flex flex-wrap items-center gap-2"><button onClick={makeDraft} disabled={busy || participants.length < 2} className="rounded-xl border border-[#d9ded3] px-4 py-3 text-sm font-extrabold disabled:opacity-50">{mapping.length ? "Reroll draft" : "Generate draft"}</button><button onClick={confirmLock} disabled={busy || mapping.length === 0} className="rounded-xl bg-[#b63e32] px-4 py-3 text-sm font-extrabold text-white disabled:opacity-50">Lock draw</button></div>}</div>
      {mapping.length ? <div className="mt-5 grid gap-2 sm:grid-cols-2">{mapping.map((pair) => <div key={`${pair.giver}:${pair.recipient}`} className="flex items-center justify-between rounded-xl bg-[#f8f5ec] px-4 py-3 text-sm"><span className="font-bold">{pair.giver}</span><span className="px-2 text-[#b63e32]" aria-hidden="true">→</span><span>{pair.recipient}</span></div>)}</div> : <p className="mt-5 rounded-2xl bg-[#f8f5ec] px-4 py-5 text-sm text-[#69746b]">Add at least two participants, then generate a draft to check whether the rules allow a valid draw.</p>}
      {!locked && mapping.length === 0 && <p className="mt-3 text-xs text-[#788178]">Lock draw becomes available after a valid draft is generated. If the constraints conflict, review the message below.</p>}
    </section>
    <section className="rounded-3xl border border-[#e8e4d8] bg-[#fffdf7] p-5 sm:p-7 lg:col-span-2"><h2 className="text-xl font-extrabold">Room controls</h2><div className="mt-4 flex flex-wrap gap-2">{locked && <button onClick={completeRoom} className="rounded-xl border border-[#d9ded3] px-4 py-3 text-sm font-extrabold">Mark event complete</button>}{!locked && participants.map((person) => <button key={person.id} onClick={() => removePerson(person)} disabled={busy} className="rounded-xl border border-[#ead4cb] px-3 py-2 text-xs font-bold text-[#91392f] disabled:opacity-50">Remove {person.nickname}</button>)}<button onClick={resetRoom} className="rounded-xl border border-[#ead4cb] px-4 py-3 text-sm font-extrabold text-[#91392f]">Reset room</button></div></section>
    {(error || notice) && <p role={error ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm lg:col-span-2 ${error ? "bg-[#f7e8df] text-[#8c342b]" : "bg-[#e8eee2] text-[#35563a]"}`}>{error || notice}</p>}
  </div>;
}

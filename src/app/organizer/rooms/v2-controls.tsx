"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Person = { id: string; nickname: string; group_label?: string | null };
type Settings = { theme_key: string; avoid_same_group: boolean; allowed_email_domains: string[]; reveal_at: string | null; party_mode_enabled: boolean };
type Member = { user_id: string; role: string; email: string; created_at: string };

function csvCell(value: unknown) {
  const safe = String(value ?? "").replace(/^([=+\-@\t\r])/, "'$1");
  return `"${safe.replaceAll('"', '""')}"`;
}

function parseCsvNames(source: string) {
  const rows: string[][] = [[]];
  let value = "";
  let quoted = false;
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (char === '"' && quoted && source[index + 1] === '"') { value += '"'; index += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) { rows.at(-1)?.push(value); value = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && source[index + 1] === "\n") index += 1;
      rows.at(-1)?.push(value); rows.push([]); value = "";
    } else value += char;
  }
  rows.at(-1)?.push(value);
  const names = rows.map((row) => row[0]?.trim() ?? "").filter(Boolean);
  if (["name", "nickname", "participant"].includes(names[0]?.toLowerCase())) names.shift();
  return names;
}

export function V2Controls({ roomId, people, settings, locked, drawLocked }: { roomId: string; people: Person[]; settings: Settings; locked: boolean; drawLocked: boolean }) {
  const [theme, setTheme] = useState(settings.theme_key);
  const [avoidGroups, setAvoidGroups] = useState(settings.avoid_same_group);
  const [domains, setDomains] = useState(settings.allowed_email_domains.join(", "));
  const [announcement, setAnnouncement] = useState("");
  const [importText, setImportText] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [revealAt, setRevealAt] = useState(settings.reveal_at?.slice(0, 16) ?? "");
  const [partyMode, setPartyMode] = useState(settings.party_mode_enabled);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [members, setMembers] = useState<Member[]>([]);
  const db = useMemo(() => createClient(), []);

  useEffect(() => { void db.rpc("organizer_list_members", { p_room_id: roomId }).then(({ data }) => setMembers(data ?? [])); }, [db, roomId]);

  async function run(task: () => Promise<string>) {
    setBusy(true); setMessage("");
    try { setMessage(await task()); } catch { setMessage("That action couldn’t be completed. Refresh and try again."); }
    setBusy(false);
  }

  async function saveSettings(event: FormEvent) {
    event.preventDefault();
    await run(async () => {
      const list = domains.split(",").map((domain) => domain.trim().toLowerCase()).filter(Boolean);
      const { data, error } = await db.rpc("organizer_update_room_settings", { p_room_id: roomId, p_avoid_same_group: avoidGroups, p_theme_key: theme, p_allowed_email_domains: list });
      if (error || !data) throw error ?? new Error();
      return "Room settings saved.";
    });
  }

  async function assignGroup(person: Person, group: string) {
    await run(async () => {
      const { data, error } = await db.rpc("organizer_update_participant_group", { p_room_id: roomId, p_participant_id: person.id, p_group_label: group });
      if (error || !data) throw error ?? new Error();
      return `Group saved for ${person.nickname}.`;
    });
  }

  async function postAnnouncement(event: FormEvent) {
    event.preventDefault();
    await run(async () => {
      const { data, error } = await db.rpc("organizer_create_announcement", { p_room_id: roomId, p_body: announcement });
      if (error || !data) throw error ?? new Error();
      setAnnouncement(""); return "Announcement posted.";
    });
  }

  async function importNames(event: FormEvent) {
    event.preventDefault();
    await run(async () => {
      const names = parseCsvNames(importText);
      const { data, error } = await db.rpc("create_named_invitations", { p_room_id: roomId, p_nicknames: names });
      if (error || !data) throw error ?? new Error();
      const origin = window.location.origin;
      const lines = data.map((row) => `${row.nickname}\t${origin}/join#invite=${row.token}`).join("\n");
      await navigator.clipboard.writeText(lines);
      setImportText(""); return `${data.length} name-bound invite link(s) copied. Share each line privately.`;
    });
  }

  async function inviteOrganizer(event: FormEvent) {
    event.preventDefault();
    await run(async () => {
      const { data, error } = await db.rpc("organizer_create_member_invitation", { p_room_id: roomId, p_email: memberEmail });
      if (error || !data) throw error ?? new Error();
      await navigator.clipboard.writeText(`${window.location.origin}/organizer/accept-invite?token=${data}`);
      setMemberEmail(""); return "Organizer invite link copied. Send it to the verified email address you entered.";
    });
  }

  async function revokeMember(userId: string) {
    await run(async () => {
      const { data, error } = await db.rpc("organizer_revoke_member", { p_room_id: roomId, p_user_id: userId });
      if (error || !data) throw error ?? new Error();
      setMembers(members.filter((member) => member.user_id !== userId)); return "Organizer access revoked.";
    });
  }

  async function recoverParticipant(person: Person) {
    await run(async () => {
      const { data, error } = await db.rpc("organizer_issue_recovery_link", { p_room_id: roomId, p_participant_id: person.id });
      if (error || !data) throw error ?? new Error();
      await navigator.clipboard.writeText(`${window.location.origin}/participant#recover=${data}`);
      return `Replacement link copied for ${person.nickname}. Their old link is now invalid.`;
    });
  }

  async function scheduleReveal(event: FormEvent) {
    event.preventDefault();
    await run(async () => {
      const { data, error } = await db.rpc("organizer_set_reveal_time", { p_room_id: roomId, p_reveal_at: revealAt ? new Date(revealAt).toISOString() : null, p_party_mode: partyMode });
      if (error || !data) throw error ?? new Error();
      return "Reveal schedule saved.";
    });
  }

  async function exportCsv() {
    await run(async () => {
      const { data, error } = await db.rpc("organizer_get_participant_export", { p_room_id: roomId });
      if (error || !data) throw error ?? new Error();
      const header = ["nickname", "group", "wishlist", "gift_status", "joined_at"];
      const csv = [header, ...data.map((row) => [row.nickname, row.group_label, row.wishlist, row.gift_status, row.joined_at])].map((row) => row.map(csvCell).join(",")).join("\r\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a"); link.href = url; link.download = "secret-santa-participants.csv"; link.click(); URL.revokeObjectURL(url);
      return "Participant CSV downloaded.";
    });
  }

  return <section className="rounded-3xl border border-[#e8e4d8] bg-[#fffdf7] p-5 sm:p-7 lg:col-span-2">
    <h2 className="text-xl font-extrabold">More room features</h2>
    <form onSubmit={saveSettings} className="mt-4 grid gap-3 rounded-2xl bg-[#f8f5ec] p-4 sm:grid-cols-2">
      <label className="text-sm font-bold">Theme<select value={theme} onChange={(e) => setTheme(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border bg-white px-3"><option value="classic">Classic</option><option value="pine">Pine</option><option value="berry">Berry</option><option value="candle">Candlelight</option></select></label>
      <label className="text-sm font-bold">Allowed college email domains<input value={domains} onChange={(e) => setDomains(e.target.value)} placeholder="college.edu, students.college.edu" className="mt-1 min-h-11 w-full rounded-xl border bg-white px-3" /><small className="font-normal text-[#788178]">Comma separated. A verified account is required at join.</small></label>
      <label className="flex items-center gap-2 text-sm font-bold sm:col-span-2"><input type="checkbox" checked={avoidGroups} onChange={(e) => setAvoidGroups(e.target.checked)} /> Avoid assigning within the same group</label>
      <button disabled={busy || locked} className="rounded-xl bg-[#263b2d] px-4 py-3 text-sm font-extrabold text-white disabled:opacity-50 sm:col-span-2">Save settings</button>
    </form>
    <div className="mt-4 grid gap-4 md:grid-cols-2">
      <div className="rounded-2xl bg-[#f8f5ec] p-4"><h3 className="font-extrabold">Participant groups</h3><p className="mt-1 text-xs text-[#788178]">Assign groups before generating the draw.</p><div className="mt-3 space-y-2">{people.map((person) => <label key={person.id} className="flex items-center gap-2 text-sm"><span className="min-w-24 font-semibold">{person.nickname}</span><input defaultValue={person.group_label ?? ""} maxLength={80} disabled={locked} placeholder="Group" onBlur={(e) => { if (e.target.value !== (person.group_label ?? "")) void assignGroup(person, e.target.value); }} className="min-h-10 min-w-0 flex-1 rounded-lg border bg-white px-3 disabled:opacity-50" /></label>)}</div></div>
      <div className="space-y-4">
        <form onSubmit={postAnnouncement} className="rounded-2xl bg-[#f8f5ec] p-4"><h3 className="font-extrabold">Room announcement</h3><textarea value={announcement} onChange={(e) => setAnnouncement(e.target.value)} maxLength={2000} required rows={3} className="mt-2 w-full rounded-xl border bg-white p-3" placeholder="Share an update with participants" /><button disabled={busy || !announcement.trim()} className="mt-2 rounded-lg bg-[#263b2d] px-3 py-2 text-xs font-bold text-white">Post announcement</button></form>
        <form onSubmit={scheduleReveal} className="rounded-2xl bg-[#f8f5ec] p-4"><h3 className="font-extrabold">Reveal and party</h3><p className="mt-1 text-xs text-[#788178]">Set a future reveal time before locking the draw. Without a schedule, participants can reveal as soon as it is locked.</p><label className="mt-2 block text-sm">Reveal time<input type="datetime-local" value={revealAt} onChange={(e) => setRevealAt(e.target.value)} className="mt-1 min-h-10 w-full rounded-lg border bg-white px-3" /></label><label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={partyMode} onChange={(e) => setPartyMode(e.target.checked)} /> Enable live party coordination</label><button disabled={busy || (locked && !drawLocked)} className="mt-3 rounded-lg bg-[#263b2d] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Save reveal</button></form>
      </div>
      <form onSubmit={importNames} className="rounded-2xl bg-[#f8f5ec] p-4"><h3 className="font-extrabold">Import participant names</h3><p className="mt-1 text-xs text-[#788178]">Upload a CSV or paste one name per line. Uses the first column and supports a name/nickname header; up to 100 unique names.</p><input type="file" accept=".csv,text/csv" onChange={(event) => { const file = event.target.files?.[0]; if (file) void file.text().then((text) => { setImportText(parseCsvNames(text).join("\n")); setMessage("CSV names loaded. Review them before creating invites."); }); }} className="mt-2 block w-full text-xs" /><textarea value={importText} onChange={(e) => setImportText(e.target.value)} rows={4} className="mt-2 w-full rounded-xl border bg-white p-3" placeholder="Alex\nSam\nTaylor" /><button disabled={busy || locked} className="mt-2 rounded-lg bg-[#263b2d] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Create and copy private invites</button></form>
      <div className="rounded-2xl bg-[#f8f5ec] p-4"><h3 className="font-extrabold">Export and organizer access</h3><button onClick={exportCsv} disabled={busy} className="mt-2 rounded-lg border px-3 py-2 text-xs font-bold">Download participant CSV</button><form onSubmit={inviteOrganizer} className="mt-4"><label className="block text-sm font-semibold">Invite co-organizer<input type="email" required value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} className="mt-1 min-h-10 w-full rounded-lg border bg-white px-3" placeholder="friend@college.edu" /></label><button disabled={busy} className="mt-2 rounded-lg bg-[#263b2d] px-3 py-2 text-xs font-bold text-white">Copy organizer invite</button></form><ul className="mt-4 space-y-2">{members.map((member) => <li key={member.user_id} className="flex items-center justify-between gap-2 text-xs"><span className="min-w-0 truncate">{member.email} · {member.role}</span>{member.role === "organizer" && <button onClick={() => void revokeMember(member.user_id)} disabled={busy} className="shrink-0 font-bold text-[#a63b31]">Revoke</button>}</li>)}</ul><h4 className="mt-5 font-extrabold">Lost participant link?</h4><div className="mt-2 flex flex-wrap gap-2">{people.map((person) => <button key={person.id} onClick={() => void recoverParticipant(person)} disabled={busy} className="rounded-lg border bg-white px-2 py-2 text-xs font-semibold">Copy new link for {person.nickname}</button>)}</div></div>
    </div>
    {message && <p role="status" className="mt-4 rounded-xl bg-[#e8eee2] px-4 py-3 text-sm text-[#35563a]">{message}</p>}
  </section>;
}

"use server";

import { makeSecretSantaDraw } from "./draw";
import { createClient } from "@/lib/supabase/server";

export async function createInvitation(roomId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again." };
  const { data, error } = await supabase.rpc("create_secret_santa_invitation", { p_room_id: roomId, p_expires_in_days: 14 });
  if (error || !data) return { error: "Couldn’t create an invite. Check that this room is still open." };
  const deploymentHost = process.env.VERCEL_URL;
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? (deploymentHost ? `https://${deploymentHost}` : "");
  if (!origin) return { error: "The invite link is not configured yet. Please contact the organizer." };
  return { inviteUrl: `${origin}/join#invite=${data}` };
}

export async function generateDraft(roomId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again." };
  const [{ data: participants, error: peopleError }, { data: exclusions, error: exclusionError }, { data: room }] = await Promise.all([
    supabase.from("participants").select("id,nickname,group_label").eq("room_id", roomId).is("removed_at", null),
    supabase.from("exclusions").select("giver_id,recipient_id").eq("room_id", roomId),
    supabase.from("rooms").select("avoid_same_group").eq("id", roomId).maybeSingle(),
  ]);
  if (peopleError || exclusionError) return { error: "Couldn’t check the room constraints." };
  const exclusionSet = new Set((exclusions ?? []).map((row) => `${row.giver_id}:${row.recipient_id}`));
  const groups = new Map((participants ?? []).map((participant) => [participant.id, participant.group_label]));
  const mapping = makeSecretSantaDraw((participants ?? []).map((participant) => participant.id), exclusionSet, groups, room?.avoid_same_group ?? false);
  if (!mapping) return { error: "No valid draw exists with the current exclusions and groups. Change a constraint or add participants, then try again." };
  const { error } = await supabase.rpc("organizer_save_draw", { p_room_id: roomId, p_mapping: mapping, p_lock: false });
  if (error) return { error: "The draw changed before it could be saved. Refresh and try again." };
  const names = new Map((participants ?? []).map((participant) => [participant.id, participant.nickname]));
  return { mapping: Object.entries(mapping).map(([giver, recipient]) => ({ giver: names.get(giver) ?? "Participant", recipient: names.get(recipient) ?? "Participant" })) };
}

export async function lockDraw(roomId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again." };
  const { data: draw, error: readError } = await supabase.from("draws").select("mapping").eq("room_id", roomId).maybeSingle();
  if (readError || !draw?.mapping) return { error: "Create a valid draft before locking the draw." };
  const { error } = await supabase.rpc("organizer_save_draw", { p_room_id: roomId, p_mapping: draw.mapping, p_lock: true });
  if (error) return { error: "The draw could not be locked. Refresh to check the room status." };
  return { locked: true };
}

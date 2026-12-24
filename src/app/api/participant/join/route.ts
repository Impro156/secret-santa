import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const invite = new URL(request.url).searchParams.get("invite") ?? "";
  if (!/^[a-f0-9]{64}$/i.test(invite)) return NextResponse.json({ error: "Invalid invite." }, { status: 400 });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_invitation_requirements", { p_invite_token: invite });
  if (error || !data?.[0]) return NextResponse.json({ error: "This invite is expired or unavailable." }, { status: 404 });
  return NextResponse.json({ roomName: data[0].room_name, verifiedEmailRequired: data[0].verified_email_required });
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  }
  let body: { invite?: unknown; pin?: unknown; nickname?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter your invite details and try again." }, { status: 400 }); }
  const invite = typeof body.invite === "string" ? body.invite.trim() : "";
  const pin = typeof body.pin === "string" ? body.pin.trim() : "";
  const nickname = typeof body.nickname === "string" ? body.nickname.trim() : "";
  if (!/^[a-f0-9]{64}$/i.test(invite) || !/^\d{4,8}$/.test(pin) || nickname.length < 1 || nickname.length > 50) {
    return NextResponse.json({ error: "Check your invite, 4 to 8 digit PIN, and nickname." }, { status: 400 });
  }
  const supabase = await createClient();
  const { data: rows, error } = await supabase.rpc("join_secret_santa_room", { p_invite_token: invite, p_pin: pin, p_nickname: nickname });
  if (error) return NextResponse.json({ error: "That invite or PIN didn’t work, the nickname is taken, or a verified college email is required." }, { status: 400 });
  const participant = rows?.[0];
  if (!participant?.participant_token) return NextResponse.json({ error: "We couldn’t finish joining this room." }, { status: 400 });
  const result = NextResponse.json({ roomName: participant.room_name }, { headers: { "Cache-Control": "private, no-store" } });
  result.cookies.set("ss_participant", participant.participant_token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 90,
  });
  return result;
}

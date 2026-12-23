import { NextResponse } from "next/server";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.json({ error: "Participant joining is temporarily unavailable." }, { status: 503 });
  let body: { invite?: unknown; pin?: unknown; nickname?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter your invite details and try again." }, { status: 400 }); }
  const invite = typeof body.invite === "string" ? body.invite.trim() : "";
  const pin = typeof body.pin === "string" ? body.pin.trim() : "";
  const nickname = typeof body.nickname === "string" ? body.nickname.trim() : "";
  if (!/^[a-f0-9]{64}$/i.test(invite) || !/^\d{4,8}$/.test(pin) || nickname.length < 1 || nickname.length > 50) {
    return NextResponse.json({ error: "Check your invite, 4 to 8 digit PIN, and nickname." }, { status: 400 });
  }
  const response = await fetch(`${url}/rest/v1/rpc/join_secret_santa_room`, {
    method: "POST", cache: "no-store",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_invite_token: invite, p_pin: pin, p_nickname: nickname }),
  });
  if (!response.ok) return NextResponse.json({ error: "That invite or PIN didn’t work, or this nickname is already taken." }, { status: 400 });
  const rows = await response.json();
  const participant = Array.isArray(rows) ? rows[0] : null;
  if (!participant?.participant_token) return NextResponse.json({ error: "We couldn’t finish joining this room." }, { status: 400 });
  const result = NextResponse.json({ roomName: participant.room_name });
  result.cookies.set("ss_participant", participant.participant_token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 90,
  });
  return result;
}

import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function PATCH(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  const token = (await cookies()).get("ss_participant")?.value;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !key) return NextResponse.json({ error: "Your participant link has expired." }, { status: 401 });
  let body: { nickname?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Nickname is invalid." }, { status: 400 }); }
  if (typeof body.nickname !== "string" || !body.nickname.trim() || body.nickname.trim().length > 50) return NextResponse.json({ error: "Nickname must be 1 to 50 characters." }, { status: 400 });
  const response = await fetch(`${url}/rest/v1/rpc/participant_update_nickname`, { method: "POST", cache: "no-store", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_token: token, p_nickname: body.nickname.trim() }) });
  if (!response.ok || await response.json() !== true) return NextResponse.json({ error: "Nickname changes are closed or that nickname is already taken." }, { status: 403 });
  return NextResponse.json({ saved: true }, { headers: { "Cache-Control": "private, no-store" } });
}

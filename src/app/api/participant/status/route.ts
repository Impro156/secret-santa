import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  const token = (await cookies()).get("ss_participant")?.value;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !key) return NextResponse.json({ error: "This participant link has expired. Ask the organizer for a fresh invite." }, { status: 401 });
  const response = await fetch(`${url}/rest/v1/rpc/participant_get_status`, { method: "POST", cache: "no-store", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_token: token }) });
  const rows = response.ok ? await response.json() : [];
  if (!Array.isArray(rows) || !rows[0]) return NextResponse.json({ error: "This participant link has expired or was revoked. Ask the organizer for help." }, { status: 401 });
  return NextResponse.json(rows[0], { headers: { "Cache-Control": "private, no-store" } });
}

import { NextResponse } from "next/server";

const rpc = async (name: string, args: Record<string, unknown>) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Service unavailable");
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: "POST", cache: "no-store",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!response.ok) throw new Error("Request failed");
  return response.json();
};
const noStore = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const token = request.headers.get("cookie")?.match(/(?:^|;\s*)ss_participant=([^;]+)/)?.[1];
  if (!token) return NextResponse.json({ error: "Participant link required." }, { status: 401, headers: noStore });
  try {
    const [announcements, hints, giftStatus, partyCount] = await Promise.all([
      rpc("participant_list_announcements", { p_token: decodeURIComponent(token) }),
      rpc("participant_list_hints", { p_token: decodeURIComponent(token) }),
      rpc("participant_get_gift_status", { p_token: decodeURIComponent(token) }),
      rpc("participant_get_party_count", { p_token: decodeURIComponent(token) }),
    ]);
    return NextResponse.json({ announcements, hints, giftStatus, partyCount }, { headers: noStore });
  } catch { return NextResponse.json({ error: "Couldn’t load room updates." }, { status: 503, headers: noStore }); }
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403, headers: noStore });
  const token = request.headers.get("cookie")?.match(/(?:^|;\s*)ss_participant=([^;]+)/)?.[1];
  if (!token) return NextResponse.json({ error: "Participant link required." }, { status: 401, headers: noStore });
  let body: { action?: unknown; value?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400, headers: noStore }); }
  const action = body.action;
  try {
    let result: unknown;
    if (action === "hint" && typeof body.value === "string" && body.value.trim().length <= 1000) {
      result = await rpc("participant_send_hint", { p_token: decodeURIComponent(token), p_body: body.value.trim() });
    } else if (action === "gift" && ["planned", "purchased", "wrapped", "delivered"].includes(String(body.value))) {
      result = await rpc("participant_update_gift_status", { p_token: decodeURIComponent(token), p_status: body.value });
    } else if (action === "party") {
      result = await rpc("participant_party_checkin", { p_token: decodeURIComponent(token) });
    } else return NextResponse.json({ error: "Invalid action." }, { status: 400, headers: noStore });
    if (result === false || result === null) return NextResponse.json({ error: "This action isn’t available yet." }, { status: 409, headers: noStore });
    return NextResponse.json({ result }, { headers: noStore });
  } catch { return NextResponse.json({ error: "Couldn’t update your room." }, { status: 503, headers: noStore }); }
}

import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function PUT(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  const token = (await cookies()).get("ss_participant")?.value;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !key) return NextResponse.json({ error: "Your participant link has expired." }, { status: 401 });
  let body: { items?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Wishlist text is invalid." }, { status: 400 }); }
  if (typeof body.items !== "string" || body.items.length > 5000) return NextResponse.json({ error: "Keep your wishlist under 5,000 characters." }, { status: 400 });
  const response = await fetch(`${url}/rest/v1/rpc/participant_update_wishlist`, { method: "POST", cache: "no-store", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_token: token, p_items: body.items }) });
  if (!response.ok || await response.json() !== true) return NextResponse.json({ error: "Wishlist editing is closed or this link is no longer valid." }, { status: 403 });
  return NextResponse.json({ saved: true }, { headers: { "Cache-Control": "private, no-store" } });
}

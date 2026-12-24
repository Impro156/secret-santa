import { NextResponse } from "next/server";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  let body: { token?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid recovery link." }, { status: 400 }); }
  if (typeof body.token !== "string" || !/^[a-f0-9]{64}$/i.test(body.token)) return NextResponse.json({ error: "Invalid recovery link." }, { status: 400 });
  const response = NextResponse.json({ recovered: true }, { headers: { "Cache-Control": "private, no-store" } });
  response.cookies.set("ss_participant", body.token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 90 });
  return response;
}

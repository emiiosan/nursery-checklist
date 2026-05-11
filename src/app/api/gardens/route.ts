import { Redis } from "@upstash/redis";

const kv = new Redis({
  url: process.env.KV_REST_API_URL!,
  token: process.env.KV_REST_API_TOKEN!,
});
import { NextRequest, NextResponse } from "next/server";
import { Garden } from "@/lib/data";

// PINを正規化（小文字・空白除去）
function normalizePin(pin: string) {
  return pin.toLowerCase().replace(/\s/g, "");
}

// GET /api/gardens?pin=xxxx
export async function GET(req: NextRequest) {
  const pin = req.nextUrl.searchParams.get("pin");
  if (!pin) return NextResponse.json({ error: "PIN required" }, { status: 400 });

  const key = `nursery:${normalizePin(pin)}`;
  const data = await kv.get<Garden[]>(key);
  return NextResponse.json({ gardens: data ?? [] });
}

// POST /api/gardens  body: { pin, gardens }
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { pin, gardens } = body;
  if (!pin) return NextResponse.json({ error: "PIN required" }, { status: 400 });

  const key = `nursery:${normalizePin(pin)}`;
  // 90日間保持
  await kv.set(key, gardens, { ex: 60 * 60 * 24 * 90 });
  return NextResponse.json({ ok: true });
}

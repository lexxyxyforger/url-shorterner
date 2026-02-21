import { NextRequest, NextResponse } from "next/server";
import { saveUrl, slugExists, getAllEntries, deleteEntry, getTotalClicks } from "@/lib/store";
import { nanoid } from "nanoid";

const SHORT_DOMAIN = "snip.ly";

export async function POST(req: NextRequest) {
  const { url, customSlug } = await req.json();

  if (!url) {
    return NextResponse.json({ error: "URL tidak boleh kosong" }, { status: 400 });
  }

  let normalizedUrl = url.trim();
  if (!/^https?:\/\//i.test(normalizedUrl)) {
    normalizedUrl = "https://" + normalizedUrl;
  }

  try {
    new URL(normalizedUrl);
  } catch {
    return NextResponse.json({ error: "URL tidak valid" }, { status: 400 });
  }

  const slug = customSlug?.trim() || nanoid(7);

  if (slugExists(slug)) {
    return NextResponse.json({ error: "Slug sudah dipakai, coba yang lain" }, { status: 409 });
  }

  const entry = saveUrl(slug, normalizedUrl);
  const base = req.nextUrl.origin;

  return NextResponse.json({
    shortUrl: `https://${SHORT_DOMAIN}/${slug}`,
    realUrl: `${base}/${slug}`,
    entry,
  });
}

export async function GET(req: NextRequest) {
  const entries = getAllEntries();
  const totalClicks = getTotalClicks();
  const base = req.nextUrl.origin;
  return NextResponse.json({ entries, totalClicks, totalLinks: entries.length, base });
}

export async function DELETE(req: NextRequest) {
  const { slug } = await req.json();
  const deleted = deleteEntry(slug);
  if (!deleted) {
    return NextResponse.json({ error: "Tidak ditemukan" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
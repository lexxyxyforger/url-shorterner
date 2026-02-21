import { NextRequest, NextResponse } from "next/server";
import { getEntry, incrementClick } from "@/lib/store";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const entry = getEntry(slug);

  if (!entry) {
    return new NextResponse(
      `<!DOCTYPE html><html><head><title>404 - Link Not Found</title>
      <meta charset="utf-8"><style>
        body{margin:0;background:#0a0a0f;color:#e2e2f0;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center;}
        h1{font-size:3rem;margin:0;color:#6ee7b7;}p{color:#8888aa;margin:12px 0;}a{color:#818cf8;text-decoration:none;}
      </style></head><body>
      <div><h1>404</h1><p>Link tidak ditemukan atau sudah dihapus.</p><a href="/">← Kembali ke Home</a></div>
      </body></html>`,
      { status: 404, headers: { "Content-Type": "text/html" } }
    );
  }

  incrementClick(slug);
  return NextResponse.redirect(entry.originalUrl);
}
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  const token = (await cookies()).get("token-pfs2")?.value;
  if (!token) return NextResponse.json({ usuario: null });

  try {
    const backend = process.env.BACKEND_URL || "http://localhost:5000";
    const response = await fetch(`${backend}/usuario/me`, {
      headers: { cookie: `token-pfs2=${encodeURIComponent(token)}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 401) return NextResponse.json({ usuario: null });
    if (!response.ok) return NextResponse.json({ msg: "Não foi possível verificar a sessão." }, { status: 503 });
    return NextResponse.json({ usuario: await response.json() });
  } catch {
    return NextResponse.json({ msg: "Não foi possível conectar ao servidor." }, { status: 503 });
  }
}

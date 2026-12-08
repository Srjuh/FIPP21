import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const token = request.cookies.get("token-pfs2")?.value;
  if (!token) return NextResponse.redirect(new URL("/login", request.url));

  try {
    const backend = process.env.BACKEND_URL || "http://localhost:5000";
    const response = await fetch(`${backend}/usuario/me`, {
      headers: { cookie: `token-pfs2=${encodeURIComponent(token)}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 401) return NextResponse.redirect(new URL("/login?expirada=1", request.url));
    if (!response.ok) return new NextResponse("Não foi possível validar a sessão no servidor.", { status: 503 });
    return NextResponse.next();
  } catch {
    return new NextResponse("Não foi possível conectar ao servidor para validar a sessão.", { status: 503 });
  }
}

export const config = { matcher: ["/lobby/:path*", "/sala/:path*"] };

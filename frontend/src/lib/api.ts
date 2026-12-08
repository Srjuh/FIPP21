export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public dados: { msg?: string; detalhe?: string; codigo?: string; participanteId?: number } = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function api<T>(path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/backend${path}`, {
      method: body === undefined ? "GET" : "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Não foi possível conectar ao servidor. Verifique se o backend está funcionando.", 0);
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json") ? await response.json() : null;
  if (!response.ok) {
    const details = data && typeof data === "object" ? data : {};
    throw new ApiError(
      [details.msg || `Erro do servidor (${response.status}).`, details.detalhe].filter(Boolean).join(" "),
      response.status,
      details,
    );
  }
  if (data === null) throw new ApiError("O servidor retornou uma resposta inválida.", response.status);
  return data as T;
}

export function mensagemErro(error: unknown): string {
  return error instanceof Error ? error.message : "Não foi possível concluir a operação.";
}

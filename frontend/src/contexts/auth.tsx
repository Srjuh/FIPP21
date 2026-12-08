"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { Usuario } from "@/lib/types";

type AuthContextType = {
  usuario: Usuario | null;
  carregando: boolean;
  erroSessao: string | null;
  login: (email: string, senha: string) => Promise<void>;
  logout: () => Promise<void>;
  atualizar: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroSessao, setErroSessao] = useState<string | null>(null);
  const versao = useRef(0);

  const atualizar = useCallback(() => {
    const atualizacao = ++versao.current;
    return fetch("/api/session", { cache: "no-store" })
      .then(async resposta => {
        if (!resposta.ok) throw new Error("Não foi possível verificar a sessão.");
        return resposta.json() as Promise<{ usuario: Usuario | null }>;
      })
      .then(dados => {
        if (atualizacao !== versao.current) return;
        setUsuario(dados.usuario);
        setErroSessao(null);
      })
      .catch(() => {
        if (atualizacao !== versao.current) return;
        setUsuario(null);
        setErroSessao("Não foi possível verificar sua sessão. Confira a conexão com o servidor.");
      })
      .finally(() => { if (atualizacao === versao.current) setCarregando(false); });
  }, []);

  useEffect(() => { void atualizar(); }, [atualizar]);

  const login = useCallback(async (email: string, senha: string) => {
    await api("/login", { email, senha });
    ++versao.current;
    setCarregando(false);
    const atual = await api<Usuario>("/usuario/me");
    setUsuario(atual);
    setErroSessao(null);
  }, []);

  const logout = useCallback(async () => {
    const resposta = await fetch("/api/session/logout", { method: "POST" });
    if (!resposta.ok) throw new Error("Não foi possível encerrar a sessão.");
    ++versao.current;
    setUsuario(null);
    setErroSessao(null);
    setCarregando(false);
  }, []);

  const value = useMemo(() => ({ usuario, carregando, erroSessao, login, logout, atualizar }),
    [usuario, carregando, erroSessao, login, logout, atualizar]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth precisa de AuthProvider.");
  return context;
}

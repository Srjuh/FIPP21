"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Brand } from "@/components/brand";
import { useAuth } from "@/contexts/auth";
import { mensagemErro } from "@/lib/api";

export function AppHeader() {
  const { usuario, logout } = useAuth();
  const router = useRouter();
  const [erro, setErro] = useState("");
  const [saindo, setSaindo] = useState(false);

  async function sair() {
    if (saindo) return;
    setSaindo(true);
    try {
      await logout();
      router.replace("/");
      router.refresh();
    } catch (error) {
      setErro(mensagemErro(error));
      setSaindo(false);
    }
  }

  return <><header className="app-header"><div className="header-inner"><Brand /><nav className="app-nav"><Link href="/lobby">O salão</Link><span className="user-chip"><span className="avatar">{usuario?.nome.charAt(0).toUpperCase() || "?"}</span><span>{usuario?.nome || "Carregando..."}</span></span><button className="logout" onClick={sair} disabled={saindo}>{saindo ? "Saindo..." : "Sair"}</button></nav></div></header>{erro && <div className="notice error" role="alert">{erro}</div>}</>;
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/contexts/auth";
import { api, mensagemErro } from "@/lib/api";
import { Brand } from "@/components/brand";

export function AuthForm({ cadastro }: { cadastro: boolean }) {
  const router = useRouter();
  const { login } = useAuth();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ocupado) return;
    setErro("");
    setOcupado(true);
    try {
      if (cadastro) {
        await api("/usuario", { nome: nome.trim(), email: email.trim(), senha });
        setSucesso(true);
      } else {
        await login(email.trim(), senha);
        router.replace("/lobby");
        router.refresh();
      }
    } catch (error) {
      setErro(mensagemErro(error));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-top"><Brand /><Link href="/" className="back-link">← Voltar ao início</Link></div>
      <div className="auth-layout">
        <div className="auth-side"><div className="eyebrow"><span className="eyebrow-line" /> A CASA É SUA</div><h1>{cadastro ? <>Puxa uma<br /><em>cadeira.</em></> : <>Bom te ver<br /><em>de novo.</em></>}</h1><p>{cadastro ? "Uma conta, muitas rodadas e boas histórias pra contar." : "O baralho já está na mesa. Só falta você."}</p><div className="auth-art"><span>♠</span><span>♥</span><span>♣</span><span>♦</span><small>FIPP21 · BOA COMPANHIA</small></div></div>
        <div className="auth-card">
          <div className="card-kicker">{cadastro ? "NOVO POR AQUI?" : "BEM-VINDO DE VOLTA"}</div>
          <h2>{cadastro ? "Crie sua conta" : "Entre na roda"}</h2>
          <p>{cadastro ? "É rapidinho. Depois é só chamar a turma." : "Informe seus dados para acessar suas mesas."}</p>
          {sucesso ? <div className="success-panel" role="status"><strong>Conta criada!</strong><p>Agora é só entrar para começar a jogar.</p><Link className="button full" href="/login">Ir para o login <span>→</span></Link></div> :
            <form onSubmit={enviar} className="form-stack">
              {cadastro && <label>Seu nome<input value={nome} onChange={e => setNome(e.target.value)} placeholder="Como podemos te chamar?" autoComplete="name" required maxLength={100} /></label>}
              <label>E-mail<input value={email} onChange={e => setEmail(e.target.value)} placeholder="voce@exemplo.com" type="email" autoComplete="email" required maxLength={100} /></label>
              <label>Senha<input value={senha} onChange={e => setSenha(e.target.value)} placeholder="Sua senha" type="password" autoComplete={cadastro ? "new-password" : "current-password"} required maxLength={200} /></label>
              {erro && <div className="notice error" role="alert">{erro}</div>}
              <button className="button full" disabled={ocupado} type="submit">{ocupado ? "Só um instante..." : cadastro ? "Criar minha conta" : "Entrar"} <span>→</span></button>
            </form>}
          <div className="auth-switch">{cadastro ? <>Já tem conta? <Link href="/login">Entre aqui</Link></> : <>Ainda não tem conta? <Link href="/cadastro">Cadastre-se</Link></>}</div>
        </div>
      </div>
      <div className="auth-footer">CRÉDITOS FICTÍCIOS. BOA COMPANHIA DE VERDADE. <span>♠ ♥ ♣ ♦</span></div>
    </main>
  );
}

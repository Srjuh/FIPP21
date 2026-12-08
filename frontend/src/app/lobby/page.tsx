"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { useAuth } from "@/contexts/auth";
import { api, ApiError, mensagemErro } from "@/lib/api";
import type { Sala } from "@/lib/types";

export default function LobbyPage() {
  const router = useRouter();
  const { usuario } = useAuth();
  const [salas, setSalas] = useState<Sala[]>([]);
  const [nome, setNome] = useState("");
  const [codigo, setCodigo] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const carregar = useCallback(() => {
    return api<Sala[]>("/sala")
      .then(resultado => { setSalas(resultado); setErro(""); })
      .catch(error => setErro(mensagemErro(error)))
      .finally(() => setCarregando(false));
  }, []);
  useEffect(() => { void carregar(); }, [carregar]);

  async function entrar(id: number) {
    try {
      await api("/sala/entrar", { codigoSala: id });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409 && error.message === "O usuário já está nesta sala!") {
        router.push(`/sala/${id}`);
        return;
      }
      if (error instanceof ApiError && error.dados.participanteId) {
        sessionStorage.setItem(`fipp21-sala-${id}-aviso`, error.message);
        router.push(`/sala/${id}`);
        return;
      }
      throw error;
    }
    router.push(`/sala/${id}`);
  }

  async function criar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ocupado) return;
    setOcupado(true); setErro("");
    try {
      const resultado = await api<{ salaId: number }>("/sala", { salaNome: nome.trim() });
      try { await entrar(resultado.salaId); }
      catch (error) { await carregar(); throw new Error(`Sala criada (código ${resultado.salaId}), mas não foi possível entrar: ${mensagemErro(error)}`); }
    } catch (error) { setErro(mensagemErro(error)); }
    finally { setOcupado(false); }
  }

  async function entrarCodigo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = Number(codigo);
    if (!Number.isSafeInteger(id) || id <= 0) { setErro("Informe um código de sala válido."); return; }
    if (ocupado) return;
    setOcupado(true); setErro("");
    try { await entrar(id); } catch (error) { setErro(mensagemErro(error)); }
    finally { setOcupado(false); }
  }

  async function abrir(id: number) {
    if (ocupado) return;
    setOcupado(true); setErro("");
    try { await entrar(id); } catch (error) { setErro(mensagemErro(error)); }
    finally { setOcupado(false); }
  }

  return <>
    <AppHeader />
    <main className="lobby page-wrap">
      <div className="breadcrumb">FIPP21 <span>/</span> O SALÃO</div>
      <div className="lobby-title"><div><div className="eyebrow"><span className="eyebrow-line" /> O SALÃO ESTÁ ABERTO</div><h1>Chega mais, <em>{usuario?.nome.split(" ")[0] || "jogador"}.</em></h1><p>Escolha uma mesa ou chame a turma pra uma nova rodada.</p></div><div className="lobby-seal">BOA<br /><strong>JOGADA!</strong><span>♠ ♥ ♣ ♦</span></div></div>
      {erro && <div className="notice error" role="alert">{erro}</div>}
      <div className="lobby-columns">
        <section className="rooms-section"><div className="section-title"><div><span className="small-label">SEU CANTINHO NO SALÃO</span><h2>Suas mesas <span>✦</span></h2></div><button className="text-button" onClick={() => { setCarregando(true); void carregar(); }} disabled={carregando}>Atualizar ↻</button></div>
          {carregando ? <div className="empty-state">Carregando suas mesas...</div> : salas.length === 0 ? <div className="empty-state"><div className="empty-symbol">♣</div><strong>Ainda não tem mesa por aqui.</strong><p>Crie uma mesa e convide seus amigos para jogar.</p></div> :
            <div className="room-grid">{salas.map(sala => <button key={sala.sal_id} className="room-card" onClick={() => void abrir(sala.sal_id)} disabled={ocupado}><span className="room-card-top">MESA DA CASA <span>↗</span></span><span className="room-card-suit">♠</span><strong>{sala.sal_nome}</strong><span className="room-card-code">CÓDIGO #{sala.sal_id}</span><span className="room-card-bottom">PUXAR UMA CADEIRA <span>→</span></span></button>)}</div>}
          <p className="room-footnote">* Aqui aparecem as mesas que você criou. Para visitar outra mesa, use o código ao lado.</p>
        </section>
        <aside className="lobby-aside">
          <div className="aside-card"><span className="small-label">TEM MAIS LUGAR NA MESA</span><h2>Monte sua mesa.</h2><p>Dê um nome pra sala e compartilhe o código com a turma.</p><form onSubmit={criar} className="form-stack"><label>Nome da mesa<input value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex.: Mesa da resenha" required maxLength={200} /></label><button className="button full" type="submit" disabled={ocupado}>{ocupado ? "Um instante..." : "Criar mesa"} <span>↗</span></button></form></div>
          <div className="aside-card join-card"><span className="small-label">FOI CONVIDADO?</span><h2>Entre na roda.</h2><p>Use o código que seu amigo compartilhou.</p><form onSubmit={entrarCodigo} className="form-stack"><label>Código da mesa<input value={codigo} onChange={e => setCodigo(e.target.value)} placeholder="Digite o código" type="number" min="1" step="1" required /></label><button className="button button-outline full" type="submit" disabled={ocupado}>Entrar na mesa <span>→</span></button></form></div>
          <div className="credits-note"><span>✦</span> Aqui a aposta é só de brincadeira. Os créditos são fictícios.</div>
        </aside>
      </div>
    </main>
  </>;
}

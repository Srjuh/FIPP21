"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { AppHeader } from "@/components/app-header";
import { useAuth } from "@/contexts/auth";
import { api, ApiError, mensagemErro } from "@/lib/api";
import type { Carta, EstadoRodada, EventoSala, Jogador, Participante, Rodada, Sala } from "@/lib/types";

type NomeUsuario = { usu_id: number; usu_nome: string };
type Conexao = "conectando" | "conectado" | "reconectando" | "indisponivel";

function valor(value: number | string) {
  return Number(value).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function Cartas({ cartas }: { cartas: Carta[] }) {
  if (!cartas.length) return <div className="cards-placeholder">As cartas vêm já</div>;
  return <div className="playing-cards">{cartas.map((carta, index) => carta.visivel ?
    <Image key={`${carta.codigo}-${index}`} src={carta.imagem} alt={`Carta ${carta.codigo}`} className="playing-card" width={65} height={91} unoptimized /> :
    <div key={`oculta-${index}`} className="card-back" aria-label="Carta oculta do dealer"><span>♠</span><small>FIPP21</small></div>)}</div>;
}

function estadoTexto(jogador: Jogador, fase: Rodada["fase"]) {
  const nomes: Record<string, string> = {
    Aguardando: "Aguardando aposta", Apostou: "Aposta confirmada", Jogando: "Na rodada",
    Parou: "Parou", Estourou: "Estourou", Blackjack: "Blackjack!", Ganhou: "Vitória!",
    Perdeu: "Derrota", Empatou: "Empate", Fora: "Fora da rodada",
  };
  if (fase === "Jogadores" && jogador.status === "Blackjack") return "Blackjack!";
  return nomes[jogador.status] || jogador.status;
}

export default function SalaPage() {
  const params = useParams<{ id: string }>();
  const salaId = Number(params.id);
  const valida = Number.isSafeInteger(salaId) && salaId > 0;
  const router = useRouter();
  const { usuario, carregando: carregandoUsuario } = useAuth();
  const [participantes, setParticipantes] = useState<Participante[]>([]);
  const [nomes, setNomes] = useState<NomeUsuario[]>([]);
  const [nomeSala, setNomeSala] = useState("");
  const [rodada, setRodada] = useState<Rodada | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [membro, setMembro] = useState(false);
  const [conexao, setConexao] = useState<Conexao>("conectando");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [erroCodigo, setErroCodigo] = useState("");
  const [ocupado, setOcupado] = useState("");
  const [aposta, setAposta] = useState("50");
  const [copiado, setCopiado] = useState(false);
  const [usuariosPorParticipante, setUsuariosPorParticipante] = useState<Record<number, number>>({});
  const revisao = useRef(0);
  const requisicaoAtiva = useRef(false);

  const carregarParticipantes = useCallback(async () => {
    const [lista, usuarios] = await Promise.all([
      api<Participante[]>(`/participante/${salaId}`),
      api<NomeUsuario[]>("/usuario"),
    ]);
    setUsuariosPorParticipante(anteriores => ({
      ...anteriores, ...Object.fromEntries(lista.map(p => [Number(p.par_id), Number(p.usu_id)])),
    }));
    setParticipantes(lista);
    setNomes(usuarios);
    return lista;
  }, [salaId]);

  const atualizarRodada = useCallback(async () => {
    const versao = ++revisao.current;
    try {
      const estado = await api<EstadoRodada>(`/blackjack/estado/${salaId}`);
      if (versao === revisao.current) setRodada(estado);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        if (versao === revisao.current) setRodada(null);
      } else {
        throw error;
      }
    }
  }, [salaId]);

  useEffect(() => {
    if (carregandoUsuario || !valida || !usuario) return;
    let ativa = true;
    async function iniciar() {
      try {
        const [lista, salas, usuarios] = await Promise.all([
          api<Participante[]>(`/participante/${salaId}`),
          api<Sala[]>("/sala/todas_salas"),
          api<NomeUsuario[]>("/usuario"),
        ]);
        if (!ativa) return;
        const participante = lista.find(p => Number(p.usu_id) === usuario!.id);
        setUsuariosPorParticipante(anteriores => ({
          ...anteriores, ...Object.fromEntries(lista.map(p => [Number(p.par_id), Number(p.usu_id)])),
        }));
        setParticipantes(lista);
        setNomeSala(salas.find(s => Number(s.sal_id) === salaId)?.sal_nome || `Mesa ${salaId}`);
        setNomes(usuarios);
        setMembro(Boolean(participante));
        if (participante) await atualizarRodada();
        const avisoEntrada = sessionStorage.getItem(`fipp21-sala-${salaId}-aviso`);
        if (avisoEntrada) { setAviso(avisoEntrada); sessionStorage.removeItem(`fipp21-sala-${salaId}-aviso`); }
      } catch (error) {
        if (ativa) setErro(mensagemErro(error));
      } finally {
        if (ativa) setCarregando(false);
      }
    }
    void iniciar();
    return () => { ativa = false; };
  }, [atualizarRodada, carregandoUsuario, salaId, usuario, valida]);

  useEffect(() => {
    if (!membro || !valida) return;
    let encerrado = false;
    let socket: WebSocket | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let tentativas = 0;

    function conectar() {
      if (encerrado) return;
      setConexao(tentativas ? "reconectando" : "conectando");
      const endereco = process.env.NEXT_PUBLIC_WS_URL ||
        `${location.protocol === "https:" ? "wss:" : "ws:"}//${location.hostname}:5000/ws`;
      try {
        socket = new WebSocket(endereco);
      } catch {
        setConexao("indisponivel");
        setErro("Endereço do WebSocket inválido. Verifique NEXT_PUBLIC_WS_URL.");
        return;
      }
      socket.onopen = () => socket?.send(JSON.stringify({ tipo: "entrar", salaId }));
      socket.onmessage = event => {
        try {
          const mensagem = JSON.parse(String(event.data)) as EventoSala;
          if (mensagem.tipo === "inscrito") {
            tentativas = 0;
            setConexao("conectado");
            void Promise.all([atualizarRodada(), carregarParticipantes()]).catch(error => setErro(mensagemErro(error)));
          } else if (mensagem.tipo === "rodada" && mensagem.estado) {
            ++revisao.current;
            setRodada(mensagem.estado);
            if (mensagem.erro) setErro(mensagem.erro);
            void carregarParticipantes().catch(error => setErro(mensagemErro(error)));
          } else if (mensagem.tipo === "participante_entrou" || mensagem.tipo === "participante_saiu") {
            void carregarParticipantes().catch(error => setErro(mensagemErro(error)));
          } else if (mensagem.tipo === "rodada_cancelada") {
            setRodada(null);
            setAviso("A rodada interrompida foi cancelada. Você já pode começar outra.");
          } else if (mensagem.tipo === "erro") {
            setErro(mensagem.msg || "Não foi possível acompanhar a mesa em tempo real.");
            setConexao("indisponivel");
          }
        } catch {
          setErro("O servidor enviou um evento de jogo inválido.");
        }
      };
      socket.onclose = event => {
        if (encerrado) return;
        if (event.code === 1008) {
          setConexao("indisponivel");
          setErro("Sua sessão expirou. Entre novamente para acompanhar a mesa.");
          return;
        }
        setConexao("reconectando");
        tentativas++;
        timer = setTimeout(conectar, Math.min(1000 * 2 ** Math.min(tentativas - 1, 4), 15000));
      };
    }
    conectar();
    return () => {
      encerrado = true;
      if (timer) clearTimeout(timer);
      if (socket) socket.close();
    };
  }, [atualizarRodada, carregarParticipantes, membro, salaId, valida]);

  async function executar(acao: string, extra: Record<string, unknown> = {}) {
    if (requisicaoAtiva.current) return;
    requisicaoAtiva.current = true;
    setOcupado(acao); setErro(""); setErroCodigo(""); setAviso("");
    const versao = revisao.current;
    try {
      const resultado = await api<EstadoRodada>(`/blackjack/${acao}`, { salaId, ...extra });
      if (versao === revisao.current) { ++revisao.current; setRodada(resultado); }
      await carregarParticipantes();
    } catch (error) {
      setErro(mensagemErro(error));
      if (error instanceof ApiError) setErroCodigo(error.dados.codigo || "");
      try { await atualizarRodada(); } catch (syncError) { setErro(`${mensagemErro(error)} ${mensagemErro(syncError)}`); }
    } finally { requisicaoAtiva.current = false; setOcupado(""); }
  }

  async function apostar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await executar("apostar", { valor: Number(aposta) });
  }

  async function cancelar() {
    if (requisicaoAtiva.current) return;
    requisicaoAtiva.current = true; setOcupado("cancelar"); setErro("");
    try {
      await api("/blackjack/cancelar-interrompida", { salaId });
      setRodada(null); setErroCodigo(""); setAviso("Rodada cancelada. Você já pode iniciar uma nova.");
    } catch (error) { setErro(mensagemErro(error)); }
    finally { requisicaoAtiva.current = false; setOcupado(""); }
  }

  async function sair() {
    if (requisicaoAtiva.current) return;
    requisicaoAtiva.current = true; setOcupado("sair"); setErro("");
    try { await api("/sala/sair", { codigoSala: salaId }); router.replace("/lobby"); }
    catch (error) { setErro(mensagemErro(error)); requisicaoAtiva.current = false; setOcupado(""); }
  }

  async function copiar() {
    try { await navigator.clipboard.writeText(String(salaId)); setCopiado(true); setTimeout(() => setCopiado(false), 2500); }
    catch { setErro("Não foi possível copiar o código. Você pode selecioná-lo e copiá-lo manualmente."); }
  }

  if (!valida) return <><AppHeader /><main className="page-wrap"><div className="notice error">Código de mesa inválido.</div><Link href="/lobby">Voltar ao salão</Link></main></>;
  if (!carregandoUsuario && !usuario) return <><AppHeader /><main className="page-wrap"><div className="notice error">Não foi possível validar sua sessão. Entre novamente ou verifique a conexão.</div><Link href="/login">Ir para o login</Link></main></>;
  if (carregando || carregandoUsuario) return <><AppHeader /><main className="page-wrap loading-page">Preparando sua mesa...</main></>;
  if (!membro) return <><AppHeader /><main className="page-wrap"><div className="notice error">{erro || "Você não está participando desta mesa. Entre usando o código no salão."}</div><Link href="/lobby" className="button">Voltar ao salão →</Link></main></>;

  const meuParticipante = participantes.find(p => Number(p.usu_id) === usuario?.id);
  const meuId = meuParticipante?.par_id;
  const eu = rodada?.jogadores.find(j => Number(j.parId) === Number(meuId));
  const aguardandoProxima = rodada && !eu;
  const minhaVez = rodada?.fase === "Jogadores" && Number(rodada.jogadorDaVez) === Number(meuId);
  const podeApostar = rodada?.fase === "Apostas" && eu?.status === "Aguardando";
  const nomeDoJogador = (parId: number) => {
    if (Number(parId) === Number(meuId)) return `${usuario?.nome || "Você"} (você)`;
    return nomes.find(n => Number(n.usu_id) === usuariosPorParticipante[Number(parId)])?.usu_nome || `Participante ${parId}`;
  };
  const listaJogadores = rodada?.jogadores || [];
  const esperando = participantes.filter(p => !listaJogadores.some(j => Number(j.parId) === Number(p.par_id)));
  const statusRodada = !rodada ? "Mesa pronta para uma rodada" : rodada.fase === "Apostas" ? "Aguardando apostas" : rodada.fase === "Finalizada" ? "Rodada encerrada" : minhaVez ? "É a sua vez!" : "Turno dos jogadores";
  const statusConexao = { conectado: "Ao vivo", conectando: "Conectando", reconectando: "Reconectando", indisponivel: "Desconectado" }[conexao];

  return <>
    <AppHeader />
    <main className="game-page page-wrap">
      <div className="game-breadcrumb"><Link href="/lobby">← O salão</Link><span>/</span><span>{nomeSala}</span></div>
      <div className="game-title"><div><div className="eyebrow"><span className="eyebrow-line" /> A MESA TÁ POSTA</div><h1>{nomeSala}</h1><p>Código da mesa <strong>#{salaId}</strong> <button className="copy-button" onClick={() => void copiar()}>{copiado ? "Copiado!" : "Copiar código ⧉"}</button></p></div><div className="game-title-actions"><span className={`connection ${conexao}`}><i />{statusConexao}</span><button className="button button-outline button-small" disabled={Boolean(ocupado)} onClick={() => void sair()}>{ocupado === "sair" ? "Saindo..." : "Sair da mesa"}</button></div></div>
      {erro && <div className="notice error" role="alert">{erro}</div>}
      {aviso && <div className="notice info" role="status">{aviso}</div>}
      {conexao !== "conectado" && <div className="notice info" role="status">Conexão em tempo real {conexao === "reconectando" ? "interrompida; tentando reconectar." : conexao === "indisponivel" ? "indisponível." : "sendo estabelecida."} As jogadas dependem do estado do servidor.</div>}
      <div className="game-layout">
        <section className="game-main" aria-label="Mesa de blackjack">
          <div className="game-bar"><div><span className="small-label">RODADA</span><strong>{rodada ? `#${rodada.rodId}` : "—"}</strong></div><div className="game-phase"><span className="phase-dot" />{statusRodada}</div><div className="game-count"><span className="small-label">NA MESA</span><strong>{participantes.length} {participantes.length === 1 ? "pessoa" : "pessoas"}</strong></div></div>
          <div className="table-surround">
            <div className="game-table">
              <div className="table-dealer"><div className="seat-heading"><span className="seat-avatar dealer-avatar">♠</span><div><strong>Dealer</strong><small>A CASA · {rodada?.dealer.pontos ?? 0} PONTOS VISÍVEIS</small></div></div><Cartas cartas={rodada?.dealer.cartas || []} /></div>
              <div className="table-divider"><span>FIPP<span>21</span></span><small>CADA UM CONTRA O DEALER</small></div>
              <div className="table-players">
                {listaJogadores.length === 0 && <div className="table-empty"><span>♣</span><p>A próxima rodada começa aqui.</p></div>}
                {listaJogadores.map(j => <article key={j.parId} className={`player-seat ${Number(j.parId) === Number(meuId) ? "my-seat" : ""} ${rodada?.jogadorDaVez === j.parId ? "active-seat" : ""}`}>
                  <div className="seat-heading"><span className="seat-avatar">{nomeDoJogador(j.parId).charAt(0).toUpperCase()}</span><div><strong>{nomeDoJogador(j.parId)}</strong><small>{rodada && estadoTexto(j, rodada.fase)} {rodada?.jogadorDaVez === j.parId ? "· VEZ DE JOGAR" : ""}</small></div><span className="seat-points">{j.pontos}<small>PTS</small></span></div>
                  <Cartas cartas={j.cartas} /><div className="seat-meta"><span>APOSTA <b>{valor(j.aposta)}</b></span><span>SALDO <b>{valor(j.saldo)}</b></span></div>
                </article>)}
              </div>
            </div>
          </div>
          {esperando.length > 0 && <div className="waiting-strip"><strong>Aguardando a próxima rodada:</strong> {esperando.map(p => nomeDoJogador(p.par_id)).join(", ")}</div>}
        </section>
        <aside className="game-sidebar">
          <div className="action-card"><div className="action-heading"><div><span className="small-label">SUA VEZ DE JOGAR</span><h2>{minhaVez ? "É com você!" : podeApostar ? "Faça sua aposta." : rodada?.fase === "Finalizada" ? "Boa rodada!" : "Fique à vontade."}</h2></div><span>✦</span></div>
            <div className="balance-line"><span>SEU SALDO</span><strong>{valor(eu?.saldo ?? meuParticipante?.par_saldo ?? 0)} <small>CRÉDITOS</small></strong></div>
            {aguardandoProxima && <p className="action-hint">Você chegou durante a rodada. Sua cadeira está reservada para a próxima.</p>}
            {!rodada && <p className="action-hint">Inicie uma rodada para começar a apostar.</p>}
            {rodada && !eu && Number(meuParticipante?.par_saldo) <= 10 && <p className="action-hint">Seu saldo precisa ser maior que 10 para jogar.</p>}
            {podeApostar && <form className="form-stack" onSubmit={apostar}><label>Valor da aposta<input type="number" value={aposta} onChange={e => setAposta(e.target.value)} min="10" max={eu?.saldo} step="0.01" required /></label><small className="form-help">Mínimo de 10 créditos. Sua aposta é individual.</small><button className="button full" disabled={Boolean(ocupado)} type="submit">{ocupado === "apostar" ? "Confirmando..." : "Confirmar aposta"} <span>→</span></button></form>}
            {rodada?.fase === "Apostas" && !podeApostar && !aguardandoProxima && <p className="action-hint">Aguardando as apostas dos outros participantes.</p>}
            {rodada?.fase === "Apostas" && rodada.jogadores.some(j => j.status === "Apostou") && <button className="button button-outline full action-secondary" disabled={Boolean(ocupado)} onClick={() => void executar("iniciar-distribuicao")}>Distribuir agora</button>}
            {rodada?.fase === "Apostas" && <small className="form-help">Ao distribuir agora, quem ainda não apostou fica fora desta rodada.</small>}
            {rodada?.fase === "Jogadores" && <><p className="action-hint">{minhaVez ? "Peça outra carta ou pare com a pontuação que tem." : `Aguarde a vez de ${rodada.jogadorDaVez ? nomeDoJogador(rodada.jogadorDaVez) : "o dealer"}.`}</p><div className="move-buttons"><button className="button" disabled={!minhaVez || Boolean(ocupado)} onClick={() => void executar("pedir-carta")}>Pedir carta <span>+</span></button><button className="button button-outline" disabled={!minhaVez || Boolean(ocupado)} onClick={() => void executar("parar")}>Parar <span>■</span></button></div></>}
            {(!rodada || rodada.fase === "Finalizada") && <button className="button full action-secondary" disabled={Boolean(ocupado)} onClick={() => void executar("rodada")}>{ocupado === "rodada" ? "Preparando..." : "Iniciar próxima rodada"} <span>→</span></button>}
            {erro && rodada && rodada.fase !== "Finalizada" && <button className="text-button action-secondary" disabled={Boolean(ocupado)} onClick={() => void executar("continuar")}>Tentar continuar a rodada →</button>}
            {erroCodigo === "RODADA_NAO_RECUPERADA" && <button className="button button-outline full action-secondary" disabled={Boolean(ocupado)} onClick={() => void cancelar()}>Cancelar rodada interrompida</button>}
          </div>
          <div className="people-card"><div className="section-title"><div><span className="small-label">BOA COMPANHIA</span><h2>Na mesa <span>✦</span></h2></div><span className="people-count">{participantes.length}</span></div><ul>{participantes.map(p => <li key={p.par_id}><span className="person-initial">{nomeDoJogador(p.par_id).charAt(0).toUpperCase()}</span><span><strong>{nomeDoJogador(p.par_id)}</strong><small>{rodada?.jogadorDaVez === p.par_id ? "Jogando agora" : "Na mesa"} · {valor(rodada?.jogadores.find(j => j.parId === p.par_id)?.saldo ?? p.par_saldo)} créditos</small></span><i /></li>)}</ul></div>
          <div className="game-reminder"><span>✦</span> Sem dinheiro de verdade. Aqui a diversão é que vale.</div>
        </aside>
      </div>
    </main>
  </>;
}

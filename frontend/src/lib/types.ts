export type Usuario = { id: number; nome: string; email: string };
export type Sala = { sal_id: number; sal_nome: string };
export type Participante = {
  par_id: number;
  usu_id: number;
  par_saldo: number | string;
  par_dtsaida: string | null;
};

export type Carta =
  | { visivel: false }
  | { visivel: true; codigo: string; imagem: string; valor: number; naipe: string };

export type Jogador = {
  parId: number;
  ordem: number;
  saldo: number;
  aposta: number;
  lucro: number;
  status: string;
  pontos: number;
  cartas: Carta[];
};

export type Rodada = {
  rodId: number;
  fase: "Apostas" | "Jogadores" | "Finalizada";
  jogadorDaVez: number | null;
  dealer: { pontos: number; cartas: Carta[] };
  jogadores: Jogador[];
};

export type EstadoRodada = Rodada & { participanteId: number };
export type EventoSala = {
  tipo: string;
  salaId?: number;
  estado?: Rodada;
  erro?: string;
  msg?: string;
};

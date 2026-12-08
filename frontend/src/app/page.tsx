import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero">
          <div className="hero-inner">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-line" /> O SEU BOTECO ONLINE <span className="star">✦</span></div>
              <h1>Puxa uma cadeira <em>e vem pro</em> <span>21.</span></h1>
              <p>O baralho tá na mesa. Chama os amigos, faz tua aposta e tenta a sorte. Aqui, o único adversário é o dealer.</p>
              <div className="hero-actions"><Link href="/cadastro" className="button button-large">Chegar junto <span>↗</span></Link><Link href="#como-jogar" className="text-link">Primeira vez por aqui? <span>↓</span></Link></div>
              <div className="hero-note"><span className="mini-suits">♠ ♥ ♣ ♦</span> CRÉDITOS FICTÍCIOS. DIVERSÃO DE VERDADE.</div>
            </div>
            <div className="hero-art" aria-label="Ilustração de uma mesa de bar com cartas">
              <div className="art-shadow" />
              <div className="art-table">
                <div className="table-ring"><span>FIPP21</span><small>O BARALHO TÁ NA MESA</small></div>
                <div className="art-card art-card-one"><b>A</b><span>♠</span><b>A</b></div>
                <div className="art-card art-card-two"><b>10</b><span>♥</span><b>10</b></div>
                <div className="art-chip"><span>21</span></div>
                <div className="art-coaster"><span>BOA<br />RODADA</span></div>
              </div>
              <div className="art-stamp">A MESA<br /><strong>É SUA!</strong><span>✦ ✦ ✦</span></div>
              <div className="art-caption">01 / PUXE A CADEIRA. O RESTO É HISTÓRIA.</div>
            </div>
          </div>
          <div className="hero-bottom"><span>FEITO PRA JOGAR JUNTO</span><span>✦</span><span>SEMPRE TEM LUGAR PRA MAIS UM</span><span>✦</span><span>SEM PRESSA, SEM COMPLICAÇÃO</span></div>
        </section>
        <section className="intro-section" id="como-jogar">
          <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> A CASA EXPLICA</div><h2>O jogo é simples.<br /><em>A resenha é certa.</em></h2></div><p>Reúne a turma numa sala e joga cada um por si contra o dealer. É 21 do jeito que tem que ser.</p></div>
          <div className="rule-grid">
            <article><span className="rule-number">01</span><div className="rule-symbol">♣</div><h3>Chama a turma</h3><p>Crie sua sala, compartilhe o código e acomode seus amigos na mesa.</p></article>
            <article><span className="rule-number">02</span><div className="rule-symbol">♦</div><h3>Faça sua aposta</h3><p>Cada participante começa com 1.000 créditos fictícios e aposta por rodada.</p></article>
            <article><span className="rule-number">03</span><div className="rule-symbol">♠</div><h3>Chegue perto do 21</h3><p>Peça carta ou pare. Vença o dealer sem estourar e leve a rodada.</p></article>
          </div>
        </section>
        <section className="closing"><div><span className="eyebrow">JÁ PODE CHEGAR</span><h2>Tem lugar na mesa.</h2><p>O melhor do jogo é a companhia.</p></div><Link href="/cadastro" className="button button-cream">Criar minha conta <span>↗</span></Link></section>
      </main>
      <footer className="footer"><strong>FIPP21 <span>✦</span></strong><span>UM JOGO ENTRE AMIGOS. SEM DINHEIRO REAL.</span><span>FEITO PRA BOA COMPANHIA.</span></footer>
    </>
  );
}

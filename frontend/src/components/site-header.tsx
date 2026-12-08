"use client";

import Link from "next/link";
import { Brand } from "@/components/brand";
import { useAuth } from "@/contexts/auth";

export function SiteHeader() {
  const { usuario, carregando } = useAuth();
  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand />
        <nav className="header-nav" aria-label="Navegação principal">
          <Link className="nav-about" href="/#como-jogar">Como jogar</Link>
          {!carregando && usuario ? <Link className="button button-small" href="/lobby">Ir pro salão <span>↗</span></Link> :
            <><Link className="nav-login" href="/login">Entrar</Link><Link className="button button-small" href="/cadastro">Criar conta <span>↗</span></Link></>}
        </nav>
      </div>
    </header>
  );
}

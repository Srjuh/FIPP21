# 03 — Frontend: navegação e estado

## Páginas

| Endereço | Arquivo | Papel |
|---|---|---|
| `/` | [page.tsx](../../frontend/src/app/page.tsx) | Página institucional e regras resumidas. |
| `/cadastro` | [cadastro/page.tsx](../../frontend/src/app/cadastro/page.tsx) | Usa `AuthForm` em modo cadastro. |
| `/login` | [login/page.tsx](../../frontend/src/app/login/page.tsx) | Usa `AuthForm` em modo login. |
| `/lobby` | [lobby/page.tsx](../../frontend/src/app/lobby/page.tsx) | Lista salas criadas pelo usuário; cria e entra por código. |
| `/sala/[id]` | [sala/[id]/page.tsx](../../frontend/src/app/sala/%5Bid%5D/page.tsx) | Mostra participantes, cartas, apostas, turnos, resultados e ações. |

[layout.tsx](../../frontend/src/app/layout.tsx) envolve a aplicação no `AuthProvider`. [globals.css](../../frontend/src/app/globals.css) contém a identidade visual existente.

## Componentes e autenticação

- [auth-form.tsx](../../frontend/src/components/auth-form.tsx) valida o formulário no navegador, chama `api()` e apresenta sucesso/erro. O backend repete as validações necessárias.
- [site-header.tsx](../../frontend/src/components/site-header.tsx), [app-header.tsx](../../frontend/src/components/app-header.tsx) e [brand.tsx](../../frontend/src/components/brand.tsx) compõem os cabeçalhos e a marca.
- [auth.tsx](../../frontend/src/contexts/auth.tsx): `atualizar()` consulta `/api/session`; `login()` chama o backend e busca `/usuario/me`; `logout()` chama `/api/session/logout` e limpa o estado React.
- [api/session/route.ts](../../frontend/src/app/api/session/route.ts) valida o cookie no backend. [api/session/logout/route.ts](../../frontend/src/app/api/session/logout/route.ts) expira o cookie no navegador. Não há revogação de JWT no servidor.
- [proxy.ts](../../frontend/src/proxy.ts) protege `/lobby` e `/sala`; sem cookie redireciona ao login e, se o backend estiver indisponível, responde 503 em vez de autorizar.

## HTTP e WebSocket

[api.ts](../../frontend/src/lib/api.ts) envia `GET` ou `POST` para `/api/backend`, inclui cookies da mesma origem e transforma erros em `ApiError`. [next.config.ts](../../frontend/next.config.ts) encaminha para `BACKEND_URL`, por padrão `http://localhost:5000`. [types.ts](../../frontend/src/lib/types.ts) descreve os formatos usados pelo cliente.

Na mesa, `carregarParticipantes()` consulta participantes autorizados e nomes permitidos; `atualizarRodada()` busca estado. `executar()` envia ações REST e bloqueia uma segunda requisição da mesma interface enquanto a primeira está pendente. Um `WebSocket` em `/ws` envia `{tipo: "entrar", salaId}` e recebe `inscrito`, `rodada`, entrada/saída e cancelamento. O cliente tenta reconectar com intervalos crescentes; o backend aguarda 30 segundos após a última conexão cair antes de liberar a rodada.

Uma revisão (`revisao`) impede que uma resposta HTTP antiga sobrescreva um evento mais recente. No servidor, a fila e a verificação de turno continuam sendo a autoridade.

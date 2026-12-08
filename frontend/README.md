# FIPP21 — frontend

Interface Next.js para o backend Express deste repositório. As apostas usam créditos fictícios.

## Executar localmente

1. Prepare o banco MySQL e configure o backend conforme o README da raiz.
2. No `.env` do backend, configure `FRONTEND_ORIGIN=http://localhost:3000` para permitir o WebSocket do navegador. Inicie o backend na porta 5000.
3. Na pasta `frontend`, copie `.env.exemplo` para `.env.local` se precisar alterar os endereços. Os valores padrão são `BACKEND_URL=http://localhost:5000` e `NEXT_PUBLIC_WS_URL=ws://localhost:5000/ws`.
4. Execute `npm install` e `npm run dev` na pasta `frontend`, depois abra `http://localhost:3000`.

Use o mesmo hostname para frontend e WebSocket (por exemplo, `localhost` em ambos). O login usa um cookie HTTP-only compartilhado pelo hostname, e o backend precisa aceitar a origem exata do frontend. Se mudar a porta do Next.js, atualize `FRONTEND_ORIGIN` no backend. Configure `NEXT_PUBLIC_WS_URL` antes do build de produção, pois variáveis públicas são incorporadas ao frontend.

O Next.js encaminha `/api/backend/*` para `BACKEND_URL`; não é necessário habilitar CORS para essas requisições. O WebSocket conecta diretamente ao backend. Em produção, use HTTPS/WSS e configure URLs e cookies compatíveis com o domínio publicado.

## Comandos

- `npm run dev`: desenvolvimento.
- `npm run build`: build de produção.
- `npm start`: inicia o build de produção.
- `npm run typecheck`: verifica os tipos.
- `npm run lint`: verifica o código com ESLint.

O backend valida a sessão no proxy de rotas privadas e nas chamadas da API. Como não há endpoint de logout no backend, o frontend remove o cookie local; isso não revoga um token que já tenha sido copiado. A lista de mesas do salão contém as salas criadas pelo usuário; para entrar em outra, informe seu código.

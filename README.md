# Luzevela

Aplicação de loja virtual com página de produto, checkout por Pix e painel administrativo.

## Stack

- TanStack Start + React
- Vite
- Tailwind CSS
- Supabase (banco, autenticação, storage e realtime)
- Nitro / Cloudflare Workers
- Vitest

## Desenvolvimento

Requisitos: Node.js 22+ ou Bun.

```sh
bun install
bun run dev
```

A aplicação fica disponível em `http://localhost:8080`.

## Variáveis de ambiente

Copie `.env.example` para `.env` e preencha os valores do seu projeto Supabase.

```sh
cp .env.example .env
```

As chaves de servidor, como `SUPABASE_SERVICE_ROLE_KEY`, nunca devem ser expostas no navegador nem commitadas.

## Scripts

```sh
bun run dev      # ambiente de desenvolvimento
bun run build    # build de produção
bun run test     # testes
bun run lint     # análise estática
```

## Estrutura

- `src/routes` — páginas e rotas de API
- `src/components` — componentes de interface
- `src/lib` — regras de negócio, integrações e server functions
- `src/integrations/supabase` — clientes Supabase
- `drizzle/migrations` — schema do banco
- `src/test` — testes automatizados

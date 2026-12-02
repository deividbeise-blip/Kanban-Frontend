// Gera src/environments/environment.production.ts a partir da variável de ambiente API_URL.
//
// Roda antes do build de produção (`pnpm run build`). Na Vercel, API_URL é configurada em
// Settings > Environment Variables; assim, trocar o endereço do backend não exige mudar código.
// O arquivo gerado está no .gitignore: só existe na máquina/servidor que fez o build.
//
// Uso local: API_URL=https://meu-backend.com/api node scripts/set-env.mjs

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUTPUT = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'src',
  'environments',
  'environment.production.ts',
);

function fail(message) {
  console.error(`\n[set-env] ERRO: ${message}\n`);
  console.error('Defina a URL pública da API antes do build de produção, por exemplo:');
  console.error('  API_URL=https://kanban-backend.onrender.com/api pnpm run build\n');
  console.error('Na Vercel: Settings > Environment Variables > API_URL.\n');
  process.exit(1);
}

const raw = process.env.API_URL?.trim();
if (!raw) {
  fail('a variável de ambiente API_URL não está definida.');
}

let url;
try {
  url = new URL(raw);
} catch {
  fail(`API_URL não é uma URL válida: "${raw}". Use uma URL completa, com http(s)://.`);
}

if (url.protocol !== 'https:' && url.protocol !== 'http:') {
  fail(`API_URL precisa começar com https:// (ou http:// para testes locais): "${raw}".`);
}
// A URL vai parar no JavaScript público do app: nada de usuário/senha, query ou fragmento.
if (url.username || url.password || url.search || url.hash) {
  fail('API_URL não pode ter usuário/senha, query string (?...) nem fragmento (#...).');
}

const isLocal = ['localhost', '127.0.0.1'].includes(url.hostname);
if (url.protocol === 'http:' && !isLocal) {
  console.warn(`[set-env] Aviso: API_URL usa http:// sem TLS (${url.origin}). Prefira https://.`);
}

// Sem barra no final: os services montam `${apiUrl}/auth/login`.
const apiUrl = url.href.replace(/\/+$/, '');

const content = `// ARQUIVO GERADO por scripts/set-env.mjs a partir de API_URL. Não edite nem versione.
export const environment = {
  production: true,
  apiUrl: ${JSON.stringify(apiUrl)},
};
`;

mkdirSync(dirname(OUTPUT), { recursive: true });
writeFileSync(OUTPUT, content, 'utf8');
console.log(`[set-env] environment.production.ts gerado com apiUrl = ${apiUrl}`);

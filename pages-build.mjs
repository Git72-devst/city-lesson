import { cp, writeFile } from 'node:fs/promises';

let origin;
try {
  origin = new URL(process.env.CITY_API_ORIGIN);
  if (origin.protocol !== 'https:' || origin.pathname !== '/' || origin.search || origin.hash || origin.username || origin.password) {
    throw new Error('Invalid API origin');
  }
} catch {
  console.error('Задайте CITY_API_ORIGIN: HTTPS-адрес Cloudflare Worker без пути.');
  process.exit(1);
}

const output = new URL('./dist/', import.meta.url);
await cp(new URL('./public/', import.meta.url), output, { recursive: true });
await writeFile(new URL('runtime.mjs', output), `export const API_ORIGIN = ${JSON.stringify(origin.origin)};\n`);
await writeFile(new URL('.nojekyll', output), '');
console.log('Готова сборка для GitHub Pages.');

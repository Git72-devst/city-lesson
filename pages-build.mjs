import { cp, readdir, readFile, writeFile } from 'node:fs/promises';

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
if (/^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA ?? '')) {
  const entry = new URL('index.html', output);
  const html = await readFile(entry, 'utf8');
  const revision = process.env.GITHUB_SHA.slice(0, 12);
  await writeFile(entry, html.replace(/((?:href|src)="\.\/[\w-]+\.(?:css|mjs))"/g, `$1?v=${revision}"`));
  const modules = (await readdir(output)).filter(file => file.endsWith('.mjs'));
  await Promise.all(modules.map(async file => {
    const module = new URL(file, output);
    const source = await readFile(module, 'utf8');
    const updated = source.replace(/^(import .* from ['"]\.\/[\w-]+\.mjs)(['"])/gm, `$1?v=${revision}$2`);
    if (source !== updated) await writeFile(module, updated);
  }));
}
await writeFile(new URL('.nojekyll', output), '');
console.log('Готова сборка для GitHub Pages.');

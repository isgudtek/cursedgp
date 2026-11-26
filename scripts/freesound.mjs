#!/usr/bin/env node
/**
 * Freesound helper for the game's sound effects. Run it on your own machine, not in the browser.
 *
 *   FREESOUND_API_KEY=... node scripts/freesound.mjs search "male scream" [max-seconds]
 *   FREESOUND_API_KEY=... node scripts/freesound.mjs fetch <sound-id> <file-name>
 *
 * `search` lists CC0 sounds only. `fetch` downloads the sound's preview MP3 into public/sfx/<file-name>.mp3 and adds a
 * line to public/sfx/CREDITS.txt. It refuses any sound that is not CC0.
 *
 * The key is read from the environment and sent in the Authorization header. It is never written to a file or printed.
 */
import { mkdir, appendFile, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const API = 'https://freesound.org/apiv2';
const CC0 = 'http://creativecommons.org/publicdomain/zero/1.0/';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SFX_DIR = join(ROOT, 'public', 'sfx');
const CREDITS = join(SFX_DIR, 'CREDITS.txt');

const key = process.env.FREESOUND_API_KEY;
if (!key) {
  console.error('Set FREESOUND_API_KEY first (see the comment at the top of this file).');
  process.exit(1);
}

async function api(path, params = {}) {
  const url = new URL(`${API}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, { headers: { Authorization: `Token ${key}` } });
  if (!res.ok) throw new Error(`Freesound ${res.status} for ${path}`);
  return res.json();
}

async function search(query, maxSeconds = 2) {
  const data = await api('/search/text/', {
    query,
    filter: `license:"Creative Commons 0" duration:[0.2 TO ${maxSeconds}]`,
    fields: 'id,name,username,duration,previews',
    page_size: '15',
  });
  for (const r of data.results) {
    console.log(`${r.id}\t${r.duration.toFixed(2)}s\t${r.name}\tby ${r.username}\t${r.previews['preview-hq-mp3']}`);
  }
  console.log(`${data.results.length} CC0 results shown (${data.count} total).`);
}

async function fetchSound(id, name) {
  if (!/^[a-z0-9-]+$/i.test(name)) throw new Error('File name: letters, digits and dashes only.');
  const s = await api(`/sounds/${id}/`, { fields: 'id,name,username,license,duration,previews,url' });
  if (s.license !== CC0) throw new Error(`Sound ${id} is not CC0 (${s.license}). Not downloaded.`);
  const res = await fetch(s.previews['preview-hq-mp3']);
  if (!res.ok) throw new Error(`Preview download failed: ${res.status}`);
  await mkdir(SFX_DIR, { recursive: true });
  const out = join(SFX_DIR, `${name}.mp3`);
  await writeFile(out, Buffer.from(await res.arrayBuffer()));
  const line = `${name}.mp3 | Freesound #${s.id} "${s.name}" by ${s.username} | CC0 | ${s.url}\n`;
  let existing = '';
  try { existing = await readFile(CREDITS, 'utf8'); } catch { /* first download */ }
  if (!existing) await appendFile(CREDITS, 'Sound credits (all CC0, no attribution required; listed for the record)\n');
  await appendFile(CREDITS, line);
  console.log(`Saved ${out}`);
}

const [cmd, a, b] = process.argv.slice(2);
try {
  if (cmd === 'search' && a) await search(a, b ? Number(b) : undefined);
  else if (cmd === 'fetch' && a && b) await fetchSound(a, b);
  else console.error('Usage: search "<query>" [max-seconds] | fetch <sound-id> <file-name>');
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

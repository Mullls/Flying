// Envoie le « À retenir » du dernier récap en notification ntfy (iPhone / Mac).
import { readFile } from 'node:fs/promises';
const topic = process.env.NTFY_TOPIC;
if (!topic) { console.log('NTFY_TOPIC absent'); process.exit(0); }
const r = JSON.parse(await readFile(new URL('../data/recap.json', import.meta.url), 'utf8'));
const first = (r.blocks || [])[0] || { points: [] };
const body = first.points.map(p => '• ' + p.t).join('\n').slice(0, 3500) || 'Nouveau récap disponible.';
const res = await fetch('https://ntfy.sh/' + topic, { method: 'POST', body, headers: {
  Title: r.slot === 'manuel' ? 'Récap Flying (à la demande)' : 'Récap Flying', Tags: 'airplane', Click: 'https://mullls.github.io/Flying/' } });
console.log('ntfy', res.status);

/* Regenerates spot-daily.json from the source and refuses to write it unless it matches the source.
   Run this before every publish:   node scripts/refresh-spot.mjs
   The page draws its gold history from this file, so a file that has drifted from the source is a
   wrong chart that looks right. The last close must equal the source's last close, and the last
   date must be the most recent weekday the source has published. */
import fs from 'node:fs';

const SRC = 'https://xaus.com/api/v1/history';
const OUT = new URL('../spot-daily.json', import.meta.url);

const get = async () => {
  const r = await fetch(SRC, { cache: 'no-store' });
  if (!r.ok) throw new Error('source answered ' + r.status);
  return r.json();
};

const d = await get();
const pts = Array.isArray(d && d.points) ? d.points : [];
if (pts.length < 60) throw new Error('source returned ' + pts.length + ' points');
if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d.first_party_from || ''))) throw new Error('source lost first_party_from: every candle would be called Spot');

const last = pts[pts.length - 1];
if (!(Number(last.c) > 0)) throw new Error('last point has no close');
if (!/^\d{4}-\d{2}-\d{2}$/.test(String(last.d))) throw new Error('last point has no date');

/* the last point has to be the newest weekday on or before today, or the file is behind the market */
const lastDate = new Date(last.d + 'T00:00:00Z');
const now = new Date();
let expect = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
while (expect.getUTCDay() === 0 || expect.getUTCDay() === 6) expect = new Date(expect.getTime() - 864e5);
if (lastDate < new Date(expect.getTime() - 4 * 864e5)) throw new Error('file would be behind the market: last point ' + last.d + ', expected around ' + expect.toISOString().slice(0, 10));

/* a second, independent read: the file is only written if both agree on the last close */
const again = await get();
const last2 = (again.points || [])[again.points.length - 1];
if (!last2 || last2.d !== last.d || Number(last2.c) !== Number(last.c)) {
  throw new Error('two reads of the source disagree on the last close: ' + last.d + ' ' + last.c + ' vs ' + (last2 && last2.d) + ' ' + (last2 && last2.c));
}

d.mirrored_at = new Date().toISOString();
fs.writeFileSync(OUT, JSON.stringify(d) + '\n');

/* read back what was written and check it against the source one more time */
const written = JSON.parse(fs.readFileSync(OUT, 'utf8'));
const wl = written.points[written.points.length - 1];
if (wl.d !== last.d || Number(wl.c) !== Number(last.c)) throw new Error('written file does not match the source');
console.log('spot-daily.json: ' + written.points.length + ' points, last ' + wl.d + ' close ' + wl.c + ' = source, mirrored_at ' + written.mirrored_at);

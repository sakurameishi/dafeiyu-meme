// Run with Node.js 18+. Bundle the relative-path gallery and both PNG sizes for file:// use.
import { readFile, writeFile, readdir } from 'node:fs/promises';

const here = file => new URL(file, import.meta.url);
const html = await readFile(here('index.html'), 'utf8');
const anchor = 'const embedded = null;';
if (!html.includes(anchor)) throw Error('Missing embed marker in index.html');
const images = {};
const groups = html.match(/const groups = \{([\s\S]*?)\n\};/)?.[1];
const ids = [...(groups || '').matchAll(/'([a-z]+) /g)].map(match => match[1]);
if (ids.length !== 48 || new Set(ids).size !== 48) throw Error('Expected 48 distinct gallery entries');
const signature = Buffer.from('89504e470d0a1a0a', 'hex');
for (const [folder, size] of [['stickers', 148], ['hd', 320]]) {
  const names = (await readdir(here(folder))).filter(n => /\.png$/i.test(n));
  if (names.length !== ids.length) throw Error('Expected 48 PNGs in ' + folder);
  images[folder] = {};
  for (const id of ids) {
    const filename = id + '.png';
    if (!names.includes(filename)) throw Error('Missing sticker ' + folder + '/' + filename);
    const data = await readFile(here(folder + '/' + filename));
    if (data.length < 33 || !data.subarray(0, 8).equals(signature) ||
        data.readUInt32BE(16) !== size || data.readUInt32BE(20) !== size || data[25] !== 6) {
      throw Error('Expected a square RGBA PNG of ' + size + ' px at ' + folder + '/' + filename);
    }
    images[folder][id] = 'data:image/png;base64,' + data.toString('base64');
  }
}
const output = html.replace(anchor, 'const embedded = ' + JSON.stringify(images) + ';');
await writeFile(here('dafeiyu-meme.html'), output);
console.log('Built dafeiyu-meme.html with 48 stickers in two sizes.');

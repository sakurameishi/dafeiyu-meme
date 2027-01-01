import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read = p => readFileSync(new URL('../'+p, import.meta.url));
const json = p => JSON.parse(read(p));
const pack = 'packs/dafeiyu-meme/';
const {manifest, memes} = json(pack+'memes.json');
const gallery = read('index.html').toString();

test('48 unique stickers and 6 moods across the gallery and pack', () => {
  assert.deepEqual(json(pack+'manifest.json'), manifest);
  assert.equal(manifest.id, 'dafeiyu-meme');
  assert.match(manifest.name, /大肥鱼.*Big Fat Fish/);
  assert.doesNotMatch(JSON.stringify({manifest, memes}), /哈基米|hajimi|猫耳|猫爪|猫猫|异瞳|白龙|shirohime|龙翼|龙焰|dragon/i);
  assert.match(manifest.description, /鲸鱼发夹.*人物形象来自 zipzippipe/);
  assert.equal(manifest.source, 'dafeiyu-meme');
  assert.equal(manifest.count, 48);
  assert.equal(memes.length, manifest.count);
  for (const key of ['file_name', 'path', 'caption', 'file_hash']) {
    assert.equal(new Set(memes.map(m => m[key])).size, 48, key);
  }
  const groups = [
    ['daily', 'roger working queue coffee note morning night bye'],
    ['happy', 'passed nice gain launch lightbulb ship party fix'],
    ['confused', 'inspect dizzy compare think shock lost sample doubt'],
    ['angry', 'bug stop rerun squish oom nope fire push'],
    ['sad', 'oops spent diverged timeout down disconnect empty rain'],
    ['shy', 'love hide wish flowers blush hug snack awkward'],
  ];
  assert.deepEqual(memes.map(m => m.path), groups.flatMap(([tag, ids]) =>
    ids.split(' ').map(id => 'memes/' + tag + '/' + id + '.webp')));
  assert.equal(memes.find(m => m.file_name === 'fire.webp').caption, '大肥鱼·鼓嘴喷火');
  const filenames = memes.map(m => m.file_name.replace(/\.webp$/, '.png')).sort();
  for (const dir of ['stickers','hd']) {
    assert.deepEqual(readdirSync(new URL('../'+dir,import.meta.url)).sort(), filenames);
  }
});
for (const m of memes) {
  test(m.file_name, () => {
    assert.match(m.file_name,/^[a-z]+\.webp$/);
    const slug = m.file_name.split('.')[0];
    assert.ok(gallery.includes("'" + slug + ' ' + m.caption.split('·')[1] + ' '), 'Gallery scene mismatch for ' + slug);
    assert.ok(m.keywords.startsWith('大肥鱼 dafeiyu ' + slug + ' '));
    assert.match(m.caption, /^大肥鱼·.+/);
    assert.match(m.scene, /^大肥鱼.+/);
    assert.equal(m.text_overlay, '');
    assert.equal(m.source_name, 'dafeiyu-meme');
    assert.equal(m.path, 'memes/'+m.tag+'/'+m.file_name);
    const data = read(pack+m.path);
    assert.equal(createHash('sha256').update(data).digest('hex').slice(0,16),m.file_hash);
    assert.equal(data.toString('ascii',0,4),'RIFF');
    assert.equal(data.readUInt32LE(4),data.length - 8);
    assert.equal(data.toString('ascii',8,16),'WEBPVP8L');
    assert.equal(data[20],0x2f);
    const properties = data.readUInt32LE(21);
    assert.equal((properties & 0x3fff) + 1, 320);
    assert.equal(((properties >>> 14) & 0x3fff) + 1, 320);
    assert.equal((properties >>> 28) & 1, 1, 'WebP uses transparency');
    for (const [dir,size] of [['stickers',148],['hd',320]]) {
      const img = read(dir+'/'+slug+'.png');
      assert.equal(img.toString('ascii',1,4),'PNG');
      assert.equal(img.readUInt32BE(16),size);
      assert.equal(img.readUInt32BE(20),size);
      assert.equal(img[24],8,'8-bit');
      assert.equal(img[25],6,'RGBA');
    }
  });
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {bundle} from '../plugin/build.mjs';
import {name, toolName, scenes, apply} from '../plugin/host.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const manifest = JSON.parse(read('package.json'));
const source = read('plugin/client.js').toString().replaceAll('\r\n', '\n');
const ids = Object.keys(scenes);

// Exercise the official service contracts without starting a desktop session.
function host() {
  let tool;
  apply({
    agents: {turnBoundaryOf: session => session.boundary},
    tools: {register(def) { assert.equal(tool, undefined); tool = def; }},
  });
  const session = {boundary: {lastTurn: 1, openTurnStartSeq: 4}};
  const controller = new AbortController();
  const exec = {agent: {session}, signal: controller.signal};
  return {tool, session, exec, controller};
}

function client() {
  let module, def, render;
  const slot = 'conversation.chat.turnTail';
  const window = {__ModuleLoader__: {load(row) { assert.equal(module, undefined); module = row; }}};
  runInNewContext(source, {window}, {timeout: 3000});
  assert.equal(module.id, name);
  const plugin = module.factory(specifier => {
    assert.equal(specifier, 'react');
    return {createElement: (type, props) => ({type, props})};
  });
  plugin.apply({
    uiConversation: {events: {register(row) { def = row; }}},
    slots: {
      inject(key, setup) { assert.equal(key, slot); return setup(); },
      register(row, component) {
        assert.equal(row.name, slot);
        assert.equal(row.id, name);
        render = component;
      },
    },
  });
  assert.equal(def.kind, name);
  return {def, render};
}

const native = (meta, turn = 1) => ({
  type: 'tool/result', data: {turn, meta, message: {source: {callId: 'call-1'}, isError: false}},
});
const nested = meta => ({
  type: 'tool/ptc-dispatch', data: {name: toolName, isError: false, meta, rootCallId: 'run', subCallId: 'sub'},
});

test('private DSH bundle exposes only the packaged host, client, locale and patch', () => {
  assert.equal(manifest.name, 'dafeiyu-meme');
  assert.equal(manifest.private, true);
  assert.equal(manifest.name, name);
  assert.equal(manifest.dependencies, undefined);
  assert.equal(manifest.dsh.client.platform, 'web');
  assert.equal(manifest.exports['.'], './plugin/host.mjs');
  assert.equal(manifest.exports['./client'], './plugin/client.js');
  assert.deepEqual(manifest.files.slice().sort(), [
    'ARTWORK.md', 'LICENSE', 'cordis.patch.yml', 'plugin/client.js', 'plugin/host.mjs', 'plugin/locale/*.json',
  ]);
  for (const lang of ['en', 'zh']) {
    const path = manifest.exports['./locale/*.json'].replace('*', lang);
    assert.equal(JSON.parse(read(path)).meta.title, '大肥鱼 · Big Fat Fish');
  }
  assert.match(read(manifest.dsh.bundle.patch).toString(), /^- insert:\s+- id: dafeiyu-meme\s+name: dafeiyu-meme\s*$/);
  assert.equal(source === bundle(), true, 'Rebuild the embedded client with node plugin/build.mjs');
});

test('guidance covers all 48 scenes, restraint and one sticker per turn', () => {
  const {tool} = host();
  assert.equal(tool.name, 'send_dafeiyu');
  assert.equal(ids.length, 48);
  assert.deepEqual(tool.parameters.properties.id.enum, ids);
  assert.deepEqual(tool.output.schema.properties.id.enum, ids);
  assert.equal(tool.parameters.additionalProperties, false);
  const guide = tool.guidance.text;
  for (const text of ['正式报告', '敏感', '停用', '每轮最多一张', '否定', 'fire=鼓嘴喷火']) {
    assert.ok(guide.includes(text));
  }
  for (const id of ids) assert.ok(guide.includes(id + '=' + scenes[id]));
});

test('invalid input, closed sessions and cancellation never select a sticker', async () => {
  const {tool, session, exec, controller} = host();
  for (const args of [null, [], {}, {id: '../morning'}, {id: '__proto__'}, {id: 'toString'},
    {id: 7}, {id: 'love', path: 'arbitrary'}, {id: 'https://invalid.example'}]) {
    await assert.rejects(tool.execute(args, exec));
  }
  await assert.rejects(tool.execute({id: 'morning'}, {...exec, agent: undefined}));
  session.boundary.openTurnStartSeq = null;
  await assert.rejects(tool.execute({id: 'morning'}, exec));
  session.boundary.openTurnStartSeq = 8;
  controller.abort();
  await assert.rejects(tool.execute({id: 'morning'}, exec), {name: 'AbortError'});
});

test('concurrent requests keep the first ID, isolated by Session and open turn', async () => {
  const {tool, exec, session} = host();
  const values = await Promise.all(['hug', 'bye', 'fire'].map(id => tool.execute({id}, exec)));
  assert.deepEqual(values.map(row => row.id), ['hug', 'hug', 'hug']);
  const other = {agent: {session: {boundary: session.boundary}}, signal: exec.signal};
  assert.deepEqual(await tool.execute({id: 'bye'}, other), {turn: 1, id: 'bye'});
  session.boundary = {lastTurn: 2, openTurnStartSeq: 17};
  assert.deepEqual(await tool.execute({id: 'fire'}, exec), {turn: 2, id: 'fire'});
});

test('native and nested results render the exact local sticker outside tool disclosure', async () => {
  const {tool, exec, session} = host();
  const {def, render} = client();
  for (const [index, id] of ids.entries()) {
    const turn = index + 1;
    session.boundary = {lastTurn: turn, openTurnStartSeq: 10 * turn};
    const args = {id};
    const result = await tool.execute(args, exec);
    const meta = tool.output.presentationMeta(args, result);
    assert.equal(JSON.stringify(tool.output.render(args, result)).includes('base64'), false);
    for (const event of [native(meta, turn), nested(meta)]) {
      const match = def.match(event);
      assert.equal(match.id, String(turn));
      assert.equal(match.role, 'start');
      const state = def.start({}, {...match, event});
      const duplicate = nested({[name]: {turn, id: id === 'hug' ? 'bye' : 'hug'}});
      assert.equal(def.update({state}, {event: duplicate}), state);
      assert.equal(def.buildLocationData({state}, 'step', null), null);
      const row = def.buildLocationData({state}, 'turn', null);
      assert.equal(def.buildLocationData({state}, 'turn', row), row);
      assert.equal(row.turn, turn);
      const data = new Map([['deliverables', {produced: ['file']}], [row.key, row.value]]);
      const {type, props} = render({turn: {data}});
      assert.equal(type, 'img');
      assert.equal(props.width, 148);
      assert.equal(props.height, 148);
      assert.equal(props.alt, '');
      const expected = 'data:image/png;base64,' + read('stickers/' + id + '.png').toString('base64');
      assert.ok(props.src === expected, id);
      assert.equal(data.size, 2);
    }
  }
});

test('failed, unrelated and malformed events cannot inject a URL or create a row', () => {
  const {def, render} = client();
  const meta = {[name]: {turn: 1, id: 'night'}};
  const failed = native(meta);
  failed.data.message.isError = true;
  const duplicate = nested(meta);
  duplicate.data.isError = true;
  const other = nested(meta);
  other.data.name = 'other';
  for (const event of [failed, duplicate, other, native(meta, 4), native(undefined),
    {type: 'assistant/message', data: {meta}}, nested({[name]: {id: '__proto__', turn: 1}})]) {
    assert.equal(def.match(event), null);
  }
  for (const id of [undefined, 'https://invalid.example', '../fire', '__proto__', 'constructor']) {
    assert.equal(render({turn: {data: new Map([[name, id]])}}), null);
  }
});

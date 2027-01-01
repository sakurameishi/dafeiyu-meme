// Read-only verification for the complete download and its Desktop installation.
import {readFileSync, readdirSync} from 'node:fs';
import {homedir} from 'node:os';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {bundle} from '../plugin/build.mjs';
import {name, scenes} from '../plugin/host.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(resolve(project, file));
const text = bytes => bytes.toString('utf8').replaceAll('\r\n', '\n');
const assert = (ok, message) => { if (!ok) throw Error(message); };

function verify() {
  const options = process.argv.slice(2);
  assert(options.length === 0 || (options.length === 1 && options[0] === '--files-only'),
    '用法为 node installation/check.mjs [--files-only]');
  const version = JSON.parse(read('package.json')).version;
  const installer = read('installation/' + name + '-' + version + '.tgz');
  const hash = createHash('sha256').update(installer).digest('hex');
  assert(hash === 'b4f2c028855167f78da56b63970ae09cdf59e7eab0cfcda376646458607d98ea',
    '安装包与 1.0.0 发布版的校验值不一致');
  const ids = Object.keys(scenes);
  assert(ids.length === 48, '场景数量不符');
  for (const [dir, size] of [['stickers', 148], ['hd', 320]]) {
    const files = readdirSync(resolve(project, dir)).filter(f => /\.png$/i.test(f));
    assert(files.length === ids.length, dir + ' 图片数量不符');
    const unique = new Set();
    for (const id of ids) {
      const path = dir + '/' + id + '.png';
      const data = read(path);
      assert(files.includes(id + '.png') && data.toString('hex', 0, 8) === '89504e470d0a1a0a'
        && data.readUInt32BE(16) === size && data.readUInt32BE(20) === size
        && data[24] === 8 && data[25] === 6, path + ' 文件名、尺寸或格式不符');
      unique.add(createHash('sha256').update(data).digest('hex'));
    }
    assert(unique.size === 48, dir + ' 有重复图片');
  }
  assert(text(read('plugin/client.js')) === bundle(), '客户端嵌入的图片或代码与源码不符');
  console.log('通过 · 48 个场景、96 张透明 PNG、48 张内嵌贴纸与安装包校验值均匹配');
  if (options.includes('--files-only')) return;
  const home = process.env.DSH_HOME || resolve(homedir(), '.dsh');
  const profile = resolve(home, 'profiles', 'desktop');
  const config = JSON.parse(readFileSync(resolve(profile, 'package.json'), 'utf8'));
  assert(config.dependencies?.[name] && config.dsh?.profile?.bundles?.includes(name),
    'desktop 配置未同时列出插件依赖和启用项');
  const installed = rel => readFileSync(resolve(profile, 'node_modules', name, rel));
  const pkg = JSON.parse(installed('package.json'));
  assert(pkg.name === name && pkg.version === version, '安装版本不匹配');
  for (const rel of ['package.json','cordis.patch.yml','plugin/host.mjs','plugin/client.js',
    'plugin/locale/zh.json','plugin/locale/en.json']) {
    assert(text(read(rel)) === text(installed(rel)), rel + ' 与安装版不符');
  }
  console.log('通过 · desktop 已注册 ' + name + '@' + version + '，安装文件与项目一致');
  console.log('此检查不会调用模型。实际显示效果请在新对话中验证。');
}

try {
  verify();
} catch (error) {
  console.error('检查失败 · ' + error.message);
  process.exitCode = 1;
}

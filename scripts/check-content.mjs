// Check the editable content and its asset paths without installing packages or fetching URLs.
import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { join, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
const errors = [];
const warnings = [];
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function checkText(value, field, optional = false) {
  if (optional && value == null) return;
  if (typeof value !== 'string') errors.push(field + ' 应填写文字。');
}

function checkRows(rows, field, visit, required = true) {
  if (!Array.isArray(rows) || (required && !rows.length)) {
    errors.push(field + (required ? ' 至少需要一项。' : ' 应为列表，可以留空。'));
    return;
  }
  rows.forEach((row, index) => {
    const slot = field + '[' + index + ']';
    if (object(row)) visit(row, slot);
    else errors.push(slot + ' 的格式有误。');
  });
}

// Resolve exactly as a page deployed under a repository subdirectory. Compare each
// filename's case explicitly so a typo also surfaces on a case-insensitive Mac.
function checkAsset(value, field) {
  if (value == null || value === '') return;
  if (typeof value !== 'string' || !value.trim()) {
    errors.push(field + ' 应填写文件路径，或留空。');
    return;
  }
  try {
    if (/^(?:https?:)?\/\//i.test(value)) {
      const remote = new URL(value, 'https://example.invalid/');
      if (!['https:', 'http:'].includes(remote.protocol)) throw new Error();
      warnings.push(field + ' 是外部资源，仅在浏览器访问时加载；请确认公开权限和可用性。');
      return;
    }
    if (/^data:(?:image|audio)\//i.test(value)) {
      warnings.push(field + ' 使用内嵌素材，请在浏览器中确认可以显示或播放。');
      return;
    }
    const base = 'https://example.invalid/this-repository/';
    const url = new URL(value, base);
    if (!url.href.startsWith(base)) throw new Error();
    const parts = decodeURIComponent(url.pathname.slice('/this-repository/'.length)).split('/');
    let file = root;
    for (const part of parts) {
      if (!part || !readdirSync(file).includes(part)) throw new Error();
      file = realpathSync(join(file, part));
      const rel = relative(root, file);
      if (isAbsolute(rel) || rel === '..' || rel.startsWith('..' + sep)) throw new Error();
    }
    if (!statSync(file).isFile()) throw new Error();
  } catch {
    errors.push(field + ' 的文件找不到或路径不适用于这个仓库，请核对位置、大小写和后缀。');
  }
}

function checkContent(c) {
  if (!object(c)) {
    errors.push('请在 content.js 中设置 window.CONTENT。');
    return;
  }
  for (const key of ['name', 'cafe', 'finale']) checkText(c[key], key);
  for (const [section, fields] of Object.entries({
    wish: ['line', 'after'], angel: ['title', 'caption'], letter: ['to', 'from'],
  })) {
    for (const key of fields) checkText(c[section]?.[key], section + '.' + key);
  }
  if (!object(c.photos)) errors.push('photos 应为照片编号和文件的对照表。');
  for (const [key, photo] of Object.entries(object(c.photos) ? c.photos : {})) {
    const slot = 'photos.' + key;
    if (object(photo)) checkAsset(photo.src, slot + '.src');
    else errors.push(slot + ' 应包含照片配置。');
  }
  function checkPhoto(row, slot) {
    if (typeof row.photo !== 'string' || !Object.hasOwn(c.photos || {}, row.photo)) {
      errors.push(slot + '.photo 需要与 photos 里的一个编号对应。');
    }
  }
  checkRows(c.cards, 'cards', (row, slot) => {
    checkPhoto(row, slot);
    checkText(row.text, slot + '.text');
  });
  checkRows(c.coupons, 'coupons', (row, slot) => {
    for (const key of ['title', 'desc']) checkText(row[key], slot + '.' + key);
  });
  checkRows(c.film?.frames, 'film.frames', (row, slot) => {
    checkPhoto(row, slot);
    checkText(row.date, slot + '.date', true);
    checkText(row.text, slot + '.text', true);
  });
  checkRows(c.guestbook, 'guestbook', (row, slot) => {
    checkText(row.from, slot + '.from');
    checkText(row.text, slot + '.text');
    checkAsset(row.audio, slot + '.audio');
  }, false);
  if (!Array.isArray(c.letter?.body)) errors.push('letter.body 应为分段文字组成的列表。');
  else c.letter.body.forEach((line, i) => checkText(line, 'letter.body[' + i + ']'));
  checkText(c.letter?.date, 'letter.date', true);
  checkAsset(c.bgm?.src, 'bgm.src');
}

try {
  const source = readFileSync(join(root, 'content.js'), 'utf8');
  const data = runInNewContext('var window = {};\n' + source + '\n;JSON.stringify(window.CONTENT);', {}, {
    timeout: 1500, contextCodeGeneration: { strings: false, wasm: false },
  });
  checkContent(data === undefined ? undefined : JSON.parse(data));
} catch {
  errors.push('content.js 无法读取，请核对文件、引号、逗号和括号。');
}
for (const warning of warnings) console.warn('提醒：' + warning);
for (const error of errors) console.error('请检查：' + error);
if (errors.length) process.exitCode = 1;
else console.log('内容检查通过。请在浏览器中继续试玩和检查画面。');

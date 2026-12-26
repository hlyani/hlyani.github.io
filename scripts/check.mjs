import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, dirname, sep } from 'node:path';
import { load } from 'cheerio';
import { marked } from 'marked';
import { loadAll } from 'js-yaml';

const site = process.argv.includes('--site');
const errors = new Set();
const fail = (file, message) => errors.add(file + ' — ' + message);
const read = file => readFileSync(file, 'utf8');
const output = file => file === 'README.md' ? 'index.html' : file.replace(/\.md$/, '.html');

function filesIn(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(entry => !entry.isDirectory())
    .map(entry => {
      const path = join(entry.parentPath, entry.name);
      if (entry.isSymbolicLink()) fail(path, '不允许将符号链接发布为资源');
      return relative('.', path).split(sep).join('/');
    });
}

const notes = filesIn('notes').filter(name => name.endsWith('.md'));
const pages = ['README.md', ...notes];
const sources = new Set([...pages, ...filesIn('imgs')]);

// Use a case-sensitive set even on macOS. Never print credential values in CI.
function checkSecrets(file, text) {
  const markers = [
    /\b(?:glpat-|gh[pousr]_|github_pat_|sk-proj-)[\w-]{16,}/,
    /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/,
    /X-API-KEY:\s*[\w-]{24,}/i,
    /\b(?:K10[a-f0-9]{64}::server:|SWMTKN-)[\w-]{12,}/i,
    /--token[ =](?:[\w.-]{40,}|[a-z0-9]{6}\.[a-z0-9]{16}\b)/,
    /\b(?:key|userKey|secret)\s*[:=]\s*['"]?[A-Za-z0-9+/]{38}==/i,
  ];
  const match = markers.map(pattern => pattern.exec(text)).find(Boolean);
  if (match) fail(file, '疑似凭据，检查第 ' + text.slice(0, match.index).split('\n').length + ' 行');
}

function checkLink(file, link, valid) {
  if (!link) return fail(file, '链接目标为空');
  if (/^(?:https?:|mailto:|tel:|#|\/\/)/i.test(link)) return;
  const path = link.split(/[?#]/)[0];
  if (!path) return;
  try {
    const target = join(path.startsWith('/') ? '.' : dirname(file), decodeURIComponent(path))
      .split(sep).join('/');
    const resolved = target.endsWith('/') || target === '.' ? join(target, 'index.html') : target;
    if (!valid.has(resolved.split(sep).join('/'))) fail(file, '找不到站内目标 ' + target);
  } catch {
    fail(file, '无法解析链接中的 URL 编码');
  }
}

function checkSources() {
  const listed = new Set();
  for (const file of ['SUMMARY.md', ...pages]) {
    const text = read(file);
    checkSecrets(file, text);
    const tokens = marked.lexer(text);
    if (tokens.filter(t => t.type === 'heading' && t.depth === 1).length !== 1)
      fail(file, '需要一个一级标题');
    if (tokens.every(t => ['heading', 'space', 'hr'].includes(t.type)))
      fail(file, '页面没有正文');
    marked.walkTokens(tokens, token => {
      if (token.type === 'code') {
        const lang = token.lang?.toLowerCase();
        try {
          if (lang === 'json') JSON.parse(token.text);
          if (lang === 'yaml' || lang === 'yml') loadAll(token.text);
        } catch {
          const offset = text.indexOf(token.raw);
          const location = offset < 0 ? '' : '第 ' + text.slice(0, offset).split('\n').length + ' 行的 ';
          fail(file, location + lang + ' 代码块解析失败');
        }
      }
      if (token.type !== 'link' && token.type !== 'image') return;
      checkLink(file, token.href, sources);
      if (file === 'SUMMARY.md' && token.type === 'link') {
        if (listed.has(token.href)) fail(file, '目录重复收录 ' + token.href);
        listed.add(token.href);
      }
    });
  }
  for (const file of pages) if (!listed.has(file)) fail(file, '未被 SUMMARY.md 收录');
}

function checkSite() {
  const files = new Set(filesIn('_book').map(p => p.slice('_book/'.length)));
  const html = new Set(pages.map(output));
  const index = JSON.parse(read('_book/search_plus_index.json'));
  const home = load(read('_book/index.html'));
  const nav = new Set(home('li.chapter[data-path] > a').map((_, el) => home(el).attr('href')).get());
  const order = Array.from(nav, href => href === './' ? 'index.html' : href);
  for (const file of files) {
    if (file.startsWith('gitbook/') || html.has(file) ||
        ['.nojekyll', 'search_plus_index.json', 'styles/reader.css', 'styles/navigation.js'].includes(file)) continue;
    if (/^imgs\/[\w./-]+\.(?:png|jpe?g|webp|gif|svg)$/i.test(file) && sources.has(file)) continue;
    fail(file, '意外的发布文件');
  }
  if (!files.has('.nojekyll')) fail('_book', '缺少 .nojekyll');
  for (const file of html) {
    const key = file === 'index.html' ? './' : file;
    if (!nav.has(key)) fail(file, '首页没有对应的目录链接');
    if (!index[key]?.body) fail(file, '缺少搜索索引');
    if (!files.has(file)) {
      fail(file, '页面未生成');
      continue;
    }
    const $ = load(read(join('_book', file)));
    const version = Date.parse(JSON.parse($('#honkit-page-context').text()).gitbook.time);
    for (const [tag, attr, path] of [
      ['script[defer]', 'src', 'styles/navigation.js'],
      ['link[rel="stylesheet"]', 'href', 'styles/reader.css'],
    ]) {
      const assets = $(tag).toArray().map(el => $(el).attr(attr)).filter(url => url?.includes(path));
      if (!version || assets.length !== 1 || !assets[0].endsWith(path + '?v=' + version))
        fail(file, '阅读界面资源缺失、重复或版本不一致 ' + path);
    }
    const position = order.indexOf(file);
    for (const [direction, offset] of [['prev', -1], ['next', 1]]) {
      const href = $('.navigation-' + direction).attr('href');
      const target = href && join(dirname(file), href).split(sep).join('/');
      if ((target === './' ? 'index.html' : target) !== order[position + offset])
        fail(file, '翻页链接与目录顺序不符 ' + direction);
    }
    if ($('section.markdown-section h1').length !== 1) fail(file, '生成页面标题数量错误');
    $('section.markdown-section a[href], img[src], script[src], link[href]').each((_, el) =>
      checkLink(file, $(el).attr('href') ?? $(el).attr('src'), files));
  }
  if (Object.keys(index).length !== pages.length) fail('_book', '搜索索引条目数量与页面数量不符');
  checkSecrets('search_plus_index.json', JSON.stringify(index));
}

if (site) checkSite();
else checkSources();
for (const message of errors) console.error(message);
if (errors.size) process.exitCode = 1;
else console.log((site ? '站点与搜索索引' : '目录与 Markdown') + '检查通过，共 ' + pages.length + ' 页。');

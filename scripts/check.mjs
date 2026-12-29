import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, dirname, sep } from 'node:path';
import { load } from 'cheerio';
import { marked } from 'marked';
import rank from '../styles/search.js';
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
        ['.nojekyll', 'search_plus_index.json', 'styles/reader.css', 'styles/navigation.js', 'styles/search.js'].includes(file)) continue;
    if (/^imgs\/[\w./-]+\.(?:png|jpe?g|webp|gif|svg)$/i.test(file) && sources.has(file)) continue;
    fail(file, '意外的发布文件');
  }
  if (!files.has('.nojekyll')) fail('_book', '缺少 .nojekyll');
  const ids = new Map();
  const anchors = [];
  for (const file of html) {
    const key = file === 'index.html' ? './' : file;
    if (!nav.has(key)) fail(file, '首页没有对应的目录链接');
    if (!index[key]?.sections?.length) fail(file, '缺少搜索索引');
    if (!files.has(file)) {
      fail(file, '页面未生成');
      continue;
    }
    const $ = load(read(join('_book', file)));
    const headings = new Set($('.markdown-section [id]').map((_, el) => $(el).attr('id')).get());
    ids.set(file, headings);
    for (const section of index[key]?.sections || []) {
      if (section.id && !headings.has(section.id)) fail(file, '索引指向不存在的标题');
    }
    $('.markdown-section a[href*="#"]').each((_, el) => {
      const url = new URL($(el).attr('href'), 'https://notes.invalid/' + file);
      if (url.origin === 'https://notes.invalid' && url.hash)
        anchors.push([file, decodeURIComponent(url.pathname.slice(1)) || 'index.html', decodeURIComponent(url.hash.slice(1))]);
    });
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
  for (const [file, target, id] of anchors) {
    if (ids.has(target) && !ids.get(target).has(id)) fail(file, '找不到站内章节 ' + target + '#' + id);
  }
  for (const [query, expected] of Object.entries({
    docker: 'docker/docker.html', 'docker compose': 'docker/docker_compose.html',
    dokcer: 'docker/docker.html', dckr: 'docker/docker.html',
    dockercompose: 'docker/docker_compose.html', 'doker compose': 'docker/docker_compose.html',
    kubctl: 'docker/k8s_use.html', ngnix: 'linux/nginx.html',
    'K8s OOMKiled': 'docker/k8s_troubleshooting.html#oomkilled',
    'docker磁盘': 'docker/docker.html#40磁盘空间不足',
    '磁盘不足': 'docker/docker.html#40磁盘空间不足',
    git: 'git.html', k8s: 'docker/k8s.html', kubectl: 'docker/k8s_use.html',
    'git reset': 'git.html#9reset', 'k8s yaml': 'docker/k8s_yaml.html',
    'k8s OOMKilled': 'docker/k8s_troubleshooting.html#oomkilled',
    CrashLoopBackOff: 'docker/k8s_troubleshooting.html#crashloopbackoff',
    ImagePullBackOff: 'docker/k8s_troubleshooting.html#imagepullbackoff',
    '磁盘空间不足': 'docker/docker.html#40磁盘空间不足'
  })) {
    const first = rank(index, query)[0];
    if (!first || decodeURIComponent(first.url) !== 'notes/' + expected)
      fail('搜索', query + ' 首项错误 ' + decodeURIComponent(first?.url || '无结果'));
  }
  if (rank(index, 'docker')[0]?.correction || rank(index, 'dokcer')[0]?.correction !== 'docker')
    fail('搜索', '模糊匹配提示不正确');
  if (rank(index, '无关测试词甲乙丙丁').length || rank(index, '   ').length)
    fail('搜索', '空查询或无关查询不应返回结果');
  if (Object.keys(index).length !== pages.length) fail('_book', '搜索索引条目数量与页面数量不符');
  checkSecrets('search_plus_index.json', JSON.stringify(index));
}

if (site) checkSite();
else checkSources();
for (const message of errors) console.error(message);
if (errors.size) process.exitCode = 1;
else console.log((site ? '站点与搜索索引' : '目录与 Markdown') + '检查通过，共 ' + pages.length + ' 页。');

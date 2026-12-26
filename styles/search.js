(() => {
  const terms = text => [...new Set(text.toLowerCase().trim().split(/\s+/).filter(Boolean))];
  const aliases = {
    k8s: 'kubernetes', kubernetes: 'k8s', k8s_use: 'kubectl',
    linux_source: '换源', pip: 'pypi',
    k8s_troubleshooting: 'k8s kubernetes pod 排错 排障',
  };

  // Rank the best section per page. A single article with many matches
  // should not crowd other titles out of the results.
  function rank(index, query) {
    const words = terms(query);
    if (!words.length) return [];
    const results = [];
    const phrase = words.join(' ');
    for (const [url, page] of Object.entries(index)) {
      const file = url.split('/').pop().replace(/\.html$/, '').toLowerCase();
      const title = page.title.toLowerCase();
      const keywords = [file, aliases[file], title.includes('kubernetes') ? 'k8s' : ''].join(' ');
      const tags = keywords.split(' ');
      let best;
      for (const section of page.sections) {
        const heading = section.heading.toLowerCase();
        const body = section.body.toLowerCase();
        let score = 0;
        for (const word of words) {
          const inTitle = title.includes(word);
          const inHeading = heading.includes(word);
          const inBody = body.includes(word);
          if (!inTitle && !inHeading && !inBody && !tags.includes(word)) {
            score = -1;
            break;
          }
          if (file === word || title === word) score += 100;
          if (title.startsWith(word)) score += 45;
          if (inTitle) score += 25;
          // When searching for a command like "git reset", favour the
          // operation over a generic heading that repeats the page title.
          if (inHeading && !(words.length > 1 && inTitle)) score += heading === word ? 65 : 35;
          if (tags.includes(word)) score += 15;
          if (inBody) score += 2;
        }
        if (score < 0) continue;
        if (title.startsWith(phrase)) score += 45;
        if (title === phrase || file.replaceAll('_', ' ') === phrase) score += 100;
        if (heading === phrase) score += 55;
        if (body.includes(phrase)) score += words.length > 1 ? 48 : 4;
        const first = section === page.sections[0];
        // Prefer the top of a guide when the query only names that guide.
        if (first && words.every(w => title.includes(w) || tags.includes(w))) score += 70;
        if (best && score <= best.score) continue;
        const positions = body.includes(phrase) ? [body.indexOf(phrase)] : words.map(w => body.indexOf(w)).filter(i => i >= 0);
        const start = positions.length ? Math.max(0, Math.min(...positions) - 34) : 0;
        best = {
          title: page.title, score, heading: first ? '' : section.heading,
          url: url + (!first && section.id ? '#' + encodeURIComponent(section.id) : ''),
          excerpt: (start ? '…' : '') + section.body.slice(start, start + 130)
        };
      }
      if (best) results.push(best);
    }
    return results.sort((a, b) => b.score - a.score);
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = rank;
    return;
  }

  let pending;
  window.setupNoteSearch = (book, element, icon) => {
    const home = book.querySelector('.brand').href;
    const trigger = book.querySelector('#book-search-input');
    trigger.prepend(icon('search'));
    trigger.append(element('kbd', '', '/'));
    const compact = element('button', 'compact-search');
    compact.type = 'button';
    compact.setAttribute('aria-label', '搜索笔记');
    compact.append(icon('search'));
    book.querySelector('.breadcrumb').after(compact);

    const dialog = element('dialog', 'note-search');
    dialog.setAttribute('aria-label', '搜索笔记');
    const bar = element('div', 'query-bar');
    const input = element('input');
    input.type = 'search';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.placeholder = '搜索标题、命令或错误信息';
    input.setAttribute('aria-label', '搜索笔记');
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-controls', 'matches');
    const close = element('button', '', '关闭');
    close.onclick = () => dialog.close();
    bar.append(icon('search'), input, close);
    const status = element('div', 'search-status');
    status.setAttribute('role', 'status');
    const list = element('div', 'matches');
    list.id = 'matches';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', '匹配的文章');
    const more = element('button', 'more-matches', '显示更多');
    const help = element('div', 'query-help', '↑ ↓ 选择　 Enter 打开　 Esc 关闭');
    dialog.append(bar, status, list, more, help);
    book.append(dialog);
    let index, selected, results, timer, failed = false;
    const choose = i => {
      const link = list.children[i];
      if (!link) return;
      list.children[selected]?.setAttribute('aria-selected', 'false');
      link.setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', link.id);
      selected = i;
      link.scrollIntoView({block: 'nearest'});
    };

    function mark(node, value) {
      const words = terms(input.value).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      if (!words.length) { node.textContent = value; return; }
      const pieces = value.split(new RegExp('(' + words.join('|') + ')', 'ig'));
      pieces.forEach((part, i) => node.append(i % 2 ? element('mark', '', part) : part));
    }

    function appendBatch() {
      const start = list.children.length;
      for (const item of results.slice(start, start + 20)) {
        const link = element('a', 'match');
        link.id = 'match-' + list.children.length;
        link.href = new URL(item.url, home).href;
        link.setAttribute('role', 'option');
        link.setAttribute('aria-selected', 'false');
        const label = element('strong');
        mark(label, item.title);
        link.append(label);
        if (item.heading) {
          const section = element('span', 'match-heading');
          mark(section, item.heading);
          link.append(section);
        }
        const detail = element('div', 'excerpt');
        mark(detail, item.excerpt);
        link.append(detail);
        list.append(link);
      }
      more.hidden = list.children.length >= results.length;
    }
    more.onclick = () => {
      if (failed) return open();
      const start = list.children.length;
      appendBatch();
      input.focus();
      choose(start);
    };

    function render() {
      const q = input.value.trim();
      list.replaceChildren();
      input.removeAttribute('aria-activedescendant');
      input.setAttribute('aria-expanded', 'false');
      selected = -1;
      results = [];
      more.hidden = true;
      if (failed) {
        status.textContent = '搜索索引加载失败，请检查网络后重试。';
        more.textContent = '重新加载';
        more.hidden = false;
        return;
      }
      more.textContent = '显示更多';
      if (!q) {
        status.textContent = '常用搜索';
        for (const word of ['Docker', 'K8s', 'OOMKilled', 'SSH', '磁盘空间不足']) {
          const button = element('button', 'suggestion', word);
          button.onclick = () => { input.value = word; input.focus(); render(); };
          list.append(button);
        }
        return;
      }
      if (!index) {
        status.textContent = '正在加载笔记…';
        return;
      }
      results = rank(index, q);
      status.textContent = results.length ? '找到 ' + results.length + ' 篇笔记' :
        '没有匹配的笔记，试试更短的命令、组件名或错误码。';
      appendBatch();
      if (results.length) {
        input.setAttribute('aria-expanded', 'true');
        choose(0);
      }
    }

    function open() {
      failed = false;
      if (!dialog.open) dialog.showModal();
      input.focus();
      input.select();
      render();
      if (index) return;
      const version = new URL(book.ownerDocument.querySelector('script[src*="styles/search.js"]').src).search;
      pending ??= fetch(new URL('search_plus_index.json' + version, home))
        .then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
      pending.then(data => {
        index = data;
        render();
      }).catch(() => {
        pending = null;
        failed = true;
        render();
      });
    }
    compact.onclick = trigger.onclick = open;
    input.maxLength = 160;
    input.oninput = e => {
      clearTimeout(timer);
      if (!e.isComposing) timer = setTimeout(() => { timer = null; render(); }, 70);
    };
    input.oncompositionend = render;
    input.onkeydown = e => {
      if (e.isComposing || !['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
      e.preventDefault();
      if (timer) { clearTimeout(timer); timer = null; render(); }
      if (!results.length) return;
      if (e.key === 'Enter') return list.children[selected]?.click();
      if (e.key === 'ArrowDown' && selected + 1 === list.children.length && !more.hidden) appendBatch();
      choose(Math.min(results.length - 1, Math.max(0, selected + (e.key === 'ArrowDown' ? 1 : -1))));
    };
    dialog.addEventListener('click', event => {
      event.stopPropagation();
      if (event.target.closest('.match') && !event.metaKey && !event.ctrlKey) {
        dialog.close();
        if (matchMedia('(max-width: 600px)').matches) book.classList.remove('with-summary');
      }
      if (event.target === dialog) {
        const {left, right, top, bottom} = dialog.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)
          dialog.close();
      }
    });
    const q = new URLSearchParams(location.search).get('q');
    if (q) { input.value = q.slice(0, input.maxLength); open(); }
  };
})();

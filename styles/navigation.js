(() => {
  const paths = {
    home: 'M3 10 12 3 21 10V21H3Z M12 16V21',
    proxy: 'M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M10.5 8 6.5 15M13.5 8 17.5 15M8 18H16',
    pip: 'M12 2 22 7.5V17L12 22 2 17V7.5ZM2 7.5 12 13 22 7.5M12 13V22',
    linux_source: 'M2 4H22V18H2ZM12 18V22M8 22H16',
    git: 'M8 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M8 19a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M21 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M5.5 7.5V16.5M18.5 9.5Q18.5 15 6 15',
    skills: 'M2 7 12 2 22 7 12 12ZM2 12 12 17 22 12M2 17 12 22 22 17',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15 21 21',
    panel: 'M5 3H19Q22 3 22 6V18Q22 21 19 21H5Q2 21 2 18V6Q2 3 5 3ZM9 3V21',
    list: 'M3 5H4M3 12H4M3 19H4M9 5H21M9 12H21M9 19H21',
    moon: 'M21 14A9.5 9.5 0 0 1 10 3A9.5 9.5 0 1 0 21 14Z',
    sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2V4M12 20V22M2 12H4M20 12H22M5 5 6.5 6.5M17.5 17.5 19 19M5 19 6.5 17.5M17.5 6.5 19 5',
    terminal: 'M3 5 10 12 3 19M12 19H21',
    copy: 'M8 8H21V21H8ZM4 16H3V3H16V4',
    done: 'M4 12 9 17 20 6',
  };

  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'note-icon icon-' + name);
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', paths[name]);
    svg.append(path);
    return svg;
  }

  function element(tag, className, text = '') {
    const el = document.createElement(tag);
    el.className = className;
    el.textContent = text;
    return el;
  }

  function setupHeader(book) {
    const header = book.querySelector('.book-header');
    const current = book.querySelector('.chapter.active');
    const crumb = element('nav', 'breadcrumb');
    crumb.setAttribute('aria-label', '当前位置');
    const home = element('a', '', '首页');
    home.href = book.querySelector('.brand').href;
    crumb.append(home);
    if (current && current !== book.querySelector('.summary > li:first-child')) {
      const group = current.parentElement.closest('.chapter')?.querySelector('.chapter-toggle');
      const title = current.querySelector('a').textContent.trim();
      crumb.append(element('span', 'parent', group?.textContent || '常用文档'),
        element('span', 'current', title));
    }
    const mode = element('button', 'theme-toggle');
    mode.type = 'button';
    mode.setAttribute('aria-label', '切换深浅模式');
    mode.title = '切换深浅模式';
    mode.append(icon('moon'), icon('sun'));
    mode.addEventListener('click', () => {
      gitbook.fontsettings.setTheme(book.classList.contains('color-theme-2') ? 'white' : 'night');
    });
    header.append(crumb, mode);
  }

  // HonKit recreates these two toolbar controls on every page change.
  function styleToolbar() {
    const panel = document.querySelector('.book-header .fa-align-justify');
    if (panel) {
      panel.replaceChildren(icon('panel'));
      panel.parentElement.setAttribute('aria-label', '切换侧栏');
    }
    const font = document.querySelector('.font-settings .toggle-dropdown');
    if (!font) return;
    font.textContent = 'Aa';
    font.setAttribute('aria-label', '阅读设置');
    const labels = ['缩小', '放大', '衬线', '无衬线', '浅色', '护眼', '深色'];
    font.parentElement.querySelectorAll('button').forEach((button, i) => {
      if (labels[i]) button.textContent = labels[i];
    });
  }

  function setupCode(book) {
    const languages = {bash:'Bash', sh:'Shell', python:'Python', yaml:'YAML', json:'JSON',
      js:'JavaScript', javascript:'JavaScript', sql:'SQL', html:'HTML', css:'CSS', go:'Go', text:'文本'};
    for (const code of book.querySelectorAll('.markdown-section pre > code')) {
      const pre = code.parentElement;
      const language = code.className.match(/(?:lang|language)-(\S+)/)?.[1];
      const lines = code.textContent.replace(/\n$/, '').split('\n');
      const wrapper = element('div', 'code-wrapper');
      const bar = element('div', 'code-bar');
      const copy = element('button', 't-copy');
      copy.type = 'button';
      copy.setAttribute('aria-live', 'polite');
      const reset = () => copy.replaceChildren(icon('copy'), '复制');
      reset();
      let timer;
      copy.addEventListener('click', async () => {
        clearTimeout(timer);
        try {
          await navigator.clipboard.writeText(code.textContent);
          copy.replaceChildren(icon('done'), '已复制');
        } catch {
          const selection = getSelection();
          selection.selectAllChildren(code);
          copy.textContent = '已选中，请手动复制';
        }
        timer = setTimeout(reset, 1800);
      });
      bar.append(icon('terminal'), languages[language] || language || '代码', copy);
      pre.before(wrapper);
      wrapper.append(bar, pre);
      pre.dataset.lines = lines.map((_, i) => i + 1).join('\n');
      pre.style.setProperty('--digits', String(lines.length).length);
      if (language === 'bash' || language === 'sh') {
        // Highlight the first command without modifying the underlying shell text.
        for (const node of Array.from(code.childNodes)) {
          if (node.nodeType !== Node.TEXT_NODE) continue;
          const command = node === code.firstChild
            ? /^([a-z][\w.-]*)(?=[ \t])/gm
            : /(?<=\n)([a-z][\w.-]*)(?=[ \t])/g;
          const parts = node.data.split(command);
          if (parts.length > 1) node.replaceWith(...parts.map((part, i) =>
            i % 2 ? element('span', 'command', part) : document.createTextNode(part)));
        }
      }
    }
  }

  function setupSidebar(book) {
    const sidebar = book.querySelector('.book-summary');
    const search = sidebar.querySelector('#book-search-input input');
    if (search) {
      search.setAttribute('enterkeyhint', 'search');
      search.placeholder = '搜索笔记';
      search.setAttribute('aria-label', '搜索笔记');
      search.parentElement.prepend(icon('search'));
      search.after(element('kbd', '', '/'));
    }
    const shortcuts = sidebar.querySelectorAll('.summary > li.chapter > a');
    shortcuts.forEach((link, i) => {
      const name = i ? link.pathname.split('/').pop().replace('.html', '') : 'home';
      if (paths[name]) link.prepend(icon(name));
    });
    shortcuts[1]?.parentElement.before(element('li', 'nav-label', '常用文档'));
    sidebar.querySelector('.summary > li.chapter > span')?.parentElement.before(
      element('li', 'nav-label', '专题目录'));
    search?.addEventListener('keyup', event => {
      if (event.key !== 'Enter' || event.isComposing || !search.value.trim()) return;
      if (matchMedia('(max-width: 600px)').matches) {
        book.classList.remove('with-summary');
        book.querySelector('.book-body').scrollTop = 0;
        search.blur();
      }
    });
    for (const label of sidebar.querySelectorAll('li.chapter > span')) {
      const list = label.nextElementSibling;
      if (!list?.matches('ul.articles')) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chapter-toggle';
      button.textContent = label.textContent.trim();
      list.id = 'chapters-' + label.parentElement.dataset.level;
      button.setAttribute('aria-controls', list.id);
      label.replaceWith(button);

      // Stable labels survive reordering. Storage is optional in private browsing.
      const key = 'notes:open:' + button.textContent;
      function expand(open) {
        list.hidden = !open;
        button.setAttribute('aria-expanded', String(open));
      }
      expand(Boolean(list.querySelector('.active')));
      try {
        if (sessionStorage.getItem(key) === '1') expand(true);
      } catch {}
      button.addEventListener('click', () => {
        expand(list.hidden);
        try { sessionStorage.setItem(key, list.hidden ? '0' : '1'); } catch {}
      });
    }
    const current = sidebar.querySelector('.active > a');
    if (current) {
      current.setAttribute('aria-current', 'page');
      if (current.getBoundingClientRect().bottom > sidebar.clientHeight)
        sidebar.scrollTop = current.getBoundingClientRect().top - sidebar.clientHeight / 2;
    }
  }

  function setupContents(book) {
    const headings = book.querySelectorAll('.markdown-section :is(h1,h2,h3)[id]');
    if (headings.length < 2) return;
    const toc = document.createElement('details');
    toc.className = 'article-toc';
    const toggle = document.createElement('summary');
    toggle.textContent = '本页目录';
    const menu = document.createElement('nav');
    menu.setAttribute('aria-label', toggle.textContent);
    for (const heading of headings) {
      const link = document.createElement('a');
      link.href = '#' + encodeURIComponent(heading.id);
      link.textContent = heading.textContent.trim();
      link.className = 'toc-' + heading.localName;
      menu.append(link);
    }
    toc.append(toggle, menu);
    toggle.prepend(icon('list'));
    book.querySelector('.book-header').append(toc);
    book.addEventListener('click', event => {
      if (!toggle.contains(event.target)) toc.open = false;
    });
    book.addEventListener('keydown', event => {
      if (toc.open && event.key === 'Escape') {
        toc.open = false;
        toggle.focus();
      }
    });
  }

  function setup() {
    const book = document.querySelector('.book');
    if (!book || book.dataset.navigationReady) return;
    book.dataset.navigationReady = 'true';
    setupSidebar(book);
    setupHeader(book);
    setupContents(book);
    setupCode(book);

    // HonKit delegates links to document and fetches pages concurrently. Keep
    // the browser's native navigation so a slow first response cannot win.
    book.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link || !link.closest('.book-summary, .page-inner, .navigation')) return;
      if (link.origin !== location.origin || link.getAttribute('href').startsWith('#')) return;
      if (link.pathname.endsWith('.html') || link.pathname.endsWith('/')) event.stopPropagation();
    });
  }

  document.addEventListener('keydown', event => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey ||
        event.target.closest('input,textarea,[contenteditable]')) return;
    const input = document.querySelector('#book-search-input input');
    if (!input) return;
    event.preventDefault();
    gitbook.sidebar.toggle(true);
    input.focus({preventScroll: true});
    input.select();
    input.closest('.book-summary').scrollTop = 0;
  });

  setup();
  // HonKit can also replace the book via keyboard navigation or history.
  window.gitbook?.events?.on('page.change', () => { setup(); styleToolbar(); });
})();

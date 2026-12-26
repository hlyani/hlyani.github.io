(() => {
  function setupSidebar(book) {
    const sidebar = book.querySelector('.book-summary');
    const search = sidebar.querySelector('#book-search-input input');
    search?.setAttribute('enterkeyhint', 'search');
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
    book.append(toc);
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
    setupContents(book);

    // HonKit delegates links to document and fetches pages concurrently. Keep
    // the browser's native navigation so a slow first response cannot win.
    book.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link || !link.closest('.book-summary, .page-inner, .navigation')) return;
      if (link.origin !== location.origin || link.getAttribute('href').startsWith('#')) return;
      if (link.pathname.endsWith('.html') || link.pathname.endsWith('/')) event.stopPropagation();
    });
  }

  setup();
  // HonKit can also replace the book via keyboard navigation or history.
  window.gitbook?.events?.on('page.change', setup);
})();

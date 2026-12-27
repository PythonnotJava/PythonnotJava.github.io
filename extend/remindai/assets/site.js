(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const all = (s, el = document) => [...el.querySelectorAll(s)];
  const en = document.documentElement.lang === 'en';
  const byId = id => document.getElementById(id);
  const menu = $('.hamb');
  const sections = $('.sections');
  const openNav = (item, open) => {
    if (!item) return;
    item.setAttribute('aria-expanded', String(open));
    byId(item.getAttribute('aria-controls')).classList.toggle('open', open);
  };
  for (const toggle of [menu, sections].filter(Boolean)) {
    toggle.addEventListener('click', () => openNav(toggle, toggle.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('click', e => {
      if (!toggle.contains(e.target) && (e.target.closest('a') || !byId(toggle.getAttribute('aria-controls')).contains(e.target))) openNav(toggle, false);
    });
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      openNav(menu, false);
      openNav(sections, false);
    }
  });

  const tabs = all('[role=tab]');
  function chooseTab(active) {
    tabs.forEach(tab => {
      tab.setAttribute('aria-selected', String(tab === active));
      tab.tabIndex = tab === active ? 0 : -1;
      byId(tab.getAttribute('aria-controls')).hidden = tab !== active;
    });
  }
  tabs.forEach((tab,i) => {
    tab.addEventListener('click', () => chooseTab(tab));
    tab.addEventListener('keydown', e => {
      const dest = {ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:tabs.length-1}[e.key];
      if (dest == null) return;
      e.preventDefault();
      const next = tabs[(dest + tabs.length) % tabs.length];
      chooseTab(next);
      next.focus();
    });
  });

  const dialog = $('#zoom');
  const view = $('.zoomview');
  const preview = $('img', view);
  const toggleSize = $('.zoomline button');
  function fullsize(full) {
    view.classList.toggle('full', full);
    toggleSize.textContent = full ? (en ? 'Fit to screen' : '适应屏幕') : (en ? 'Original size' : '查看原图');
    view.scrollTo(0,0);
  }
  all('.shot').forEach(button => button.addEventListener('click', () => {
    const image = $('img', button);
    preview.src = image.src;
    preview.alt = image.alt;
    $('.zoomline span').textContent = image.alt;
    fullsize(false);
    dialog.showModal();
  }));
  for (const el of [preview, toggleSize]) el.onclick = () => fullsize(!view.classList.contains('full'));
  dialog.addEventListener('click', e => {
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });

  all('.copy').forEach(button => button.addEventListener('click', async () => {
    const block = $('code',button.parentNode);
    const label = $('span',button);
    try {
      await navigator.clipboard.writeText(block.textContent);
      label.textContent = en ? 'Copied' : '已复制';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(block);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = en ? 'Select & copy' : '请手动复制';
    }
    clearTimeout(button.resetTimer);
    button.resetTimer = setTimeout(() => {label.textContent = en ? 'Copy' : '复制'}, 1800);
  }));

  const chapters = all('.chapter');
  const links = all('.toclist a');
  const search = $('.find input');
  const savedHash = location.hash.slice(1);
  const legacy = {
    'completion':'features', 'changelog':'features','overview':search?'install':'overview',
    'workflows':'toolshell','agents':'toolshell','experts':'skills','search':'knowledge',
    'settings':'install','toolsjson':'skillmd','builtin':'anatomy','distribute':'anatomy','best':'tutorial'
  };
  if (!byId(savedHash) && byId(legacy[savedHash])) {
    history.replaceState(null,'','#'+legacy[savedHash]);
    byId(legacy[savedHash]).scrollIntoView();
  }
  const lang = $('.lang');
  const langPath = lang.getAttribute('href');
  const relink = () => lang.setAttribute('href', langPath + location.hash);
  relink();
  window.addEventListener('hashchange',relink);

  if (chapters.length) {
    let frame;
    function sync() {
      frame = undefined;
      const visible = chapters.filter(ch => !ch.hidden);
      const hit = visible.filter(ch => ch.getBoundingClientRect().top < 175).pop() || visible[0];
      links.forEach(l => {
        const current = hit && l.hash === '#'+hit.id;
        l.classList.toggle('active', !!current);
        if (current) l.setAttribute('aria-current','location');
        else l.removeAttribute('aria-current');
      });
    }
    window.addEventListener('scroll', () => {if (!frame) frame = requestAnimationFrame(sync)}, {passive:true});
    window.addEventListener('load', sync);
    sync();
    if (search) {
      const text = chapters.map(ch => ch.textContent.toLowerCase() + ' ' + ch.id);
      const filter = () => {
        const keys = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
        let n = 0;
        chapters.forEach((ch,i) => {
          const show = keys.every(k => text[i].includes(k));
          ch.hidden = links[i].hidden = !show;
          if (show) n++;
        });
        $('.empty').hidden = !!n;
        $('.count').hidden = !keys.length;
        $('.count').textContent = en ? n+' matching chapters' : '匹配 '+n+' 个章节';
        window.scrollTo(0,0);
        sync();
      };
      search.addEventListener('input',filter);
      search.addEventListener('keydown', e => {
        if (e.key === 'Enter') links.find(l => !l.hidden)?.click();
        if (e.key === 'Escape') {search.value = ''; filter();search.blur()}
      });
      document.addEventListener('keydown', e => {
        if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || dialog.open || e.target === search) return;
        e.preventDefault();
        openNav(sections,true);
        search.focus();
      });
      window.addEventListener('hashchange', () => {
        const dest = byId(location.hash.slice(1));
        if (dest?.hidden && dest.matches('.chapter')) {
          search.value = '';
          filter();
          dest.scrollIntoView();
        }
      });
    }
  }
})();
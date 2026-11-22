/* project-kit.js
   Shared by the public site and the admin panel. No dependencies.
   - Rich text: sanitise, render (old plain text is converted), and a small WYSIWYG editor
   - Media helpers: safe URLs, video-link parsing, media-list normalising            */
(function (w) {
  'use strict';
  var d = document;

  var esc = function (t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  function safeUrl(u, allowMail) {
    u = String(u || '').trim();
    if (/^https?:\/\//i.test(u)) return u;
    if (allowMail && /^(mailto:|tel:)/i.test(u)) return u;
    return '';
  }

  /* ------------------------------------------------------------------ *
   *  RICH TEXT
   * ------------------------------------------------------------------ */
  var TAG = {
    B: 'strong', STRONG: 'strong', I: 'em', EM: 'em', U: 'u', S: 's', STRIKE: 's', DEL: 's', CODE: 'code',
    P: 'p', DIV: 'p', BR: 'br', UL: 'ul', OL: 'ol', LI: 'li',
    H1: 'h5', H2: 'h5', H3: 'h5', H4: 'h5', H5: 'h5', H6: 'h5',
    BLOCKQUOTE: 'blockquote', A: 'a', PRE: 'pre'
  };
  var DROP = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, NOSCRIPT: 1, TEMPLATE: 1, SVG: 1, MATH: 1,
    TITLE: 1, HEAD: 1, META: 1, LINK: 1, FORM: 1, INPUT: 1, TEXTAREA: 1, SELECT: 1, BUTTON: 1, IMG: 1, VIDEO: 1, AUDIO: 1 };
  var BLOCK = /^(UL|OL|LI|P|DIV|BLOCKQUOTE|PRE|H[1-6]|TABLE|SECTION|ARTICLE)$/;

  function hasBlock(n) {
    for (var c = n.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && BLOCK.test(c.tagName)) return true;
    return false;
  }

  // Copies only whitelisted markup from src into dst. Everything else is unwrapped or dropped.
  function clean(src, dst) {
    for (var n = src.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) { dst.appendChild(d.createTextNode(n.nodeValue)); continue; }
      if (n.nodeType !== 1) continue;
      var t = n.tagName.toUpperCase();
      if (DROP[t]) continue;
      var style = (n.getAttribute('style') || '').toLowerCase();
      var tag = TAG[t];
      // Google Docs wraps pasted content in <b style="font-weight:normal">
      if ((t === 'B' || t === 'STRONG') && /font-weight:\s*(normal|[1-4]00)/.test(style)) tag = null;
      if (t === 'DIV' && hasBlock(n)) tag = null;
      var chain = [];
      if (tag === 'a') {
        var href = safeUrl(n.getAttribute('href'), true);
        if (href) {
          var a = d.createElement('a');
          a.setAttribute('href', href);
          if (/^https?:/i.test(href)) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener noreferrer'); }
          chain.push(a);
        }
      } else if (tag) chain.push(d.createElement(tag));
      if (style) {
        if (tag !== 'strong' && /font-weight:\s*(bold|[6-9]00)/.test(style)) chain.push(d.createElement('strong'));
        if (tag !== 'em' && /font-style:\s*italic/.test(style)) chain.push(d.createElement('em'));
        if (tag !== 'u' && /text-decoration[^;]*underline/.test(style)) chain.push(d.createElement('u'));
      }
      var host = dst;
      chain.forEach(function (c) { host.appendChild(c); host = c; });
      clean(n, host);
    }
  }

  function isEmptyP(n) { return n && n.nodeType === 1 && n.tagName === 'P' && !/\S/.test(n.textContent); }

  function tidy(root) {
    var i, list;
    // <ul><li>a</li><ul>…</ul></ul>  ->  nested inside the previous <li>
    list = [].slice.call(root.querySelectorAll('ul > ul, ul > ol, ol > ul, ol > ol'));
    list.forEach(function (child) {
      var prev = child.previousElementSibling;
      if (prev && prev.tagName === 'LI') prev.appendChild(child);
      else { var li = d.createElement('li'); child.parentNode.insertBefore(li, child); li.appendChild(child); }
    });
    // <li style="list-style:none"><ul>…</ul></li>  ->  nested inside the previous <li>
    [].slice.call(root.querySelectorAll('li')).forEach(function (li) {
      var kids = [].slice.call(li.childNodes).filter(function (k) { return !(k.nodeType === 3 && !/\S/.test(k.nodeValue)); });
      if (kids.length === 1 && kids[0].nodeType === 1 && /^(UL|OL)$/.test(kids[0].tagName)) {
        var prev = li.previousElementSibling;
        if (prev && prev.tagName === 'LI') { prev.appendChild(kids[0]); li.parentNode.removeChild(li); }
      }
    });
    // <li><p>text</p></li>  ->  <li>text</li>
    [].slice.call(root.querySelectorAll('li > p')).forEach(function (p) {
      var li = p.parentNode;
      while (p.firstChild) li.insertBefore(p.firstChild, p);
      if (p.nextSibling && !/^(UL|OL)$/.test(p.nextSibling.nodeName)) li.insertBefore(d.createElement('br'), p);
      li.removeChild(p);
    });
    // loose text/inline nodes at the top level become paragraphs
    var cur = null;
    [].slice.call(root.childNodes).forEach(function (k) {
      var blk = k.nodeType === 1 && /^(P|UL|OL|BLOCKQUOTE|H5|PRE)$/.test(k.tagName);
      if (blk) { cur = null; return; }
      if (k.nodeType === 3 && !/\S/.test(k.nodeValue) && !cur) { root.removeChild(k); return; }
      if (!cur) { cur = d.createElement('p'); root.insertBefore(cur, k); }
      cur.appendChild(k);
    });
    // paragraphs with nothing in them at all (not even a deliberate blank line) are noise
    [].slice.call(root.querySelectorAll('p')).forEach(function (p) {
      if (!/\S/.test(p.textContent) && !p.querySelector('br')) p.parentNode.removeChild(p);
    });
    while (isEmptyP(root.firstChild)) root.removeChild(root.firstChild);
    while (isEmptyP(root.lastChild)) root.removeChild(root.lastChild);
  }

  function sanitize(html) {
    var doc = new DOMParser().parseFromString('<!doctype html><body>' + String(html || ''), 'text/html');
    var out = d.createElement('div');
    clean(doc.body, out);
    tidy(out);
    return out.innerHTML;
  }

  function hasText(html) {
    var doc = new DOMParser().parseFromString('<!doctype html><body>' + String(html || ''), 'text/html');
    return /\S/.test(doc.body.textContent || '');
  }

  // Plain text -> HTML. Keeps line breaks, turns "- item", "• item" and "1. item" lines into real lists,
  // and uses leading spaces / tabs to build nested (outline) lists.
  var LIST_LINE = /^(\s*)([-*•·▪◦–]|\d{1,3}[.)])\s+(.+)$/;
  function textToHtml(txt) {
    var lines = String(txt).replace(/\r\n?/g, '\n').split('\n'), out = [], stack = [], para = [];
    function flush() { if (para.length) { out.push('<p>' + para.map(esc).join('<br>') + '</p>'); para = []; } }
    function closeTop() { var s = stack.pop(); out.push('</li></' + s.tag + '>'); }
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i], m = LIST_LINE.exec(line);
      if (m) {
        flush();
        var ind = m[1].replace(/\t/g, '    ').length, tag = /\d/.test(m[2]) ? 'ol' : 'ul';
        while (stack.length && stack[stack.length - 1].ind > ind) closeTop();
        var top = stack[stack.length - 1];
        if (top && top.ind === ind) {
          if (top.tag !== tag) { closeTop(); stack.push({ tag: tag, ind: ind }); out.push('<' + tag + '><li>' + esc(m[3])); }
          else out.push('</li><li>' + esc(m[3]));
        } else { stack.push({ tag: tag, ind: ind }); out.push('<' + tag + '><li>' + esc(m[3])); }
      } else if (!line.trim()) {
        // a blank line ends a paragraph; it only ends a list if no further list item follows
        var j = i + 1; while (j < lines.length && !lines[j].trim()) j++;
        if (!(stack.length && j < lines.length && LIST_LINE.test(lines[j]))) { flush(); while (stack.length) closeTop(); }
      } else if (stack.length && /^\s+/.test(line)) {
        out.push('<br>' + esc(line.trim()));      // indented continuation of the current list item
      } else {
        while (stack.length) closeTop();
        para.push(line);
      }
    }
    flush(); while (stack.length) closeTop();
    return out.join('');
  }

  // Anything stored in the database goes through here before it is shown.
  function render(v) {
    v = String(v == null ? '' : v);
    if (!v.trim()) return '';
    return /<\/?[a-z][^>]*>/i.test(v) ? sanitize(v) : textToHtml(v);
  }

  /* ----------------------------- editor ------------------------------ */
  var BTN = [
    ['bold', '<b>B</b>', 'Bold (Ctrl+B)'], ['italic', '<i>I</i>', 'Italic (Ctrl+I)'],
    ['underline', '<u>U</u>', 'Underline (Ctrl+U)'], ['strikeThrough', '<s>S</s>', 'Strikethrough'], '|',
    ['h', 'H', 'Sub-heading'], ['insertUnorderedList', '&bull;&nbsp;List', 'Bulleted list'],
    ['insertOrderedList', '1.&nbsp;List', 'Numbered list'],
    ['outdent', '&#8676;', 'Outdent (Shift+Tab)'], ['indent', '&#8677;', 'Indent / nest (Tab)'], '|',
    ['quote', '&ldquo;', 'Quote'], ['link', '&#128279;', 'Add or edit link'], ['clear', 'T<sub>x</sub>', 'Clear formatting'], '|',
    ['undo', '&#8630;', 'Undo'], ['redo', '&#8631;', 'Redo']
  ];

  function closestTag(n, tag, stop) {
    while (n && n !== stop) { if (n.nodeType === 1 && n.tagName === tag) return n; n = n.parentNode; }
    return null;
  }

  function editor(ta) {
    if (ta.__rte) return ta.__rte;
    try { d.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) {}

    var wrap = d.createElement('div'); wrap.className = 'rte';
    var bar = d.createElement('div'); bar.className = 'rte-bar'; bar.setAttribute('role', 'toolbar');
    BTN.forEach(function (b) {
      if (b === '|') { var s = d.createElement('span'); s.className = 'rte-sep'; bar.appendChild(s); return; }
      var el = d.createElement('button');
      el.type = 'button'; el.className = 'rte-btn'; el.setAttribute('data-cmd', b[0]); el.title = b[2]; el.setAttribute('aria-label', b[2]);
      el.innerHTML = b[1]; bar.appendChild(el);
    });
    var area = d.createElement('div');
    area.className = 'rte-area rich'; area.contentEditable = 'true';
    area.setAttribute('role', 'textbox'); area.setAttribute('aria-multiline', 'true');
    area.setAttribute('data-ph', ta.getAttribute('data-ph') || '');
    wrap.appendChild(bar); wrap.appendChild(area);
    ta.parentNode.insertBefore(wrap, ta); ta.hidden = true;
    area.innerHTML = render(ta.value);

    function sync() { var h = sanitize(area.innerHTML); ta.value = hasText(h) ? h : ''; }

    var saved = null;
    function save() { var s = w.getSelection(); if (s.rangeCount && area.contains(s.anchorNode)) saved = s.getRangeAt(0).cloneRange(); }
    function restore() { if (!saved) return; var s = w.getSelection(); s.removeAllRanges(); s.addRange(saved); }
    ['keyup', 'mouseup', 'blur'].forEach(function (ev) { area.addEventListener(ev, save); });

    function block(tag) {
      var cur = String(d.queryCommandValue('formatBlock') || '').toLowerCase().replace(/[<>]/g, '');
      d.execCommand('formatBlock', false, cur === tag ? 'p' : tag);
    }
    function anchorAtCursor() { var s = w.getSelection(); return s.anchorNode ? closestTag(s.anchorNode, 'A', area) : null; }
    function link() {
      var s = w.getSelection(), hasSel = s.rangeCount && !s.isCollapsed, a = anchorAtCursor();
      save();
      var url = w.prompt('Link address (https://…). Leave empty to remove the link.', a ? a.getAttribute('href') : 'https://');
      if (url === null) return;
      area.focus(); restore();
      url = url.trim();
      if (!url || url === 'https://') { d.execCommand('unlink'); return; }
      if (!/^(https?:|mailto:|tel:)/i.test(url)) url = 'https://' + url;
      if (hasSel || a) d.execCommand('createLink', false, url);
      else d.execCommand('insertHTML', false, '<a href="' + esc(url) + '">' + esc(url) + '</a>');
    }

    bar.addEventListener('mousedown', function (e) { if (e.target.closest('.rte-btn')) e.preventDefault(); });
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('.rte-btn'); if (!b) return;
      var c = b.getAttribute('data-cmd');
      if (d.activeElement !== area) { area.focus(); restore(); }
      if (c === 'h') block('h5');
      else if (c === 'quote') block('blockquote');
      else if (c === 'link') link();
      else if (c === 'clear') { d.execCommand('removeFormat'); d.execCommand('unlink'); }
      else d.execCommand(c);
      sync(); refresh();
    });

    var STATE = { bold: 1, italic: 1, underline: 1, strikeThrough: 1, insertUnorderedList: 1, insertOrderedList: 1 };
    function refresh() {
      var s = w.getSelection(); if (!s.rangeCount || !area.contains(s.anchorNode)) return;
      [].forEach.call(bar.querySelectorAll('.rte-btn'), function (b) {
        var c = b.getAttribute('data-cmd'), on = false;
        try {
          if (STATE[c]) on = d.queryCommandState(c);
          else if (c === 'h' || c === 'quote') {
            var cur = String(d.queryCommandValue('formatBlock') || '').toLowerCase().replace(/[<>]/g, '');
            on = cur === (c === 'h' ? 'h5' : 'blockquote');
          }
        } catch (err) {}
        b.classList.toggle('on', !!on);
      });
    }
    d.addEventListener('selectionchange', refresh);

    // typing "- " / "* " / "1. " at the start of a line turns it into a list
    function autolist() {
      var s = w.getSelection(); if (!s.rangeCount || !s.isCollapsed) return;
      var nd = s.anchorNode; if (!nd || nd.nodeType !== 3 || nd.previousSibling || closestTag(nd, 'LI', area)) return;
      var before = nd.nodeValue.slice(0, s.anchorOffset);
      var m = /^([-*•]|\d{1,2}[.)])[\s\u00a0]$/.exec(before); if (!m) return;
      var r = d.createRange(), rest = nd.nodeValue.slice(s.anchorOffset);
      if (rest) { nd.nodeValue = rest; r.setStart(nd, 0); }
      else {
        var nxt = nd.nextSibling, par = nd.parentNode;
        if (nxt && nxt.nodeName === 'BR') { par.removeChild(nd); r.setStartBefore(nxt); }
        else { var br = d.createElement('br'); par.replaceChild(br, nd); r.setStartBefore(br); }
      }
      r.collapse(true); s.removeAllRanges(); s.addRange(r);
      d.execCommand(/\d/.test(m[1]) ? 'insertOrderedList' : 'insertUnorderedList');
    }
    area.addEventListener('input', function (e) {
      if (e.inputType === 'insertText' && e.data === ' ') autolist();
      sync();
    });
    area.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var s = w.getSelection();
      if (s.anchorNode && closestTag(s.anchorNode, 'LI', area)) { e.preventDefault(); d.execCommand(e.shiftKey ? 'outdent' : 'indent'); sync(); }
    });
    area.addEventListener('paste', function (e) {
      var cd = e.clipboardData; if (!cd) return;
      e.preventDefault();
      var html = cd.getData('text/html'), txt = cd.getData('text/plain'), out;
      if (html && /<(ul|ol|li|b|strong|i|em|u|a|h[1-6]|p|br|blockquote)[\s>]/i.test(html)) out = sanitize(html);
      else out = textToHtml(txt);
      d.execCommand('insertHTML', false, out);
      sync();
    });
    area.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) e.preventDefault(); });
    if (ta.form) ta.form.addEventListener('submit', sync);

    ta.__rte = { area: area, sync: sync };
    return ta.__rte;
  }

  function mountEditors(root) {
    [].forEach.call((root || d).querySelectorAll('textarea[data-rich]'), editor);
  }

  /* ------------------------------------------------------------------ *
   *  MEDIA HELPERS
   * ------------------------------------------------------------------ */
  function host(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  function ext(u) {
    var p; try { p = new URL(u).pathname; } catch (e) { p = String(u || ''); }
    var m = p.match(/\.([a-z0-9]{2,5})$/i); return m ? m[1].toLowerCase() : '';
  }
  function fileName(u) {
    var p; try { p = new URL(u).pathname; } catch (e) { p = String(u || ''); }
    p = p.split('/').pop() || '';
    try { p = decodeURIComponent(p); } catch (e) {}
    return p.replace(/^\d{10,}-[a-z0-9]{3,6}-/i, '');   // strip the upload prefix added by the admin panel
  }

  // Works out how a video link should be shown.
  function video(u) {
    u = safeUrl(u); if (!u) return null;
    var m;
    if ((m = u.match(/(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i)))
      return { kind: 'youtube', embed: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1&rel=0&playsinline=1', poster: 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg', src: u };
    if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([a-z0-9]+))?/i)))
      return { kind: 'vimeo', embed: 'https://player.vimeo.com/video/' + m[1] + (m[2] ? '?h=' + m[2] + '&autoplay=1' : '?autoplay=1'), poster: '', src: u };
    if ((m = u.match(/loom\.com\/(?:share|embed)\/([a-f0-9]{32})/i)))
      return { kind: 'loom', embed: 'https://www.loom.com/embed/' + m[1] + '?autoplay=1', poster: '', src: u };
    if ((m = u.match(/drive\.google\.com\/file\/d\/([\w-]+)/i)))
      return { kind: 'gdrive', embed: 'https://drive.google.com/file/d/' + m[1] + '/preview', poster: '', src: u };
    if (/\.(mp4|webm|ogv|mov|m4v)(\?|#|$)/i.test(u)) return { kind: 'file', src: u };
    return { kind: 'link', src: u };
  }

  // Cleans a stored media list: [{type:'image'|'video'|'document'|'link', url, title, description}]
  function normMedia(raw) {
    if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch (e) { raw = []; } }
    if (!Array.isArray(raw)) return [];
    var out = [];
    raw.forEach(function (m) {
      if (!m || typeof m !== 'object') return;
      var t = String(m.type || '').toLowerCase();
      if (t === 'icon') { out.push({ type: 'icon', icon: String(m.icon || '📁'), title: String(m.title || '') }); return; }
      if (!/^(image|video|document|link)$/.test(t)) return;
      var u = safeUrl(m.url); if (!u) return;
      out.push({ type: t, url: u, title: String(m.title || '').slice(0, 200), description: String(m.description || '').slice(0, 400) });
    });
    return out;
  }

  w.ProjectKit = {
    esc: esc, safeUrl: safeUrl, sanitize: sanitize, render: render, textToHtml: textToHtml, hasText: hasText,
    editor: editor, mountEditors: mountEditors,
    host: host, ext: ext, fileName: fileName, video: video, normMedia: normMedia
  };
})(window);

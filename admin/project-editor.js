/* Admin: project form add-on.
   - turns the long-text fields into rich-text editors (bullets, numbering, nesting, bold…)
   - adds the media manager: multiple images, videos, documents and links           */
(function (w) {
  'use strict';
  var K = w.ProjectKit, d = document;
  var DOC_ACCEPT = '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,.rtf,.zip,.key,.pages,.numbers';
  var LABEL = { image: 'Image', video: 'Video', document: 'Document', link: 'Link' };
  var ICON = { video: '🎬', document: '📄', link: '🔗' };

  // Big phone photos / screenshots are shrunk before upload so the case study loads fast.
  async function shrink(file) {
    try {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 1200 * 1024 || !w.createImageBitmap) return file;
      var bmp = await createImageBitmap(file), max = 2000, k = Math.min(1, max / Math.max(bmp.width, bmp.height));
      var c = d.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      var blob = await new Promise(function (res) { c.toBlob(res, 'image/webp', 0.88); });
      if (!blob || blob.size >= file.size) return file;
      return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' });
    } catch (e) { return file; }
  }

  function mount(root, sb, toast) {
    K.mountEditors(root);
    [].forEach.call(root.querySelectorAll('textarea[data-media]'), function (ta) { mediaManager(ta, sb, toast); });
  }

  function mediaManager(ta, sb, toast) {
    var items = K.normMedia(ta.value).filter(function (m) { return m.type !== 'icon'; });
    var box = d.createElement('div'); box.className = 'pm';
    box.innerHTML =
      '<div class="pm-list"></div>' +
      '<div class="pm-add">' +
      '<button type="button" class="btn ghost sm" data-add="image">＋ Images</button>' +
      '<button type="button" class="btn ghost sm" data-add="videofile">＋ Video file</button>' +
      '<button type="button" class="btn ghost sm" data-add="videolink">＋ Video link</button>' +
      '<button type="button" class="btn ghost sm" data-add="document">＋ Document</button>' +
      '<button type="button" class="btn ghost sm" data-add="link">＋ Link</button>' +
      '</div>' +
      '<small class="muted">Images and videos form the gallery at the top of the case study; documents and links appear as cards underneath. ' +
      'For long videos, paste a YouTube, Vimeo or Loom link instead of uploading a file.</small>' +
      '<input type="file" hidden accept="image/*" multiple data-in="image">' +
      '<input type="file" hidden accept="video/*" data-in="videofile">' +
      '<input type="file" hidden accept="' + DOC_ACCEPT + '" multiple data-in="document">';
    ta.parentNode.insertBefore(box, ta);
    var list = box.querySelector('.pm-list');

    function save() { ta.value = JSON.stringify(items); }

    function thumb(it) {
      if (it.type === 'image') return '<img src="' + K.esc(it.url) + '" alt="" loading="lazy">';
      if (it.type === 'video') { var v = K.video(it.url); if (v && v.poster) return '<img src="' + K.esc(v.poster) + '" alt="">'; }
      if (it.type === 'document') return '<span class="pm-ext">' + K.esc((K.ext(it.url) || 'file').toUpperCase().slice(0, 4)) + '</span>';
      return '<span>' + (ICON[it.type] || '📁') + '</span>';
    }

    function render() {
      if (!items.length) { list.innerHTML = '<p class="muted pm-empty">No media yet. Add images, a video, documents or links below.</p>'; save(); return; }
      list.innerHTML = items.map(function (it, i) {
        return '<div class="pm-item" data-i="' + i + '">' +
          '<div class="pm-thumb">' + thumb(it) + '</div>' +
          '<div class="pm-fields"><span class="pm-type">' + LABEL[it.type] + '</span>' +
          '<input class="pm-title" data-f="title" placeholder="' + (it.type === 'image' ? 'Caption (optional)' : 'Title') + '" value="' + K.esc(it.title) + '">' +
          '<input class="pm-url" data-f="url" placeholder="https://…" value="' + K.esc(it.url) + '">' +
          (it.type === 'link' ? '<input class="pm-desc" data-f="description" placeholder="Short description (optional)" value="' + K.esc(it.description || '') + '">' : '') +
          '</div>' +
          '<div class="pm-ops"><button type="button" data-op="up" title="Move up"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
          '<button type="button" data-op="down" title="Move down"' + (i === items.length - 1 ? ' disabled' : '') + '>↓</button>' +
          '<button type="button" data-op="del" title="Remove">✕</button></div></div>';
      }).join('');
      save();
    }

    // typing in a row updates the data without redrawing (keeps the cursor where it is)
    list.addEventListener('input', function (e) {
      var row = e.target.closest('.pm-item'), f = e.target.getAttribute('data-f'); if (!row || !f) return;
      items[+row.getAttribute('data-i')][f] = e.target.value; save();
    });
    list.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); });
    list.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-op]'); if (!b) return;
      var i = +b.closest('.pm-item').getAttribute('data-i'), op = b.getAttribute('data-op');
      if (op === 'del') items.splice(i, 1);
      else { var j = op === 'up' ? i - 1 : i + 1; if (j < 0 || j >= items.length) return; var t = items[i]; items[i] = items[j]; items[j] = t; }
      render();
    });

    async function upload(file) {
      var name = Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '-' + file.name.replace(/[^\w.-]+/g, '-');
      var r = await sb.storage.from('media').upload(name, file, { cacheControl: '31536000', contentType: file.type || undefined });
      if (r.error) throw r.error;
      return sb.storage.from('media').getPublicUrl(name).data.publicUrl;
    }

    async function addFiles(files, type) {
      files = [].slice.call(files || []); if (!files.length) return;
      for (var i = 0; i < files.length; i++) {
        var f = files[i];
        try {
          toast('Uploading ' + (i + 1) + ' of ' + files.length + '…');
          if (type === 'image') f = await shrink(f);
          var url = await upload(f);
          items.push({ type: type === 'videofile' ? 'video' : type, url: url, title: type === 'image' ? '' : f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '), description: '' });
          render();
        } catch (err) {
          toast((err && err.message ? err.message : 'Upload failed') + ' — check the Supabase “media” bucket and its file-size limit.');
          break;
        }
      }
      toast('Upload finished. Remember to press Save.');
    }

    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-add]'); if (!b) return;
      var kind = b.getAttribute('data-add');
      if (kind === 'videolink' || kind === 'link') {
        var raw = w.prompt(kind === 'link' ? 'Link address (https://…)' : 'Video link — YouTube, Vimeo, Loom, Google Drive or a direct .mp4 (https://…)', 'https://');
        if (raw === null) return;
        var url = K.safeUrl(raw); if (!url) { toast('That needs to start with http:// or https://'); return; }
        items.push({ type: kind === 'link' ? 'link' : 'video', url: url, title: '', description: '' }); render();
      } else {
        var inp = box.querySelector('input[data-in="' + kind + '"]'); if (inp) inp.click();
      }
    });
    [].forEach.call(box.querySelectorAll('input[data-in]'), function (inp) {
      inp.addEventListener('change', function () { addFiles(inp.files, inp.getAttribute('data-in')); inp.value = ''; });
    });

    // on Save, drop rows without a usable URL
    if (ta.form) ta.form.addEventListener('submit', function () {
      var before = items.length;
      items = items.filter(function (m) { return K.safeUrl(m.url); });
      if (items.length < before) toast((before - items.length) + ' media row(s) skipped: URL must start with https://');
      save();
    });

    render();
  }

  w.ProjectEditor = { mount: mount };
})(window);

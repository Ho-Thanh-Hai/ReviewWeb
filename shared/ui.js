(function (root) {
  'use strict';

  var Store = root.ReviewStore;
  var Grade = root.ReviewGrade;
  var AI = root.ReviewAI;

  var ICONS = {
    home: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>',
    user: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
    gear: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.84 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    spark: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z"/></svg>',
    check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    cross: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
  };

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('rw-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rw-toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
  }

  function applyFontScale(scale) {
    document.documentElement.style.setProperty('--font-scale', String(scale));
  }

  function esc(s) {
    return AI.escapeHtml(s);
  }

  function renderTableHtml(table) {
    if (!table) return '';
    var html = '<div class="table-wrap">';
    if (table.title || table.unit) {
      html += '<div class="table-title">' + esc(table.title || 'Bảng số liệu') +
        (table.unit ? ' <span class="muted">(' + esc(table.unit) + ')</span>' : '') + '</div>';
    }
    html += '<div class="table-scroll" tabindex="0" aria-label="Bảng số liệu có thể cuộn ngang">';
    html += '<table class="data-table"><thead><tr>';
    for (var h = 0; h < table.headers.length; h++) {
      html += '<th scope="col">' + esc(table.headers[h]) + '</th>';
    }
    html += '</tr></thead><tbody>';
    for (var r = 0; r < table.rows.length; r++) {
      html += '<tr>';
      for (var c = 0; c < table.rows[r].length; c++) {
        html += '<td>' + esc(table.rows[r][c]) + '</td>';
      }
      html += '</tr>';
    }
    html += '</tbody></table></div>';
    if (table.source) {
      html += '<div class="table-note">' + esc(table.source) + '</div>';
    }
    html += '</div>';
    return html;
  }

  function ensureModalRoot() {
    var rootEl = document.getElementById('rw-modal-root');
    if (!rootEl) {
      rootEl = document.createElement('div');
      rootEl.id = 'rw-modal-root';
      document.body.appendChild(rootEl);
    }
    return rootEl;
  }

  function closeModal() {
    var rootEl = document.getElementById('rw-modal-root');
    if (rootEl) rootEl.innerHTML = '';
  }

  function openAccountModal(onChange) {
    var rootEl = ensureModalRoot();
    function render() {
      var accounts = Store.listAccounts();
      var active = Store.getActiveAccount();
      var rows = accounts.map(function (acc) {
        var isActive = acc.id === active.id;
        return '<div class="account-row ' + (isActive ? 'is-active' : '') + '">' +
          '<div><strong>' + esc(acc.name) + '</strong>' +
          (isActive ? ' <span class="pill pill-success">Đang dùng</span>' : '') +
          '</div>' +
          '<div class="action-group">' +
          (!isActive ? '<button type="button" class="btn btn-sm btn-primary" data-switch="' + esc(acc.id) + '">Chọn</button>' : '') +
          '<button type="button" class="btn btn-sm" data-rename="' + esc(acc.id) + '">Đổi tên</button>' +
          (accounts.length > 1 ? '<button type="button" class="btn btn-sm btn-danger" data-del="' + esc(acc.id) + '">Xóa</button>' : '') +
          '</div></div>';
      }).join('');

      rootEl.innerHTML =
        '<div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="acc-modal-title">' +
        '  <div class="modal-panel">' +
        '    <div class="modal-head">' +
        '      <h2 id="acc-modal-title">Tài khoản học tập</h2>' +
        '      <button type="button" class="btn btn-icon btn-sm" id="rw-close-modal" aria-label="Đóng">' + ICONS.close + '</button>' +
        '    </div>' +
        '    <p class="muted" style="margin-bottom:0.85rem">Mỗi tài khoản lưu tiến độ và nháp riêng trong trình duyệt.</p>' +
        '    <div id="rw-acc-list">' + rows + '</div>' +
        '    <hr class="divider">' +
        '    <form id="rw-new-acc-form" style="display:flex;gap:0.5rem;flex-wrap:wrap">' +
        '      <label class="sr-only" for="rw-new-acc-name">Tên tài khoản mới</label>' +
        '      <input id="rw-new-acc-name" class="input-lg" type="text" placeholder="Nhập tên tài khoản mới..." maxlength="40" required>' +
        '      <button type="submit" class="btn btn-primary">Tạo mới</button>' +
        '    </form>' +
        '  </div>' +
        '</div>';

      rootEl.querySelector('#rw-close-modal').onclick = closeModal;
      rootEl.querySelector('.modal-backdrop').onclick = function (e) {
        if (e.target === this) closeModal();
      };

      rootEl.querySelectorAll('[data-switch]').forEach(function (btn) {
        btn.onclick = function () {
          Store.switchAccount(btn.getAttribute('data-switch'));
          applyFontScale(Store.getFontScale());
          closeModal();
          showToast('Đã chuyển tài khoản: ' + Store.getActiveAccount().name);
          if (onChange) onChange();
        };
      });

      rootEl.querySelectorAll('[data-rename]').forEach(function (btn) {
        btn.onclick = function () {
          var id = btn.getAttribute('data-rename');
          var acc = Store.listAccounts().find(function (a) { return a.id === id; });
          var next = window.prompt('Nhập tên mới cho tài khoản:', acc ? acc.name : '');
          if (next && next.trim()) {
            Store.renameAccount(id, next);
            render();
            if (onChange) onChange();
          }
        };
      });

      rootEl.querySelectorAll('[data-del]').forEach(function (btn) {
        btn.onclick = function () {
          var id = btn.getAttribute('data-del');
          if (window.confirm('Xóa tài khoản này và toàn bộ tiến độ của tài khoản đó?')) {
            Store.deleteAccount(id);
            applyFontScale(Store.getFontScale());
            render();
            if (onChange) onChange();
          }
        };
      });

      rootEl.querySelector('#rw-new-acc-form').onsubmit = function (e) {
        e.preventDefault();
        var input = rootEl.querySelector('#rw-new-acc-name');
        var created = Store.createAccount(input.value);
        if (created) {
          applyFontScale(Store.getFontScale());
          closeModal();
          showToast('Đã tạo tài khoản: ' + created.name);
          if (onChange) onChange();
        }
      };
    }
    render();
  }

  function openSettingsModal(onChange) {
    var rootEl = ensureModalRoot();
    var currentKey = Store.getApiKey();
    var currentModel = Store.getAiModel();

    rootEl.innerHTML =
      '<div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="cfg-modal-title">' +
      '  <div class="modal-panel">' +
      '    <div class="modal-head">' +
      '      <h2 id="cfg-modal-title">Cài đặt & Sao lưu</h2>' +
      '      <button type="button" class="btn btn-icon btn-sm" id="rw-close-modal" aria-label="Đóng">' + ICONS.close + '</button>' +
      '    </div>' +
      '    <label for="rw-api-key" style="font-weight:700;display:block;margin-bottom:0.35rem">Gemini API Key (chỉ lưu trên máy bạn)</label>' +
      '    <input id="rw-api-key" class="input-lg" style="width:100%" type="password" value="' + esc(currentKey) + '" placeholder="Dán API key hoặc mở URL kèm ?k=KEY">' +
      '    <p class="muted" style="font-size:0.86rem;margin-top:0.35rem">AI chỉ chạy khi bạn bấm nút "Hỏi AI". Không lưu key vào mã nguồn.</p>' +
      '    <label for="rw-ai-model" style="font-weight:700;display:block;margin:0.9rem 0 0.35rem">Model Gemini</label>' +
      '    <select id="rw-ai-model" class="input-lg" style="width:100%">' +
      '      <option value="gemini-3.1-flash-lite"' + (currentModel === 'gemini-3.1-flash-lite' ? ' selected' : '') + '>gemini-3.1-flash-lite (Nhanh, khuyên dùng)</option>' +
      '      <option value="gemini-flash-latest"' + (currentModel === 'gemini-flash-latest' ? ' selected' : '') + '>gemini-flash-latest (Flash mới nhất)</option>' +
      '      <option value="gemini-3-flash-preview"' + (currentModel === 'gemini-3-flash-preview' ? ' selected' : '') + '>gemini-3-flash-preview (Cân bằng)</option>' +
      '      <option value="gemini-3.1-pro-preview"' + (currentModel === 'gemini-3.1-pro-preview' ? ' selected' : '') + '>gemini-3.1-pro-preview (Suy luận sâu)</option>' +
      '    </select>' +
      '    <div class="action-group" style="margin-top:0.85rem">' +
      '      <button type="button" class="btn btn-primary" id="rw-save-ai">Lưu cài đặt AI</button>' +
      '      <button type="button" class="btn" id="rw-clear-key">Xóa API Key</button>' +
      '    </div>' +
      '    <hr class="divider">' +
      '    <h3 style="margin:0 0 0.45rem;font-size:1.05rem">Sao lưu & Khôi phục tiến độ (JSON)</h3>' +
      '    <p class="muted" style="font-size:0.88rem;margin-bottom:0.75rem">Xuất toàn bộ tài khoản và tiến độ thành tệp JSON để chuyển máy hoặc dự phòng (không kèm API key).</p>' +
      '    <div class="action-group">' +
      '      <button type="button" class="btn btn-accent" id="rw-export-json">Xuất JSON sao lưu</button>' +
      '      <label class="btn" for="rw-import-file">Nhập JSON khôi phục</label>' +
      '      <input id="rw-import-file" type="file" accept=".json,application/json" hidden>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    rootEl.querySelector('#rw-close-modal').onclick = closeModal;
    rootEl.querySelector('.modal-backdrop').onclick = function (e) {
      if (e.target === this) closeModal();
    };

    rootEl.querySelector('#rw-save-ai').onclick = function () {
      Store.setApiKey(rootEl.querySelector('#rw-api-key').value);
      Store.setAiModel(rootEl.querySelector('#rw-ai-model').value);
      closeModal();
      showToast('Đã lưu cài đặt AI.');
    };

    rootEl.querySelector('#rw-clear-key').onclick = function () {
      Store.setApiKey('');
      rootEl.querySelector('#rw-api-key').value = '';
      showToast('Đã xóa API key.');
    };

    rootEl.querySelector('#rw-export-json').onclick = function () {
      var json = Store.exportBackup();
      var blob = new Blob([json], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'reviewweb-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Đã tải xuống tệp sao lưu JSON.');
    };

    rootEl.querySelector('#rw-import-file').onchange = function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var res = Store.importBackup(reader.result);
        if (!res.ok) {
          window.alert(res.error);
          return;
        }
        applyFontScale(Store.getFontScale());
        closeModal();
        showToast('Đã khôi phục ' + res.count + ' tài khoản.');
        if (onChange) onChange();
      };
      reader.readAsText(file, 'utf-8');
    };
  }

  function initShell(opts) {
    opts = opts || {};
    var gotUrlKey = Store.consumeUrlApiKey();
    applyFontScale(Store.getFontScale());

    var header = document.getElementById('rw-topbar');
    if (header) {
      function renderTopbar() {
        var acc = Store.getActiveAccount();
        var homeHref = opts.homeHref || './index.html';
        header.className = 'topbar';
        header.innerHTML =
          '<div class="topbar-inner">' +
          '  <div class="topbar-left">' +
          '    <a class="brand-link" href="' + esc(homeHref) + '">' +
          '      <span class="brand-badge">' + ICONS.home + '</span>' +
          '      <span>' + esc(opts.title || 'Ôn Tập 12') + '</span>' +
          '    </a>' +
          '  </div>' +
          '  <div class="topbar-actions">' +
          '    <button type="button" class="btn btn-sm btn-accent" id="rw-btn-account" aria-label="Đổi hoặc tạo tài khoản">' +
                 ICONS.user + '<span>' + esc(acc.name) + '</span>' +
          '    </button>' +
          '    <button type="button" class="btn btn-sm btn-icon" id="rw-font-dec" aria-label="Thu nhỏ chữ">A-</button>' +
          '    <button type="button" class="btn btn-sm btn-icon" id="rw-font-inc" aria-label="Phóng to chữ">A+</button>' +
          '    <button type="button" class="btn btn-sm btn-icon" id="rw-btn-settings" aria-label="Cài đặt AI và sao lưu">' + ICONS.gear + '</button>' +
          '  </div>' +
          '</div>';

        header.querySelector('#rw-btn-account').onclick = function () {
          openAccountModal(function () {
            renderTopbar();
            if (opts.onAccountChange) opts.onAccountChange();
          });
        };
        header.querySelector('#rw-font-dec').onclick = function () {
          var next = Store.setFontScale(Store.getFontScale() - 0.1);
          applyFontScale(next);
          showToast('Cỡ chữ: ' + Math.round(next * 100) + '%');
        };
        header.querySelector('#rw-font-inc').onclick = function () {
          var next = Store.setFontScale(Store.getFontScale() + 0.1);
          applyFontScale(next);
          showToast('Cỡ chữ: ' + Math.round(next * 100) + '%');
        };
        header.querySelector('#rw-btn-settings').onclick = function () {
          openSettingsModal(function () {
            renderTopbar();
            if (opts.onAccountChange) opts.onAccountChange();
          });
        };
      }
      renderTopbar();
      if (gotUrlKey) {
        showToast('Đã lưu Gemini API key từ URL và ẩn khỏi thanh địa chỉ.');
      }
      return { refreshTopbar: renderTopbar };
    }
    if (gotUrlKey) {
      showToast('Đã lưu Gemini API key từ URL.');
    }
    return { refreshTopbar: function () {} };
  }

  function isCorrectRecord(q, rec) {
    if (!rec || !rec.submitted) return null;
    if (q.type === 'mcq') return rec.choice === q.answer;
    if (q.type === 'short') return Boolean(rec.isCorrect);
    if (q.type === 'tf') {
      if (rec.correctCount === q.statements.length) return true;
      if (rec.correctCount > 0) return 'partial';
      return false;
    }
    return null;
  }

  function mountQuiz(container, config) {
    var bucket = config.bucket;
    var allQuestions = config.questions || [];
    var state = {
      typeFilter: 'all',
      statusFilter: 'all',
      shuffled: false,
      order: allQuestions.map(function (_, i) { return i; }),
      cursor: 0,
      aiCache: {}
    };

    function getFilteredList() {
      var saved = Store.getBucket(bucket).answers;
      var list = [];
      for (var i = 0; i < state.order.length; i++) {
        var q = allQuestions[state.order[i]];
        if (state.typeFilter !== 'all' && q.type !== state.typeFilter) continue;
        var status = isCorrectRecord(q, saved[q.id]);
        if (state.statusFilter === 'todo' && status === true) continue;
        if (state.statusFilter === 'wrong' && status !== false && status !== 'partial') continue;
        list.push(q);
      }
      return list;
    }

    function render() {
      var list = getFilteredList();
      var saved = Store.getBucket(bucket).answers;
      if (state.cursor >= list.length) state.cursor = Math.max(0, list.length - 1);

      var doneCount = 0;
      var rightCount = 0;
      for (var k = 0; k < allQuestions.length; k++) {
        var st = isCorrectRecord(allQuestions[k], saved[allQuestions[k].id]);
        if (st !== null) doneCount++;
        if (st === true) rightCount++;
      }

      var typeButtons = [
        { id: 'all', label: 'Tất cả (' + allQuestions.length + ')' },
        { id: 'mcq', label: '4 chọn 1' },
        { id: 'tf', label: 'Đúng/Sai' },
        { id: 'short', label: 'Trả lời ngắn' }
      ].map(function (t) {
        return '<button type="button" class="btn btn-sm ' + (state.typeFilter === t.id ? 'btn-primary' : '') +
          '" data-qtype="' + t.id + '">' + esc(t.label) + '</button>';
      }).join('');

      var headerHtml =
        '<div class="card" style="margin-bottom:1rem">' +
        '  <div class="quiz-toolbar">' +
        '    <div>' +
        '      <h2 style="margin:0;font-size:1.2rem">' + esc(config.title) + '</h2>' +
        '      <p class="muted" style="font-size:0.9rem">Đã làm: <strong>' + doneCount + '/' + allQuestions.length +
               '</strong> · Đúng trọn vẹn: <strong>' + rightCount + '</strong></p>' +
        '    </div>' +
        '    <div class="action-group">' +
        (config.onBack ? '<button type="button" class="btn btn-sm" id="rw-quiz-back">Chọn phần khác</button>' : '') +
        '      <button type="button" class="btn btn-sm" id="rw-quiz-shuffle">' + (state.shuffled ? 'Thứ tự gốc' : 'Trộn câu') + '</button>' +
        '      <button type="button" class="btn btn-sm btn-danger" id="rw-quiz-reset">Làm lại phần này</button>' +
        '    </div>' +
        '  </div>' +
        '  <div class="quiz-toolbar" style="margin-bottom:0.65rem">' +
        '    <div class="filter-row">' + typeButtons + '</div>' +
        '    <div class="filter-row">' +
        '      <button type="button" class="btn btn-sm ' + (state.statusFilter === 'all' ? 'btn-accent' : '') + '" data-stfilter="all">Tất cả</button>' +
        '      <button type="button" class="btn btn-sm ' + (state.statusFilter === 'todo' ? 'btn-accent' : '') + '" data-stfilter="todo">Chưa xong</button>' +
        '      <button type="button" class="btn btn-sm ' + (state.statusFilter === 'wrong' ? 'btn-accent' : '') + '" data-stfilter="wrong">Làm sai</button>' +
        '    </div>' +
        '  </div>';

      if (list.length === 0) {
        container.innerHTML = headerHtml + '</div><div class="empty-state"><p>Không có câu hỏi nào trong bộ lọc này.</p></div>';
        bindTopActions();
        return;
      }

      var mapHtml = '<div class="q-map" aria-label="Danh sách câu hỏi">';
      for (var m = 0; m < list.length; m++) {
        var qm = list[m];
        var stm = isCorrectRecord(qm, saved[qm.id]);
        var cls = 'q-dot';
        if (m === state.cursor) cls += ' is-current';
        if (stm === true) cls += ' is-correct';
        else if (stm === false) cls += ' is-wrong';
        else if (stm === 'partial') cls += ' is-partial';
        mapHtml += '<button type="button" class="' + cls + '" data-jump="' + m + '" aria-label="Câu ' + (m + 1) + '">' + (m + 1) + '</button>';
      }
      mapHtml += '</div></div>';

      var q = list[state.cursor];
      var rec = saved[q.id] || null;
      var typeName = q.type === 'mcq' ? 'Trắc nghiệm 4 chọn 1' : (q.type === 'tf' ? 'Đúng / Sai (4 ý)' : 'Trả lời ngắn');
      var bodyHtml = '<div class="card">' +
        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:0.5rem;align-items:center">' +
        '  <span class="pill">Câu ' + (state.cursor + 1) + '/' + list.length + ' · ' + esc(typeName) + '</span>' +
        (q.sourceTag ? '<span class="muted" style="font-size:0.85rem">' + esc(q.sourceTag) + '</span>' : '') +
        '</div>' +
        '<p class="question-prompt">' + esc(q.prompt) + '</p>' +
        (q.table ? renderTableHtml(q.table) : '');

      if (q.type === 'mcq') {
        var letters = ['A', 'B', 'C', 'D'];
        bodyHtml += '<div class="option-list">';
        for (var o = 0; o < q.options.length; o++) {
          var oCls = 'option-btn';
          if (rec && rec.submitted) {
            if (o === q.answer) oCls += ' is-correct';
            else if (o === rec.choice) oCls += ' is-wrong';
          } else if (rec && rec.choice === o) {
            oCls += ' is-selected';
          }
          bodyHtml += '<button type="button" class="' + oCls + '" data-opt="' + o + '"' + (rec && rec.submitted ? ' disabled' : '') + '>' +
            '<span class="option-key">' + letters[o] + '</span>' +
            '<span>' + esc(q.options[o]) + '</span></button>';
        }
        bodyHtml += '</div>';
      } else if (q.type === 'tf') {
        var picked = (rec && Array.isArray(rec.choices)) ? rec.choices : [null, null, null, null];
        bodyHtml += '<div class="tf-list">';
        for (var s = 0; s < q.statements.length; s++) {
          var stItem = q.statements[s];
          var rowCls = 'tf-row';
          if (rec && rec.submitted) {
            rowCls += (picked[s] === stItem.answer) ? ' is-right' : ' is-wrong';
          }
          bodyHtml += '<div class="' + rowCls + '"><div class="tf-row-main">' +
            '<div><strong>' + esc(stItem.label) + ')</strong> ' + esc(stItem.text) + '</div>' +
            '<div class="tf-choices">' +
            '  <button type="button" class="tf-choice ' + (picked[s] === true ? 'is-picked' : '') + '" data-tf-idx="' + s + '" data-tf-val="true"' + (rec && rec.submitted ? ' disabled' : '') + '>Đúng</button>' +
            '  <button type="button" class="tf-choice ' + (picked[s] === false ? 'is-picked' : '') + '" data-tf-idx="' + s + '" data-tf-val="false"' + (rec && rec.submitted ? ' disabled' : '') + '>Sai</button>' +
            '</div></div>';
          if (rec && rec.submitted && stItem.explanation) {
            bodyHtml += '<div class="muted" style="font-size:0.9rem">Đáp án: <strong>' + (stItem.answer ? 'Đúng' : 'Sai') + '</strong> — ' + esc(stItem.explanation) + '</div>';
          }
          bodyHtml += '</div>';
        }
        bodyHtml += '</div>';
        if (!rec || !rec.submitted) {
          bodyHtml += '<div style="margin-top:0.85rem"><button type="button" class="btn btn-primary" id="rw-tf-submit">Chấm câu Đúng/Sai</button></div>';
        }
      } else if (q.type === 'short') {
        var val = rec && rec.text ? rec.text : '';
        bodyHtml += '<form id="rw-short-form" class="short-box">' +
          '<label class="sr-only" for="rw-short-input">Nhập đáp án</label>' +
          '<input id="rw-short-input" class="input-lg" type="text" value="' + esc(val) + '" placeholder="Nhập kết quả (vd: 12,5)"' + (rec && rec.submitted ? ' readonly' : '') + '>' +
          (q.unit ? '<span class="pill">' + esc(q.unit) + '</span>' : '') +
          (!rec || !rec.submitted ? '<button type="submit" class="btn btn-primary">Kiểm tra</button>' : '') +
          '</form>';
      }

      if (rec && rec.submitted) {
        var verdict = isCorrectRecord(q, rec);
        var fbCls = 'feedback-box ' + (verdict === true ? 'is-success' : (verdict === false ? 'is-danger' : ''));
        var verdictText = '';
        if (q.type === 'tf') {
          verdictText = 'Đúng ' + rec.correctCount + '/4 ý (' + rec.points + ' điểm theo thang GDPT 2018).';
        } else if (verdict === true) {
          verdictText = 'Chính xác!';
        } else {
          verdictText = 'Chưa đúng. Đáp án chuẩn: ' + (q.type === 'mcq' ? ['A', 'B', 'C', 'D'][q.answer] : q.answer + (q.unit ? ' ' + q.unit : ''));
        }
        bodyHtml += '<div class="' + fbCls + '">' +
          '<div style="display:flex;align-items:center;gap:0.45rem;font-weight:700">' +
          (verdict === true ? ICONS.check : ICONS.cross) + '<span>' + esc(verdictText) + '</span></div>' +
          (q.explanation ? '<p style="margin:0.45rem 0 0">' + esc(q.explanation) + '</p>' : '') +
          '</div>';
      }

      if (state.aiCache[q.id]) {
        bodyHtml += '<div class="ai-box"><h4>' + ICONS.spark + ' Giải thích từ AI</h4><div>' + state.aiCache[q.id] + '</div></div>';
      }

      bodyHtml +=
        '<div class="action-row">' +
        '  <div class="action-group">' +
        '    <button type="button" class="btn" id="rw-prev-q"' + (state.cursor === 0 ? ' disabled' : '') + '>Câu trước</button>' +
        '    <button type="button" class="btn btn-primary" id="rw-next-q"' + (state.cursor >= list.length - 1 ? ' disabled' : '') + '>Câu tiếp</button>' +
        '  </div>' +
        '  <div class="action-group">' +
        (rec && rec.submitted ? '<button type="button" class="btn" id="rw-retry-q">Làm lại câu này</button>' : '') +
        '    <button type="button" class="btn btn-accent" id="rw-ask-ai">' + ICONS.spark + ' Hỏi AI</button>' +
        '  </div>' +
        '</div></div>';

      container.innerHTML = headerHtml + mapHtml + bodyHtml;
      bindTopActions();

      container.querySelectorAll('[data-jump]').forEach(function (btn) {
        btn.onclick = function () {
          state.cursor = Number(btn.getAttribute('data-jump'));
          render();
        };
      });

      container.querySelectorAll('[data-opt]').forEach(function (btn) {
        btn.onclick = function () {
          var choice = Number(btn.getAttribute('data-opt'));
          Store.saveAnswer(bucket, q.id, { submitted: true, choice: choice });
          render();
        };
      });

      container.querySelectorAll('[data-tf-idx]').forEach(function (btn) {
        btn.onclick = function () {
          var idx = Number(btn.getAttribute('data-tf-idx'));
          var val = btn.getAttribute('data-tf-val') === 'true';
          var curr = (Store.getBucket(bucket).answers[q.id] && Store.getBucket(bucket).answers[q.id].choices) || [null, null, null, null];
          curr = curr.slice();
          curr[idx] = val;
          Store.saveAnswer(bucket, q.id, { submitted: false, choices: curr });
          render();
        };
      });

      var tfSubmit = container.querySelector('#rw-tf-submit');
      if (tfSubmit) {
        tfSubmit.onclick = function () {
          var curr = (Store.getBucket(bucket).answers[q.id] && Store.getBucket(bucket).answers[q.id].choices) || [null, null, null, null];
          if (curr.some(function (v) { return v === null; })) {
            showToast('Hãy chọn Đúng hoặc Sai cho cả 4 ý a, b, c, d.');
            return;
          }
          var scored = Grade.scoreTrueFalse(curr, q.statements);
          Store.saveAnswer(bucket, q.id, {
            submitted: true,
            choices: curr,
            correctCount: scored.correctCount,
            points: scored.points
          });
          render();
        };
      }

      var shortForm = container.querySelector('#rw-short-form');
      if (shortForm) {
        shortForm.onsubmit = function (e) {
          e.preventDefault();
          var val = container.querySelector('#rw-short-input').value;
          if (!val.trim()) {
            showToast('Hãy nhập đáp án trước khi kiểm tra.');
            return;
          }
          var ok = Grade.checkShortAnswer(val, q);
          Store.saveAnswer(bucket, q.id, { submitted: true, text: val.trim(), isCorrect: ok });
          render();
        };
      }

      var prevBtn = container.querySelector('#rw-prev-q');
      if (prevBtn) prevBtn.onclick = function () { if (state.cursor > 0) { state.cursor--; render(); } };
      var nextBtn = container.querySelector('#rw-next-q');
      if (nextBtn) nextBtn.onclick = function () { if (state.cursor < list.length - 1) { state.cursor++; render(); } };

      var retryBtn = container.querySelector('#rw-retry-q');
      if (retryBtn) {
        retryBtn.onclick = function () {
          Store.clearAnswers(bucket, [q.id]);
          delete state.aiCache[q.id];
          render();
        };
      }

      var aiBtn = container.querySelector('#rw-ask-ai');
      if (aiBtn) {
        aiBtn.onclick = async function () {
          if (!Store.getApiKey()) {
            openSettingsModal();
            showToast('Hãy nhập Gemini API key để dùng Hỏi AI.');
            return;
          }
          aiBtn.disabled = true;
          aiBtn.textContent = 'Đang hỏi AI...';
          var currentRec = Store.getBucket(bucket).answers[q.id] || {};
          var res = await AI.askGemini('quiz', {
            question: q,
            userChoice: currentRec.choice,
            userText: currentRec.text
          });
          if (!res.ok) {
            showToast(res.error);
            render();
            return;
          }
          state.aiCache[q.id] = res.html;
          render();
        };
      }
    }

    function bindTopActions() {
      var backBtn = container.querySelector('#rw-quiz-back');
      if (backBtn && config.onBack) backBtn.onclick = config.onBack;

      container.querySelectorAll('[data-qtype]').forEach(function (btn) {
        btn.onclick = function () {
          state.typeFilter = btn.getAttribute('data-qtype');
          state.cursor = 0;
          render();
        };
      });

      container.querySelectorAll('[data-stfilter]').forEach(function (btn) {
        btn.onclick = function () {
          state.statusFilter = btn.getAttribute('data-stfilter');
          state.cursor = 0;
          render();
        };
      });

      var shuffleBtn = container.querySelector('#rw-quiz-shuffle');
      if (shuffleBtn) {
        shuffleBtn.onclick = function () {
          state.shuffled = !state.shuffled;
          state.order = allQuestions.map(function (_, i) { return i; });
          if (state.shuffled) {
            for (var i = state.order.length - 1; i > 0; i--) {
              var j = Math.floor(Math.random() * (i + 1));
              var tmp = state.order[i]; state.order[i] = state.order[j]; state.order[j] = tmp;
            }
          }
          state.cursor = 0;
          render();
        };
      }

      var resetBtn = container.querySelector('#rw-quiz-reset');
      if (resetBtn) {
        resetBtn.onclick = function () {
          if (window.confirm('Xóa kết quả đã làm trong phần này để làm lại từ đầu?')) {
            Store.clearAnswers(bucket, allQuestions.map(function (q) { return q.id; }));
            state.aiCache = {};
            state.cursor = 0;
            render();
          }
        };
      }
    }

    render();
    return { rerender: render };
  }

  function mountEssay(container, config) {
    var bucket = config.bucket;
    var items = config.items || [];
    var state = {
      cursor: 0,
      showOutline: {},
      aiCache: {}
    };

    function render() {
      var b = Store.getBucket(bucket);
      if (!items.length) {
        container.innerHTML = '<div class="empty-state"><p>Chưa có câu hỏi trong mục này.</p></div>';
        return;
      }
      if (state.cursor >= items.length) state.cursor = items.length - 1;
      var q = items[state.cursor];
      var draft = b.drafts[q.id] || '';
      var mastered = Boolean(b.mastered[q.id]);
      var outlineOpen = Boolean(state.showOutline[q.id]);

      var masteredTotal = items.filter(function (it) { return Boolean(b.mastered[it.id]); }).length;

      var mapHtml = '<div class="q-map">';
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var cls = 'q-dot' + (i === state.cursor ? ' is-current' : '') + (b.mastered[it.id] ? ' is-correct' : '');
        mapHtml += '<button type="button" class="' + cls + '" data-ejump="' + i + '">' + (i + 1) + '</button>';
      }
      mapHtml += '</div>';

      var outlineHtml = '';
      if (outlineOpen && Array.isArray(q.answerOutline)) {
        outlineHtml = '<div class="feedback-box is-success">' +
          '<strong>Đáp án / Dàn ý chuẩn:</strong>' +
          '<ul style="margin:0.5rem 0 0;padding-left:1.25rem">' +
          q.answerOutline.map(function (line) { return '<li style="margin-bottom:0.3rem">' + esc(line) + '</li>'; }).join('') +
          '</ul></div>';
      }

      container.innerHTML =
        '<div class="card" style="margin-bottom:1rem">' +
        '  <div class="quiz-toolbar">' +
        '    <div>' +
        '      <h2 style="margin:0;font-size:1.2rem">' + esc(config.title) + '</h2>' +
        '      <p class="muted" style="font-size:0.9rem">Đã nắm vững: <strong>' + masteredTotal + '/' + items.length + '</strong></p>' +
        '    </div>' +
        (config.onBack ? '<button type="button" class="btn btn-sm" id="rw-essay-back">Quay lại</button>' : '') +
        '  </div>' +
        mapHtml +
        '</div>' +
        '<div class="card">' +
        '  <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:0.5rem;align-items:center">' +
        '    <span class="pill">Câu ' + (state.cursor + 1) + '/' + items.length + (q.topic ? ' · ' + esc(q.topic) : '') + '</span>' +
        '    <span id="rw-draft-status" class="muted" style="font-size:0.85rem">Tự lưu nháp theo tài khoản</span>' +
        '  </div>' +
        '  <p class="question-prompt">' + esc(q.prompt) + '</p>' +
        (q.table ? renderTableHtml(q.table) : '') +
        '  <label for="rw-essay-draft" style="font-weight:700;display:block;margin:0.75rem 0 0.4rem">Bài làm / Ý chính của bạn</label>' +
        '  <textarea id="rw-essay-draft" class="draft-area" placeholder="' + esc(config.placeholder || 'Viết nhận xét hoặc các ý chính để tự khảo bài...') + '">' + esc(draft) + '</textarea>' +
        '  <div class="action-row">' +
        '    <div class="action-group">' +
        '      <button type="button" class="btn" id="rw-toggle-outline">' + (outlineOpen ? 'Ẩn đáp án chuẩn' : 'Xem đáp án chuẩn') + '</button>' +
        '      <button type="button" class="btn ' + (mastered ? 'btn-primary' : '') + '" id="rw-toggle-mastered">' +
                 ICONS.check + (mastered ? ' Đã nắm vững' : ' Đánh dấu đã thuộc') + '</button>' +
        '    </div>' +
        '    <button type="button" class="btn btn-accent" id="rw-essay-ai">' + ICONS.spark + ' Nhờ AI chấm & góp ý</button>' +
        '  </div>' +
        outlineHtml +
        (state.aiCache[q.id] ? '<div class="ai-box"><h4>' + ICONS.spark + ' Nhận xét từ AI</h4><div>' + state.aiCache[q.id] + '</div></div>' : '') +
        '  <div class="action-row">' +
        '    <button type="button" class="btn" id="rw-eprev"' + (state.cursor === 0 ? ' disabled' : '') + '>Câu trước</button>' +
        '    <button type="button" class="btn btn-primary" id="rw-enext"' + (state.cursor >= items.length - 1 ? ' disabled' : '') + '>Câu tiếp</button>' +
        '  </div>' +
        '</div>';

      var backBtn = container.querySelector('#rw-essay-back');
      if (backBtn && config.onBack) backBtn.onclick = config.onBack;

      container.querySelectorAll('[data-ejump]').forEach(function (btn) {
        btn.onclick = function () {
          state.cursor = Number(btn.getAttribute('data-ejump'));
          render();
        };
      });

      var area = container.querySelector('#rw-essay-draft');
      var statusEl = container.querySelector('#rw-draft-status');
      area.oninput = function () {
        Store.saveDraft(bucket, q.id, area.value);
        statusEl.textContent = 'Đã lưu nháp';
      };
      area.onblur = function () {
        Store.saveDraft(bucket, q.id, area.value);
        statusEl.textContent = 'Đã lưu nháp';
      };

      container.querySelector('#rw-toggle-outline').onclick = function () {
        state.showOutline[q.id] = !state.showOutline[q.id];
        render();
      };

      container.querySelector('#rw-toggle-mastered').onclick = function () {
        Store.setMastered(bucket, q.id, !mastered);
        render();
      };

      container.querySelector('#rw-eprev').onclick = function () {
        if (state.cursor > 0) { state.cursor--; render(); }
      };
      container.querySelector('#rw-enext').onclick = function () {
        if (state.cursor < items.length - 1) { state.cursor++; render(); }
      };

      var aiBtn = container.querySelector('#rw-essay-ai');
      aiBtn.onclick = async function () {
        if (!Store.getApiKey()) {
          openSettingsModal();
          showToast('Hãy nhập Gemini API key để nhờ AI chấm bài.');
          return;
        }
        Store.saveDraft(bucket, q.id, area.value);
        aiBtn.disabled = true;
        aiBtn.textContent = 'AI đang chấm...';
        var res = await AI.askGemini('essay', { question: q, draft: area.value });
        if (!res.ok) {
          showToast(res.error);
          render();
          return;
        }
        state.aiCache[q.id] = res.html;
        render();
      };
    }

    render();
    return { rerender: render };
  }

  root.ReviewUI = {
    initShell: initShell,
    mountQuiz: mountQuiz,
    mountEssay: mountEssay,
    renderTableHtml: renderTableHtml,
    showToast: showToast,
    openAccountModal: openAccountModal,
    openSettingsModal: openSettingsModal
  };
})(window);

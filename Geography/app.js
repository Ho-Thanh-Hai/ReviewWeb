(function () {
  'use strict';

  var Store = window.ReviewStore;
  var UI = window.ReviewUI;
  var root = document.getElementById('geo-root');
  var tabHk1 = document.getElementById('tab-hk1');
  var tabHsg = document.getElementById('tab-hsg');

  var state = {
    area: 'hk1',      // 'hk1' | 'hsg'
    hk1Mode: null,    // null | { kind: 'quiz', filterType: 'all'|'lesson'|'exam', value: any, title: string } | { kind: 'essay' }
    hsgMode: 'theory', // 'theory' | 'table'
    hk1Data: null,
    hsgData: null
  };

  UI.initShell({
    title: 'Địa lí 12',
    homeHref: '../index.html',
    onAccountChange: render
  });

  tabHk1.onclick = function () {
    state.area = 'hk1';
    state.hk1Mode = null;
    render();
  };
  tabHsg.onclick = function () {
    state.area = 'hsg';
    render();
  };

  function countStats(questions) {
    var ans = Store.getBucket('geo_hk1').answers || {};
    var done = 0;
    var right = 0;
    for (var i = 0; i < questions.length; i++) {
      var q = questions[i];
      var r = ans[q.id];
      if (r && r.submitted) {
        done++;
        if (q.type === 'mcq' && r.choice === q.answer) right++;
        else if (q.type === 'short' && r.isCorrect) right++;
        else if (q.type === 'tf' && r.correctCount === q.statements.length) right++;
      }
    }
    return { total: questions.length, done: done, right: right };
  }

  function renderHk1Menu() {
    var data = state.hk1Data;
    var qs = data.questions || [];
    var essays = data.essays || [];
    var allSt = countStats(qs);
    var allPct = allSt.total ? Math.min(1, allSt.done / allSt.total) : 0;
    var essayMastered = essays.filter(function (e) {
      return Boolean((Store.getBucket('geo_hk1').mastered || {})[e.id]);
    }).length;

    var html =
      '<div class="grid-2" style="margin-bottom:1.1rem">' +
      '  <button type="button" class="topic-card" id="geo-all-quiz" style="background:linear-gradient(135deg,#FFFFFF 0%,#FDE8F0 100%);border-color:var(--primary)">' +
      '    <div><span class="pill">Trắc nghiệm 3 dạng GDPT 2018</span>' +
      '    <h2 style="margin:0.45rem 0 0.25rem;font-size:1.25rem">Ôn toàn bộ Thi HK1 (Bài 1–15)</h2>' +
      '    <p class="muted">Tổng hợp 4 đề thi thử &amp; đề cương ôn tập.</p></div>' +
      '    <div><div style="display:flex;justify-content:space-between;font-size:0.9rem;margin-bottom:0.3rem"><span>Đã làm: <strong>' + allSt.done + '/' + allSt.total + '</strong></span><strong>Đúng ' + allSt.right + '</strong></div>' +
      '    <div class="progress-track"><div class="progress-fill" style="transform:scaleX(' + allPct + ')"></div></div></div>' +
      '  </button>' +
      '  <button type="button" class="topic-card" id="geo-essay-mode">' +
      '    <div><span class="pill">Tự luận &amp; Bảng số liệu</span>' +
      '    <h2 style="margin:0.45rem 0 0.25rem;font-size:1.25rem">Khảo bài tự luận HK1</h2>' +
      '    <p class="muted">Gồm ' + essays.length + ' câu tự luận kèm bảng số liệu, tự lưu nháp &amp; nhờ AI chấm.</p></div>' +
      '    <div style="font-size:0.9rem">Đã nắm vững: <strong>' + essayMastered + '/' + essays.length + '</strong> câu</div>' +
      '  </button>' +
      '</div>';

    html += '<h2 style="margin:1.1rem 0 0.6rem;font-size:1.15rem">Luyện theo 4 Bộ đề kiểm tra HK1</h2><div class="grid-2" style="margin-bottom:1.2rem">';
    for (var e = 0; e < data.exams.length; e++) {
      var ex = data.exams[e];
      var exQs = qs.filter(function (q) { return q.exam === ex.id; });
      var exSt = countStats(exQs);
      var exPct = exSt.total ? Math.min(1, exSt.done / exSt.total) : 0;
      html +=
        '<button type="button" class="topic-card" data-exam="' + ex.id + '">' +
        '  <div><span class="pill">16 TN4 · 2 Đ/S · 4 TLN</span><h3 style="margin-top:0.5rem">' + ex.title + '</h3></div>' +
        '  <div><div style="display:flex;justify-content:space-between;font-size:0.88rem;margin-bottom:0.3rem"><span>' + exSt.done + '/' + exSt.total + ' câu</span><strong>Đúng ' + exSt.right + '</strong></div>' +
        '  <div class="progress-track"><div class="progress-fill" style="transform:scaleX(' + exPct + ')"></div></div></div>' +
        '</button>';
    }
    html += '</div>';

    var parts = [1, 2, 3];
    for (var p = 0; p < parts.length; p++) {
      var partId = parts[p];
      var partLessons = data.lessons.filter(function (l) { return l.part === partId; });
      html += '<h2 style="margin:1.1rem 0 0.6rem;font-size:1.15rem">Phần ' + partId + ': ' + partLessons[0].partTitle + '</h2><div class="grid-3">';
      for (var i = 0; i < partLessons.length; i++) {
        var les = partLessons[i];
        var lQs = qs.filter(function (q) { return q.lesson === les.id; });
        var lEss = essays.filter(function (es) { return es.lesson === les.id; });
        var lSt = countStats(lQs);
        var lPct = lSt.total ? Math.min(1, lSt.done / lSt.total) : 0;
        var hasContent = lQs.length > 0 || lEss.length > 0;
        html +=
          '<button type="button" class="topic-card" data-lesson="' + les.id + '"' + (!hasContent ? ' disabled' : '') + '>' +
          '  <div><span class="pill">' + (lQs.length ? lQs.length + ' câu trắc nghiệm' : (lEss.length ? lEss.length + ' câu tự luận' : 'Bài thực hành')) + '</span>' +
          '  <h3 style="margin-top:0.5rem">' + les.title + '</h3></div>' +
          (lQs.length
            ? '<div><div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:0.3rem"><span>' + lSt.done + '/' + lSt.total + ' câu</span><strong>Đúng ' + lSt.right + '</strong></div>' +
              '<div class="progress-track"><div class="progress-fill" style="transform:scaleX(' + lPct + ')"></div></div></div>'
            : '<span class="muted" style="font-size:0.85rem">' + (hasContent ? 'Xem phần tự luận' : 'Đã lồng ghép trong 4 đề thi') + '</span>') +
          '</button>';
      }
      html += '</div>';
    }

    root.innerHTML = html;

    root.querySelector('#geo-all-quiz').onclick = function () {
      state.hk1Mode = { kind: 'quiz', filterType: 'all', title: 'Ôn toàn bộ Địa lí 12 HK1' };
      render();
    };
    root.querySelector('#geo-essay-mode').onclick = function () {
      state.hk1Mode = { kind: 'essay' };
      render();
    };
    root.querySelectorAll('[data-exam]').forEach(function (btn) {
      btn.onclick = function () {
        var id = Number(btn.getAttribute('data-exam'));
        var exObj = data.exams.find(function (x) { return x.id === id; });
        state.hk1Mode = { kind: 'quiz', filterType: 'exam', value: id, title: exObj ? exObj.title : ('Đề ' + id) };
        render();
      };
    });
    root.querySelectorAll('[data-lesson]').forEach(function (btn) {
      btn.onclick = function () {
        var id = Number(btn.getAttribute('data-lesson'));
        var lObj = data.lessons.find(function (x) { return x.id === id; });
        var lQs = qs.filter(function (q) { return q.lesson === id; });
        if (lQs.length) {
          state.hk1Mode = { kind: 'quiz', filterType: 'lesson', value: id, title: lObj ? lObj.title : ('Bài ' + id) };
        } else {
          state.hk1Mode = { kind: 'essay' };
        }
        render();
      };
    });
  }

  function renderHsg() {
    if (!state.hsgData) {
      root.innerHTML = '<div class="card"><p class="muted">Đang tải dữ liệu Thi Đội tuyển (HSG)...</p></div>';
      return;
    }

    var switcher =
      '<div class="card" style="margin-bottom:1rem">' +
      '  <div class="quiz-toolbar" style="margin:0">' +
      '    <div><h2 style="margin:0;font-size:1.2rem">Thi Đội tuyển Học sinh giỏi</h2>' +
      '    <p class="muted" style="font-size:0.9rem">Chọn chế độ ôn lý thuyết chuyên sâu hoặc kiểm tra nhận xét bảng số liệu.</p></div>' +
      '    <div class="tabs" style="margin:0" role="tablist" aria-label="Chế độ HSG">' +
      '      <button type="button" class="tab-btn" role="tab" id="hsg-tab-theory" aria-selected="' + (state.hsgMode === 'theory') + '">Học lý thuyết</button>' +
      '      <button type="button" class="tab-btn" role="tab" id="hsg-tab-table" aria-selected="' + (state.hsgMode === 'table') + '">Kiểm tra bảng số liệu</button>' +
      '    </div>' +
      '  </div>' +
      '</div>' +
      '<div id="hsg-stage"></div>';

    root.innerHTML = switcher;

    root.querySelector('#hsg-tab-theory').onclick = function () {
      state.hsgMode = 'theory';
      renderHsg();
    };
    root.querySelector('#hsg-tab-table').onclick = function () {
      state.hsgMode = 'table';
      renderHsg();
    };

    var stage = root.querySelector('#hsg-stage');
    if (state.hsgMode === 'theory') {
      UI.mountEssay(stage, {
        bucket: 'geo_hsg',
        title: 'HSG (a) Học lý thuyết – Khảo bài theo câu hỏi',
        items: state.hsgData.theoryQuestions || [],
        placeholder: 'Gõ các luận điểm chính để tự khảo bài trước khi mở đáp án chuẩn...'
      });
    } else {
      UI.mountEssay(stage, {
        bucket: 'geo_hsg',
        title: 'HSG (b) Kiểm tra bảng số liệu',
        items: state.hsgData.tableQuestions || [],
        placeholder: 'Viết nhận xét khái quát, chi tiết (kèm dẫn chứng số liệu) và giải thích...'
      });
    }
  }

  function render() {
    tabHk1.setAttribute('aria-selected', state.area === 'hk1' ? 'true' : 'false');
    tabHsg.setAttribute('aria-selected', state.area === 'hsg' ? 'true' : 'false');

    if (state.area === 'hsg') {
      renderHsg();
      return;
    }

    if (!state.hk1Data) {
      root.innerHTML = '<div class="card"><p class="muted">Đang tải dữ liệu Địa lí 12 HK1...</p></div>';
      return;
    }

    if (!state.hk1Mode) {
      renderHk1Menu();
      return;
    }

    if (state.hk1Mode.kind === 'essay') {
      UI.mountEssay(root, {
        bucket: 'geo_hk1',
        title: 'Khảo bài tự luận Địa lí 12 – HK1',
        items: state.hk1Data.essays || [],
        placeholder: 'Viết phần tính toán, nhận xét bảng số liệu hoặc ý chính câu trả lời...',
        onBack: function () {
          state.hk1Mode = null;
          render();
        }
      });
      return;
    }

    var qs = state.hk1Data.questions || [];
    var subset = qs;
    if (state.hk1Mode.filterType === 'exam') {
      subset = qs.filter(function (q) { return q.exam === state.hk1Mode.value; });
    } else if (state.hk1Mode.filterType === 'lesson') {
      subset = qs.filter(function (q) { return q.lesson === state.hk1Mode.value; });
    }

    UI.mountQuiz(root, {
      bucket: 'geo_hk1',
      title: state.hk1Mode.title,
      questions: subset,
      onBack: function () {
        state.hk1Mode = null;
        render();
      }
    });
  }

  Promise.all([
    fetch('./data/hk1.json').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }),
    fetch('./data/hsg.json').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
  ]).then(function (res) {
    state.hk1Data = res[0];
    state.hsgData = res[1];
    render();
  }).catch(function () {
    root.innerHTML = '<div class="empty-state"><p>Không tải được tệp dữ liệu Địa lí. Hãy mở qua máy chủ web cục bộ hoặc GitHub Pages.</p></div>';
  });

  render();
})();

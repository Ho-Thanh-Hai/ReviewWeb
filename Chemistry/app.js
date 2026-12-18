(function () {
  'use strict';

  var Store = window.ReviewStore;
  var UI = window.ReviewUI;
  var root = document.getElementById('chem-root');
  var tabHk1 = document.getElementById('tab-hk1');
  var tabHk2 = document.getElementById('tab-hk2');

  var state = {
    semester: 'hk1',
    datasets: { hk1: null, hk2: null },
    loadError: { hk1: false, hk2: false },
    activeChapter: null, // null = menu, 'all' = full semester, number = specific chapter
    quizHandle: null
  };

  UI.initShell({
    title: 'Hóa học 12',
    homeHref: '../index.html',
    onAccountChange: render
  });

  tabHk1.onclick = function () {
    state.semester = 'hk1';
    state.activeChapter = null;
    render();
  };
  tabHk2.onclick = function () {
    state.semester = 'hk2';
    state.activeChapter = null;
    render();
  };

  function chapterStats(questions, chapterId, bucket) {
    var ans = Store.getBucket(bucket).answers || {};
    var subset = chapterId === 'all'
      ? questions
      : questions.filter(function (q) { return q.chapter === chapterId; });
    var done = 0;
    var right = 0;
    for (var i = 0; i < subset.length; i++) {
      var q = subset[i];
      var r = ans[q.id];
      if (r && r.submitted) {
        done++;
        if (q.type === 'mcq' && r.choice === q.answer) right++;
        else if (q.type === 'short' && r.isCorrect) right++;
        else if (q.type === 'tf' && r.correctCount === q.statements.length) right++;
      }
    }
    return { total: subset.length, done: done, right: right };
  }

  function render() {
    var sem = state.semester;
    var data = state.datasets[sem];
    var bucket = 'chem_' + sem;
    var semLabel = sem === 'hk1' ? 'Học kì 1 (Chương 1–5)' : 'Học kì 2 (Chương 6–8)';

    tabHk1.setAttribute('aria-selected', sem === 'hk1' ? 'true' : 'false');
    tabHk2.setAttribute('aria-selected', sem === 'hk2' ? 'true' : 'false');

    if (state.loadError[sem]) {
      root.innerHTML = '<div class="empty-state"><p>Không tải được tệp dữ liệu <code>./data/' + sem + '.json</code>. Hãy mở qua máy chủ web cục bộ hoặc GitHub Pages.</p></div>';
      return;
    }

    if (!data) {
      root.innerHTML = '<div class="card"><p class="muted">Đang tải dữ liệu Hóa học 12 ' + sem.toUpperCase() + '...</p></div>';
      return;
    }

    var questions = data.questions || [];
    if (state.activeChapter !== null) {
      var filtered = state.activeChapter === 'all'
        ? questions
        : questions.filter(function (q) { return q.chapter === state.activeChapter; });
      var chObj = data.chapters.find(function (c) { return c.id === state.activeChapter; });
      var title = state.activeChapter === 'all'
        ? 'Ôn tập toàn bộ ' + semLabel
        : (chObj ? chObj.title : 'Ôn tập chương');

      state.quizHandle = UI.mountQuiz(root, {
        bucket: bucket,
        title: title,
        questions: filtered,
        onBack: function () {
          state.activeChapter = null;
          render();
        }
      });
      return;
    }

    var allSt = chapterStats(questions, 'all', bucket);
    var allPct = allSt.total ? Math.min(1, allSt.done / allSt.total) : 0;

    var html =
      '<button type="button" class="topic-card" id="chem-all-btn" style="margin-bottom:1rem;background:linear-gradient(135deg,#FFFFFF 0%,#FDE8F0 100%);border-color:var(--primary)">' +
      '  <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.75rem;width:100%">' +
      '    <div>' +
      '      <span class="pill">Tổng hợp 3 dạng bài GDPT 2018</span>' +
      '      <h2 style="margin:0.45rem 0 0.2rem;font-size:1.3rem">Ôn tập toàn bộ ' + semLabel + '</h2>' +
      '      <p class="muted">Gồm đủ Trắc nghiệm 4 chọn 1, Đúng/Sai 4 ý và Trả lời ngắn.</p>' +
      '    </div>' +
      '    <div style="min-width:170px">' +
      '      <div style="font-size:0.92rem;margin-bottom:0.3rem">Đã làm: <strong>' + allSt.done + '/' + allSt.total + '</strong> · Đúng: <strong>' + allSt.right + '</strong></div>' +
      '      <div class="progress-track"><div class="progress-fill" style="transform:scaleX(' + allPct + ')"></div></div>' +
      '    </div>' +
      '  </div>' +
      '</button>' +
      '<div class="grid-3">';

    for (var i = 0; i < data.chapters.length; i++) {
      var ch = data.chapters[i];
      var st = chapterStats(questions, ch.id, bucket);
      var pct = st.total ? Math.min(1, st.done / st.total) : 0;
      html +=
        '<button type="button" class="topic-card" data-chap="' + ch.id + '">' +
        '  <div>' +
        '    <span class="pill">' + ch.lessons + '</span>' +
        '    <h3 style="margin-top:0.55rem">' + ch.title + '</h3>' +
        '  </div>' +
        '  <div>' +
        '    <div style="display:flex;justify-content:space-between;font-size:0.88rem;margin-bottom:0.35rem">' +
        '      <span>' + st.done + '/' + st.total + ' câu</span>' +
        '      <strong>Đúng ' + st.right + '</strong>' +
        '    </div>' +
        '    <div class="progress-track"><div class="progress-fill" style="transform:scaleX(' + pct + ')"></div></div>' +
        '  </div>' +
        '</button>';
    }
    html += '</div>';
    root.innerHTML = html;

    root.querySelector('#chem-all-btn').onclick = function () {
      state.activeChapter = 'all';
      render();
    };
    root.querySelectorAll('[data-chap]').forEach(function (btn) {
      btn.onclick = function () {
        state.activeChapter = Number(btn.getAttribute('data-chap'));
        render();
      };
    });
  }

  function loadSemester(sem) {
    fetch('./data/' + sem + '.json')
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (json) {
        state.datasets[sem] = json;
        if (state.semester === sem) render();
      })
      .catch(function () {
        state.loadError[sem] = true;
        if (state.semester === sem) render();
      });
  }

  loadSemester('hk1');
  loadSemester('hk2');

  render();
})();

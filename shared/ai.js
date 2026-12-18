(function (root) {
  'use strict';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatAiText(raw) {
    var safe = escapeHtml(raw);
    safe = safe.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    safe = safe.replace(/\n/g, '<br>');
    return safe;
  }

  function tableToMarkdown(table) {
    if (!table || !Array.isArray(table.headers) || !Array.isArray(table.rows)) return '';
    var lines = [];
    if (table.title) lines.push('Bảng: ' + table.title + (table.unit ? ' (' + table.unit + ')' : ''));
    lines.push('| ' + table.headers.join(' | ') + ' |');
    lines.push('| ' + table.headers.map(function () { return '---'; }).join(' | ') + ' |');
    for (var i = 0; i < table.rows.length; i++) {
      lines.push('| ' + table.rows[i].join(' | ') + ' |');
    }
    return lines.join('\n');
  }

  function buildPrompt(mode, payload) {
    if (mode === 'quiz') {
      var q = payload.question;
      var lines = [
        'Bạn là giáo viên THPT ôn thi GDPT 2018. Hãy giải thích ngắn gọn, rõ ràng bằng tiếng Việt (dưới 180 từ).',
        'Câu hỏi: ' + q.prompt
      ];
      if (q.table) lines.push(tableToMarkdown(q.table));
      if (q.type === 'mcq') {
        var letters = ['A', 'B', 'C', 'D'];
        lines.push('Các phương án:\n' + q.options.map(function (o, i) { return letters[i] + '. ' + o; }).join('\n'));
        lines.push('Đáp án đúng: ' + letters[q.answer] + '. ' + q.options[q.answer]);
        if (payload.userChoice !== undefined && payload.userChoice !== null) {
          lines.push('Học sinh đã chọn: ' + letters[payload.userChoice]);
        }
      } else if (q.type === 'tf') {
        lines.push('Các ý:\n' + q.statements.map(function (s) {
          return s.label + ') ' + s.text + ' -> ' + (s.answer ? 'Đúng' : 'Sai');
        }).join('\n'));
      } else if (q.type === 'short') {
        lines.push('Đáp án chuẩn: ' + q.answer + (q.unit ? ' ' + q.unit : ''));
        if (payload.userText) lines.push('Học sinh trả lời: ' + payload.userText);
      }
      lines.push('Hãy nêu cách suy luận hoặc công thức tính ngắn gọn nhất để học sinh hiểu bản chất và tránh nhầm lẫn.');
      return lines.join('\n\n');
    }

    var eq = payload.question;
    var parts = [
      'Bạn là giáo viên Địa lí 12 (GDPT 2018, bồi dưỡng HSG). Hãy nhận xét bài làm của học sinh ngắn gọn, có cấu trúc: (1) Điểm làm tốt, (2) Ý còn thiếu/cần chỉnh, (3) Mẹo ghi điểm.'
    ];
    parts.push('Đề bài: ' + eq.prompt);
    if (eq.table) parts.push(tableToMarkdown(eq.table));
    parts.push('Bài làm của học sinh:\n' + (payload.draft && payload.draft.trim() ? payload.draft.trim() : '(Học sinh chưa viết bài — hãy gợi ý dàn ý 3-4 gạch đầu dòng ngắn gọn để học sinh bắt đầu tự viết.)'));
    if (Array.isArray(eq.answerOutline) && eq.answerOutline.length) {
      parts.push('Dàn ý tham khảo:\n- ' + eq.answerOutline.join('\n- '));
    }
    return parts.join('\n\n');
  }

  async function askGemini(mode, payload) {
    var apiKey = root.ReviewStore.getApiKey();
    if (!apiKey) {
      return { ok: false, missingKey: true, error: 'Chưa có Gemini API key.' };
    }
    var model = root.ReviewStore.getAiModel();
    var endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' +
      encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(apiKey);
    var prompt = buildPrompt(mode, payload);

    try {
      var res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 1500 }
        })
      });
      var data = await res.json();
      if (!res.ok) {
        var msg = (data && data.error && data.error.message) ? data.error.message : ('HTTP ' + res.status);
        return { ok: false, error: 'Lỗi Gemini API: ' + msg };
      }
      var text = data && data.candidates && data.candidates[0] && data.candidates[0].content &&
        data.candidates[0].content.parts && data.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('');
      if (!text) {
        return { ok: false, error: 'AI không trả về nội dung.' };
      }
      return { ok: true, html: formatAiText(text) };
    } catch (err) {
      return { ok: false, error: 'Không kết nối được Gemini API. Kiểm tra mạng hoặc API key.' };
    }
  }

  root.ReviewAI = {
    askGemini: askGemini,
    escapeHtml: escapeHtml
  };
})(window);

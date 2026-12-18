(function (root) {
  'use strict';

  var STORAGE_KEY = 'reviewweb_v1';
  var DEFAULT_MODEL = 'gemini-3.1-flash-lite';
  var DEPRECATED_MODELS = { 'gemini-2.5-flash': true, 'gemini-2.5-pro': true, 'gemini-2.0-flash': true };

  function normalizeShort(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .trim()
      .replace(/,/g, '.')
      .replace(/\s+/g, ' ')
      .toLowerCase();
  }

  function checkShortAnswer(userInput, question) {
    var normUser = normalizeShort(userInput);
    if (!normUser) return false;
    var candidates = [question.answer].concat(Array.isArray(question.accept) ? question.accept : []);
    for (var i = 0; i < candidates.length; i++) {
      if (normUser === normalizeShort(candidates[i])) return true;
    }
    var numUser = Number(normUser);
    var numTarget = Number(normalizeShort(question.answer));
    var tol = typeof question.tolerance === 'number' ? question.tolerance : 0;
    if (!Number.isNaN(numUser) && !Number.isNaN(numTarget) && tol > 0) {
      return Math.abs(numUser - numTarget) <= tol;
    }
    return false;
  }

  function scoreTrueFalse(userArr, statements) {
    var correctCount = 0;
    for (var i = 0; i < statements.length; i++) {
      if (userArr && userArr[i] === statements[i].answer) {
        correctCount++;
      }
    }
    var pointsMap = [0, 0.1, 0.25, 0.5, 1.0];
    return {
      correctCount: correctCount,
      total: statements.length,
      points: pointsMap[correctCount] || 0
    };
  }

  function validateBackupData(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { ok: false, error: 'Tệp sao lưu không phải đối tượng JSON hợp lệ.' };
    }
    if (!data.accounts || typeof data.accounts !== 'object' || Array.isArray(data.accounts)) {
      return { ok: false, error: 'Thiếu danh sách tài khoản (accounts).' };
    }
    var ids = Object.keys(data.accounts);
    if (ids.length === 0) {
      return { ok: false, error: 'Tệp sao lưu không có tài khoản nào.' };
    }
    for (var i = 0; i < ids.length; i++) {
      var acc = data.accounts[ids[i]];
      if (!acc || typeof acc !== 'object' || typeof acc.name !== 'string' || !acc.name.trim()) {
        return { ok: false, error: 'Thông tin tài khoản trong tệp bị lỗi.' };
      }
    }
    return { ok: true };
  }

  var ReviewGrade = {
    normalizeShort: normalizeShort,
    checkShortAnswer: checkShortAnswer,
    scoreTrueFalse: scoreTrueFalse,
    validateBackupData: validateBackupData
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ReviewGrade;
  }
  root.ReviewGrade = ReviewGrade;

  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return;
  }

  function createEmptyAccount(id, name) {
    return {
      id: id,
      name: name,
      createdAt: new Date().toISOString(),
      fontScale: 1,
      progress: {}
    };
  }

  function defaultState() {
    var acc = createEmptyAccount('acc_1', 'Học sinh 1');
    return {
      activeAccountId: acc.id,
      apiKey: '',
      aiModel: DEFAULT_MODEL,
      accounts: { acc_1: acc }
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        var init = defaultState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
        return init;
      }
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.accounts || !Object.keys(parsed.accounts).length) {
        var fallback = defaultState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback));
        return fallback;
      }
      if (!parsed.activeAccountId || !parsed.accounts[parsed.activeAccountId]) {
        parsed.activeAccountId = Object.keys(parsed.accounts)[0];
      }
      if (!parsed.aiModel || DEPRECATED_MODELS[parsed.aiModel]) parsed.aiModel = DEFAULT_MODEL;
      return parsed;
    } catch (e) {
      return defaultState();
    }
  }

  function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function ensureBucket(state, bucket) {
    var acc = state.accounts[state.activeAccountId];
    if (!acc.progress || typeof acc.progress !== 'object') acc.progress = {};
    if (!acc.progress[bucket]) {
      acc.progress[bucket] = { answers: {}, drafts: {}, mastered: {} };
    }
    var b = acc.progress[bucket];
    if (!b.answers) b.answers = {};
    if (!b.drafts) b.drafts = {};
    if (!b.mastered) b.mastered = {};
    return b;
  }

  var ReviewStore = {
    getState: loadState,

    getActiveAccount: function () {
      var st = loadState();
      return st.accounts[st.activeAccountId];
    },

    listAccounts: function () {
      var st = loadState();
      return Object.keys(st.accounts).map(function (k) { return st.accounts[k]; });
    },

    createAccount: function (name) {
      var clean = String(name || '').trim();
      if (!clean) return null;
      var st = loadState();
      var id = 'acc_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
      st.accounts[id] = createEmptyAccount(id, clean.slice(0, 40));
      st.activeAccountId = id;
      saveState(st);
      return st.accounts[id];
    },

    switchAccount: function (id) {
      var st = loadState();
      if (!st.accounts[id]) return false;
      st.activeAccountId = id;
      saveState(st);
      return true;
    },

    renameAccount: function (id, newName) {
      var clean = String(newName || '').trim();
      if (!clean) return false;
      var st = loadState();
      if (!st.accounts[id]) return false;
      st.accounts[id].name = clean.slice(0, 40);
      saveState(st);
      return true;
    },

    deleteAccount: function (id) {
      var st = loadState();
      var keys = Object.keys(st.accounts);
      if (keys.length <= 1 || !st.accounts[id]) return false;
      delete st.accounts[id];
      if (st.activeAccountId === id) {
        st.activeAccountId = Object.keys(st.accounts)[0];
      }
      saveState(st);
      return true;
    },

    getFontScale: function () {
      var acc = this.getActiveAccount();
      var sc = Number(acc.fontScale || 1);
      return Math.min(1.4, Math.max(0.85, sc));
    },

    setFontScale: function (scale) {
      var clamped = Math.round(Math.min(1.4, Math.max(0.85, scale)) * 100) / 100;
      var st = loadState();
      st.accounts[st.activeAccountId].fontScale = clamped;
      saveState(st);
      return clamped;
    },

    getBucket: function (bucket) {
      var st = loadState();
      return ensureBucket(st, bucket);
    },

    saveAnswer: function (bucket, qId, record) {
      var st = loadState();
      var b = ensureBucket(st, bucket);
      b.answers[qId] = record;
      saveState(st);
    },

    clearAnswers: function (bucket, qIds) {
      var st = loadState();
      var b = ensureBucket(st, bucket);
      if (Array.isArray(qIds)) {
        for (var i = 0; i < qIds.length; i++) delete b.answers[qIds[i]];
      } else {
        b.answers = {};
      }
      saveState(st);
    },

    saveDraft: function (bucket, qId, text) {
      var st = loadState();
      var b = ensureBucket(st, bucket);
      b.drafts[qId] = String(text || '');
      saveState(st);
    },

    setMastered: function (bucket, qId, value) {
      var st = loadState();
      var b = ensureBucket(st, bucket);
      if (value) b.mastered[qId] = true;
      else delete b.mastered[qId];
      saveState(st);
    },

    getApiKey: function () {
      return loadState().apiKey || '';
    },

    setApiKey: function (key) {
      var st = loadState();
      st.apiKey = String(key || '').trim();
      saveState(st);
    },

    getAiModel: function () {
      var m = loadState().aiModel;
      return (!m || DEPRECATED_MODELS[m]) ? DEFAULT_MODEL : m;
    },

    setAiModel: function (model) {
      var st = loadState();
      st.aiModel = String(model || DEFAULT_MODEL).trim() || DEFAULT_MODEL;
      saveState(st);
    },

    consumeUrlApiKey: function () {
      try {
        var url = new URL(window.location.href);
        var key = url.searchParams.get('k');
        if (key && key.trim()) {
          this.setApiKey(key.trim());
          url.searchParams.delete('k');
          var clean = url.pathname + (url.search ? url.search : '') + (url.hash ? url.hash : '');
          window.history.replaceState(null, '', clean);
          return true;
        }
      } catch (e) {
        return false;
      }
      return false;
    },

    exportBackup: function () {
      var st = loadState();
      return JSON.stringify({
        app: 'ReviewWeb',
        version: 1,
        exportedAt: new Date().toISOString(),
        activeAccountId: st.activeAccountId,
        aiModel: st.aiModel,
        accounts: st.accounts
      }, null, 2);
    },

    importBackup: function (jsonText) {
      var parsed;
      try {
        parsed = JSON.parse(jsonText);
      } catch (e) {
        return { ok: false, error: 'Không thể đọc tệp JSON. Hãy kiểm tra đúng định dạng.' };
      }
      var check = validateBackupData(parsed);
      if (!check.ok) return check;
      var current = loadState();
      var next = {
        activeAccountId: parsed.accounts[parsed.activeAccountId]
          ? parsed.activeAccountId
          : Object.keys(parsed.accounts)[0],
        apiKey: current.apiKey || '',
        aiModel: parsed.aiModel || current.aiModel || DEFAULT_MODEL,
        accounts: parsed.accounts
      };
      saveState(next);
      return { ok: true, count: Object.keys(next.accounts).length };
    }
  };

  root.ReviewStore = ReviewStore;
})(typeof window !== 'undefined' ? window : globalThis);

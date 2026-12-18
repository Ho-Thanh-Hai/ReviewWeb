import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const webDir = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const Grade = require(path.join(webDir, 'shared', 'storage.js'));

const errors = [];
const seenIds = new Set();

function checkTable(tbl, ctx) {
  assert.ok(Array.isArray(tbl.headers) && tbl.headers.length > 0, `${ctx}: table headers missing`);
  assert.ok(Array.isArray(tbl.rows) && tbl.rows.length > 0, `${ctx}: table rows missing`);
  tbl.rows.forEach((row, idx) => {
    assert.equal(row.length, tbl.headers.length, `${ctx}: row ${idx} col count ${row.length} != headers ${tbl.headers.length}`);
  });
}

function validateQuestion(q, fileLabel) {
  const ctx = `${fileLabel}:${q.id}`;
  assert.ok(q.id && typeof q.id === 'string', `${ctx}: missing id`);
  assert.ok(!seenIds.has(q.id), `${ctx}: duplicate id ${q.id}`);
  seenIds.add(q.id);
  assert.ok(q.prompt && typeof q.prompt === 'string', `${ctx}: missing prompt`);
  if (q.table) checkTable(q.table, ctx);

  if (q.type === 'mcq') {
    assert.ok(Array.isArray(q.options) && q.options.length === 4, `${ctx}: mcq must have 4 options`);
    q.options.forEach((o, i) => assert.ok(typeof o === 'string' && o.trim(), `${ctx}: empty option ${i}`));
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3, `${ctx}: invalid mcq answer ${q.answer}`);
  } else if (q.type === 'tf') {
    assert.ok(Array.isArray(q.statements) && q.statements.length === 4, `${ctx}: tf must have 4 statements`);
    q.statements.forEach((s, i) => {
      assert.ok(typeof s.text === 'string' && s.text.trim(), `${ctx}: tf stmt ${i} empty`);
      assert.equal(typeof s.answer, 'boolean', `${ctx}: tf stmt ${i} answer must be boolean`);
    });
  } else if (q.type === 'short') {
    assert.ok(q.answer !== undefined && String(q.answer).trim() !== '', `${ctx}: short answer missing`);
  } else {
    errors.push(`${ctx}: unknown type ${q.type}`);
  }
}

function validateEssay(e, fileLabel) {
  const ctx = `${fileLabel}:${e.id}`;
  assert.ok(e.id && typeof e.id === 'string', `${ctx}: missing id`);
  assert.ok(!seenIds.has(e.id), `${ctx}: duplicate id ${e.id}`);
  seenIds.add(e.id);
  assert.ok(e.prompt && typeof e.prompt === 'string', `${ctx}: missing prompt`);
  assert.ok(Array.isArray(e.answerOutline) && e.answerOutline.length > 0, `${ctx}: missing answerOutline`);
  if (e.table) checkTable(e.table, ctx);
}

// 1. Validate JSON files
const chemHk1 = JSON.parse(fs.readFileSync(path.join(webDir, 'Chemistry', 'data', 'hk1.json'), 'utf8'));
assert.equal(chemHk1.chapters.length, 5, 'Chemistry HK1 must have 5 chapters');
chemHk1.questions.forEach((q) => validateQuestion(q, 'chem_hk1'));

const chemHk2 = JSON.parse(fs.readFileSync(path.join(webDir, 'Chemistry', 'data', 'hk2.json'), 'utf8'));
assert.equal(chemHk2.chapters.length, 3, 'Chemistry HK2 must have 3 chapters');
chemHk2.questions.forEach((q) => validateQuestion(q, 'chem_hk2'));

const geoHk1 = JSON.parse(fs.readFileSync(path.join(webDir, 'Geography', 'data', 'hk1.json'), 'utf8'));
assert.equal(geoHk1.lessons.length, 15, 'Geography HK1 must have 15 lessons');
geoHk1.questions.forEach((q) => validateQuestion(q, 'geo_hk1'));
geoHk1.essays.forEach((e) => validateEssay(e, 'geo_hk1_essay'));

const geoHsg = JSON.parse(fs.readFileSync(path.join(webDir, 'Geography', 'data', 'hsg.json'), 'utf8'));
geoHsg.theoryQuestions.forEach((e) => validateEssay(e, 'geo_hsg_theory'));
geoHsg.tableQuestions.forEach((e) => validateEssay(e, 'geo_hsg_table'));

// 2. Scan all source files for hardcoded API keys or root-relative paths
function walk(dir) {
  let res = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.git')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) res = res.concat(walk(full));
    else if (/\.(html|css|js|mjs|json)$/i.test(entry.name)) res.push(full);
  }
  return res;
}

const files = walk(webDir);
for (const file of files) {
  const txt = fs.readFileSync(file, 'utf8');
  const rel = path.relative(webDir, file);
  assert.ok(!/AIza[0-9A-Za-z_-]{25,}/.test(txt), `Hardcoded Google API key found in ${rel}`);
  if (!rel.endsWith('validate.mjs')) {
    assert.ok(!/apiKey\s*:\s*['"][^'"]+['"]/.test(txt), `Non-empty apiKey literal in ${rel}`);
    assert.ok(!/(href|src)=["']\/(?!\/)/.test(txt), `Absolute root path in ${rel}`);
    assert.ok(!/fetch\(\s*['"]\//.test(txt), `Absolute fetch path in ${rel}`);
  }
}

// 3. Unit tests for grading & backup validation
assert.equal(Grade.normalizeShort(' 12,5 '), '12.5');
assert.equal(Grade.checkShortAnswer('12,5', { answer: '12.5' }), true);
assert.equal(Grade.checkShortAnswer('178,89', { answer: '178.9', tolerance: 0.1 }), true);
assert.equal(Grade.checkShortAnswer('170', { answer: '178.9', tolerance: 0.1 }), false);

const stmts = [{ answer: true }, { answer: false }, { answer: true }, { answer: false }];
assert.deepEqual(Grade.scoreTrueFalse([true, false, true, false], stmts), { correctCount: 4, total: 4, points: 1.0 });
assert.deepEqual(Grade.scoreTrueFalse([true, false, true, true], stmts), { correctCount: 3, total: 4, points: 0.5 });
assert.deepEqual(Grade.scoreTrueFalse([true, false, false, true], stmts), { correctCount: 2, total: 4, points: 0.25 });
assert.deepEqual(Grade.scoreTrueFalse([true, true, false, true], stmts), { correctCount: 1, total: 4, points: 0.1 });

assert.equal(Grade.validateBackupData({ accounts: { a1: { name: 'Mai' } } }).ok, true);
assert.equal(Grade.validateBackupData({ accounts: {} }).ok, false);
assert.equal(Grade.validateBackupData('bad').ok, false);

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log(`PASS: ${seenIds.size} items validated across 4 JSON files (${chemHk1.questions.length} Chem HK1, ${chemHk2.questions.length} Chem HK2, ${geoHk1.questions.length} Geo quiz, ${geoHk1.essays.length} Geo essays, ${geoHsg.theoryQuestions.length + geoHsg.tableQuestions.length} HSG).`);
console.log(`PASS: ${files.length} files scanned — 0 hardcoded API keys, 0 root-absolute paths, all unit assertions passed.`);

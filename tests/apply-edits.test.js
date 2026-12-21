'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { run } = require('../tools/apply-edits');

function tree(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'edits-'));
  for (const [rel, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), content);
  }
  return root;
}
function patch(root, id, message, edits, texts) {
  const dir = path.join(root, 'patches', id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({ message, edits }));
  for (const [name, text] of Object.entries(texts)) fs.writeFileSync(path.join(dir, name), text);
}
const read = (root, rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('applies an exact edit, keeps special characters, archives the patch and writes the message', () => {
  const root = tree({ 'assets/js/app.js': 'AAA function f(){return "$&";} BBB' });
  patch(root, '001', 'app: demo', [{ file: 'assets/js/app.js', old: 'o.txt', new: 'n.txt' }], { 'o.txt': 'function f(){return "$&";}\n', 'n.txt': 'function f(){return "$1 $& done";}\n' });
  const messageFile = path.join(root, 'msg.txt');
  const result = run({ root, messageFile });
  assert.deepEqual(result.applied, ['001']);
  assert.equal(read(root, 'assets/js/app.js'), 'AAA function f(){return "$1 $& done";} BBB');
  assert.ok(fs.existsSync(path.join(root, 'patches', 'applied', '001', 'manifest.json')));
  assert.ok(!fs.existsSync(path.join(root, 'patches', '001')));
  assert.equal(read(root, 'msg.txt'), 'app: demo\n');
});

test('fails and changes nothing when the old text is missing', () => {
  const root = tree({ 'assets/js/app.js': 'AAA' });
  patch(root, '001', 'm', [{ file: 'assets/js/app.js', old: 'o.txt', new: 'n.txt' }], { 'o.txt': 'ZZZ', 'n.txt': 'Y' });
  assert.throws(() => run({ root }), /found 0/);
  assert.equal(read(root, 'assets/js/app.js'), 'AAA');
  assert.ok(fs.existsSync(path.join(root, 'patches', '001')));
});

test('fails when the old text is ambiguous', () => {
  const root = tree({ 'assets/js/app.js': 'AAA AAA' });
  patch(root, '001', 'm', [{ file: 'assets/js/app.js', old: 'o.txt', new: 'n.txt' }], { 'o.txt': 'AAA', 'n.txt': 'Y' });
  assert.throws(() => run({ root }), /found 2/);
});

test('refuses files outside the allowed areas', () => {
  for (const file of ['.github/workflows/tests.yml', 'package.json', '../escape.js', 'assets/js/../../package.json']) {
    const root = tree({ 'package.json': '{}', '.github/workflows/tests.yml': 'x' });
    patch(root, '001', 'm', [{ file, old: 'o.txt', new: 'n.txt' }], { 'o.txt': 'x', 'n.txt': 'y' });
    assert.throws(() => run({ root }), /not allowed/, file);
  }
});

test('allows exact edits to the standalone headset tester', () => {
  const root = tree({ 'headset-tester.html': 'OLD' });
  patch(root, '001', 'tester: safe edit', [{ file: 'headset-tester.html', old: 'o.txt', new: 'n.txt' }], { 'o.txt': 'OLD', 'n.txt': 'NEW' });
  run({ root });
  assert.equal(read(root, 'headset-tester.html'), 'NEW');
});

test('is all-or-nothing: a failing second edit leaves the first unwritten', () => {
  const root = tree({ 'assets/js/a.js': 'ONE', 'assets/js/b.js': 'TWO' });
  patch(root, '001', 'm', [{ file: 'assets/js/a.js', old: 'o1.txt', new: 'n1.txt' }, { file: 'assets/js/b.js', old: 'o2.txt', new: 'n2.txt' }], { 'o1.txt': 'ONE', 'n1.txt': '1', 'o2.txt': 'MISSING', 'n2.txt': '2' });
  assert.throws(() => run({ root }), /found 0/);
  assert.equal(read(root, 'assets/js/a.js'), 'ONE');
});

test('applies several patches in order, a later one may build on an earlier one', () => {
  const root = tree({ 'assets/js/a.js': 'ONE' });
  patch(root, '001', 'first', [{ file: 'assets/js/a.js', old: 'o.txt', new: 'n.txt' }], { 'o.txt': 'ONE', 'n.txt': 'TWO' });
  patch(root, '002', 'second', [{ file: 'assets/js/a.js', old: 'o.txt', new: 'n.txt' }], { 'o.txt': 'TWO', 'n.txt': 'THREE' });
  const messageFile = path.join(root, 'msg.txt');
  run({ root, messageFile });
  assert.equal(read(root, 'assets/js/a.js'), 'THREE');
  assert.equal(read(root, 'msg.txt'), 'first\n\nsecond\n');
});

test('does nothing when there are no pending patches', () => {
  const root = tree({ 'assets/js/a.js': 'ONE' });
  assert.deepEqual(run({ root }).applied, []);
});

'use strict';
// Applies exact-string edits described by patches/<id>/manifest.json, so large one-line files
// (app.js) can be changed without anyone retyping the whole file.
//
// patches/<id>/manifest.json: { "message": "commit message", "edits": [ { "file": "assets/js/app.js", "old": "old-1.txt", "new": "new-1.txt" } ] }
// old-1.txt / new-1.txt hold the exact text (one trailing newline is ignored). `old` must occur EXACTLY once.
// Edits are applied in order, all in memory; nothing is written unless every edit succeeds.
const fs = require('node:fs');
const path = require('node:path');

const ALLOWED = [/^assets\\/js\\/.+\\.js$/, /^assets\\/css\\/.+\\.css$/, /^index\\.html$/, /^headset-tester\\.html$/, /^tests\\/.+/];
const stripOne = (s) => (s.endsWith('\n') ? s.slice(0, -1) : s);

function countOccurrences(text, needle) {
  let n = 0;
  let i = 0;
  while ((i = text.indexOf(needle, i)) !== -1) { n++; i += needle.length; }
  return n;
}


function planManifest(root, dir, files) {
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  if (!manifest.message || !Array.isArray(manifest.edits) || !manifest.edits.length) {
    throw new Error(path.basename(dir) + ': manifest needs "message" and a non-empty "edits" list');
  }

  manifest.edits.forEach((edit, index) => {
    const label = path.basename(dir) + ' edit #' + (index + 1) + ' (' + edit.file + ')';
    if (typeof edit.file !== 'string' || edit.file.includes('..') || !ALLOWED.some((re) => re.test(edit.file))) throw new Error(label + ': file not allowed');
    if (!files.has(edit.file)) {
      const abs = path.join(root, edit.file);
      if (!fs.existsSync(abs)) throw new Error(label + ': file does not exist');
      files.set(edit.file, fs.readFileSync(abs, 'utf8'));
    }

    const oldText = stripOne(fs.readFileSync(path.join(dir, edit.old), 'utf8'));
    const newText = stripOne(fs.readFileSync(path.join(dir, edit.new), 'utf8'));
    if (!oldText) throw new Error(label + ': "old" text is empty');
    const content = files.get(edit.file);
    const n = countOccurrences(content, oldText);
    if (n !== 1) throw new Error(label + ': expected the old text exactly once, found ' + n);
    const at = content.indexOf(oldText);
    files.set(edit.file, content.slice(0, at) + newText + content.slice(at + oldText.length));
  });

  return manifest.message;
}


function run({ root = path.resolve(__dirname, '..'), messageFile } = {}) {
  const patchesDir = path.join(root, 'patches');
  if (!fs.existsSync(patchesDir)) return { applied: [], changed: [] };
  const ids = fs.readdirSync(patchesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== 'applied' && fs.existsSync(path.join(patchesDir, d.name, 'manifest.json')))
    .map((d) => d.name)
    .sort();
  const files = new Map();
  const messages = ids.map((id) => planManifest(root, path.join(patchesDir, id), files));
  for (const [rel, content] of files) fs.writeFileSync(path.join(root, rel), content);
  if (ids.length) fs.mkdirSync(path.join(patchesDir, 'applied'), { recursive: true });
  for (const id of ids) fs.renameSync(path.join(patchesDir, id), path.join(patchesDir, 'applied', id));
  if (messageFile && messages.length) fs.writeFileSync(messageFile, messages.join('\n\n') + '\n');
  return { applied: ids, changed: [...files.keys()] };
}


module.exports = { run };


if (require.main === module) {
  try {
    const r = run({ messageFile: process.argv[2] });
    console.log(r.applied.length ? 'Applied: ' + r.applied.join(', ') : 'No pending patches.');
  } catch (e) {
    console.error('PATCH FAILED: ' + e.message);
    process.exit(1);
  }
}

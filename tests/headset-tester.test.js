'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const page = fs.readFileSync(path.join(__dirname, '..', 'headset-tester.html'), 'utf8');

test('headset tester is standalone and uses browser media input APIs', () => {
  assert.match(page, /addEventListener\('keydown'/);
  assert.match(page, /navigator\.mediaSession/);
  assert.match(page, /AudioVolumeUp/);
  assert.match(page, /AudioVolumeDown/);
  assert.match(page, /MediaPlayPause/);
  assert.match(page, /Start listening/);
  assert.match(page, /No browser event received/);
  assert.doesNotMatch(page, /<script[^>]+src=/i);
  assert.doesNotMatch(page, /shinka-ai|indexedDB|fetch\s*\(/i);
});

test('headset tester can stop listening and unregister media handlers', () => {
  assert.match(page, /removeEventListener\('keydown'/);
  assert.match(page, /setActionHandler\(action,\s*null\)/);
  assert.match(page, /audioContext\.close\(\)/);
});

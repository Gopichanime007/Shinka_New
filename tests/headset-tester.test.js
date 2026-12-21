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

test('WebHID access is opt-in, local-only, and cleaned up when listening stops', () => {
  assert.match(page, /navigator\.hid\.requestDevice\(\{filters:\[\]\}\)/);
  assert.match(page, /Connect USB HID headset/);
  assert.match(page, /removeEventListener\('inputreport'/);
  assert.match(page, /await disconnectHid\(\)/);
  assert.match(page, /show-hid-bytes/);
  assert.match(page, /payload hidden/);
  assert.doesNotMatch(page, /navigator\.hid\.getDevices\(/);
  assert.doesNotMatch(page, /localStorage|sessionStorage|indexedDB|fetch\s*\(/i);
});

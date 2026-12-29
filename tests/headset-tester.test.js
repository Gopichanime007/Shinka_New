'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const page = fs.readFileSync(path.join(__dirname, '..', 'headset-tester.html'), 'utf8');
const script = fs.readFileSync(path.join(__dirname, '..', 'assets', 'js', 'headset-tester.js'), 'utf8');
const source = page + '\n' + script;

test('headset tester is standalone and uses browser media input APIs', () => {
  assert.match(script, /addEventListener\('keydown'/);
  assert.match(script, /navigator\.mediaSession/);
  assert.match(script, /AudioVolumeUp/);
  assert.match(script, /AudioVolumeDown/);
  assert.match(script, /MediaPlayPause/);
  assert.match(page, /Start listening/);
  assert.match(script, /No browser event received/);
  assert.match(page, /<script\s+src=["']assets\/js\/headset-tester\.js["']><\/script>/i);
  assert.doesNotMatch(page, /<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/i);
  assert.doesNotMatch(source, /shinka-ai|indexedDB|fetch\s*\(/i);
});

test('headset tester can stop listening and unregister media handlers', () => {
  assert.match(script, /removeEventListener\('keydown'/);
  assert.match(script, /setActionHandler\(action,\s*null\)/);
  assert.match(script, /audioContext\.close\(\)/);
});

test('WebHID access is opt-in, local-only, and cleaned up when listening stops', () => {
  assert.match(script, /navigator\.hid\.requestDevice\(\{filters:\[\]\}\)/);
  assert.match(page, /Connect USB HID headset/);
  assert.match(script, /removeEventListener\('inputreport'/);
  assert.match(script, /await disconnectHid\(\)/);
  assert.match(page, /show-hid-bytes/);
  assert.match(script, /payload hidden/);
  assert.doesNotMatch(script, /navigator\.hid\.getDevices\(/);
  assert.doesNotMatch(source, /localStorage|sessionStorage|indexedDB|fetch\s*\(/i);
});

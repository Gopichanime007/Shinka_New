'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { isLong } = require('../assets/js/shinka-panel.js');

test('short answers are not collapsed', () => {
  assert.equal(isLong('Short answer.'), false);
  assert.equal(isLong('a\nb\nc'), false);
});

test('long answers are collapsed by length or by number of lines', () => {
  assert.equal(isLong('x'.repeat(701)), true);
  assert.equal(isLong('x'.repeat(700)), false);
  assert.equal(isLong(Array.from({ length: 11 }, () => 'line').join('\n')), true);
  assert.equal(isLong(Array.from({ length: 10 }, () => 'line').join('\n')), false);
});

test('empty input is handled', () => {
  assert.equal(isLong(''), false);
  assert.equal(isLong(null), false);
  assert.equal(isLong(undefined), false);
});

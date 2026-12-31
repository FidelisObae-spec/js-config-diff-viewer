import test from 'node:test';
import assert from 'node:assert/strict';
import { splitLines, diffConfigs, summarizeDiff, MAX_LINES } from '../src/diff.js';

test('splitLines handles empty text, CRLF and a trailing newline', () => {
  assert.deepEqual(splitLines(''), []);
  assert.deepEqual(splitLines('a\r\nb\r\n'), ['a', 'b']);
  assert.deepEqual(splitLines('a\n\nb'), ['a', '', 'b']);
});

test('identical configs produce only equal ops', () => {
  const cfg = 'hostname core-sw1\nvlan 10\n name USERS\n';
  const { ops, summary } = diffConfigs(cfg, cfg);
  assert.equal(ops.length, 3);
  assert.ok(ops.every((op) => op.type === 'equal'));
  assert.deepEqual(summary, { added: 0, removed: 0, unchanged: 3, total: 3 });
});

test('a changed line is one removal plus one addition, with line numbers', () => {
  const before = 'hostname core-sw1\nip route 10.0.0.0 255.0.0.0 192.168.1.1\nvlan 10';
  const after = 'hostname core-sw1\nip route 10.0.0.0 255.0.0.0 192.168.1.254\nvlan 10';
  const { ops, summary } = diffConfigs(before, after);
  assert.deepEqual(summary, { added: 1, removed: 1, unchanged: 2, total: 4 });
  const removed = ops.find((op) => op.type === 'remove');
  const added = ops.find((op) => op.type === 'add');
  assert.equal(removed.oldLine, 2);
  assert.equal(removed.newLine, null);
  assert.match(removed.text, /192\.168\.1\.1$/);
  assert.equal(added.newLine, 2);
  assert.equal(added.oldLine, null);
  assert.match(added.text, /192\.168\.1\.254$/);
});

test('insertions and deletions keep surrounding context equal', () => {
  const { ops, summary } = diffConfigs('a\nb\nc', 'a\nx\nb\nc\nd');
  assert.deepEqual(summary, { added: 2, removed: 0, unchanged: 3, total: 5 });
  assert.deepEqual(ops.map((op) => op.type), ['equal', 'add', 'equal', 'equal', 'add']);
});

test('empty old config means everything is added; empty new means everything is removed', () => {
  assert.deepEqual(diffConfigs('', 'x\ny').summary, { added: 2, removed: 0, unchanged: 0, total: 2 });
  assert.deepEqual(diffConfigs('x\ny', '').summary, { added: 0, removed: 2, unchanged: 0, total: 2 });
});

test('summarizeDiff counts a hand-built op list', () => {
  const ops = [
    { type: 'equal', text: 'a', oldLine: 1, newLine: 1 },
    { type: 'add', text: 'b', oldLine: null, newLine: 2 },
    { type: 'remove', text: 'c', oldLine: 2, newLine: null },
  ];
  assert.deepEqual(summarizeDiff(ops), { added: 1, removed: 1, unchanged: 1, total: 3 });
});

test('oversized configs are refused instead of freezing the page', () => {
  const big = 'x\n'.repeat(MAX_LINES + 1);
  assert.throws(() => diffConfigs(big, ''), RangeError);
});

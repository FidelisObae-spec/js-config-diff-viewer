// Line-based diff for network device configs.
// Pure logic only — no DOM access — so it can be unit-tested with plain Node.

export const MAX_LINES = 5000;

export function splitLines(text) {
  if (typeof text !== 'string') {
    throw new TypeError('splitLines expects a string');
  }
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (normalized === '') return [];
  const lines = normalized.split('\n');
  // A single trailing newline terminates the last line; it is not an extra blank line.
  if (lines[lines.length - 1] === '') lines.pop();
  return lines;
}

function lcsTable(a, b) {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const table = Array.from({ length: rows }, () => new Array(cols).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i][j] = a[i] === b[j]
        ? table[i + 1][j + 1] + 1
        : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  return table;
}

export function diffLines(oldText, newText) {
  const a = splitLines(oldText);
  const b = splitLines(newText);
  if (a.length > MAX_LINES || b.length > MAX_LINES) {
    throw new RangeError(`Config is too large to diff in the browser (limit ${MAX_LINES} lines per side)`);
  }
  const table = lcsTable(a, b);
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      ops.push({ type: 'equal', text: a[i], oldLine: i + 1, newLine: j + 1 });
      i++; j++;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      ops.push({ type: 'remove', text: a[i], oldLine: i + 1, newLine: null });
      i++;
    } else {
      ops.push({ type: 'add', text: b[j], oldLine: null, newLine: j + 1 });
      j++;
    }
  }
  while (i < a.length) {
    ops.push({ type: 'remove', text: a[i], oldLine: i + 1, newLine: null });
    i++;
  }
  while (j < b.length) {
    ops.push({ type: 'add', text: b[j], oldLine: null, newLine: j + 1 });
    j++;
  }
  return ops;
}

export function summarizeDiff(ops) {
  const summary = { added: 0, removed: 0, unchanged: 0, total: ops.length };
  for (const op of ops) {
    if (op.type === 'add') summary.added++;
    else if (op.type === 'remove') summary.removed++;
    else summary.unchanged++;
  }
  return summary;
}

export function diffConfigs(oldText, newText) {
  const ops = diffLines(oldText, newText);
  return { ops, summary: summarizeDiff(ops) };
}

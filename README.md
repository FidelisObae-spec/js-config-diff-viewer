# js-config-diff-viewer

**Offline config diff viewer — plain JavaScript, no dependencies, no framework**

Paste an old and a new network device config side by side and see exactly what changed: added lines highlighted green, removed lines red, unchanged lines plain, with old/new line numbers and a `+added / −removed / unchanged` summary. Diffing happens locally as you type — nothing is uploaded, and the diff logic has no DOM access so it is unit-tested directly.

This is the browser companion to the review-first idea behind the Python tools in this profile: look at the change before anything touches a device.

## Run

Serve the folder over local HTTP (browsers block ES modules loaded from `file://`):

```bash
python3 -m http.server 8000
# then open http://localhost:8000 in your browser
```

No `npm install` is needed — there are zero dependencies. Node 18+ is only required to run the tests (and to serve via `npx` if you prefer, e.g. `npx serve .`).

In the page you can:

- **Load sample configs** — a synthetic before/after `core-sw1` config (changed description, added VLAN 30, changed default route, added NTP line)
- **Swap old / new** — reverse the direction of the diff
- **Clear both** — empty both panes
- **Diff now** — re-run manually (diffing also runs automatically as you type)

## Test

```bash
npm test
```

Uses Node's built-in test runner (`node:test`) — no test framework to install. Tests cover line splitting (CRLF, trailing newlines), identical configs, changed/inserted/deleted lines with correct line numbers, empty inputs, summary counting, and the oversize-input guard.

## How it works

`src/diff.js` splits both configs into lines and computes their longest common subsequence (LCS) with dynamic programming, then walks the table emitting `equal`, `remove` and `add` operations. `src/main.js` renders those operations as table rows. Because the logic is a pure function of two strings, the same code the browser runs is what the tests exercise.

## Limitations

- Line-based only: a changed line shows as one removal plus one addition. It does not parse Cisco/IOS or other vendor syntax, and indentation or whitespace differences count as changes.
- Each side is capped at 5,000 lines so a paste mistake cannot freeze the tab; larger configs need a purpose-built diff tool.
- There is no file upload or device connection by design — paste is the whole input surface.

## License

MIT — see `LICENSE`.

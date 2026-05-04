# Exit Memos Frontend

Static frontend for Exit Memos, built from the eight generated editorial section images.

## Local Run

```powershell
$py = 'C:\Users\jerem\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe'
& $py -m http.server 4173
```

Open `http://127.0.0.1:4173/`.

## Validation

```powershell
$py = 'C:\Users\jerem\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe'
& $py scripts\validate_site.py

$node = 'C:\Users\jerem\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
& $node scripts\e2e-cdp.mjs
```

The browser test starts a local server, opens the page in headless Chrome, verifies core DOM/UI requirements, simulates pin placement, checks horizontal overflow, and writes a screenshot to `artifacts/e2e-home.png`.

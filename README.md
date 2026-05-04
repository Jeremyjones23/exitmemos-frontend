# Exit Memos Frontend

Static frontend for Exit Memos, built from the eight generated editorial section images.

The first essay surface is `memo-01-the-lesson.html`, an editorial landing page for [Exit Memos 01: The Lesson](https://substack.com/home/post/p-179783398). It summarizes and routes to the source instead of mirroring the full Substack body.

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

The browser test starts a local server, opens the page in headless Chrome, verifies core DOM/UI requirements, simulates desktop pin placement, checks horizontal overflow, and runs a viewport matrix across desktop, laptop, tablet, and mobile sizes from `1920x1080` down to `320x568`. Screenshots are written to `artifacts/e2e-*.png`.

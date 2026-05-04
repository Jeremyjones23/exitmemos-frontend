import { spawn } from "node:child_process";
import { mkdir, writeFile, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const pythonPath = process.env.PYTHON_PATH || "C:\\Users\\jerem\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\python\\python.exe";
const chromePath = process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = Number(process.env.PORT || 4173);
const debugPort = Number(process.env.DEBUG_PORT || 9323);
const artifacts = join(root, "artifacts");
const userDataDir = join(root, "artifacts", "chrome-profile");

function delay(ms) {
  return new Promise((resolveDelay) => setTimeout(resolveDelay, ms));
}

async function waitForJson(url, attempts = 80) {
  for (let index = 0; index < attempts; index += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return await response.json();
    } catch (_) {
      // Retry while Chrome/server starts.
    }
    await delay(250);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function createCdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();

  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve: resolvePending, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolvePending(message.result);
    }
  });

  return new Promise((resolveSocket, rejectSocket) => {
    ws.addEventListener("open", () => {
      resolveSocket({
        send(method, params = {}) {
          id += 1;
          const requestId = id;
          ws.send(JSON.stringify({ id: requestId, method, params }));
          return new Promise((resolvePending, reject) => {
            pending.set(requestId, { resolve: resolvePending, reject });
          });
        },
        close() {
          ws.close();
        },
      });
    });
    ws.addEventListener("error", rejectSocket);
  });
}

async function evaluate(cdp, expression) {
  const result = await cdp.send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text || "Runtime evaluation failed");
  }
  return result.result.value;
}

const viewports = [
  { name: "desktop-1440", width: 1440, height: 1000, mobile: false, pin: true },
  { name: "laptop-1366", width: 1366, height: 768, mobile: false, pin: true },
  { name: "desktop-1920", width: 1920, height: 1080, mobile: false, pin: true },
  { name: "tablet-portrait", width: 768, height: 1024, mobile: true, pin: false },
  { name: "tablet-landscape", width: 1024, height: 768, mobile: true, pin: false },
  { name: "mobile-430", width: 430, height: 932, mobile: true, pin: false },
  { name: "mobile-390", width: 390, height: 844, mobile: true, pin: false },
  { name: "mobile-360", width: 360, height: 740, mobile: true, pin: false },
  { name: "mobile-320", width: 320, height: 568, mobile: true, pin: false },
];

async function checkViewport(cdp, viewport, index) {
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: viewport.width,
    height: viewport.height,
    deviceScaleFactor: viewport.mobile ? 2 : 1,
    mobile: viewport.mobile,
  });
  await cdp.send("Emulation.setTouchEmulationEnabled", viewport.mobile
    ? { enabled: true, maxTouchPoints: 5 }
    : { enabled: false });
  await cdp.send("Page.navigate", {
    url: `http://127.0.0.1:${port}/?viewport=${viewport.name}&run=${Date.now()}#top`,
  });
  await delay(1000);
  await evaluate(cdp, "history.scrollRestoration = 'manual'; window.scrollTo(0, 0); true");
  await delay(250);

  const sectionCount = await evaluate(cdp, "document.querySelectorAll('[data-section]').length");
  if (sectionCount !== 9) throw new Error(`${viewport.name}: expected 9 sections, got ${sectionCount}`);

  const imageStatus = await evaluate(cdp, "[...document.images].map(img => ({src: img.currentSrc || img.src, complete: img.complete, width: img.naturalWidth}))");
  const broken = imageStatus.filter((img) => !img.complete || img.width < 10);
  if (broken.length) throw new Error(`${viewport.name}: broken images: ${JSON.stringify(broken)}`);

  const overflow = await evaluate(cdp, "document.documentElement.scrollWidth - window.innerWidth");
  if (overflow > 2) throw new Error(`${viewport.name}: horizontal overflow detected: ${overflow}px`);

  const navFits = await evaluate(cdp, `
    (() => {
      const rect = document.querySelector('.site-nav').getBoundingClientRect();
      return rect.left >= -2 && rect.right <= window.innerWidth + 2;
    })()
  `);
  if (!navFits) throw new Error(`${viewport.name}: navigation extends outside viewport`);

  const h1Lines = await evaluate(cdp, `
    (() => {
      const h1 = document.querySelector('.hero h1');
      const rect = h1.getBoundingClientRect();
      const lineHeight = parseFloat(getComputedStyle(h1).lineHeight);
      return Math.round((rect.height / lineHeight) * 10) / 10;
    })()
  `);
  const maxLines = viewport.width <= 390 ? 3.2 : 2.8;
  if (h1Lines > maxLines) throw new Error(`${viewport.name}: hero headline wraps to ${h1Lines} lines`);

  const ctaFits = await evaluate(cdp, `
    [...document.querySelectorAll('.button, input')].every((node) => {
      const rect = node.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return true;
      return rect.left >= -2 && rect.right <= window.innerWidth + 2;
    })
  `);
  if (!ctaFits) throw new Error(`${viewport.name}: a button or input extends outside viewport`);

  const cursorReady = await evaluate(cdp, "document.documentElement.classList.contains('pin-cursor-enabled')");
  if (viewport.pin && !cursorReady) throw new Error(`${viewport.name}: pin cursor was not enabled`);
  if (!viewport.pin && cursorReady) throw new Error(`${viewport.name}: pin cursor should be disabled`);

  if (index === 0) {
    await evaluate(cdp, `
      window.dispatchEvent(new PointerEvent('pointermove', {clientX: 640, clientY: 420, pointerType: 'mouse', bubbles: true}));
      document.body.dispatchEvent(new MouseEvent('click', {clientX: 640, clientY: 420, bubbles: true}));
      document.body.dispatchEvent(new MouseEvent('click', {clientX: 900, clientY: 520, bubbles: true}));
      true;
    `);
    await delay(250);

    const pinCount = await evaluate(cdp, "document.querySelectorAll('.placed-pin').length");
    if (pinCount < 2) throw new Error(`${viewport.name}: expected placed pins, got ${pinCount}`);

    const threadPoints = await evaluate(cdp, "document.querySelector('[data-thread-path]').getAttribute('points').trim().split(/\\s+/).length");
    if (threadPoints < 2) throw new Error(`${viewport.name}: thread path did not connect placed pins`);
  }

  const heroScreenshot = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  await writeFile(join(artifacts, `e2e-${viewport.name}.png`), Buffer.from(heroScreenshot.data, "base64"));

  await evaluate(cdp, "window.scrollTo(0, document.body.scrollHeight)");
  await delay(350);
  const atBottom = await evaluate(cdp, "window.scrollY > window.innerHeight");
  if (!atBottom) throw new Error(`${viewport.name}: scroll test did not move down the page`);

  await cdp.send("Page.navigate", {
    url: `http://127.0.0.1:${port}/memo-01-the-lesson.html?viewport=${viewport.name}&run=${Date.now()}`,
  });
  await delay(700);
  const essayTitle = await evaluate(cdp, "document.querySelector('.essay-hero h1')?.textContent.trim()");
  if (essayTitle !== "Exit Memos 01: The Lesson") throw new Error(`${viewport.name}: essay page title missing`);
  const essayOverflow = await evaluate(cdp, "document.documentElement.scrollWidth - window.innerWidth");
  if (essayOverflow > 2) throw new Error(`${viewport.name}: essay page horizontal overflow detected: ${essayOverflow}px`);
  const sourceHref = await evaluate(cdp, "document.querySelector('.source-cta a[href^=\"https://substack.com/home/post/p-179783398\"]')?.href || ''");
  if (!sourceHref) throw new Error(`${viewport.name}: source CTA missing`);
  if (index === 0 || viewport.name === "mobile-390" || viewport.name === "mobile-320") {
    const essayScreenshot = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    await writeFile(join(artifacts, `e2e-${viewport.name}-memo.png`), Buffer.from(essayScreenshot.data, "base64"));
  }
}

async function main() {
  await mkdir(artifacts, { recursive: true });
  await rm(userDataDir, { recursive: true, force: true });

  const server = spawn(pythonPath, ["-m", "http.server", String(port), "--bind", "127.0.0.1"], {
    cwd: root,
    stdio: "ignore",
    windowsHide: true,
  });

  const chrome = spawn(chromePath, [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--disable-default-apps",
    "--hide-scrollbars",
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDataDir}`,
    "--window-size=1440,1000",
    `http://127.0.0.1:${port}/`,
  ], {
    stdio: "ignore",
    windowsHide: true,
  });

  try {
    await waitForJson(`http://127.0.0.1:${port}/index.html`, 40).catch(() => undefined);
    const pages = await waitForJson(`http://127.0.0.1:${debugPort}/json`);
    const page = pages.find((entry) => entry.type === "page") || pages[0];
    const cdp = await createCdp(page.webSocketDebuggerUrl);

    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await delay(1200);

    for (const [index, viewport] of viewports.entries()) {
      await checkViewport(cdp, viewport, index);
    }

    cdp.close();
    console.log(`OK: headless browser e2e passed across ${viewports.length} viewports`);
  } finally {
    chrome.kill();
    server.kill();
  }
}

main().catch((error) => {
  console.error(`FAIL: ${error.message}`);
  process.exitCode = 1;
});

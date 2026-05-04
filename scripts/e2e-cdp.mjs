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

    const sectionCount = await evaluate(cdp, "document.querySelectorAll('[data-section]').length");
    if (sectionCount !== 8) throw new Error(`Expected 8 sections, got ${sectionCount}`);

    const imageStatus = await evaluate(cdp, "[...document.images].map(img => ({src: img.currentSrc || img.src, complete: img.complete, width: img.naturalWidth}))");
    const broken = imageStatus.filter((img) => !img.complete || img.width < 10);
    if (broken.length) throw new Error(`Broken images: ${JSON.stringify(broken)}`);

    const overflow = await evaluate(cdp, "document.documentElement.scrollWidth - window.innerWidth");
    if (overflow > 2) throw new Error(`Horizontal overflow detected: ${overflow}px`);

    const cursorReady = await evaluate(cdp, "document.documentElement.classList.contains('pin-cursor-enabled')");
    if (!cursorReady) throw new Error("Pin cursor was not enabled on fine pointer viewport");

    const heroScreenshot = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    await writeFile(join(artifacts, "e2e-hero.png"), Buffer.from(heroScreenshot.data, "base64"));

    await evaluate(cdp, `
      window.dispatchEvent(new PointerEvent('pointermove', {clientX: 640, clientY: 420, pointerType: 'mouse', bubbles: true}));
      document.body.dispatchEvent(new MouseEvent('click', {clientX: 640, clientY: 420, bubbles: true}));
      document.body.dispatchEvent(new MouseEvent('click', {clientX: 900, clientY: 520, bubbles: true}));
      true;
    `);
    await delay(250);

    const pinCount = await evaluate(cdp, "document.querySelectorAll('.placed-pin').length");
    if (pinCount < 2) throw new Error(`Expected placed pins, got ${pinCount}`);

    const threadPoints = await evaluate(cdp, "document.querySelector('[data-thread-path]').getAttribute('points').trim().split(/\\s+/).length");
    if (threadPoints < 2) throw new Error("Thread path did not connect placed pins");

    await evaluate(cdp, "window.scrollTo(0, document.body.scrollHeight)");
    await delay(500);
    const atBottom = await evaluate(cdp, "window.scrollY > window.innerHeight");
    if (!atBottom) throw new Error("Scroll test did not move down the page");

    const screenshot = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    await writeFile(join(artifacts, "e2e-home.png"), Buffer.from(screenshot.data, "base64"));

    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await cdp.send("Page.navigate", { url: `http://127.0.0.1:${port}/?mobile=1#top` });
    await delay(1200);
    await evaluate(cdp, "history.scrollRestoration = 'manual'; window.scrollTo(0, 0); true");
    await delay(250);
    const mobileSections = await evaluate(cdp, "document.querySelectorAll('[data-section]').length");
    if (mobileSections !== 8) throw new Error(`Mobile expected 8 sections, got ${mobileSections}`);
    const mobileOverflow = await evaluate(cdp, "document.documentElement.scrollWidth - window.innerWidth");
    if (mobileOverflow > 2) throw new Error(`Mobile horizontal overflow detected: ${mobileOverflow}px`);
    const mobileScreenshot = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    await writeFile(join(artifacts, "e2e-mobile.png"), Buffer.from(mobileScreenshot.data, "base64"));

    cdp.close();
    console.log("OK: headless browser e2e passed");
  } finally {
    chrome.kill();
    server.kill();
  }
}

main().catch((error) => {
  console.error(`FAIL: ${error.message}`);
  process.exitCode = 1;
});

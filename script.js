(function () {
  const state = {
    gsapReady: false,
    pinCount: 0,
    pins: [],
  };

  window.__exitMemos = state;

  const interactiveSelector = "a, button, input, textarea, select, label";

  function splitScrubCopy() {
    const copy = document.querySelector("[data-scrub-copy]");
    if (!copy || copy.dataset.split === "true") return;
    const words = copy.textContent.trim().split(/\s+/);
    copy.textContent = "";
    words.forEach((word, index) => {
      const span = document.createElement("span");
      span.textContent = word + (index === words.length - 1 ? "" : " ");
      copy.appendChild(span);
    });
    copy.dataset.split = "true";
  }

  function setupPinCursor() {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const roomyViewport = window.matchMedia("(min-width: 761px)").matches;
    const cursor = document.querySelector("[data-cursor-pin]");
    const board = document.querySelector("[data-pin-board]");
    const svg = document.querySelector("[data-thread-layer]");
    const path = document.querySelector("[data-thread-path]");
    const clearButton = document.querySelector("[data-clear-pins]");

    if (!cursor || !board || !svg || !path || !finePointer || !roomyViewport || reducedMotion) return;

    document.documentElement.classList.add("pin-cursor-enabled");

    function syncBoardSize() {
      const height = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight,
        window.innerHeight
      );
      const width = Math.max(
        document.body.scrollWidth,
        document.documentElement.scrollWidth,
        window.innerWidth
      );
      board.style.height = `${height}px`;
      svg.setAttribute("height", String(height));
      svg.setAttribute("width", String(width));
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    }

    function renderThread() {
      const points = state.pins.map((pin) => `${Math.round(pin.x)},${Math.round(pin.y)}`).join(" ");
      path.setAttribute("points", points);
      state.pinCount = state.pins.length;
    }

    function placePin(event) {
      if (event.target.closest(interactiveSelector)) return;
      const pin = document.createElement("span");
      pin.className = "placed-pin";
      pin.style.left = `${event.pageX}px`;
      pin.style.top = `${event.pageY}px`;
      board.appendChild(pin);
      state.pins.push({ x: event.pageX, y: event.pageY, node: pin });
      if (state.pins.length > 22) {
        const oldest = state.pins.shift();
        oldest.node.remove();
      }
      syncBoardSize();
      renderThread();
    }

    window.addEventListener("pointermove", (event) => {
      cursor.classList.add("is-visible");
      cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-50%, -92%) rotate(-18deg)`;
    });

    document.addEventListener("mouseleave", () => cursor.classList.remove("is-visible"));
    document.addEventListener("click", placePin);
    window.addEventListener("resize", syncBoardSize);
    window.addEventListener("load", syncBoardSize);

    clearButton?.addEventListener("click", () => {
      state.pins.forEach((pin) => pin.node.remove());
      state.pins = [];
      renderThread();
    });

    syncBoardSize();
  }

  function setupForm() {
    const form = document.querySelector("[data-dispatch-form]");
    const note = document.querySelector("[data-form-note]");
    if (!form || !note) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const email = String(data.get("email") || "").trim();
      if (!email) return;
      note.textContent = "You are on the dispatch list.";
      try {
        localStorage.setItem("exitMemosDispatchEmail", email);
      } catch (_) {
        /* Local storage can be unavailable in strict browser modes. */
      }
      form.reset();
    });
  }

  function setupGsap() {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    splitScrubCopy();

    if (!window.gsap || !window.ScrollTrigger || reducedMotion) {
      document.documentElement.classList.add("motion-fallback");
      return;
    }

    state.gsapReady = true;
    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray(".reveal-image").forEach((element) => {
      gsap.fromTo(
        element,
        { scale: 0.92, opacity: 0.7 },
        {
          scale: 1,
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: element,
            start: "top 82%",
            end: "bottom 18%",
            scrub: true,
          },
        }
      );
    });

    ScrollTrigger.create({
      trigger: ".xray-section",
      start: "top top",
      end: "bottom bottom",
      pin: ".xray-copy",
      pinSpacing: false,
    });

    gsap.utils.toArray(".scrub-copy span").forEach((word, index) => {
      gsap.to(word, {
        opacity: 1,
        ease: "none",
        scrollTrigger: {
          trigger: ".xray-section",
          start: `${10 + index * 1.2}% center`,
          end: `${28 + index * 1.2}% center`,
          scrub: true,
        },
      });
    });

    gsap.utils.toArray(".stack-card").forEach((card, index) => {
      gsap.to(card, {
        y: -index * 24,
        scale: 1 - index * 0.025,
        ease: "none",
        scrollTrigger: {
          trigger: card,
          start: "top 76%",
          end: "bottom 28%",
          scrub: true,
        },
      });
    });
  }

  window.addEventListener("DOMContentLoaded", () => {
    setupPinCursor();
    setupForm();
    setupGsap();
  });
})();

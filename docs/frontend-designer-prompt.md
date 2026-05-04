INPUT TYPE: ITERATE

<decomposition>
  <task_summary>Build a production-quality frontend for Exit Memos using the generated eight-section image system and the new pin-cursor interaction.</task_summary>
  <inputs>Exit Memos source URL: https://exitmemos.com/#de1b48b8-757a-42f9-b7bc-9805d6c535f1. Generated visual assets: eight section images copied into /assets. User direction: this is not an AI design site; preserve the string motif; make the mouse a pin and let clicks place pins.</inputs>
  <outputs>Static frontend suitable for GitHub Pages, with HTML, CSS, JavaScript, local assets, validation scripts, and documentation.</outputs>
  <constraints>Use the Exit Memos brand world, not AI agency tropes. Light-mode editorial design. Eight distinct sections. Strong full-background imagery. Purposeful experimental layouts. Real pin cursor and placed-pin interaction. Real motion layer, with graceful fallback when reduced motion or CDN failure applies.</constraints>
  <ambiguities>Final production copy and subscription backend are not provided; implement polished frontend copy and a non-destructive client-side form response.</ambiguities>
  <assumptions>
    <assumption confidence="High">Exit Memos should be treated as an editorial/media-intelligence institution about leaving legacy systems and building replacement institutions.</assumption>
    <assumption confidence="High">The #de1b48 URL fragment should define the primary red accent and string/pin color.</assumption>
    <assumption confidence="Medium">GitHub Pages is the correct initial deployment target because no existing Exit Memos repo was available locally or through installed GitHub repositories.</assumption>
  </assumptions>
  <failure_modes>
    <failure_mode>The build reads like an AI agency, design studio, chatbot, SaaS, or generic startup site.</failure_mode>
    <failure_mode>The eight images become decorative thumbnails instead of section-defining art direction.</failure_mode>
    <failure_mode>The site repeats text-left/image-right layouts and loses the experimental section rhythm.</failure_mode>
    <failure_mode>The pin cursor blocks clicks, harms mobile usability, or fails to place pins.</failure_mode>
    <failure_mode>Motion relies on GSAP with no fallback, breaking the site if the CDN is unavailable.</failure_mode>
    <failure_mode>The GitHub-ready app has broken asset paths, horizontal overflow, or no end-to-end validation.</failure_mode>
  </failure_modes>
  <reasoning_tier>high</reasoning_tier>
</decomposition>

<optimized_prompt>
  <role>You are the frontend designer and engineer for Exit Memos, building an Awwwards-level editorial website from eight generated section images.</role>

  <context>
    Exit Memos is not an AI agency, AI design site, software consultancy, or chatbot product. It is an editorial/media-intelligence institution about people leaving legacy institutions and building what comes next. The site must feel cinematic, civic, investigative, playful, and art-directed. The visual motifs are red string, pins, memos, archives, institutional architecture, field notes, maps, thresholds, signal, and frontier.
  </context>

  <task>
    Build a static frontend that can be hosted from GitHub Pages. Use the eight generated images as first-class section assets, not background decoration. Implement a full-page experience with navigation, hero, archive/bento, horizontal profile accordion, institutional diagnostic section, stacked builder cards, signal/action network, and final subscription CTA.

    Add a custom mouse cursor shaped like a red map pin on fine-pointer devices. On click, place a red pin at the clicked page position and connect placed pins with a thin red string. The interaction must not break links, buttons, inputs, or mobile behavior.
  </task>

  <constraints>
    Use light mode, warm whites, icy pale blues, charcoal, muted field-note colors, and #de1b48 as the disciplined red accent.
    Keep the H1 wide enough to resolve in two to three lines on desktop and no more than three lines on normal mobile.
    Avoid cheap section labels such as "SECTION 01" or "QUESTION 05".
    Avoid visible instructions explaining the cursor gimmick. The interaction should be discoverable through the cursor itself.
    Avoid robots, neural networks, AI brains, dashboards, holograms, SaaS cards, stock business teams, and generic agency copy.
    Include GSAP and ScrollTrigger for premium scroll motion, but preserve usability when GSAP is unavailable.
    Validate the final app locally before publishing.
  </constraints>

  <reasoning>
    The site should convert the visual system into a coherent institutional narrative: exit the old, document what failed, profile the people leaving, diagnose the machinery, assemble the replacement, route signal into action, and invite readers into the dispatch.
  </reasoning>

  <placement>
    Implement in index.html, styles.css, script.js, /assets, /docs, and /scripts. Keep all paths relative and GitHub Pages compatible.
  </placement>

  <anchor>
    Core sentence: "The trailblazers leaving legacy institutions and building what comes next." Core interaction: a red pin cursor that leaves red pins and string across the page.
  </anchor>

  <execution_rules>
    <title>Iron-Clad Execution Rules</title>
    <rule>Ship the working frontend, not only a design description.</rule>
    <rule>Use all eight generated images as separate section assets.</rule>
    <rule>Do not frame Exit Memos as an AI agency or AI design company.</rule>
    <rule>Implement the pin cursor and click-to-place-pin behavior in JavaScript.</rule>
    <rule>Make the layout responsive and prevent horizontal overflow.</rule>
    <rule>Run local validation and headless browser testing before calling the work complete.</rule>
  </execution_rules>
</optimized_prompt>

<stress_test>
  <phase name="Literal Misread">Misread: the site becomes "creative AI agency." Neutralizer: explicit brand context and banned AI agency tropes in copy and CSS comments.</phase>
  <phase name="Scope Drift">Misread: only the hero is built. Neutralizer: require all eight section assets and eight narrative beats.</phase>
  <phase name="Boundary Violation">Misread: pin cursor blocks links or form submission. Neutralizer: ignore interactive elements for pin placement and keep cursor overlay pointer-events none.</phase>
  <phase name="Adversarial Reinterpretation">Misread: institutional critique becomes conspiracy-coded. Neutralizer: use forensic, civic, diagnostic language and avoid paranoia aesthetics.</phase>
  <phase name="Truncation and Format Failure">Misread: delivery lacks tests or GitHub readiness. Neutralizer: include validation scripts, README, and GitHub Pages compatible structure.</phase>
</stress_test>

<selection>
  Winning structure: static GitHub Pages frontend with high-end editorial UI and a JavaScript interaction layer. A heavier React build is unnecessary for this phase because the current deliverable is an image-rich marketing/editorial site without backend state.
</selection>

<compression_report>
  The user request was converted into a build contract with explicit brand boundaries, section map, pin interaction requirements, fallbacks, validation requirements, and GitHub Pages deployment constraints.
</compression_report>

<translation>N/A - no translation requested</translation>

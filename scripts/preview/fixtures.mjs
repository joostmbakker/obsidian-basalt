// HTML fixtures that reproduce Obsidian's DOM for the components Basalt styles.
// Class names and nesting come from the selectors in Obsidian's app.css.
// Where app.css does not pin the markup down, the fixture is a guess and says
// so in a "GUESS:" comment next to it.
//
// A fixture is { id, title, frames: [{ label, width, height, wrap?, html, force? }] }.
//   wrap   extra classes on the frame (e.g. a basalt-tabs-* style class; those
//          rules use a descendant selector, so a wrapper stands in for <body>)
//   force  [{ sel, states }] pseudo-classes forced through CDP CSS.forcePseudoState
//          (sel is scoped to the frame; states e.g. ["hover"], ["focus", "focus-visible"])

import { icon } from "./icons.mjs";

/* ------------------------------------------------------------------------ */
/* Shared shells                                                             */
/* ------------------------------------------------------------------------ */

// Root split with one tab group; the leaf content goes in `content`.
function rootLeaf({ type, title, content, tabs = [title], headerHtml }) {
  const tabHeaders = tabs
    .map(
      (t, i) => `
      <div class="workspace-tab-header tappable${i === 0 ? " is-active mod-active" : ""}" aria-label="${t}">
        <div class="workspace-tab-header-inner">
          <div class="workspace-tab-header-inner-icon">${icon("file-text")}</div>
          <div class="workspace-tab-header-inner-title">${t}</div>
          <div class="workspace-tab-header-status-container"></div>
          <div class="workspace-tab-header-inner-close-button" aria-label="Close">${icon("x")}</div>
        </div>
      </div>`,
    )
    .join("");
  return `
  <div class="workspace-split mod-vertical mod-root">
    <div class="workspace-tabs mod-top mod-active">
      <div class="workspace-tab-header-container">
        <div class="workspace-tab-header-container-inner">${tabHeaders}</div>
        <div class="workspace-tab-header-new-tab"><span class="clickable-icon" aria-label="New tab">${icon("plus")}</span></div>
        <div class="workspace-tab-header-spacer"></div>
        <div class="workspace-tab-header-tab-list"><span class="clickable-icon">${icon("chevron-down")}</span></div>
      </div>
      <div class="workspace-tab-container">
        <div class="workspace-leaf mod-active">
          <div class="workspace-leaf-content" data-type="${type}">
            ${headerHtml ?? viewHeader(title)}
            ${content}
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

function viewHeader(title) {
  return `
    <div class="view-header">
      <div class="view-header-title-container mod-at-start">
        <div class="view-header-title">${title}</div>
      </div>
      <div class="view-actions"></div>
    </div>`;
}

// Right sidebar with one leaf (local graph lives here by default).
function sideLeaf({ type, content }) {
  return `
  <div class="workspace-split mod-horizontal mod-sidedock mod-right-split">
    <div class="workspace-tabs mod-top">
      <div class="workspace-tab-container">
        <div class="workspace-leaf mod-active">
          <div class="workspace-leaf-content" data-type="${type}">
            <div class="view-content">${content}</div>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------------ */
/* Tab bar                                                                   */
/* ------------------------------------------------------------------------ */

const tabStyles = [
  ["", "Built-in default (no plugin)"],
  ["basalt-tabs-default", "Obsidian (explicit)"],
  ["basalt-tabs-underline", "Underline"],
  ["basalt-tabs-track", "Track"],
  ["basalt-tabs-ink", "Ink"],
  ["basalt-tabs-sheet", "Sheet"],
  ["basalt-tabs-indexed", "Indexed"],
];

const tabbar = {
  id: "tabbar",
  title: "Tab bar",
  frames: tabStyles.map(([cls, label]) => ({
    label: `${label} · 2nd tab hover`,
    width: 640,
    height: 96,
    wrap: cls,
    html: rootLeaf({
      type: "markdown",
      title: "Home",
      tabs: ["Home", "Callouts", "Code and tables"],
      content: '<div class="view-content"></div>',
    }),
    force: [{ sel: ".workspace-tab-header:nth-child(2)", states: ["hover"] }],
  })),
};

/* ------------------------------------------------------------------------ */
/* Graph view                                                                */
/* ------------------------------------------------------------------------ */

// Obsidian draws the graph with PixiJS on a <canvas> and reads its colours
// (and opacity) from hidden ".graph-view.color-*" elements via getComputedStyle.
// The harness keeps those probe elements and draws an SVG stand-in with the
// computed values (harness.js). GUESS: the probes' exact parent element.
const GRAPH_PROBES = [
  "color-fill", "color-fill-focused", "color-fill-tag", "color-fill-attachment",
  "color-fill-unresolved", "color-arrow", "color-circle", "color-line", "color-text",
  "color-fill-highlight", "color-line-highlight",
  "color-fill-1", "color-fill-2", "color-fill-3", "color-fill-4", "color-fill-5", "color-fill-6",
]
  .map((c) => `<div class="graph-view ${c}" style="display:none"></div>`)
  .join("");

function section(mod, title, children, { collapsed = false } = {}) {
  return `
    <div class="tree-item graph-control-section mod-${mod}${collapsed ? " is-collapsed" : ""}">
      <div class="tree-item-self mod-collapsible">
        <div class="tree-item-icon collapse-icon${collapsed ? " is-collapsed" : ""}">${icon("right-triangle")}</div>
        <div class="tree-item-inner"><header class="graph-control-section-header">${title}</header></div>
      </div>
      ${collapsed ? "" : `<div class="tree-item-children">${children}</div>`}
    </div>`;
}

function toggle(name, on) {
  return `
    <div class="setting-item mod-toggle">
      <div class="setting-item-info"><div class="setting-item-name">${name}</div><div class="setting-item-description"></div></div>
      <div class="setting-item-control"><div class="checkbox-container${on ? " is-enabled" : ""}"><input type="checkbox" tabindex="0"></div></div>
    </div>`;
}

// GUESS: Obsidian's JS keeps --slider-fill-ratio in sync inline; set it once here.
function slider(name, value, min = 0, max = 1) {
  return `
    <div class="setting-item mod-slider">
      <div class="setting-item-info"><div class="setting-item-name">${name}</div><div class="setting-item-description"></div></div>
      <div class="setting-item-control"><input class="slider" type="range" min="${min}" max="${max}" step="any" value="${value}" style="--slider-fill-ratio: ${(value - min) / (max - min)}"></div>
    </div>`;
}

function searchSetting(placeholder, value = "") {
  return `
    <div class="setting-item mod-search-setting">
      <div class="setting-item-info"><div class="setting-item-name"></div><div class="setting-item-description"></div></div>
      <div class="setting-item-control">
        <div class="search-input-container">
          <input enterkeyhint="search" type="search" spellcheck="false" placeholder="${placeholder}" value="${value}">
          <div class="search-input-clear-button"></div>
        </div>
      </div>
    </div>`;
}

// GUESS: color-group row markup (text input, colour input, delete icon) from
// the .graph-color-group rules; the colour input value is synced to the
// matching .color-fill-N probe by harness.js (data-group).
function colorGroup(query, n) {
  return `
    <div class="graph-color-group">
      <input type="text" spellcheck="false" placeholder="Enter query..." value="${query}">
      <input type="color" data-group="${n}">
      <div class="clickable-icon" aria-label="Delete group">${icon("x")}</div>
    </div>`;
}

const groupsChildren = `
  <div class="graph-color-groups-container">
    ${colorGroup("path:Projects", 1)}
    ${colorGroup("tag:#idea", 2)}
    ${colorGroup("tag:#reading", 3)}
  </div>
  <div class="graph-color-button-container"><button class="mod-cta">New group</button></div>`;

function graphControls({ local = false, closed = false, collapsedForces = true } = {}) {
  const filters = local
    ? searchSetting("Search files...") +
      slider("Depth", 0.4, 0, 1) +
      toggle("Incoming links", true) +
      toggle("Outgoing links", true) +
      toggle("Neighbor links", false) +
      toggle("Tags", false) +
      toggle("Attachments", false)
    : searchSetting("Search files...", "path:Projects") +
      toggle("Tags", true) +
      toggle("Attachments", false) +
      toggle("Existing files only", true) +
      toggle("Orphans", true);
  const display =
    toggle("Arrows", false) +
    slider("Text fade threshold", 0.5) +
    slider("Node size", 0.3) +
    slider("Link thickness", 0.25) +
    // GUESS: Animate sits at the end of Display as a CTA button.
    `<button class="mod-cta">Animate</button>`;
  const forces = slider("Center force", 0.5) + slider("Repel force", 0.6) + slider("Link force", 0.8) + slider("Link distance", 0.4);
  return `
    <div class="graph-controls${closed ? " is-close" : ""}">
      ${section("filter", "Filters", filters)}
      ${section("color-groups", "Groups", groupsChildren)}
      ${section("display", "Display", display)}
      ${section("forces", "Forces", forces, { collapsed: collapsedForces })}
      <div class="clickable-icon graph-controls-button mod-close" aria-label="Close">${icon("x")}</div>
      <div class="clickable-icon graph-controls-button mod-reset" aria-label="Restore default settings">${icon("rotate-ccw")}</div>
      <div class="clickable-icon graph-controls-button mod-open" aria-label="Open graph settings">${icon("settings")}</div>
      <div class="clickable-icon graph-controls-button mod-animate" aria-label="Animate">${icon("wand-2")}</div>
    </div>`;
}

// data-graph = layout seed, data-hover = index of hovered node (or -1),
// data-groups = colour nodes by group (1-6).
function graphCanvas({ kind, hover = -1, groups = false }) {
  return `${GRAPH_PROBES}<div class="pv-graph" data-graph="${kind}" data-hover="${hover}" data-groups="${groups}"></div>`;
}

const graph = {
  id: "graph",
  title: "Graph view",
  frames: [
    {
      label: "Global · controls open",
      width: 900,
      height: 760,
      html: rootLeaf({
        type: "graph",
        title: "Graph view",
        content: `<div class="view-content">${graphCanvas({ kind: "global", groups: true })}${graphControls()}</div>`,
      }),
    },
    {
      label: "Global · node hover (fill/line highlight, circle)",
      width: 900,
      height: 520,
      html: rootLeaf({
        type: "graph",
        title: "Graph view",
        content: `<div class="view-content">${graphCanvas({ kind: "global", hover: 2, groups: true })}${graphControls({ closed: true })}</div>`,
      }),
    },
    {
      label: "Controls · states: close hover, header hover, input focus, toggle focus, button hover, delete hover",
      width: 900,
      height: 760,
      html: rootLeaf({
        type: "graph",
        title: "Graph view",
        content: `<div class="view-content">${graphCanvas({ kind: "global", groups: true })}${graphControls()}</div>`,
      }),
      force: [
        { sel: ".graph-controls-button.mod-close", states: ["hover"] },
        { sel: ".graph-control-section.mod-display > .tree-item-self", states: ["hover"] },
        { sel: ".graph-color-group:nth-child(2) input[type=text]", states: ["focus", "focus-visible"] },
        { sel: ".mod-filter .setting-item.mod-toggle:nth-of-type(3) input[type=checkbox]", states: ["focus", "focus-visible"] },
        { sel: ".graph-color-button-container button", states: ["hover"] },
        { sel: ".graph-color-group:nth-child(3) .clickable-icon", states: ["hover"] },
        { sel: ".graph-control-section.mod-forces > .tree-item-self", states: ["focus", "focus-visible"] },
      ],
    },
    {
      label: "Local (sidebar) · controls closed, open-button hover",
      width: 320,
      height: 420,
      html: sideLeaf({ type: "localgraph", content: graphCanvas({ kind: "local", hover: -1 }) + graphControls({ local: true, closed: true }) }),
      force: [{ sel: ".graph-controls-button.mod-open", states: ["hover"] }],
    },
    {
      label: "Local (sidebar) · controls open, slider hover",
      width: 320,
      height: 720,
      html: sideLeaf({ type: "localgraph", content: graphCanvas({ kind: "local", hover: 1 }) + graphControls({ local: true }) }),
      force: [{ sel: ".mod-filter .setting-item.mod-slider input", states: ["hover"] }],
    },
  ],
};

/* ------------------------------------------------------------------------ */
/* Find & replace bar                                                        */
/* ------------------------------------------------------------------------ */

// GUESS: button set and order (previous, next, replace toggle, close) and the
// text buttons in the replace row; app.css only styles the containers,
// .document-search-button and .document-search-count.
function findBar({ replace = false, query = "", count = "", noMatch = false, replaceValue = "" } = {}) {
  return `
    <div class="document-search-container${replace ? " mod-replace-mode" : ""}">
      <div class="document-search">
        <div class="search-input-container document-search-input${noMatch ? " mod-no-match" : ""}">
          <input enterkeyhint="search" type="search" spellcheck="false" placeholder="Find..." value="${query}">
          <div class="search-input-clear-button"></div>
          ${count ? `<div class="document-search-count">${count}</div>` : ""}
        </div>
        <div class="document-search-buttons">
          <button class="clickable-icon document-search-button" aria-label="Previous">${icon("arrow-up")}</button>
          <button class="clickable-icon document-search-button" aria-label="Next">${icon("arrow-down")}</button>
          <button class="clickable-icon document-search-button${replace ? " is-active" : ""}" aria-label="Replace">${icon("replace")}</button>
          <button class="clickable-icon document-search-close-button" aria-label="Exit search">${icon("x")}</button>
        </div>
      </div>
      <div class="document-replace">
        <input class="document-replace-input" type="text" spellcheck="false" placeholder="Replace..." value="${replaceValue}">
        <div class="document-replace-buttons">
          <button class="document-search-button">Replace</button>
          <button class="document-search-button">Replace all</button>
        </div>
      </div>
    </div>`;
}

// Editor body: CodeMirror lines. GUESS: the current match carries
// cm-highlight + obsidian-search-match-highlight, others only the latter.
function editorBody({ live, matches = true }) {
  const m = (t, current) =>
    matches ? `<span class="${current ? "cm-highlight " : ""}obsidian-search-match-highlight">${t}</span>` : t;
  return `
    <div class="cm-editor ͼ1 ͼ2">
      <div class="cm-scroller">
        <div class="cm-sizer">
          <div class="cm-contentContainer">
            <div class="cm-content" contenteditable="true">
              <div class="cm-line HyperMD-header HyperMD-header-2"><span class="cm-header cm-header-2">${live ? "" : '<span class="cm-formatting cm-formatting-header cm-formatting-header-2 cm-header cm-header-2">## </span>'}Sensor ${m("pipeline")}</span></div>
              <div class="cm-line">Readings arrive every second and enter the ${m("pipeline", true)} through a bounded queue,</div>
              <div class="cm-line">so a slow consumer never blocks the sensor. Each ${m("pipeline")} stage owns one buffer.</div>
              <div class="cm-line"><br></div>
              <div class="cm-line">See <span class="cm-hmd-internal-link"><span class="cm-underline">Rem — From sensor data to the queue</span></span> for the full ${m("pipeline")}.</div>
            </div>
          </div>
        </div>
      </div>
    </div>`.replace(/>\s+</g, "><"); // .cm-content is pre-wrap: no template whitespace
}

function sourceView({ live, bar }) {
  // .is-searching flips the view to column-reverse, so the bar comes last in
  // the DOM and renders on top (see app.css "Moves search to the top").
  return `
    <div class="view-content">
      <div class="markdown-source-view cm-s-obsidian mod-cm6 node-insert-event is-readable-line-width${live ? " is-live-preview" : ""} is-searching${bar.includes("mod-replace-mode") ? " is-replacing" : ""}">
        ${editorBody({ live, matches: !bar.includes("mod-no-match") })}
        ${bar}
      </div>
    </div>`;
}

const findFrame = (label, live, barOpts, force = []) => ({
  label,
  width: 820,
  height: barOpts.replace ? 440 : 400,
  html: rootLeaf({ type: "markdown", title: "Pipeline notes", content: sourceView({ live, bar: findBar(barOpts) }) }),
  force,
});

const find = {
  id: "find",
  title: "Find & replace",
  frames: [
    findFrame("Live preview · find, input focused", true, { query: "pipeline", count: "2 / 4" }, [
      { sel: ".document-search-input input", states: ["focus", "focus-visible"] },
    ]),
    findFrame("Live preview · replace mode, next hover", true, { replace: true, query: "pipeline", count: "2 / 4", replaceValue: "flow" }, [
      { sel: ".document-search-buttons .document-search-button:nth-child(2)", states: ["hover"] },
    ]),
    findFrame("Live preview · no match", true, { query: "pipline", count: "0 / 0", noMatch: true }),
    findFrame("Source mode · replace mode, Replace all hover, replace input focus", false, { replace: true, query: "pipeline", count: "2 / 4" }, [
      { sel: ".document-replace-buttons button:nth-child(2)", states: ["hover"] },
      { sel: ".document-replace-input", states: ["focus", "focus-visible"] },
    ]),
    findFrame("Source mode · empty, close hover, Replace focus-visible", false, { replace: true }, [
      { sel: ".document-search-close-button", states: ["hover"] },
      { sel: ".document-replace-buttons button:nth-child(1)", states: ["focus", "focus-visible"] },
    ]),
  ],
};

/* ------------------------------------------------------------------------ */
/* Notices                                                                   */
/* ------------------------------------------------------------------------ */

// GUESS: notice inner markup. app.css styles .notice itself (text is a direct
// child or a wrapper), .notice-button-container and .notice-cta.
function notices(list) {
  return `<div class="notice-container">${list.join("")}</div>`;
}
const N = {
  plain: `<div class="notice">Copied link to clipboard</div>`,
  long: `<div class="notice">"Rem — From sensor data to the queue" was moved to Projects/Sensors. 3 links were updated.</div>`,
  cta: `<div class="notice">Note moved to trash<div class="notice-button-container"><a class="notice-cta">Undo</a><a class="notice-cta">Open trash</a></div></div>`,
  loading: `<div class="notice is-loading">Indexing vault… 412 / 1,280 files<progress value="0.32" max="1"></progress></div>`,
};

const noticeFrame = (label, list, force = []) => ({
  label,
  width: 380,
  height: 330,
  html: `<div class="pv-notice-host">${notices(list)}</div>`,
  force,
});

const notice = {
  id: "notices",
  title: "Notices",
  frames: [
    noticeFrame("Stack: plain, long, CTA, loading", [N.plain, N.long, N.cta, N.loading]),
    noticeFrame("Hover: notice + CTA", [N.plain, N.cta], [
      { sel: ".notice:nth-child(2)", states: ["hover"] },
      { sel: ".notice-cta:first-child", states: ["hover"] },
    ]),
    noticeFrame("Focus-visible on CTA", [N.cta], [{ sel: ".notice-cta:first-child", states: ["focus", "focus-visible"] }]),
  ],
};

/* ------------------------------------------------------------------------ */
/* Empty state                                                               */
/* ------------------------------------------------------------------------ */

// Markup taken from Obsidian 1.14's live DOM: each action is a
// .text-icon-button.mod-pill.empty-state-action with icon, label and optional
// hotkey spans; the title element is created empty. Icons are stand-ins for the
// lucide glyphs.
const emptyIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="svg-icon"><rect x="4" y="3" width="16" height="18" rx="2"/></svg>`;
const emptyAction = (label, hotkey = "") =>
  `<div class="text-icon-button tappable mod-pill empty-state-action" tabindex="0" role="button" aria-label="${label}">` +
  `<span class="text-button-icon">${emptyIcon}</span>` +
  `<span class="text-button-label">${label}</span>` +
  (hotkey ? `<span class="empty-state-hotkey"> ${hotkey}</span>` : "") +
  `</div>`;
const emptyState = `
  <div class="view-content">
    <div class="empty-state">
      <div class="empty-state-container">
        <div class="empty-state-title"></div>
        <div class="empty-state-action-list">
          ${emptyAction("New note", "⌘ N")}
          ${emptyAction("New base")}
          ${emptyAction("New canvas")}
          ${emptyAction("Go to file", "⌘ O")}
        </div>
      </div>
    </div>
  </div>`;

const emptyFrame = (label, width, force = []) => ({
  label,
  width,
  height: 460,
  html: rootLeaf({ type: "empty", title: "New tab", content: emptyState }),
  force,
});

const empty = {
  id: "empty",
  title: "Empty state",
  frames: [
    emptyFrame("New tab · default", 720),
    emptyFrame("Hover 1st, focus-visible 4th", 720, [
      { sel: ".empty-state-action:nth-child(1)", states: ["hover"] },
      { sel: ".empty-state-action:nth-child(4)", states: ["focus", "focus-visible"] },
    ]),
    emptyFrame("Narrow pane", 220),
  ],
};

/* ------------------------------------------------------------------------ */
/* Links and bundled fonts                                                  */
/* ------------------------------------------------------------------------ */

// Reading selectors come from app.css's .markdown-rendered link rules.
// GUESS: the editor spans reproduce app.css's CodeMirror selectors without
// running CodeMirror; use the app to verify actual live-preview interaction.
const linkContent = `
  <div class="view-content">
    <div class="markdown-rendered" style="padding: 24px">
      <h1>Letters and links</h1>
      <p>Latin: café, naïef, coöperatie, Straße, Łódź, Český, Œuvre.</p>
      <p><strong>Bold stays bold.</strong> € £ ¥ → ← ± × ÷</p>
      <p>Fallback scripts: Ελληνικά · Привет · 日本語</p>
      <p><a class="internal-link" href="#">Internal link</a> ·
        <a class="external-link" href="#">External link</a> ·
        <a class="internal-link is-unresolved" href="#">Unresolved link</a></p>
      <blockquote><p>Serif keeps its optical sizing and bold: <strong>café Œuvre</strong>.</p></blockquote>
      <p><code>Geist Mono: naïef → € 0123456789</code></p>
    </div>
    <div class="markdown-source-view mod-cm6 is-live-preview cm-s-obsidian" style="padding: 0 24px">
      <div class="cm-line">
        <span class="cm-hmd-internal-link"><span class="cm-underline">Internal link</span></span> ·
        <span class="cm-link"><span class="cm-underline">External link</span></span> ·
        <span class="cm-url"><span class="cm-underline">https://example.com</span></span> ·
        <span class="cm-hmd-internal-link is-unresolved"><span class="cm-underline">Unresolved link</span></span>
      </div>
    </div>
  </div>`;

// These classes reproduce the selected and unselected branches in app.css.
const accentFillContent = `
  <div class="modal-sidebar-inner" style="padding: 20px">
    <div class="modal-sidebar-list">
      <div class="modal-sidebar-list-item is-active">
        <div class="modal-sidebar-list-item-details">
          Selected item <span class="u-muted">Secondary detail</span>
        </div>
      </div>
      <div class="modal-sidebar-list-item">Another item</div>
    </div>
    <div><button class="mod-cta">Primary action</button></div>
  </div>`;

const links = {
  id: "links",
  title: "Links and bundled fonts",
  frames: [
    { label: "Reading and editor replicas", width: 660, height: 600,
      html: rootLeaf({ type: "markdown", title: "Links and fonts", content: linkContent }) },
    { label: "Hover on resolved and unresolved links", width: 660, height: 600,
      html: rootLeaf({ type: "markdown", title: "Links and fonts", content: linkContent }),
      force: [{ sel: ".internal-link, .external-link, .cm-hmd-internal-link, .cm-link, .cm-url, .cm-underline", states: ["hover"] }] },
    { label: "Selected label and primary button", width: 360, height: 190,
      html: accentFillContent },
  ],
};

/* ------------------------------------------------------------------------ */
/* File explorer                                                            */
/* ------------------------------------------------------------------------ */

// Row classes, the collapse icon and .nav-file-tag come from app.css's
// .tree-item-self, .collapse-icon and .nav-file-* rules.
// Nesting checked against Obsidian 1.14.4's live explorer: top-level items sit
// in .nav-files-container's inner div after an empty spacer div (no mod-root
// folder on desktop), each .tree-item-children starts with a spacer too, and
// collapsed folders render no children, and each row carries inline
// !important indent: 17px per level, as margin-start -17d and padding 24+17d.
// GUESS: the leaf holds .nav-header and .nav-files-container directly.
const indent = (d) => `margin-inline-start: ${-17 * d}px !important; padding-inline-start: ${24 + 17 * d}px !important;`;

function navFolder(name, children, { open = false, path = name } = {}) {
  const c = open ? "" : " is-collapsed";
  const d = path.split("/").length - 1;
  return `
    <div class="tree-item nav-folder${c}">
      <div class="tree-item-self nav-folder-title is-clickable mod-collapsible" data-path="${path}" style="${indent(d)}">
        <div class="tree-item-icon collapse-icon${c}">${icon("right-triangle")}</div>
        <div class="tree-item-inner nav-folder-title-content">${name}</div>
      </div>
      ${open ? `<div class="tree-item-children nav-folder-children"><div></div>${children.join("")}</div>` : ""}
    </div>`;
}

function navFile(name, { ext = "md", active = false, selected = false, dir = "" } = {}) {
  const cls = `${active ? " is-active" : ""}${selected ? " is-selected" : ""}`;
  return `
    <div class="tree-item nav-file">
      <div class="tree-item-self nav-file-title tappable is-clickable${cls}" data-path="${dir}${name}.${ext}" style="${indent(dir.split("/").length - 1)}">
        <div class="tree-item-inner nav-file-title-content">${name}</div>
        ${ext === "md" ? "" : `<div class="nav-file-tag">${ext}</div>`}
      </div>
    </div>`;
}

function explorer({ selected = false } = {}) {
  const principles = ["Colour as signal", "Contrast floors", "Hairlines", "Quiet controls", "Reading comfort", "Restraint"]
    .map((n, i) => navFile(n, { dir: "Basalt/Principles/", selected: selected && i < 2 }));
  const basalt = [
    navFolder("Components", [navFile("Buttons")], { path: "Basalt/Components" }),
    navFolder("Principles", principles, { open: true, path: "Basalt/Principles" }),
    navFolder("Type", [navFile("Scale")], { path: "Basalt/Type" }),
    navFile("Basalt map", { ext: "canvas", active: true, dir: "Basalt/" }),
    ...["Callouts", "Canvas", "Graph", "Meet Basalt", "Stone grays", "Writing"].map((n) => navFile(n, { dir: "Basalt/" })),
  ];
  const top = [
    navFolder("Basalt", basalt, { open: true }),
    ...["Field notes", "Inbox", "Journal", "Projects", "Reading"].map((n) => navFolder(n, [navFile("Untitled", { dir: `${n}/` })])),
    navFile("Welcome"),
  ];
  return `
  <div class="workspace-split mod-horizontal mod-sidedock mod-left-split">
    <div class="workspace-tabs mod-top">
      <div class="workspace-tab-container">
        <div class="workspace-leaf mod-active">
          <div class="workspace-leaf-content" data-type="file-explorer">
            <div class="nav-header">
              <div class="nav-buttons-container">
                <div class="clickable-icon nav-action-button" aria-label="New note">${icon("file-plus")}</div>
                <div class="clickable-icon nav-action-button" aria-label="Change sort order">${icon("arrow-down")}</div>
              </div>
            </div>
            <div class="nav-files-container node-insert-event">
              <div><div></div>${top.join("")}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

const explorerFixture = {
  id: "explorer",
  title: "File explorer",
  frames: [
    { label: "Sections, open note", width: 300, height: 700, html: explorer() },
    { label: "Hover open section and a note", width: 300, height: 700, html: explorer(),
      force: [{ sel: ".nav-folder-title[data-path='Basalt'], .nav-file-title[data-path='Basalt/Graph.md']", states: ["hover"] }] },
    { label: "Multi-select", width: 300, height: 700, html: explorer({ selected: true }) },
  ],
};

/* ------------------------------------------------------------------------ */
/* Status bar                                                                */
/* ------------------------------------------------------------------------ */

// The replica positions each bar against its own frame in place of the window.
// Item and counter markup follows Obsidian 1.14.4's desktop status bar.
function statusBarFrame({ label, width, crowded = false }) {
  const paragraph = '<p>The status bar overlays these lines as the note scrolls. Each reading is checked against the previous entry before it goes into the field log.</p>';
  const content = `<div class="view-content"><div class="markdown-preview-view markdown-rendered" style="padding: 0 16px">${paragraph.repeat(8)}</div></div>`;

  return {
    label,
    width,
    height: 245,
    html: `
      <div style="position: relative; display: flex; flex-direction: column; --status-bar-position: absolute;${crowded ? " zoom: 1.25;" : ""}">
        ${rootLeaf({ type: "markdown", title: "Field log", content })}
        <div class="status-bar">
          <div class="status-bar-item plugin-backlink mod-clickable">12 backlinks</div>
          <div class="status-bar-item plugin-properties mod-clickable">4 properties</div>
          <div class="status-bar-item plugin-editor-status mod-clickable" aria-label="Editor mode">
            <span class="status-bar-item-icon">${icon("file-text")}</span>
          </div>
          <div class="status-bar-item plugin-word-count">
            <span class="status-bar-item-segment">1,247 words</span>
            <span class="status-bar-item-segment">7,536 characters</span>
          </div>
          <div class="status-bar-item plugin-sync" data-tooltip-position="top" aria-label="Sync">
            <div class="status-bar-item-segment"><span class="status-bar-item-icon sync-status-icon">${icon("rotate-ccw")}</span></div>
          </div>
          ${crowded ? '<div class="status-bar-item mod-clickable">Indexing project notes and attachment metadata</div>' : ""}
        </div>
      </div>`,
    force: [{ sel: ".status-bar-item.plugin-backlink", states: ["hover"] }],
  };
}

const statusBar = {
  id: "status-bar",
  title: "Status bar",
  frames: [
    statusBarFrame({ label: "Reading view · counters over note text", width: 720 }),
    statusBarFrame({ label: "Narrow viewport · extra plugin status at 125% zoom", width: 340, crowded: true }),
  ],
};

/* ------------------------------------------------------------------------ */
/* Hover preview and autocomplete                                            */
/* ------------------------------------------------------------------------ */

const overlayNote = "<p>The field team records water depth, wind direction and sample temperature at every station. Readings are compared with the previous day's log before the instrument is repacked.</p>";

// GUESS: standalone popover content follows app.css's markdown embed selectors.
// The frame supplies the coordinates normally chosen by Obsidian's layout code.
const previewOverlay = `
  <div class="popover hover-popover" style="inset: 56px auto auto 48px; --popover-width: 366px;">
    <div class="markdown-embed">
      <div class="markdown-embed-content">
        <div class="markdown-preview-view markdown-rendered show-properties">
          <h2>Station notes</h2>
          <div class="metadata-container" data-property-count="1">
            <div class="metadata-property">
              <div class="metadata-property-key">Station</div>
              <div class="metadata-property-value">North pier</div>
            </div>
          </div>
          <p>Read the <a href="#" class="internal-link">Instrument checklist</a> before starting.</p>
          <pre><code>sample --station north-pier</code></pre>
          <div class="internal-embed inline-embed markdown-embed">
            <div class="markdown-embed-content">
              <div class="markdown-preview-view markdown-rendered"><p>Spare batteries are in the blue case.</p></div>
            </div>
          </div>
          ${overlayNote.repeat(5)}
        </div>
      </div>
    </div>
  </div>`;

const overlayMatches = [
  "Station notes", "Station readings", "Station checklist", "Station archive", "Station map", "Station contacts",
  "Station index", "Station equipment", "Station coordinates", "Station reports", "Station schedule", "Station photos",
];
const overlaySuggestion = `
  <div class="suggestion-container" style="inset: 112px auto auto 24px;">
    <div class="suggestion">
      ${overlayMatches.map((label, index) => `<div class="suggestion-item${index ? "" : " is-selected"}">${label}</div>`).join("")}
    </div>
  </div>`;

// GUESS: match spans follow app.css; CodeMirror normally supplies the list's
// scrollable box and the coordinates based on the cursor position.
const completionOverlay = `
  <div class="cm-tooltip cm-tooltip-autocomplete" style="inset: 112px auto auto 24px;">
    <ul role="listbox" style="overflow: auto; margin: 0;">
      ${overlayMatches.map((label, index) => `<li role="option"${index ? "" : ' aria-selected="true"'}><span class="cm-completionLabel">${label}</span></li>`).join("")}
    </ul>
  </div>`;

function overlayFrame(label, width, height, overlay, editor = false) {
  const content = editor
    ? `<div class="view-content">${editorBody({ live: true, matches: false })}</div>`
    : `<div class="view-content"><div class="markdown-preview-view markdown-rendered" style="padding: 0 16px">${overlayNote.repeat(6)}</div></div>`;

  return {
    label,
    width,
    height,
    html: rootLeaf({ type: "markdown", title: "Instrument log", content }) + overlay,
  };
}

const overlays = {
  id: "overlays",
  title: "Hover preview and autocomplete",
  frames: [
    overlayFrame("Hover preview · properties, code and embedded note", 520, 510, previewOverlay),
    overlayFrame("Wikilink suggestions · narrow split", 310, 450, overlaySuggestion, true),
    overlayFrame("CodeMirror autocomplete · narrow split", 310, 450, completionOverlay, true),
  ],
};

/* ------------------------------------------------------------------------ */
/* Global Search and embedded queries                                        */
/* ------------------------------------------------------------------------ */

// Search reuses the native tree row, collapse icon and flair. GUESS: result
// count and toggle labels; the fixtures show the states selected by Obsidian.
function searchResult(title, { matches = [], collapsed = false, focus = false } = {}) {
  return `
    <div class="tree-item search-result${collapsed ? " is-collapsed" : ""}">
      <div class="tree-item-self is-clickable mod-collapsible search-result-file-title">
        <div class="tree-item-icon collapse-icon${collapsed ? " is-collapsed" : ""}">${icon("right-triangle")}</div>
        <div class="tree-item-inner">${title}</div>
        <div class="tree-item-flair-outer"><span class="tree-item-flair">${matches.length}</span></div>
      </div>
      <div class="search-result-file-matches"${collapsed ? ' style="display: none"' : ""}>
        ${matches.map((match, index) => `<div class="search-result-file-match${focus && index === 1 ? " has-focus" : ""}">${match}</div>`).join("")}
      </div>
    </div>`;
}

const searchMatch = '<span class="search-result-file-matched-text">station</span>';
const searchResults = searchResult("North-Pier-SamplingStationInstrumentCalibrationAndFieldMaintenanceLog", {
  matches: [`The ${searchMatch} log lists calibration readings and instrument checks.`, `Bring the ${searchMatch} checklist and the spare battery pack.`],
  focus: true,
}) + searchResult("Sampling procedures", {
  matches: [`Return each ${searchMatch} kit before leaving.`],
  collapsed: true,
});

function globalSearch({ empty = false } = {}) {
  const name = empty ? "weather station export" : "station";
  const controls = `
    <div class="search-row">
      <div class="global-search-input-container search-input-container">
        <input type="search" aria-label="Search" value="${name}" placeholder="Search…">
        <div class="search-input-clear-button" aria-label="Clear search"></div>
        <div class="clickable-icon input-right-decorator" aria-label="Search help">${icon("file-search")}</div>
      </div>
      <div class="clickable-icon" aria-label="Search settings">${icon("settings")}</div>
    </div>
    ${empty ? `<div class="search-params">${toggle("Show more context")}</div>` : ""}
    <div class="search-results-info">
      <div class="search-results-result-count">${empty ? "0 results" : "2 results"}</div>
      <select class="dropdown" aria-label="Sort order"><option>File name (A to Z)</option><option>Modified time</option></select>
    </div>`;
  return `
    <div class="workspace-split mod-horizontal mod-sidedock mod-left-split">
      <div class="workspace-tabs mod-top">
        <div class="workspace-tab-container">
          <div class="workspace-leaf mod-active">
            <div class="workspace-leaf-content" data-type="search">
              ${controls}
              <div class="search-result-container mod-global-search">
                ${empty ? '<div class="search-empty-state">No matches found.</div>' : searchResults}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>`;
}

const embeddedSearch = `
  <div class="view-content">
    <div class="markdown-preview-view markdown-rendered" style="padding: 0 16px">
      <p>Notes from the field crew.</p>
      <div class="internal-query">
        <div class="internal-query-header">
          <span class="internal-query-header-icon">${icon("file-search")}</span>
          <span class="internal-query-header-title">station</span>
        </div>
        <div class="search-result-container">${searchResults}</div>
      </div>
    </div>
  </div>`;

const search = {
  id: "search",
  title: "Global Search and embedded queries",
  frames: [
    { label: "Global Search · hovered and keyboard-highlighted matches", width: 240, height: 385,
      html: globalSearch(),
      force: [{ sel: ".search-result-file-match:first-child", states: ["hover"] }] },
    { label: "Global Search · filters and empty results", width: 190, height: 250,
      html: globalSearch({ empty: true }),
      force: [{ sel: ".search-results-info .dropdown", states: ["focus", "focus-visible"] }] },
    { label: "Embedded query · expanded and collapsed results", width: 385, height: 435,
      html: rootLeaf({ type: "markdown", title: "Station notes", content: embeddedSearch }) },
  ],
};

/* ------------------------------------------------------------------------ */
/* Backlinks and outgoing links                                             */
/* ------------------------------------------------------------------------ */

// Pane, result, and footer markup follows Obsidian 1.14.4. The replica
// renders native states without running the note index or link navigation.
function linkMatch(text, matched) {
  return `<div class="search-result-file-match tappable">${text.replace(matched, `<span class="search-result-file-matched-text">${matched}</span>`)}</div>`;
}

function linkResult(title, snippets, { collapsed = false, focused = false } = {}) {
  return `
    <div class="tree-item search-result${collapsed ? " is-collapsed" : ""}">
      <div class="tree-item-self search-result-file-title is-clickable${focused ? " has-focus" : ""}" draggable="true">
        <div class="tree-item-icon collapse-icon${collapsed ? " is-collapsed" : ""}">${icon("right-triangle")}</div>
        <div class="tree-item-inner">${title}</div><div class="tree-item-flair-outer"><span class="tree-item-flair">${snippets.length}</span></div>
      </div>
      <div class="search-result-file-matches"${collapsed ? ' style="display: none"' : ""}>${snippets.join("")}</div>
    </div>`;
}

function linkSection(title, count, { collapsed = false } = {}) {
  const state = collapsed ? " is-collapsed" : "";
  return `<div class="tree-item-self is-clickable${state}" aria-label="Click to ${collapsed ? "expand" : "collapse"}"><span class="tree-item-icon collapse-icon${state}">${icon("right-triangle")}</span><div class="tree-item-inner">${title}</div>${count ? `<div class="tree-item-flair-outer"><span class="tree-item-flair">${count}</span></div>` : ""}</div>`;
}

const backlinkRows = linkResult("Rem — From sensor data to the queue", [
  linkMatch("A bounded pipeline keeps each consumer independent.", "pipeline"),
  linkMatch("The pipeline stages own independent buffers.", "pipeline"),
], { focused: true }) + linkResult("Queue design", [linkMatch("The pipeline starts at the sensor.", "pipeline")], { collapsed: true });

const mentionRows = linkResult("Field notes", [linkMatch("The pipeline is ready for field testing.", "pipeline")]);

function backlinkPane({ embedded = false } = {}) {
  const header = `<div class="nav-header"><div class="nav-buttons-container"><div class="clickable-icon nav-action-button" aria-label="Collapse results">${icon("list")}</div><div class="clickable-icon nav-action-button" aria-label="Show search filter">${icon("file-search")}</div></div><div class="search-input-container"><input type="search" placeholder="Search…" value="pipeline"><div class="search-input-clear-button"></div></div></div>`;
  return `${embedded ? "" : header}<div class="backlink-pane">
    ${linkSection("Linked mentions", 2)}
    ${embedded ? header : ""}
    <div class="search-result-container"><div class="search-results-children">${backlinkRows}</div></div>
    ${linkSection("Unlinked mentions", embedded ? 0 : 1, { collapsed: embedded })}
    <div class="search-result-container"><div class="search-results-children">${embedded ? "" : mentionRows}</div></div>
  </div>`;
}

function outgoingItem(title) {
  return `<div class="tree-item-self is-clickable outgoing-link-item" draggable="true"><div class="tree-item-inner">${title}</div></div>`;
}

const outgoingPane = `<div class="outgoing-link-pane">
  ${linkSection("Links", 2)}
  <div class="search-result-container">${outgoingItem("Rem — From sensor data to the queue")}${outgoingItem("Queue design")}</div>
  ${linkSection("Unlinked mentions", 0, { collapsed: true })}
  <div class="search-result-container"></div>
</div>`;

const backlinksFixture = {
  id: "backlinks",
  title: "Backlinks and outgoing links",
  frames: [
    { label: "Sidebar backlinks · linked and unlinked mentions, filter and actions", width: 340, height: 640,
      html: sideLeaf({ type: "backlink", content: `<div class="view-content">${backlinkPane()}</div>` }),
      force: [{ sel: ".search-result-file-match:first-child", states: ["hover"] }, { sel: ".search-result:nth-child(2) > .tree-item-self", states: ["focus", "focus-visible"] }] },
    { label: "Sidebar outgoing links · links and collapsed mentions", width: 340, height: 640,
      html: sideLeaf({ type: "outgoing-link", content: `<div class="view-content">${outgoingPane}</div>` }) },
    { label: "Embedded backlinks · note footer", width: 720, height: 680,
      html: rootLeaf({ type: "markdown", title: "Pipeline notes", content: `<div class="view-content"><div class="markdown-preview-view markdown-rendered" style="padding: 24px"><h1>Pipeline notes</h1><p>Sensor readings enter the <a class="internal-link" href="#">pipeline</a> through a bounded queue. Each stage owns one buffer.</p><div class="embedded-backlinks">${backlinkPane({ embedded: true })}</div></div></div>` }) },
  ],
};

/* ------------------------------------------------------------------------ */
/* PDF viewer                                                                  */
/* ------------------------------------------------------------------------ */

// The standalone, embed and popup wrappers follow the Obsidian 1.14.4 DOM.
// Simulate the PDF.js page and thumbnail pixels with fixed sample artwork.
function pdfPage(width) {
  return `<div class="page" data-page-number="1" style="width:${width}px; margin:16px auto">
    <div class="canvasWrapper">
      <div style="background:#fff; color:#151515; min-height:${Math.round(width * 1.29)}px; padding:24px;
                  font:14px/1.5 Georgia, serif">
        <strong style="color:#151515; font-size:18px">Research specimen</strong>
        <p>Specimen selection text and diagram</p>
        <div style="display:flex; gap:4px; height:56px">
          <div style="background:#268cc7; flex:1"></div>
          <div style="background:#ed522e; flex:1"></div>
          <div style="background:#42a666; flex:1"></div>
        </div>
      </div>
    </div>
  </div>`;
}

function pdfIcon(label, name) {
  return `<div class="clickable-icon" aria-label="${label}">${icon(name)}</div>`;
}

function pdfToolbar() {
  return `<div class="pdf-toolbar">
    <div class="pdf-toolbar-left">
      ${pdfIcon("Toggle sidebar", "file-text")}
      ${pdfIcon("Sidebar options", "chevron-down")}
      <div class="pdf-toolbar-spacer"></div>
      ${pdfIcon("Zoom out", "minus")}
      <div class="pdf-toolbar-divider"></div>
      ${pdfIcon("Zoom in", "plus")}
      ${pdfIcon("Display options", "chevron-down")}
      <div class="pdf-toolbar-spacer"></div>
      <input class="pdf-page-input" type="number" aria-label="Page number" value="1">
      <span class="pdf-page-numbers">/ 2</span>
    </div>
    <div class="pdf-toolbar-right"></div>
  </div>`;
}

function pdfFind() {
  return `<div class="pdf-findbar pdf-toolbar">
    <div class="pdf-search-wrapper">
      <div class="pdf-findbar-message"><span class="pdf-toolbar-label pdf-find-results-count">1 of 2</span></div>
      <div class="search-input-container global-search-input-container">
        <input type="search" aria-label="Find in PDF" value="specimen">
        <div class="search-input-clear-button" aria-label="Clear search"></div>
        <div class="input-right-decorator clickable-icon" aria-label="Match case">${icon("case-sensitive")}</div>
      </div>
      <button class="pdf-toolbar-button clickable-icon" aria-label="Previous result">${icon("arrow-up")}</button>
      <button class="pdf-toolbar-button clickable-icon" aria-label="Next result">${icon("arrow-down")}</button>
      <div class="clickable-icon pdf-findbar-settings-btn" aria-label="Search settings">${icon("settings")}</div>
      <div class="pdf-toolbar-divider"></div>
      ${pdfIcon("Close", "x")}
    </div>
  </div>`;
}

function pdfSidebar(view) {
  const pagePixels = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAqCAIAAABdg87FAAAAVklEQVR4nGP4T2PAMGoB8RaIkguItYBGYDhZEEA0INMCGgE6WqDWcxwrAkq9DdLDioBSTsvSsKJRC0YtGJoW0AiMWjBqwagFoxaMWjBqwagFoxZQBwAAU3MvgzwwdZMAAAAASUVORK5CYII=";
  const thumbnails = [1, 2].map(page => `<a href="#page=${page}">
    <div class="thumbnail${page === 1 ? " selected" : ""}" data-loaded="true" data-page-label="${page}"
      style="--thumbnail-width:92px; --thumbnail-height:118px">
      <img class="thumbnailImage" src="${pagePixels}" alt="">
    </div>
  </a>`).join("");
  return `<div class="pdf-sidebar-container" data-view="${view === "outline" ? "2" : "1"}">
    <div class="pdf-sidebar-content-wrapper">
      <div class="pdf-sidebar-content">
        <div class="pdf-thumbnail-view${view === "outline" ? " hidden" : ""}">${thumbnails}</div>
        <div class="pdf-outline-view${view === "outline" ? "" : " hidden"}">
          <div class="tree-item"><div class="tree-item-self mod-active"><div class="tree-item-inner">First specimen</div><div class="tree-item-flair">1</div></div></div>
          <div class="tree-item"><div class="tree-item-self"><div class="tree-item-inner">Second specimen</div><div class="tree-item-flair">2</div></div></div>
        </div>
      </div>
    </div>
    <div class="pdf-sidebar-resizer"></div>
  </div>`;
}

function pdfViewer({ width, sidebar, find = false }) {
  return `<div class="pdf-container" style="--findbar-height:40px">
    <div class="pdf-content-container${sidebar ? " sidebarOpen" : ""}${find ? " findbarOpen" : ""}">
      <div class="pdf-viewer-container" tabindex="0">
        <div class="pdfViewer">${pdfPage(width)}</div>
      </div>
      ${sidebar ? pdfSidebar(sidebar) : ""}
      ${find ? pdfFind() : ""}
    </div>
  </div>`;
}

function pdfLeaf(options) {
  return rootLeaf({
    type: "pdf",
    title: "Research specimen",
    content: `<div class="view-content">${pdfToolbar()}${pdfViewer(options)}</div>`,
  });
}

function pdfEmbed(width, height) {
  return `<div class="internal-embed pdf-embed" style="height:${height}px">
    ${pdfToolbar()}${pdfViewer({ width })}
  </div>`;
}

const pdf = {
  id: "pdf",
  title: "PDF viewer chrome",
  frames: [
    { label: "Standalone · thumbnails and find", width: 650, height: 460,
      html: pdfLeaf({ width: 340, sidebar: "thumbs", find: true }),
      force: [{ sel: ".pdf-thumbnail-view a:nth-child(2)", states: ["focus", "focus-visible"] }] },
    { label: "Narrow split · outline and find", width: 340, height: 420,
      html: pdfLeaf({ width: 176, sidebar: "outline", find: true }) },
    { label: "Note embed", width: 540, height: 360,
      html: `<div class="markdown-rendered">${pdfEmbed(340, 360)}</div>` },
    { label: "Link preview", width: 420, height: 320,
      html: `<div class="popover hover-popover" style="position:relative; inset:auto; opacity:1; width:100%; max-height:none">
        ${pdfEmbed(340, 320)}
      </div>` },
  ],
};

export const FIXTURES = [tabbar, graph, find, notice, empty, links, explorerFixture, statusBar, overlays, search, backlinksFixture, pdf];

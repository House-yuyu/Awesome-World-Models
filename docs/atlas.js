"use strict";

const $ = id => document.getElementById(id);
const icons = {
  search: "M20 20l-4.6-4.6M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0",
  bookmark: "M6 3h12a1 1 0 0 1 1 1v17l-7-4.7L5 21V4a1 1 0 0 1 1-1Z",
  github: "M12 .7a11.6 11.6 0 0 0-3.67 22.6c.58.11.8-.25.8-.56v-2.16c-3.23.69-3.92-1.36-3.92-1.36-.53-1.34-1.3-1.7-1.3-1.7-1.06-.72.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.04 1.78 2.72 1.27 3.38.97.1-.74.4-1.26.74-1.54-2.58-.29-5.29-1.29-5.29-5.73 0-1.27.46-2.31 1.19-3.12-.12-.3-.52-1.48.12-3.08 0 0 .97-.31 3.19 1.19 1.86-.52 3.98-.52 5.84 0 2.21-1.5 3.19-1.19 3.19-1.19.63 1.6.23 2.78.11 3.08.75.81 1.19 1.85 1.19 3.12 0 4.46-2.72 5.43-5.31 5.72.42.36.8 1.07.8 2.16v3.14c0 .31.21.67.81.56A11.6 11.6 0 0 0 12 .7Z",
  paper: "M5 3h9l5 5v13H5Z M14 3v6h5M8.5 12.5h7m-7 4h5",
  code: "m7 6-6 6 6 6m10-12 6 6-6 6m-3-15-4 18",
  layers: "m12 2 10 5-10 5L2 7Zm-10 10 10 5 10-5M2 17l10 5 10-5",
  left: "m14 6-6 6 6 6", right: "m10 6 6 6-6 6", down: "m6 9 6 6 6-6",
  sliders: "M3 6h4m4 0h10M3 12h11m4 0h3M3 18h3m4 0h11M9 4a2 2 0 1 1 0 4 2 2 0 1 1 0-4M16 10a2 2 0 1 1 0 4 2 2 0 1 1 0-4M8 16a2 2 0 1 1 0 4 2 2 0 1 1 0-4",
  sort: "M3 6h12M3 12h8M3 18h5M18 5v14m-4-4 4 4 4-4",
  close: "m6 6 12 12M6 18 18 6",
  globe: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3c5.5 5.6 5.5 12.4 0 18-5.5-5.6-5.5-12.4 0-18",
  box: "m12 2 9 5v10l-9 5-9-5V7Zm0 10 9-5m-9 5L3 7m9 5v10"
};

function icon(name) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const path = document.createElementNS(ns, "path");
  svg.setAttribute("class", "icon");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", icons[name]);
  path.setAttribute("fill", name === "github" ? "currentColor" : "none");
  path.setAttribute("stroke", name === "github" ? "none" : "currentColor");
  path.setAttribute("stroke-width", "1.8");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  svg.append(path);
  return svg;
}

document.querySelectorAll("[data-icon]").forEach(el => el.prepend(icon(el.dataset.icon)));

function el(tag, className = "", ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function button(className, action, ...content) {
  const node = el("button", className, ...content);
  node.type = "button";
  node.onclick = action;
  return node;
}

function link(url, ...children) {
  if (!/^https?:\/\//i.test(url)) return el("span", "", ...children);
  const anchor = el("a", "", ...children);
  anchor.href = url;
  anchor.target = "_blank";
  anchor.rel = "noopener";
  return anchor;
}

// The collection artwork uses a three-column sprite, in this order.
const artwork = {
  robotics: ["Robotics", "#e1f5f3", "#086966"],
  interactive: ["Interactive Worlds", "#f1eaff", "#6744ad"],
  generative: ["Autonomous Driving", "#ffeddd", "#995220"],
  medical: ["Medicine & Biology", "#e1f4ea", "#1f724d"],
  "eo-forecast": ["Earth Observation", "#e6efff", "#265ba0"],
  foundations: ["Foundations", "#e0edff", "#2d5e9a"],
  social: ["Social & Multi-Agent", "#fbe6f3", "#963668"],
  physics: ["Physics & Weather", "#e0f4fa", "#105d78"],
  "video-spatial": ["Video & Spatial", "#fff0e1", "#914a21"],
  "bench-general": ["Benchmarks", "#e7edff", "#354e9c"],
  survey: ["Surveys", "#fff2d8", "#7d5810"]
};

const storageKey = "world-model-atlas.saved.v1";
const batchSize = 20;
const filterFields = $("filterForm").elements;
const atlasURL = "https://raw.githubusercontent.com/House-yuyu/Awesome-World-Models/main/docs/catalog.json";
const emptyFilters = { group: "", category: "", status: "", scope: "", venue: "" };
let filters = { ...emptyFilters };
let page = "explore";
let saved = new Set();
let limit = batchSize;
let results = [];
let papers = [];
let collections = [];
let byCategory = new Map();
let toastTimer;

try {
  saved = new Set(JSON.parse(localStorage.getItem(storageKey) || "[]"));
} catch {
  // Private browsing may block storage. The in-memory list still works.
}

function hasCode(paper) {
  return paper.code_url && (!paper.code_status || paper.code_status === "released");
}

function cover(group) {
  const art = el("div", "art");
  art.style.setProperty("--x", (group.slot % 3) * 50 + "%");
  art.style.setProperty("--y", Math.floor(group.slot / 3) * 100 / 3 + "%");
  return art;
}

function notify(message) {
  clearTimeout(toastTimer);
  $("notice").textContent = message;
  $("notice").hidden = false;
  toastTimer = setTimeout(() => { $("notice").hidden = true; }, 2500);
}

function savedCount() {
  const n = papers.filter(p => saved.has(p.paper_url)).length;
  $("savedCount").textContent = n;
  $("savedCount").hidden = n === 0;
}

function saveButton(paper) {
  const url = paper.paper_url;
  const btn = button("save", () => {
    if (saved.has(url)) saved.delete(url);
    else saved.add(url);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...saved]));
    } catch {
      notify("Saving is available for this tab only.");
    }
    savedCount();
    document.querySelectorAll(".save").forEach(other => {
      if (other.dataset.paper === url) updateSaveButton(other, paper);
    });
    if (page === "saved") refreshList(false);
  }, icon("bookmark"));
  btn.dataset.paper = url;
  updateSaveButton(btn, paper);
  return btn;
}

function updateSaveButton(btn, paper) {
  const active = saved.has(paper.paper_url);
  btn.setAttribute("aria-pressed", String(active));
  btn.title = active ? "Remove from saved" : "Save paper";
  btn.setAttribute("aria-label", btn.title + " · " + paper.model);
}

function metadata(paper) {
  const group = byCategory.get(paper.category);
  const tag = el("span", "tag", group.name);
  tag.style.setProperty("--fg", group.fg);
  tag.style.setProperty("--bg", group.bg);
  const venue = paper.venue + " " + paper.year;
  const publication = paper.publication_url ? link(paper.publication_url, venue) : venue;
  const row = el("div", "meta", tag, el("span", "", publication));
  if (paper.publication_status === "accepted") row.append(el("span", "", "Accepted"));
  if (paper.scope && paper.scope !== "CORE") {
    row.append(el("span", "", paper.scope === "RELATED" ? "Related work" : "Background"));
  }
  return row;
}

function resources(paper) {
  const row = el("div", "links");
  const used = new Set();
  function add(url, symbol, label) {
    if (!url || used.has(url)) return;
    used.add(url);
    row.append(link(url, icon(symbol), label));
  }
  const labels = {
    partial: "Partial code", "data-only": "Data", "repository-only": "Repository",
    unreleased: "Repository (code pending)", unverified: "Repository (unverified)"
  };
  add(paper.paper_url, "paper", "Paper");
  add(paper.code_url, paper.code_status === "data-only" ? "box" : "github", labels[paper.code_status] || "Code");
  add(paper.project_url, "globe", "Project");
  for (const item of paper.resources || []) add(item.url, "box", item.label);
  return row;
}

function details(paper) {
  const group = byCategory.get(paper.category);
  $("model").textContent = paper.model;
  const title = el("h2", "", paper.title);
  title.id = "detailTitle";
  const body = el("p", "", paper.summary || paper.focus);
  const links = resources(paper);
  links.append(saveButton(paper));
  const info = $("info");
  info.replaceChildren(title, metadata(paper), body);
  if (Object.keys(group.categories).length > 1) {
    info.append(el("p", "", el("strong", "", "Topic · "), group.categories[paper.category]));
  }
  if (paper.code_status === "unverified" && !paper.code_url) {
    info.append(el("p", "", "Implementation availability is unverified."));
  }
  info.append(links);
  $("detail").showModal();
}

function paperRow(paper) {
  const title = el("h3", "", button("", () => details(paper), paper.title));
  const description = el("p", "");
  if (!paper.title.toLowerCase().includes(paper.model.toLowerCase())) {
    description.append(el("strong", "", paper.model), " · ");
  }
  description.append(paper.focus);
  return el("article", "paper", metadata(paper), title, description, resources(paper), saveButton(paper));
}

function highlightCollection() {
  for (const card of $("collections").children) {
    card.setAttribute("aria-pressed", String(card.dataset.group === filters.group));
  }
}

function showCollections() {
  const cards = collections.map(group => {
    const card = button("collection", () => {
      filters.group = filters.group === group.id ? "" : group.id;
      filters.category = "";
      refreshList();
      if ($("collections").classList.contains("all")) $("library").scrollIntoView();
    }, cover(group), el("strong", "", group.name), el("small", "", group.count + (group.count === 1 ? " paper" : " papers")));
    card.dataset.group = group.id;
    card.title = group.heading;
    return card;
  });
  const all = button("collection resetCollection", () => {
    clearAll();
    $("library").scrollIntoView();
  }, cover({ slot: 11 }), el("strong", "", "All papers"), el("small", "", papers.length + " papers"));
  all.dataset.group = "";
  $("collections").replaceChildren(...cards, all);
  highlightCollection();
}

function carouselControls() {
  const list = $("collections");
  const end = list.scrollWidth - list.clientWidth;
  $("prev").disabled = list.scrollLeft < 3;
  $("next").disabled = list.scrollLeft >= end - 3;
  $("prev").hidden = $("next").hidden = list.classList.contains("all");
}

function slide(direction) {
  const list = $("collections");
  const step = list.children[1].offsetLeft - list.children[0].offsetLeft;
  const amount = Math.max(1, Math.round(list.clientWidth / step));
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  list.scrollBy({ left: step * amount * direction, behavior: reduceMotion ? "instant" : "smooth" });
}

function showRoutes(routes, byURL) {
  const nodes = [];
  for (const route of routes) {
    const group = collections.find(item => item.anchor === route.anchor);
    const coverTitle = el("div", "cover", cover(group), el("h3", "", route.question));
    const list = el("ol");
    for (const url of route.papers) {
      const p = byURL.get(url);
      list.append(el("li", "", button("", () => details(p), p.model), el("p", "", p.focus)));
    }
    const browse = button("link", () => {
      location.hash = "explore/" + group.id;
    }, "Browse " + group.name);
    nodes.push(el("article", "route", coverTitle, list, browse));
  }
  $("routes").replaceChildren(...nodes);
}

function clearAll() {
  filters = { ...emptyFilters };
  $("code").checked = false;
  $("query").value = "";
  $("year").value = "";
  refreshList();
}

function syncChips() {
  const active = $("active");
  active.replaceChildren();
  let n = 0;
  for (const [key, value] of Object.entries(filters)) {
    if (!value) continue;
    n++;
    let label = value;
    if (key === "group") label = byCategory.get(value).label;
    if (key === "category") label = byCategory.get(value).categories[value];
    if (key === "status" || key === "scope") label = value[0].toUpperCase() + value.slice(1).toLowerCase();
    const chip = button("chip", () => {
      filters[key] = "";
      if (key === "group") filters.category = "";
      refreshList();
    }, label, icon("close"));
    chip.setAttribute("aria-label", "Remove filter " + label);
    active.append(chip);
  }
  $("filterCount").hidden = !n;
  $("filterCount").textContent = n;
  if (n) active.append(button("link", clearAll, "Clear all"));
}

const order = {
  recent: (a, b) => (b.added_date || "").localeCompare(a.added_date || ""),
  new: (a, b) => b.year - a.year || (b.published_date || "").localeCompare(a.published_date || ""),
  old: (a, b) => a.year - b.year || (a.published_date || "").localeCompare(b.published_date || ""),
  name: (a, b) => a.model.localeCompare(b.model, "en", { numeric: true })
};

function showRows(start = 0) {
  const list = $("papers");
  if (!start) list.replaceChildren();
  if (!results.length) {
    const noSaved = page === "saved" && $("savedCount").hidden;
    const message = noSaved ? "Use the bookmark on a paper to keep it here on this device." : "Try another search or clear your filters.";
    const action = noSaved ? () => { location.hash = "explore"; } : clearAll;
    list.append(el("div", "empty", el("h3", "", noSaved ? "No saved papers yet" : "No matching papers"),
      el("p", "", message), button("link", action, noSaved ? "Explore papers" : "Clear search and filters")));
  }
  list.append(...results.slice(start, limit).map(paperRow));
  $("loadMore").hidden = results.length <= limit;
  $("count").textContent = results.length;
}

function refreshList(resetLimit = true) {
  const query = $("query").value.trim().toLowerCase();
  $("clearSearch").hidden = !$("query").value;
  document.querySelector("kbd").hidden = Boolean(query);
  const terms = query.split(/\s+/);
  const year = $("year").value;
  const code = $("code").checked;
  if (resetLimit) limit = batchSize;
  results = papers.filter(p => {
    if (page === "saved" && !saved.has(p.paper_url)) return false;
    if (year && String(p.year) !== year) return false;
    if (code && !hasCode(p)) return false;
    if (filters.group && filters.group !== byCategory.get(p.category).id) return false;
    if (filters.category && filters.category !== p.category) return false;
    if (filters.venue && filters.venue !== p.venue) return false;
    if (filters.scope && filters.scope !== p.scope) return false;
    if (filters.status && filters.status !== (p.publication_status || "published")) return false;
    return terms.every(term => p.search.includes(term));
  }).sort(order[$("sort").value]);
  highlightCollection();
  syncChips();
  showRows();
}

function topics() {
  const group = byCategory.get(filterFields.group.value);
  const categories = Object.entries(group?.categories || {});
  $("subgroup").hidden = categories.length <= 1;
  filterFields.category.replaceChildren(new Option("All topics", ""));
  if (categories.length > 1) {
    for (const [value, label] of categories) filterFields.category.add(new Option(label, value));
  }
}

function openFilters() {
  filterFields.group.value = filters.group;
  topics();
  for (const [field, value] of Object.entries(filters)) filterFields[field].value = value;
  $("filters").showModal();
}

function navigate() {
  const [view, group] = location.hash.slice(1).split("/");
  page = ["paths", "saved"].includes(view) ? view : "explore";
  for (const anchor of document.querySelectorAll("nav a")) {
    if (anchor.dataset.page === page) anchor.setAttribute("aria-current", "page");
    else anchor.removeAttribute("aria-current");
  }
  $("browse").hidden = page !== "explore";
  $("paths").hidden = page !== "paths";
  $("library").hidden = page === "paths";
  $("paperTitle").textContent = page === "saved" ? "Saved papers" : "Papers";
  $("query").placeholder = page === "saved" ? "Search saved papers…" : "Search papers, models, or topics…";
  const search = $("query").value;
  clearAll();
  if (page === "explore" && view === "search") {
    $("query").value = search;
    refreshList();
    $("query").focus();
  } else if (page === "explore" && byCategory.has(group)) {
    filters.group = byCategory.get(group).id;
    refreshList();
    $("library").scrollIntoView();
  } else if (view === "library") {
    $("library").scrollIntoView();
  } else {
    window.scrollTo(0, 0);
  }
  carouselControls();
}

function bindActions() {
  $("query").oninput = () => {
    if (page === "paths") location.hash = "search";
    else refreshList();
  };
  $("clearSearch").onclick = () => {
    $("query").value = "";
    refreshList();
    $("query").focus();
  };
  $("search").onsubmit = event => {
    event.preventDefault();
    if (page === "paths") location.hash = "search";
    else $("library").scrollIntoView();
  };
  document.addEventListener("keydown", event => {
    if (event.key !== "/" || event.target === $("query") || document.querySelector("dialog[open]")) return;
    event.preventDefault();
    $("query").focus();
  });
  $("year").onchange = $("code").onchange = $("sort").onchange = () => refreshList();
  $("filter").onclick = openFilters;
  filterFields.group.onchange = topics;
  $("filterForm").onsubmit = event => {
    event.preventDefault();
    filters = Object.fromEntries(new FormData(event.target));
    $("filters").close();
    refreshList();
  };
  $("reset").onclick = () => {
    $("filters").close();
    clearAll();
  };
  for (const dialog of document.querySelectorAll("dialog")) {
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.addEventListener("click", event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
  }
  $("loadMore").onclick = () => {
    const start = limit;
    limit += batchSize;
    showRows(start);
    $("papers").children[start]?.querySelector("h3 button").focus({ preventScroll: true });
  };
  $("collections").onscroll = carouselControls;
  $("showAll").onclick = () => {
    const expanded = $("collections").classList.toggle("all");
    $("showAll").textContent = expanded ? "Show less" : "View all";
    $("showAll").setAttribute("aria-expanded", String(expanded));
    carouselControls();
  };
  $("next").onclick = () => slide(1);
  $("prev").onclick = () => slide(-1);
  window.addEventListener("resize", carouselControls);
  window.addEventListener("hashchange", navigate);
}

function loadData(data) {
  papers = data.papers;
  collections = data.collections;
  byCategory = new Map();
  for (const group of collections) {
    group.id = Object.keys(group.categories)[0];
    const art = artwork[group.id];
    group.slot = art ? Object.keys(artwork).indexOf(group.id) : 11;
    [group.name, group.bg, group.fg] = art || [group.label, "#e1f5f1", "#006f69"];
    for (const category of Object.keys(group.categories)) byCategory.set(category, group);
  }
  collections.sort((a, b) => a.slot - b.slot);
  for (const p of papers) {
    const group = byCategory.get(p.category);
    p.search = [p.model, p.title, p.venue, p.year, group.heading, group.name, group.categories[p.category],
      p.focus, p.arxiv_id, p.tags, p.summary, p.paper_url].join(" ").toLowerCase();
  }
  function stat(symbol, n, label) {
    return el("span", "", icon(symbol), el("b", "", String(n)), label);
  }
  $("stats").replaceChildren(stat("paper", papers.length, "papers"), stat("layers", collections.length, "collections"),
    stat("code", papers.filter(hasCode).length, "with code"));
  $("updated").textContent = "Catalog updated " + new Date(data.updated + "T00:00:00Z").toLocaleDateString("en-US",
    { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const year = $("year").value;
  $("year").replaceChildren(new Option("All years", ""));
  for (const y of [...new Set(papers.map(p => p.year))].sort((a, b) => b - a)) $("year").add(new Option(y, y));
  if (year) $("year").value = year;
  filterFields.group.replaceChildren(new Option("All collections", ""));
  for (const group of collections) filterFields.group.add(new Option(group.label, group.id));
  filterFields.venue.replaceChildren(new Option("All venues", ""));
  for (const venue of [...new Set(papers.map(p => p.venue))].sort()) filterFields.venue.add(new Option(venue, venue));
  showCollections();
  showRoutes(data.paths, new Map(papers.map(p => [p.paper_url, p])));
  savedCount();
  $("loading").hidden = true;
}

async function getCatalog(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("Cannot load catalog");
  const data = await response.json();
  const categories = new Set(data.collections.flatMap(group => Object.keys(group.categories)));
  const paperURLs = new Set(data.papers.map(p => p.paper_url));
  if (!data.papers.length || data.papers.some(p => !categories.has(p.category)) ||
      data.paths.some(route => route.papers.some(url => !paperURLs.has(url)))) {
    throw new Error("Inconsistent paper index");
  }
  return data;
}

async function start() {
  // Render the bundled snapshot immediately. Independent deployments can follow main.
  const local = await getCatalog("catalog.json").catch(() => null);
  const data = local || await getCatalog(atlasURL);
  const snapshot = JSON.stringify(data);
  loadData(data);
  bindActions();
  navigate();
  if (local && location.protocol === "https:" && !location.hostname.endsWith(".github.io")) {
    const latest = await getCatalog(atlasURL).catch(() => null);
    if (latest && latest.updated >= local.updated && JSON.stringify(latest) !== snapshot) {
      loadData(latest);
      refreshList();
      carouselControls();
    }
  }
}

start().catch(() => {
  $("loading").hidden = false;
  $("loading").replaceChildren("The index could not load. ",
    link("https://github.com/House-yuyu/Awesome-World-Models#explore", "Read the catalog on GitHub"));
});

"use strict";

const one = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const english = new URLSearchParams(location.search).get("lang") === "en";
const language = one("#language");
function languageLink() {
  const path = new URL(location.href);
  if (english) path.searchParams.delete("lang");
  else path.searchParams.set("lang", "en");
  language.href = path.href;
}
languageLink();
window.addEventListener("hashchange", languageLink);
if (english) {
  document.documentElement.lang = "en";
  language.textContent = "中文";
  language.lang = language.hreflang = "zh-CN";
  one("link[rel=canonical]").href = one("link[hreflang=en]").href;
  one('meta[property="og:url"]').content = one("link[rel=canonical]").href;

  // Keep syntax coloring, icons, line breaks and the original copy targets.
  for (const el of all("[data-en]")) {
    const text = Array.from(el.childNodes).find(node => node.nodeType === Node.TEXT_NODE && node.data.trim());
    if (text) text.data = text.data.replace(text.data.trim(), () => el.dataset.en);
  }
  for (const attr of ["aria-label", "alt", "title", "content", "desc"]) {
    const key = "data-en-" + attr;
    for (const el of all("[" + key + "]")) el.setAttribute(attr === "desc" ? "data-desc" : attr, el.getAttribute(key));
  }
  for (const span of all(".local")) span.hidden = span.lang !== "en";
  for (const el of all('a[href^="docs/"], a[href^="live/"], iframe[src^="live/"]')) {
    const attr = el.tagName === "IFRAME" ? "src" : "href";
    const target = new URL(el[attr]);
    target.searchParams.set("lang", "en");
    el[attr] = target.href;
  }
}

const menu = one("#menu");
const nav = one("#nav");
function showMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
}
menu.addEventListener("click", () => showMenu(!nav.classList.contains("open")));
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    showMenu(false);
    menu.focus();
  }
});

const examples = all("[data-sample]");
for (const tab of examples) {
  tab.addEventListener("click", () => {
    for (const item of examples) {
      const active = item === tab;
      item.setAttribute("aria-pressed", String(active));
      document.getElementById(item.dataset.sample).hidden = !active;
    }
  });
}

let feedback;
for (const button of all("[data-copy]")) {
  button.addEventListener("click", async () => {
    const target = document.getElementById(button.dataset.copy);
    const status = one("#toast");
    try {
      await navigator.clipboard.writeText(target.textContent);
      status.textContent = english ? "Copied" : "已复制到剪贴板";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(target);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = english ? "Text selected. Copy it manually." : "已选中内容，请手动复制";
    }
    clearTimeout(feedback);
    feedback = setTimeout(() => {status.textContent = "";}, 2000);
  });
}

const views = all("[data-img]");
const viewer = one("dialog");
let current = 0;
function showImage(index) {
  current = (index + views.length) % views.length;
  const tab = views[current];
  views.forEach(item => item.setAttribute("aria-pressed", String(item === tab)));
  for (const image of [one("#preview"), one("#full")]) {
    image.src = tab.dataset.img;
    image.alt = "Grandeur " + tab.textContent;
  }
  one(".shot figcaption").textContent = tab.dataset.desc;
  one("#count").textContent = tab.textContent + "  ·  " + (current + 1) + " / " + views.length;
  one(".picture").scrollLeft = 0;
}
views.forEach((tab, i) => tab.addEventListener("click", () => showImage(i)));
one("#expand").addEventListener("click", () => {
  showImage(current);
  viewer.showModal();
});
one("#prev").addEventListener("click", () => showImage(current - 1));
one("#next").addEventListener("click", () => showImage(current + 1));
one("#close").addEventListener("click", () => viewer.close());
viewer.addEventListener("click", e => {if (e.target === viewer) viewer.close();});
viewer.addEventListener("keydown", e => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    showImage(current + (e.key === "ArrowLeft" ? -1 : 1));
  }
});

// The video stays idle until the visitor plays it or chooses a chapter.
const film = one("#sample-data");
const chapters = all("[data-time]");
function updateChapter() {
  for (const [i, button] of chapters.entries()) {
    const active = film.currentTime >= Number(button.dataset.time) &&
      (!chapters[i + 1] || film.currentTime < Number(chapters[i + 1].dataset.time));
    if (active) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  }
}
for (const button of chapters) {
  button.addEventListener("click", () => {
    film.currentTime = Number(button.dataset.time);
    film.play().catch(() => film.focus());
  });
}
film.addEventListener("timeupdate", updateChapter);
updateChapter();

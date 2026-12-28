"use strict";

const one = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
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
      status.textContent = "已复制到剪贴板";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(target);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = "已选中内容，请手动复制";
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

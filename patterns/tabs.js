class PonchoTabs extends HTMLElement {
  connectedCallback() {
    if ("ready" in this.dataset) return;
    const panels = [...this.children].filter((el) => el.classList.contains("doc-tab"));
    if (panels.length < 2) return;
    const list = document.createElement("div");
    list.className = "doc-tabs__list";
    list.setAttribute("role", "tablist");
    list.setAttribute("aria-label", this.dataset.label ?? "");
    this.tabs = panels.map((panel, i) => {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "tab";
      tab.id = `${panel.id}-tab`;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", panel.id);
      tab.textContent = panel.querySelector(":scope > .doc-tab__label")?.textContent ?? `Tab ${i + 1}`;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", tab.id);
      panel.tabIndex = 0;
      list.append(tab);
      return tab;
    });
    this.panels = panels;
    list.addEventListener("click", (e) => {
      const i = this.tabs.indexOf(e.target.closest('[role="tab"]'));
      if (i >= 0) this.select(i, false);
    });
    list.addEventListener("keydown", (e) => {
      const i = this.tabs.indexOf(document.activeElement);
      const n = this.tabs.length;
      const next = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (i < 0 || next === undefined) return;
      e.preventDefault();
      this.select(next, true);
    });
    panels[0].before(list);
    this.onHash = () => this.openHash();
    addEventListener("hashchange", this.onHash);
    this.select(0, false);
    this.openHash();
    this.dataset.ready = "";
  }

  disconnectedCallback() {
    if (this.onHash) removeEventListener("hashchange", this.onHash);
  }

  openHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const target = document.getElementById(id);
    const i = this.panels.findIndex((p) => p === target || p.contains(target));
    if (i >= 0) this.select(i, false);
  }

  select(i, focus) {
    this.tabs.forEach((tab, j) => {
      const on = i === j;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      this.panels[j].hidden = !on;
    });
    if (focus) this.tabs[i].focus();
  }
}

if (!customElements.get("poncho-tabs")) customElements.define("poncho-tabs", PonchoTabs);

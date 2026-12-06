class CollectionStudio extends HTMLElement {
  private events?: AbortController;

  connectedCallback() {
    this.events = new AbortController();
    const { signal } = this.events;
    const tabs = [...this.querySelectorAll<HTMLAnchorElement>(".collection-switch a[data-filter]")];
    const panels = [...this.querySelectorAll<HTMLElement>("[data-workspace]")];
    const show = (name: string, animate = false) => {
      const index = tabs.findIndex(tab => tab.dataset.filter === name);
      if (index < 0) return;
      for (const panel of panels) {
        panel.hidden = panel.dataset.workspace !== name;
        if (!panel.hidden && animate && !matchMedia("(prefers-reduced-motion: reduce)").matches)
          panel.animate([{opacity:.35,transform:"translateY(5px)"},{opacity:1,transform:"none"}], {duration:320,easing:"cubic-bezier(.2,.8,.2,1)"});
      }
      tabs.forEach((tab,i) => i === index ? tab.setAttribute("aria-current","true") : tab.removeAttribute("aria-current"));
      this.querySelector<HTMLElement>(".collection-switch")!.style.setProperty("--tab", String(index));
      this.setAttribute("data-current", name);
      document.dispatchEvent(new Event("portfolio:workspacechange"));
    };
    const fromHash = () => show(location.hash === "#writing" ? "writing" : location.hash.split("/")[0] === "#work" ? "projects" : "mix");
    this.querySelector<HTMLAnchorElement>("[data-show-projects]")?.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.pushState(history.state, "", "#work");
      show("projects", true);
      const heading = this.querySelector<HTMLElement>(".reel-header h1");
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({preventScroll:true});
      }
      window.scrollTo({top:0, behavior:"instant"});
    }, {signal});
    const skip = this.closest(".desk-page")?.querySelector<HTMLAnchorElement>(".desk-skip");
    skip?.addEventListener("click", event => {
      const heading = panels.find(panel => !panel.hidden)?.querySelector<HTMLElement>("h1, h2");
      if (!heading) return;
      event.preventDefault();
      heading.tabIndex = -1;
      heading.focus();
    }, {signal});
    for (const tab of tabs) {
      tab.addEventListener("click", event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const name = tab.dataset.filter!;
        if (this.dataset.current === name) return;
        const url = new URL(location.href);
        url.hash = name === "projects" ? "work" : name === "writing" ? "writing" : "desk";
        history.replaceState(history.state, "", url);
        show(name, true);
        if (name === "mix") this.querySelector("#desk")?.scrollIntoView({behavior:"instant"});
        else if (this.getBoundingClientRect().top < 0) window.scrollTo({top:0,behavior:"instant"});
      },{signal});
    }
    window.addEventListener("hashchange", fromHash, {signal});
    document.addEventListener("astro:page-load", fromHash, {signal});
    document.addEventListener("portfolio:viewchange", fromHash, {signal});
    fromHash();
  }

  disconnectedCallback() { this.events?.abort(); }
}
if (!customElements.get("collection-studio")) customElements.define("collection-studio", CollectionStudio);

import { navigate } from "astro:transitions/client";
import { caseUrl } from "../lib/project-navigation";

class ProjectGallery extends HTMLElement {
  private events?: AbortController;

  connectedCallback() {
    this.events = new AbortController();
    const { signal } = this.events;
    const rows = [...this.querySelectorAll<HTMLDetailsElement>(".project-row")];
    const filters = this.querySelector<HTMLDetailsElement>(".project-filters")!;
    const selects = [...filters.querySelectorAll("select")];
    const links = [...this.querySelectorAll<HTMLAnchorElement>("[data-case]")];
    const status = this.querySelector<HTMLElement>(".project-result")!;
    const reset = this.querySelector<HTMLButtonElement>("button[data-clear][hidden]")!;
    const cardFor = (link: HTMLElement) => link.closest<HTMLElement>(".project-row,.project-feature")!;
    const refreshLinks = () => {
      const search = new URLSearchParams(location.search);
      for (const link of links) link.href = caseUrl(link.dataset.case!, cardFor(link).id, search);
    };
    const applyFilters = () => {
      let count = 0;
      const active = selects.filter(s => s.value);
      for (const row of rows) {
        row.hidden = active.some(s => !(row.dataset[s.name] ?? "").split(" ").includes(s.value));
        if (!row.hidden) count++;
      }
      filters.querySelector("[data-filter-count]")!.textContent = active.length ? " · " + active.length : "";
      status.textContent = active.length ? count + " of " + rows.length + " projects" : "";
      reset.hidden = count > 0;
    };
    const restore = () => {
      const url = new URL(location.href);
      for (const select of selects) select.value = url.searchParams.get(select.name) ?? "";
      applyFilters();
      const slug = url.searchParams.get("open") ?? url.hash.replace(/^#project-/, "");
      for (const row of rows) row.open = !row.hidden && row.dataset.slug === slug;
      const returned = document.getElementById(url.hash.slice(1));
      if (returned?.matches(".project-row,.project-feature") && this.contains(returned)) returned.classList.add("opening-work");
      refreshLinks();
    };
    const changeFilters = () => {
      const url = new URL(location.href);
      for (const select of selects) {
        if (select.value) url.searchParams.set(select.name,select.value);
        else url.searchParams.delete(select.name);
      }
      applyFilters();
      if (rows.some(row => row.open && row.hidden)) {
        url.searchParams.delete("open");
        url.searchParams.delete("side");
        rows.filter(row=>row.hidden).forEach(row=>row.open=false);
      }
      url.hash = "";
      history.replaceState(history.state,"",url);
      refreshLinks();
    };
    const restoreAnchor = () => {
      if (document.documentElement.dataset.view !== "playground") return;
      const target = document.getElementById(location.hash.slice(1));
      if (!target || !this.contains(target)) return;
      const focus = target.matches("details") ? target.querySelector("summary") : target.querySelector(".feature-link") ?? target;
      if (focus instanceof HTMLElement && focus.matches("summary,a")) focus.focus({preventScroll:true});
      target.scrollIntoView({block:"start",behavior:"instant"});
    };
    this.addEventListener("toggle",event=>{
      const row = event.target;
      if (row instanceof HTMLDetailsElement && !row.open) row.querySelector("video")?.pause();
    },{capture:true,signal});
    this.addEventListener("change", event => {
      if (event.target instanceof HTMLSelectElement && filters.contains(event.target)) changeFilters();
    },{signal});
    this.addEventListener("click", event => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest("[data-clear]")) {
        selects.forEach(s=>s.value="");
        changeFilters();
        filters.open=false;
        filters.querySelector("summary")!.focus({preventScroll:true});
      }
      const summary = target.closest("summary");
      const row = summary?.closest<HTMLDetailsElement>(".project-row");
      if (row && summary === row.firstElementChild) {
        const url = new URL(location.href);
        for (const other of rows) if (other!==row && other.open) other.open=false;
        if (row.open) url.searchParams.delete("open");
        else url.searchParams.set("open",row.dataset.slug!);
        url.searchParams.delete("side");
        url.hash="";
        history.replaceState(history.state,"",url);
        refreshLinks();
        document.dispatchEvent(new Event("portfolio:evidence"));
      }
      const link = target.closest<HTMLAnchorElement>("a[data-case]");
      if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
        const card = cardFor(link);
        const url = new URL(location.href);
        url.hash = card.id;
        history.replaceState(history.state,"",url);
        this.querySelectorAll(".opening-work").forEach(el => el.classList.remove("opening-work"));
        card.classList.add("opening-work");
        event.preventDefault();
        url.searchParams.sort();
        void navigate(link.href, { sourceElement:link, state:{ projectOrigin:url.href } });
      }
    },{signal});
    document.addEventListener("pointerdown", e=>{
      if(filters.open && e.target instanceof Node && !filters.contains(e.target)) filters.open=false;
    },{signal});
    filters.addEventListener("keydown", e=>{
      if(e.key==="Escape"){filters.open=false; filters.querySelector("summary")!.focus();}
    },{signal});
    document.addEventListener("portfolio:evidence",refreshLinks,{signal});
    document.addEventListener("portfolio:viewchange", restore,{signal});
    document.addEventListener("astro:after-swap", restore,{signal});
    document.addEventListener("astro:page-load", () => {restore();restoreAnchor();},{signal});
    window.addEventListener("popstate",restore,{signal});
    restore();
    this.dataset.ready = "";
  }
  disconnectedCallback(){this.events?.abort();}
}
if(!customElements.get("project-gallery")) customElements.define("project-gallery",ProjectGallery);

import type { StationScene } from "./scene";
import type { Policy } from "../../lib/escalator/model";

const initialAngle = -.34;
const limit = (angle: number) => Math.max(-.55, Math.min(1, angle));

class StationModel extends HTMLElement {
  private events?: AbortController;

  connectedCallback() {
    const events = this.events = new AbortController();
    const { signal } = events;
    const canvas = this.querySelector("canvas")!;
    const marker = this.querySelector<HTMLElement>(".follow")!;
    const counter = this.querySelector<HTMLElement>("[data-count]")!;
    const pause = this.querySelector<HTMLButtonElement>("[data-pause]")!;
    const buttons = this.querySelectorAll<HTMLButtonElement>("[data-rule]");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let paused = motion.matches, visible = false, frame = 0, last = 0;
    let angle = initialAngle, target = angle;
    let model: StationScene | undefined;
    let loading = false;
    const playState = () => {
      this.toggleAttribute("data-paused", paused);
      pause.setAttribute("aria-label", paused ? "Play simulation" : "Pause simulation");
      pause.title = pause.getAttribute("aria-label")!;
    };
    playState();

    const animate = (now: number) => {
      frame = 0;
      if (!model || !visible || document.hidden) return;
      if (last && now - last < 15) {
        frame = requestAnimationFrame(animate);
        return;
      }
      const dt = last ? Math.min(.08, (now - last) / 1000) : 0;
      last = now;
      angle += (target - angle) * (motion.matches ? 1 : 1 - Math.exp(-dt * 16));
      const { waiting, marker:head } = model.draw(paused ? 0 : dt * 1.55, angle);
      const count = String(waiting).padStart(2, "0");
      if (counter.textContent !== count) counter.textContent = count;
      marker.hidden = !head;
      if (head) {
        marker.style.left = (head.x + 1) * 50 + "%";
        marker.style.top = (1 - head.y) * 50 + "%";
      }
      if (!this.hasAttribute("data-rendered")) this.dataset.rendered = "";
      if (!paused || Math.abs(angle - target) > .0001) frame = requestAnimationFrame(animate);
    };
    const repaint = () => {
      if (frame || !visible || document.hidden || !model) return;
      last = 0;
      frame = requestAnimationFrame(animate);
    };
    const resize = () => {
      if (model && canvas.clientWidth) {
        model.resize(canvas.clientWidth, canvas.clientHeight);
        repaint();
      }
    };
    const loseModel = () => {
      delete this.dataset.rendered;
      this.dataset.unavailable = "";
      marker.hidden = true;
      model?.dispose();
      model = undefined;
    };
    const init = async () => {
      if (!visible || model || loading || !canvas.clientWidth) return;
      loading = true;
      try {
        const { StationScene } = await import("./scene");
        if (signal.aborted) return;
        model = new StationScene(canvas);
        delete this.dataset.unavailable;
        resize();
      } catch (error) {
        // The illustration and article link also work without a GPU.
        console.warn("Miniature station unavailable", error);
        loseModel();
      }
    };
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) { init(); repaint(); }
    });
    watch.observe(canvas);
    const measure = new ResizeObserver(() => { init(); resize(); });
    measure.observe(canvas);
    canvas.addEventListener("webglcontextlost", loseModel, {signal});
    document.addEventListener("visibilitychange", repaint, {signal});
    motion.addEventListener("change", () => {
      paused = motion.matches;
      playState();
      repaint();
    }, { signal });
    pause.addEventListener("click", () => {
      paused = !paused;
      playState();
      repaint();
    }, {signal});
    for (const button of buttons) button.addEventListener("click", () => {
      for (const b of buttons) b.setAttribute("aria-pressed", String(b === button));
      model?.setPolicy(button.dataset.rule as Policy);
      repaint();
    }, {signal});

    let drag: { id:number; x:number; origin:number } | undefined;
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      drag = { id:event.pointerId, x:event.clientX, origin:angle };
    }, {signal});
    canvas.addEventListener("pointermove", event => {
      if (event.pointerId !== drag?.id) return;
      target = limit(drag.origin + (drag.x - event.clientX) / canvas.clientWidth * 2.45);
      repaint();
    }, {signal});
    canvas.addEventListener("lostpointercapture", () => { drag = undefined; }, {signal});
    this.querySelector("[data-rotate]")!.addEventListener("click", () => {
      target = Math.abs(target - initialAngle) < .03 ? .43 : initialAngle;
      repaint();
    }, {signal});
    signal.addEventListener("abort", () => {
      watch.disconnect();
      measure.disconnect();
      cancelAnimationFrame(frame);
      loseModel();
    }, {once:true});
  }
  disconnectedCallback() { this.events?.abort(); }
}

if (!customElements.get("station-model")) customElements.define("station-model", StationModel);

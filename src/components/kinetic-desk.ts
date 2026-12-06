import Matter from "matter-js";

const { Bodies, Body, Composite, Constraint, Engine, Sleeping, Vector } = Matter;
const step = 1000 / 60;
type Point = { x: number; y: number };
type Token = { link: HTMLAnchorElement; body: Matter.Body; home: Point; angle: number; trail: Point[] };
type Drag = { id: number; token: Token; start: Point; last: Point; at: number; speed: Point; joint?: Matter.Constraint };

function positions(count: number, narrow: boolean): number[][] {
  if (count === 1) return [[.5, .51]];
  if (count === 2) return narrow ? [[.35,.32],[.65,.71]] : [[.34,.44],[.66,.59]];
  if (count === 3) return narrow ? [[.29,.25],[.72,.51],[.32,.77]] : [[.24,.40],[.51,.68],[.77,.37]];
  if (count === 4) return [[.26,.31],[.74,.31],[.29,.75],[.72,.73]];
  return narrow ? [[.50,.49],[.24,.24],[.77,.25],[.25,.77],[.75,.76]]
    : [[.50,.48],[.20,.30],[.79,.29],[.26,.77],[.76,.76]];
}
const angles = [-.084, -.132, .115, .10, -.066];
const limit = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

class KineticDesk extends HTMLElement {
  private engine = Engine.create({ enableSleeping: true });
  private field!: HTMLElement;
  private trace: CanvasRenderingContext2D | null = null;
  private dialog!: HTMLDialogElement;
  private source?: HTMLAnchorElement;
  private closing?: Animation;
  private links: HTMLAnchorElement[] = [];
  private tokens: Token[] = [];
  private events?: AbortController;
  private observer?: ResizeObserver;
  private drag?: Drag;
  private suppress?: HTMLAnchorElement;
  private gravity = false;
  private returning = 0;
  private width = 0;
  private height = 0;
  private request = 0;
  private lastFrame = 0;
  private accumulated = 0;
  private quiet = window.matchMedia("(prefers-reduced-motion: reduce)");

  connectedCallback() {
    this.events = new AbortController();
    const { signal } = this.events;
    this.field = this.querySelector(".field")!;
    this.dialog = this.querySelector("dialog")!;
    this.links = [...this.field.querySelectorAll<HTMLAnchorElement>(".piece")];
    this.trace = this.field.querySelector("canvas")?.getContext("2d") ?? null;
    this.connectMonitor(signal);
    this.engine.gravity.y = 0;
    this.querySelector<HTMLElement>(".play-controls")!.hidden = false;

    this.addEventListener("click", this.onClick, { signal });
    this.field.addEventListener("pointerdown", this.down, { signal });
    this.field.addEventListener("pointermove", this.move, { signal });
    this.field.addEventListener("pointerup", this.up, { signal });
    this.field.addEventListener("pointercancel", this.cancel, { signal });
    this.field.addEventListener("lostpointercapture", this.cancel, { signal });
    this.field.addEventListener("dragstart", event => event.preventDefault(), { signal });
    this.field.addEventListener("keydown", this.key, { signal });
    this.dialog.addEventListener("close", () => this.wake(), { signal });
    this.dialog.addEventListener("cancel", event => { event.preventDefault(); this.closePreview(); }, { signal });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.stop(); else this.wake();
    }, { signal });
    const visibility = () => {
      if (!this.field.clientWidth) {
        this.drop();
        this.stop();
        if (this.dialog.open) this.dialog.close();
      } else if (this.field.clientWidth !== this.width || this.field.clientHeight !== this.height) {
        this.arrange(false);
      } else this.wake();
    };
    document.addEventListener("portfolio:viewchange", visibility, { signal });
    document.addEventListener("portfolio:workspacechange", visibility, { signal });
    visibility();
    this.observer = new ResizeObserver(visibility);
    this.observer.observe(this.field);
  }

  disconnectedCallback() {
    this.events?.abort();
    this.closing?.cancel();
    this.closing = undefined;
    this.observer?.disconnect();
    this.stop();
    this.drop();
    Composite.clear(this.engine.world, false);
    Engine.clear(this.engine);
    this.tokens = [];
  }

  private arrange(animate: boolean, shuffle = false) {
    this.drop();
    this.width = this.field.clientWidth;
    this.height = this.field.clientHeight;
    if (!this.width || !this.height) return;
    if (this.trace) {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      this.trace.canvas.width = Math.round(this.width * ratio);
      this.trace.canvas.height = Math.round(this.height * ratio);
      this.trace.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    const previous = new Map(this.tokens.map(token => [token.link, token.body]));
    Composite.clear(this.engine.world, false);
    Engine.clear(this.engine);
    const w = this.width, h = this.height, ceiling = w <= 570 ? 51 : 59;
    const wall = { isStatic: true, restitution: .47, friction: .29 };
    Composite.add(this.engine.world, [
      Bodies.rectangle(w / 2, ceiling - 100, w + 400, 200, wall),
      Bodies.rectangle(w / 2, h + 94, w + 400, 200, wall),
      Bodies.rectangle(-96, h / 2, 200, h + 400, wall),
      Bodies.rectangle(w + 96, h / 2, 200, h + 400, wall),
    ]);
    const places = positions(this.links.length, w <= 555);
    const shift = shuffle && this.links.length > 1 ? 1 + Math.floor(Math.random() * (this.links.length - 1)) : 0;
    this.tokens = this.links.map((link, i) => {
      const slot = (i + shift) % this.links.length;
      const [nx, ny] = places[slot];
      const bw = link.offsetWidth, bh = link.offsetHeight;
      const home = { x: limit(w * nx, bw / 2 + 12, w - bw / 2 - 12), y: limit(h * ny, ceiling + bh / 2 + 8, h - bh / 2 - 14) };
      const angle = angles[slot] * (shuffle ? -1 : 1);
      const old = previous.get(link);
      const start = !animate ? home : old?.position ?? { x: home.x * .64 + w * .18, y: home.y * .69 + h * .14 };
      const body = Bodies.rectangle(start.x, start.y, bw, bh, {
        chamfer: { radius: Math.min(15, bw * .09) }, restitution: .59, friction: .25, frictionAir: .027, sleepThreshold: 42,
      });
      Body.setAngle(body, animate ? old?.angle ?? angle * 3.3 : angle);
      Composite.add(this.engine.world, body);
      return { link, body, home, angle, trail: [] };
    });
    this.returning = animate && !this.quiet.matches ? 62 : 0;
    this.engine.gravity.y = this.returning ? 0 : Number(this.gravity);
    if (!this.returning && !this.gravity) this.tokens.forEach(token => Sleeping.set(token.body, true));
    this.paint();
    this.wake();
  }

  private paint() {
    const ctx = this.trace;
    ctx?.clearRect(0, 0, this.width, this.height);
    for (const { body, link, trail } of this.tokens) {
      link.style.transform = `translate3d(${body.position.x.toFixed(2)}px,${body.position.y.toFixed(2)}px,0) translate(-50%,-50%) rotate(${body.angle.toFixed(4)}rad)`;
      if (!ctx) continue;
      const {x,y} = body.position;
      if (link.hasAttribute("data-tuned")) {
        const edge = this.height * .52;
        ctx.strokeStyle = "#e48f55"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(0, edge);
        ctx.bezierCurveTo(x*.46, edge, x*.42, y, x, y); ctx.stroke();
      }
      if (this.quiet.matches || body.isSleeping) { trail.length = 0; continue; }
      trail.push({x,y});
      if (trail.length > 16) trail.shift();
      if (body.speed < 1.6) continue;
      ctx.strokeStyle = "#ffad58"; ctx.lineCap = "round";
      for (let i=1; i<trail.length; i++) {
        ctx.lineWidth = i * .36; ctx.globalAlpha = i / trail.length * .68;
        ctx.beginPath(); ctx.moveTo(trail[i-1].x,trail[i-1].y); ctx.lineTo(trail[i].x,trail[i].y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  private connectMonitor(signal: AbortSignal) {
    const monitor = this.querySelector<HTMLElement>(".desk-monitor");
    if (!monitor || !this.links.length) return;
    const frames = [...monitor.querySelectorAll<HTMLElement>(".monitor-frame")];
    const screen = monitor.querySelector<HTMLAnchorElement>(".monitor-screen")!;
    const title = monitor.querySelector<HTMLAnchorElement>(".monitor-title")!;
    const caption = monitor.querySelector<HTMLElement>(".monitor-caption")!;
    const flag = monitor.querySelector<HTMLElement>("[data-kind-label]")!;
    const dial = monitor.querySelector<HTMLElement>(".monitor-dial i")!;
    const range = monitor.querySelector<HTMLInputElement>(".monitor-dial input")!;
    const status = monitor.querySelector<HTMLElement>("[data-tune-status]")!;
    const controls = monitor.querySelector<HTMLElement>(".monitor-controls")!;
    const play = monitor.querySelector<HTMLButtonElement>(".monitor-play")!;
    let current = Math.max(0, this.links.findIndex(link => link.hasAttribute("data-tuned")));
    const currentClip = () => frames[current].querySelector("video");
    const updatePlay = () => {
      const clip = currentClip();
      play.hidden = !clip || !clip.canPlayType("video/mp4");
      const playing = clip && !clip.paused;
      play.setAttribute("aria-label", playing ? "Pause demo" : "Play demo");
      play.querySelector("span")!.textContent = playing ? "Ⅱ" : "▶";
    };
    play.addEventListener("click", () => {
      const clip = currentClip();
      if (!clip) return;
      if (!clip.paused) { clip.pause(); return; }
      clip.hidden = false;
      clip.play().catch(() => { clip.hidden = true; updatePlay(); });
    }, {signal});
    monitor.querySelectorAll("video").forEach(clip => {
      clip.addEventListener("play", updatePlay, {signal});
      clip.addEventListener("pause", updatePlay, {signal});
      clip.addEventListener("ended", () => { clip.hidden = true; updatePlay(); }, {signal});
    });
    const stopHiddenClip = () => {
      if (document.hidden || !monitor.getClientRects().length) currentClip()?.pause();
    };
    document.addEventListener("visibilitychange", stopHiddenClip, {signal});
    document.addEventListener("portfolio:workspacechange", stopHiddenClip, {signal});
    document.addEventListener("portfolio:viewchange", stopHiddenClip, {signal});
    signal.addEventListener("abort", () => currentClip()?.pause(), {once:true});
    updatePlay();
    let angle = current * 360 / frames.length;
    dial.style.transform = `rotate(${angle}deg)`;
    const select = (next: number, announce = false) => {
      const index = (next + frames.length) % frames.length;
      if (index === current) return;
      const link = this.links[index];
      const clip = currentClip();
      if (clip) { clip.pause(); clip.hidden = true; clip.currentTime = 0; }
      frames[current].hidden = true;
      this.links[current].removeAttribute("data-tuned");
      angle += (next-current) * 360 / frames.length;
      current = index;
      frames[index].hidden = false;
      updatePlay();
      link.setAttribute("data-tuned", "");
      title.href = screen.href = link.href;
      title.textContent = link.querySelector(".object-label")!.textContent;
      caption.textContent = link.querySelector(".piece-caption")!.textContent;
      flag.textContent = link.dataset.group === "writing" ? "Writing" : "Project";
      screen.setAttribute("aria-label", "Open " + link.getAttribute("aria-label"));
      dial.style.transform = `rotate(${angle}deg)`;
      range.value = String(index+1);
      range.setAttribute("aria-valuetext", title.textContent ?? "");
      if (announce) status.textContent = `${index+1} of ${frames.length}. ${title.textContent}. ${caption.textContent}`;
      if (!this.quiet.matches) {
        frames[index].getAnimations().forEach(animation => animation.cancel());
        frames[index].animate([
          {clipPath:"inset(47% 0 47%)", transform:"scale(1.04)"},
          {clipPath:"inset(0)", transform:"scale(1)"}
        ], {duration:300, easing:"cubic-bezier(.16,.85,.2,1)"});
      }
      this.paint();
    };
    this.links.forEach((link, index) => {
      link.addEventListener("pointerdown", () => select(index), {signal});
      link.addEventListener("focus", () => select(index), {signal});
    });
    controls.hidden = frames.length <= 1;
    range.addEventListener("input", () => select(Number(range.value)-1), {signal});
    controls.querySelectorAll<HTMLButtonElement>("button").forEach(button =>
      button.addEventListener("click", () => select(current + Number(button.dataset.tune), true), {signal}));
  }

  private stop() {
    cancelAnimationFrame(this.request);
    this.request = 0;
    this.lastFrame = 0;
    this.accumulated = 0;
  }

  private wake() {
    if (!this.request && !document.hidden && !this.dialog.open && this.field.clientWidth) this.request = requestAnimationFrame(this.frame);
  }

  private frame = (time: number) => {
    this.request = 0;
    if (document.hidden || this.dialog.open) { this.stop(); return; }
    this.accumulated += this.lastFrame ? Math.min(50, time - this.lastFrame) : step;
    this.lastFrame = time;
    while (this.accumulated >= step) {
      if (this.returning > 0) {
        for (const { body, home, angle } of this.tokens) {
          Sleeping.set(body, false);
          Body.setVelocity(body, {
            x: body.velocity.x * .74 + (home.x - body.position.x) * .065,
            y: body.velocity.y * .74 + (home.y - body.position.y) * .065,
          });
          Body.setAngularVelocity(body, body.angularVelocity * .66 + (angle - body.angle) * .075);
        }
        if (--this.returning === 0) this.engine.gravity.y = Number(this.gravity);
      }
      Engine.update(this.engine, step);
      if (this.gravity) {
        for (const {body} of this.tokens) {
          if (body.isSleeping || body === this.drag?.token.body) continue;
          const tilt = limit(body.angle, -.24, .24);
          if (body.angle !== tilt) {
            Body.setAngle(body, tilt);
            Body.setAngularVelocity(body, 0);
          }
        }
      }
      this.accumulated -= step;
    }
    this.paint();
    if (this.returning || this.drag?.joint || this.tokens.some(t => !t.body.isSleeping)) this.wake();
    else this.stop();
  };

  private free() {
    this.returning = 0;
    this.engine.gravity.y = Number(this.gravity);
    this.tokens.forEach(token => Sleeping.set(token.body, false));
    this.wake();
  }

  private point(event: PointerEvent | MouseEvent): Point {
    const rect = this.field.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  private down = (event: PointerEvent) => {
    if (this.drag || !event.isPrimary || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>(".piece");
    const token = this.tokens.find(t => t.link === link);
    if (!token) return;
    this.suppress = undefined;
    const p = this.point(event);
    this.drag = { id: event.pointerId, token, start: p, last: p, at: performance.now(), speed: { x: 0, y: 0 } };
    token.link.setPointerCapture(event.pointerId);
  };

  private move = (event: PointerEvent) => {
    const d = this.drag;
    if (!d || event.pointerId !== d.id) return;
    const p = this.point(event);
    if (!d.joint) {
      if (Vector.magnitude(Vector.sub(p, d.start)) < 6) return;
      this.free();
      d.joint = Constraint.create({ pointA: p, bodyB: d.token.body, pointB: Vector.sub(d.start, d.token.body.position), length: 0, stiffness: .22, damping: .16 });
      Composite.add(this.engine.world, d.joint);
      d.token.link.setAttribute("data-held", "");
    }
    const now = performance.now(), dt = Math.max(8, now - d.at);
    d.speed = Vector.add(Vector.mult(d.speed, .35), Vector.mult(Vector.sub(p, d.last), .65 * step / dt));
    d.joint.pointA = { x: limit(p.x, 4, this.width - 4), y: limit(p.y, 54, this.height - 6) };
    d.last = p;
    d.at = now;
  };

  private up = (event: PointerEvent) => {
    const d = this.drag;
    if (!d || event.pointerId !== d.id) return;
    if (d.joint) {
      const factor = performance.now() - d.at > 90 ? 0 : 1;
      Body.setVelocity(d.token.body, { x: limit(d.speed.x * factor, -22, 22), y: limit(d.speed.y * factor, -22, 22) });
      Body.setAngularVelocity(d.token.body, limit(d.token.body.angularVelocity, -.13, .13));
      this.suppress = d.token.link;
    }
    this.drop();
  };

  private cancel = (event: PointerEvent) => { if (this.drag?.id === event.pointerId) this.drop(); };
  private drop() {
    const d = this.drag;
    if (!d) return;
    this.drag = undefined;
    if (d.joint) Composite.remove(this.engine.world, d.joint);
    d.token.link.removeAttribute("data-held");
    if (d.token.link.hasPointerCapture(d.id)) d.token.link.releasePointerCapture(d.id);
  }

  private push(point: Point) {
    this.free();
    for (const { body } of this.tokens) {
      const delta = Vector.sub(body.position, point);
      const distance = Math.max(1, Vector.magnitude(delta));
      const power = Math.max(0, 1 - distance / (this.width * .55)) * 17;
      Body.setVelocity(body, Vector.add(body.velocity, Vector.mult(delta, power / distance)));
    }
    if (this.quiet.matches) return;
    const ring = document.createElement("i");
    ring.className = "shock";
    ring.style.left = point.x + "px"; ring.style.top = point.y + "px";
    this.field.append(ring);
    const wave = ring.animate([{ transform: "scale(.2)", opacity: .85 }, { transform: "scale(3.5)", opacity: 0 }], { duration: 440, easing: "ease-out" });
    wave.onfinish = () => ring.remove();
  }

  private key = (event: KeyboardEvent) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>(".piece");
    const t = this.tokens.find(t => t.link === link);
    if (!t || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === " ") { event.preventDefault(); this.preview(t.link); return; }
    const arrows: Record<string, Point> = { ArrowLeft:{x:-8,y:0}, ArrowRight:{x:8,y:0}, ArrowUp:{x:0,y:-8}, ArrowDown:{x:0,y:8} };
    const direction = arrows[event.key];
    if (direction) { event.preventDefault(); this.free(); Body.setVelocity(t.body, direction); }
  };

  private onClick = (event: MouseEvent) => {
    const target = event.target as Element;
    if (this.dialog.open) {
      const rect = this.dialog.getBoundingClientRect();
      if (target.closest(".dismiss") || (target === this.dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom))) this.closePreview();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const link = target.closest<HTMLAnchorElement>(".piece");
    if (link) {
      event.preventDefault();
      if (this.suppress !== link || event.detail === 0) this.preview(link);
      this.suppress = undefined;
      return;
    }
    const button = target.closest<HTMLButtonElement>("button");
    if (button?.dataset.action === "gravity") {
      this.gravity = !this.gravity;
      button.setAttribute("aria-pressed", String(this.gravity));
      if (this.gravity) this.free(); else this.arrange(!this.quiet.matches);
    } else if (button?.dataset.action === "shuffle") this.arrange(!this.quiet.matches, true);
    else if (target === this.field) this.push(this.point(event));
  };

  private preview(link: HTMLAnchorElement) {
    this.stop();
    this.querySelector<HTMLVideoElement>(".monitor-frame:not([hidden]) video")?.pause();
    this.source = link;
    const data = link.querySelector("template")!.content;
    const photo = link.querySelector("img");
    const img = this.dialog.querySelector("img")!;
    if (photo) img.src = photo.src; else img.removeAttribute("src");
    const story = link.dataset.group === "writing";
    this.dialog.querySelector(".peek-meta")!.textContent = (story ? "Writing" : "Project") + " · " + data.querySelector("[data-date]")!.textContent;
    this.dialog.querySelector("h2")!.textContent = data.querySelector("[data-title]")!.textContent;
    this.dialog.querySelector("p")!.textContent = data.querySelector("[data-description]")!.textContent;
    const open = this.dialog.querySelector<HTMLAnchorElement>(".open-piece")!;
    open.href = link.href;
    open.textContent = story ? "Read article ↗" : "Read case study ↗";
    const example = this.dialog.querySelector<HTMLAnchorElement>(".example-link")!;
    example.hidden = !link.dataset.example;
    if (link.dataset.example) {
      example.href = link.dataset.example;
      example.textContent = link.dataset.exampleLabel + " ↗";
    } else example.removeAttribute("href");
    this.dialog.showModal();
    if (!this.quiet.matches) {
      this.dialog.animate([this.folded(link), {transform:"none",opacity:1}], {duration:300,easing:"cubic-bezier(.18,.8,.23,1)"});
    }
  }

  private folded(link: HTMLAnchorElement): Keyframe {
    const from = link.getBoundingClientRect(), to = this.dialog.getBoundingClientRect();
    const x = from.x + from.width / 2 - to.x - to.width / 2;
    const y = from.y + from.height / 2 - to.y - to.height / 2;
    return { transform: `translate(${x}px,${y}px) scale(.49)`, opacity: .1 };
  }

  private closePreview() {
    if (this.closing) return;
    if (this.quiet.matches || !this.source) { this.dialog.close(); return; }
    this.dialog.getAnimations().forEach(animation => animation.cancel());
    this.closing = this.dialog.animate([{transform:"none",opacity:1}, this.folded(this.source)], {duration:190,easing:"ease-in"});
    this.closing.onfinish = () => { this.closing = undefined; this.dialog.close(); };
  }
}
if (!customElements.get("kinetic-desk")) customElements.define("kinetic-desk", KineticDesk);

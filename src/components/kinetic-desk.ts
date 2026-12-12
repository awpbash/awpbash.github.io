import type Matter from "matter-js";

const step = 1000 / 60;
type Point = { x: number; y: number };
type Token = { link: HTMLAnchorElement; body: Matter.Body; home: Point; angle: number };
type Drag = { id: number; token: Token; start: Point; last: Point; at: number; speed: Point; joint?: Matter.Constraint };
const limit = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

// A side view of a chair stand. The foot is fixed and the leg segments keep their lengths.
function connectGait(container: HTMLElement, signal: AbortSignal) {
  const slider = container.querySelector("input")!;
  const joints = container.querySelectorAll("[data-joint]");
  const draw = () => {
    const t = slider.valueAsNumber / 100;
    const shin = .2 * Math.sin(Math.PI * t);
    const thigh = Math.PI / 2 * (1 - t);
    const lean = .14 * (1 - t) + .57 * Math.sin(Math.PI * t);
    const knee = [140 + 53 * Math.sin(shin), 195 - 53 * Math.cos(shin)];
    const hip = [knee[0] - 57 * Math.sin(thigh), knee[1] - 57 * Math.cos(thigh)];
    const shoulder = [hip[0] + 51 * Math.sin(lean), hip[1] - 51 * Math.cos(lean)];
    const elbow = [shoulder[0] + 22, shoulder[1] + 13];
    const wrist = [shoulder[0] + 37, shoulder[1] - 6];
    const points = [shoulder, hip, knee, [140, 195], elbow, wrist];
    points.forEach(([x, y], i) => joints[i].setAttribute("transform", 'translate(' + x + ' ' + y + ')'));
    container.querySelector("[data-head]")!.setAttribute("cx", String(shoulder[0] + 17 * Math.sin(lean)));
    container.querySelector("[data-head]")!.setAttribute("cy", String(shoulder[1] - 18 * Math.cos(lean)));
    container.querySelector("[data-pose]")!.setAttribute("d",
      'M' + [shoulder, hip, knee, [140, 195], [158, 195]].join(' ') + ' M' + [shoulder, elbow, wrist].join(' '));
  };
  slider.addEventListener("input", draw, {signal});
  draw();
}

class KineticDesk extends HTMLElement {
  private links: HTMLAnchorElement[] = [];
  private field!: HTMLElement;
  private events?: AbortController;
  private observer?: ResizeObserver;
  private visibility?: IntersectionObserver;
  private motion = matchMedia("(min-width: 851px) and (prefers-reduced-motion: no-preference)");
  private nearby = false;
  private physics?: typeof Matter;
  private engine?: Matter.Engine;
  private tokens: Token[] = [];
  private drag?: Drag;
  private width = 0;
  private height = 0;
  private request = 0;
  private lastFrame = 0;
  private accumulated = 0;
  private settling = 0;
  private current = 0;
  private select!: (index:number) => void;

  connectedCallback() {
    this.events = new AbortController();
    const {signal} = this.events;
    this.field = this.querySelector(".desk-field")!;
    this.links = [...this.field.querySelectorAll<HTMLAnchorElement>(".piece")];
    if (!this.links.length) return;
    this.connectMonitor(signal);
    const gait = this.querySelector<HTMLElement>(".gait-study");
    if (gait) connectGait(gait, signal);
    this.field.addEventListener("pointerdown", this.down, {signal});
    this.field.addEventListener("pointermove", this.move, {signal});
    this.field.addEventListener("pointerup", this.up, {signal});
    this.field.addEventListener("pointercancel", this.cancel, {signal});
    this.field.addEventListener("lostpointercapture", this.cancel, {signal});
    this.querySelector("[data-action=gravity]")!.addEventListener("click", () => {
      if (!this.engine) return;
      const on = !this.engine.gravity.y;
      this.engine.gravity.y = on ? 1 : 0;
      this.querySelector("[data-action=gravity]")!.setAttribute("aria-pressed", String(on));
      this.release();
    }, {signal});
    this.querySelector("[data-action=reset]")!.addEventListener("click", () => {
      this.drop();
      this.resetGravity();
      this.settling = 55;
      this.wake();
    }, {signal});

    // Load physics only when the wide tray is near the viewport. All project
    // selection and storytelling still work with regular links or touch controls.
    const sync = async (): Promise<void> => {
      if (signal.aborted) return;
      if (!this.nearby || !this.field.clientWidth || document.hidden) {
        this.stop();
        this.querySelector("video")?.pause();
        return;
      }
      if (!this.motion.matches) { this.clearPhysics(); return; }
      if (!this.physics) {
        try {
          const module = await import("matter-js");
          if (signal.aborted) return;
          this.physics = module.default;
          return void sync();
        } catch { return; }
      }
      if (!this.engine || this.field.clientWidth !== this.width || this.field.clientHeight !== this.height) this.arrange();
      this.wake();
    };
    this.motion.addEventListener("change", sync, {signal});
    document.addEventListener("visibilitychange", sync, {signal});
    this.visibility = new IntersectionObserver(([entry]) => {
      this.nearby = entry.isIntersecting;
      if (!this.nearby) this.querySelector("video")?.pause();
      void sync();
    }, {rootMargin:"180px"});
    this.visibility.observe(this);
    this.observer = new ResizeObserver(sync);
    this.observer.observe(this.field);
    this.setAttribute("data-ready", "");
  }

  disconnectedCallback() {
    this.events?.abort();
    this.visibility?.disconnect();
    this.observer?.disconnect();
    this.querySelector("video")?.pause();
    this.clearPhysics();
  }

  private connectMonitor(signal: AbortSignal) {
    const frames = [...this.querySelectorAll<HTMLElement>(".monitor-frame")];
    const notes = [...this.querySelectorAll<HTMLElement>(".monitor-selection")];
    const controls = this.querySelector<HTMLElement>(".monitor-controls")!;
    const dial = controls.querySelector<HTMLElement>("i")!;
    const range = controls.querySelector<HTMLInputElement>("input")!;
    const status = this.querySelector<HTMLElement>("[data-tune-status]")!;
    const updateLinks = () => {
      const search = new URLSearchParams(location.search);
      for (const [index, link] of this.links.entries()) {
        const key = link.dataset.shell === "window" ? "tool" : "side";
        const destination = new URL(link.href);
        destination.searchParams.set("from", "desk");
        const value = search.get(key);
        if (value && (link.dataset.shell === "window" || link.dataset.shell === "robot")) destination.searchParams.set(key, value);
        notes[index].querySelector<HTMLAnchorElement>(".desk-story")!.href = destination.href;
      }
    };
    let angle = 0;
    const select = (next: number, record = true) => {
      const index = (next + frames.length) % frames.length;
      const link = this.links[index];
      const name = link.getAttribute("aria-label")!;
      const clip = frames[index].querySelector("video");
      if (clip?.dataset.poster && !clip.poster) clip.poster = clip.dataset.poster;
      if (index !== this.current) {
        frames[this.current].querySelector("video")?.pause();
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
          frames[index].animate([{opacity:.3,transform:"translateY(6px)"},{opacity:1,transform:"none"}],
            {duration:220, easing:"ease-out"});
        }
      }
      angle += (next - this.current) * 360 / frames.length;
      this.current = index;
      this.links.forEach((item, i) => {
        const active = index === i;
        item.toggleAttribute("data-tuned", active);
        item.setAttribute("aria-pressed", String(active));
        frames[i].hidden = !active;
        notes[i].inert = !active;
      });
      dial.style.transform = 'rotate(' + angle + 'deg)';
      range.value = String(index + 1);
      range.setAttribute("aria-valuetext", name);
      if (record) {
        status.textContent = name + '. ' + notes[index].querySelector("p")!.textContent;
        const url = new URL(location.href);
        if (index === 0) url.searchParams.delete("desk");
        else url.searchParams.set("desk", link.dataset.slug!);
        if (url.href !== location.href) history.replaceState(history.state, "", url);
      }
      this.paint();
    };
    this.links.forEach((link, i) => {
      link.setAttribute("role", "button");
      link.setAttribute("aria-controls", "desk-display");
      link.addEventListener("click", event => {
        if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        if (i !== this.current) select(i);
      }, {signal});
      link.addEventListener("keydown", event => {
        if (event.key === " ") { event.preventDefault(); select(i); }
      }, {signal});
    });
    controls.hidden = frames.length < 2;
    range.addEventListener("input", () => select(range.valueAsNumber-1), {signal});
    controls.querySelectorAll<HTMLButtonElement>("button").forEach(button =>
      button.addEventListener("click", () => select(this.current + Number(button.dataset.tune)), {signal}));
    this.select = select;
    const restore = () => {
      const slug = new URLSearchParams(location.search).get("desk");
      select(Math.max(0, this.links.findIndex(link => link.dataset.slug === slug)), false);
      updateLinks();
    };
    document.addEventListener("portfolio:evidence", updateLinks, {signal});
    document.addEventListener("astro:page-load", restore, {signal});
    window.addEventListener("popstate", restore, {signal});
    restore();
  }

  private clearPhysics() {
    this.drop();
    this.stop();
    if (!this.engine) return;
    this.resetGravity();
    this.physics!.Composite.clear(this.engine.world, false);
    this.physics!.Engine.clear(this.engine);
    this.engine = undefined;
    this.tokens = [];
    for (const link of this.links) link.style.removeProperty("transform");
    this.removeAttribute("data-placed");
    this.removeAttribute("data-physics");
  }

  private resetGravity() {
    if (this.engine) this.engine.gravity.y = 0;
    this.querySelector("[data-action=gravity]")?.setAttribute("aria-pressed", "false");
  }

  private arrange() {
    this.clearPhysics();
    this.setAttribute("data-physics","");
    const {Engine, Bodies, Composite, Body, Sleeping} = this.physics!;
    const engine = this.engine = Engine.create({enableSleeping:true});
    engine.gravity.y = 0;
    const w = this.width = this.field.clientWidth;
    const h = this.height = this.field.clientHeight;
    const canvas = this.querySelector("canvas.desk-trace") as HTMLCanvasElement;
    canvas.width = 2*w;
    canvas.height = 2*h;
    canvas.getContext("2d")?.scale(2,2);
    const wall = { isStatic:true, restitution:.45, friction:.3 };
    Composite.add(engine.world, [
      Bodies.rectangle(w / 2, -88, w + 400, 200, wall),
      Bodies.rectangle(w / 2, h + 88, w + 400, 200, wall),
      Bodies.rectangle(-88, h / 2, 200, h + 400, wall),
      Bodies.rectangle(w + 88, h / 2, 200, h + 400, wall),
    ]);
    // Measure the same grid used before JS loads instead of hard-coding centers.
    const slots = this.links.map(link => ({
      x:link.offsetLeft + link.offsetWidth/2, y:link.offsetTop + link.offsetHeight/2,
      angle:parseFloat(getComputedStyle(link).getPropertyValue("--tilt")) * Math.PI/180,
    }));
    this.tokens = this.links.map((link,index) => {
      const {x,y,angle} = slots[index];
      const body = Bodies.rectangle(x,y,link.offsetWidth,link.offsetHeight,{
        chamfer:{radius:10}, restitution:.55, friction:.26, frictionAir:.032, sleepThreshold:36,
      });
      Body.setAngle(body, angle);
      Composite.add(engine.world, body);
      Sleeping.set(body, true);
      return {link,body,home:{x,y},angle};
    });
    this.settling = 0;
    this.setAttribute("data-placed","");
    this.paint();
  }

  private paint() {
    if (!this.engine) return;
    const canvas = this.querySelector<HTMLCanvasElement>(".desk-trace")!;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0,0,this.width,this.height);
    for (const {body, link} of this.tokens) {
      const {x,y} = body.position;
      if (this.drag?.token.link === link && this.drag.joint && this.drag.last.x < 0) {
        // Carry the actual object onto the neighbouring display while its
        // physical body stays inside the tray, ready for the release gesture.
        link.style.transform = 'translate3d(' + this.drag.last.x + 'px,' + this.drag.last.y + 'px,0) translate(-50%,-50%) rotate(-5deg)';
      } else {
        link.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%) rotate(' + body.angle + 'rad)';
      }
      if (ctx && link.hasAttribute("data-tuned")) {
        ctx.strokeStyle = "#ff723d";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, this.height / 2);
        ctx.bezierCurveTo(x*.42, this.height / 2, x*.48, y, x, y);
        ctx.stroke();
      }
    }
  }

  private stop() {
    cancelAnimationFrame(this.request);
    this.request = this.lastFrame = this.accumulated = 0;
  }

  private wake() {
    if (!this.request && this.engine && !document.hidden && this.nearby) this.request = requestAnimationFrame(this.frame);
  }

  private frame = (time: number) => {
    this.request = 0;
    const {Sleeping, Body, Engine} = this.physics!;
    this.accumulated += this.lastFrame ? Math.min(50, time-this.lastFrame) : step;
    this.lastFrame = time;
    while (this.accumulated >= step) {
      for (const {body, home, angle} of this.tokens) {
        if (this.settling) {
          Sleeping.set(body,false);
          Body.setVelocity(body, {
            x:body.velocity.x*.74 + (home.x-body.position.x)*.065,
            y:body.velocity.y*.74 + (home.y-body.position.y)*.065,
          });
          Body.setAngularVelocity(body, body.angularVelocity*.66 + (angle-body.angle)*.075);
        } else if (body !== this.drag?.token.body && Math.abs(body.angle) > .26) {
          Body.setAngle(body, limit(body.angle,-.26,.26));
          Body.setAngularVelocity(body,0);
        }
      }
      if (this.settling) this.settling--;
      Engine.update(this.engine!,step);
      this.accumulated -= step;
    }
    this.paint();
    if (this.settling || this.drag?.joint || this.tokens.some(t => !t.body.isSleeping)) this.wake();
    else this.stop();
  };

  private release() {
    this.settling = 0;
    this.tokens.forEach(token => this.physics!.Sleeping.set(token.body, false));
    this.wake();
  }

  private point(event: PointerEvent): Point {
    const rect = this.field.getBoundingClientRect();
    return { x:event.clientX - rect.left, y:event.clientY - rect.top };
  }

  private down = (event: PointerEvent) => {
    if (!this.engine || this.drag || !event.isPrimary || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>(".piece");
    const token = this.tokens.find(t => t.link === link);
    if (!token) return;
    const p = this.point(event);
    this.drag = {id:event.pointerId, token, start:p, last:p, at:performance.now(), speed:{x:0,y:0}};
    token.link.setPointerCapture(event.pointerId);
  };

  private move = (event: PointerEvent) => {
    const d = this.drag;
    if (!d || event.pointerId !== d.id) return;
    const {Vector, Composite, Constraint} = this.physics!;
    const p = this.point(event);
    if (!d.joint) {
      if (Vector.magnitude(Vector.sub(p,d.start)) < 6) return;
      this.release();
      d.joint = Constraint.create({pointA:p, bodyB:d.token.body, pointB:Vector.sub(d.start,d.token.body.position), length:0, stiffness:.22, damping:.16});
      Composite.add(this.engine!.world,d.joint);
      d.token.link.setAttribute("data-held","");
    }
    const now = performance.now(), dt = Math.max(8,now-d.at);
    d.speed = Vector.add(Vector.mult(d.speed,.35), Vector.mult(Vector.sub(p,d.last),.65*step/dt));
    d.joint.pointA = {x:limit(p.x,8,this.width-8), y:limit(p.y,8,this.height-8)};
    d.last = p;
    d.at = now;
    this.toggleAttribute("data-receiving",p.x < 0);
  };

  private up = (event: PointerEvent) => {
    const d = this.drag;
    if (!d || event.pointerId !== d.id) return;
    if (d.joint) {
      const index = this.links.indexOf(d.token.link);
      if (index !== this.current) this.select(index);
      const factor = performance.now() - d.at > 90 ? 0 : 1;
      this.physics!.Body.setVelocity(d.token.body,{x:limit(d.speed.x*factor,-18,18),y:limit(d.speed.y*factor,-18,18)});
    }
    this.drop();
  };

  private cancel = (event: PointerEvent) => { if (this.drag?.id === event.pointerId) this.drop(); };
  private drop() {
    const d = this.drag;
    if (!d) return;
    this.drag = undefined;
    if (d.joint) this.physics!.Composite.remove(this.engine!.world,d.joint);
    d.token.link.removeAttribute("data-held");
    this.removeAttribute("data-receiving");
    if (d.token.link.hasPointerCapture(d.id)) d.token.link.releasePointerCapture(d.id);
  }
}
if (!customElements.get("kinetic-desk")) customElements.define("kinetic-desk", KineticDesk);

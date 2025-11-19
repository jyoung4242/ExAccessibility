// ============================================================================
// Accessibility.ts
// Global Accessibility Manager (Scene-independent) for ExcaliburJS
// ============================================================================

import * as ex from "excalibur";

// ------------------------------------------------------------
// Faux DOM Setup (hidden live region + root container)
// ------------------------------------------------------------

function createA11yRoot() {
  let root = document.getElementById("a11y-root");
  if (root) return root as HTMLElement;

  root = document.createElement("div");
  root.id = "a11y-root";
  root.style.position = "absolute";
  root.style.left = "-9999px";
  root.style.top = "0";
  root.style.width = "1px";
  root.style.height = "1px";
  root.style.overflow = "hidden";
  root.setAttribute("aria-hidden", "false");

  const live = document.createElement("div");
  live.id = "a11y-live";
  live.setAttribute("aria-live", "assertive");
  root.appendChild(live);

  document.body.appendChild(root);
  return root;
}

const a11yRoot = createA11yRoot();

// ------------------------------------------------------------
// announce(): global assertive announcements
// ------------------------------------------------------------

export function announce(text: string) {
  const live = document.getElementById("a11y-live");
  if (!live) return;

  live.textContent = "";
  setTimeout(() => {
    live.textContent = text;
  }, 10);
}

// ------------------------------------------------------------
// FauxDomManager: manages hidden semantic DOM mirrors
// ------------------------------------------------------------

class FauxDomManager {
  map = new Map<string, HTMLElement>();

  ensure(id: string) {
    if (this.map.has(id)) return this.map.get(id)!;

    const el = document.createElement("div");
    this.map.set(id, el);
    a11yRoot.appendChild(el);
    return el;
  }

  remove(id: string) {
    const el = this.map.get(id);
    if (el) {
      el.remove();
      this.map.delete(id);
    }
  }

  update(comp: ScreenReaderComponent) {
    const el = this.ensure(comp.id);

    if (comp.role) el.setAttribute("role", comp.role);
    else el.removeAttribute("role");

    if (comp.label) el.setAttribute("aria-label", comp.label);
    else el.removeAttribute("aria-label");

    if (comp.live && comp.live !== "off") {
      el.setAttribute("aria-live", comp.live);
    } else {
      el.removeAttribute("aria-live");
    }

    el.textContent = comp.text ?? "";
  }
}

export const fauxDom = new FauxDomManager();

// ------------------------------------------------------------
// ScreenReaderComponent: semantic info for screen readers
// ------------------------------------------------------------

export class ScreenReaderComponent extends ex.Component {
  static type = "screenreader";

  id: string;
  role: string;
  label: string;
  text: string;
  live: "off" | "polite" | "assertive";

  constructor(opts?: { id?: string; role?: string; label?: string; text?: string; live?: "off" | "polite" | "assertive" }) {
    super();

    this.id = opts?.id ?? crypto.randomUUID();
    this.role = opts?.role ?? "";
    this.label = opts?.label ?? "";
    this.text = opts?.text ?? "";
    this.live = opts?.live ?? "off";
  }

  onRemove() {
    AccessibilityManager.unregister(this);
  }
}

// ------------------------------------------------------------
// AccessibilityManager (Singleton)
// ------------------------------------------------------------

class A11yManager {
  private components = new Set<ScreenReaderComponent>();

  register(comp: ScreenReaderComponent) {
    this.components.add(comp);
  }

  unregister(comp: ScreenReaderComponent) {
    fauxDom.remove(comp.id);
    this.components.delete(comp);
  }

  update() {
    for (const comp of this.components) {
      fauxDom.update(comp);
    }
  }
}

export const AccessibilityManager = new A11yManager();

// ------------------------------------------------------------
// attach global engine update hook
// ------------------------------------------------------------

export function installAccessibility(engine: ex.Engine) {
  engine.on("preupdate", () => {
    AccessibilityManager.update();
  });
}

// ------------------------------------------------------------
// Monkey-patch Component.init to auto-register components
// ------------------------------------------------------------

const _init = ScreenReaderComponent.prototype.onAdd;

ScreenReaderComponent.prototype.onAdd = function (owner: ex.Entity) {
  AccessibilityManager.register(this);
  if (_init) _init.call(this, owner);
};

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
  root.style.pointerEvents = "none";
  root.style.userSelect = "none";
  root.setAttribute("aria-hidden", "true"); // Changed to "true" - hides from screen reader browsing

  const live = document.createElement("div");
  live.id = "a11y-live";
  live.setAttribute("aria-hidden", "false"); // Only live region is exposed
  live.setAttribute("tabindex", "-1");
  live.style.pointerEvents = "none";
  live.style.userSelect = "none";
  live.setAttribute("aria-atomic", "false");
  live.setAttribute("aria-live", "polite");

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
    el.setAttribute("tabindex", "-1");
    el.setAttribute("aria-hidden", "false"); // Ensure it's announced but not browsable
    el.style.pointerEvents = "none";
    el.style.userSelect = "none";
    // Prevent any possibility of focus
    el.addEventListener("focus", e => {
      e.preventDefault();
      refocusCanvas();
    });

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

    // Ensure canvas maintains focus immediately and with a backup
    refocusCanvas();
    requestAnimationFrame(() => refocusCanvas());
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

  // Ensure canvas starts with focus
  setTimeout(() => refocusCanvas(), 100);

  // Guard against focus loss during gameplay
  document.addEventListener("focusin", e => {
    const target = e.target as HTMLElement;
    if (target && target.closest("#a11y-root")) {
      e.preventDefault();
      refocusCanvas();
    }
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

function refocusCanvas() {
  const canvas = document.querySelector("canvas");
  if (canvas && document.activeElement !== canvas) {
    (canvas as HTMLCanvasElement).focus();
  }
}

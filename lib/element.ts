import { applyTheme, type Theme } from "./theme.js";
import { materials, safeName, type Material, type Mode } from "./tokens.js";

const modes: Mode[] = ["dark", "light"];

/**
 * Registers <cap-theme>, a custom element that works in Vue, Svelte, Angular or
 * plain HTML. It sets the theme, mode and material for everything inside it.
 *
 *   <cap-theme theme="midnight" mode="dark" material="glass">...</cap-theme>
 *
 * For a theme made with createTheme, set the property: el.theme = myTheme.
 * Attribute values are checked before use and nothing is written as HTML.
 */
export function defineCapitanoElements(tag = "cap-theme") {
  if (typeof customElements === "undefined" || customElements.get(tag)) return;
  class CapTheme extends HTMLElement {
    static observedAttributes = ["theme", "mode", "material"];
    #theme?: Theme;
    set theme(value: Theme | undefined) {
      this.#theme = value;
      this.#apply();
    }
    get theme() {
      return this.#theme;
    }
    connectedCallback() {
      // A theme that was set before this class took over the element is a plain
      // property of it, and hides the setter above.
      if (Object.prototype.hasOwnProperty.call(this, "theme")) {
        const early = this.theme;
        delete (this as { theme?: Theme }).theme;
        this.theme = early;
      }
      if (!this.style.display) this.style.display = "contents";
      this.#apply();
    }
    attributeChangedCallback() {
      this.#apply();
    }
    #apply() {
      const mode = this.getAttribute("mode");
      const material = this.getAttribute("material");
      let name = this.getAttribute("theme");
      try {
        if (name) safeName(name);
      } catch {
        // A bad name from a binding or a URL is ignored, not thrown from a callback.
        console.warn("cap-theme: ignored an invalid theme name");
        name = null;
      }
      applyTheme(this.#theme ?? name, {
        target: this,
        mode: modes.includes(mode as Mode) ? (mode as Mode) : undefined,
        material: materials.includes(material as Material)
          ? (material as Material)
          : undefined,
      });
    }
  }
  customElements.define(tag, CapTheme);
}

import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from "@angular/core";
import {
  defineCapitanoElements,
  createTheme,
  applyTheme,
} from "capitano-ui/core";

@Component({
  selector: "app-root",
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <cap-theme
      id="el"
      [attr.theme]="theme()"
      [attr.mode]="mode()"
      [attr.material]="material()"
    >
      <div class="cap-surface" id="a1">angular</div>
    </cap-theme>
    <div id="plain" class="cap-glass">plain</div>
  `,
})
export class AppComponent {
  theme = signal("midnight");
  mode = signal("dark");
  material = signal("glass");
  constructor() {
    defineCapitanoElements();
    (window as any).__set = (t: string, m: string, x: string) => {
      this.theme.set(t);
      this.mode.set(m);
      this.material.set(x);
    };
    (window as any).__custom = () => {
      const el = document.getElementById("el") as any;
      el.theme = createTheme({ accent: "#ff6a2b", name: "brand" });
    };
    (window as any).__apply = applyTheme;
  }
}

import { mount } from "svelte";
import "capitano-ui/theme.css";
import "capitano-ui/styles.css";
import App from "./App.svelte";
window.addEventListener("error", (e) => (window.__err = String(e.message)));
mount(App, { target: document.getElementById("app") });

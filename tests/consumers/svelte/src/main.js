import { hydrate, mount } from "svelte";
import "capitano-ui/theme.css";
import "capitano-ui/styles.css";
import App from "./App.svelte";
import Parts from "./Parts.svelte";
import Served from "./Served.svelte";
window.addEventListener("error", (e) => (window.__err = String(e.message)));
const target = document.getElementById("app");
if (location.pathname === "/served.html") {
  window.capServed = document.getElementById("before");
  hydrate(Served, { target });
} else mount(location.search === "?parts" ? Parts : App, { target });

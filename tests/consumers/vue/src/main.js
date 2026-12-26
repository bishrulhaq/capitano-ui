import { createApp, createSSRApp } from "vue";
import "capitano-ui/theme.css";
import "capitano-ui/styles.css";
import CapitanoTheme, { CapitanoLayout } from "capitano-ui/vue";
import App from "./App.vue";
import Parts from "./Parts.vue";
import Served from "./Served.vue";
window.addEventListener("error", (e) => (window.__err = String(e.message)));
if (location.pathname === "/served.html")
  window.capServed = document.getElementById("before");
const app = window.capServed
  ? createSSRApp(Served)
  : createApp(location.search === "?parts" ? Parts : App);
app.config.errorHandler = (e) => (window.__err = String(e.message));
app.config.warnHandler = (m) => (window.__warn = (window.__warn || "") + m);
app.use(CapitanoTheme).use(CapitanoLayout).mount("#app");

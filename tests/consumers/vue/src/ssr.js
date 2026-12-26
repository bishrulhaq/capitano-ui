import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import * as UI from "capitano-ui/vue";
import Served from "./Served.vue";
export const page = () => renderToString(createSSRApp(Served));
export const names = Object.keys(UI).filter(
  (name) => /^[A-Z]/.test(name) && !/^Capitano/.test(name),
);
export const draw = (name, props) =>
  renderToString(createSSRApp({ render: () => h(UI[name], props) }));

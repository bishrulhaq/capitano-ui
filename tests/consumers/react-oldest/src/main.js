// The behaviour checks on the oldest React that the package allows.
import { createElement as h } from "react";
import { createRoot } from "react-dom/client";
import * as UI from "capitano-ui";
import "capitano-ui/styles.css";

window.capMount = (name) => {
  const box = document.body.appendChild(document.createElement("div"));
  const react = createRoot(box);
  return {
    box,
    render: (props) => react.render(h(UI[name], props)),
    remove: () => {
      react.unmount();
      box.remove();
    },
  };
};
window.capThemes = () =>
  Promise.all([
    import("capitano-ui/core"),
    import("capitano-ui/element"),
    import("capitano-ui/svelte"),
  ]);

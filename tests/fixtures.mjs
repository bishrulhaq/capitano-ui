// A few older components have no default content. These are the smallest
// props they need, shared by the unit tests and the browser test page.
import { createElement as h } from "react";

// A one-pixel picture, so nothing is fetched.
const pixel =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

export const fixtures = {
  AsciiIcon: { name: "network" },
  CapIcon: { name: "network" },
  Bookshelf: {
    books: [
      { title: "The Odyssey", author: "Homer", color: "#174668", art: "sea" },
      {
        title: "Dune",
        author: "Frank Herbert",
        color: "#c84d22",
        art: "desert",
      },
    ],
  },
  CardStack: {
    items: [
      { image: pixel, label: "Summit" },
      { image: pixel, label: "Clouds" },
    ],
  },
  FlipText: { words: ["Hello, world", "Capitano UI"] },
  GlassDock: {
    items: ["Layers", "Search", "Share"].map((label) => ({
      label,
      icon: h("span", { "aria-hidden": true }, label[0]),
    })),
  },
  GlassFolder: { title: "Brand direction", files: ["Logo", "Colors", "Type"] },
  GlassPlayer: {
    tracks: [
      { title: "Daylight", artist: "Capitano FM", cover: pixel, src: "" },
    ],
  },
  GlassWeather: { place: "Lisbon", temperatures: [21, 20, 19, 18, 17] },
  // These three are named by their content, which the caller supplies.
  LiquidLens: { src: pixel, alt: "A sample picture" },
  MorphSwitch: { label: "Sound" },
  RippleButton: { children: "Continue" },
  Dialog: { trigger: "Open" },
  FormErrors: {
    problems: [{ field: "email", message: "Enter an email address" }],
    focus: false,
  },
  IconButton: { label: "Add" },
  Toolbar: { title: "Notes", label: "Filters", children: "All notes" },
  SlidingTabs: { items: ["Day", "Week", "Month"] },
};

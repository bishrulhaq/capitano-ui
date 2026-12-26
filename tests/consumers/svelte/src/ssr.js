import { render } from "svelte/server";
import * as UI from "capitano-ui/svelte";
import Served from "./Served.svelte";
export const page = () => render(Served).body;
export const names = Object.keys(UI).filter((name) => /^[A-Z]/.test(name));
export const draw = (name, props) => render(UI[name], { props }).body;

// Everyday controls: unsafe input is dropped and limits hold.
//   npm run library && node --test tests/unit/
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Button,
  TextField,
  Checkbox,
  RadioGroup,
  Badge,
  Avatar,
  AvatarGroup,
  DropMenu,
} from "../../package/basics.js";

test("everyday controls drop unsafe input", () => {
  // Values that arrive from data never reach the markup unchecked.
  const bad = '"><script>alert(1)</script>';
  const many = Array.from({ length: 100 }, (_, i) => ({
    value: "v" + i,
    label: "Option " + i,
    name: "Person " + i,
  }));
  let html = renderToStaticMarkup(
    h(Button, {
      type: "javascript",
      variant: bad,
      size: bad,
      color: "red;background:url(https://evil.example/x)",
    }),
  );
  assert.match(html, /^<button class="cu-btn" type="button"/);
  assert.match(html, /data-variant="solid" data-size="m"/);
  assert.doesNotMatch(html, /evil|--cu-accent|script/);

  html = renderToStaticMarkup(
    h("div", null, [
      h(Avatar, { key: 1, name: bad, src: "javascript:alert(1)" }),
      h(Avatar, { key: 2, name: "Ana Ruiz", src: "//evil.example/a.png" }),
      h(Avatar, {
        key: 3,
        name: "Ana Ruiz",
        src: "data:image/svg+xml;base64,AA",
      }),
      h(Avatar, { key: 4, name: "Élodie Durand", size: 1e9, status: bad }),
    ]),
  );
  assert.doesNotMatch(html, /<img|<script|javascript:|evil/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, />ÉD</);
  assert.match(html, /--av:160px/);
  assert.doesNotMatch(html, /data-status/);
  html = renderToStaticMarkup(
    h(Avatar, { name: "Ana Ruiz", src: "https://example.com/a.png" }),
  );
  assert.match(html, /<img src="https:\/\/example.com\/a.png" alt=""/);
  assert.match(
    html,
    /referrerPolicy="no-referrer"|referrerpolicy="no-referrer"/,
  );
  assert.match(html, /role="img" aria-label="Ana Ruiz"/);

  html = renderToStaticMarkup(
    h("div", null, [
      h(Badge, { key: 1, count: 150 }),
      h(Badge, { key: 2, count: NaN, tone: bad, variant: bad }, "Kept"),
      h(Badge, { key: 3, count: 7, max: 9 }),
    ]),
  );
  assert.match(html, />99\+</);
  assert.match(html, /data-tone="neutral" data-variant="soft">Kept</);
  assert.match(html, />7</);

  html = renderToStaticMarkup(
    h(TextField, {
      label: bad,
      type: "file",
      error: "Wrong",
      hint: "Hint",
      maxLength: 5,
      defaultValue: "abc",
    }),
  );
  assert.match(html, /type="text"/);
  assert.doesNotMatch(html, /type="file"|<script/);
  assert.match(html, /aria-invalid="true"/);
  assert.match(html, /maxLength="5"|maxlength="5"/);
  assert.match(html, />Wrong</);
  assert.match(html, />3\/5</);
  const described = html.match(/aria-describedby="([^"]+)"/)[1];
  assert.ok(html.includes('id="' + described + '"'), "error is linked");

  html = renderToStaticMarkup(h(RadioGroup, { options: many }));
  assert.equal(html.split('type="radio"').length - 1, 40);
  assert.match(
    html,
    /^<fieldset class="cu-radio" data-cu-live=""><legend>Plan<\/legend>/,
  );
  html = renderToStaticMarkup(h(DropMenu, { items: many }));
  assert.equal(html.split('role="menuitem"').length - 1, 40);
  assert.match(html, /aria-haspopup="menu" aria-expanded="false"/);
  html = renderToStaticMarkup(h(AvatarGroup, { people: many, max: 500 }));
  assert.equal(html.split('role="img"').length - 1, 13);
  assert.match(html, /aria-label="38 more"/);
  html = renderToStaticMarkup(
    h(Checkbox, { label: bad, defaultChecked: true }),
  );
  assert.match(html, /<input type="checkbox"[^>]* checked=""/);
  assert.doesNotMatch(html, /<script/);
});

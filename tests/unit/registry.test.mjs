// Copy-in sources are put together from several files. A name declared twice
// would only fail later, in the project of whoever runs the CLI.
//   npm run library && node --test tests/unit/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";

const registry = JSON.parse(
  readFileSync(new URL("../../package/registry.json", import.meta.url), "utf8"),
);

test("no copy-in source declares a name twice or fails to parse", () => {
  let checked = 0;
  for (const [id, item] of Object.entries(registry)) {
    if (!item.source) continue;
    checked++;
    const file = ts.createSourceFile(
      id + ".tsx",
      item.source,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    assert.equal(file.parseDiagnostics.length, 0, id + " parses");
    const seen = new Set();
    for (const statement of file.statements) {
      const names = ts.isVariableStatement(statement)
        ? statement.declarationList.declarations.map((d) =>
            d.name.getText(file),
          )
        : (ts.isFunctionDeclaration(statement) ||
              ts.isTypeAliasDeclaration(statement)) &&
            statement.name
          ? [statement.name.text]
          : [];
      for (const name of names) {
        assert.ok(!seen.has(name), id + " declares " + name + " twice");
        seen.add(name);
      }
    }
  }
  assert.ok(checked > 90);
});

import { expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const require = createRequire(import.meta.url);
const cliPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../cli/doc-vader.ts");
const tsxImport = pathToFileURL(require.resolve("tsx")).href;

it("does not expose the retired lock command", () => {
  expect(() => execFileSync("node", ["--import", tsxImport, cliPath, "lock"], { encoding: "utf8", stdio: "pipe" }))
    .toThrow(/unknown command 'lock'/);
});

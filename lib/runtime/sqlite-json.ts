// Node 22 announces node:sqlite asynchronously; keep JSON stderr parseable for this process.
let sqliteWarningSuppressed = false;

export function loadSqliteForJsonCommand() {
  if (!sqliteWarningSuppressed) {
    const emit = process.emitWarning;
    process.emitWarning = function (warning, ...args) {
      if (warning === "SQLite is an experimental feature and might change at any time" && args[0] === "ExperimentalWarning") return;
      return Reflect.apply(emit, process, [warning, ...args]);
    } as typeof emit;
    sqliteWarningSuppressed = true;
  }
  process.getBuiltinModule("node:sqlite");
}

// Node 22 announces node:sqlite on first load. Keep machine-readable channels clean
// without suppressing unrelated diagnostics or changing process-wide warning mode.
export function loadSqliteForJsonCommand() {
  const emit = process.emitWarning;
  try {
    process.emitWarning = function (warning, ...args) {
      if (warning === 'SQLite is an experimental feature and might change at any time' && args[0] === 'ExperimentalWarning') return;
      return Reflect.apply(emit, process, [warning, ...args]);
    } as typeof emit;
    process.getBuiltinModule('node:sqlite');
  } finally { process.emitWarning = emit; }
}

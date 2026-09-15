process.removeAllListeners("warning");
process.on("warning", (warning) => {
  if (warning.name === "DeprecationWarning" && (warning as NodeJS.ErrnoException).code === "DEP0169") {
    return;
  }
  console.warn(warning.stack ?? `${warning.name}: ${warning.message}`);
});

export {};

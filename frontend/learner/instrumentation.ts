export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
 process.removeAllListeners("warning");
  process.on("warning", (warning) => {
    if (warning.name === "DeprecationWarning" && (warning as NodeJS.ErrnoException).code === "DEP0169") {
      return;
    }
    console.warn(warning.stack ?? `${warning.name}: ${warning.message}`);
  });
}

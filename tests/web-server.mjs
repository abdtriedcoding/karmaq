import { execSync, spawn } from "node:child_process";

// Playwright webServer entrypoint: prepare isolated E2E DB, seed, production
// build (fail fast on any step), then start the production server.
const env = {
  ...process.env,
  DATABASE_URL: "file:./e2e.db",
  AUTH_SECRET: "dev-secret-change-in-production-karmaq",
  AUTH_URL: "http://127.0.0.1:3100",
};

try {
  execSync("npm run db:push && node prisma/seed.mjs && npm run build", {
    stdio: "inherit",
    env,
  });
} catch {
  console.error("[web-server] setup/build failed, not starting server");
  process.exit(1);
}

const child = spawn("npm", ["run", "start", "--", "--port", "3100"], {
  stdio: "inherit",
  env,
  shell: true,
});

const stop = () => {
  try {
    child.kill();
  } catch {
    // already gone
  }
};
process.on("SIGTERM", () => {
  stop();
  process.exit(0);
});
process.on("SIGINT", () => {
  stop();
  process.exit(0);
});
child.on("exit", (code) => process.exit(code ?? 0));

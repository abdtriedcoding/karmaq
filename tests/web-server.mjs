import { execFileSync, execSync, spawn } from "node:child_process";

// Playwright webServer entrypoint: prepare isolated E2E DB, seed, production
// build (fail fast on any step), then start the production server.
//
// The Prisma schema targets PostgreSQL (production is Neon), so E2E runs
// against a disposable local Postgres container instead of a sqlite file
// (a `file:` URL cannot work with the postgresql provider).
export const E2E_DATABASE_URL =
  "postgresql://karmaq:karmaq@127.0.0.1:5433/karmaq_e2e";

const env = {
  ...process.env,
  DATABASE_URL: E2E_DATABASE_URL,
  DATABASE_URL_UNPOOLED: E2E_DATABASE_URL,
  AUTH_SECRET: "dev-secret-change-in-production-karmaq",
  AUTH_URL: "http://127.0.0.1:3100",
  STRIPE_WEBHOOK_SECRET: "whsec_test_e2e",
};

const CONTAINER = "karmaq-e2e-pg";

function ensurePostgres() {
  const inspect = (args) => {
    try {
      return execFileSync("docker", args, { encoding: "utf8" }).trim();
    } catch {
      return "";
    }
  };
  const state = inspect(["inspect", "-f", "{{.State.Running}}", CONTAINER]);
  if (state !== "true") {
    if (inspect(["inspect", "-f", "{{.Id}}", CONTAINER])) {
      execFileSync("docker", ["start", CONTAINER], { stdio: "inherit" });
    } else {
      execFileSync(
        "docker",
        [
          "run", "-d", "--name", CONTAINER,
          "-e", "POSTGRES_USER=karmaq",
          "-e", "POSTGRES_PASSWORD=karmaq",
          "-e", "POSTGRES_DB=karmaq_e2e",
          "-p", "127.0.0.1:5433:5432",
          "postgres:18-alpine",
        ],
        { stdio: "inherit" },
      );
    }
  }
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const ready = inspect([
      "exec", CONTAINER, "pg_isready", "-U", "karmaq", "-d", "karmaq_e2e",
    ]);
    if (ready.includes("accepting connections")) return;
    execSync("node -e \"setTimeout(()=>{},500)\"", { stdio: "ignore" });
  }
  throw new Error("E2E Postgres did not become ready in time");
}

try {
  ensurePostgres();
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

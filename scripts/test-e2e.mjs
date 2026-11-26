import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { randomBytes } from "node:crypto";

const root = resolve(tmpdir());
const dir = await mkdtemp(join(root, "namad-e2e-mongo-"));
async function freePort() {
  const server = createServer();
  await new Promise((ok, fail) =>
    server.once("error", fail).listen(0, "127.0.0.1", ok),
  );
  const port = server.address().port;
  await new Promise((ok) => server.close(ok));
  return port;
}
async function run(args, env, quiet = false) {
  const child = spawn(process.execPath, args, {
    env,
    stdio: quiet ? "ignore" : "inherit",
    windowsHide: true,
  });
  return await new Promise((ok, fail) => {
    child.once("error", fail);
    child.once("exit", (code) => ok(code));
  });
}
async function stop(child) {
  if (!child || child.exitCode !== null) return;
  const ended = new Promise((ok) => child.once("exit", ok));
  if (process.platform === "win32") {
    await new Promise((ok) => {
      const killer = spawn(
        "taskkill",
        ["/PID", String(child.pid), "/T", "/F"],
        { stdio: "ignore", windowsHide: true },
      );
      killer.once("error", ok);
      killer.once("exit", ok);
    });
    if (child.exitCode === null && child.signalCode === null)
      await Promise.race([ended, new Promise((ok) => setTimeout(ok, 10000))]);
  } else {
    child.kill();
    await ended;
  }
}
let mongod, app, mongoError;
try {
  const mongoPort = await freePort();
  mongod = spawn(
    process.env.MONGOD_PATH || "mongod",
    [
      "--dbpath",
      dir,
      "--bind_ip",
      "127.0.0.1",
      "--port",
      String(mongoPort),
      "--quiet",
    ],
    { stdio: "ignore", windowsHide: true },
  );
  mongod.on("error", (error) => {
    mongoError = error;
  });
  let ready = false;
  for (let i = 0; i < 100; i++) {
    if (mongoError || mongod.exitCode !== null) break;
    try {
      const { default: mongoose } = await import("mongoose");
      const probe = new mongoose.mongo.MongoClient(
        `mongodb://127.0.0.1:${mongoPort}`,
        { serverSelectionTimeoutMS: 250 },
      );
      try {
        await probe.connect();
        ready = true;
      } finally {
        await probe.close();
      }
      if (ready) break;
    } catch {
      await new Promise((ok) => setTimeout(ok, 200));
    }
  }
  if (!ready)
    throw new Error(
      "Could not start isolated mongod; install MongoDB or set MONGOD_PATH.",
    );
  const uri = `mongodb://127.0.0.1:${mongoPort}/namad_demo_e2e${randomBytes(8).toString("hex")}`;
  const port = await freePort(),
    origin = `http://127.0.0.1:${port}`;
  const env = {
    ...process.env,
    NODE_ENV: "development",
    MONGODB_URI: uri,
    APP_ORIGIN: origin,
    E2E_ORIGIN: origin,
    NAMAD_E2E_ISOLATED: "1",
    ADMIN_USERNAME: "admin.test",
    ADMIN_PASSWORD: "temporary-testing-passphrase",
    SMS_PROVIDER: "mock",
    SMS_ADMIN_PHONE: "+989123456789",
  };
  if (
    await run(
      ["node_modules/tsx/dist/cli.mjs", "scripts/seed-demo.ts", "--apply"],
      env,
    )
  )
    throw new Error("Demo seed failed.");
  if (
    (await run(
      ["node_modules/tsx/dist/cli.mjs", "scripts/seed-demo.ts", "--apply"],
      env,
      true,
    )) === 0
  )
    throw new Error("Seed unexpectedly accepted a non-empty database.");
  if (
    await run(
      [
        "node_modules/tsx/dist/cli.mjs",
        "scripts/bootstrap-admin.ts",
        "--apply",
      ],
      env,
    )
  )
    throw new Error("Isolated admin bootstrap failed.");
  app = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "dev",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    { env, stdio: "ignore", windowsHide: true },
  );
  let appReady = false;
  for (let i = 0; i < 120; i++) {
    if (app.exitCode !== null) break;
    try {
      if ((await fetch(`${origin}/admin/login`)).ok) {
        appReady = true;
        break;
      }
    } catch {}
    await new Promise((ok) => setTimeout(ok, 500));
  }
  if (!appReady) throw new Error("Isolated Next.js server did not start.");
  if (
    await run(
      [
        "node_modules/@playwright/test/cli.js",
        "test",
        "--config",
        "playwright.config.mjs",
      ],
      env,
    )
  )
    throw new Error(
      "Browser E2E tests failed; see Playwright output and trace.",
    );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await stop(app);
  if (mongod && !mongoError) await stop(mongod);
  if (resolve(dir).startsWith(join(root, "namad-e2e-mongo-")))
    await rm(dir, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 500,
    });
}

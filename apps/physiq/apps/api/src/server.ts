import { loadConfig } from "./config.js";
import { createApp } from "./app.js";
import { createAuth } from "./auth.js";
import { createDatabase } from "./db/client.js";
import { createStorage } from "./storage.js";

const config = loadConfig();
const { db, pool } = createDatabase(config);
const auth = createAuth(config, db);
const storage = createStorage(config);
const app = createApp({
  config,
  db,
  auth,
  storage,
  close: () => pool.end(),
});

try {
  await app.listen({ port: config.API_PORT, host: "0.0.0.0" });
} catch (error) {
  app.log.error(error);
  await app.close();
  process.exitCode = 1;
}

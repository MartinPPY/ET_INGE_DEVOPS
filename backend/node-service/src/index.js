const express = require("express");
const config = require("./config");
const { checkDbConnection, initDb, pool } = require("./database");

const app = express();
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    service: config.serviceName,
    runtime: "nodejs-express",
    database: config.db.database,
    status: "running",
    models_status: "pending_table_definitions",
  });
});

app.get("/health", async (_req, res) => {
  try {
    const currentDb = await checkDbConnection();
    res.json({
      status: "ok",
      service: config.serviceName,
      database: currentDb,
      connected: true,
    });
  } catch (err) {
    console.error("[node-service] Error en health check contra PostgreSQL:", err.message);
    res.status(503).json({
      status: "error",
      service: config.serviceName,
      detail: "Database connection error",
    });
  }
});

const server = app.listen(config.port, "0.0.0.0", async () => {
  console.log(`[node-service] Escuchando en http://0.0.0.0:${config.port}`);
  try {
    await initDb();
  } catch (err) {
    console.warn("[node-service] No se pudo inicializar la BD al arrancar:", err.message);
  }
});

async function shutdown(signal) {
  console.log(`[node-service] Recibido ${signal}, cerrando servidor y pool...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

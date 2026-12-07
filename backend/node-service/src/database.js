const { Pool } = require("pg");
const config = require("./config");

const pool = new Pool({
  host: config.db.host,
  port: config.db.port,
  database: config.db.database,
  user: config.db.user,
  password: config.db.password,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on("error", (err) => {
  console.error("[node-service] Error inesperado en el pool de PostgreSQL:", err.message);
});

async function initDb() {
  const client = await pool.connect();
  try {
    if (config.db.schema && config.db.schema !== "public") {
      const safeSchema = config.db.schema.replace(/"/g, '""');
      await client.query(`CREATE SCHEMA IF NOT EXISTS "${safeSchema}"`);
    }
    const { rows } = await client.query("SELECT current_database() AS db");
    console.log(
      `[node-service] Conexion lista con PostgreSQL (BD: ${rows[0].db}, esquema: ${config.db.schema})`
    );
  } finally {
    client.release();
  }
}

async function checkDbConnection() {
  const { rows } = await pool.query("SELECT current_database() AS db");
  return rows[0].db;
}

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  initDb,
  checkDbConnection,
};

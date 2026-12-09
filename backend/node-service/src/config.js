require("dotenv").config();

const config = {
  serviceName: process.env.SERVICE_NAME || "node-service",
  serviceVersion: process.env.SERVICE_VERSION || "0.2.0",
  port: Number(process.env.SERVICE_PORT || 8002),
  pythonServiceUrl: process.env.PYTHON_SERVICE_URL || "http://python-service:8001",
  db: {
    host: process.env.POSTGRES_HOST || "localhost",
    port: Number(process.env.POSTGRES_PORT || 5432),
    database: process.env.POSTGRES_DB || "ETTRANSVERSAL",
    user: process.env.POSTGRES_USER || "et_user",
    password: process.env.POSTGRES_PASSWORD || "et_password_dev",
    schema: process.env.DB_SCHEMA || "public",
  },
};

module.exports = config;

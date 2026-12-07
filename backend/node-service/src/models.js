const config = require("./config");
const { query } = require("./database");

function getTableName() {
  const safeSchema = (config.db.schema || "public").replace(/"/g, '""');
  return `"${safeSchema}"."producto"`;
}

async function ensureTables() {
  const table = getTableName();
  await query(`
    CREATE TABLE IF NOT EXISTS ${table} (
      id_producto SERIAL PRIMARY KEY,
      nombre_producto VARCHAR(150) NOT NULL,
      descripcion VARCHAR(500) NOT NULL,
      precio INTEGER NOT NULL,
      stock INTEGER NOT NULL
    );
  `);
}

async function listarProductos() {
  const table = getTableName();
  const { rows } = await query(
    `SELECT id_producto, nombre_producto, descripcion, precio, stock
     FROM ${table}
     ORDER BY id_producto ASC`
  );
  return rows;
}

async function obtenerProductoPorId(idProducto) {
  const table = getTableName();
  const { rows } = await query(
    `SELECT id_producto, nombre_producto, descripcion, precio, stock
     FROM ${table}
     WHERE id_producto = $1`,
    [idProducto]
  );
  return rows[0] || null;
}

async function crearProducto({ nombre_producto, descripcion, precio, stock }) {
  const table = getTableName();
  const { rows } = await query(
    `INSERT INTO ${table} (nombre_producto, descripcion, precio, stock)
     VALUES ($1, $2, $3, $4)
     RETURNING id_producto, nombre_producto, descripcion, precio, stock`,
    [nombre_producto, descripcion, precio, stock]
  );
  return rows[0];
}

async function actualizarProducto(idProducto, campos) {
  const table = getTableName();
  const columnasPermitidas = ["nombre_producto", "descripcion", "precio", "stock"];
  const sets = [];
  const valores = [];

  for (const col of columnasPermitidas) {
    if (campos[col] !== undefined) {
      valores.push(campos[col]);
      sets.push(`${col} = $${valores.length}`);
    }
  }

  if (sets.length === 0) {
    return obtenerProductoPorId(idProducto);
  }

  valores.push(idProducto);
  const { rows } = await query(
    `UPDATE ${table}
     SET ${sets.join(", ")}
     WHERE id_producto = $${valores.length}
     RETURNING id_producto, nombre_producto, descripcion, precio, stock`,
    valores
  );
  return rows[0] || null;
}

async function eliminarProducto(idProducto) {
  const table = getTableName();
  const { rowCount } = await query(
    `DELETE FROM ${table} WHERE id_producto = $1`,
    [idProducto]
  );
  return rowCount > 0;
}

module.exports = {
  ensureTables,
  listarProductos,
  obtenerProductoPorId,
  crearProducto,
  actualizarProducto,
  eliminarProducto,
};

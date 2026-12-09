const express = require("express");
const config = require("./config");
const { checkDbConnection, initDb, pool } = require("./database");
const {
  actualizarProducto,
  crearProducto,
  eliminarProducto,
  ensureTables,
  listarProductos,
  obtenerProductoPorId,
} = require("./models");

function parseIdProducto(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function validarProducto(body, { partial = false } = {}) {
  const errores = [];
  const datos = {};

  if (!partial || body.nombre_producto !== undefined) {
    if (typeof body.nombre_producto !== "string" || body.nombre_producto.trim() === "") {
      errores.push("nombre_producto debe ser un string no vacio");
    } else {
      datos.nombre_producto = body.nombre_producto.trim();
    }
  }

  if (!partial || body.descripcion !== undefined) {
    if (typeof body.descripcion !== "string" || body.descripcion.trim() === "") {
      errores.push("descripcion debe ser un string no vacio");
    } else {
      datos.descripcion = body.descripcion.trim();
    }
  }

  if (!partial || body.precio !== undefined) {
    if (!Number.isInteger(body.precio) || body.precio < 0) {
      errores.push("precio debe ser un numero entero mayor o igual a 0");
    } else {
      datos.precio = body.precio;
    }
  }

  if (!partial || body.stock !== undefined) {
    if (!Number.isInteger(body.stock) || body.stock < 0) {
      errores.push("stock debe ser un numero entero mayor o igual a 0");
    } else {
      datos.stock = body.stock;
    }
  }

  return { errores, datos };
}

function calcularResumenInventario(productos) {
  let totalStock = 0;
  let valorInventario = 0;
  let sinStock = 0;

  for (const item of productos) {
    const stock = Number(item.stock ?? 0);
    const precio = Number(item.precio ?? 0);
    totalStock += stock;
    valorInventario += precio * stock;
    if (stock === 0) {
      sinStock += 1;
    }
  }

  return {
    total_productos: productos.length,
    total_stock: totalStock,
    valor_inventario: valorInventario,
    sin_stock: sinStock,
  };
}

function createApp(deps = {}) {
  const dbCheck = deps.checkDbConnection || checkDbConnection;
  const listProducts = deps.listarProductos || listarProductos;
  const getProductById = deps.obtenerProductoPorId || obtenerProductoPorId;
  const createProduct = deps.crearProducto || crearProducto;
  const updateProduct = deps.actualizarProducto || actualizarProducto;
  const deleteProduct = deps.eliminarProducto || eliminarProducto;

  const app = express();
  app.use(express.json());

  app.get("/", (_req, res) => {
    res.json({
      service: config.serviceName,
      version: config.serviceVersion,
      runtime: "nodejs-express",
      database: config.db.database,
      table: "producto",
      status: "running",
    });
  });

  app.get("/health", async (_req, res) => {
    try {
      const currentDb = await dbCheck();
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

  app.get("/productos", async (_req, res) => {
    try {
      const productos = await listProducts();
      res.json(productos);
    } catch (err) {
      console.error("[node-service] Error al listar productos:", err.message);
      res.status(500).json({ detail: "Error al listar productos" });
    }
  });

  app.get("/productos/resumen", async (_req, res) => {
    try {
      const productos = await listProducts();
      const resumen = calcularResumenInventario(productos);
      res.json({
        service: config.serviceName,
        version: config.serviceVersion,
        ...resumen,
      });
    } catch (err) {
      console.error("[node-service] Error al calcular resumen de inventario:", err.message);
      res.status(500).json({ detail: "Error al calcular resumen de inventario" });
    }
  });

  app.get("/productos/:id_producto", async (req, res) => {
    const id = parseIdProducto(req.params.id_producto);
    if (!id) {
      return res.status(400).json({ detail: "id_producto debe ser un entero positivo" });
    }

    try {
      const producto = await getProductById(id);
      if (!producto) {
        return res.status(404).json({ detail: `Producto ${id} no encontrado` });
      }
      return res.json(producto);
    } catch (err) {
      console.error("[node-service] Error al obtener producto:", err.message);
      return res.status(500).json({ detail: "Error al obtener producto" });
    }
  });

  app.post("/productos", async (req, res) => {
    const { errores, datos } = validarProducto(req.body || {}, { partial: false });
    if (errores.length > 0) {
      return res.status(400).json({ detail: errores });
    }

    try {
      const creado = await createProduct(datos);
      return res.status(201).json(creado);
    } catch (err) {
      console.error("[node-service] Error al crear producto:", err.message);
      return res.status(500).json({ detail: "Error al crear producto" });
    }
  });

  app.put("/productos/:id_producto", async (req, res) => {
    const id = parseIdProducto(req.params.id_producto);
    if (!id) {
      return res.status(400).json({ detail: "id_producto debe ser un entero positivo" });
    }

    const { errores, datos } = validarProducto(req.body || {}, { partial: true });
    if (errores.length > 0) {
      return res.status(400).json({ detail: errores });
    }

    try {
      const actualizado = await updateProduct(id, datos);
      if (!actualizado) {
        return res.status(404).json({ detail: `Producto ${id} no encontrado` });
      }
      return res.json(actualizado);
    } catch (err) {
      console.error("[node-service] Error al actualizar producto:", err.message);
      return res.status(500).json({ detail: "Error al actualizar producto" });
    }
  });

  app.delete("/productos/:id_producto", async (req, res) => {
    const id = parseIdProducto(req.params.id_producto);
    if (!id) {
      return res.status(400).json({ detail: "id_producto debe ser un entero positivo" });
    }

    try {
      const eliminado = await deleteProduct(id);
      if (!eliminado) {
        return res.status(404).json({ detail: `Producto ${id} no encontrado` });
      }
      return res.status(204).send();
    } catch (err) {
      console.error("[node-service] Error al eliminar producto:", err.message);
      return res.status(500).json({ detail: "Error al eliminar producto" });
    }
  });

  return app;
}

const app = createApp();

if (require.main === module) {
  const server = app.listen(config.port, "0.0.0.0", async () => {
    console.log(`[node-service] Escuchando en http://0.0.0.0:${config.port}`);
    try {
      await initDb();
      await ensureTables();
      console.log("[node-service] Tabla producto verificada/creada correctamente");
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
}

module.exports = {
  app,
  calcularResumenInventario,
  createApp,
  parseIdProducto,
  validarProducto,
};

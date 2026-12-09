const test = require("node:test");
const assert = require("node:assert/strict");
const { calcularResumenInventario, createApp, parseIdProducto, validarProducto } = require("../src/index");

function createInMemoryDeps() {
  const store = new Map();
  let nextId = 1;
  let dbHealthy = true;

  return {
    setDbHealthy(value) {
      dbHealthy = value;
    },
    deps: {
      async checkDbConnection() {
        if (!dbHealthy) {
          throw new Error("connection refused");
        }
        return "ettransversal";
      },
      async listarProductos() {
        return Array.from(store.values()).sort((a, b) => a.id_producto - b.id_producto);
      },
      async obtenerProductoPorId(id) {
        return store.get(id) || null;
      },
      async crearProducto(datos) {
        const record = { id_producto: nextId++, ...datos };
        store.set(record.id_producto, record);
        return record;
      },
      async actualizarProducto(id, campos) {
        const existing = store.get(id);
        if (!existing) {
          return null;
        }
        const updated = { ...existing, ...campos };
        store.set(id, updated);
        return updated;
      },
      async eliminarProducto(id) {
        return store.delete(id);
      },
    },
  };
}

async function withServer(deps, fn) {
  const app = createApp(deps);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("parseIdProducto accepts positive integers and rejects invalid values", () => {
  assert.equal(parseIdProducto("1"), 1);
  assert.equal(parseIdProducto("42"), 42);
  assert.equal(parseIdProducto("0"), null);
  assert.equal(parseIdProducto("-5"), null);
  assert.equal(parseIdProducto("abc"), null);
});

test("validarProducto validates required fields and partial updates", () => {
  const ok = validarProducto({
    nombre_producto: "  Mouse Gamer ",
    descripcion: " Sensor optico ",
    precio: 29990,
    stock: 20,
  });
  assert.deepEqual(ok.errores, []);
  assert.equal(ok.datos.nombre_producto, "Mouse Gamer");
  assert.equal(ok.datos.descripcion, "Sensor optico");

  const bad = validarProducto({
    nombre_producto: "   ",
    descripcion: "",
    precio: -1,
    stock: 1.5,
  });
  assert.equal(bad.errores.length, 4);

  const partialOk = validarProducto({ stock: 5 }, { partial: true });
  assert.deepEqual(partialOk.errores, []);
  assert.deepEqual(partialOk.datos, { stock: 5 });
});

test("GET / and GET /health return expected payloads and 503 on DB error", async () => {
  const mem = createInMemoryDeps();
  await withServer(mem.deps, async (baseUrl) => {
    const rootRes = await fetch(`${baseUrl}/`);
    assert.equal(rootRes.status, 200);
    const rootBody = await rootRes.json();
    assert.equal(rootBody.runtime, "nodejs-express");
    assert.equal(rootBody.version, "0.2.0");
    assert.equal(rootBody.table, "producto");

    const okHealth = await fetch(`${baseUrl}/health`);
    assert.equal(okHealth.status, 200);
    const okBody = await okHealth.json();
    assert.equal(okBody.status, "ok");
    assert.equal(okBody.database, "ettransversal");

    mem.setDbHealthy(false);
    const failHealth = await fetch(`${baseUrl}/health`);
    assert.equal(failHealth.status, 503);
  });
});

test("CRUD /productos works end-to-end and validates errors", async () => {
  const mem = createInMemoryDeps();
  await withServer(mem.deps, async (baseUrl) => {
    const emptyRes = await fetch(`${baseUrl}/productos`);
    assert.equal(emptyRes.status, 200);
    assert.deepEqual(await emptyRes.json(), []);

    const badCreate = await fetch(`${baseUrl}/productos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre_producto: "", descripcion: "x", precio: -10, stock: 1 }),
    });
    assert.equal(badCreate.status, 400);

    const createRes = await fetch(`${baseUrl}/productos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nombre_producto: "Monitor 27",
        descripcion: "Panel IPS 144Hz",
        precio: 199990,
        stock: 8,
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.id_producto, 1);

    const getRes = await fetch(`${baseUrl}/productos/${created.id_producto}`);
    assert.equal(getRes.status, 200);
    assert.equal((await getRes.json()).nombre_producto, "Monitor 27");

    const invalidIdRes = await fetch(`${baseUrl}/productos/abc`);
    assert.equal(invalidIdRes.status, 400);

    const updateRes = await fetch(`${baseUrl}/productos/${created.id_producto}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ precio: 179990, stock: 5 }),
    });
    assert.equal(updateRes.status, 200);
    const updated = await updateRes.json();
    assert.equal(updated.precio, 179990);
    assert.equal(updated.stock, 5);

    const deleteRes = await fetch(`${baseUrl}/productos/${created.id_producto}`, {
      method: "DELETE",
    });
    assert.equal(deleteRes.status, 204);

    const notFoundRes = await fetch(`${baseUrl}/productos/${created.id_producto}`);
    assert.equal(notFoundRes.status, 404);

    assert.equal((await fetch(`${baseUrl}/productos/abc`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stock: 1 }) })).status, 400);
    assert.equal((await fetch(`${baseUrl}/productos/999`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stock: -1 }) })).status, 400);
    assert.equal((await fetch(`${baseUrl}/productos/999`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stock: 2 }) })).status, 404);
    assert.equal((await fetch(`${baseUrl}/productos/abc`, { method: "DELETE" })).status, 400);
    assert.equal((await fetch(`${baseUrl}/productos/999`, { method: "DELETE" })).status, 404);
  });
});

test("calcularResumenInventario aggregates totals, inventory value and out-of-stock count", () => {
  assert.deepEqual(calcularResumenInventario([]), {
    total_productos: 0,
    total_stock: 0,
    valor_inventario: 0,
    sin_stock: 0,
  });

  const resumen = calcularResumenInventario([
    { precio: 10000, stock: 3 },
    { precio: 25000, stock: 0 },
    {},
  ]);
  assert.deepEqual(resumen, {
    total_productos: 3,
    total_stock: 3,
    valor_inventario: 30000,
    sin_stock: 2,
  });
});

test("GET /productos/resumen returns aggregated inventory metrics", async () => {
  const mem = createInMemoryDeps();
  await withServer(mem.deps, async (baseUrl) => {
    const emptySummaryRes = await fetch(`${baseUrl}/productos/resumen`);
    assert.equal(emptySummaryRes.status, 200);
    const emptySummary = await emptySummaryRes.json();
    assert.equal(emptySummary.version, "0.2.0");
    assert.equal(emptySummary.total_productos, 0);
    assert.equal(emptySummary.total_stock, 0);
    assert.equal(emptySummary.valor_inventario, 0);
    assert.equal(emptySummary.sin_stock, 0);

    await fetch(`${baseUrl}/productos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nombre_producto: "Teclado Mecanico",
        descripcion: "Switch red",
        precio: 50000,
        stock: 4,
      }),
    });
    await fetch(`${baseUrl}/productos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nombre_producto: "Mouse Agotado",
        descripcion: "Sensor optico",
        precio: 20000,
        stock: 0,
      }),
    });

    const summaryRes = await fetch(`${baseUrl}/productos/resumen`);
    assert.equal(summaryRes.status, 200);
    const summary = await summaryRes.json();
    assert.equal(summary.service, "node-service");
    assert.equal(summary.version, "0.2.0");
    assert.equal(summary.total_productos, 2);
    assert.equal(summary.total_stock, 4);
    assert.equal(summary.valor_inventario, 200000);
    assert.equal(summary.sin_stock, 1);
  });
});

test("CRUD /productos returns 500 when database operations throw", async () => {
  const failingDeps = {
    async checkDbConnection() {
      throw new Error("db down");
    },
    async listarProductos() {
      throw new Error("list failed");
    },
    async obtenerProductoPorId() {
      throw new Error("get failed");
    },
    async crearProducto() {
      throw new Error("create failed");
    },
    async actualizarProducto() {
      throw new Error("update failed");
    },
    async eliminarProducto() {
      throw new Error("delete failed");
    },
  };

  await withServer(failingDeps, async (baseUrl) => {
    assert.equal((await fetch(`${baseUrl}/productos`)).status, 500);
    assert.equal((await fetch(`${baseUrl}/productos/resumen`)).status, 500);
    assert.equal((await fetch(`${baseUrl}/productos/1`)).status, 500);
    assert.equal(
      (
        await fetch(`${baseUrl}/productos`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nombre_producto: "Item",
            descripcion: "Desc",
            precio: 100,
            stock: 1,
          }),
        })
      ).status,
      500
    );
    assert.equal(
      (
        await fetch(`${baseUrl}/productos/1`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ stock: 2 }),
        })
      ).status,
      500
    );
    assert.equal((await fetch(`${baseUrl}/productos/1`, { method: "DELETE" })).status, 500);
  });
});

# Guía de Contribución (`CONTRIBUTING.md`)

Gracias por contribuir a este proyecto. Este documento establece las convenciones de **ramas, commits, Pull Requests y validación automatizada** que debemos seguir para mantener una estrategia de **Trunk-Based Development** ágil, estable y de alta calidad.

> Toda participación en este repositorio está regida por nuestro [Código de Conducta](CODE_OF_CONDUCT.md).

---

## 1. Estrategia de Branching: Trunk-Based Development

El proyecto utiliza **Trunk-Based Development (TBD)** con el objetivo de habilitar integraciones continuas y despliegues rápidos y frecuentes.

### 1.1 Rama principal (`main`)
- `main` es la **única rama permanente** del repositorio (el *trunk*).
- Debe mantenerse **siempre estable, compilable y lista para despliegue**.
- **No se permiten commits ni pushes directos** a `main`; todo cambio debe integrarse mediante un **Pull Request (PR)** validado por el pipeline automatizado y revisado por el equipo.

### 1.2 Ramas de corta duración (*Short-lived branches*)
- Toda nueva funcionalidad, corrección o tarea debe desarrollarse en una rama temporal creada directamente desde `main` actualizado.
- Las ramas deben tener una **vida útil corta** (idealmente menos de **1 a 2 días**) para reducir el riesgo de conflictos y facilitar revisiones rápidas.
- Si una funcionalidad es grande y no puede completarse en un PR pequeño, debe dividirse en entregas incrementales protegidas con **Feature Flags** (banderas de funcionalidad) para no romper `main`.
- Una vez fusionado el PR, la rama temporal **debe eliminarse**.

### 1.3 Convención de nombres de ramas
Siguiendo el formato `<tipo>/<descripcion-corta>` detallado en [Nombre.md](Nombre.md):

| Prefijo | Uso | Ejemplo |
| :--- | :--- | :--- |
| `feat/` | Nuevas funcionalidades | `feat/autenticacion-jwt` |
| `fix/` | Corrección de errores | `fix/error-calculo-iva` |
| `hotfix/` | Correcciones críticas urgentes en producción | `hotfix/caida-servicio-pagos` |
| `refactor/` | Mejoras internas de código sin cambiar comportamiento | `refactor/servicios-usuario` |
| `test/` | Incorporación o mejora de pruebas automatizadas | `test/cobertura-pedidos` |
| `docs/` | Cambios exclusivos de documentación | `docs/actualizar-readme` |
| `chore/` | Mantenimiento, dependencias, CI/CD o configuración | `chore/configurar-linter` |

**Reglas de formato para nombres de ramas:**
- Utilizar solo **minúsculas**, números y guiones medios (`kebab-case`).
- No utilizar espacios, tildes, letra `ñ` ni caracteres especiales.
- Opcionalmente, incluir el identificador del *issue* o ticket al inicio de la descripción (por ejemplo: `feat/42-filtro-busqueda`).

---

## 2. Convención de Commits (Conventional Commits)

Todos los mensajes de commit deben seguir la especificación [Conventional Commits 1.0.0](https://www.conventionalcommits.org/):

```text
<tipo>(<alcance opcional>): <descripción breve>

[cuerpo opcional explicando el porqué del cambio]

[pie opcional: BREAKING CHANGE o referencias a issues]
```

### Tipos permitidos
- `feat`: Nueva funcionalidad para el usuario.
- `fix`: Corrección de un error.
- `docs`: Cambios en la documentación.
- `style`: Cambios de formato (espacios, punto y coma, linting) que no alteran la lógica.
- `refactor`: Cambio de código que no corrige un error ni agrega funcionalidad.
- `perf`: Cambio que mejora el rendimiento.
- `test`: Adición o corrección de pruebas.
- `build`: Cambios en el sistema de compilación o dependencias externas.
- `ci`: Cambios en los archivos y scripts de integración continua / pipelines.
- `chore`: Otras tareas de mantenimiento que no modifican código fuente ni pruebas.
- `revert`: Reversión de un commit anterior.

### Reglas de redacción
- Escribir la descripción en **modo imperativo** y en minúsculas, sin punto final (máximo 72 caracteres).
- Realizar commits pequeños, atómicos y enfocados en una sola responsabilidad.
- Indicar cambios incompatibles con `!` después del tipo/alcance o mediante `BREAKING CHANGE:` en el pie.

### Ejemplos
```text
feat(auth): agregar inicio de sesion con refresh token
fix(pipeline): corregir timeout en etapa de pruebas de integracion
docs(contributing): definir convenciones de ramas y commits
feat(api)!: cambiar formato de respuesta de errores a RFC 7807
```

---

## 3. Flujo de Trabajo Recomendado

1. **Actualizar la rama principal:**
   ```bash
   git checkout main
   git pull origin main
   ```
2. **Crear una rama corta desde `main`:**
   ```bash
   git checkout -b feat/mi-funcionalidad
   ```
3. **Desarrollar y validar localmente:**
   - Implementa cambios pequeños y claros.
   - Ejecuta las pruebas y linters locales antes de confirmar tus cambios.
4. **Confirmar cambios (commits):**
   ```bash
   git add <archivos>
   git commit -m "feat(modulo): describir cambio realizado"
   ```
5. **Sincronizar con `main` antes de abrir o fusionar el PR:**
   ```bash
   git fetch origin
   git rebase origin/main
   ```
   *(Se prefiere `rebase` sobre ramas personales no compartidas para mantener un historial lineal y limpio).*
6. **Publicar la rama y crear el Pull Request:**
   ```bash
   git push -u origin feat/mi-funcionalidad
   ```

---

## 4. Estándares para Pull Requests (PR)

Todo Pull Request dirigido a `main` debe cumplir con los siguientes requisitos antes de ser fusionado:

### 4.1 Estructura del PR
- **Tamaño acotado:** Un PR debe abordar un único objetivo y mantenerse lo más pequeño posible para agilizar la revisión.
- **Título:** Debe seguir el mismo formato de Conventional Commits (ej. `feat(pagos): integrar pasarela de cobro`).
- **Descripción:** Incluir un resumen claro de:
  - **Qué** se cambió y **por qué**.
  - **Cómo** probar los cambios.
  - Referencia al *issue* relacionado (ej. `Closes #15`).
  - Evidencia (capturas o logs) si corresponde.

### 4.2 Validación Automatizada (Pipeline CI)
- Antes de fusionar a `main`, el **pipeline automatizado** ejecutará las verificaciones configuradas (compilación, análisis estático/linter y pruebas automatizadas).
- **Todos los checks del pipeline deben pasar en verde.** No se permite fusionar PRs con pruebas fallidas o omitidas.

### 4.3 Revisión de Código (Code Review)
- Se requiere al menos **1 aprobación** de otro miembro del equipo antes del merge.
- Todos los comentarios de revisión deben ser resueltos antes de integrar.
- El autor es responsable de atender el feedback y re-ejecutar las verificaciones necesarias.

### 4.4 Estrategia de Merge
- Utilizar preferentemente **Squash and Merge** (o **Rebase and Merge**) para conservar un historial lineal, trazable y fácil de revertir en `main`.
- Eliminar la rama de origen inmediatamente después del merge.

---

## 5. Registro de Cambios (`CHANGELOG.md`)

- Todo cambio relevante para usuarios o para el despliegue (nuevas funcionalidades, correcciones importantes o cambios incompatibles) debe documentarse en [CHANGELOG.md](CHANGELOG.md) bajo la sección `[Unreleased]`, siguiendo el formato de [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [Versionado Semántico (SemVer)](https://semver.org/lang/es/).

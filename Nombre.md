# Convención de Nombres de Ramas (`Nombre.md`)

Este documento define las reglas oficiales para nombrar ramas en el repositorio bajo la estrategia de **Trunk-Based Development**, complementando las pautas de [CONTRIBUTING.md](CONTRIBUTING.md).

---

## 1. Rama Principal

- **`main`**: Única rama permanente del repositorio (*trunk*). Representa el estado estable y desplegable del proyecto. No se crean ramas permanentes adicionales (como `develop` o `staging`).

---

## 2. Formato de Ramas Temporales (*Short-lived branches*)

Toda rama creada a partir de `main` debe seguir uno de los siguientes patrones:

```text
<tipo>/<descripcion-corta>
<tipo>/<id-issue>-<descripcion-corta>
```

### Prefijos (`<tipo>`) permitidos

| Prefijo | Propósito | Ejemplo sin issue | Ejemplo con issue |
| :--- | :--- | :--- | :--- |
| `feat` | Nueva funcionalidad | `feat/autenticacion-jwt` | `feat/12-autenticacion-jwt` |
| `fix` | Corrección de error | `fix/error-calculo-iva` | `fix/34-error-calculo-iva` |
| `hotfix` | Corrección urgente en producción | `hotfix/caida-servicio-pagos` | `hotfix/89-caida-servicio-pagos` |
| `refactor` | Refactorización sin cambio funcional | `refactor/servicios-usuario` | `refactor/41-servicios-usuario` |
| `test` | Adición o mejora de pruebas | `test/cobertura-pedidos` | `test/50-cobertura-pedidos` |
| `docs` | Cambios exclusivos de documentación | `docs/actualizar-readme` | `docs/18-actualizar-readme` |
| `chore` | Mantenimiento, dependencias o CI/CD | `chore/configurar-pipeline` | `chore/22-configurar-pipeline` |

---

## 3. Reglas de Formato

1. **Solo minúsculas y `kebab-case`:** Utilizar únicamente letras minúsculas (`a-z`), números (`0-9`) y guiones medios (`-`) para separar palabras.
2. **Sin caracteres especiales:** No usar espacios, guiones bajos (`_`), tildes (`á, é, í, ó, ú`), letra `ñ` ni símbolos (`@`, `#`, `/`, etc. adicionales al separador del prefijo).
3. **Breve y descriptiva:** Usar entre 2 y 5 palabras que expliquen claramente el objetivo del cambio (longitud recomendada menor a 50 caracteres).
4. **Sin nombres genéricos ni personales:** Evitar nombres como `feat/cambios`, `fix/bug`, `test/prueba` o `feat/juan`.
5. **Sin guiones consecutivos ni extremos:** No iniciar ni terminar la descripción con `-` ni usar `--`.

### Expresión regular de validación (CI / Git Hooks)

Para automatizar la validación de nombres de ramas en el pipeline o hooks locales:

```regex
^(feat|fix|hotfix|refactor|test|docs|chore)/([0-9]+-)?[a-z0-9]+(-[a-z0-9]+)*$
```

---

## 4. Ejemplos Válidos e Inválidos

| Nombre de rama | Estado | Motivo |
| :--- | :--- | :--- |
| `feat/login-oauth` | Válido | Prefijo correcto y descripción en `kebab-case` |
| `fix/104-timeout-api` | Válido | Incluye ID de issue y descripción clara |
| `chore/pipeline-pruebas` | Válido | Prefijo de mantenimiento/CI y formato correcto |
| `Feature/Login_OAuth` | Inválido | Usa mayúsculas, prefijo no permitido y guion bajo |
| `fix/corrección-rápida` | Inválido | Contiene tildes |
| `feat/cambios` | Inválido | Demasiado genérico, no describe el propósito |
| `main-v2` | Inválido | Sin prefijo ni formato estándar; solo existe una rama principal (`main`) |

---

## 5. Ciclo de Vida de la Rama

- **Creación:** Siempre desde `main` actualizado (`git checkout main && git pull origin main`).
- **Duración:** Corta (idealmente menos de 1 a 2 días) para evitar divergencias con el tronco.
- **Eliminación:** Toda rama temporal debe eliminarse inmediatamente después de que su Pull Request haya pasado las pruebas automatizadas del pipeline y haya sido fusionado a `main`.

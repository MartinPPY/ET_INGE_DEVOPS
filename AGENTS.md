# AGENTS.md

## Proyecto
<!-- 1–2 líneas: qué es y para quién -->
Este proyecto consiste en la creación de un repositorio de github, siguiendo las mejores practicas como creación de ficheros MD como `CHANGELOG.md`, `CONTRIBUTING.md` etc...

Ademas consiste en la implementación de **CI/CD** utilizando github actions para la integración y despliegue continuo. A su vez consiste en la configuración de un cluster de EKS en AWS Academy donde ademas se debera monitorear junto con la infraestructura desplegada a traves de herramientas como Istio, Kiali y CloudWatch 

## Mapa
<!-- Solo lo no obvio: puntos de entrada, módulos clave. Detalle en docs/ -->
- `backend/` — Microservicios (CRUD sobre la tabla `producto` en PostgreSQL) y stack local:
  - `backend/python-service/app/main.py`: punto de entrada FastAPI (`:8001`, SQLAlchemy + Pydantic); inicializa la tabla en `lifespan` y expone `/`, `/health`, `/productos`. Módulos en `app/{config,database,models,schemas}.py`.
  - `backend/node-service/src/index.js`: punto de entrada Express (`:8002`, `pg`); crea la tabla al arrancar y replica los mismos endpoints. Módulos en `src/{config,database,models}.js`.
  - `backend/docker-compose.yml` + `backend/.env.example` + `backend/README.md`: stack local (PostgreSQL 17 y ambos microservicios) y guía operativa del backend.
- `terraform/` — IaC en AWS compatible con AWS Academy (reutiliza `LabRole` existente; sin creación de roles IAM ni IRSA):
  - `terraform/main.tf`, `variables.tf`, `outputs.tf`, `terraform.tfvars.example`: orquestación raíz y contrato de mapas `microservices` / `observability`.
  - `terraform/resources/`: Security Groups (`alb-sg`, `ms-sg`, `rds-sg`) que enlazan ALB, NodePorts y PostgreSQL (`5432`).
  - `terraform/modules/vpc/`: VPC (`10.0.0.0/16`) con 2 subredes públicas, 2 privadas (`data` para RDS y `app` para nodos EKS) y 1 NAT Gateway.
  - `terraform/modules/eks/`: clúster `et-eks` y Managed Node Group en la subred `app` (expone el ASG para el ALB).
  - `terraform/modules/rds/`: PostgreSQL single-AZ privado (`ettransversal`) con `rds.force_ssl = 0` para compatibilidad con clientes sin TLS.
  - `terraform/modules/alb/`: ALB gestionado por Terraform (sin AWS LB Controller) adjunto al ASG del node group; listener `:80` con URL Rewrite (`/python/*` → `30081`, `/node/*` → `30082`) y listeners dedicados para Kiali (`:20001` → `30083`) y Prometheus (`:9090` → `30084`).
  - `terraform/modules/cloudwatch/`: add-on `amazon-cloudwatch-observability` (Container Insights), Log Groups destruibles, dashboard y alarmas sin SNS (EKS, RDS, ALB).
- `k8s/` — Manifiestos de Kubernetes (acoplados a los `nodePort` de `terraform/terraform.tfvars.example`):
  - `k8s/namespace.yaml`: namespace `et` con `istio-injection: enabled`.
  - `k8s/backend/`: `configmap.yaml` (`app-config`), `python-service.yaml` (`NodePort 30081`) y `node-service.yaml` (`NodePort 30082`); consumen imágenes públicas en Docker Hub (`<DOCKERHUB_USER>`) y el Secret `db-credentials`.
  - `k8s/observability/`: Services `NodePort` en `istio-system` para exponer los addons de Istio — Kiali (`kiali-nodeport.yaml`, `30083`) y Prometheus (`prometheus-nodeport.yaml`, `30084`).
- Documentación raíz: `COMANDOS.md` (runbook paso a paso de build/push, Terraform, `kubectl`, Istio/Kiali/Prometheus, CloudWatch y limpieza), `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, `CODE_OF_CONDUCT.md` y `LICENCE.md`.
- Skills locales del agente: `.agents/skills/` (espejado en `.claude/skills/`, índice en `skills-lock.json`) con `fastapi`, `nodejs-best-practices` y `terraform-style-guide`.


## Stack
<!-- tecnología: propósito -->
- ExpressJS y FastApi para los microservicios
- Terraform para despliegue y tambien mantener Iac

## Comandos
- Dev / build / lint: `docker compose -f backend/docker-compose.yml up --build`
- Test de un archivo: `docker build --target test -t python-service:test backend/python-service && docker run --rm python-service:test` (o equivalente para `node-service`)
- Suite completa: ejecutar etapa `test` de ambos contenedores (`python-service` y `node-service`) o `node --test tests/*.test.js` / `pytest -v`

## Skills del proyecto
- Si el repositorio contiene skills locales o configuradas, consulta su descripción antes de iniciar tareas especializadas y cárgalas/aplícalas solo cuando coincidan con la intención de la tarea.
- Al delegar a un subagente, indícale explícitamente qué skill debe seguir (o pásale sus instrucciones clave) si la subtarea lo requiere.

## Flujo de trabajo
- Ejecuta tú directamente las tareas acotadas (1–2 archivos, causa conocida), con su test.
- Usa subagentes solo para: (a) exploración con mucha lectura, (b) tareas independientes en paralelo, (c) revisión con contexto limpio. Planificar y decidir se queda en el agente principal.
- Los subagentes no crean subagentes. Reciben objetivo, archivos relevantes, skills aplicables y criterio de "hecho"; devuelven ≤15 líneas: conclusión, rutas `archivo:línea` y riesgos. Sin volcar código ni logs.
- Lee con precisión: grep o rangos antes que archivos completos; no releas lo que ya está en contexto.
- Si Engram está disponible: consúltalo antes de explorar y guarda solo decisiones, contratos y estado de tareas largas.

## Tareas grandes (≥3 fases)
- Antes de ejecutar, presenta un plan breve: fases, dependencias y qué es paralelizable.
- Pregunta una sola vez el modo: **secuencial**, **paralelo** (solo fases independientes) o **mixto** (recomendado por ti). Indica en una línea el costo/riesgo de cada uno.
- Si el usuario ya indicó el modo en su solicitud, no preguntes.
- Paralelo solo si las fases no tocan los mismos archivos; si hay solape, fuerza secuencial en ese tramo.
- Máximo 3–4 subagentes simultáneos.
- Al cerrar cada fase, resume en ≤10 líneas y continúa; detente si falla (regla de 2 reintentos).

## Convenciones
- Responde en español; código, commits e identificadores en inglés.
- Tras implementar, ejecuta solo los tests afectados (límite máx. 5 min / 300s) e indica el comando de la suite completa.
- Si el mismo intento falla 2 veces seguidas: detente, resume causa e hipótesis, y pide intervención. No repitas el enfoque.
- Respeta tipado, linters y formato del repo.

## Estrategia de branching

Se utilizará una estrategia de Trunk Based Development, por lo que existira una rama llamada **main** mientras que para nuevas funcionalidades se crearan ramas segun las conveciones especificadas en **CONTRIBUTING.md**. se utiliza este enfoque para despliegues mas rapidos y frecuentes.

Al realizar commits push o pr seguir los estandares de **CONTRIBUTING.md**, **CODE_OF_CONDUCT.md** y **CHANGELOG.md** para un mejor estandar

## Restricciones
- Pide confirmación antes de: `git push`, `git reset --hard`, borrados masivos, migraciones o cambios en BD no local, e instalar dependencias.
- Nunca imprimas en consola/chat ni commitees `.env` o credenciales. Pide confirmación antes de leer o editar un `.env` local; exige doble confirmación si es de staging o producción.

# Registro de Cambios (`CHANGELOG.md`)

Todos los cambios notables en este proyecto serán documentados en este archivo.

El formato está basado en [Keep a Changelog 1.1.0](https://keepachangelog.com/es-ES/1.1.0/) y este proyecto adhiere a [Versionado Semántico 2.0.0](https://semver.org/lang/es/).

> **Regla de contribución:** Cada Pull Request que introduzca cambios relevantes para usuarios, despliegue o configuración del proyecto debe registrar una entrada bajo la sección `[Unreleased]` siguiendo las pautas de [CONTRIBUTING.md](CONTRIBUTING.md).

---

## [Unreleased]

### Agregado
- Endpoint `GET /productos/resumen` (resumen agregado de inventario: `total_productos`, `total_stock`, `valor_inventario`, `sin_stock`) y metadato `version` (`0.2.0`) en `node-service`, junto con sus pruebas unitarias en `backend/node-service/tests/index.test.js`.
- Licencia MIT en `LICENCE.md`.
- Análisis estático y de seguridad en CI/CD: **SonarQube/SonarCloud** con Quality Gate bloqueante (`sonar-project.properties`), escaneo de secretos con **Gitleaks**, análisis de vulnerabilidades críticas en dependencias e imágenes con **Trivy** y **Snyk**, y actualizaciones automáticas con **Dependabot** (`.github/dependabot.yml`), interrumpiendo publicación y despliegue ante fallos críticos.
- Pipeline de CI/CD en GitHub Actions (`.github/workflows/ci-cd.yml`) disparado en `push` a `develop`/`main` y `pull_request` hacia `main`, con construcción multi-stage de imágenes Docker, ejecución de pruebas unitarias dentro del contenedor, publicación condicionada a Docker Hub y etapa de despliegue a EKS.
- Pruebas unitarias contenerizadas para `python-service` (`backend/python-service/tests/test_main.py` con `pytest` en `requirements-dev.txt`) y `node-service` (`backend/node-service/tests/index.test.js` con `node:test`).
- Manifiestos de Kubernetes en `k8s/backend/` (`configmap.yaml`, `python-service.yaml`, `node-service.yaml`) para desplegar los microservicios del backend desde **Docker Hub** con `NodePort` (`30081`/`30082`), etiquetas de Istio/Kiali, probes diferenciados y límites de recursos para CloudWatch Container Insights.
- Reglas de `URL Rewrite` (`transform` / `url_rewrite_config`) en el módulo `terraform/modules/alb` para exponer `/python/*` y `/node/*` en el puerto `80` sin modificar el código de `backend/`.
- Recurso `aws_db_parameter_group` en `terraform/modules/rds` con `rds.force_ssl = 0` para compatibilidad directa de `node-service` con RDS PostgreSQL en subred privada.
- Outputs `microservice_urls` y variable `dockerhub_namespace` en `terraform/`.
- Instrucción `HEALTHCHECK` en los `Dockerfile` de `python-service` y `node-service`, más documentación operativa en `backend/README.md`.
- Tabla `producto` (`id_producto`, `nombre_producto`, `descripcion`, `precio`, `stock`) y endpoints CRUD `/productos` en `python-service` y `node-service` sobre la BD `ETTRANSVERSAL`.
- Carpeta `backend/` con microservicio base en Python (`python-service`, FastAPI), microservicio base en Node.js (`node-service`, Express), `docker-compose.yml` con PostgreSQL (`ETTRANSVERSAL`), plantilla `.env.example` y conexión a BD lista (tablas y campos pendientes).
- Reglas de Python y Node.js en `.gitignore` para excluir `__pycache__/`, `.venv/`, `node_modules/` y archivos temporales.
- Infraestructura base en AWS con Terraform (`terraform/`) para el proyecto `et`: VPC, EKS (`et-eks`), RDS PostgreSQL, ALB (con listeners para Kiali y Prometheus), Security Groups, ECR dinámico y CloudWatch + Container Insights.
- Manifiestos base de Kubernetes (`k8s/`) con namespace `et` habilitado para inyección de sidecars de Istio y Services NodePort públicos para Kiali y Prometheus.
- Guía operativa de despliegue, configuración del clúster, Istio, Kiali, Prometheus, CloudWatch y limpieza en `COMANDOS.md`.
- Archivo `.gitignore` para excluir estado/caché de Terraform, archivos `*.tfvars`, secretos y binarios de Istio.
- Documentación inicial del proyecto y estrategia de **Trunk-Based Development** en `README.md` y `AGENTS.md`.
- Guía de contribución con convenciones de ramas, Conventional Commits, Pull Requests y validación por pipeline en `CONTRIBUTING.md`.
- Código de Conducta adaptado a Contributor Covenant v2.1 con normas de convivencia para revisiones de código y branching en `CODE_OF_CONDUCT.md`.
- Convención oficial y expresión regular para nombres de ramas en `Nombre.md`.
- Registro de cambios inicial en `CHANGELOG.md`.

### Cambiado
- Registro de contenedores migrado de Amazon ECR a **Docker Hub** (repositorios públicos) en `terraform/outputs.tf`, `terraform/terraform.tfvars.example`, `COMANDOS.md` y `README.md`.
- Valores por defecto de RDS y microservicios en `terraform/variables.tf` y `terraform/terraform.tfvars.example` alineados con el backend (`db_name = "ettransversal"`, `db_username = "et_user"`, `python-service` en `30081` y `node-service` en `30082`).

### Obsoleto
<!-- Funcionalidades que serán eliminadas próximamente -->

### Eliminado
- Recursos y outputs de Amazon ECR (`aws_ecr_repository`, `ecr_repository_urls`, `ecr_registry` y `ecr_login_command`) en `terraform/`.

### Corregido
- Etapa `deploy-eks` de `.github/workflows/ci-cd.yml`: validación obligatoria de `AWS_SESSION_TOKEN` para credenciales temporales de AWS Academy (`ASIA*`), sincronización idempotente (vía Secrets `RDS_ENDPOINT`/`DB_PASSWORD`) o verificación temprana del Secret `db-credentials`, normalización de `DOCKERHUB_USERNAME` a minúsculas, sustitución directa del tag `:sha-<commit>` en un único rollout y recolección de diagnóstico de pods/eventos en caso de fallo.

### Seguridad
<!-- Cambios relacionados con vulnerabilidades o endurecimiento de seguridad -->

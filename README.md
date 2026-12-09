# Examen Transversal

## Estrategia de branching

Se utilizará una estrategia de Trunk Based Development, por lo que existira una rama llamada **main** mientras que para nuevas funcionalidades se crearan ramas segun las conveciones especificadas en **Nombre.md**. se utiliza este enfoque para despliegues mas rapidos y frecuentes. Ademas antes de fusionar a la rama principal se realizarán pruebas automatizadas mediante un pipeline que ejecutara estas pruebas

## Arquitectura, Infraestructura y Clúster Kubernetes

- **`backend/`**: Microservicios en Python (`python-service`, FastAPI en puerto `8001`) y Node.js (`node-service`, Express en puerto `8002`) con CRUD sobre la tabla `producto` en PostgreSQL, más `docker-compose.yml` para desarrollo local. Sus imágenes de contenedor se alojan en **Docker Hub**.
- **Registro de imágenes (Docker Hub):** Las imágenes públicas de `python-service` y `node-service` se encuentran en [https://hub.docker.com/repositories/admin620](https://hub.docker.com/repositories/admin620). Aunque los repositorios son públicos (EKS puede descargar las imágenes sin credenciales), **es necesario iniciar sesión en Docker Hub** para visualizarlos desde el navegador.
- **`terraform/`**: Infraestructura en AWS compatible con AWS Academy (`LabRole`), compuesta por VPC (subredes públicas y privadas con 1 NAT Gateway), clúster EKS (`et-eks`), RDS PostgreSQL (`ettransversal` con `aws_db_parameter_group` para `rds.force_ssl = 0`), Application Load Balancer (con reglas de URL Rewrite en puerto `80` para `/python/*` y `/node/*`, además de listeners dedicados para Kiali y Prometheus), Security Groups y observabilidad con CloudWatch + Container Insights.
- **`k8s/`**: Manifiestos de Kubernetes compuestos por el namespace `et` (`istio-injection=enabled`), los Services `NodePort` públicos para Kiali (`30083`) y Prometheus (`30084`), y los despliegues de `backend/` (`ConfigMap`, `Deployments` y `Services` `NodePort` `30081` y `30082` consumiendo imágenes públicas desde Docker Hub).
- **[COMANDOS.md](COMANDOS.md)**: Guía paso a paso en PowerShell para publicar las imágenes en Docker Hub, aprovisionar la infraestructura con Terraform, conectar `kubectl` al clúster `et-eks`, instalar Istio, Prometheus y Kiali, desplegar los microservicios, validar observabilidad en CloudWatch y ejecutar la limpieza completa.

## Arquitectura de Observabilidad en EKS (Istio, Kiali, Prometheus y CloudWatch)

```mermaid
flowchart TB
    User["Usuario / Cliente"] --> ALB["Application Load Balancer (et-alb)"]

    subgraph AWS_VPC["VPC 10.0.0.0/16 - Subredes Privadas"]
        subgraph EKS["Clúster Amazon EKS (et-eks)"]
            subgraph NS_ET["Namespace: et (istio-injection=enabled)"]
                PY["python-service :8001\n+ sidecar Envoy (istio-proxy)\nNodePort 30081"]
                NODE["node-service :8002\n+ sidecar Envoy (istio-proxy)\nNodePort 30082"]
            end

            subgraph NS_ISTIO["Namespace: istio-system"]
                ISTIOD["istiod (Control Plane\nService Mesh + mTLS PERMISSIVE)"]
                PROM["Prometheus :9090\nNodePort 30084"]
                KIALI["Kiali :20001\nNodePort 30083"]
            end

            subgraph NS_CW["Namespace: amazon-cloudwatch (Add-on EKS)"]
                CWAGENT["cloudwatch-agent\n(DaemonSet métricas)"]
                FLUENT["fluent-bit\n(DaemonSet logs)"]
            end
        end

        RDS[("RDS PostgreSQL\nettransversal :5432")]
    end

    subgraph AWS_CW["Amazon CloudWatch"]
        CW_METRICS["Container Insights\n(Métricas nodos, pods, ALB y RDS)"]
        CW_LOGS["CloudWatch Logs\n/aws/containerinsights/et-eks/*"]
        CW_DASH["Dashboard y Alarmas\n(CPU, Memoria, 5XX, Latencia p99)"]
    end

    ALB -- "HTTP :80 (/python/* -> /*)" --> PY
    ALB -- "HTTP :80 (/node/* -> /*)" --> NODE
    ALB -- "HTTP :20001 (/kiali)" --> KIALI
    ALB -- "HTTP :9090" --> PROM

    PY --> RDS
    NODE --> RDS

    ISTIOD -. "Inyección y config Envoy" .-> PY
    ISTIOD -. "Inyección y config Envoy" .-> NODE
    PROM -- "Scrape métricas Envoy\n(istio_requests_total)" --> PY
    PROM -- "Scrape métricas Envoy\n(istio_requests_total)" --> NODE
    KIALI -- "Consulta métricas y topología" --> PROM
    KIALI -. "Estado del mesh" .-> ISTIOD

    CWAGENT -- "Métricas nodos y pods" --> CW_METRICS
    FLUENT -- "Logs application/host/dataplane" --> CW_LOGS
    ALB -. "Métricas HTTP 5XX / latencia" .-> CW_METRICS
    RDS -. "Métricas CPU / memoria libre" .-> CW_METRICS
    CW_METRICS --> CW_DASH
    CW_LOGS --> CW_DASH
```

## Pipeline CI/CD y Seguridad (GitHub Actions)

- **Workflow:** [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml)
- **Configuraciones adicionales:** [`sonar-project.properties`](sonar-project.properties) y [`.github/dependabot.yml`](.github/dependabot.yml)
- **Disparadores:** `push` a `develop` y `main`, `pull_request` hacia `main`, y ejecución manual (`workflow_dispatch`).
- **Etapas y controles de calidad/seguridad (bloquean el despliegue si fallan):**
  1. **`build-and-test`:** construye la etapa `test` de cada `Dockerfile` multi-stage (`python-service` y `node-service`), ejecuta las pruebas unitarias dentro del contenedor (`pytest -v` y `npm test`), construye la imagen productiva (`runtime`, usuario no-root) y escanea vulnerabilidades críticas en la imagen con **Trivy**.
  2. **`security-scan`:** ejecuta escaneo de secretos con **Gitleaks**, análisis de dependencias/secretos con **Trivy FS** y escaneo de dependencias con **Snyk** (Python y Node.js) interrumpiendo el pipeline ante hallazgos críticos. Además, **Dependabot** revisa semanalmente dependencias de Python, Node.js, Docker, Terraform y GitHub Actions.
  3. **`sonarqube-analysis`:** ejecuta análisis estático de código con **SonarQube / SonarCloud** en cada PR a `main` y push, bloqueando el flujo si no pasa el Quality Gate (`sonar.qualitygate.wait=true`).
  4. **`publish-dockerhub`:** se ejecuta solo si pasan `build-and-test`, `security-scan` y `sonarqube-analysis` (en `push` a `develop`/`main` o ejecución manual) y publica `<DOCKERHUB_USERNAME>/python-service` y `<DOCKERHUB_USERNAME>/node-service` en Docker Hub (`latest`, rama y `sha-<commit>`).
  5. **`deploy-eks`:** en `main`, valida las credenciales de AWS Academy (incluyendo `AWS_SESSION_TOKEN` cuando la clave es `ASIA*`), sincroniza o verifica el Secret `db-credentials` en el namespace `et`, aplica los manifiestos de `k8s/backend/` en un único rollout con el tag `:sha-<commit>` (normalizando el usuario de Docker Hub a minúsculas), verifica `rollout status` y recolecta diagnóstico de pods/eventos si falla. Requiere clúster EKS, RDS, ALB e Istio aprovisionados previamente según [COMANDOS.md](COMANDOS.md).
- **Secrets y Variables en GitHub (`Settings → Secrets and variables → Actions`):**
  - **Secrets:** `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`, `SONAR_TOKEN`, `SNYK_TOKEN` (recomendado para activar Snyk junto a Trivy/Gitleaks); opcionales para despliegue automático en EKS: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN` (sesión vigente de AWS Academy), `RDS_ENDPOINT` y `DB_PASSWORD` (para sincronizar automáticamente el Secret `db-credentials`; si no se definen, `db-credentials` debe existir previamente en el clúster).
  - **Variables opcionales:**
    - SonarQube/SonarCloud: `SONAR_HOST_URL` (por defecto `https://sonarcloud.io`), `SONAR_PROJECT_KEY` (por defecto `MartinPPY_ET_INGE_DEVOPS`) y `SONAR_ORGANIZATION` (requerida en SonarCloud).
    - EKS y BD: `AWS_REGION` (por defecto `us-east-1`), `EKS_CLUSTER_NAME` (por defecto `et-eks`), `DB_NAME` (por defecto `ettransversal`), `DB_USERNAME` (por defecto `et_user`) y `DB_PORT` (por defecto `5432`).

## Consideraciones

Es importante aclarar que en estos tiempos el uso de la IA ya es una realidad en el mundo IT y quien no se adapte a esta metodologia sera considerado **deprecado**. En nuestro caso utilizamos el agente de programación antigravity quien nos ayudo a poder realizar este encargo. Ante esto se creo un fichero llamado `AGENTS.md` el cual diseñamos para orientar a la IA para que nos ayude en este proceso. al igual que utilizamos carpetas como `.agents/` que utiliza el agente para cargar skills que son buenas practicas de desarrollo y contexto que utiliza para no gastar tokens en analizar el codigo por completo.

Dicho esto nos ayudo tambien a la redacción de ficheros importantes para el repositorio, los cuales fueron revisados para su publicación en github. Ademas se utilizaron herramientas como terraform para simplificar el despliegue de infraestructura en AWS, ahorrandonos tiempo para realizar configuraciones en el EKS junto con Istio y Kiali.


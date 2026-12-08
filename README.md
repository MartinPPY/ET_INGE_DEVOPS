# Examen Transversal

## Estrategia de branching

Se utilizará una estrategia de Trunk Based Development, por lo que existira una rama llamada **main** mientras que para nuevas funcionalidades se crearan ramas segun las conveciones especificadas en **Nombre.md**. se utiliza este enfoque para despliegues mas rapidos y frecuentes. Ademas antes de fusionar a la rama principal se realizarán pruebas automatizadas mediante un pipeline que ejecutara estas pruebas

## Arquitectura, Infraestructura y Clúster Kubernetes

- **`backend/`**: Microservicios en Python (`python-service`, FastAPI en puerto `8001`) y Node.js (`node-service`, Express en puerto `8002`) con CRUD sobre la tabla `producto` en PostgreSQL, más `docker-compose.yml` para desarrollo local. Sus imágenes de contenedor se alojan en **Docker Hub**.
- **`terraform/`**: Infraestructura en AWS compatible con AWS Academy (`LabRole`), compuesta por VPC (subredes públicas y privadas con 1 NAT Gateway), clúster EKS (`et-eks`), RDS PostgreSQL (`ettransversal` con `aws_db_parameter_group` para `rds.force_ssl = 0`), Application Load Balancer (con reglas de URL Rewrite en puerto `80` para `/python/*` y `/node/*`, además de listeners dedicados para Kiali y Prometheus), Security Groups y observabilidad con CloudWatch + Container Insights.
- **`k8s/`**: Manifiestos de Kubernetes compuestos por el namespace `et` (`istio-injection=enabled`), los Services `NodePort` públicos para Kiali (`30083`) y Prometheus (`30084`), y los despliegues de `backend/` (`ConfigMap`, `Deployments` y `Services` `NodePort` `30081` y `30082` consumiendo imágenes públicas desde Docker Hub).
- **[COMANDOS.md](COMANDOS.md)**: Guía paso a paso en PowerShell para publicar las imágenes en Docker Hub, aprovisionar la infraestructura con Terraform, conectar `kubectl` al clúster `et-eks`, instalar Istio, Prometheus y Kiali, desplegar los microservicios, validar observabilidad en CloudWatch y ejecutar la limpieza completa.




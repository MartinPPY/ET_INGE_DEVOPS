# Examen Transversal

## Estrategia de branching

Se utilizará una estrategia de Trunk Based Development, por lo que existira una rama llamada **main** mientras que para nuevas funcionalidades se crearan ramas segun las conveciones especificadas en **Nombre.md**. se utiliza este enfoque para despliegues mas rapidos y frecuentes. Ademas antes de fusionar a la rama principal se realizarán pruebas automatizadas mediante un pipeline que ejecutara estas pruebas

## Infraestructura y Clúster Kubernetes

- **`terraform/`**: Infraestructura en AWS compatible con AWS Academy (`LabRole`), compuesta por VPC (subredes públicas y privadas con 1 NAT Gateway), clúster EKS (`et-eks`), RDS PostgreSQL, Application Load Balancer (con listeners para Kiali y Prometheus, y extensible para futuros microservicios), Security Groups, repositorios ECR dinámicos y observabilidad con CloudWatch + Container Insights.
- **`k8s/`**: Configuración base del clúster con el namespace `et` (`istio-injection=enabled`) y los Services `NodePort` públicos para Kiali (`30083`) y Prometheus (`30084`).
- **[COMANDOS.md](COMANDOS.md)**: Guía paso a paso en PowerShell para aprovisionar la infraestructura con Terraform, conectar `kubectl` al clúster `et-eks`, instalar Istio, Prometheus y Kiali, validar observabilidad en CloudWatch y ejecutar la limpieza completa.




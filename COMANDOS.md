# Despliegue de clúster EKS con Terraform, Docker Hub, Istio, Kiali, Prometheus y CloudWatch (et)

Reemplaza los marcadores antes de ejecutar cada comando:

- `<ACCOUNT_ID>`: ID de la cuenta AWS (paso 0).
- `<DOCKERHUB_USER>`: usuario u organización de Docker Hub con repositorios públicos para `python-service` y `node-service`.
- `<ALB_DNS>`: host del output `alb_dns_name`, sin `http://` (paso 2).
- `<RDS_ENDPOINT>`: output `rds_endpoint` (paso 2).
- `<DB_PASSWORD>`: valor de `db_password` en `terraform/terraform.tfvars`.

## 0. Prerrequisitos

```powershell
# Muestra la versión de Terraform; se requiere 1.10 o superior.
terraform version

# Muestra la versión de Docker CLI para construir y subir imágenes a Docker Hub.
docker version

# Muestra la versión del cliente kubectl sin conectarse a ningún clúster.
kubectl version --client

# Muestra la versión de istioctl (instalado con winget); debe ser 1.32.x para calzar con los addons del paso 4.
istioctl version --remote=false

# Muestra la versión de eksctl (instalado con winget).
eksctl version

# Muestra el ID de la cuenta AWS (<ACCOUNT_ID>) y confirma que las credenciales de AWS Academy siguen vigentes.
aws sts get-caller-identity --query Account --output text

# Crea terraform.tfvars desde el archivo de ejemplo (ignorado por Git).
Copy-Item terraform/terraform.tfvars.example terraform/terraform.tfvars

# Abre terraform.tfvars para definir dockerhub_namespace y db_password (mínimo 8 caracteres, sin /, @, " ni espacios).
notepad terraform/terraform.tfvars
```

## 1. Construir y publicar imágenes en Docker Hub

```powershell
# Inicia sesión en Docker Hub.
docker login

# Construye y sube la imagen del microservicio Python (FastAPI, puerto 8001).
docker build -t <DOCKERHUB_USER>/python-service:latest backend/python-service
docker push <DOCKERHUB_USER>/python-service:latest

# Construye y sube la imagen del microservicio Node.js (Express, puerto 8002).
docker build -t <DOCKERHUB_USER>/node-service:latest backend/node-service
docker push <DOCKERHUB_USER>/node-service:latest
```

## 2. Infraestructura con Terraform

```powershell
# Descarga el provider de AWS e inicializa el directorio de Terraform.
terraform -chdir=terraform init

# Valida la sintaxis y la configuración de todos los módulos de Terraform.
terraform -chdir=terraform validate

# Previsualiza la infraestructura a crear: VPC, EKS, RDS (ettransversal), ALB (con URL Rewrite), CloudWatch y Container Insights.
terraform -chdir=terraform plan

# Crea VPC, EKS (3 nodos t3.large), RDS, ALB, CloudWatch y Container Insights; tarda unos 15-20 minutos.
terraform -chdir=terraform apply

# Muestra los outputs: alb_dns_name, microservice_urls, kiali_url, prometheus_url, rds_endpoint y las URLs de CloudWatch.
terraform -chdir=terraform output
```

## 3. Conectar kubectl al clúster

```powershell
# Agrega el contexto del clúster et-eks al kubeconfig local.
aws eks update-kubeconfig --region us-east-1 --name et-eks

# Lista los nodos; deben aparecer 3 nodos en estado Ready.
kubectl get nodes
```

## 4. Instalar Istio, Prometheus y Kiali

```powershell
# Instala solo istiod (perfil minimal): sin ingress gateway ni Service LoadBalancer, y mTLS en PERMISSIVE.
istioctl install --set profile=minimal -y

# Instala el Prometheus de muestra, que guarda las métricas en memoria (sin disco EBS).
kubectl apply -f https://raw.githubusercontent.com/istio/istio/1.32.0/samples/addons/prometheus.yaml

# Instala el Kiali de muestra (acceso anónimo), que lee las métricas de Prometheus.
kubectl apply -f https://raw.githubusercontent.com/istio/istio/1.32.0/samples/addons/kiali.yaml

# Lista los pods de istio-system; istiod, prometheus y kiali deben quedar en Running.
kubectl -n istio-system get pods
```

## 5. Desplegar namespace, credenciales, observabilidad y microservicios

```powershell
# Crea el namespace et con istio-injection=enabled.
kubectl apply -f k8s/namespace.yaml

# Expone Kiali (NodePort 30083) y Prometheus (NodePort 30084) para el ALB.
kubectl apply -f k8s/observability/

# Crea el Secret con las credenciales de RDS PostgreSQL antes de desplegar los pods del backend.
kubectl -n et create secret generic db-credentials --from-literal=POSTGRES_HOST=<RDS_ENDPOINT> --from-literal=POSTGRES_PORT=5432 --from-literal=POSTGRES_DB=ettransversal --from-literal=POSTGRES_USER=et_user --from-literal=POSTGRES_PASSWORD=<DB_PASSWORD>

# Aplica el ConfigMap compartido de configuración no sensible del backend.
kubectl apply -f k8s/backend/configmap.yaml

# Aplica los Deployments y Services NodePort (30081 y 30082) sustituyendo <DOCKERHUB_USER> al vuelo sin modificar los archivos en Git.
(Get-Content k8s/backend/python-service.yaml -Raw) -replace '<DOCKERHUB_USER>', '<DOCKERHUB_USER>' | kubectl apply -f -
(Get-Content k8s/backend/node-service.yaml -Raw) -replace '<DOCKERHUB_USER>', '<DOCKERHUB_USER>' | kubectl apply -f -

# Espera a que ambos Deployments completen su rollout.
kubectl -n et rollout status deployment/python-service
kubectl -n et rollout status deployment/node-service
```

## 6. Verificar microservicios, Istio, Kiali y Prometheus

```powershell
# Muestra los labels del namespace; debe incluir istio-injection=enabled.
kubectl get namespace et --show-labels

# Lista los pods y Services del namespace et; cada pod debe quedar en 2/2 Running (app + istio-proxy).
kubectl -n et get pods,svc

# Verifica los endpoints públicos de python-service a través del ALB (URL Rewrite /python/* -> /*).
curl.exe "http://<ALB_DNS>/python"
curl.exe "http://<ALB_DNS>/python/health"
curl.exe "http://<ALB_DNS>/python/productos"

# Verifica los endpoints públicos de node-service a través del ALB (URL Rewrite /node/* -> /*).
curl.exe "http://<ALB_DNS>/node"
curl.exe "http://<ALB_DNS>/node/health"
curl.exe "http://<ALB_DNS>/node/productos"

# Muestra el estado de sincronización de los sidecars con istiod.
istioctl proxy-status

# Analiza la configuración del mesh en et; no debe reportar errores.
istioctl analyze -n et

# Muestra los Services públicos kiali-public (30083) y prometheus-public (30084).
kubectl -n istio-system get svc

# Abre Kiali en el navegador (http://<ALB_DNS>:20001/kiali).
Start-Process http://<ALB_DNS>:20001/kiali

# Abre Prometheus en el navegador (http://<ALB_DNS>:9090).
Start-Process http://<ALB_DNS>:9090

# Consulta en Prometheus las métricas de peticiones registradas por los sidecars de Istio.
curl.exe "http://<ALB_DNS>:9090/api/v1/query?query=istio_requests_total"
```

## 7. Observabilidad: CloudWatch y Container Insights

```powershell
# Verifica que el add-on amazon-cloudwatch-observability está ACTIVE en el clúster et-eks.
aws eks describe-addon --region us-east-1 --cluster-name et-eks --addon-name amazon-cloudwatch-observability --query 'addon.{Status:status,Version:addonVersion,Issues:health.issues}' --output table

# Lista los pods de cloudwatch-agent y fluent-bit en el namespace amazon-cloudwatch.
kubectl -n amazon-cloudwatch get pods -o wide

# Lista los 4 log groups de Container Insights, su retención en días y los bytes almacenados.
aws logs describe-log-groups --region us-east-1 --log-group-name-prefix /aws/containerinsights/et-eks --query 'logGroups[].{Name:logGroupName,RetentionDays:retentionInDays,StoredBytes:storedBytes}' --output table

# Lista las métricas de CPU y memoria publicadas en el namespace ContainerInsights para et-eks.
aws cloudwatch list-metrics --region us-east-1 --namespace ContainerInsights --dimensions Name=ClusterName,Value=et-eks --query "Metrics[?contains(MetricName, 'cpu') || contains(MetricName, 'memory')].MetricName" --output text

# Consulta puntos recientes de node_cpu_utilization del clúster en los últimos 30 minutos.
aws cloudwatch get-metric-statistics --region us-east-1 --namespace ContainerInsights --metric-name node_cpu_utilization --dimensions Name=ClusterName,Value=et-eks --start-time ((Get-Date).ToUniversalTime().AddMinutes(-30).ToString("yyyy-MM-ddTHH:mm:ssZ")) --end-time ((Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")) --period 60 --statistics Average --output table

# Consulta puntos recientes de node_memory_utilization del clúster en los últimos 30 minutos.
aws cloudwatch get-metric-statistics --region us-east-1 --namespace ContainerInsights --metric-name node_memory_utilization --dimensions Name=ClusterName,Value=et-eks --start-time ((Get-Date).ToUniversalTime().AddMinutes(-30).ToString("yyyy-MM-ddTHH:mm:ssZ")) --end-time ((Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")) --period 60 --statistics Average --output table

# Lanza una consulta en CloudWatch Logs Insights sobre los logs recientes del namespace et.
$QUERY_ID = aws logs start-query --region us-east-1 --log-group-name /aws/containerinsights/et-eks/application --start-time ([DateTimeOffset]::UtcNow.AddMinutes(-30).ToUnixTimeSeconds()) --end-time ([DateTimeOffset]::UtcNow.ToUnixTimeSeconds()) --query-string "fields @timestamp, kubernetes.pod_name, kubernetes.container_name, log | filter kubernetes.namespace_name = 'et' | sort @timestamp desc | limit 20" --query queryId --output text

# Muestra los resultados de la consulta de CloudWatch Logs Insights iniciada en el comando anterior.
aws logs get-query-results --region us-east-1 --query-id $QUERY_ID --output json

# Consulta el estado actual de todas las alarmas CloudWatch del proyecto et.
aws cloudwatch describe-alarms --region us-east-1 --alarm-name-prefix et- --query 'MetricAlarms[].{Alarm:AlarmName,State:StateValue,Metric:MetricName}' --output table

# Obtiene y muestra la URL del dashboard principal de observabilidad en CloudWatch.
$CW_DASHBOARD_URL = terraform -chdir=terraform output -raw cloudwatch_dashboard_url; $CW_DASHBOARD_URL

# Obtiene y muestra la URL directa de Container Insights para EKS en CloudWatch.
$CW_INSIGHTS_URL = terraform -chdir=terraform output -raw cloudwatch_container_insights_url; $CW_INSIGHTS_URL

# Abre el dashboard principal de observabilidad en CloudWatch en el navegador.
Start-Process $CW_DASHBOARD_URL

# Abre la vista de Container Insights para el clúster EKS en el navegador.
Start-Process $CW_INSIGHTS_URL

# Contingencia: activa manualmente el add-on amazon-cloudwatch-observability (sin auto-instrumentación de Application Signals) si una sesión de Academy requiere hacerlo fuera de Terraform.
aws eks create-addon --region us-east-1 --cluster-name et-eks --addon-name amazon-cloudwatch-observability --resolve-conflicts OVERWRITE --configuration-values '{\"manager\":{\"applicationSignals\":{\"autoMonitor\":{\"monitorAllServices\":false}}}}'

# Contingencia: revisa los últimos logs de cloudwatch-agent si no aparecen métricas en ContainerInsights.
kubectl -n amazon-cloudwatch logs daemonset/cloudwatch-agent --tail=50

# Contingencia: revisa los últimos logs de fluent-bit si no llegan logs de contenedores a CloudWatch Logs.
kubectl -n amazon-cloudwatch logs daemonset/fluent-bit --tail=50
```

## 8. Troubleshooting

```powershell
# Describe los pods de et para revisar probes, errores de imagen (Docker Hub) o inyección de sidecar.
kubectl -n et describe pods

# Revisa los logs de aplicación de ambos microservicios.
kubectl -n et logs -l app=python-service -c python-service --tail=50
kubectl -n et logs -l app=node-service -c node-service --tail=50

# Lista los eventos del namespace et ordenados por fecha.
kubectl -n et get events --sort-by=.lastTimestamp

# Si modificaste el Parameter Group sobre una instancia RDS existente, reiníciala para aplicar rds.force_ssl=0.
aws rds reboot-db-instance --region us-east-1 --db-instance-identifier et-postgres

# Muestra los logs de istiod si falla la inyección de sidecars.
kubectl -n istio-system logs deployment/istiod --tail=50

# Muestra los logs de Kiali si el dashboard no carga o no ve a Prometheus.
kubectl -n istio-system logs deployment/kiali --tail=50

# Muestra el estado de los targets del ALB para los microservicios y addons; deben estar healthy.
aws elbv2 describe-target-health --target-group-arn (aws elbv2 describe-target-groups --names et-python-service --query 'TargetGroups[0].TargetGroupArn' --output text)
aws elbv2 describe-target-health --target-group-arn (aws elbv2 describe-target-groups --names et-node-service --query 'TargetGroups[0].TargetGroupArn' --output text)
aws elbv2 describe-target-health --target-group-arn (aws elbv2 describe-target-groups --names et-kiali --query 'TargetGroups[0].TargetGroupArn' --output text)
aws elbv2 describe-target-health --target-group-arn (aws elbv2 describe-target-groups --names et-prometheus --query 'TargetGroups[0].TargetGroupArn' --output text)
```

## 9. Limpieza (para no consumir créditos)

```powershell
# Borra los microservicios, el namespace et y los Services públicos de Kiali/Prometheus.
kubectl delete -R -f k8s/ --ignore-not-found

# Borra el addon de Kiali.
kubectl delete -f https://raw.githubusercontent.com/istio/istio/1.32.0/samples/addons/kiali.yaml --ignore-not-found

# Borra el addon de Prometheus.
kubectl delete -f https://raw.githubusercontent.com/istio/istio/1.32.0/samples/addons/prometheus.yaml --ignore-not-found

# Desinstala istiod y todos los recursos de Istio del clúster.
istioctl uninstall --purge -y

# Borra el namespace istio-system, que istioctl no elimina.
kubectl delete namespace istio-system

# Destruye toda la infraestructura creada por Terraform; tarda unos 10-15 minutos.
terraform -chdir=terraform destroy

# Comprueba que no queden log groups remanentes en /aws/containerinsights/et-eks.
aws logs describe-log-groups --region us-east-1 --log-group-name-prefix /aws/containerinsights/et-eks --query 'logGroups[].logGroupName' --output text

# Borra cualquier log group remanente de /aws/containerinsights/et-eks si Fluent Bit recreó alguno durante el apagado.
aws logs describe-log-groups --region us-east-1 --log-group-name-prefix /aws/containerinsights/et-eks --query 'logGroups[].logGroupName' --output text | ForEach-Object { $_ -split '\s+' } | Where-Object { $_ } | ForEach-Object { aws logs delete-log-group --region us-east-1 --log-group-name $_ }

# Comprueba que no queden dashboards del proyecto et en CloudWatch.
aws cloudwatch list-dashboards --region us-east-1 --dashboard-name-prefix et- --query 'DashboardEntries[].DashboardName' --output text

# Comprueba que no queden alarmas del proyecto et en CloudWatch.
aws cloudwatch describe-alarms --region us-east-1 --alarm-name-prefix et- --query 'MetricAlarms[].AlarmName' --output text

# Lista los clústeres EKS; no debe aparecer et-eks.
aws eks list-clusters --output text

# Lista los balanceadores; no debe quedar et-alb.
aws elbv2 describe-load-balancers --query 'LoadBalancers[].LoadBalancerName' --output text

# Lista las instancias RDS; no debe quedar ninguna del proyecto.
aws rds describe-db-instances --query 'DBInstances[].DBInstanceIdentifier' --output text

# Lista los NAT Gateways activos; no debe quedar ninguno.
aws ec2 describe-nat-gateways --filter Name=state,Values=available --query 'NatGateways[].NatGatewayId' --output text
```

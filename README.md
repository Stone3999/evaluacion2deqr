# evaluacion2deqr

## Observabilidad

La aplicación envía trazas y logs de peticiones HTTP a OpenObserve. Configura estas variables
antes de iniciar el contenedor; `OPENOBSERVE_URL` debe ser la URL base de la instancia:

```powershell
$env:OPENOBSERVE_URL = "https://openobserve.example.com"
$env:OPENOBSERVE_AUTH = "usuario@ejemplo.com:contraseña"
docker compose up -d --build
```

Los logs HTTP registran fecha, tipo de petición, método, ruta, código de respuesta y duración.
No se guardan cuerpos de petición ni direcciones IP.

Para habilitar la observabilidad en GitHub Actions, configura estos **repository secrets**:

- `OPENOBSERVE_URL`: URL base de OpenObserve (usa HTTPS).
- `OPENOBSERVE_AUTH`: `usuario:contraseña` de OpenObserve, sin el prefijo `Basic`.
- `EC2_SSH_KEY`: llave privada que ya utiliza el despliegue a EC2.

Si faltan los secretos de OpenObserve, las pruebas y el despliegue siguen, pero no se envían
eventos ni se crean/actualizan los dashboards.

Después de un despliegue, Actions crea o actualiza los dashboards **Commits y pipelines CI/CD**,
**Peticiones HTTP de usuarios** y **Recursos del servidor EC2** en la carpeta `default`. Los
eventos se guardan en los streams `pipeline_events`, `http_requests` y `ec2_metrics`.

El dashboard **Recursos del servidor EC2** recibe muestras del CPU y la memoria RAM
del host donde corre el CRUD cada 30 segundos; sus registros se guardan en `ec2_metrics`.
El dashboard de pipelines también guarda el paso que falló y los errores específicos
de Playwright. Para fallos del despliegue, muestra un resumen; los mensajes exactos y
los logs del contenedor están en el paso SSH del workflow de GitHub Actions.

Para poblar los dashboards con 100 registros sintéticos de pipeline y 100 muestras
de CPU/RAM, ejecuta **Seed synthetic pipeline history** desde Actions. Sus fechas
se distribuyen durante las últimas 23 horas. Las métricas de ejemplo van al stream
separado `ec2_metrics_demo`; no se mezclan con las mediciones reales de `ec2_metrics`.
Esta ejecución de demostración no despliega la aplicación.

Rota las credenciales de OpenObserve que se hayan expuesto anteriormente en el repositorio y
guarda la nueva credencial únicamente como secreto; eliminarla del código actual no la borra del
historial de Git.

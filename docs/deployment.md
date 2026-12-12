# Despliegue en VPS1

Pasos pendientes de aprobar antes de tocar producción. Hechos comprobados: LinkSafe se despliega con la misma acción en `/home/ubuntu/docker/linksafe` detrás de Nginx Proxy Manager en `proxy-network`; Authelia 4.39.28 en VPS1 con forward-auth. Suposiciones a verificar: Authelia se llama `authelia` en `proxy-network` (puerto 9091) y tiene activo el endpoint `auth-request`, que es el que usa nginx.

## 1. DNS

Registro `go.digitalpartners.es` apuntando a VPS1 (A/AAAA o CNAME, como los demás subdominios).

## 2. Secretos del repositorio

En GitHub > Settings > Secrets del repo: `SSH_HOST`, `SSH_PORT`, `SSH_USER`, `SSH_PRIVATE_KEY` (los mismos que LinkSafe).

## 3. Carpeta en VPS1

```bash
mkdir -p /home/ubuntu/docker/go-shortener/data
sudo chown 1001:1001 /home/ubuntu/docker/go-shortener/data
# copiar docker-compose.yml del repo a esa carpeta
```

El contenedor corre como UID 1001 y escribe `data/go.db`. Copia de seguridad: ese archivo (con `-wal`/`-shm` si existen, o `sqlite3 go.db ".backup copia.db"`).

## 4. Authelia

Añadir las reglas de [deploy/authelia-access-control.yml](../deploy/authelia-access-control.yml) a `access_control.rules`, por encima de cualquier regla general de `*.digitalpartners.es`, y reiniciar Authelia.

## 5. Nginx Proxy Manager

Nuevo Proxy Host `go.digitalpartners.es` → `http://go-shortener:3000`, SSL con Force SSL, y en *Advanced* el contenido de [deploy/npm-advanced.conf](../deploy/npm-advanced.conf).

## 6. Primera publicación

Crear una *release* (`./release.sh` y publicar la etiqueta en GitHub). La acción sube la imagen y ejecuta `docker compose pull && up -d`.

## Comprobaciones

```bash
# Público: 404 para un código inexistente, no redirige a Authelia
curl -sI https://go.digitalpartners.es/no-existe | head -1
# Protegido: sin sesión redirige a Authelia
curl -sI https://go.digitalpartners.es/admin | grep -i location
# Suplantación: con cabecera falsa en ruta pública el proxy la borra; en /admin manda Authelia
curl -sI -H 'Remote-User: otro' https://go.digitalpartners.es/admin | grep -i location
# El contenedor no publica puertos
docker port go-shortener   # sin salida
```

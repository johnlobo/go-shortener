# Despliegue en VPS1

Proxy: Caddy 2.11 (red Docker `proxy`). Identidad: Authentik 2026.11; las apps hacen login en `oauth.vps1.digitalpartners.es` y la administración está en `auth.vps1.digitalpartners.es` (detalles en `johnlobo/vps1-authentik`, `docs/ARQUITECTURA.md`). Nombre provisional `go.vps1.digitalpartners.es` (cubierto por el DNS comodín); `go.digitalpartners.es` necesitará un registro en Opalstack.

## Autenticación

OIDC en la propia app (no forward auth), para que el login vaya y vuelva a Go sin pasar por el panel de Authentik y para cerrar las dos sesiones al salir. Caddy solo enruta. Como Go ya no confía en cabeceras, otros contenedores de la red `proxy` no pueden suplantar usuarios.

## Pasos

1. **Authentik**: ver [deploy/authentik.md](../deploy/authentik.md).
2. **Carpeta**:
   ```bash
   mkdir -p /home/ubuntu/docker/go-shortener/data
   sudo chown 1001:1001 /home/ubuntu/docker/go-shortener/data
   # copiar compose.yml del repo y crear .env (chmod 600) a partir de .env.example
   ```
3. **Imagen**: publicar una *release* (`./release.sh`). La acción sube `ghcr.io/johnlobo/go-shortener` y, si el repo tiene los secretos `SSH_HOST`, `SSH_PORT`, `SSH_USER`, `SSH_PRIVATE_KEY`, despliega en `/home/ubuntu/docker/go-shortener`.
4. **Caddy**: copia de seguridad (`Caddyfile.bak-go-<fecha>`), añadir [deploy/go.caddy](../deploy/go.caddy) al final y `docker exec caddy caddy reload --config /etc/caddy/Caddyfile`.

Copia de seguridad de datos: `data/go.db` (`sqlite3 go.db ".backup copia.db"`).

## Comprobaciones

```bash
curl -sI https://go.vps1.digitalpartners.es/no-existe | head -1        # 404, sin login
curl -sI https://go.vps1.digitalpartners.es/admin | grep -i location   # /auth/login?next=/admin
docker port go-shortener                                               # sin salida
```

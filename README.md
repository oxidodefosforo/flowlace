# Flowlace Web

Versión web de Flowlace para trabajar con **varias empresas independientes**, cada una con sus usuarios, roles personalizables y permisos por proyecto. Es **independiente** de Flowlace
Desktop: tiene su propia base de datos, sus usuarios, su configuración y su almacenamiento. No se sincroniza ni se conecta
con la app de escritorio.

- **Frontend:** HTML/CSS/JS estático. Es la misma interfaz que Flowlace Desktop: módulos copiados a `frontend/app/` y
  módulos web propios en `frontend/web/`.
- **Backend:** PHP 8.1+ (sin frameworks ni dependencias de Composer) más MySQL/MariaDB.
- **Hosting:** Hostinger Premium o cualquier hosting compartido con PHP + MySQL. Node solo se usa para compilar en tu
  ordenador.

## Contenido del repositorio

| Carpeta | Qué es | Dónde va en el servidor |
|---|---|---|
| `frontend/app/` | Interfaz de Flowlace copiada del escritorio: proyectos, tareas, recursos, workflows, diagramas. | Se compila en `public_html/app.js` |
| `frontend/web/` | Adaptación web: `api.js` (conexión con PHP), sincronización por registro, login/invitaciones/recuperación, Users & access, arranque. | Se compila en `public_html/` |
| `frontend/styles/`, `fonts/`, `shared/` | Estilos, fuentes locales y reglas de datos compartidas. | `public_html/` |
| `public/` | `api/index.php` (único PHP público) y `.htaccess`. | `public_html/` |
| `server/src/` | Código PHP: API, sesiones, permisos, invitaciones, correo, almacenamiento. | `flowlace_private/` (**fuera** de `public_html`) |
| `server/migrations/` | Esquema SQL numerado. | `flowlace_private/` |
| `server/bin/` | Herramientas CLI: `migrate.php`, `create-master.php`, `backup.php`. | `flowlace_private/` |
| `server/config.example.php` | Configuración de ejemplo, sin secretos. | Copiar como `flowlace_private/config.php` |
| `tests/` | Pruebas de API y de navegador contra PHP + MySQL reales. | No se sube |
| `docs/` | Instalación, despliegue, operación y permisos. | No se sube |

## Uso rápido (local)

```bash
npm run build                       # genera dist/public_html y dist/flowlace_private
cp server/config.example.php server/config.php   # y edítalo: env=development, base de datos local, mail=outbox
php server/bin/migrate.php
php server/bin/create-master.php --email=tu@correo --name="Juan"
npm run dev                         # http://localhost:8080
```

Pruebas: `npm test` (API y migración, 26 pruebas) y `npm run test:ui` (navegador). Ver [docs/INSTALL.md](docs/INSTALL.md).

## Documentación

- [docs/INSTALL.md](docs/INSTALL.md): requisitos, ejecución local, crear el Master, SMTP y enlaces, y despliegue en
  Hostinger Premium (qué es público y qué queda fuera de `public_html`).
- [docs/OPERATIONS.md](docs/OPERATIONS.md): actualizar sin perder datos, backups y restauración.
- [docs/PERMISSIONS.md](docs/PERMISSIONS.md): empresas, Platform Owner, roles y permisos, códigos para crear empresas, qué comprueba el servidor y cómo se verifica.

# Operación: actualizar, copias de seguridad y restauración

## Actualizar a una versión nueva sin perder datos

Los datos viven solo en la base de datos MySQL. Lo que se reemplaza en una actualización es código. Las migraciones son
archivos numerados que solo **crean o amplían** tablas: nunca borran ni reinicializan datos. Cada una se aplica una sola
vez y queda registrada en `schema_migrations`.

1. **Haz un backup.** Es opcional pero recomendado:
   ```bash
   php bin/backup.php
   ```
2. **Compila en tu ordenador:**
   ```bash
   npm run package
   ```
3. **Sube y reemplaza:**
   - Todo el contenido de `public_html/`.
   - En `flowlace_private/`: solo las carpetas `src/`, `bin/` y `migrations/` y el archivo `VERSION`.
   - **No toques** `flowlace_private/config.php` ni `flowlace_private/storage/`.
4. **Aplica las migraciones pendientes.** Si no hay ninguna, el comando lo dice y no hace nada:
   ```bash
   cd ~/domains/tuempresa.com/flowlace_private && php bin/migrate.php --backup
   ```
   Sin SSH, crea en hPanel un Cron Job puntual con
   `php /home/uXXXX/domains/tuempresa.com/flowlace_private/bin/migrate.php --backup`, y bórralo cuando se haya ejecutado.

Mientras la base de datos esté en una versión anterior a la que espera el código, la API responde *maintenance* y no
guarda nada. Los navegadores abiertos muestran "The server is being updated" y conservan los cambios pendientes. Al
terminar la migración, continúan guardando solos.

## Actualizar de la 1.0 a la 1.1 (empresas, roles y permisos)

La 1.1 añade la migración `002_companies` y no borra ni reinicializa nada:
- Antes de migrar se hace un backup automático: `migrate.php --backup`, o el instalador cuando hay migraciones pendientes.
- El workspace actual pasa a ser la **empresa inicial**, con el mismo nombre y exactamente los mismos registros, ids, posiciones y layouts.
- Tu cuenta Master, identificada por su id, sigue siendo la única **Platform Owner** y además es **Company Owner** de esa empresa. Conserva su contraseña.
- Los miembros existentes pasan a **Task Editor**, con sus mismos proyectos.
- Las invitaciones pendientes conservan sus proyectos y reciben el rol Task Editor.
- Si se interrumpe, se puede volver a ejecutar: cada paso comprueba antes de actuar y no duplica empresas, roles ni pertenencias.
- Los backups de la 1.0 se pueden restaurar en la 1.1: se recrea su estructura, se cargan los datos y se migran.

Los pasos son los mismos que en cualquier actualización, descritos arriba o en "Despliegue sin SSH". Después de actualizar, revisa en *Settings → Roles & Permissions* si quieres ajustar los permisos por defecto de tu empresa.

## Copias de seguridad

`bin/backup.php` hace una copia **consistente** (una sola transacción de lectura, mientras la aplicación sigue en uso) de
todas las tablas:
- usuarios y hashes de contraseña;
- accesos por proyecto;
- invitaciones;
- registros: proyectos, tareas, layouts, configuración;
- historial y preferencias personales.

No incluye sesiones ni contadores de límite de intentos. Genera `storage/backups/flowlace-AAAAMMDD-HHMMSS-manual.jsonl.gz`
y lo **verifica** antes de darlo por bueno.

```bash
php bin/backup.php                  # copia ahora
php bin/backup.php --keep=30        # copia y conserva solo las 30 más recientes
php bin/backup.php --inspect=FILE   # comprobar un archivo sin tocar nada
```

**Copia diaria automática** (hPanel → Avanzado → Cron Jobs, por ejemplo cada día a las 02:17):
```
php /home/uXXXX/domains/tuempresa.com/flowlace_private/bin/backup.php --keep=30
```
**Fuera del servidor.** Descarga de vez en cuando `storage/backups/` a otro sitio. Los backups automáticos de Hostinger
(hPanel → Archivos → Backups, que incluyen las bases de datos) son una segunda capa. También puedes exportar la base desde
phpMyAdmin.

## Restaurar

```bash
php bin/backup.php --restore=storage/backups/flowlace-20261201-021700-manual.jsonl.gz
```
1. Se comprueba el archivo (formato, integridad y número de filas).
2. Se hace una copia `before-restore` de los datos actuales.
3. Se reemplaza todo en una sola transacción: si algo falla, no cambia nada.
4. Si el backup es de una versión anterior, se aplican las migraciones pendientes.

Después de restaurar, todas las sesiones se cierran y los navegadores abiertos recargan los datos. Pide confirmación
escribiendo `RESTORE`. Añade `--yes` para usarlo en scripts.

**Restaurar en otro servidor:**
1. Instala la aplicación (INSTALL.md, pasos 1 a 5).
2. Ejecuta `php bin/migrate.php`.
3. Ejecuta `php bin/backup.php --restore=archivo --yes`.

El Master y los usuarios vienen dentro del backup.

## Exportaciones

*Settings → Workspace & account → Download JSON export* descarga lo que ese usuario puede ver. El Master obtiene todo; un
miembro, solo sus proyectos y la configuración compartida. El Master puede importar una exportación de Flowlace (web o
escritorio): añade registros nuevos, no borra nada y se guarda en una sola transacción. Una exportación no sustituye a
un backup: no contiene usuarios ni accesos.

## Despliegue sin SSH (sitio actual: flowlace.bimreadystudio.com)

Instalación actual:
- Subdominio `flowlace.bimreadystudio.com`, con su carpeta pública en `public_html/flowlace`.
- Código privado en `domains/bimreadystudio.com/flowlace_private`, fuera de `public_html`.
- Base de datos `u331117814_flowlace`.
- Copia de seguridad diaria a las 02:17 (tarea programada en hPanel con `bin/backup.php --keep=30`).

El código se publica en dos ramas del repositorio `oxidodefosforo/flowlace`. La rama `main` del escritorio no se toca.
- **`web`:** el código fuente de este proyecto.
- **`web-dist`:** el sitio ya compilado, más `install.php` y `sites/`. Se genera con `sh scripts/publish-dist.sh` y nunca
  contiene `config.php` ni datos. La configuración inicial solo viaja cifrada (`sites/*.config.enc`, AES-256-GCM); la
  clave no está en git.

Para actualizar ese sitio:
1. En tu ordenador:
   ```bash
   npm test && sh scripts/publish-dist.sh
   ```
2. En el servidor, despliega la rama `web-dist` de `https://github.com/oxidodefosforo/flowlace.git` en la carpeta
   `fl-installer` de `public_html`. Puedes hacerlo desde hPanel → Git, o desde la API de Hostinger con
   `hosting_git_deploy-website-repository`.
3. Crea una tarea programada temporal con este comando:
   ```
   /usr/bin/php /home/u331117814/domains/bimreadystudio.com/public_html/fl-installer/install.php bimreadystudio
   ```
   Al ejecutarse:
   - hace un backup si hay migraciones pendientes;
   - actualiza el código y aplica las migraciones;
   - conserva `config.php` y `storage/`;
   - borra la carpeta `fl-installer`.
4. Borra la tarea programada cuando haya corrido (su salida muestra el resultado).

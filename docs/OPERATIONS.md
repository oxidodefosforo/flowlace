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

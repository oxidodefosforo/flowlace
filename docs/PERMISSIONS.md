# Roles y permisos

Todas las comprobaciones se hacen **en el servidor, en cada petición**: lectura, escritura, exportación, actividad y
contadores. Ocultar botones en la interfaz es solo comodidad. El servidor lee de la base de datos, en cada petición, el
usuario, su rol, si está activo y su lista de proyectos. Por eso desactivar a alguien, cambiar su contraseña o quitarle un
proyecto afecta **inmediatamente** a las sesiones ya abiertas.

## Master (una sola cuenta)

Tiene control total:
- todos los proyectos;
- crear, archivar y borrar proyectos;
- configuración de la empresa: fases, disciplinas, roles, equipos, valores por defecto y apariencia;
- personas;
- workflow estándar y diseño de diagramas (layouts globales y filtrados);
- invitar usuarios, decidir y cambiar a qué proyectos accede cada uno;
- desactivar y reactivar usuarios;
- reenviar y revocar invitaciones;
- importar datos.

## Member

**Puede:**
- Iniciar sesión con su email y su contraseña.
- Ver los proyectos que el Master le autorizó, con **todas** sus tareas, incluidas las creadas o asignadas a otras
  personas. También ve la configuración compartida: fases, personas, disciplinas y workflow.
- Actualizar la información operativa de esos proyectos:
  - tareas y entregables: crear, editar, borrar y reordenar, con estado, avance, fechas, prioridad, responsables y notas;
  - horas planificadas;
  - fechas, estado y notas de las fases del proyecto;
  - en el propio proyecto: `status`, `pmId`, `description`, `notes`, `links` y `wfRoleMap` (quién cubre cada rol).
- Cambiar su contraseña y su nombre.

**No puede**, aunque llame directamente a la API:
- Ver o tocar proyectos no autorizados, ni sus tareas, entregables u horas. Tampoco cambiando el `projectId` de un
  registro: se comprueba el proyecto de antes y el de después.
- Crear, borrar, reordenar o archivar proyectos.
- Cambiar nombre, código, cliente, equipo, disciplinas, alcance del workflow o layout del diagrama de un proyecto.
- Quitar fases de un proyecto.
- Cambiar configuración, catálogos, personas, workflow estándar o diseño de diagramas.
- Usar ningún endpoint `admin/*`: usuarios, invitaciones, accesos, correo, renombrar.
- Cambiarse el rol o darse permisos. `me/profile` solo acepta `name`; cualquier otro campo se ignora. Los campos de este
  tipo dentro de un registro son datos sin efecto.

Un lote de cambios con una sola operación prohibida se rechaza **entero** (403 `forbidden`) y no se aplica nada.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Usuarios, roles, accesos, invitaciones, sesiones | Tablas propias (`users`, `project_access`, `invitations`, `sessions`). **Nunca** son registros de datos, así que no se pueden modificar con `commit`. |
| Datos de Flowlace (proyectos, tareas, layouts…) | Tabla `records`: un registro por elemento, con ID estable, versión, posición y `project_id` derivado. |
| Preferencias personales | `user_state`, por usuario. |

## Seguridad de la API

- **Contraseñas:** `password_hash` (bcrypt). Mínimo 10 caracteres. Se cambia el hash automáticamente si PHP mejora el
  algoritmo.
- **Sesiones:**
  - Cookie aleatoria con `HttpOnly`, `Secure` y `SameSite=Lax`. En la base de datos solo se guarda su hash.
  - Caducan a los 30 días o tras 7 días sin uso.
  - Se invalidan al cambiar la contraseña, al restablecerla o al desactivar al usuario.
- **CSRF:** toda escritura exige `POST` + `Content-Type: application/json` + cabecera `X-Flowlace` + el token CSRF de la
  sesión + que el `Origin` sea el mismo sitio.
- **SQL:** todas las consultas son preparadas. Nada se concatena en el SQL.
- **Límites:**

  | Acción | Límite |
  |---|---|
  | Inicio de sesión | 8 intentos por email y 30 por IP cada 15 minutos |
  | Recuperación de contraseña | 3 por email y 10 por IP cada hora |
  | Comprobación de tokens | 60 por IP cada 15 minutos |
  | Instalación web | 10 por IP cada hora |

  La recuperación siempre responde lo mismo, para no revelar qué emails existen.
- **Secretos:** solo en `flowlace_private/config.php`, fuera de `public_html` y fuera del repositorio. El frontend no
  contiene ninguno.
- **Registro de seguridad:** quedan anotados los inicios de sesión, fallos, invitaciones, cambios de acceso y
  desactivaciones. El Master los ve en *Settings → Users & access → Security log*.

## Conflictos y guardado

Cada cambio viaja como una operación sobre un registro concreto, con la versión desde la que se editó. Nunca se envía el
proyecto entero.
- Si otra persona cambió ese registro mientras tanto, el servidor responde **409 conflict** con la versión actual. La
  interfaz muestra ambas versiones para elegir: nunca hay un "el último gana" silencioso.
- Reintentar la misma operación, por ejemplo tras perder la respuesta, se aplica una sola vez.
- El indicador muestra *Saving… / Saved / Save failed / Disconnected / Conflict — review*. Solo pasa a *Saved* cuando el
  servidor confirma.
- Lo que no se pudo guardar se conserva en el navegador como red de seguridad, y se ofrece al volver a entrar.

## Cómo se verifica

`tests/api.test.js` (23 pruebas) y `tests/ui.test.js` comprueban:
- Un miembro ve todas las tareas de sus proyectos y nada de otros, también en el feed de cambios, la exportación, la
  actividad y los contadores.
- Un miembro edita la información operativa, y no puede tocar la configuración, la estructura ni los permisos por
  llamadas directas: 22 casos de escritura prohibida y todos los endpoints de administración.
- Las invitaciones caducadas, revocadas, reemplazadas o usadas no funcionan.
- La recuperación de contraseña y el cierre de sesiones.
- Desactivar a un usuario o quitarle acceso bloquea sus sesiones abiertas.
- Los cambios simultáneos dan conflicto.
- Los datos, las preferencias y los layouts se recuperan en otra sesión.
- Las migraciones son idempotentes.
- Backup y restauración.

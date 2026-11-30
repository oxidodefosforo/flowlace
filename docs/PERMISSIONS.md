# Empresas, roles y permisos (Flowlace Web 1.1)

El servidor comprueba **todo, en cada petición**: lectura, escritura, exportación, actividad y contadores. Ocultar botones en la interfaz es solo comodidad.

En cada petición se leen de la base de datos la cuenta, la empresa de la sesión, la pertenencia, el rol, los permisos y los proyectos autorizados. Así, cualquier cambio afecta **inmediatamente** a las sesiones ya abiertas, y la página abierta se recarga sola. Esto vale para:
- cambiar un rol o sus permisos;
- desactivar una pertenencia;
- quitar un proyecto;
- suspender una empresa.

## Conceptos separados

| Concepto | Dónde vive | Qué decide |
|---|---|---|
| **Cuenta** | `users` | Identidad (email) y contraseña. Una por email. |
| **Platform Owner** | `users.role = 'master'` + `master_lock = 1` (único por índice) | Administración global. **No es un rol de empresa ni un permiso**: ninguna petición de empresa puede darlo, copiarlo ni quitarlo. |
| **Pertenencia** | `memberships` (usuario, empresa, rol, estado) | A qué empresas pertenece la cuenta y con qué rol en cada una. |
| **Rol de empresa** | `company_roles` (copias propias de cada empresa) | Qué **acciones** permite, con claves estables. |
| **Acceso a proyectos** | `project_access` (empresa, usuario, proyecto) | Qué proyectos **ve**. Los Company Owners ven todos los de su empresa. Un permiso como "Edit tasks" no da acceso a ningún proyecto. |

**Empresa de la sesión.** Se elige con `me/company` y el servidor la guarda en la sesión tras comprobar la pertenencia. Las peticiones nunca llevan un `company_id`, y si lo llevan se ignora.

**Aislamiento.** Todos los datos llevan `company_id`: registros, cambios, preferencias, accesos, invitaciones, roles y registro de auditoría. La clave de los registros es `(company_id, coll, id)`, así que un mismo id puede existir en dos empresas sin mezclarse. Las referencias se resuelven siempre dentro de la empresa:
- proyecto de una tarea;
- entregable de una tarea;
- persona asignada.

## Permisos

El catálogo está en `server/src/permissions.json`. El servidor y el navegador usan el mismo archivo. Todo permiso no concedido queda denegado.

| Grupo | Clave | Etiqueta |
|---|---|---|
| Company administration | `company.settings` | Manage company settings (datos y logo, valores por defecto, fases, disciplinas, roles profesionales, equipos) |
| | `company.audit` | View the security log |
| Users & invitations | `users.view` | View members and invitations |
| | `users.invite` | Invite people, resend and revoke invitations *(requiere users.view)* |
| | `users.manage` | Change members' roles, deactivate/reactivate memberships *(requiere users.view)* |
| Roles & permissions | `roles.manage` | Create, edit and delete roles *(requiere users.view)* |
| Projects | `projects.create` | Create projects (el creador recibe acceso automáticamente) |
| | `projects.edit` | Edit project information and phase schedule |
| | `projects.archive` | Archive and restore projects |
| | `projects.delete` | Delete projects |
| | `projects.access` | Manage who can access each project *(requiere users.view)* |
| Workflows | `workflows.edit` | Edit workflow structure and dependencies (borrador del workflow de la empresa, alcance del workflow en proyectos) |
| | `workflows.layout` | Edit diagram layouts (posiciones, zonas, carriles, rutas, quiebres, anclajes) |
| | `workflows.publish` | Publish the shared company workflow *(requiere workflows.edit)* |
| Tasks & deliverables | `tasks.create` | Create tasks and deliverables |
| | `tasks.edit` | Edit tasks and deliverables (nombre, notas, enlaces, fase, disciplina, orden) |
| | `tasks.status` | Change status, progress, dates and priority |
| | `tasks.assign` | Change assignees (incluye quién cubre cada rol del workflow) |
| | `tasks.delete` | Delete tasks and deliverables |
| Resources | `resources.plan` | Plan hours on projects |
| | `resources.manage` | Manage people and capacity |
| Reports & exports | `data.export` | Export data (JSON) |
| | `data.import` | Import data (JSON) |

**Cómo se aplica a los cambios de datos.** Cada operación (`put`, `del` o `move`) se clasifica según la colección y los **campos que realmente cambian** (sección `rules` del mismo archivo).

Ejemplos:
- cambiar `status`, `due` o `priority` de una tarea exige `tasks.status`;
- cambiar `assignedToId` exige `tasks.assign`;
- `archived` de un proyecto exige `projects.archive`;
- `wfLayout` exige `workflows.layout`.

Además se exige acceso al proyecto anterior y al nuevo del registro. Un lote con una sola operación prohibida se rechaza entero.

**Responsables.** Los responsables son las *People* del catálogo de recursos. Una persona puede vincularse a una cuenta (*Users & Invitations → Person*); al aceptar una invitación se crea y vincula sola. Solo se pueden asignar personas activas. Si la persona está vinculada a una cuenta, esa cuenta además tiene que ser un miembro activo con acceso al proyecto. El servidor y el selector aplican la misma regla.

**Comentarios.** Flowlace no tiene un módulo de comentarios, así que no hay permiso de comentarios (no se inventaron módulos). Las notas de la tarea dependen de `tasks.edit`.

## Roles iniciales de cada empresa

| | Owner | Project Manager | Task Editor | Viewer |
|---|:-:|:-:|:-:|:-:|
| Configuración de empresa, auditoría | ✓ | | | |
| Ver miembros | ✓ | ✓ | | |
| Invitar, gestionar miembros, roles, acceso a proyectos | ✓ | | | |
| Crear, editar y archivar proyectos | ✓ | ✓ | | |
| Eliminar proyectos | ✓ | | | |
| Workflows: estructura y layouts | ✓ | ✓ | | |
| Publicar workflow compartido | ✓ | | | |
| Tareas: crear, editar, estado, asignar | ✓ | ✓ | ✓ | |
| Eliminar tareas | ✓ | ✓ | | |
| Planificar horas | ✓ | ✓ | | |
| Gestionar personas y capacidad | ✓ | | | |
| Exportar | ✓ | ✓ | ✓ | |
| Importar | ✓ | | | |

- **Viewer** solo consulta sus proyectos autorizados: tareas, workflows y paneles. Gestiona su contraseña y sus preferencias de visualización.
- **Company Owner** está protegido:
  - siempre tiene todos los permisos y ve todos los proyectos de su empresa;
  - no se puede renombrar, editar ni borrar;
  - nunca se puede degradar ni desactivar al último owner activo; la comprobación se hace bajo bloqueo.

## Reglas contra la escalada

- Quien gestiona roles no puede conceder permisos que no tiene.
- Quien no es owner no puede cambiar un rol que tenga permisos que él no tiene.
- Solo un Company Owner puede nombrar a otro owner.
- Al asignar roles o invitar, solo se ofrecen roles cuyos permisos ya tiene quien asigna.
- Se rechaza cualquier clave de permiso desconocida, como `platform.owner` o `*`.
- Los administradores de empresa nunca tocan cuentas: ni contraseñas, ni emails, ni otras empresas. Desactivar a alguien en una empresa no afecta a las demás.

## Códigos para crear empresas (Platform Owner)

1. *Settings → Platform → Company creation codes*:
   - opcionalmente, un email al que queda reservado el código;
   - días de validez;
   - una nota.

   Se genera un enlace `?company=CÓDIGO`, que se muestra una sola vez y solo se guarda su hash.
2. La persona abre el enlace:
   - si ya tiene cuenta, inicia sesión;
   - si no, crea la cuenta con nombre, email y contraseña.

   Después escribe el nombre de la empresa.
3. En **una transacción**, con la fila del código bloqueada:
   - se crea la empresa, con copias de los roles por defecto y de la configuración por defecto;
   - la persona queda como Company Owner;
   - el código se marca como usado, con quién lo usó y qué empresa creó.

   Dos peticiones simultáneas: solo una gana.

El listado muestra el estado de cada código: pendiente, usado, caducado o revocado. El código nunca da acceso a la administración de la plataforma.

## Pruebas

**`tests/api.test.js` (22):**
- Control global del Platform Owner.
- Códigos: uso único, condición de carrera, caducado, revocado, ligado a un email.
- Aislamiento entre dos empresas, incluso con los mismos ids y con `companyId` manipulado en el cuerpo o la URL.
- Invitaciones que conservan empresa, rol y proyectos.
- Lo que permite y lo que niega cada rol: PM, Task Editor y Viewer.
- Responsables autorizados.
- Rol personalizado, con efecto en una sesión abierta al conceder y al retirar.
- Escalada imposible.
- Último owner protegido.
- Una cuenta en dos empresas con roles distintos.
- Suspensión de empresa.
- CSRF, rutas antiguas, conflictos, reintentos, preferencias y layouts, retirada de acceso, invitaciones caducadas o revocadas, recuperación de contraseña, migraciones repetidas, backup y restauración.

**`tests/migration.test.js` (4):** parte de una base de la 1.0 y la actualiza.
- Se conservan los ids, versiones, posiciones, layouts, rutas y anclajes.
- El Master mantiene su contraseña.
- El miembro pasa a Task Editor con los mismos proyectos.
- La invitación pendiente conserva sus proyectos.
- Repetir la migración no duplica nada.
- Un backup de la 1.0 se restaura en la 1.1.

**`tests/ui.test.js`, en navegador:**
- invitación y aceptación;
- el miembro ve solo lo suyo;
- panel *Roles & Permissions*: "Save as new role";
- asignación del rol desde *Users & Invitations*, con recarga automática de la sesión abierta del miembro;
- código de empresa → empresa nueva;
- selector de empresa del Platform Owner, con el indicador "Administering as Platform Owner".

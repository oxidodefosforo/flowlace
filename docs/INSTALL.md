# Instalación de Flowlace Web

## 1. Requisitos

- **En el servidor:**
  - PHP 8.1 o superior con `pdo_mysql`, `mbstring`, `openssl` y `zlib`. Hostinger los trae activados.
  - MySQL 5.7+, MySQL 8 o MariaDB 10.4+.
  - HTTPS (el certificado SSL gratuito de Hostinger sirve).
- **En tu ordenador, solo para compilar:**
  - Node 18 o superior.
  - Para las pruebas también PHP y MariaDB/MySQL locales, más Playwright/Chromium para la prueba de navegador.

Lo publicado **no necesita Node**: son archivos estáticos más PHP.

## 2. Ejecutar en local

1. Compila:
   ```bash
   npm run build
   ```
2. Crea una base de datos local (ejemplo con MariaDB):
   ```sql
   CREATE DATABASE flowlace_dev CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'flowlace'@'localhost' IDENTIFIED BY 'devpass';
   GRANT ALL ON flowlace_dev.* TO 'flowlace'@'localhost';
   ```
3. Copia `server/config.example.php` a `server/config.php` y ajusta:
   - `app.base_url = 'http://localhost:8080/'`
   - `app.env = 'development'`
   - los datos de `db`
   - `mail.transport = 'outbox'`

   `server/config.php` está en `.gitignore` y nunca se sube al repositorio.
4. Crea las tablas y el Master:
   ```bash
   php server/bin/migrate.php
   php server/bin/create-master.php --email=juan@tuempresa.com --name="Juan"
   ```
5. Arranca el servidor de desarrollo:
   ```bash
   npm run dev
   ```
   Abre http://localhost:8080.

**Comprobar el flujo de invitaciones en local:**

1. Entra como Master y ve a *Settings → Users & access*.
2. Invita a un correo de prueba.
3. Con `mail.transport = 'outbox'` no se envía nada: el correo queda en `dist/flowlace_private/storage/outbox/*.eml`. En
   modo `development` el enlace también aparece en la consola del navegador.
4. Abre el enlace (`http://localhost:8080/?invite=...`) en otra ventana privada.

**Pruebas automáticas.** Usan una base `flowlace_test` que se vacía en cada ejecución. Ajusta las variables `FLW_TEST_DB*`
si hace falta.
```bash
npm test          # 23 pruebas de API: permisos, invitaciones, recuperación, conflictos, persistencia, backup
npm run test:ui   # flujo completo en Chromium: Master → invitación → Member → edición → otra sesión → retirar acceso
```

## 3. Crear la cuenta Master (de forma segura)

Solo existe **un** Master. Lo garantiza un índice único en la base de datos. Ninguna pantalla ni petición de la API puede
crear otro ni cambiar el rol de nadie: las invitaciones siempre crean miembros y no hay ningún endpoint que modifique
roles.

**Opción recomendada: SSH.** Hostinger Premium incluye acceso SSH (hPanel → Avanzado → Acceso SSH).
```bash
cd ~/domains/TU-DOMINIO/flowlace_private
php bin/create-master.php --email=juan@tuempresa.com --name="Juan"
```
- La contraseña se pide sin mostrarse en pantalla y no se guarda en ningún archivo.
- Si la olvidas, cámbiala con `php bin/create-master.php --reset-password`. Eso cierra todas las sesiones abiertas del
  Master.

**Alternativa sin SSH: instalación desde el navegador, una sola vez.**
1. En `config.php` pon `'install_key' => '<cadena aleatoria de 40+ caracteres>'`.
2. Abre `https://TU-DOMINIO/?install`, introduce esa clave y los datos del Master.
3. **Borra `install_key` de `config.php`.**

Esta vía se rechaza si ya existe un Master, si la clave es corta o vacía, o tras 10 intentos por hora desde la misma IP.

## 4. Correo (SMTP) y enlaces de invitación

En `flowlace_private/config.php`:
```php
'app'  => ['base_url' => 'https://flowlace.tuempresa.com/', 'env' => 'production'],
'mail' => ['transport' => 'smtp', 'host' => 'smtp.hostinger.com', 'port' => 465, 'secure' => 'ssl',
           'username' => 'flowlace@tuempresa.com', 'password' => '…',
           'from_email' => 'flowlace@tuempresa.com', 'from_name' => 'Flowlace'],
```
- **`base_url`** es la dirección pública con `https` y la barra final. Los enlaces de los correos se construyen con ella:
  `…/?invite=TOKEN` y `…/?reset=TOKEN`.
- **Buzón.** En Hostinger, crea primero el buzón en hPanel → Emails. Usa `smtp.hostinger.com`, puerto 465 con `ssl` (o 587
  con `tls`). `from_email` debe ser ese mismo buzón para que pasen SPF y DKIM.
- **Prueba.** En *Settings → Users & access → Email → Send test email*. Si el envío falla, la pantalla lo dice: una
  invitación que no se pudo enviar aparece como **Not sent**, con el error y el botón *Resend*. Nunca se marca como
  enviada.
- **Caducidad.** Las invitaciones caducan a los 7 días (`security.invite_hours`). Los enlaces de recuperación caducan a los
  60 minutos (`security.reset_minutes`).
- **Tokens.** Son aleatorios de 256 bits y de un solo uso. En la base de datos solo se guarda su hash SHA-256.
- **Contraseñas.** Ninguna contraseña viaja por correo.

## 5. Despliegue en Hostinger Premium

### Qué es público y qué no

```
/home/uXXXXXXX/domains/tuempresa.com/
├── public_html/                 ← PÚBLICO (contenido de dist/public_html)
│   ├── index.html, app.js, app.css, shared.js, api.js, fonts/
│   ├── .htaccess                (HTTPS, cabeceras de seguridad, bloquea cualquier .php salvo api/index.php)
│   └── api/index.php            (único PHP público: solo carga el código privado)
└── flowlace_private/            ← PRIVADO, al lado de public_html, NUNCA dentro
    ├── config.php               (secretos: base de datos y SMTP; chmod 600)
    ├── src/  bin/  migrations/
    └── storage/                 (backups, outbox de desarrollo, logs de error)
```
Si por error `flowlace_private` quedara dentro de `public_html`, su `.htaccess` rechaza todas las peticiones. Aun así,
debe ir fuera.

### Pasos

1. **Compila el paquete** en tu ordenador:
   ```bash
   npm run package
   ```
   Genera `dist/flowlace-web-1.0.0.zip`, sin `config.php` ni datos.
2. **Crea la base de datos** en hPanel → Bases de datos → MySQL: nombre, usuario y una contraseña fuerte. Anota los datos.
3. **Sube el zip** con el Administrador de archivos de hPanel a `domains/tuempresa.com/` y extráelo. Quedan las carpetas
   `public_html/` (fusiona con la existente; borra antes el `index.html`/`default.php` de bienvenida) y
   `flowlace_private/`.
4. **Configura.** Copia `flowlace_private/config.example.php` a `flowlace_private/config.php` y rellena `app`, `db` y
   `mail`. Pon permisos 600 a `config.php`.
5. **Activa SSL** en hPanel → Seguridad → SSL y fuerza HTTPS.
6. **Crea las tablas y el Master por SSH:**
   ```bash
   cd ~/domains/tuempresa.com/flowlace_private
   php bin/migrate.php
   php bin/create-master.php --email=juan@tuempresa.com --name="Juan"
   ```
   Sin SSH, usa la instalación desde el navegador (sección 3). Ese método también crea las tablas.
7. **Backups diarios** en hPanel → Avanzado → Cron Jobs. Ver [OPERATIONS.md](OPERATIONS.md).
8. **Comprueba:**
   - `https://tuempresa.com/api/index.php?r=health` devuelve `{"ok":true,…,"db":1,"dbLatest":1}`.
   - Inicia sesión como Master.
   - Envía un correo de prueba.
   - Invita a una dirección tuya y completa la invitación en una ventana privada.

Si la carpeta privada tiene otro nombre u otra ubicación, crea `public_html/api/private-path.php` con:
```php
<?php return '/home/uXXXX/ruta/a/flowlace_private';
```

### PHP en Hostinger

En hPanel → Avanzado → Configuración PHP:
- Versión 8.1 o superior.
- `display_errors` en Off.
- `post_max_size` y `upload_max_filesize` de al menos 32M (los logos y las importaciones grandes viajan en el cuerpo de la
  petición).

# Verificación de integración y SQLite — 5 de diciembre de 2026

## Entorno y resultados

- Android físico conectado por USB; aplicación debug instalada, con datos previos conservados y `adb reverse tcp:8088 tcp:8088` para acceder al backend local.
- Backend PHP del proyecto servido en el puerto 8089 para pruebas de contrato y CRUD; MySQL del entorno local. Apache en 8088 sirvió el catálogo y las imágenes existentes. Las pruebas de contacto crearon y eliminaron sus propios registros ficticios.
- Suite Playwright: **15 de 15 pruebas aprobadas**. Incluye contrato de contactos, CRUD, navegación, geolocalización simulada en navegador, geocercas, catálogo, recuperación, descarga offline de imágenes en web, sincronización de contacto y perfil.
- Imágenes: se verificaron CORS en GET, preflight `OPTIONS`, exposición de ETag/Last-Modified y respuesta 304 con `If-None-Match`. La prueba de navegador guardó las imágenes del catálogo y las recuperó con el backend bloqueado.
- PHP: `php -l backend/formulario-contacto.php` sin errores. Las últimas comprobaciones unitarias Angular anteriores a estos cambios de PHP y CORS dieron 89/89 aprobadas.

## Cambios de integración

`GET /backend/formulario-contacto.php` devuelve `total` con el número de elementos de `data`. La instalación de XAMPP ya tenía ese campo; se actualizó el archivo del proyecto para que coincidiera con el contrato y la prueba.

Se agregó `backend/public/images/.htaccess` para imágenes públicas, y se copió al directorio de imágenes de Apache que no tenía un archivo `.htaccess`. El servidor activo tiene `mod_headers` habilitado y `AllowOverride All`. Otros despliegues deben verificar su propia configuración: PHP integrado no interpreta este archivo. Los encabezados permiten descarga sin credenciales desde otros orígenes y revalidación condicional; no convierten la API en un servicio remoto.

## SQLite en el dispositivo

La versión instalada guardó y recuperó **103 registros** en SQLite con el acceso USB al backend interrumpido y mostró el aviso de copia local. Tras recuperar el acceso se comprobó una actualización con fecha; una segunda apertura sin backend conservó los registros.

Para verificar la transacción se intentó guardar dos entradas con el mismo identificador. SQLite rechazó la operación y una lectura posterior confirmó que el catálogo completo y sus metadatos coincidían con los anteriores. Después se restauró la redirección USB. No se borraron datos del usuario ni se cambiaron los ajustes generales de red; desconectar el backend no equivale a probar el modo avión.

## Pendientes y alcance

La instalación probada es local. Aún se necesita desplegar y comprobar el servicio y la base de datos remotos si la entrega lo exige. El esquema y las imágenes completas del catálogo no están incluidos en una copia limpia del repositorio. El video de demostración sigue por preparar. Las pruebas descritas no verifican falta de espacio real ni corrupción física de SQLite.

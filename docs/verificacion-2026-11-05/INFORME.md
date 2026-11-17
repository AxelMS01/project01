# Verificación funcional — 5 de noviembre de 2026

## Dictamen

El proyecto compila y los flujos principales comprobados funcionan. **No se considera completamente validado ni listo sin pendientes:** dos pruebas de integración fallan por la instalación de la base de datos y la configuración de imágenes web; además, el backend de contactos servido en 8088 está desactualizado.

Se corrigió un fallo reproducible de sincronización y se generó un APK debug actualizado. No hubo dispositivo Android conectado, por lo que no se comprobó su ejecución física.

## Entorno y alcance

- Código revisado: `C:/unit01/project01`, rama `master`, base `bdb7eae`, con los cambios de esta verificación aún sin commit.
- Frontend: compilación de producción servida en `http://127.0.0.1:4205`.
- Backend del código del proyecto: PHP en `http://127.0.0.1:8089/backend`, iniciado por Playwright; MySQL real configurado por el proyecto en 3307.
- Instalación existente: Apache en `http://localhost:8088/backend`. El navegador usa este servidor para el catálogo y las imágenes. Las pruebas de contactos y login redirigen sus peticiones al PHP del proyecto en 8089, conservando los cuerpos y las respuestas reales.
- La prueba de contrato y detalle del catálogo usa el backend del proyecto en 8089. La versión del archivo `api.php` instalada en Apache tiene un hash distinto; no se presupone que ambas copias sean idénticas.
- Las escrituras de integración crean mensajes ficticios con marcadores únicos y eliminan únicamente esos mensajes al terminar. El usuario de las pruebas de perfil se inyecta exclusivamente en el almacenamiento del navegador aislado; no modifica usuarios de MySQL.
- Los cortes de red son deliberados. Las respuestas satisfactorias del CRUD y de la sincronización provienen de PHP/MySQL reales.
- No se modificó la instalación de XAMPP ni se crearon tablas o datos de afinidad para ocultar los fallos de configuración.

## Resultados

| Comprobación | Resultado | Alcance |
| --- | --- | --- |
| Compilación de producción | Aprobada | `npm run build`, después de corregir sincronización. |
| TypeScript de aplicación | Aprobada | `tsc --noEmit -p tsconfig.app.json`. |
| TypeScript de pruebas | Aprobada | `tsc --noEmit -p tsconfig.spec.json`. |
| Pruebas unitarias Angular | **66/66 aprobadas**, 15 archivos | Red simulada, caché corrupta/vacía, cuota de almacenamiento, timeouts, imágenes persistentes, cola, errores y regresión de reconexión. |
| Integración Playwright | **7 aprobadas, 2 fallidas**, 22,48 s | Ver detalle inferior y `playwright.json`. |
| Sintaxis PHP | 5/5 archivos aprobados | API, conexión, contactos, login y signup. |
| Análisis de estilo | **68 errores** | Principalmente reglas Angular sobre control de flujo e inyección; también un método de ciclo de vida vacío. No equivale a 68 fallos funcionales. |
| Capacitor Android | Sincronización aprobada | Recursos web y cinco plugins copiados correctamente. |
| APK debug | Compilación aprobada | Gradle offline, JDK 21 y SDK instalados. |
| Prueba unitaria nativa | 1 aprobada | Es únicamente la prueba de ejemplo `addition_isCorrect`; no valida flujos de la app. |
| Firma del APK | Válida | `apksigner verify --verbose`; firma v2. |
| Android físico | No realizado | `adb devices -l` no encontró dispositivos. |

### Integración final

| Prueba | Resultado |
| --- | --- |
| Contactos: campos, métodos, IDs y preflight | Aprobada |
| Contactos: GET, POST 201, PUT 200, DELETE 200, lectura posterior 404, carga, error de red y recuperación | Aprobada |
| Catálogo: contrato, total, IDs únicos y detalle | Aprobada; 102 registros |
| Compatibilidad: disponibilidad del endpoint | **Fallida: HTTP 500** |
| Login: guard de navegación, credenciales incorrectas y conservación del formulario sin conexión | Aprobada |
| Catálogo en navegador: tarjetas, cambio a estadísticas máximas, vista móvil, persistencia de datos, reapertura con backend inaccesible y recuperación | Aprobada |
| Imágenes web de producción: descarga persistente y reapertura | **Fallida: 0 de 102 imágenes guardadas** |
| Contacto: guardado sin red y sincronización real, con un solo registro para el mensaje de prueba | Aprobada después de la corrección |
| Perfil: modificación local, persistencia tras recarga y cierre de sesión | Aprobada |

Además se comprobó por HTTP el login satisfactorio con la cuenta de ejemplo documentada: 200, `status: success` y respuesta de usuario sin contraseña. Registro con correo inválido y login sin campos respondieron 400. No se probó la creación de una cuenta nueva.

## Corrección realizada

En `Tab2Page.onSubmit()`, la conexión podía recuperarse mientras el método esperaba la presentación del aviso de guardado. El listener `online` intentaba sincronizar, pero encontraba `isLoading = true` y regresaba. Al terminar el aviso, el mensaje permanecía pendiente hasta otra acción.

La finalización de `onSubmit()` ahora vuelve a intentar la sincronización si la página sigue activa, la red está disponible y existen pendientes. Se mantiene el bloqueo contra envíos simultáneos y la protección de mensajes `needsReview`.

Se agregó una prueba unitaria que recupera la red durante el aviso y comprueba un solo POST y la cola vacía. La prueba en Chromium confirmó POST 201, un único mensaje en MySQL y eliminación del pendiente. Se eliminó el mensaje ficticio al terminar.

El fallo de `api.config.spec.ts` observado en la revisión inicial no se reprodujo en la ejecución aislada de 65 pruebas ni en la ejecución posterior de 66. No se modificó la lógica de URLs de imágenes. La causa de aquella diferencia no quedó establecida; las comprobaciones Angular posteriores se ejecutaron sin otra compilación Angular simultánea.

## Pendientes confirmados

1. **Compatibilidad: falta `app_db.afinidad_herencia`.** El endpoint devuelve SQLSTATE 42S02 / HTTP 500. Es necesario disponer del esquema y los datos correspondientes para validar esta función; el `schema.sql` actual no crea esa tabla.
2. **Imágenes web de producción: falta CORS.** Las 102 URLs distintas responden HTTP 200 y se muestran como imágenes, pero ninguna incluye `Access-Control-Allow-Origin`. La descarga mediante Fetch desde el frontend en otro origen falla y la app informa `Imágenes guardadas: 0 de 102`. Servir frontend e imágenes desde el mismo origen o configurar CORS para las descargas y su revalidación, incluyendo los encabezados condicionales y la exposición de ETag/Last-Modified. Este resultado corresponde a web de producción; no demuestra que el HTTP nativo de Android falle.
3. **Backend activo de contactos anterior al CRUD.** `GET http://localhost:8088/backend/formulario-contacto.php` devuelve 400 y exige los campos del antiguo formulario. El código del proyecto servido en 8089 pasa el CRUD completo. La aplicación con su URL predeterminada seguirá encontrando la copia anterior hasta actualizar la instalación servida.
4. **Análisis de estilo pendiente.** Las reglas configuradas reportan 68 errores. Se requiere una migración/refactorización acorde con el estilo Angular configurado; no se desactivaron reglas para declarar un resultado satisfactorio.
5. **Entrega reproducible incompleta de recursos.** El backend del repositorio contiene una imagen; la instalación existente contiene 103 archivos. Las pruebas de visualización utilizaron los recursos de esa instalación. El respaldo del catálogo y sus recursos completos siguen siendo necesarios para ejecutar una copia limpia.

La compilación también advierte sobre navegadores fuera de soporte y el SCSS del catálogo: 7,22 kB frente al límite de advertencia de 6 kB. Son advertencias; no bloquearon la generación.

## Observaciones de rendimiento

En esta computadora y con el backend local, 20 consultas secuenciales al catálogo instalado dieron mediana **18,56 ms**, p95 **31,20 ms** y máximo **42,96 ms**. El navegador mostró las 102 tarjetas en aproximadamente **991 ms** en la ejecución final. Las 102 imágenes respondieron HTTP 200.

Estas son observaciones locales, no una prueba de carga ni una garantía para redes móviles, múltiples usuarios o dispositivos modestos. No se midieron consumo de batería, memoria del teléfono ni rendimiento en Android físico.

## APK generado

- Archivo: `android/app/build/outputs/apk/debug/app-debug.apk`.
- Incluye la compilación web posterior a la corrección de sincronización.
- SHA-256: `F6F753173BC51FF5DAE3DF47BB14FF249945C4AE7351873950193FB3B6578A11`.
- APK debug firmado; no es una publicación de producción.
- Pendiente: instalar y comprobar en Android real login, imágenes persistentes, cierre/reapertura y reconexión. Con la URL local actual se necesita la redirección ADB descrita en `docs/API.md`.

## Evidencias y reproducción

- `playwright.json`: resultados completos de la suite final, incluidos los dos fallos.
- `http-metricas.json`: conteos de imágenes y tiempos HTTP.
- `catalogo-movil.png`: captura a 390 × 844, revisada visualmente; permite observar el aviso real de imágenes pendientes.
- `../evidencias-rest/`: capturas actualizadas de GET, POST, PUT, DELETE, carga, error y vista móvil.
- `../../e2e/runtime.spec.ts`: siete pruebas nuevas de contrato, compatibilidad, acceso, catálogo, imágenes, sincronización y perfil.

Desde la carpeta del proyecto, ejecutar las comprobaciones Angular secuencialmente:

```powershell
node node_modules/@angular/cli/bin/ng.js test --watch=false
node node_modules/typescript/bin/tsc --noEmit -p tsconfig.app.json
node node_modules/typescript/bin/tsc --noEmit -p tsconfig.spec.json
npm run build
node node_modules/@playwright/test/cli.js test
npm run lint
node node_modules/@capacitor/cli/bin/capacitor sync android
```

Playwright necesita MySQL activo, PHP en PATH y Chromium instalado. Las nuevas pruebas de catálogo web también requieren el backend y las imágenes de la instalación existente en 8088. Los fallos de compatibilidad e imágenes deben permanecer visibles hasta resolver sus causas. La reapertura web probada corta el backend, manteniendo disponible el servidor de la interfaz; abrir la web desde cero completamente sin red requiere un service worker que el proyecto no incorpora.

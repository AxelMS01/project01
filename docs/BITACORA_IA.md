# Bitácora de desarrollo asistido por IA

## Filtros funcionales del catálogo — 5 de diciembre de 2026

- **Solicitud:** activar los controles de filtrado que eran una maqueta.
- **Asistencia de IA:** Codex conectó búsqueda por nombre, rarezas de 1 a 5 estrellas, aptitudes de superficie, distancia y estrategia, ordenamiento y restablecimiento en escritorio y móvil. Se definió y explicó en pantalla el criterio de aptitud A o S, con alternativas dentro de cada grupo y combinación entre grupos. El procesamiento utiliza tanto datos de servidor como el catálogo guardado.
- **Verificación:** 102 pruebas unitarias aprobadas durante la implementación; dos pruebas de interfaz aprobadas en escritorio y móvil, incluyendo recuperación desde caché sin acceso al backend. En Android físico se instaló el APK actualizado conservando datos y se comprobó búsqueda, combinación Turf/Mile y restablecimiento de las 103 tarjetas. No se modificaron los datos del catálogo en la prueba.
- **Archivos:** `src/app/tab1/catalog-filtering.ts` y su prueba, componentes de filtros y catálogo, `e2e/catalog-filters.spec.ts` y README.

## Integración y verificación de SQLite — 5 de diciembre de 2026

- **Solicitud:** corregir los fallos de integración pendientes y probar la base local en el teléfono.
- **Asistencia de IA:** Codex incorporó el campo `total` al listado de contactos del proyecto, preparó configuración Apache CORS para las imágenes y la instaló en el directorio de imágenes servido por XAMPP, donde antes no había `.htaccess`. Añadió una prueba de encabezados, preflight y respuesta condicional HTTP.
- **Validación:** sintaxis PHP correcta y 15 pruebas de integración aprobadas con Chromium, PHP/MySQL y Apache del entorno local. El teléfono rechazó una transacción SQLite con claves duplicadas y mantuvo intactos los 103 registros. El alcance completo se detalla en [VERIFICACION_INTEGRACION_2026-12-05.md](VERIFICACION_INTEGRACION_2026-12-05.md).
- **Límites:** Apache debe habilitar `mod_headers` y `AllowOverride FileInfo` para procesar `.htaccess`. El servidor integrado de PHP no lo aplica. El cambio no despliega la base de datos ni la API en un servidor remoto.

## Base de datos local Android y README — 5 de diciembre de 2026

- **Solicitud:** incorporar una base de datos en el teléfono y colocar el README técnico en el repositorio. El usuario confirmó que la geolocalización cubre el requisito de sensor.
- **Asistencia de IA:** Codex revisó la persistencia, implementó un plugin Capacitor con SQLite de Android, adaptó el catálogo, creó `README.md` en la raíz del repositorio y añadió pruebas. No se atribuyen otras decisiones o pruebas sin constancia.
- **Implementación:** el catálogo y su fecha se reemplazan en una transacción en `uma_catalog.db`. La copia anterior de `localStorage` se migra si no existe otra en SQLite y solo se elimina tras guardar correctamente. En web continúa la caché anterior; imágenes, sesión, cola y geocercas mantienen sus mecanismos. Limpiar la caché también elimina el catálogo SQLite.
- **Validación:** TypeScript, compilación web y APK debug correctos; 89 pruebas unitarias aprobadas. En el teléfono conectado se instaló el APK conservando datos. Con el acceso USB al backend interrumpido se migraron 103 registros y se mostró el catálogo desde SQLite. Al restablecer el acceso se actualizó la base; una segunda apertura sin backend recuperó los 103 registros. No se desactivó la red general del teléfono ni se capturaron coordenadas.
- **Límites:** SQLite es almacenamiento local, no una base remota. La prueba física no provocó falta de espacio ni corrupción; una prueba unitaria cubre un fallo de escritura durante la migración. Los problemas de integración y recursos ausentes de una instalación limpia se describen en el README.
- **Archivos:** `android/app/src/main/java/io/ionic/starter/CatalogDatabasePlugin.java`, `MainActivity.java`, `src/app/services/catalog-database.service.ts`, `uma.service.ts` y su prueba, `src/app/tab3/tab3.page.ts` y `README.md`.

## Verificación del 5 de noviembre de 2026

Posteriormente, a solicitud del usuario, Codex preparó [GUION_EXPOSICION.md](GUION_EXPOSICION.md), con las ubicaciones de las funcionalidades y una demostración. Modificó el listado GET de `backend/formulario-contacto.php` para agregar `total: count($rows)` a la respuesta JSON, actualizó su contrato en `ENTREGA_REST.md` y agregó la comprobación de `total` en `e2e/contacts.spec.ts`. La sintaxis PHP y las dos pruebas de integración de contactos pasaron; el mensaje ficticio de prueba fue eliminado. La modificación está en el código del proyecto; no se actualizó la copia instalada en XAMPP.

A petición del usuario, Codex ejecutó compilación, comprobaciones TypeScript, 66 pruebas unitarias, nueve pruebas de integración con Chromium y PHP/MySQL reales, validación de sintaxis PHP, análisis de estilo y compilación Android. Detectó y corrigió una reconexión perdida mientras se presentaba el aviso de guardado de contacto; agregó una prueba de regresión y confirmó el envío real sin duplicados en el caso probado. Se generó un APK debug actualizado con firma verificada.

Resultado: 66 pruebas unitarias aprobadas; siete pruebas de integración aprobadas y dos fallidas por tabla de afinidades ausente y CORS de imágenes web. Se documentaron además la copia anterior del backend de contactos servida en 8088, 68 errores de estilo y la falta de un dispositivo Android conectado. No se declaró funcionamiento óptimo ni validación física del APK. El informe, alcance, limitaciones y evidencias están en [verificacion-2026-11-05/INFORME.md](verificacion-2026-11-05/INFORME.md).

**Proyecto:** Uma Musume Companion App (`project01`).  
**Periodo documentado:** 1 de septiembre al 1 de octubre de 2026.  
**Fecha de elaboración:** 1 de octubre de 2026.  
**Asistente identificado en la documentación:** Codex.

## Objetivo y fuentes

Registrar la evolución del proyecto, los problemas abordados, las soluciones y las evidencias de validación, indicando cuándo existe constancia de apoyo de inteligencia artificial.

Esta bitácora se reconstruyó a partir del historial Git y de [API.md](API.md) y [OFFLINE.md](OFFLINE.md). Las fechas de los commits indican cuándo se registraron los cambios; no necesariamente cuándo comenzó o terminó cada actividad. Las actividades del 29 y 30 de septiembre tienen fechas propias en OFFLINE.md y quedaron integradas en el commit del 1 de octubre.

El repositorio no contiene una transcripción completa de las conversaciones con IA. Por ello, no se atribuye automáticamente a Codex todo el desarrollo ni se inventan prompts, tiempos de trabajo o aprobaciones humanas. La participación histórica de IA está expresamente documentada en las seis correcciones del modo sin conexión. La elaboración de esta bitácora también se realizó con asistencia de Codex.

## Contexto técnico

La aplicación utiliza Ionic y Angular con TypeScript, Axios para las peticiones HTTP y Capacitor para Android. El backend implementado utiliza PHP con PDO y MySQL. La propuesta inicial del README mencionaba Node.js y Express; la documentación de la API describe la implementación actual en PHP.

Las funciones desarrolladas incluyen acceso y registro, catálogo de corredoras con estadísticas y aptitudes, formulario de contacto, perfil local y consulta del catálogo con imágenes sin conexión. El backend también expone detalle y compatibilidad, cuyo consumo desde la interfaz figura como pendiente en API.md.

## Registro cronológico

| Fecha | Actividad y resultado registrado | Evidencia | Participación de IA acreditada |
| --- | --- | --- | --- |
| 01/09/2026 | Creación de la estructura inicial de Ionic/Angular, navegación por pestañas, configuración de Capacitor y archivos iniciales de pruebas. | Commit `ae9d751`. | No especificada en las fuentes consultadas. |
| 11/09/2026 | Incorporación de pantallas de acceso y registro, guard de navegación y endpoints PHP de autenticación, junto con configuración y esquema de base de datos. | Commit `5289b93`; [login.page.ts](../src/app/login/login.page.ts), [login.php](../backend/login.php) y [signup.php](../backend/signup.php). | No especificada en las fuentes consultadas. |
| 11/09/2026 | Implementación del formulario de contacto y del endpoint PHP para guardar mensajes. | Commit `3e0eedd`; [tab2.page.ts](../src/app/tab2/tab2.page.ts) y [formulario-contacto.php](../backend/formulario-contacto.php). | No especificada en las fuentes consultadas. |
| 16/09/2026 | Incorporación del modelo de Uma, servicio de consulta y tarjetas del catálogo; ajustes de integración con el backend. | Commit `cf84382`; [uma.model.ts](../src/app/models/uma.model.ts), [uma.service.ts](../src/app/services/uma.service.ts) y [api.php](../backend/api.php). | No especificada en las fuentes consultadas. |
| 21/09/2026 | Incorporación del proyecto Android y sus recursos, configuración compartida de API, servicio de usuario local y ajustes en catálogo, contacto y perfil. | Commit `7923cee`; [api.config.ts](../src/app/services/api.config.ts) y [auth.service.ts](../src/app/services/auth.service.ts). | No especificada en las fuentes consultadas. |
| 28/09/2026 | Ajustes del contrato de datos, estadísticas y presentación del catálogo; documentación de endpoints y consumo mediante Axios. | Commit `289a9ae`; [API.md](API.md). | No especificada en las fuentes consultadas. |
| 29/09/2026 | Tratamiento de conexión y errores, validación de caché, conservación del formulario y sincronización de contactos pendientes. Se documentaron seis problemas corregidos con IA y sus pruebas. | [Bitácora de OFFLINE.md](OFFLINE.md#bitácora); cambios incluidos en `749c270`. | Codex: revisión de código y apoyo en la solución de los seis problemas descritos abajo. |
| 30/09/2026 | Persistencia de imágenes con Filesystem, revalidación HTTP, progreso de descarga y limpieza de copias; documentación de validación en Android. | [OFFLINE.md](OFFLINE.md); [image-cache.service.ts](../src/app/services/image-cache.service.ts); cambios incluidos en `749c270`. | La fuente no desglosa la intervención de IA en esta ampliación. |
| 01/10/2026 | Registro en Git de las capacidades offline y la caché de imágenes. | Commit `749c270`. | El commit reúne las correcciones asistidas documentadas y otros cambios; no permite atribuir cada modificación a IA. |
| 01/10/2026 | Elaboración de esta bitácora a petición del usuario, mediante revisión de documentación y del historial local. | Archivo `docs/BITACORA_IA.md`. | Codex: recopilación de evidencias, organización cronológica y redacción. |

## Problemas resueltos con asistencia de IA

La siguiente tabla resume los seis casos que OFFLINE.md identifica expresamente como solucionados con ayuda de Codex. Las evidencias enlazadas son archivos de pruebas; su existencia no implica que se hayan vuelto a ejecutar al redactar este documento.

| Problema | Solución documentada | Evidencia de verificación |
| --- | --- | --- |
| El aviso de datos guardados desaparecía aunque continuara el fallo. | Incorporar detección global de conexión y separar el aviso persistente de caché del estado de red. | [connection.service.spec.ts](../src/app/services/connection.service.spec.ts) y [tab1.page.spec.ts](../src/app/tab1/tab1.page.spec.ts). |
| Una respuesta inválida podía interpretarse como catálogo vacío. | Validar estado y estructura de la respuesta antes de sustituir la copia local; conservar la última copia válida ante errores. | [uma.service.spec.ts](../src/app/services/uma.service.spec.ts). |
| Una lista vacía válida se rechazaba y una caché corrupta podía llegar a la vista. | Distinguir una copia vacía de la ausencia de copia, validar el contenido y guardar datos y fecha juntos. | [uma.service.spec.ts](../src/app/services/uma.service.spec.ts). |
| El formulario se limpiaba aunque fallara el almacenamiento local. | Propagar el error, conservar los datos introducidos y mostrar un aviso de almacenamiento. | [contact-offline.spec.ts](../src/app/tab2/contact-offline.spec.ts). |
| La cola eliminaba mensajes sin confirmación y admitía sincronizaciones superpuestas. | Exigir `status: success`, bloquear envíos simultáneos y marcar los envíos ambiguos para revisión antes del reintento. | [contact-offline.spec.ts](../src/app/tab2/contact-offline.spec.ts). |
| Los errores HTTP de contacto se trataban como desconexión y provocaban encolado. | Encolar antes del envío solo si el dispositivo indica falta de red; conservar el formulario y distinguir errores HTTP y timeout. | [contact-offline.spec.ts](../src/app/tab2/contact-offline.spec.ts). |

## Validaciones registradas

Los siguientes resultados se citan de OFFLINE.md. Son registros históricos y no ejecuciones realizadas durante la elaboración de esta bitácora.

| Fecha | Resultado documentado | Alcance |
| --- | --- | --- |
| 29/09/2026 | 32 pruebas correctas en 11 archivos; compilación de producción y comprobaciones TypeScript correctas. | Pruebas con Vitest/jsdom, HTTP simulado y eventos del navegador; no requieren Apache ni MySQL. |
| 30/09/2026 | 44 pruebas aprobadas en 12 archivos; build de producción y APK correctos; ESLint correcto para servicios de catálogo/imágenes y sus pruebas. | Cobertura ampliada de imágenes persistentes, revalidación, fallos y limpieza. |
| 30/09/2026 | APK instalado conservando datos; 100 archivos privados y 100 imágenes locales comprobados en Android físico. | Se retiró la redirección del puerto 8088, se cerró y abrió la app y se conservaron tarjetas e imágenes. Tras reconectar y actualizar se mantuvo la disponibilidad completa. |
| 01/10/2026 | Revisión documental del historial Git, referencias y coherencia de esta bitácora. | Cambio exclusivamente documental; no se repitieron pruebas de aplicación ni compilaciones. |

El registro del 29 de septiembre informa de un bloqueo inicial `spawn EPERM` en el entorno restringido y una ejecución posterior autorizada que completó las pruebas. El registro del 30 de septiembre indica que dos imágenes pendientes de la descarga inicial se completaron en el siguiente intento.

## Aprendizajes y pendientes

- La revisión asistida permitió documentar fallos que no se aprecian en el flujo exitoso: respuestas inválidas, cuota de almacenamiento, copias corruptas y envíos sin confirmación.
- La conectividad del dispositivo y la disponibilidad del backend se tratan por separado. El catálogo puede seguir usando una copia válida cuando falla el servidor.
- La caché del catálogo y la persistencia de imágenes requieren verificaciones distintas; tener los datos guardados no garantiza que todas las imágenes estén disponibles.
- Queda pendiente la idempotencia del backend de contacto: un reintento manual de un envío ambiguo puede duplicar el mensaje.
- El control de navegación basado en usuario local no sustituye la autenticación y autorización del servidor. La documentación actual no registra emisión de JWT ni sesión de servidor.
- La versión web no incorpora un service worker para abrir la interfaz desde cero sin conexión. La aplicación Android dispone de la interfaz empaquetada.
- Para futuras sesiones conviene registrar la solicitud real a la IA, su propuesta, los ajustes humanos y la validación realizada, de modo que la participación quede trazable desde el inicio.

## Formato para próximas entradas

```text
Fecha:
Objetivo o problema:
Solicitud realizada a la IA:
Herramienta o asistente utilizado:
Propuesta de la IA:
Decisión y ajustes de la persona desarrolladora:
Cambios aplicados y archivos afectados:
Pruebas ejecutadas y resultado observado:
Limitaciones o pendientes:
Evidencia (commit, documento o salida de prueba):
```

Cuando no exista evidencia de un dato, registrarlo como «no documentado». Separar siempre las pruebas propuestas de las efectivamente ejecutadas.

## Registro de trabajo asistido por IA: catálogo editable

**Fecha:** 25/10/2026.  
**Herramienta:** Codex.  
**Solicitante y revisión funcional:** persona desarrolladora del proyecto.  
**Alcance:** alta y edición de UMAs, persistencia y sincronización de las imágenes y datos con el catálogo móvil.

| Etapa | Solicitud o hallazgo | Trabajo asistido y decisión aplicada | Evidencia y resultado |
| --- | --- | --- | --- |
| Alta | Agregar UMAs con nombre, estadísticas e imagen y mostrarlas en móvil tras sincronizar la base de datos. | Se añadió un formulario al catálogo y una ruta PHP que valida JPG/PNG/WebP, almacena el archivo con nombre aleatorio y guarda sus datos en MySQL. La interfaz recarga el catálogo después del alta. | `src/app/tab1/tab1.page.html`, `src/app/tab1/tab1.page.ts`, `src/app/services/uma.service.ts`, `backend/api.php`. |
| Edición | Permitir cambiar aptitudes, growth rates, valores a 5 estrellas y los datos de las UMAs ya existentes. | Se agregó un editor por tarjeta y una operación de actualización PHP. Los campos opcionales sin valor de 5 estrellas se conservan como nulos. | `src/app/tab1/uma-card.component.html`, `src/app/tab1/tab1.page.html`, `src/app/tab1/tab1.page.ts`, `backend/api.php`. |
| Imágenes | Permitir reemplazar la imagen durante la edición. | Se incorporó selector con vista previa y endpoint de reemplazo que actualiza la referencia en MySQL y el catálogo vuelve a descargar la imagen. | `src/app/services/uma.service.ts`, `src/app/tab1/tab1.page.html`, `backend/api.php`; imágenes en `backend/public/images`. |
| Error HTTP 405 | El primer intento de alta no llegaba al endpoint actualizado. | Se identificó que Apache servía una copia antigua desde `C:\xampp\htdocs\backend`; se sincronizó `api.php`. Un POST de diagnóstico alcanzó la validación y respondió 400 por falta de datos, ya no 405. | `C:\xampp\htdocs\backend\api.php` sincronizado con `backend/api.php`. |
| Error CORS | El navegador rechazaba PUT porque Apache no anunciaba ese método en la respuesta OPTIONS. | Se identificó una copia antigua de `db_config.php`; se sincronizó la configuración CORS. | La preflight OPTIONS respondió 200 e incluyó `GET, POST, PUT, DELETE, OPTIONS`. |
| Tarjeta repetida | Tras editar una Uma, el catálogo mostró la misma Uma dos veces. | La tabla de aptitudes no tiene unicidad en `uma_id`; el INSERT con `ON DUPLICATE KEY` no podía actualizar. Se cambió a actualización explícita y consolidación de filas; se eliminó la fila redundante generada para Wonder Acute. | La consulta GET mostró una sola entrada para la Uma 116; las filas de aptitudes para esa Uma quedaron en una. |

### Verificaciones de esta sesión

- `php -l backend/api.php`: sin errores de sintaxis.
- `npx tsc -p tsconfig.app.json --noEmit`: terminó correctamente después de los cambios de edición.
- GET al catálogo: Wonder Acute aparece una sola vez después de corregir el JOIN.
- La compilación completa de Angular terminó con `spawn EPERM` en el entorno; no se pudo verificar la compilación de plantillas en esta sesión.
- La persona desarrolladora probó el flujo en la aplicación e informó los errores 405, CORS y la tarjeta duplicada; esos reportes guiaron las correcciones anteriores.

Este registro resume el trabajo observado en esta sesión. No es una transcripción literal de la conversación ni atribuye a IA tareas anteriores sin evidencia.

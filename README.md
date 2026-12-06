# Uma Musume Companion App

Aplicación Ionic y Angular para consultar corredoras de Uma Musume, sus imágenes y estadísticas, explorar lugares relacionados y calcular distancias con la ubicación del dispositivo. Incluye acceso de usuarios, mensajes de contacto, geocercas locales y consulta del catálogo sin conexión después de descargarlo.

El catálogo permite buscar por nombre, filtrar por rareza (1 a 5 estrellas) y por aptitudes de superficie, distancia y estrategia, y ordenar por nombre, rareza o velocidad base. Las aptitudes seleccionadas coinciden con rango A o S: se acepta cualquiera de las opciones de un mismo grupo y se combinan los grupos entre sí. Los filtros funcionan con el catálogo cargado, incluso al usar la copia sin conexión, y se pueden restablecer con **Reset All**.

## Arquitectura

```mermaid
flowchart LR
  UI[Android o navegador: Ionic + Angular + TypeScript] -->|HTTP y JSON| API[API REST: PHP + PDO]
  API --> DB[(MySQL)]
  UI -->|Android: catálogo| SQL[(SQLite local)]
  UI -->|Imágenes| FS[Archivos privados de Capacitor]
  UI -->|Web y otros datos locales| LOCAL[localStorage]
  UI -->|Permiso del usuario| GPS[Ubicación del dispositivo]
```

El cliente no accede directamente a MySQL. El servidor se configura actualmente en la computadora local; **no hay un despliegue remoto incluido**. Para usarlo fuera de esta configuración se necesita desplegar la API y la base de datos, configurar la URL del cliente y verificar el acceso. El endpoint de mensajes es una demostración académica sin autorización del servidor: usa datos ficticios y no lo publiques con información personal.

En Android, el catálogo descargado se guarda en SQLite (`uma_catalog.db`) como registros y fecha de actualización, mediante una transacción. Una copia anterior de `localStorage` se migra cuando hay que usarla y no existe todavía una copia en SQLite; la copia anterior solo se elimina tras guardar correctamente. Una descarga nueva exitosa también reemplaza la copia anterior. Las imágenes permanecen en archivos privados administrados por Capacitor. Perfil, sesión, cola de mensajes y geocercas mantienen su almacenamiento local existente. En navegador el catálogo sigue usando `localStorage`; no se agrega SQLite web.

## Requisitos y datos

- Node.js compatible con Angular 22, npm y PHP con `pdo_mysql`; MySQL/MariaDB y, opcionalmente, XAMPP.
- Para Android: Android Studio, SDK API 36, platform-tools y JDK compatible con el proyecto; dispositivo con depuración USB o emulador.
- La configuración de desarrollo usa MySQL en `localhost:3307`, base `app_db`, y HTTP en `localhost:8088`. Revisa [backend/db_config.php](backend/db_config.php) y [src/app/services/api.config.ts](src/app/services/api.config.ts).
- [backend/schema.sql](backend/schema.sql) crea `users` y `products`, pero **no incluye las tablas y datos completos del catálogo** (`umas`, `aptitudes`, `afinidad_herencia`) ni todos los archivos de imágenes. Es necesario contar con esos recursos para reproducir una instalación completa. La tabla de contactos se crea desde su endpoint.

## Ejecutar en la computadora

Desde la raíz de este repositorio:

```powershell
npm ci
```

Inicia MySQL, importa los datos necesarios y, en una terminal, sirve este proyecto con PHP. Ajusta la ruta de PHP a tu instalación:

```powershell
& 'C:\xampp\php\php.exe' -S localhost:8088 -t .
```

En otra terminal:

```powershell
npm start -- --port 4200
```

Abre `http://localhost:4200`. El proxy de desarrollo reenvía las descargas de imágenes al backend. Para web de producción, el archivo [backend/public/images/.htaccess](backend/public/images/.htaccess) configura CORS y permite la revalidación en Apache. Requiere `mod_headers` y `AllowOverride FileInfo` o `All` en el directorio; el servidor integrado de PHP no procesa `.htaccess`. En otro servidor se deben configurar los mismos encabezados o servir las imágenes desde el mismo origen.

## Compilar e instalar Android

Con el backend y MySQL activos, conecta y autoriza el teléfono. Con `adb` en el PATH:

```powershell
adb devices
adb reverse tcp:8088 tcp:8088
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug
adb install -r .\app\build\outputs\apk\debug\app-debug.apk
```

El APK debug se genera en `android/app/build/outputs/apk/debug/app-debug.apk`. La redirección USB hace que `localhost:8088` del teléfono llegue al servidor de la computadora y debe restablecerse si se pierde. El APK no contiene el servidor ni MySQL. La aplicación instalada puede abrir la interfaz sin el servidor; la primera descarga de datos e imágenes necesita acceso a la API.

## Uso sin conexión y ubicación

Con conexión, inicia sesión y espera a que el catálogo y las imágenes terminen de guardarse. Si después falla el servidor, la app utiliza la última copia válida y muestra un aviso; al recuperar el acceso puede actualizarla. Para simular solo la ausencia del backend, ejecuta `adb reverse --remove tcp:8088`; restáuralo con `adb reverse tcp:8088 tcp:8088`. Esto no equivale a desactivar Wi-Fi o datos. Los mensajes de contacto pendientes se conservan en el dispositivo y se sincronizan al recuperar la red; un envío sin confirmación requiere revisión antes del reintento.

En Lugares, pulsa **Obtener mi ubicación** y concede el permiso solicitado. La aplicación muestra distancias aproximadas y permite ordenar por cercanía. Sin ubicación se mantienen las tarjetas; sin Internet, los mosaicos del mapa pueden no estar disponibles. La posición no se guarda en SQLite ni se envía al backend. Las geocercas dibujadas se guardan localmente por usuario; no son vigilancia en segundo plano.

En navegador, la aplicación debe estar cargada antes de desconectarse: no se incluye un service worker para abrirla desde cero sin red. Consulta [docs/OFFLINE.md](docs/OFFLINE.md) y [docs/GEOLOCALIZACION.md](docs/GEOLOCALIZACION.md) para detalles y alcance de pruebas anteriores.

## Pruebas y evidencias

```powershell
node node_modules/@angular/cli/bin/ng.js test --watch=false
node node_modules/typescript/bin/tsc --noEmit -p tsconfig.app.json
node node_modules/typescript/bin/tsc --noEmit -p tsconfig.spec.json
npm run build
npx playwright test
```

Playwright requiere Chromium, PHP, MySQL, el backend y los datos de prueba configurados. La suite hace escrituras de prueba de contactos y elimina sus propios registros; usa una base de desarrollo. Las pruebas simuladas no sustituyen la prueba en teléfono.

- [API y contratos](docs/API.md).
- [Arquitectura cliente-servidor](docs/ACTIVIDAD_CLIENTE_MOVIL.md).
- [CRUD y capturas](docs/ENTREGA_REST.md).
- [Reglas de contexto](docs/REGLAS_DECISION_GEOLOCALIZACION.md).
- [Bitácora de desarrollo asistido por IA](docs/BITACORA_IA.md).
- [Informe histórico de verificación](docs/verificacion-2026-11-05/INFORME.md): describe el entorno y los fallos observados entonces; no implica que se hayan repetido con el mismo resultado.

La [verificación del 5 de diciembre de 2026](docs/VERIFICACION_INTEGRACION_2026-12-05.md) registra la corrección de contactos y CORS, las pruebas y el alcance de la comprobación de SQLite en Android. La API y MySQL siguen configurados localmente; el video de entrega debe agregarse por separado.

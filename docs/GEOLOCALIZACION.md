# Uma Musume: Real World Locations

La entrega académica de variables, reglas, diagrama, código y escenarios de prueba está en [REGLAS_DECISION_GEOLOCALIZACION.md](REGLAS_DECISION_GEOLOCALIZACION.md).

Implementación y comprobaciones del 17 de noviembre de 2026.

## Acceso y comportamiento

Inicia sesión mediante el flujo existente y abre **Lugares** en la barra de pestañas (`/tabs/locations`). La barra distribuye sus cuatro opciones en el ancho disponible y permite que los textos se ajusten sin recortarse. Mi Perfil se abre desde el icono del catálogo, y Mensajes desde **Mi Perfil**. Perfil, Mensajes y Contacto ya no aparecen en la barra.

El catálogo local muestra Tokyo, Nakayama, Kyoto y Kasamatsu Racecourse sin pedir permisos. **Obtener mi ubicación** consulta una posición real una sola vez mediante `@capacitor/geolocation`. La pantalla muestra latitud, longitud, precisión en metros y hora de la lectura. Cada lectura sustituye la anterior; no hay seguimiento, almacenamiento persistente ni envío de la posición desde el código de la aplicación.

Las distancias usan Haversine con radio terrestre medio de 6371,0088 km. Son aproximadas, en línea recta, no de una ruta. Se puede ordenar por nombre o por distancia. Sin coordenadas, la opción por distancia está deshabilitada y todas las tarjetas siguen disponibles. Al fallar una nueva lectura se descartan las coordenadas anteriores para evitar distancias obsoletas.

El mapa usa Leaflet 1.9.4, cargado bajo demanda, y mosaicos HTTPS de OpenStreetMap con atribución visible. Empieza centrado en Japón, muestra cuatro marcadores seleccionables con ratón, tacto o teclado y permite centrar un lugar desde su tarjeta. Los enlaces a Google Maps incluyen **las coordenadas del destino**. **Centrar en mi ubicación** muestra la posición en el mapa cuando el usuario lo solicita. OpenStreetMap recibe las peticiones de mosaicos del área visible y los datos de conexión habituales.

En **Lugares → Geocercas → Nueva geocerca**, coloca al menos tres vértices en el orden del perímetro, escribe una etiqueta y elige un color. Al guardar se unen el último y el primer vértice. Cada valla tiene un interruptor para mostrarla u ocultarla en el mapa. Las geocercas y su estado se guardan localmente por cuenta en el dispositivo.

El catálogo no depende del backend ni de Internet. Los mosaicos y los enlaces externos sí requieren conexión. Sin red se muestra un aviso y permanecen disponibles los datos locales y el cálculo de distancias; el GPS puede funcionar sin Internet si hay señal. En web no se agrega un service worker: abrir la aplicación desde cero sin conexión sigue sujeto a las limitaciones del proyecto existente.

## Permisos y errores

En `android/app/src/main/AndroidManifest.xml` se añadieron una sola vez:

```xml
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
```

No hay permiso de segundo plano ni requisito obligatorio de hardware GPS. En Android se comprueban los alias del plugin 8 y se solicita `location` solamente tras la acción del usuario. Si ya está concedida `coarseLocation`, no se vuelve a pedir ubicación precisa y se usa `enableHighAccuracy: false`. La interfaz advierte de ubicación aproximada o de baja precisión (precisión reportada superior a 1000 m); ese umbral es informativo, no prueba por sí solo qué permiso se concedió.

En navegador se usa `getCurrentPosition` del plugin, que delega a la API del navegador. Nunca se llama a `requestPermissions()` nativo desde web. Hace falta HTTPS o localhost. El servicio ofrece además comprobación de permisos compatible con navegadores que implementen Permissions API; cuando no existe, devuelve `null`.

Los códigos del plugin se traducen a mensajes en español: permiso rechazado, permiso previamente bloqueado, servicios de ubicación desactivados, timeout, posición no disponible, problemas de servicios de Google Play/configuración y navegador incompatible. Para permisos bloqueados se explica cómo habilitarlos desde Ajustes. No se promete distinguir causas que el navegador no expone: su error de permiso también incluye instrucciones para desbloquearlo. Solicitudes simultáneas comparten la misma operación; los errores se capturan sin cerrar la pantalla. El tiempo máximo de obtención es 20 segundos (el tiempo que el usuario tarda en responder al permiso no siempre cuenta dentro del timeout del sistema).

## Catálogo y fuentes

Cada lugar tiene ID, ciudad, prefectura, país, coordenadas, categoría, descripción, personaje, obra, tipo de relación, nota de coordenadas, fuentes e imagen opcional. No se añadieron imágenes sin una fuente válida. El modelo admite estaciones, monumentos, santuarios, museos y escenas, así como relaciones históricas, apariciones documentadas y colaboraciones oficiales.

Los cuatro lugares iniciales se identifican como **vínculos históricos con el caballo real**; no se afirma que aparezcan en un episodio concreto. Kasamatsu incluye además una colaboración oficial documentada. Las coordenadas representan puntos aproximados del recinto, no accesos ni posiciones verificadas sobre el terreno. Se contrastaron referencias públicas, manteniendo Tokyo, Nakayama y Kyoto; Kasamatsu se ajustó de `35.3728, 136.7684` a `35.372167, 136.767528`. Antes de una visita deben consultarse las entradas y horarios oficiales.

Referencias incluidas también en las tarjetas:

- [JRA · Tokyo Racecourse](https://japanracing.jp/en/racing/go_racing/jra_racecourses/j01.html) y [resultado Japan Cup 1999](https://japanracing.jp/en/japancup/jc/past_pdf/1999.pdf).
- [JRA · Nakayama](https://japanracing.jp/en/racing/go_racing/jra_racecourses/j02.html) y [historial Arima Kinen](https://www.jra.go.jp/datafile/seiseki/g1/arima/).
- [JRA · acceso a Kyoto](https://www.jra.go.jp/facilities/race/kyoto/access/) y [historial Tennō Shō de primavera](https://www.jra.go.jp/datafile/seiseki/g1/haruten/).
- [Kasamatsu · colaboración Cinderella Gray, comunicado oficial](https://www.kasamatsu-keiba.com/resources/pdfs/news/2024/1713675868_944c12dd70633bb966c9.pdf).
- Coordenadas: [Tokyo](https://en.wikipedia.org/wiki/Tokyo_Racecourse), [Nakayama](https://en.wikipedia.org/wiki/Nakayama_Racecourse), [Kyoto/Wikidata](https://www.wikidata.org/wiki/Q6452200), [Kasamatsu](https://en.wikipedia.org/wiki/Kasamatsu_Racecourse). Son referencias cartográficas públicas, no una certificación de acceso.
- API y compatibilidad: [Capacitor Geolocation 8](https://capacitorjs.com/docs/apis/geolocation), contrastada con el README y los tipos del plugin instalado 8.2.4.

## Archivos

Nuevos:

- `src/app/models/real-world-location.model.ts`: modelo y enlace a Google Maps.
- `src/app/data/real-world-locations.ts`: catálogo con referencias.
- `src/app/services/geolocation.service.ts`: permisos, lectura, estados, errores y Haversine.
- `src/app/services/geolocation.service.spec.ts`: pruebas del servicio y de distancias.
- `src/app/locations/locations.page.ts`, `.html`, `.scss`: pantalla y mapa.
- `e2e/locations.spec.ts`: pruebas de navegador.
- `docs/GEOLOCALIZACION.md`: esta guía y registro de verificación.

Modificados para esta tarea:

- `src/app/tabs/tabs-routing.module.ts`: ruta lazy dentro del patrón existente.
- `src/app/tabs/tabs.page.html`, `.scss`: acceso Lugares y desplazamiento de la barra.
- `src/app/app.component.ts`: registro del icono de mapa.
- `src/global.scss`: CSS de Leaflet.
- `android/app/src/main/AndroidManifest.xml`: permisos.
- `package.json`, `package-lock.json`: Leaflet `^1.9.4` y `@types/leaflet` `^1.9.21` (desarrollo; incorpora `@types/geojson` transitivo).

Geolocation no se reinstaló. `cap sync android` actualizó los archivos generados; el registro Gradle de Geolocation ya estaba presente antes de esta tarea. Se conservaron los cambios previos del repositorio y no se modificó el backend.

## Verificaciones realizadas

| Comprobación | Resultado |
| --- | --- |
| `ionic build` | Compilación de producción correcta. |
| `node node_modules/@angular/cli/bin/ng.js test --watch=false` | 83 pruebas aprobadas, 16 archivos. Incluye permisos nativos, ubicación aproximada, solicitudes duplicadas, errores, recuperación, web y Haversine. |
| `npx playwright test e2e/locations.spec.ts` | 4 pruebas aprobadas: tarjetas, navegación, móvil de 390 px, marcadores, teclado, enlaces, distancias, orden, permiso rechazado, reintento y desconexión. |
| `npx playwright test` (suite completa) | 11 aprobadas y 2 fallidas en pruebas existentes: el endpoint de contactos no devuelve el campo `total` esperado, y las imágenes del catálogo no se descargan del backend configurado. Las cuatro pruebas nuevas pasan también en esta ejecución. Login, catálogo, CRUD de mensajes, cola sin conexión y perfil pasan. |
| ESLint de los archivos nuevos | Correcto. |
| `npm run lint` global | Falla con 68 errores en código existente (migración a `inject()` y control de flujo de plantillas, entre otros). No se reestructuraron esas pantallas. |
| `npx cap sync android` | Correcto; reconoce Geolocation 8.2.4 y los otros cinco plugins existentes. |
| Gradle `assembleDebug` | APK de depuración generado correctamente. La primera ejecución offline necesitó descargar dependencias nativas; tras descargarlas también compiló offline. |
| Teléfono físico Android, modelo 23116PN5BC | APK instalado conservando datos e iniciado mediante ADB autorizado. Se comprobó la ruta nativa, cuatro tarjetas y cuatro marcadores. |
| Lectura real en Android | El plugin nativo obtuvo y mostró coordenadas, precisión y cuatro distancias. Se verificó orden ascendente por proximidad y selección de Nakayama en el mapa. No se usó `setGeolocation` ni un proveedor simulado en el teléfono. |
| Mosaicos reales en Android | Se observaron mosaicos cargados de OpenStreetMap y ausencia de mensajes de error en la sección. |

Las coordenadas usadas por **Playwright en navegador** son simuladas y están identificadas en el código de pruebas. No constituyen evidencia de GPS físico. La comprobación física descrita arriba es independiente y usó la posición entregada por Android. No se conserva aquí su valor numérico ni una captura de esa ubicación personal.

El build avisa del presupuesto de estilos ya excedido de `tab1` y de la distribución CommonJS de Leaflet 1.9.4; son advertencias, no errores de compilación. Se adaptó la importación dinámica a la API `default` que genera Angular. No se usaron `--force`, `--legacy-peer-deps` ni actualizaciones masivas.

No se capturó el diálogo nativo de permisos. GPS desactivado, bloqueo permanente y todos los errores nativos tienen cobertura de lógica con mocks; sus interacciones con ajustes del sistema siguen requiriendo comprobación manual. No se alteraron deliberadamente los ajustes globales del GPS del teléfono. No se generaron capturas de evidencia física: la revisión automática rechazó guardar una imagen por el riesgo de retener ubicación personal.

## Ejecutar en Android

Desde PowerShell:

```powershell
Set-Location C:\unit01\project01
ionic build
npx cap sync android
npx cap open android
```

En Android Studio selecciona el teléfono físico autorizado y pulsa **Run**. Alternativamente, con el SDK configurado y un JDK compatible:

```powershell
Set-Location C:\unit01\project01\android
.\gradlew.bat assembleDebug
Set-Location C:\unit01\project01
$umaAdb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
& $umaAdb devices
& $umaAdb install -r android/app/build/outputs/apk/debug/app-debug.apk
& $umaAdb shell am start -n io.ionic.starter/.MainActivity
```

Inicia sesión por el flujo existente y pulsa **Lugares**. El login sigue usando el backend actual; si lo ejecutas por USB en esta computadora y tu Apache está en el puerto configurado 8088, usa `& $umaAdb reverse tcp:8088 tcp:8088`. La nueva pantalla no necesita llamadas al backend.

Para web: `npm start`, abre `http://localhost:4200`, inicia sesión y abre Lugares. La geolocalización web exige contexto seguro; una IP LAN servida por HTTP normalmente no es suficiente.

## Guía breve de evidencias académicas

Obtén estas capturas o una grabación continua en el teléfono, indicando fecha, modelo y versión de Android. Conserva solo los datos personales necesarios para tu entrega.

1. **Antes del permiso:** abre Lugares. Captura las cuatro tarjetas, la opción de distancia deshabilitada y la ausencia de coordenadas. No debe aparecer ningún permiso por abrir la pantalla.
2. **Solicitud del permiso:** desde los ajustes de esta aplicación quita el permiso si ya estaba concedido. Vuelve a la app y pulsa **Obtener mi ubicación**. Captura el diálogo real de Android. Selecciona acceso durante el uso; prueba también la opción aproximada.
3. **Coordenadas reales:** con Ubicación activada, pulsa el botón y captura latitud, longitud, precisión y hora. No uses ubicación simulada del emulador o de herramientas de pruebas para esta evidencia física.
4. **Función basada en ubicación:** captura las distancias, selecciona **Distancia** y demuestra el orden ascendente. Pulsa **Ver en el mapa**, selecciona otro marcador y abre Google Maps. No hace falta estar en Japón.
5. **Rechazo y recuperación:** deniega el permiso cuando Android lo pregunte. Demuestra el mensaje, las tarjetas accesibles y **Volver a intentar**. Si Android deja de preguntar, verifica las instrucciones de Ajustes y vuelve a conceder acceso desde allí.
6. **GPS desactivado:** desactiva Ubicación manualmente, pulsa el botón y documenta el resultado del sistema. Si Android ofrece activar la ubicación, cancela para comprobar el mensaje; luego reactívala y reintenta.
7. **Sin red/mapa:** con la pantalla abierta, desactiva Internet; documenta el aviso, las tarjetas disponibles y el fallo de mosaicos al desplazar el mapa hacia una zona sin cargar. Reconecta y pulsa **Reintentar mapa**. El GPS puede seguir funcionando sin Internet y un timeout no se debe forzar fingiendo coordenadas reales.
8. **Dispositivo físico:** una foto del teléfono con la app y la pantalla de modelo/versión del sistema, o una grabación externa, complementa las capturas. El registro `adb devices` por sí solo no demuestra la lectura del GPS.

Estas instrucciones indican cómo reunir la evidencia pendiente; no afirman que se hayan capturado esos diálogos ni fabrican imágenes.

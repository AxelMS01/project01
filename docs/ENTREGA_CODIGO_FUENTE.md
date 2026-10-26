# Entrega del código fuente

**Proyecto:** Uma Musume Companion App  
**Tecnologías:** Ionic, Angular, TypeScript, Capacitor, PHP, PDO y MySQL.

## Ubicación

El código fuente editable está en la carpeta `project01` del proyecto. Para entregar una copia portable se generó `Entrega_UmaCompanion_codigo_fuente.zip` en la carpeta superior del proyecto. El archivo contiene código, configuración, documentación y recursos versionables; excluye dependencias instaladas, cachés y resultados de compilación.

## Archivos principales

| Área | Ubicación | Función |
| --- | --- | --- |
| Interfaz Angular/Ionic | `src/app/` | Páginas, navegación, catálogo y editor de UMAs. |
| Tarjetas y formularios del catálogo | `src/app/tab1/` | Alta y edición de datos, aptitudes, estadísticas e imágenes. |
| Servicios y modelos | `src/app/services/`, `src/app/models/` | Consumo de API, caché de imágenes y tipos de datos. |
| API y persistencia | `backend/` | Endpoints PHP, conexión PDO y recursos de imagen. |
| Base de datos inicial | `backend/schema.sql` | Esquema inicial de usuarios/productos; el respaldo de tablas de catálogo no está incluido. |
| Aplicación Android | `android/` | Proyecto nativo Capacitor y configuración Gradle. |
| Documentación | `docs/` | API, modo offline, actividad móvil y registro de asistencia con IA. |
| Dependencias | `package.json`, `package-lock.json` | Paquetes y versiones de la aplicación. |

## Preparación

1. Instalar Node.js compatible con Angular 22 y ejecutar `npm ci` desde `project01`.
2. Configurar PHP/XAMPP y MySQL. La conexión actual está definida en `backend/db_config.php`.
3. Importar las tablas y datos del catálogo (`umas`, `aptitudes` y `afinidad_herencia`) desde el respaldo usado por el proyecto. Ese respaldo no forma parte de este repositorio; `schema.sql` no las crea.
4. Servir `backend/` bajo `/backend` en el puerto 8088 y ejecutar `npm start` desde `project01`.

La arquitectura de la API y el almacenamiento offline se describen en [API.md](API.md) y [OFFLINE.md](OFFLINE.md).

## Funcionalidades de administración del catálogo

- Agregar una Uma con nombre, rareza, estadísticas base e imagen.
- Editar UMAs existentes: nombre, rareza, estadísticas base, valores de 5 estrellas, growth rates y aptitudes.
- Reemplazar la imagen de una Uma; se aceptan JPG, PNG y WebP de hasta 5 MB.
- El backend escribe los datos en MySQL y las imágenes en `backend/public/images`.


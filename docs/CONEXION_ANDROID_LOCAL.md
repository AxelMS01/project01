# Conectar el telefono con la base local

La app accede a `http://localhost:8088/backend`. PHP se conecta a MySQL en el puerto 3307 y a la base `app_db`. El telefono se comunica con PHP por HTTP; no accede directamente al puerto MySQL.

En el telefono, `localhost` corresponde al propio dispositivo. Para desarrollo por USB hace falta redirigir el puerto HTTP a la computadora. Esta redireccion puede perderse al desconectar el USB, reiniciar el dispositivo o reiniciar ADB; no se incluye dentro del APK.

1. Inicia Apache y MySQL en tu configuracion local (puertos 8088 y 3307).
2. Conecta el telefono por USB y acepta la autorizacion de depuracion.
3. Desde PowerShell ejecuta:

```powershell
Set-Location C:\unit01\project01
.\scripts\connect-android-local.ps1
```

El script comprueba el catalogo del backend y crea el tunel USB. Si el mismo telefono aparece tambien por Wi-Fi, selecciona la conexion USB mediante `adb -d`. Si hay varios telefonos USB, permite indicar uno:

```powershell
.\scripts\connect-android-local.ps1 -DeviceId SERIAL_DEL_TELEFONO
```

4. En la app pulsa **Actualizar catalogo**. Para los mensajes abre **Mi Perfil → Mensajes → Actualizar**.

El comando equivalente, si `adb` esta en PATH, es:

```powershell
adb -d reverse tcp:8088 tcp:8088
adb -d reverse --list
```

La lista debe incluir `tcp:8088 tcp:8088`. Si no responde el backend en la computadora, reparar el tunel no basta: comprueba `http://localhost:8088/backend/api.php` y los servicios locales.

Para usar la app sin cable se necesita configurar una direccion de backend accesible desde el telefono. La configuracion actual esta pensada para desarrollo por USB.

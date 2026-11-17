param(
    [string]$DeviceId
)

$ErrorActionPreference = 'Stop'
$umaAdbCommand = Get-Command adb -ErrorAction SilentlyContinue
if ($umaAdbCommand) {
    $umaAdbPath = $umaAdbCommand.Source
} else {
    $umaAdbPath = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'
}
if (-not (Test-Path -LiteralPath $umaAdbPath)) {
    throw 'No se encontro adb. Instala Android SDK Platform-Tools o agrega adb al PATH.'
}

# -d selecciona el telefono USB aunque tambien aparezca conectado por Wi-Fi.
$umaDeviceArgs = @('-d')
if ($DeviceId) { $umaDeviceArgs = @('-s', $DeviceId) }
$umaDeviceState = & $umaAdbPath @umaDeviceArgs get-state 2>&1
if ($LASTEXITCODE -ne 0 -or "$umaDeviceState".Trim() -ne 'device') {
    throw 'Conecta y desbloquea el telefono USB, activa Depuracion USB y acepta su autorizacion. Si hay varios telefonos USB, usa -DeviceId SERIAL.'
}

$umaApiUrl = 'http://127.0.0.1:8088/backend/api.php'
try {
    $umaCatalog = Invoke-RestMethod -Uri $umaApiUrl -TimeoutSec 10
    if ($umaCatalog.status -ne 'success' -or $umaCatalog.data -isnot [array]) {
        throw 'El backend no devolvio un catalogo valido.'
    }
} catch {
    throw "El backend local no responde correctamente en $umaApiUrl. Revisa Apache (8088), MySQL (3307) y la base app_db. Detalle: $($_.Exception.Message)"
}

& $umaAdbPath @umaDeviceArgs reverse tcp:8088 tcp:8088
if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear la redireccion USB del puerto 8088.' }

Write-Host "Backend local disponible: $(@($umaCatalog.data).Count) personajes."
Write-Host 'Redireccion USB 8088 configurada. En la app pulsa Actualizar catalogo o Actualizar en Mensajes.'
Write-Host 'Ejecuta de nuevo este script si desconectas el USB, reinicias el telefono o reinicias ADB.'

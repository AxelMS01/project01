<?php
/**
 * Consultas del catálogo bajo /backend/api.php (ver docs/API.md).
 * GET sin parámetros: { status, total, data: Uma[] }.
 * GET ?id=1: { status, data: Uma }; devuelve 404 si no existe.
 * GET ?action=compatibility&id=1: { status, data: afinidades[] }.
 * Angular consume el listado en UmaService.getUmas(); detalle y afinidades
 * todavía no tienen una llamada desde la interfaz.
 */
require_once 'db_config.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? 'umas';
$id = isset($_GET['id']) ? intval($_GET['id']) : null;

// Las imágenes se sirven por HTTP; se conserva el host y puerto de la petición.
$protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? "https" : "http";
$host = $_SERVER['HTTP_HOST']; // Incluye :8088 cuando se usa la configuración local.
$baseImageUrl = "$protocol://$host/backend/public/images/";

try {
    switch ($method) {
        case 'GET':
            if ($action === 'compatibility') {
                // Relaciona la Uma de origen con sus objetivos, ordenados por afinidad.
                // Devuelve id, nombre, imagen_url y puntos_compatibilidad;
                // estos registros no pasan por formatUma() y pueden formar un arreglo vacío.
                // Obtener afinidades de herencia
                if (!$id) {
                    http_response_code(400);
                    echo json_encode(["status" => "error", "message" => "Se requiere el parámetro 'id' de la Uma."]);
                    exit();
                }

                $stmt = $conn->prepare("
                    SELECT 
                        u.id, 
                        u.nombre, 
                        CONCAT(:base_url, u.imagen_url) AS imagen_url, 
                        h.puntos_compatibilidad
                    FROM afinidad_herencia h
                    JOIN umas u ON h.uma_objetivo_id = u.id
                    WHERE h.uma_origen_id = :id
                    ORDER BY h.puntos_compatibilidad DESC
                ");
                $stmt->bindParam(':base_url', $baseImageUrl);
                $stmt->bindParam(':id', $id, PDO::PARAM_INT);
                $stmt->execute();
                $data = $stmt->fetchAll();

                http_response_code(200);
                echo json_encode(["status" => "success", "data" => $data]);
                break;
            }

            // Consultar Umas (una sola o listado completo)
            if ($id) {
                // El detalle devuelve un objeto en data, a diferencia del listado.
                $stmt = $conn->prepare("
                    SELECT u.*, a.turf, a.dirt, a.dist_short, a.dist_mile, a.dist_medium, a.dist_long,
                           a.strat_front, a.strat_leader, a.strat_betweener, a.strat_chaser
                    FROM umas u
                    LEFT JOIN aptitudes a ON u.id = a.uma_id
                    WHERE u.id = :id LIMIT 1
                ");
                $stmt->bindParam(':id', $id, PDO::PARAM_INT);
                $stmt->execute();
                $row = $stmt->fetch();

                if ($row) {
                    http_response_code(200);
                    echo json_encode(["status" => "success", "data" => formatUma($row, $baseImageUrl)]);
                } else {
                    http_response_code(404);
                    echo json_encode(["status" => "error", "message" => "Uma no encontrada."]);
                }
            } else {
                $stmt = $conn->prepare("
                    SELECT u.*, a.turf, a.dirt, a.dist_short, a.dist_mile, a.dist_medium, a.dist_long,
                           a.strat_front, a.strat_leader, a.strat_betweener, a.strat_chaser
                    FROM umas u
                    LEFT JOIN aptitudes a ON u.id = a.uma_id
                    ORDER BY u.id ASC
                ");
                $stmt->execute();
                $rows = $stmt->fetchAll();
                $formatted = array_map(fn($r) => formatUma($r, $baseImageUrl), $rows);

                // Contrato leído por Axios como response.data.data en UmaService.

                http_response_code(200);
                echo json_encode(["status" => "success", "total" => count($formatted), "data" => $formatted]);
            }
            break;

        case 'POST':
            if (($_POST['action'] ?? '') === 'replace_image') {
                $umaId = filter_var($_POST['id'] ?? null, FILTER_VALIDATE_INT);
                if (!$umaId || !isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK || $_FILES['image']['size'] > 5 * 1024 * 1024) {
                    http_response_code(400);
                    echo json_encode(["status" => "error", "message" => "Adjunta una imagen válida de hasta 5 MB."]);
                    break;
                }
                $mime = (new finfo(FILEINFO_MIME_TYPE))->file($_FILES['image']['tmp_name']);
                $extensions = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
                if (!isset($extensions[$mime]) || getimagesize($_FILES['image']['tmp_name']) === false) {
                    http_response_code(400);
                    echo json_encode(["status" => "error", "message" => "La imagen debe ser JPG, PNG o WebP."]);
                    break;
                }
                $find = $conn->prepare('SELECT imagen_url FROM umas WHERE id = :id');
                $find->execute([':id' => $umaId]);
                $oldImage = $find->fetchColumn();
                if ($oldImage === false) {
                    http_response_code(404);
                    echo json_encode(["status" => "error", "message" => "Uma no encontrada."]);
                    break;
                }
                $imageName = bin2hex(random_bytes(16)) . '.' . $extensions[$mime];
                $imageDir = __DIR__ . '/public/images';
                $imagePath = $imageDir . '/' . $imageName;
                if (!is_dir($imageDir) || !is_writable($imageDir) || !move_uploaded_file($_FILES['image']['tmp_name'], $imagePath)) {
                    http_response_code(500);
                    echo json_encode(["status" => "error", "message" => "No se pudo guardar la imagen en el servidor."]);
                    break;
                }
                try {
                    $stmt = $conn->prepare('UPDATE umas SET imagen_url = :imagen WHERE id = :id');
                    $stmt->execute([':imagen' => $imageName, ':id' => $umaId]);
                    if (is_string($oldImage) && $oldImage !== '' && basename($oldImage) === $oldImage) {
                        $oldPath = $imageDir . '/' . $oldImage;
                        if (is_file($oldPath)) @unlink($oldPath);
                    }
                    http_response_code(200);
                    echo json_encode(["status" => "success", "message" => "Imagen actualizada."]);
                } catch (Throwable $e) {
                    @unlink($imagePath);
                    throw $e;
                }
                break;
            }
            // Alta de una Uma con imagen multipart/form-data.
            $name = trim($_POST['name'] ?? '');
            $rarity = filter_var($_POST['rarity'] ?? null, FILTER_VALIDATE_INT);
            $stats = ['speed', 'stamina', 'power', 'guts', 'wit'];
            if ($name === '' || mb_strlen($name) > 150 || $rarity === false || $rarity < 1 || $rarity > 5) {
                http_response_code(400);
                echo json_encode(["status" => "error", "message" => "Ingresa un nombre y una rareza válida (1 a 5)."]);
                break;
            }
            if (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK || $_FILES['image']['size'] > 5 * 1024 * 1024) {
                http_response_code(400);
                echo json_encode(["status" => "error", "message" => "Adjunta una imagen válida de hasta 5 MB."]);
                break;
            }
            $mime = (new finfo(FILEINFO_MIME_TYPE))->file($_FILES['image']['tmp_name']);
            $extensions = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
            if (!isset($extensions[$mime]) || getimagesize($_FILES['image']['tmp_name']) === false) {
                http_response_code(400);
                echo json_encode(["status" => "error", "message" => "La imagen debe ser JPG, PNG o WebP."]);
                break;
            }
            $values = [];
            foreach ($stats as $stat) {
                $value = filter_var($_POST[$stat] ?? null, FILTER_VALIDATE_INT);
                if ($value === false || $value < 0 || $value > 9999) {
                    http_response_code(400);
                    echo json_encode(["status" => "error", "message" => "Completa las cinco estadísticas con valores de 0 a 9999."]);
                    break 2;
                }
                $values[$stat] = $value;
            }
            $imageName = bin2hex(random_bytes(16)) . '.' . $extensions[$mime];
            $imageDir = __DIR__ . '/public/images';
            $imagePath = $imageDir . '/' . $imageName;
            if (!is_dir($imageDir) || !is_writable($imageDir) || !move_uploaded_file($_FILES['image']['tmp_name'], $imagePath)) {
                http_response_code(500);
                echo json_encode(["status" => "error", "message" => "No se pudo guardar la imagen en el servidor."]);
                break;
            }
            try {
                $conn->beginTransaction();
                $stmt = $conn->prepare("INSERT INTO umas (nombre, rareza_base, imagen_url, base_speed, base_stamina, base_power, base_guts, base_wit, max_speed, max_stamina, max_power, max_guts, max_wit, growth_speed, growth_stamina, growth_power, growth_guts, growth_wit) VALUES (:nombre, :rareza, :imagen, :speed, :stamina, :power, :guts, :wit, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0)");
                $stmt->execute([':nombre' => $name, ':rareza' => $rarity, ':imagen' => $imageName] + array_combine(array_map(fn($s) => ':' . $s, $stats), array_values($values)));
                $umaId = (int)$conn->lastInsertId();
                $apt = $conn->prepare("INSERT INTO aptitudes (uma_id, turf, dirt, dist_short, dist_mile, dist_medium, dist_long, strat_front, strat_leader, strat_betweener, strat_chaser) VALUES (?, 'G', 'G', 'G', 'G', 'G', 'G', 'G', 'G', 'G', 'G')");
                $apt->execute([$umaId]);
                $conn->commit();
                http_response_code(201);
                echo json_encode(["status" => "success", "message" => "Uma creada.", "id" => $umaId]);
            } catch (Throwable $e) {
                if ($conn->inTransaction()) $conn->rollBack();
                @unlink($imagePath);
                throw $e;
            }
            break;

        case 'PUT':
            $input = json_decode(file_get_contents('php://input'), true);
            $umaId = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT);
            $name = trim($input['name'] ?? '');
            $rarity = filter_var($input['rarity'] ?? null, FILTER_VALIDATE_INT);
            $statKeys = ['speed', 'stamina', 'power', 'guts', 'wit'];
            $aptitudeKeys = ['turf', 'dirt', 'short', 'mile', 'medium', 'long', 'front', 'leader', 'betweener', 'chaser'];
            if (!$umaId || $name === '' || mb_strlen($name) > 150 || $rarity === false || $rarity < 1 || $rarity > 5) {
                http_response_code(400);
                echo json_encode(["status" => "error", "message" => "Datos de la Uma inválidos."]);
                break;
            }
            foreach (['baseStats', 'maxStats', 'growthRates'] as $group) {
                foreach ($statKeys as $stat) {
                    $value = $input[$group][$stat] ?? null;
                    if ($group === 'maxStats' && ($value === null || $value === '')) continue;
                    if (filter_var($value, FILTER_VALIDATE_INT) === false || $value < 0 || $value > 9999) {
                        http_response_code(400);
                        echo json_encode(["status" => "error", "message" => "Revisa las estadísticas y growth rates (0 a 9999)."]);
                        break 3;
                    }
                }
            }
            $validRanks = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S'];
            foreach ($aptitudeKeys as $key) {
                if (!in_array(strtoupper($input['aptitudes'][$key] ?? ''), $validRanks, true)) {
                    http_response_code(400);
                    echo json_encode(["status" => "error", "message" => "Selecciona un rango válido para cada aptitud."]);
                    break 2;
                }
            }
            try {
                $conn->beginTransaction();
                $set = ['nombre = :nombre', 'rareza_base = :rareza'];
                $params = [':nombre' => $name, ':rareza' => $rarity, ':id' => $umaId];
                foreach ($statKeys as $stat) {
                    foreach (['baseStats' => 'base_', 'maxStats' => 'max_', 'growthRates' => 'growth_'] as $group => $prefix) {
                        $column = $prefix . $stat;
                        $set[] = "$column = :$column";
                        $value = $input[$group][$stat] ?? null;
                        $params[":" . $column] = ($group === 'maxStats' && ($value === '' || $value === null)) ? null : (int)$value;
                    }
                }
                $stmt = $conn->prepare('UPDATE umas SET ' . implode(', ', $set) . ' WHERE id = :id');
                $stmt->execute($params);
                $aptColumns = ['turf' => 'turf', 'dirt' => 'dirt', 'short' => 'dist_short', 'mile' => 'dist_mile', 'medium' => 'dist_medium', 'long' => 'dist_long', 'front' => 'strat_front', 'leader' => 'strat_leader', 'betweener' => 'strat_betweener', 'chaser' => 'strat_chaser'];
                $aptParams = [':id' => $umaId];
                foreach ($aptColumns as $key => $column) $aptParams[':' . $key] = strtoupper($input['aptitudes'][$key]);
                // aptitudes.uma_id no es único en algunas instalaciones. Actualiza la fila
                // existente y consolida duplicados para que el JOIN no repita la Uma.
                $findApt = $conn->prepare('SELECT id FROM aptitudes WHERE uma_id = :id ORDER BY id DESC');
                $findApt->execute([':id' => $umaId]);
                $aptIds = $findApt->fetchAll(PDO::FETCH_COLUMN);
                $columns = array_values($aptColumns);
                if ($aptIds) {
                    $aptId = (int)$aptIds[0];
                    $setApt = implode(', ', array_map(fn($column, $key) => "$column = :$key", $columns, array_keys($aptColumns)));
                    $updateApt = $conn->prepare("UPDATE aptitudes SET $setApt WHERE id = :apt_id");
                    $aptUpdateParams = [':apt_id' => $aptId];
                    foreach ($aptColumns as $key => $column) $aptUpdateParams[':' . $key] = $aptParams[':' . $key];
                    $updateApt->execute($aptUpdateParams);
                    $deleteApt = $conn->prepare('DELETE FROM aptitudes WHERE uma_id = :id AND id <> :apt_id');
                    $deleteApt->execute([':id' => $umaId, ':apt_id' => $aptId]);
                } else {
                    $insert = $conn->prepare('INSERT INTO aptitudes (uma_id, ' . implode(', ', $columns) . ') VALUES (:id, ' . implode(', ', array_map(fn($key) => ':' . $key, array_keys($aptColumns))) . ')');
                    $insert->execute($aptParams);
                }
                $conn->commit();
                echo json_encode(["status" => "success", "message" => "Uma actualizada."]);
            } catch (Throwable $e) {
                if ($conn->inTransaction()) $conn->rollBack();
                throw $e;
            }
            break;

        default:
            http_response_code(405);
            echo json_encode(["status" => "error", "message" => "Método HTTP no permitido."]);
            break;
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "status" => "error",
        "message" => "Error interno en el servidor: " . $e->getMessage()
    ]);
}

/**
 * Adapta columnas SQL al contrato del frontend sin renombrarlas en MySQL:
 * rareza_base -> rarity, base_* -> baseStats, max_* -> maxStats.
 * Ambos conjuntos de estadísticas viajan juntos; alternar a 5★ no requiere otro GET.
 * Los max_* ausentes o nulos se devuelven como null, no como estadísticas inventadas.
 */
function formatUma($r, $baseImageUrl) {

    $img = $r['imagen_url'] ?? '';

    if (
        !empty($img) &&
        !str_starts_with($img, 'http://') &&
        !str_starts_with($img, 'https://')
    ) {
        if (str_starts_with($img, 'public/images/')) {
            $img = substr($img, strlen('public/images/'));
        }
        $img = $baseImageUrl . ltrim($img, '/');
    }
    return [
        'id' => intval($r['id']),
        'name' => $r['nombre'],
        'rarity' => intval($r['rareza_base']),
        'imageUrl' => $img,


        // ==========================
        // STATS RAREZA INICIAL
        // ==========================

        'baseStats' => [
            'speed' => intval($r['base_speed']),
            'stamina' => intval($r['base_stamina']),
            'power' => intval($r['base_power']),
            'guts' => intval($r['base_guts']),
            'wit' => intval($r['base_wit'])
        ],

        // ==========================
        // STATS 5 ESTRELLAS
        // ==========================

        'maxStats' => [
            'speed' => isset($r['max_speed'])
                ? intval($r['max_speed'])
                : null,
            'stamina' => isset($r['max_stamina'])
                ? intval($r['max_stamina'])
                : null,
            'power' => isset($r['max_power'])
                ? intval($r['max_power'])
                : null,
            'guts' => isset($r['max_guts'])
                ? intval($r['max_guts'])
                : null,
            'wit' => isset($r['max_wit'])
                ? intval($r['max_wit'])
                : null

        ],


        // ==========================
        // GROWTH RATES
        // ==========================

        'growthRates' => [

            'speed' => intval($r['growth_speed']),
            'stamina' => intval($r['growth_stamina']),
            'power' => intval($r['growth_power']),
            'guts' => intval($r['growth_guts']),
            'wit' => intval($r['growth_wit'])
        ],


        // ==========================
        // APTITUDES
        // ==========================

        'aptitudes' => [
            'turf' => $r['turf'] ?? 'G',
            'dirt' => $r['dirt'] ?? 'G',
            'short' => $r['dist_short'] ?? 'G',
            'mile' => $r['dist_mile'] ?? 'G',
            'medium' => $r['dist_medium'] ?? 'G',
            'long' => $r['dist_long'] ?? 'G',
            'front' => $r['strat_front'] ?? 'G',
            'leader' => $r['strat_leader'] ?? 'G',
            'betweener' => $r['strat_betweener'] ?? 'G',
            'chaser' => $r['strat_chaser'] ?? 'G'
        ]
    ];
}
?>

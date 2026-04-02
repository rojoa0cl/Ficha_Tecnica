<?php
header('Content-Type: application/json');
$dataFile = 'data/products.json';
$uploadDir = 'img/productos/';

// Ensure directories exist
if (!is_dir('data'))
    mkdir('data');
if (!is_dir($uploadDir))
    mkdir($uploadDir, 0777, true);

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    if (file_exists($dataFile)) {
        echo file_get_contents($dataFile);
    } else {
        echo json_encode([]);
    }
} elseif ($method === 'POST') {
    // Check if it's a raw JSON input for bulk save
    $rawInput = file_get_contents('php://input');
    $jsonData = json_decode($rawInput, true);

    if ($jsonData && is_array($jsonData)) {
        // Bulk update
        $existingData = [];
        if (file_exists($dataFile)) {
            $existingData = json_decode(file_get_contents($dataFile), true) ?: [];
        }

        // Merge logic: Update exists, keep others
        foreach ($jsonData as $newProd) {
            $id = $newProd['Producto'] ?? $newProd['Código Interno'] ?? '';
            if (empty($id))
                continue;

            $found = false;
            foreach ($existingData as &$p) {
                if (($p['Producto'] ?? '') === $id) {
                    $p = array_merge($p, $newProd);
                    $found = true;
                    break;
                }
            }
            if (!$found) {
                $newProd['Producto'] = $id;
                $existingData[] = $newProd;
            }
        }

        file_put_contents($dataFile, json_encode($existingData, JSON_PRETTY_PRINT));
        echo json_encode(['success' => true, 'count' => count($jsonData)]);
        exit;
    }

    // Standard Individual Form POST
    $data = [];
    if (file_exists($dataFile)) {
        $data = json_decode(file_get_contents($dataFile), true) ?: [];
    }

    $id = $_POST['Producto'] ?? '';
    if (empty($id)) {
        echo json_encode(['error' => 'Código de producto es requerido']);
        exit;
    }

    // Handle Image Upload
    $imagePath = $_POST['existing_image'] ?? '';
    if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
        $ext = pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION);
        $fileName = preg_replace('/[^a-zA-Z0-9_-]/', '_', $id) . '.' . $ext;
        $targetPath = $uploadDir . $fileName;
        if (move_uploaded_file($_FILES['image']['tmp_name'], $targetPath)) {
            $imagePath = $targetPath;
        }
    }

    // Capture all technical fields from POST
    $product = ['Producto' => $id, 'image' => $imagePath, 'last_update' => date('Y-m-d H:i:s')];
    foreach ($_POST as $key => $value) {
        if ($key !== 'existing_image')
            $product[$key] = $value;
    }

    // Find if exists
    $found = false;
    foreach ($data as &$p) {
        if (($p['Producto'] ?? '') === $id) {
            $p = array_merge($p, $product);
            $found = true;
            break;
        }
    }

    if (!$found) {
        $data[] = $product;
    }

    file_put_contents($dataFile, json_encode($data, JSON_PRETTY_PRINT));
    echo json_encode(['success' => true, 'product' => $product]);
} elseif ($method === 'DELETE') {
    file_put_contents($dataFile, json_encode([], JSON_PRETTY_PRINT));
    echo json_encode(['success' => true]);
}
?>
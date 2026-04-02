<?php
header('Content-Type: application/json');
require 'W:/intranet/vendor/autoload.php';
use PhpOffice\PhpSpreadsheet\IOFactory;

$inputFileName = 'W:/Ficha_Tecnica/productos/productos.xlsx';
try {
    if (!file_exists($inputFileName)) {
        throw new Exception("Archivo no encontrado: " . $inputFileName);
    }
    $spreadsheet = IOFactory::load($inputFileName);
    $sheet = $spreadsheet->getActiveSheet();
    $data = $sheet->toArray(null, true, true, true);

    // First row is data in this specific file, so we convert it to objects with simulated headers
    // unless we detect headers. Given inspect_result, row 1 is data.
    $objects = [];
    foreach ($data as $row) {
        if (!empty($row['A'])) {
            $code = trim($row['A']);
            $code = str_replace(["'", "\""], "", $code);
            $objects[] = [
                "Producto" => $code,
                "Nombre" => $row['B'],
                "Fecha1" => $row['C'],
                "Fecha2" => $row['D']
            ];
        }
    }

    echo json_encode($objects);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["error" => $e->getMessage()]);
}
?>
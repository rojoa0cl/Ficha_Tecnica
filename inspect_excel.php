<?php
require 'W:/intranet/vendor/autoload.php';
use PhpOffice\PhpSpreadsheet\IOFactory;

$inputFileName = 'W:/Ficha_Tecnica/productos/productos.xlsx';
try {
    $spreadsheet = IOFactory::load($inputFileName);
    $sheet = $spreadsheet->getActiveSheet();
    $data = $sheet->toArray(null, true, true, true);

    // Get only the first 5 rows to see structure
    $sample = array_slice($data, 0, 5);

    $result = [
        "headers" => $sample[1], // Assuming first row is headers
        "rows" => array_slice($sample, 1)
    ];

    file_put_contents('W:/Ficha_Tecnica/inspect_result.json', json_encode($result, JSON_PRETTY_PRINT));
    echo "SUCCESS: W:/Ficha_Tecnica/inspect_result.json created";
} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage();
}
?>
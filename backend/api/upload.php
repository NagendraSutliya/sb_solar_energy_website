<?php
/**
 * SB Solar Energy - Image & File Upload API Endpoint
 * Handles file uploads from Admin Portal (News, Products, Documents)
 * Stores files in public_html/uploads/news/ (or uploads/)
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed. Use POST.']);
    exit();
}

// 1. Check for standard multipart file upload OR base64 payload
$uploadDir = __DIR__ . '/../uploads/news/';
if (!file_exists($uploadDir)) {
    @mkdir($uploadDir, 0755, true);
}

// Case A: Multipart file upload ($_FILES['image'] or $_FILES['file'])
if (isset($_FILES['image']) || isset($_FILES['file'])) {
    $file = $_FILES['image'] ?? $_FILES['file'];

    if ($file['error'] !== UPLOAD_ERR_OK) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'File upload error code: ' . $file['error']]);
        exit();
    }

    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    $allowed = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'];
    if (!in_array($ext, $allowed)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid file format. Allowed: ' . implode(', ', $allowed)]);
        exit();
    }

    $filename = 'solar_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
    $destination = $uploadDir . $filename;

    if (move_uploaded_file($file['tmp_name'], $destination)) {
        $protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https://' : 'http://';
        $host = $_SERVER['HTTP_HOST'] ?? 'sbsolarenergy.in';
        $publicUrl = $protocol . $host . '/uploads/news/' . $filename;

        echo json_encode([
            'success' => true,
            'url' => $publicUrl,
            'filename' => $filename,
            'message' => 'Image uploaded successfully'
        ]);
        exit();
    }
}

// Case B: Base64 JSON payload
$rawInput = file_get_contents('php://input');
$json = json_decode($rawInput, true);

if (!empty($json['image']) && strpos($json['image'], 'data:image') === 0) {
    $dataUri = $json['image'];
    list($type, $data) = explode(';', $dataUri);
    list(, $data)      = explode(',', $data);
    $data = base64_decode($data);

    $ext = 'jpg';
    if (strpos($type, 'png') !== false) $ext = 'png';
    else if (strpos($type, 'webp') !== false) $ext = 'webp';

    $filename = 'solar_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
    $destination = $uploadDir . $filename;

    if (file_put_contents($destination, $data)) {
        $protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https://' : 'http://';
        $host = $_SERVER['HTTP_HOST'] ?? 'sbsolarenergy.in';
        $publicUrl = $protocol . $host . '/uploads/news/' . $filename;

        echo json_encode([
            'success' => true,
            'url' => $publicUrl,
            'filename' => $filename,
            'message' => 'Image uploaded successfully from Base64'
        ]);
        exit();
    }
}

http_response_code(400);
echo json_encode(['success' => false, 'message' => 'No image provided in request']);

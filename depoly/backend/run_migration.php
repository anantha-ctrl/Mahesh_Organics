<?php
/**
 * Run a numbered SQL migration once from the command line.
 * Usage: php backend/run_migration.php 026
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("This script can only be run from the command line.\n");
}

$migration = $argv[1] ?? '';
if (!preg_match('/^\d{3}$/', $migration)) {
    exit("Usage: php backend/run_migration.php <three-digit migration number>\n");
}

require_once __DIR__ . '/bootstrap.php';

$file = BASE_PATH . "/../database/migration_{$migration}.sql";
if (!is_file($file)) {
    exit("Migration file not found: {$file}\n");
}

$sql = file_get_contents($file);
if ($sql === false) {
    exit("Could not read migration file.\n");
}

// Strip standalone SQL comments before splitting statements. A semicolon inside
// a comment must never be mistaken for the end of a query.
$sql = preg_replace('/^\s*--[^\r\n]*(?:\r?\n|$)/m', '', $sql);

foreach (array_filter(array_map('trim', explode(';', $sql))) as $statement) {
    try {
        db()->exec($statement);
    } catch (PDOException $e) {
        // MySQL reports duplicate-key-name if this idempotent index migration
        // was already applied. Any other error must remain visible.
        if ((int) $e->errorInfo[1] !== 1061) {
            throw $e;
        }
    }
}

echo "Migration {$migration} completed.\n";

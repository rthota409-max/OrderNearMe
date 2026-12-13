# PowerShell build and test script for Huffman Project

Write-Host "==============================================================================" -ForegroundColor Cyan
Write-Host "Compiling Lossless Huffman Text Compressor & Decompressor..." -ForegroundColor Cyan
Write-Host "==============================================================================" -ForegroundColor Cyan

if (-not (Test-Path "bin")) {
    New-Item -ItemType Directory -Path "bin" | Out-Null
}

$sources = @(
    "src/frequency.c",
    "src/minheap.c",
    "src/huffman_tree.c",
    "src/bitio.c",
    "src/compressor.c",
    "src/decompressor.c",
    "src/menu.c",
    "src/main.c"
)

$cmd = "gcc -Wall -Wextra -O2 -Iinclude " + ($sources -join " ") + " -o bin/huffman.exe -lm"
Invoke-Expression $cmd

if ($LASTEXITCODE -eq 0) {
    Write-Host "[SUCCESS] Compilation completed -> bin/huffman.exe" -ForegroundColor Green
    Write-Host "`nRunning Live Demo Verification..." -ForegroundColor Yellow
    & ".\bin\huffman.exe" --demo data/sample.txt
} else {
    Write-Host "[ERROR] Compilation failed with exit code $LASTEXITCODE" -ForegroundColor Red
}

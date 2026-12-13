@echo off
echo ==============================================================================
echo Building Huffman Text Compressor & Decompressor (24CS330)
echo ==============================================================================

if not exist bin mkdir bin

gcc -Wall -Wextra -O2 -Iinclude src/frequency.c src/minheap.c src/huffman_tree.c src/bitio.c src/compressor.c src/decompressor.c src/menu.c src/main.c -o bin/huffman.exe -lm

if %ERRORLEVEL% EQU 0 (
    echo [SUCCESS] Compiled successfully to bin\huffman.exe
    echo.
    echo To run the interactive menu:
    echo   bin\huffman.exe
    echo.
    echo To run the live evaluation demo:
    echo   bin\huffman.exe --demo
) else (
    echo [ERROR] Build failed with error code %ERRORLEVEL%
)

/**
 * ============================================================================
 * PROJECT: Lossless Text File Compressor & Decompressor
 * TECHNIQUE: Huffman Coding with Priority Queue (Min-Heap) & Binary Tree
 * COURSE: 24CS330 Data Structures
 * ============================================================================
 * File: include/common.h
 * Description: Shared definitions, constants, macros, and console styles.
 * ============================================================================
 */

#ifndef COMMON_H
#define COMMON_H

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <stdbool.h>

/* Number of possible values in an unsigned byte (0-255) */
#define ALPHABET_SIZE 256

/* Magic number at start of compressed .huff file: 'H', 'U', 'F', 'F' */
#define HUFF_MAGIC_0 'H'
#define HUFF_MAGIC_1 'U'
#define HUFF_MAGIC_2 'F'
#define HUFF_MAGIC_3 'F'

/* Maximum length of a Huffman code string in bits (at most ALPHABET_SIZE) */
#define MAX_CODE_LEN 256

/* Console ANSI Color formatting for attractive evaluation demo */
#define COLOR_RESET   "\033[0m"
#define COLOR_BOLD    "\033[1m"
#define COLOR_DIM     "\033[2m"
#define COLOR_RED     "\033[31m"
#define COLOR_GREEN   "\033[32m"
#define COLOR_YELLOW  "\033[33m"
#define COLOR_BLUE    "\033[34m"
#define COLOR_MAGENTA "\033[35m"
#define COLOR_CYAN    "\033[36m"
#define COLOR_WHITE   "\033[37m"

/* Status / Return Codes */
typedef enum {
    STATUS_SUCCESS = 0,
    STATUS_ERROR_FILE_NOT_FOUND = 1,
    STATUS_ERROR_FILE_READ = 2,
    STATUS_ERROR_FILE_WRITE = 3,
    STATUS_ERROR_MEMORY = 4,
    STATUS_ERROR_INVALID_FORMAT = 5,
    STATUS_ERROR_EMPTY_FILE = 6,
    STATUS_ERROR_VERIFY_MISMATCH = 7
} StatusCode;

/* Global statistics tracker for evaluation / viva presentation */
typedef struct {
    uint64_t original_size_bytes;
    uint64_t compressed_size_bytes;
    uint64_t header_size_bytes;
    uint64_t payload_size_bytes;
    uint32_t distinct_chars;
    double compression_ratio;
    double space_savings_percent;
    double bits_per_symbol;
    double entropy;
} CompressionStats;

#endif /* COMMON_H */

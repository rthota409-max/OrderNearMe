/**
 * ============================================================================
 * MODULE: Member 1 - Input & Frequency Engine
 * COURSE: 24CS330 Data Structures (CO-1: Structs, Arrays, Pointers, File I/O)
 * ============================================================================
 * File: include/frequency.h
 * Description: Header for file reading, frequency counting, and statistics.
 * ============================================================================
 */

#ifndef FREQUENCY_H
#define FREQUENCY_H

#include "common.h"

/* Structure to hold character frequency data */
typedef struct {
    uint64_t counts[ALPHABET_SIZE];   /* Counts for each ASCII/byte value (0-255) */
    uint32_t distinct_count;          /* Number of distinct characters present */
    uint64_t total_characters;        /* Total number of characters in file */
} FrequencyTable;

/**
 * Initialize a frequency table to zeros.
 */
void freq_table_init(FrequencyTable *ft);

/**
 * Scan a text file and populate the frequency table.
 * Returns STATUS_SUCCESS on success or an error code.
 */
StatusCode freq_table_build_from_file(const char *filepath, FrequencyTable *ft);

/**
 * Compute Shannon Entropy of the input file based on character distribution.
 * Higher entropy means higher information density.
 */
double freq_table_calculate_entropy(const FrequencyTable *ft);

/**
 * Helper to produce a human-readable display string for any byte.
 * (e.g. 0x20 -> "' ' (Space)", 0x0A -> "'\\n' (Newline)", etc.)
 */
void format_character_display(unsigned char c, char *buffer, size_t buffer_size);

/**
 * Print a neat tabular summary of character frequencies.
 */
void freq_table_print(const FrequencyTable *ft, int max_entries);

#endif /* FREQUENCY_H */

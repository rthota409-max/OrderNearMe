/**
 * ============================================================================
 * MODULE: Member 1 - Input & Frequency Engine
 * COURSE: 24CS330 Data Structures (CO-1: Structs, Arrays, Pointers, File I/O)
 * ============================================================================
 * File: src/frequency.c
 * Description: Implementation of file reading, frequency counting, and statistics.
 * ============================================================================
 */

#include "../include/frequency.h"
#include <math.h>

void freq_table_init(FrequencyTable *ft) {
    if (!ft) return;
    memset(ft->counts, 0, sizeof(ft->counts));
    ft->distinct_count = 0;
    ft->total_characters = 0;
}

StatusCode freq_table_build_from_file(const char *filepath, FrequencyTable *ft) {
    if (!filepath || !ft) return STATUS_ERROR_MEMORY;
    
    freq_table_init(ft);

    FILE *fp = fopen(filepath, "rb");
    if (!fp) {
        return STATUS_ERROR_FILE_NOT_FOUND;
    }

    /* Use 64KB buffer for efficient file reading */
    unsigned char buffer[65536];
    size_t bytes_read = 0;

    while ((bytes_read = fread(buffer, 1, sizeof(buffer), fp)) > 0) {
        for (size_t i = 0; i < bytes_read; i++) {
            ft->counts[buffer[i]]++;
            ft->total_characters++;
        }
    }

    fclose(fp);

    /* Count distinct characters */
    ft->distinct_count = 0;
    for (int i = 0; i < ALPHABET_SIZE; i++) {
        if (ft->counts[i] > 0) {
            ft->distinct_count++;
        }
    }

    if (ft->total_characters == 0) {
        return STATUS_ERROR_EMPTY_FILE;
    }

    return STATUS_SUCCESS;
}

double freq_table_calculate_entropy(const FrequencyTable *ft) {
    if (!ft || ft->total_characters == 0) return 0.0;

    double entropy = 0.0;
    double total = (double)ft->total_characters;

    for (int i = 0; i < ALPHABET_SIZE; i++) {
        if (ft->counts[i] > 0) {
            double p = (double)ft->counts[i] / total;
            entropy -= p * (log(p) / log(2.0)); /* log2(p) */
        }
    }

    return entropy;
}

void format_character_display(unsigned char c, char *buffer, size_t buffer_size) {
    if (!buffer || buffer_size == 0) return;

    switch (c) {
        case ' ':
            snprintf(buffer, buffer_size, "[SPACE]");
            break;
        case '\n':
            snprintf(buffer, buffer_size, "\\n (LF)");
            break;
        case '\r':
            snprintf(buffer, buffer_size, "\\r (CR)");
            break;
        case '\t':
            snprintf(buffer, buffer_size, "\\t (TAB)");
            break;
        case '\0':
            snprintf(buffer, buffer_size, "\\0 (NUL)");
            break;
        case '\\':
            snprintf(buffer, buffer_size, "'\\\\'");
            break;
        case '\'':
            snprintf(buffer, buffer_size, "'\\''");
            break;
        case '\"':
            snprintf(buffer, buffer_size, "'\\\"'");
            break;
        default:
            if (c >= 33 && c <= 126) {
                snprintf(buffer, buffer_size, "  '%c'  ", c);
            } else {
                snprintf(buffer, buffer_size, "0x%02X   ", c);
            }
            break;
    }
}

void freq_table_print(const FrequencyTable *ft, int max_entries) {
    if (!ft) return;

    printf("\n" COLOR_CYAN COLOR_BOLD "--- Frequency Analysis (Total Chars: %llu, Distinct: %u) ---" COLOR_RESET "\n",
           (unsigned long long)ft->total_characters, ft->distinct_count);
    printf("+-------+---------------+---------------+------------+\n");
    printf("| Char  | ASCII/Hex     | Frequency     | Percentage |\n");
    printf("+-------+---------------+---------------+------------+\n");

    int printed = 0;
    char char_buf[32];

    for (int i = 0; i < ALPHABET_SIZE; i++) {
        if (ft->counts[i] > 0) {
            format_character_display((unsigned char)i, char_buf, sizeof(char_buf));
            double pct = ((double)ft->counts[i] / (double)ft->total_characters) * 100.0;
            printf("| %-5s | Dec: %-3d 0x%02X | %-13llu | %9.2f%% |\n",
                   char_buf, i, i, (unsigned long long)ft->counts[i], pct);
            printed++;
            if (max_entries > 0 && printed >= max_entries && printed < (int)ft->distinct_count) {
                printf("| ...   | (%d more distinct characters hidden)              |\n",
                       (int)ft->distinct_count - printed);
                break;
            }
        }
    }
    printf("+-------+---------------+---------------+------------+\n");
}

/**
 * ============================================================================
 * MODULE: Member 3 - Encoder & Decoder
 * COURSE: 24CS330 Data Structures (Bit Packing, File Headers & Compression)
 * ============================================================================
 * File: src/compressor.c
 * Description: High-level compression engine implementation.
 * ============================================================================
 */

#include "../include/compressor.h"
#include <sys/stat.h>

static uint64_t get_file_size(const char *path) {
    struct __stat64 st;
    if (_stat64(path, &st) == 0) {
        return (uint64_t)st.st_size;
    }
    return 0;
}

StatusCode compress_file(const char *input_filepath,
                         const char *output_filepath,
                         CompressionStats *stats,
                         bool verbose) {
    if (!input_filepath || !output_filepath) {
        return STATUS_ERROR_MEMORY;
    }

    /* Step 1: Member 1 Frequency Analysis */
    FrequencyTable ft;
    StatusCode status = freq_table_build_from_file(input_filepath, &ft);
    if (status != STATUS_SUCCESS) {
        return status;
    }

    /* Step 2: Member 2 Huffman Tree Construction */
    HuffmanNode *root = huffman_tree_build(&ft);
    if (!root) {
        return STATUS_ERROR_MEMORY;
    }

    /* Step 3: Generate Prefix Codes */
    char codes[ALPHABET_SIZE][MAX_CODE_LEN];
    huffman_tree_generate_codes(root, codes);

    if (verbose) {
        huffman_tree_print_code_table(root, &ft, codes);
    }

    /* Step 4: Open Output Binary File for Writing */
    FILE *out_fp = fopen(output_filepath, "wb");
    if (!out_fp) {
        huffman_tree_destroy(root);
        return STATUS_ERROR_FILE_WRITE;
    }

    /* Step 5: Write .huff Header */
    /* 5a. Magic Bytes (4 bytes) */
    const unsigned char magic[4] = { HUFF_MAGIC_0, HUFF_MAGIC_1, HUFF_MAGIC_2, HUFF_MAGIC_3 };
    if (fwrite(magic, 1, 4, out_fp) != 4) {
        fclose(out_fp);
        huffman_tree_destroy(root);
        return STATUS_ERROR_FILE_WRITE;
    }

    /* 5b. Original uncompressed file size (8 bytes) */
    uint64_t original_size = ft.total_characters;
    if (fwrite(&original_size, sizeof(uint64_t), 1, out_fp) != 1) {
        fclose(out_fp);
        huffman_tree_destroy(root);
        return STATUS_ERROR_FILE_WRITE;
    }

    /* 5c. Distinct characters count (2 bytes) */
    uint16_t distinct_chars = (uint16_t)ft.distinct_count;
    if (fwrite(&distinct_chars, sizeof(uint16_t), 1, out_fp) != 1) {
        fclose(out_fp);
        huffman_tree_destroy(root);
        return STATUS_ERROR_FILE_WRITE;
    }

    /* 5d. Character Frequency Table entries: [char: 1 byte, freq: 4 bytes] */
    for (int i = 0; i < ALPHABET_SIZE; i++) {
        if (ft.counts[i] > 0) {
            unsigned char ch = (unsigned char)i;
            uint32_t freq = (uint32_t)ft.counts[i];
            if (fputc(ch, out_fp) == EOF || fwrite(&freq, sizeof(uint32_t), 1, out_fp) != 1) {
                fclose(out_fp);
                huffman_tree_destroy(root);
                return STATUS_ERROR_FILE_WRITE;
            }
        }
    }

    long header_end_pos = ftell(out_fp);

    /* Step 6: Stream & Encode original file contents */
    FILE *in_fp = fopen(input_filepath, "rb");
    if (!in_fp) {
        fclose(out_fp);
        huffman_tree_destroy(root);
        return STATUS_ERROR_FILE_READ;
    }

    BitWriter bw;
    bit_writer_init(&bw, out_fp);

    unsigned char in_buffer[65536];
    size_t bytes_read = 0;

    while ((bytes_read = fread(in_buffer, 1, sizeof(in_buffer), in_fp)) > 0) {
        for (size_t i = 0; i < bytes_read; i++) {
            bit_writer_write_code(&bw, codes[in_buffer[i]]);
        }
    }

    /* Flush any unaligned bits in the final byte */
    bit_writer_flush(&bw);

    fclose(in_fp);
    fclose(out_fp);

    /* Free Huffman Tree memory */
    huffman_tree_destroy(root);

    /* Step 7: Calculate Stats for Evaluation */
    uint64_t compressed_size = get_file_size(output_filepath);

    if (stats) {
        stats->original_size_bytes = original_size;
        stats->compressed_size_bytes = compressed_size;
        stats->header_size_bytes = (uint64_t)header_end_pos;
        stats->payload_size_bytes = (compressed_size > (uint64_t)header_end_pos) ?
                                    (compressed_size - (uint64_t)header_end_pos) : 0;
        stats->distinct_chars = ft.distinct_count;
        stats->compression_ratio = (original_size > 0) ?
            ((double)compressed_size / (double)original_size) : 0.0;
        stats->space_savings_percent = (1.0 - stats->compression_ratio) * 100.0;
        stats->bits_per_symbol = (original_size > 0) ?
            (((double)compressed_size * 8.0) / (double)original_size) : 0.0;
        stats->entropy = freq_table_calculate_entropy(&ft);
    }

    return STATUS_SUCCESS;
}

void print_compression_report(const CompressionStats *stats,
                              const char *input_path,
                              const char *output_path) {
    if (!stats) return;

    printf("\n" COLOR_GREEN COLOR_BOLD "======================= COMPRESSION EVALUATION REPORT =======================" COLOR_RESET "\n");
    printf("  Input File            : %s\n", input_path ? input_path : "N/A");
    printf("  Output File           : %s\n", output_path ? output_path : "N/A");
    printf("  Original File Size    : %llu bytes\n", (unsigned long long)stats->original_size_bytes);
    printf("  Compressed File Size  : %llu bytes\n", (unsigned long long)stats->compressed_size_bytes);
    printf("  -------------------------------------------------------------------\n");
    printf("  Header Size (Meta)    : %llu bytes\n", (unsigned long long)stats->header_size_bytes);
    printf("  Encoded Payload Size  : %llu bytes\n", (unsigned long long)stats->payload_size_bytes);
    printf("  Distinct Characters   : %u\n", stats->distinct_chars);
    printf("  Shannon Entropy (H)   : %.4f bits/symbol\n", stats->entropy);
    printf("  Effective Density     : %.2f bits/symbol (Standard ASCII: 8.00)\n", stats->bits_per_symbol);
    printf("  -------------------------------------------------------------------\n");

    if (stats->space_savings_percent > 0) {
        printf(COLOR_CYAN COLOR_BOLD "  Space Savings (Saved) : %.2f%%" COLOR_RESET " (" COLOR_GREEN "REDUCED BY %llu BYTES" COLOR_RESET ")\n",
               stats->space_savings_percent,
               (unsigned long long)(stats->original_size_bytes - stats->compressed_size_bytes));
    } else {
        printf(COLOR_YELLOW "  Space Savings (Saved) : %.2f%% (Note: File smaller than header overhead)" COLOR_RESET "\n",
               stats->space_savings_percent);
    }
    printf("  Compression Ratio     : %.3f : 1 (Output / Input)\n", stats->compression_ratio);
    printf("=============================================================================\n");
}

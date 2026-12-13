/**
 * ============================================================================
 * MODULE: Member 3 - Encoder & Decoder (Decompression & Verification)
 * COURSE: 24CS330 Data Structures (Tree Navigation & Lossless Verification)
 * ============================================================================
 * File: src/decompressor.c
 * Description: Decompression implementation and byte-by-byte verification check.
 * ============================================================================
 */

#include "../include/decompressor.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

StatusCode decompress_file(const char *input_filepath, const char *output_filepath) {
    if (!input_filepath || !output_filepath) {
        return STATUS_ERROR_MEMORY;
    }

    FILE *in_fp = fopen(input_filepath, "rb");
    if (!in_fp) {
        return STATUS_ERROR_FILE_NOT_FOUND;
    }

    /* Step 1: Read and Verify 4-Byte Magic Header */
    unsigned char magic[4];
    if (fread(magic, 1, 4, in_fp) != 4) {
        fclose(in_fp);
        return STATUS_ERROR_INVALID_FORMAT;
    }

    if (magic[0] != HUFF_MAGIC_0 || magic[1] != HUFF_MAGIC_1 ||
        magic[2] != HUFF_MAGIC_2 || magic[3] != HUFF_MAGIC_3) {
        fclose(in_fp);
        return STATUS_ERROR_INVALID_FORMAT;
    }

    /* Step 2: Read Original File Size */
    uint64_t original_size = 0;
    if (fread(&original_size, sizeof(uint64_t), 1, in_fp) != 1) {
        fclose(in_fp);
        return STATUS_ERROR_INVALID_FORMAT;
    }

    /* Handle empty file edge case */
    if (original_size == 0) {
        fclose(in_fp);
        FILE *out_fp = fopen(output_filepath, "wb");
        if (out_fp) fclose(out_fp);
        return STATUS_SUCCESS;
    }

    /* Step 3: Read Distinct Characters Count */
    uint16_t distinct_chars = 0;
    if (fread(&distinct_chars, sizeof(uint16_t), 1, in_fp) != 1 || distinct_chars == 0) {
        fclose(in_fp);
        return STATUS_ERROR_INVALID_FORMAT;
    }

    /* Step 4: Read Frequency Table entries to Reconstruct Exact Tree */
    FrequencyTable ft;
    freq_table_init(&ft);

    for (uint16_t i = 0; i < distinct_chars; i++) {
        int ch = fgetc(in_fp);
        uint32_t freq = 0;
        if (ch == EOF || fread(&freq, sizeof(uint32_t), 1, in_fp) != 1) {
            fclose(in_fp);
            return STATUS_ERROR_INVALID_FORMAT;
        }
        ft.counts[(unsigned char)ch] = (uint64_t)freq;
        ft.total_characters += freq;
    }
    ft.distinct_count = distinct_chars;

    FILE *out_fp = fopen(output_filepath, "wb");
    if (!out_fp) {
        fclose(in_fp);
        return STATUS_ERROR_FILE_WRITE;
    }

    /* Edge case: only 1 unique character */
    if (distinct_chars == 1) {
        unsigned char single_char = 0;
        for (int i = 0; i < ALPHABET_SIZE; i++) {
            if (ft.counts[i] > 0) {
                single_char = (unsigned char)i;
                break;
            }
        }
        for (uint64_t i = 0; i < original_size; i++) {
            fputc(single_char, out_fp);
        }
        fclose(in_fp);
        fclose(out_fp);
        return STATUS_SUCCESS;
    }

    /* Step 5: Rebuild the Identical Binary Huffman Tree */
    HuffmanNode *root = huffman_tree_build(&ft);
    if (!root) {
        fclose(in_fp);
        fclose(out_fp);
        return STATUS_ERROR_MEMORY;
    }

    /* Step 6: Traverse Bitstream from Root to Leaves to Decode Original Bytes */
    BitReader br;
    bit_reader_init(&br, in_fp);

    unsigned char out_buffer[65536];
    size_t out_buf_pos = 0;
    uint64_t bytes_decoded = 0;
    HuffmanNode *curr = root;

    while (bytes_decoded < original_size) {
        int bit = bit_reader_read_bit(&br);
        if (bit == -1) {
            /* Bitstream terminated prematurely */
            huffman_tree_destroy(root);
            fclose(in_fp);
            fclose(out_fp);
            return STATUS_ERROR_INVALID_FORMAT;
        }

        curr = (bit == 0) ? curr->left : curr->right;
        if (!curr) {
            huffman_tree_destroy(root);
            fclose(in_fp);
            fclose(out_fp);
            return STATUS_ERROR_INVALID_FORMAT;
        }

        if (huffman_node_is_leaf(curr)) {
            out_buffer[out_buf_pos++] = curr->data;
            bytes_decoded++;

            if (out_buf_pos == sizeof(out_buffer)) {
                fwrite(out_buffer, 1, out_buf_pos, out_fp);
                out_buf_pos = 0;
            }

            curr = root; /* Reset to root for next symbol */
        }
    }

    if (out_buf_pos > 0) {
        fwrite(out_buffer, 1, out_buf_pos, out_fp);
    }

    /* Cleanup memory and file handles */
    huffman_tree_destroy(root);
    fclose(in_fp);
    fclose(out_fp);

    return STATUS_SUCCESS;
}

bool verify_files_identical(const char *original_filepath,
                            const char *restored_filepath,
                            uint64_t *mismatch_offset) {
    if (mismatch_offset) *mismatch_offset = 0;

    FILE *f1 = fopen(original_filepath, "rb");
    if (!f1) return false;

    FILE *f2 = fopen(restored_filepath, "rb");
    if (!f2) {
        fclose(f1);
        return false;
    }

    unsigned char buf1[65536];
    unsigned char buf2[65536];
    uint64_t current_offset = 0;
    bool identical = true;

    while (1) {
        size_t n1 = fread(buf1, 1, sizeof(buf1), f1);
        size_t n2 = fread(buf2, 1, sizeof(buf2), f2);

        if (n1 != n2) {
            identical = false;
            size_t min_n = (n1 < n2) ? n1 : n2;
            for (size_t i = 0; i < min_n; i++) {
                if (buf1[i] != buf2[i]) {
                    if (mismatch_offset) *mismatch_offset = current_offset + i;
                    break;
                }
            }
            if (mismatch_offset && *mismatch_offset == 0) {
                *mismatch_offset = current_offset + min_n;
            }
            break;
        }

        if (n1 == 0) {
            break; /* Both reached EOF cleanly */
        }

        if (memcmp(buf1, buf2, n1) != 0) {
            identical = false;
            for (size_t i = 0; i < n1; i++) {
                if (buf1[i] != buf2[i]) {
                    if (mismatch_offset) *mismatch_offset = current_offset + i;
                    break;
                }
            }
            break;
        }

        current_offset += n1;
    }

    fclose(f1);
    fclose(f2);
    return identical;
}

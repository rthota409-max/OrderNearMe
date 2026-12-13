/**
 * ============================================================================
 * MODULE: Member 3 - Encoder & Decoder (Decompression & Verification)
 * COURSE: 24CS330 Data Structures (Tree Navigation & Lossless Verification)
 * ============================================================================
 * File: include/decompressor.h
 * Description: Decompression engine and byte-by-byte verification check.
 * ============================================================================
 */

#ifndef DECOMPRESSOR_H
#define DECOMPRESSOR_H

#include "common.h"
#include "huffman_tree.h"
#include "bitio.h"

/**
 * Decompresses a .huff file back to its original plain text format.
 * 
 * @param input_filepath   Path to compressed .huff file.
 * @param output_filepath  Path to restored .txt file.
 * @return StatusCode     STATUS_SUCCESS or appropriate error code.
 */
StatusCode decompress_file(const char *input_filepath, const char *output_filepath);

/**
 * Perform a strict byte-by-byte comparison of two files.
 * Confirms 100% lossless reconstruction for viva / teacher evaluation.
 * 
 * @param original_filepath  Path to original file.
 * @param restored_filepath  Path to restored file.
 * @param mismatch_offset    Out parameter: offset of first byte mismatch, if any.
 * @return true if files are identical byte-for-byte, false otherwise.
 */
bool verify_files_identical(const char *original_filepath,
                            const char *restored_filepath,
                            uint64_t *mismatch_offset);

#endif /* DECOMPRESSOR_H */

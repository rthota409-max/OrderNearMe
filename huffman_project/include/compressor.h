/**
 * ============================================================================
 * MODULE: Member 3 - Encoder & Decoder
 * COURSE: 24CS330 Data Structures (Bit Packing, File Headers & Compression)
 * ============================================================================
 * File: include/compressor.h
 * Description: High-level compression engine.
 * ============================================================================
 */

#ifndef COMPRESSOR_H
#define COMPRESSOR_H

#include "common.h"
#include "frequency.h"
#include "huffman_tree.h"
#include "bitio.h"

/**
 * Compresses an input text file into a binary .huff file using Huffman Coding.
 * Collects and populates stats (if non-NULL).
 * 
 * @param input_filepath   Path to original .txt file.
 * @param output_filepath  Path to output .huff file.
 * @param stats            Pointer to CompressionStats to populate (optional).
 * @param verbose          If true, prints code table and progress.
 * @return StatusCode     STATUS_SUCCESS or appropriate error code.
 */
StatusCode compress_file(const char *input_filepath,
                         const char *output_filepath,
                         CompressionStats *stats,
                         bool verbose);

/**
 * Print a neat evaluation report detailing compression statistics.
 */
void print_compression_report(const CompressionStats *stats,
                              const char *input_path,
                              const char *output_path);

#endif /* COMPRESSOR_H */

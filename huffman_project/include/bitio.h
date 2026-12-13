/**
 * ============================================================================
 * MODULE: Member 3 - Encoder & Decoder (Bit-Level I/O Engine)
 * COURSE: 24CS330 Data Structures (Bit manipulation, Streaming I/O)
 * ============================================================================
 * File: include/bitio.h
 * Description: Low-level bitstream writer and reader.
 * ============================================================================
 */

#ifndef BITIO_H
#define BITIO_H

#include "common.h"

/* Bit Writer: buffers single bits and flushes whole bytes to file */
typedef struct {
    FILE *fp;
    unsigned char buffer;
    int bit_count;              /* Number of valid bits in buffer (0-7) */
    uint64_t total_bytes_written;
} BitWriter;

/* Bit Reader: reads whole bytes from file and serves individual bits */
typedef struct {
    FILE *fp;
    unsigned char buffer;
    int bit_count;              /* Number of unread bits left in buffer (0-8) */
    uint64_t total_bytes_read;
} BitReader;

/**
 * Initialize BitWriter on an open binary file.
 */
void bit_writer_init(BitWriter *bw, FILE *fp);

/**
 * Write a single bit (0 or 1) to the bitstream.
 */
void bit_writer_write_bit(BitWriter *bw, int bit);

/**
 * Write a string of bits (e.g., "110101") to the bitstream.
 */
void bit_writer_write_code(BitWriter *bw, const char *code_str);

/**
 * Flush any remaining buffered bits to disk, padding with zeros to complete the final byte.
 */
void bit_writer_flush(BitWriter *bw);

/**
 * Initialize BitReader on an open binary file.
 */
void bit_reader_init(BitReader *br, FILE *fp);

/**
 * Read the next bit from the bitstream.
 * Returns 0 or 1, or -1 on EOF.
 */
int bit_reader_read_bit(BitReader *br);

#endif /* BITIO_H */

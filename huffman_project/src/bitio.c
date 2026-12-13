/**
 * ============================================================================
 * MODULE: Member 3 - Encoder & Decoder (Bit-Level I/O Engine)
 * COURSE: 24CS330 Data Structures (Bit manipulation, Streaming I/O)
 * ============================================================================
 * File: src/bitio.c
 * Description: Implementation of BitWriter and BitReader.
 * ============================================================================
 */

#include "../include/bitio.h"

void bit_writer_init(BitWriter *bw, FILE *fp) {
    if (!bw) return;
    bw->fp = fp;
    bw->buffer = 0;
    bw->bit_count = 0;
    bw->total_bytes_written = 0;
}

void bit_writer_write_bit(BitWriter *bw, int bit) {
    if (!bw || !bw->fp) return;

    bw->buffer = (unsigned char)((bw->buffer << 1) | (bit & 1));
    bw->bit_count++;

    if (bw->bit_count == 8) {
        fputc(bw->buffer, bw->fp);
        bw->total_bytes_written++;
        bw->buffer = 0;
        bw->bit_count = 0;
    }
}

void bit_writer_write_code(BitWriter *bw, const char *code_str) {
    if (!bw || !code_str) return;

    for (size_t i = 0; code_str[i] != '\0'; i++) {
        if (code_str[i] == '0') {
            bit_writer_write_bit(bw, 0);
        } else if (code_str[i] == '1') {
            bit_writer_write_bit(bw, 1);
        }
    }
}

void bit_writer_flush(BitWriter *bw) {
    if (!bw || !bw->fp) return;

    if (bw->bit_count > 0) {
        /* Shift remaining bits to the most-significant positions */
        bw->buffer = (unsigned char)(bw->buffer << (8 - bw->bit_count));
        fputc(bw->buffer, bw->fp);
        bw->total_bytes_written++;
        bw->buffer = 0;
        bw->bit_count = 0;
    }
}

void bit_reader_init(BitReader *br, FILE *fp) {
    if (!br) return;
    br->fp = fp;
    br->buffer = 0;
    br->bit_count = 0;
    br->total_bytes_read = 0;
}

int bit_reader_read_bit(BitReader *br) {
    if (!br || !br->fp) return -1;

    /* When all 8 bits from current buffer byte are consumed, read the next byte */
    if (br->bit_count == 0) {
        int c = fgetc(br->fp);
        if (c == EOF) {
            return -1;
        }
        br->buffer = (unsigned char)c;
        br->bit_count = 8;
        br->total_bytes_read++;
    }

    br->bit_count--;
    return (br->buffer >> br->bit_count) & 1;
}

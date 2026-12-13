/**
 * ============================================================================
 * PROJECT: Lossless Text File Compressor & Decompressor
 * TECHNIQUE: Huffman Coding with Priority Queue (Min-Heap) & Binary Tree
 * COURSE: 24CS330 Data Structures
 * ============================================================================
 * File: src/main.c
 * Description: Program entry point. Supports CLI flags and interactive menu.
 * ============================================================================
 */

#include "../include/common.h"
#include "../include/frequency.h"
#include "../include/huffman_tree.h"
#include "../include/compressor.h"
#include "../include/decompressor.h"
#include "../include/menu.h"

static void print_usage(const char *prog_name) {
    printf("Usage:\n");
    printf("  %s                                 Launch interactive evaluation menu\n", prog_name);
    printf("  %s -c <input.txt> <output.huff>    Compress a text file\n", prog_name);
    printf("  %s -d <input.huff> <output.txt>    Decompress a .huff file\n", prog_name);
    printf("  %s -v <file1.txt> <file2.txt>      Verify if two files are 100%% identical\n", prog_name);
    printf("  %s -t <input.txt>                  Display Huffman codes and tree visual\n", prog_name);
    printf("  %s --demo [optional_sample.txt]    Run complete live evaluation demo\n", prog_name);
    printf("  %s -h, --help                      Show this help message\n", prog_name);
}

int main(int argc, char *argv[]) {
    /* If no arguments passed, start interactive evaluation menu */
    if (argc < 2) {
        menu_run_interactive();
        return 0;
    }

    if (strcmp(argv[1], "-h") == 0 || strcmp(argv[1], "--help") == 0) {
        menu_print_banner();
        print_usage(argv[0]);
        return 0;
    }

    if (strcmp(argv[1], "--demo") == 0 || strcmp(argv[1], "-demo") == 0) {
        menu_print_banner();
        const char *sample = (argc >= 3) ? argv[2] : "data/sample.txt";
        menu_run_live_demo(sample);
        return 0;
    }

    if (strcmp(argv[1], "-c") == 0) {
        if (argc < 4) {
            fprintf(stderr, "Error: Missing arguments for compression.\n");
            print_usage(argv[0]);
            return 1;
        }
        CompressionStats stats;
        StatusCode sc = compress_file(argv[2], argv[3], &stats, true);
        if (sc == STATUS_SUCCESS) {
            print_compression_report(&stats, argv[2], argv[3]);
            return 0;
        } else {
            fprintf(stderr, "Compression failed with status code %d\n", sc);
            return 1;
        }
    }

    if (strcmp(argv[1], "-d") == 0) {
        if (argc < 4) {
            fprintf(stderr, "Error: Missing arguments for decompression.\n");
            print_usage(argv[0]);
            return 1;
        }
        StatusCode sc = decompress_file(argv[2], argv[3]);
        if (sc == STATUS_SUCCESS) {
            printf(COLOR_GREEN "Decompression complete: '%s' restored.\n" COLOR_RESET, argv[3]);
            return 0;
        } else {
            fprintf(stderr, "Decompression failed with status code %d\n", sc);
            return 1;
        }
    }

    if (strcmp(argv[1], "-v") == 0) {
        if (argc < 4) {
            fprintf(stderr, "Error: Missing arguments for verification.\n");
            print_usage(argv[0]);
            return 1;
        }
        uint64_t mismatch_pos = 0;
        if (verify_files_identical(argv[2], argv[3], &mismatch_pos)) {
            printf(COLOR_GREEN "VERIFICATION SUCCESS: '%s' and '%s' are byte-for-byte identical (100%% lossless)!\n" COLOR_RESET,
                   argv[2], argv[3]);
            return 0;
        } else {
            printf(COLOR_RED "VERIFICATION FAILED: Files differ at byte offset %llu\n" COLOR_RESET,
                   (unsigned long long)mismatch_pos);
            return 1;
        }
    }

    if (strcmp(argv[1], "-t") == 0) {
        if (argc < 3) {
            fprintf(stderr, "Error: Missing input file.\n");
            print_usage(argv[0]);
            return 1;
        }
        FrequencyTable ft;
        StatusCode sc = freq_table_build_from_file(argv[2], &ft);
        if (sc != STATUS_SUCCESS) {
            fprintf(stderr, "Could not read input file '%s'\n", argv[2]);
            return 1;
        }
        HuffmanNode *root = huffman_tree_build(&ft);
        if (root) {
            char codes[ALPHABET_SIZE][MAX_CODE_LEN];
            huffman_tree_generate_codes(root, codes);
            huffman_tree_print_code_table(root, &ft, codes);
            printf("\n" COLOR_BOLD "Tree Structure:" COLOR_RESET "\n");
            huffman_tree_print_visual(root, 0, "Root: ");
            huffman_tree_destroy(root);
        }
        return 0;
    }

    fprintf(stderr, "Unknown option: %s\n", argv[1]);
    print_usage(argv[0]);
    return 1;
}

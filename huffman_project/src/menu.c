/**
 * ============================================================================
 * MODULE: Interactive Menu & Live Demo Runner
 * COURSE: 24CS330 Data Structures
 * ============================================================================
 * File: src/menu.c
 * Description: Interactive console UI, project banners, and demo orchestrator.
 * ============================================================================
 */

#include "../include/menu.h"
#include "../include/frequency.h"
#include "../include/huffman_tree.h"
#include "../include/compressor.h"
#include "../include/decompressor.h"

static void clear_input_buffer(void) {
    int c;
    while ((c = getchar()) != '\n' && c != EOF) {}
}

static void read_line_trimmed(char *buffer, size_t size) {
    if (fgets(buffer, (int)size, stdin)) {
        size_t len = strlen(buffer);
        if (len > 0 && (buffer[len - 1] == '\n' || buffer[len - 1] == '\r')) {
            buffer[len - 1] = '\0';
        }
        if (len > 1 && (buffer[len - 2] == '\r')) {
            buffer[len - 2] = '\0';
        }
    }
}

void menu_print_banner(void) {
    printf(COLOR_CYAN COLOR_BOLD);
    printf("================================================================================\n");
    printf("   _   _       __  __                         ____                               \n");
    printf("  | | | |_   _/ _|/ _| |_ __ ___   __ _ _ __ / ___|___  _ __ ___  _ __   _ __     \n");
    printf("  | |_| | | | | |_| |_| '_ ` _ \\ / _` | '_ \\ |   / _ \\| '_ ` _ \\| '_ \\ | '__/   \n");
    printf("  |  _  | |_| |  _|  _| | | | | | (_| | | | | |__| (_) | | | | | | |_) || |      \n");
    printf("  |_| |_|\\__,_|_| |_| |_| |_| |_|\\__,_|_| |_|\\____\\___/|_| |_| |_| .__/ |_|      \n");
    printf("                                                                |_|              \n");
    printf("   LOSSLESS TEXT FILE COMPRESSOR & DECOMPRESSOR USING HUFFMAN TREE & MIN-HEAP    \n");
    printf("   Course: 24CS330 Data Structures | Standard: Lossless Variable-Length Encoding \n");
    printf("================================================================================\n");
    printf(COLOR_RESET);
}

void menu_print_team_info(void) {
    printf(COLOR_YELLOW COLOR_BOLD "\n-------------------------- 3-MEMBER WORK SPLIT --------------------------\n" COLOR_RESET);
    printf(COLOR_BOLD "1. Member 1 - Input & Frequency Engine (CO-1: Structs, Arrays, File I/O)" COLOR_RESET "\n");
    printf("   • Reads text file, calculates character frequencies, computes Shannon entropy.\n");
    printf("   • Manages file buffers, stats reporting, and interactive menu UI.\n\n");

    printf(COLOR_BOLD "2. Member 2 - Heap & Huffman Tree (CO-3: Min-Heap, CO-4: Binary Trees)" COLOR_RESET "\n");
    printf("   • Implements dynamic Binary Min-Heap Priority Queue (O(log N) insert/extract).\n");
    printf("   • Constructs optimal Binary Huffman Tree and performs recursive DFS code generation.\n\n");

    printf(COLOR_BOLD "3. Member 3 - Encoder & Decoder (CO-1: Dynamic Memory, Bit Operations)" COLOR_RESET "\n");
    printf("   • Implements BitWriter / BitReader for true 8-bit byte-packing stream.\n");
    printf("   • Formats self-contained .huff header, decodes bitstream, and performs 100%% byte-by-byte verification.\n");
    printf(COLOR_YELLOW "--------------------------------------------------------------------------\n" COLOR_RESET);
}

void menu_run_live_demo(const char *sample_path) {
    const char *default_sample = "data/sample.txt";
    const char *input_file = (sample_path && strlen(sample_path) > 0) ? sample_path : default_sample;
    const char *compressed_file = "sample_compressed.huff";
    const char *restored_file = "sample_restored.txt";

    printf("\n" COLOR_MAGENTA COLOR_BOLD ">>> RUNNING COMPLETE EVALUATION DEMO ON: %s <<<" COLOR_RESET "\n", input_file);

    /* 1. Build Frequency Table and Show Character Stats */
    printf("\n" COLOR_CYAN "[Step 1/4] Member 1: Scanning file & calculating frequencies..." COLOR_RESET "\n");
    FrequencyTable ft;
    StatusCode status = freq_table_build_from_file(input_file, &ft);
    if (status != STATUS_SUCCESS) {
        printf(COLOR_RED "Error: Could not open or read '%s' (Status Code: %d)" COLOR_RESET "\n", input_file, status);
        return;
    }
    printf("  Found %llu total characters across %u distinct symbols.\n",
           (unsigned long long)ft.total_characters, ft.distinct_count);
    printf("  Theoretical Shannon Entropy: %.4f bits/character.\n", freq_table_calculate_entropy(&ft));

    /* 2. Build Huffman Tree & Generate Codes */
    printf("\n" COLOR_CYAN "[Step 2/4] Member 2: Constructing Min-Heap & Binary Huffman Tree..." COLOR_RESET "\n");
    HuffmanNode *root = huffman_tree_build(&ft);
    if (!root) {
        printf(COLOR_RED "Error: Failed to build Huffman Tree." COLOR_RESET "\n");
        return;
    }

    char codes[ALPHABET_SIZE][MAX_CODE_LEN];
    huffman_tree_generate_codes(root, codes);
    huffman_tree_print_code_table(root, &ft, codes);
    huffman_tree_destroy(root);

    /* 3. Compress File */
    printf("\n" COLOR_CYAN "[Step 3/4] Member 3: Packing bits into '%s'..." COLOR_RESET "\n", compressed_file);
    CompressionStats stats;
    status = compress_file(input_file, compressed_file, &stats, false);
    if (status != STATUS_SUCCESS) {
        printf(COLOR_RED "Error during compression (Status Code: %d)" COLOR_RESET "\n", status);
        return;
    }
    print_compression_report(&stats, input_file, compressed_file);

    /* 4. Decompress File & Verify */
    printf("\n" COLOR_CYAN "[Step 4/4] Member 3: Decompressing into '%s' & Verifying Lossless..." COLOR_RESET "\n", restored_file);
    status = decompress_file(compressed_file, restored_file);
    if (status != STATUS_SUCCESS) {
        printf(COLOR_RED "Error during decompression (Status Code: %d)" COLOR_RESET "\n", status);
        return;
    }

    uint64_t mismatch_pos = 0;
    bool is_lossless = verify_files_identical(input_file, restored_file, &mismatch_pos);

    if (is_lossless) {
        printf(COLOR_GREEN COLOR_BOLD "\n✔ VERIFICATION RESULT: 100%% LOSSLESS MATCH CONFIRMED!" COLOR_RESET "\n");
        printf(COLOR_GREEN "  Every single one of the %llu bytes in '%s' was perfectly restored in '%s'." COLOR_RESET "\n",
               (unsigned long long)stats.original_size_bytes, input_file, restored_file);
        printf(COLOR_GREEN "  Zero byte discrepancies detected. Ready for viva demonstration!\n" COLOR_RESET);
    } else {
        printf(COLOR_RED COLOR_BOLD "\n✘ VERIFICATION FAILED: Mismatch detected at byte offset %llu!" COLOR_RESET "\n",
               (unsigned long long)mismatch_pos);
    }
}

void menu_run_interactive(void) {
    int choice = -1;
    char path_in[512];
    char path_out[512];

    while (1) {
        menu_print_banner();
        printf("\n" COLOR_BOLD "MAIN EVALUATION MENU:" COLOR_RESET "\n");
        printf("  [1] Compress a Text File (.txt -> .huff)\n");
        printf("  [2] Decompress a File (.huff -> restored.txt)\n");
        printf("  [3] Run Complete Live Evaluation Demo (sample.txt)\n");
        printf("  [4] Display Huffman Tree & Prefix Code Table\n");
        printf("  [5] View 3-Member Role Split & Course Outcomes (CO-1, CO-3, CO-4)\n");
        printf("  [6] Verify Two Files (Byte-by-Byte Lossless Check)\n");
        printf("  [0] Exit\n");
        printf(COLOR_YELLOW "Enter your choice [0-6]: " COLOR_RESET);

        if (scanf("%d", &choice) != 1) {
            clear_input_buffer();
            printf(COLOR_RED "Invalid input. Please enter a number.\n" COLOR_RESET);
            continue;
        }
        clear_input_buffer();

        if (choice == 0) {
            printf("\nExiting Huffman Compressor. Thank you!\n");
            break;
        }

        switch (choice) {
            case 1: {
                printf("\nEnter path to input text file (e.g. data/sample.txt): ");
                read_line_trimmed(path_in, sizeof(path_in));
                printf("Enter path to output compressed file (e.g. output.huff): ");
                read_line_trimmed(path_out, sizeof(path_out));

                CompressionStats stats;
                StatusCode sc = compress_file(path_in, path_out, &stats, true);
                if (sc == STATUS_SUCCESS) {
                    print_compression_report(&stats, path_in, path_out);
                } else {
                    printf(COLOR_RED "Compression failed with error code %d\n" COLOR_RESET, sc);
                }
                break;
            }
            case 2: {
                printf("\nEnter path to compressed .huff file: ");
                read_line_trimmed(path_in, sizeof(path_in));
                printf("Enter path to restored text file (e.g. restored.txt): ");
                read_line_trimmed(path_out, sizeof(path_out));

                StatusCode sc = decompress_file(path_in, path_out);
                if (sc == STATUS_SUCCESS) {
                    printf(COLOR_GREEN "\n✔ File decompressed successfully to: %s\n" COLOR_RESET, path_out);
                } else {
                    printf(COLOR_RED "Decompression failed with error code %d\n" COLOR_RESET, sc);
                }
                break;
            }
            case 3: {
                menu_run_live_demo("data/sample.txt");
                break;
            }
            case 4: {
                printf("\nEnter path to text file: ");
                read_line_trimmed(path_in, sizeof(path_in));

                FrequencyTable ft;
                StatusCode sc = freq_table_build_from_file(path_in, &ft);
                if (sc != STATUS_SUCCESS) {
                    printf(COLOR_RED "Could not open file '%s'\n" COLOR_RESET, path_in);
                    break;
                }
                HuffmanNode *root = huffman_tree_build(&ft);
                if (root) {
                    char codes[ALPHABET_SIZE][MAX_CODE_LEN];
                    huffman_tree_generate_codes(root, codes);
                    huffman_tree_print_code_table(root, &ft, codes);
                    printf("\n" COLOR_BOLD "Huffman Tree Hierarchy Structure:" COLOR_RESET "\n");
                    huffman_tree_print_visual(root, 0, "Root: ");
                    huffman_tree_destroy(root);
                }
                break;
            }
            case 5: {
                menu_print_team_info();
                break;
            }
            case 6: {
                printf("\nEnter path to original file: ");
                read_line_trimmed(path_in, sizeof(path_in));
                printf("Enter path to restored file: ");
                read_line_trimmed(path_out, sizeof(path_out));

                uint64_t diff_pos = 0;
                if (verify_files_identical(path_in, path_out, &diff_pos)) {
                    printf(COLOR_GREEN COLOR_BOLD "\n✔ 100%% Lossless Match: Files are byte-for-byte identical!\n" COLOR_RESET);
                } else {
                    printf(COLOR_RED COLOR_BOLD "\n✘ Files differ starting at byte offset %llu\n" COLOR_RESET,
                           (unsigned long long)diff_pos);
                }
                break;
            }
            default:
                printf(COLOR_RED "Unknown choice. Please select 0-6.\n" COLOR_RESET);
                break;
        }

        printf("\nPress Enter to continue...");
        clear_input_buffer();
    }
}

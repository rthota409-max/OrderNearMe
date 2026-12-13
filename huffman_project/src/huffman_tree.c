/**
 * ============================================================================
 * MODULE: Member 2 - Heap & Huffman Tree
 * COURSE: 24CS330 Data Structures (CO-4: Binary Trees & Recursive Traversal)
 * ============================================================================
 * File: src/huffman_tree.c
 * Description: Huffman Tree creation, traversal, and code generation.
 * ============================================================================
 */

#include "../include/huffman_tree.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

HuffmanNode* huffman_node_create(unsigned char data, uint64_t freq) {
    HuffmanNode *node = (HuffmanNode*)malloc(sizeof(HuffmanNode));
    if (!node) return NULL;

    node->data = data;
    node->freq = freq;
    node->left = NULL;
    node->right = NULL;
    return node;
}

bool huffman_node_is_leaf(const HuffmanNode *node) {
    return (node != NULL && node->left == NULL && node->right == NULL);
}

HuffmanNode* huffman_tree_build(const FrequencyTable *ft) {
    if (!ft || ft->distinct_count == 0) {
        return NULL;
    }

    MinHeap *heap = min_heap_create(ft->distinct_count + 2);
    if (!heap) return NULL;

    /* Step 1: Create a leaf node for each character present and push to min-heap */
    for (int i = 0; i < ALPHABET_SIZE; i++) {
        if (ft->counts[i] > 0) {
            HuffmanNode *leaf = huffman_node_create((unsigned char)i, ft->counts[i]);
            min_heap_insert(heap, leaf);
        }
    }

    /* Edge case: only 1 distinct character in file (e.g., "AAAAA") */
    if (heap->size == 1) {
        HuffmanNode *only_child = min_heap_extract_min(heap);
        HuffmanNode *root = huffman_node_create(0, only_child->freq);
        root->left = only_child;
        root->right = NULL;
        min_heap_destroy(heap);
        return root;
    }

    /* Step 2: Combine two nodes of lowest frequency until one root remains */
    while (heap->size > 1) {
        HuffmanNode *left = min_heap_extract_min(heap);
        HuffmanNode *right = min_heap_extract_min(heap);

        /* Create internal parent node (data = 0 for internal nodes) */
        HuffmanNode *parent = huffman_node_create(0, left->freq + right->freq);
        parent->left = left;
        parent->right = right;

        min_heap_insert(heap, parent);
    }

    /* The remaining node in the heap is the root of the complete Huffman Tree */
    HuffmanNode *root = min_heap_extract_min(heap);
    min_heap_destroy(heap);

    return root;
}

static void generate_codes_dfs(const HuffmanNode *node,
                               char codes[ALPHABET_SIZE][MAX_CODE_LEN],
                               char *current_code,
                               int depth) {
    if (!node) return;

    /* If leaf node, record the generated prefix code */
    if (huffman_node_is_leaf(node)) {
        if (depth == 0) {
            /* Single character tree */
            current_code[0] = '0';
            current_code[1] = '\0';
        } else {
            current_code[depth] = '\0';
        }
        strncpy(codes[node->data], current_code, MAX_CODE_LEN - 1);
        codes[node->data][MAX_CODE_LEN - 1] = '\0';
        return;
    }

    /* Traverse Left (add '0') */
    if (node->left) {
        current_code[depth] = '0';
        generate_codes_dfs(node->left, codes, current_code, depth + 1);
    }

    /* Traverse Right (add '1') */
    if (node->right) {
        current_code[depth] = '1';
        generate_codes_dfs(node->right, codes, current_code, depth + 1);
    }
}

void huffman_tree_generate_codes(const HuffmanNode *root, char codes[ALPHABET_SIZE][MAX_CODE_LEN]) {
    for (int i = 0; i < ALPHABET_SIZE; i++) {
        codes[i][0] = '\0';
    }

    if (!root) return;

    char current_code[MAX_CODE_LEN];
    generate_codes_dfs(root, codes, current_code, 0);
}

void huffman_tree_destroy(HuffmanNode *root) {
    if (!root) return;
    huffman_tree_destroy(root->left);
    huffman_tree_destroy(root->right);
    free(root);
}

void huffman_tree_print_visual(const HuffmanNode *root, int depth, const char *prefix) {
    if (!root) return;

    /* Indent based on tree depth */
    for (int i = 0; i < depth; i++) {
        printf("    ");
    }

    if (huffman_node_is_leaf(root)) {
        char display[32];
        format_character_display(root->data, display, sizeof(display));
        printf("%s" COLOR_GREEN "[Leaf: %s | Freq: %llu]" COLOR_RESET "\n",
               prefix, display, (unsigned long long)root->freq);
    } else {
        printf("%s" COLOR_YELLOW "(Node | Weight: %llu)" COLOR_RESET "\n",
               prefix, (unsigned long long)root->freq);
        if (root->left) {
            huffman_tree_print_visual(root->left, depth + 1, "├── 0: ");
        }
        if (root->right) {
            huffman_tree_print_visual(root->right, depth + 1, "└── 1: ");
        }
    }
}

void huffman_tree_print_code_table(const HuffmanNode *root,
                                   const FrequencyTable *ft,
                                   char codes[ALPHABET_SIZE][MAX_CODE_LEN]) {
    (void)root;
    if (!ft) return;

    printf("\n" COLOR_CYAN COLOR_BOLD "======================= HUFFMAN PREFIX CODE TABLE =======================" COLOR_RESET "\n");
    printf("+-------+---------------+---------------+---------------------------+-------+\n");
    printf("| Char  | ASCII/Hex     | Frequency     | Huffman Binary Code       | Bits  |\n");
    printf("+-------+---------------+---------------+---------------------------+-------+\n");

    char display[32];
    uint64_t total_uncompressed_bits = ft->total_characters * 8;
    uint64_t total_compressed_bits = 0;

    for (int i = 0; i < ALPHABET_SIZE; i++) {
        if (ft->counts[i] > 0 && codes[i][0] != '\0') {
            format_character_display((unsigned char)i, display, sizeof(display));
            size_t code_len = strlen(codes[i]);
            total_compressed_bits += (uint64_t)code_len * ft->counts[i];

            printf("| %-5s | Dec: %-3d 0x%02X | %-13llu | %-25s | %-5zu |\n",
                   display, i, i, (unsigned long long)ft->counts[i], codes[i], code_len);
        }
    }
    printf("+-------+---------------+---------------+---------------------------+-------+\n");

    double avg_code_length = (ft->total_characters > 0) ?
        ((double)total_compressed_bits / (double)ft->total_characters) : 0.0;

    printf(COLOR_BOLD "Theoretical Raw Bit Summary:" COLOR_RESET "\n");
    printf("  - Original Data Bits   : %llu bits (%llu bytes)\n",
           (unsigned long long)total_uncompressed_bits, (unsigned long long)ft->total_characters);
    printf("  - Encoded Payload Bits : %llu bits (~%llu bytes)\n",
           (unsigned long long)total_compressed_bits, (unsigned long long)((total_compressed_bits + 7) / 8));
    printf("  - Average Code Length  : %.2f bits/character (vs 8.00 bits standard ASCII)\n",
           avg_code_length);
    printf("=========================================================================\n");
}

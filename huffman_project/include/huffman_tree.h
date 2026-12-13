/**
 * ============================================================================
 * MODULE: Member 2 - Heap & Huffman Tree
 * COURSE: 24CS330 Data Structures (CO-4: Binary Trees & Recursive Traversal)
 * ============================================================================
 * File: include/huffman_tree.h
 * Description: Huffman Tree creation, traversal, and code generation.
 * ============================================================================
 */

#ifndef HUFFMAN_TREE_H
#define HUFFMAN_TREE_H

#include "common.h"
#include "frequency.h"
#include "minheap.h"

/* Huffman Tree Node */
struct HuffmanNode {
    unsigned char data;          /* Character value (valid if leaf node) */
    uint64_t freq;               /* Occurrence frequency */
    struct HuffmanNode *left;    /* Left child pointer ('0' bit) */
    struct HuffmanNode *right;   /* Right child pointer ('1' bit) */
};

/**
 * Allocate and initialize a new Huffman tree node.
 */
HuffmanNode* huffman_node_create(unsigned char data, uint64_t freq);

/**
 * Check if a node is a leaf (has no children).
 */
bool huffman_node_is_leaf(const HuffmanNode *node);

/**
 * Build the optimal prefix-free Binary Huffman Tree using a Min-Heap.
 * Returns the root of the constructed tree.
 */
HuffmanNode* huffman_tree_build(const FrequencyTable *ft);

/**
 * Recursively traverse the Huffman tree to generate prefix-free binary codes.
 * Stores result in codes[256][MAX_CODE_LEN].
 */
void huffman_tree_generate_codes(const HuffmanNode *root, char codes[ALPHABET_SIZE][MAX_CODE_LEN]);

/**
 * Recursively free all nodes in the Huffman tree.
 */
void huffman_tree_destroy(HuffmanNode *root);

/**
 * Print an ASCII visual representation of the Huffman Tree.
 */
void huffman_tree_print_visual(const HuffmanNode *root, int depth, const char *prefix);

/**
 * Print a neat evaluation code table showing character, frequency, and binary code.
 */
void huffman_tree_print_code_table(const HuffmanNode *root,
                                   const FrequencyTable *ft,
                                   char codes[ALPHABET_SIZE][MAX_CODE_LEN]);

#endif /* HUFFMAN_TREE_H */

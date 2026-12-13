/**
 * ============================================================================
 * MODULE: Member 2 - Heap & Huffman Tree
 * COURSE: 24CS330 Data Structures (CO-3: Min-Heap Priority Queue)
 * ============================================================================
 * File: include/minheap.h
 * Description: Priority Queue implemented using a Binary Min-Heap.
 * ============================================================================
 */

#ifndef MINHEAP_H
#define MINHEAP_H

#include "common.h"

/* Forward declaration of HuffmanNode (defined in huffman_tree.h) */
typedef struct HuffmanNode HuffmanNode;

/* Min-Heap Priority Queue Structure */
typedef struct {
    int size;               /* Current number of elements in heap */
    int capacity;           /* Maximum capacity allocated */
    HuffmanNode **array;    /* Dynamic array of HuffmanNode pointers */
} MinHeap;

/**
 * Allocate and initialize a MinHeap with specified capacity.
 */
MinHeap* min_heap_create(int capacity);

/**
 * Insert a node into the Min-Heap (O(log N)).
 */
bool min_heap_insert(MinHeap *heap, HuffmanNode *node);

/**
 * Extract and return the node with the minimum frequency (O(log N)).
 */
HuffmanNode* min_heap_extract_min(MinHeap *heap);

/**
 * Peek at the minimum node without removing it (O(1)).
 */
HuffmanNode* min_heap_peek(const MinHeap *heap);

/**
 * Check if the heap has only one element left.
 */
bool min_heap_is_size_one(const MinHeap *heap);

/**
 * Check if the heap is empty.
 */
bool min_heap_is_empty(const MinHeap *heap);

/**
 * Free memory allocated for the Min-Heap structure (does not free individual nodes).
 */
void min_heap_destroy(MinHeap *heap);

#endif /* MINHEAP_H */

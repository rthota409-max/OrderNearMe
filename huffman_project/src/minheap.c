/**
 * ============================================================================
 * MODULE: Member 2 - Heap & Huffman Tree
 * COURSE: 24CS330 Data Structures (CO-3: Min-Heap Priority Queue)
 * ============================================================================
 * File: src/minheap.c
 * Description: Implementation of Binary Min-Heap Priority Queue.
 * ============================================================================
 */

#include "../include/minheap.h"
#include "../include/huffman_tree.h"

MinHeap* min_heap_create(int capacity) {
    if (capacity <= 0) capacity = ALPHABET_SIZE;
    
    MinHeap *heap = (MinHeap*)malloc(sizeof(MinHeap));
    if (!heap) return NULL;

    heap->size = 0;
    heap->capacity = capacity;
    heap->array = (HuffmanNode**)malloc(sizeof(HuffmanNode*) * capacity);
    if (!heap->array) {
        free(heap);
        return NULL;
    }

    return heap;
}

static void swap_nodes(HuffmanNode **a, HuffmanNode **b) {
    HuffmanNode *temp = *a;
    *a = *b;
    *b = temp;
}

static void min_heapify(MinHeap *heap, int idx) {
    int smallest = idx;
    int left = 2 * idx + 1;
    int right = 2 * idx + 2;

    if (left < heap->size && heap->array[left]->freq < heap->array[smallest]->freq) {
        smallest = left;
    }

    if (right < heap->size && heap->array[right]->freq < heap->array[smallest]->freq) {
        smallest = right;
    }

    if (smallest != idx) {
        swap_nodes(&heap->array[smallest], &heap->array[idx]);
        min_heapify(heap, smallest);
    }
}

bool min_heap_insert(MinHeap *heap, HuffmanNode *node) {
    if (!heap || !node) return false;
    if (heap->size >= heap->capacity) return false;

    /* Place at end of heap and sift-up */
    int i = heap->size;
    heap->size++;
    heap->array[i] = node;

    while (i != 0 && heap->array[(i - 1) / 2]->freq > heap->array[i]->freq) {
        swap_nodes(&heap->array[i], &heap->array[(i - 1) / 2]);
        i = (i - 1) / 2;
    }

    return true;
}

HuffmanNode* min_heap_extract_min(MinHeap *heap) {
    if (!heap || heap->size <= 0) return NULL;

    HuffmanNode *min_node = heap->array[0];
    heap->array[0] = heap->array[heap->size - 1];
    heap->size--;

    if (heap->size > 0) {
        min_heapify(heap, 0);
    }

    return min_node;
}

HuffmanNode* min_heap_peek(const MinHeap *heap) {
    if (!heap || heap->size <= 0) return NULL;
    return heap->array[0];
}

bool min_heap_is_size_one(const MinHeap *heap) {
    return (heap && heap->size == 1);
}

bool min_heap_is_empty(const MinHeap *heap) {
    return (!heap || heap->size == 0);
}

void min_heap_destroy(MinHeap *heap) {
    if (!heap) return;
    if (heap->array) {
        free(heap->array);
    }
    free(heap);
}

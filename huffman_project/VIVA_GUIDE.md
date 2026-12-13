# Viva Voce & Evaluation Defense Guide
**Course:** 24CS330 Data Structures  
**Project:** Lossless Text File Compressor & Decompressor using Huffman Tree and Priority Queue  

---

## 1. Core Data Structures & Complexities

### Min-Heap Priority Queue (CO-3)
* **Underlying Representation:** Dynamic array of pointers (`HuffmanNode **array`).
* **Parent-Child Index Relationships:**
  * Left Child: `2 * i + 1`
  * Right Child: `2 * i + 2`
  * Parent: `(i - 1) / 2`
* **Time Complexity:**
  * Insertion: $O(\log k)$
  * Extraction of Minimum: $O(\log k)$
  * Where $k$ is the number of distinct characters ($k \le 256$).

### Binary Huffman Tree (CO-4)
* **Node Structure:**
  ```c
  struct HuffmanNode {
      unsigned char data;
      uint64_t freq;
      struct HuffmanNode *left;
      struct HuffmanNode *right;
  };
  ```
* **Tree Size:** A tree with $k$ leaf nodes has exactly $k - 1$ internal nodes, totaling $2k - 1$ nodes.
* **Code Generation:** Recursive Depth-First Search (DFS) traversal takes $O(k)$ time.

---

## 2. Frequently Asked Viva Questions

### Q1: Why is Huffman coding considered "lossless"?
**Answer:** Because every bit of the original file is reconstructed with 100% fidelity. Unlike lossy compression (such as JPEG for images or MP3 for audio) which discards perceptually negligible data, text files require exact syntax preservation. Our byte-by-byte verification check proves zero difference between input and restored files.

### Q2: What is the prefix property, and why is it essential?
**Answer:** A prefix-free code is one where no code word is a prefix of any other code word (e.g., if `'e'` is `01`, no other character can start with `01`). This eliminates ambiguity during streaming decompression, allowing the decoder to recognize character boundaries immediately without delimiters or lookahead.

### Q3: How do you handle the final byte padding problem?
**Answer:** Since computers write in full 8-bit bytes, the final byte may only contain 3 or 4 valid bits, padded with trailing zeroes. To prevent decoding these padding bits as phantom characters, the file header records the exact `original_size` in bytes. The decoder halts exactly when this count is satisfied.

### Q4: How is memory cleaned up to avoid leaks?
**Answer:** Tree deallocation uses a post-order traversal (`huffman_tree_destroy`): child subtrees (`left` and `right`) are freed before freeing the root node itself. Heap array structures are also freed independently.

### Q5: How are Member 1, Member 2, and Member 3 divided?
* **Member 1 (CO-1):** Reads the input file, computes character frequencies into an array of size 256, calculates Shannon entropy, and runs the interactive menu.
* **Member 2 (CO-3, CO-4):** Builds the Min-Heap Priority Queue, constructs the binary tree bottom-up, and performs recursive DFS traversal to generate prefix codes.
* **Member 3 (CO-1):** Implements bitwise packing (`BitWriter`/`BitReader`), constructs the `.huff` binary container with header metadata, and executes the decoder with lossless verification.

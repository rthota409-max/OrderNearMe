# Lossless Text File Compressor & Decompressor

**Technique:** Huffman Tree and Binary Min-Heap Priority Queue  
**Course Context:** 24CS330 Data Structures  
**Core Outcomes Covered:**
- **CO-1:** Arrays, `struct` definitions, pointer arithmetic, dynamic memory (`malloc`/`free`), and streaming file I/O.
- **CO-3:** Priority Queue implemented via a Binary Min-Heap (sift-up, sift-down, $O(\log N)$ extraction).
- **CO-4:** Binary Huffman Tree construction and recursive Depth-First Search (DFS) prefix code generation.

---

## 3-Member Work Split

| Member | Module | Core Responsibilities | Key Files |
| :--- | :--- | :--- | :--- |
| **Member 1** | Input & Frequency Engine | Reads input file, counts 256-symbol frequency distribution, computes Shannon entropy, and coordinates UI menus. | `include/frequency.h`, `src/frequency.c`, `include/menu.h`, `src/menu.c` |
| **Member 2** | Heap & Huffman Tree | Implements Min-Heap Priority Queue, creates tree nodes, builds the optimal Binary Tree, and handles memory cleanup. | `include/minheap.h`, `src/minheap.c`, `include/huffman_tree.h`, `src/huffman_tree.c` |
| **Member 3** | Encoder & Decoder | Implements bitwise packing (`BitWriter`/`BitReader`), writes binary `.huff` container, decodes symbols, and verifies 100% lossless match. | `include/bitio.h`, `src/bitio.c`, `include/compressor.h`, `src/compressor.c`, `include/decompressor.h`, `src/decompressor.c` |

---

## Project Structure

```
huffman_project/
├── include/
│   ├── common.h          # Shared typedefs, constants, ANSI colors, status codes
│   ├── frequency.h       # Member 1: Frequency engine & character formatting
│   ├── minheap.h         # Member 2: Binary Min-Heap Priority Queue
│   ├── huffman_tree.h    # Member 2: Binary Huffman Tree node & DFS traversal
│   ├── bitio.h           # Member 3: Low-level bitstream Reader and Writer
│   ├── compressor.h      # Member 3: Encoder and compression statistics
│   ├── decompressor.h    # Member 3: Decoder and byte-by-byte verification
│   └── menu.h            # Interactive CLI & live demo runner
├── src/
│   ├── frequency.c       # Member 1 implementation
│   ├── minheap.c         # Member 2 implementation
│   ├── huffman_tree.c    # Member 2 implementation
│   ├── bitio.c           # Member 3 implementation
│   ├── compressor.c      # Member 3 implementation
│   ├── decompressor.c    # Member 3 implementation
│   ├── menu.c            # Interactive console menu implementation
│   └── main.c            # CLI entry point (supports flags & interactive menu)
├── data/
│   ├── sample.txt        # Evaluation demo test file
│   ├── test_edge.txt     # Repeated character / edge case test
│   └── test_small.txt    # Basic string test file
├── Makefile              # Build via mingw32-make or make
├── build.bat             # 1-click Windows cmd compilation
├── build.ps1             # PowerShell compilation & test script
└── README.md             # Project documentation
```

---

## Compilation & Execution

### 1. Build using GCC / PowerShell:
```powershell
.\build.ps1
```

### 2. Build using Windows Batch Script:
```cmd
build.bat
```

### 3. Build using Make:
```bash
mingw32-make
```

---

## Live Evaluation Demo Options

### Interactive Menu Mode:
Run without arguments to launch the interactive terminal interface:
```cmd
bin\huffman.exe
```

### One-Command Demonstration:
```cmd
bin\huffman.exe --demo data\sample.txt
```

### Command-Line Arguments:
- Compress: `bin\huffman.exe -c <input.txt> <output.huff>`
- Decompress: `bin\huffman.exe -d <input.huff> <restored.txt>`
- Lossless Verification: `bin\huffman.exe -v <original.txt> <restored.txt>`
- Display Code Table & Tree: `bin\huffman.exe -t <input.txt>`

---

## Evaluation Workflow (Live Demo Steps)

1. **Input Selection:** Select `data/sample.txt`.
2. **Frequency & Code Table:** Displays each character, its occurrence count, and generated variable-length bit code.
3. **Compression Report:** Shows original size, compressed size, header overhead, and percentage space saved.
4. **Decompression & Lossless Check:** Decompresses `.huff` into `.txt` and performs a strict byte-for-byte check confirming 0 mismatches.

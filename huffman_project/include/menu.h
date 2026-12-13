/**
 * ============================================================================
 * MODULE: Interactive Menu & Live Demo Runner
 * COURSE: 24CS330 Data Structures
 * ============================================================================
 * File: include/menu.h
 * Description: Interactive console UI, project banners, and demo orchestrator.
 * ============================================================================
 */

#ifndef MENU_H
#define MENU_H

#include "common.h"

/**
 * Print the ASCII project banner and course metadata.
 */
void menu_print_banner(void);

/**
 * Print the 3-member split and course outcome mappings.
 */
void menu_print_team_info(void);

/**
 * Launch the interactive menu loop.
 */
void menu_run_interactive(void);

/**
 * Execute the complete live evaluation demo:
 * 1. Read data/sample.txt
 * 2. Display code table & character stats
 * 3. Compress into bin/sample_compressed.huff (reporting exact space saved)
 * 4. Decompress into bin/sample_restored.txt
 * 5. Run byte-by-byte verification confirming 100% lossless match
 */
void menu_run_live_demo(const char *sample_path);

#endif /* MENU_H */

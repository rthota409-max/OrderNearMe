# ==============================================================================
# Makefile for Huffman Compressor & Decompressor
# Course: 24CS330 Data Structures
# ==============================================================================

CC = gcc
CFLAGS = -Wall -Wextra -O2 -Iinclude
LDFLAGS = -lm

SRC_DIR = src
INC_DIR = include
BIN_DIR = bin
DATA_DIR = data

SRCS = $(SRC_DIR)/frequency.c \
       $(SRC_DIR)/minheap.c \
       $(SRC_DIR)/huffman_tree.c \
       $(SRC_DIR)/bitio.c \
       $(SRC_DIR)/compressor.c \
       $(SRC_DIR)/decompressor.c \
       $(SRC_DIR)/menu.c \
       $(SRC_DIR)/main.c

OBJS = $(SRCS:.c=.o)
TARGET = $(BIN_DIR)/huffman.exe

.PHONY: all clean run demo

all: $(TARGET)

$(TARGET): $(OBJS)
	@if not exist $(BIN_DIR) mkdir $(BIN_DIR)
	$(CC) $(OBJS) -o $(TARGET) $(LDFLAGS)
	@echo Build complete: $(TARGET)

%.o: %.c
	$(CC) $(CFLAGS) -c $< -o $@

run: $(TARGET)
	./$(TARGET)

demo: $(TARGET)
	./$(TARGET) --demo $(DATA_DIR)/sample.txt

clean:
	@if exist $(SRC_DIR)\*.o del /Q $(SRC_DIR)\*.o
	@if exist $(BIN_DIR)\*.exe del /Q $(BIN_DIR)\*.exe
	@if exist *.huff del /Q *.huff
	@if exist sample_restored.txt del /Q sample_restored.txt
	@echo Cleanup finished.

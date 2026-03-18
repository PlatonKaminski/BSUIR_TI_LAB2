package main

import (
	"context"
	"fmt"
	"io/ioutil"
	"os"
	"path/filepath"
	"strconv"
	"strings"
)

// App struct
type App struct {
	ctx context.Context
}

// NewApp creates a new App application struct
func NewApp() *App {
	return &App{}
}

// startup is called when the app starts. The context is saved
// so we can call the runtime methods
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

// Greet returns a greeting for the given name
func (a *App) Greet(name string) string {
	return fmt.Sprintf("Hello %s, It's show time!", name)
}

func print_biniry(data []byte) string {
	var result strings.Builder
	if len(data) > 20 {
		for i := 0; i < 10; i++ {
			fmt.Fprintf(&result, "%08b ", data[i])
		}
		result.WriteString(" ........... ")
		for i := len(data) - 10; i < len(data); i++ {
			fmt.Fprintf(&result, "%08b ", data[i])
		}
	} else {
		for _, b := range data {
			fmt.Fprintf(&result, "%08b ", b)
		}
	}
	return result.String()
}

func lfsr_generate_key(s_bin string, length int) []byte {
	num, err := strconv.ParseUint(s_bin, 2, 32)
	if err != nil {
		fmt.Println("Ошибка парсинга:", err)
		return nil
	}

	state := uint32(num) & 0x7FFFFFFF

	var (
		currentByte byte
		bitPos      int
		keyStream   []byte
	)

	for len(keyStream) < length {
		outputBit := (state >> 30) & 1

		currentByte = (currentByte << 1) | byte(outputBit)
		bitPos++

		if bitPos == 8 {
			keyStream = append(keyStream, currentByte)
			currentByte = 0
			bitPos = 0
		}
		bit30 := (state >> 30) & 1
		bit2 := (state >> 2) & 1
		feedback := bit30 ^ bit2

		state = ((state << 1) & 0x7FFFFFFF) | feedback
	}

	if bitPos > 0 {
		currentByte <<= 8 - bitPos
		keyStream = append(keyStream, currentByte)
	}

	return keyStream
}

func (a *App) EncryptFile(bits string, fileData []int, filename string) (map[string]interface{}, error) {
	if len(bits) != 31 {
		return nil, fmt.Errorf("необходимо ввести ровно 31 бит")
	}

	data := make([]byte, len(fileData))
	for i, val := range fileData {
		data[i] = byte(val)
	}

	key_arr := lfsr_generate_key(bits, len(data))
	if key_arr == nil {
		return nil, fmt.Errorf("ошибка генерации ключа")
	}

	result := make([]byte, len(data))
	for i := 0; i < len(key_arr); i++ {
		result[i] = key_arr[i] ^ data[i]
	}

	currentDir, err := os.Getwd()
	if err != nil {
		return nil, fmt.Errorf("ошибка получения текущей директории: %v", err)
	}

	ext := filepath.Ext(filename)
	baseName := strings.TrimSuffix(filepath.Base(filename), ext)

	var outputFilename string

	if strings.Contains(baseName, "encrypted") {
		newBaseName := strings.Replace(baseName, "encrypted", "decrypted", -1)
		outputFilename = filepath.Join(currentDir, newBaseName+ext)
	} else {
		outputFilename = filepath.Join(currentDir, "encrypted_file"+ext)
	}

	err = ioutil.WriteFile(outputFilename, result, 0644)
	if err != nil {
		return nil, fmt.Errorf("ошибка сохранения файла: %v", err)
	}

	response := map[string]interface{}{
		"original":  print_biniry(data),
		"key":       print_biniry(key_arr),
		"encrypted": print_biniry(result),
		"saved_as":  filepath.Base(outputFilename),
	}

	return response, nil
}

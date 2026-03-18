import './style.css';
import './app.css';

import {EncryptFile} from '../wailsjs/go/main/App';

document.querySelector('#app').innerHTML = `
    <div class="container">
        <h1>Шифрование файлов LFSR</h1>
        
        <!-- Поле для ввода 31 бита -->
        <div class="input-section">
            <label for="bits">Введите 31 бит (только 0 и 1):</label>
            <input 
                type="text" 
                id="bits" 
                class="bits-input" 
                maxlength="31" 
                pattern="[01]+" 
                placeholder="Например: 1010101010101010101010101010101"
                autocomplete="off"
            />
            <div class="bits-counter">
                <span id="bits-count">0</span>/31 символов
            </div>
        </div>

        <!-- Выбор файла -->
        <div class="file-section">
            <label for="file">Выберите файл для шифрования/расшифрования:</label>
            <div class="file-input-wrapper">
                <input 
                    type="file" 
                    id="file" 
                    class="file-input"
                />
                <button class="btn select-file-btn" id="selectFileBtn">Выбрать файл</button>
            </div>
            <div id="selected-file" class="selected-file"></div>
        </div>

        <!-- Кнопка шифрования -->
        <div class="action-section">
            <button class="btn encrypt-btn" id="encryptBtn">Обработать файл</button>
        </div>

        <!-- Три label для вывода -->
        <div class="output-section">
            <div class="output-card">
                <div class="output-label">Исходный файл:</div>
                <div class="output-value" id="originalOutput">-</div>
            </div>

            <div class="output-card">
                <div class="output-label">Сгенерированный ключ:</div>
                <div class="output-value" id="keyOutput">-</div>
            </div>

            <div class="output-card">
                <div class="output-label">Результат:</div>
                <div class="output-value" id="encryptedOutput">-</div>
            </div>
        </div>

        <!-- Информация о сохраненном файле -->
        <div class="file-info" id="fileInfo"></div>
    </div>
`;

const bitsInput = document.getElementById('bits');
const bitsCount = document.getElementById('bits-count');
const fileInput = document.getElementById('file');
const selectFileBtn = document.getElementById('selectFileBtn');
const selectedFileDiv = document.getElementById('selected-file');
const encryptBtn = document.getElementById('encryptBtn');
const fileInfoEl = document.getElementById('fileInfo');

const originalOutput = document.getElementById('originalOutput');
const keyOutput = document.getElementById('keyOutput');
const encryptedOutput = document.getElementById('encryptedOutput');

bitsInput.addEventListener('input', function(e) {
    this.value = this.value.replace(/[^01]/g, '');
    if (this.value.length > 31) {
        this.value = this.value.slice(0, 31);
    }
    bitsCount.textContent = this.value.length;
});

bitsInput.addEventListener('paste', function(e) {
    e.preventDefault();
    const pastedText = (e.clipboardData || window.clipboardData).getData('text');
    const cleanedText = pastedText.replace(/[^01]/g, '').slice(0, 31);
    this.value = cleanedText;
    bitsCount.textContent = cleanedText.length;
});

selectFileBtn.addEventListener('click', function() {
    fileInput.click();
});

fileInput.addEventListener('change', function(e) {
    if (this.files.length > 0) {
        const file = this.files[0];
        const fileName = file.name;

        let operationType = 'шифрование';
        if (fileName.includes('encrypted')) {
            operationType = 'расшифрование';
        }

        selectedFileDiv.textContent = `Выбран файл: ${fileName} (${operationType})`;
        selectedFileDiv.classList.add('file-selected');

        encryptBtn.setAttribute('data-filename', fileName);

        console.log('Выбран файл:', file.name, 'Операция:', operationType);
    } else {
        selectedFileDiv.textContent = '';
        selectedFileDiv.classList.remove('file-selected');
        encryptBtn.removeAttribute('data-filename');
    }
});

function readFileAsArrayBuffer(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
    });
}

async function encryptFile() {
    const bits = bitsInput.value;
    const file = fileInput.files[0];

    if (!bits || bits.length !== 31) {
        alert('Ошибка: необходимо ввести ровно 31 бит (0 или 1)');
        return;
    }

    if (!file) {
        alert('Ошибка: выберите файл для обработки');
        return;
    }

    try {
        encryptBtn.disabled = true;
        encryptBtn.textContent = 'Обработка...';

        originalOutput.textContent = '-';
        keyOutput.textContent = '-';
        encryptedOutput.textContent = '-';
        fileInfoEl.innerHTML = '';

        const fileData = await readFileAsArrayBuffer(file);
        const bytes = new Uint8Array(fileData);

        const result = await EncryptFile(bits, Array.from(bytes), file.name);

        originalOutput.textContent = result.original;
        keyOutput.textContent = result.key;
        encryptedOutput.textContent = result.encrypted;

        let operationType = 'зашифрован';
        if (file.name.includes('encrypted')) {
            operationType = 'расшифрован';
        }

        if (result.saved_as) {
            fileInfoEl.innerHTML = `✅ Файл ${operationType} и сохранен как: ${result.saved_as} в папке с программой`;
        } else {
            fileInfoEl.innerHTML = `✅ Файл ${operationType} и сохранен в папке с программой`;
        }

    } catch (err) {
        alert(`Ошибка: ${err}`);
        console.error('Детали ошибки:', err);
    } finally {
        encryptBtn.disabled = false;
        encryptBtn.textContent = 'Обработать файл';
    }
}

encryptBtn.addEventListener('click', encryptFile);

bitsInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        encryptFile();
    }
});
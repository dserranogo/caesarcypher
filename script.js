const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// DOM Elements
const shiftValueDisplay = document.getElementById('shift-value');
const outerRing = document.getElementById('outer-ring');
const innerRing = document.getElementById('inner-ring');
const btnSpinLeft = document.getElementById('btn-spin-left');
const btnSpinRight = document.getElementById('btn-spin-right');
const originalLettersContainer = document.getElementById('original-letters');
const shiftedTapeContainer = document.getElementById('shifted-tape');
const inputText = document.getElementById('input-text');
const outputText = document.getElementById('output-text');
const btnEncrypt = document.getElementById('btn-encrypt');
const btnDecrypt = document.getElementById('btn-decrypt');
const modalOverlay = document.getElementById('info-modal');
const btnInfo = document.getElementById('btn-info');
const btnCloseModal = document.getElementById('btn-close-modal');

// State
let isEncrypting = true;
let currentShift = 3;
let visualShift = currentShift; // used for continuous rotation in roulette

// Initialize Visualizer
function drawRingLetters(ring, radius, isInner) {
    const chars = alphabet.split('');
    const angleStep = 360 / 26;
    
    chars.forEach((char, index) => {
        const letterDiv = document.createElement('div');
        letterDiv.className = 'ring-letter';
        letterDiv.textContent = char;
        
        // Let's place letters clockwise starting from the top.
        // -90 degrees so index 0 (A) is at 12 o'clock.
        const angle = index * angleStep;
        const radians = (angle - 90) * (Math.PI / 180);
        
        const x = Math.cos(radians) * radius;
        const y = Math.sin(radians) * radius;
        
        // Move to the position but keep text upright.
        letterDiv.style.transform = `translate(${x}px, ${y}px) rotate(${angle}deg)`;
        
        ring.appendChild(letterDiv);
    });
}

function initVisualizer() {
    // Roulette rings
    drawRingLetters(outerRing, 105, false);
    drawRingLetters(innerRing, 65, true);

    // Top row (A-Z)
    alphabet.split('').forEach(char => {
        const box = document.createElement('div');
        box.className = 'letter-box original-box';
        box.textContent = char;
        box.dataset.char = char;
        originalLettersContainer.appendChild(box);
    });

    // Bottom row tape (A-Z A-Z A-Z) to allow continuous sliding
    // We only technically need 2 sets (A-Z A-Z) to handle a shift of 0-25 smoothly 
    // without seeing the end of the tape, but 3 gives us plenty of safety margin.
    const extendedAlphabet = alphabet + alphabet + alphabet;
    
    extendedAlphabet.split('').forEach((char, index) => {
        const box = document.createElement('div');
        box.className = 'letter-box shifted-box';
        box.textContent = char;
        box.dataset.char = char;
        shiftedTapeContainer.appendChild(box);
    });

    updateTapePosition();
}

// Update the physical position of the tape using CSS transform
function updateTapePosition() {
    const letterSize = 36; // matches --letter-size
    const letterGap = 4;   // matches --letter-gap
    const totalStep = letterSize + letterGap;

    // By default, index 0 of the tape is 'A'.
    // If shift = 3, we want the letter 'D' to align with 'A' in the original row.
    // 'D' is at index 3 in our tape. Therefore, we push the tape left by 3 * totalStep.
    // Wait, if shift is 3, 'A' becomes 'D'.
    // The top row shows 'A'. Directly beneath it, we should see 'D'.
    // The tape is A B C [D] E F... Thus we need to shift the tape LEFT by 3 units.
    
    const translateXPx = -(currentShift * totalStep);
    shiftedTapeContainer.style.transform = `translateX(${translateXPx}px)`;

    // Update inner ring rotation (rotate negatively to align shift letter with A)
    const angleStep = 360 / 26;
    innerRing.style.transform = `translate(-50%, -50%) rotate(${-visualShift * angleStep}deg)`;

    processText(); // re-evaluate text when shift changes
    highlightLetters();
}

// Cipher Logic
function transformChar(char, shift, encrypt) {
    const upperChar = char.toUpperCase();
    const index = alphabet.indexOf(upperChar);
    
    if (index === -1) return char; // Not a letter

    // If decrypting, reverse the shift
    const effectiveShift = encrypt ? shift : -shift;
    
    // Calculate new position with JS negative modulo trick
    let newIndex = (index + effectiveShift) % 26;
    if (newIndex < 0) newIndex += 26;
    
    // Preserve case
    if (char === char.toLowerCase()) {
        return alphabet[newIndex].toLowerCase();
    }
    return alphabet[newIndex];
}

function processText() {
    const input = inputText.value;
    let result = '';
    for(let i = 0; i < input.length; i++) {
        result += transformChar(input[i], currentShift, isEncrypting);
    }
    outputText.textContent = result;
}

// Interactive Highlighting
function highlightLetters() {
    // Clear old highlights
    document.querySelectorAll('.letter-box.active').forEach(el => el.classList.remove('active'));

    const input = inputText.value;
    if (input.length > 0) {
        const lastChar = input[input.length - 1].toUpperCase();
        
        // Find in original row
        const origBox = originalLettersContainer.querySelector(`.original-box[data-char="${lastChar}"]`);
        if (origBox) {
            origBox.classList.add('active');
            
            // Find corresponding in slipped tape based on shift
            // We want the specific element that is currently directly beneath the origBox!
            // The top row index of `lastChar` is alphabet.indexOf(lastChar).
            // The matching element in the bottom row tape is at index: indexOf(lastChar) + currentShift
            const topIndex = alphabet.indexOf(lastChar);
            const bottomIndex = isEncrypting ? topIndex + currentShift : topIndex - currentShift + 26; 
            // Wait, if viewing decrypt mode visually it's the same physical tape offset, 
            // but the mapping concept changes. Let's keep the visualizer mapping fixed 
            // to show "Top -> Bottom" for encrypt, and mentally implies "Bottom -> Top" for decrypt.
            
            const bottomBoxes = shiftedTapeContainer.querySelectorAll('.shifted-box');
            if (bottomBoxes[topIndex + currentShift]) {
                bottomBoxes[topIndex + currentShift].classList.add('active');
            }
        }
    }
}


// Event Listeners
function updateShift(delta) {
    visualShift += delta;
    
    // Convert continuous visualShift back to logical 1..25 bounds safely
    currentShift = visualShift % 26;
    if (currentShift <= 0) currentShift += 26;
    if (currentShift === 26) currentShift = 26;
    
    // For visual representation of the cipher key '26' does the exact same thing as '0', but keeping it positive is better for display.
    shiftValueDisplay.textContent = currentShift;
    updateTapePosition();
}

btnSpinLeft.addEventListener('click', () => updateShift(-1));
btnSpinRight.addEventListener('click', () => updateShift(1));

inputText.addEventListener('input', () => {
    processText();
    highlightLetters();
});

btnEncrypt.addEventListener('click', () => {
    isEncrypting = true;
    btnEncrypt.classList.add('active');
    btnDecrypt.classList.remove('active');
    processText();
    highlightLetters();
});

btnDecrypt.addEventListener('click', () => {
    isEncrypting = false;
    btnDecrypt.classList.add('active');
    btnEncrypt.classList.remove('active');
    processText();
    highlightLetters();
});

// Modal Listeners
btnInfo.addEventListener('click', () => {
    modalOverlay.classList.remove('hidden');
});

btnCloseModal.addEventListener('click', () => {
    modalOverlay.classList.add('hidden');
});

modalOverlay.addEventListener('click', (e) => {
    // Close modal if user clicks outside the modal content
    if (e.target === modalOverlay) {
        modalOverlay.classList.add('hidden');
    }
});

// Init
initVisualizer();

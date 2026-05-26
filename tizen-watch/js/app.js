const connectBtn = document.getElementById('connectBtn');
const statusLabel = document.getElementById('statusLabel');
const distanceValue = document.getElementById('distanceValue');
const intensityValue = document.getElementById('intensityValue');
const vibrationLabel = document.getElementById('vibrationLabel');
const intensityBar = document.getElementById('intensityBar');
const rangeSlider = document.getElementById('rangeSlider');
const currentRange = document.getElementById('currentRange');
const saveBtn = document.getElementById('saveBtn');
const feedbackText = document.getElementById('feedbackText');
const presets = document.querySelectorAll('.preset');

let haptic = null;
let isConnected = false;
let currentDistance = 1.0;
let calibrationRange = Number(localStorage.getItem('guiaSenseRange')) || 1.0;

function formatDistance(value) {
    return `${value.toFixed(2).replace('.', ',')} m`;
}

function setStatus(text, connected = false) {
    statusLabel.textContent = `${connected ? '🟢' : '⚪'} ${text}`;
    statusLabel.style.color = connected ? '#b9f6ca' : '#cfd8dc';
}

function updateIntensity(distance) {
    if (distance < 0.6) {
        intensityValue.textContent = 'Forte';
        intensityBar.style.width = '100%';
        vibrationLabel.textContent = 'Forte';
    } else if (distance < 0.8) {
        intensityValue.textContent = 'Média';
        intensityBar.style.width = '70%';
        vibrationLabel.textContent = 'Média';
    } else if (distance < 1.0) {
        intensityValue.textContent = 'Leve';
        intensityBar.style.width = '40%';
        vibrationLabel.textContent = 'Leve';
    } else {
        intensityValue.textContent = 'Sem vibração';
        intensityBar.style.width = '10%';
        vibrationLabel.textContent = 'Desligada';
    }
    triggerVibration(distance);
}

function chooseVibrationPattern(distance) {
    if (distance < 0.6) {
        return [80, 40, 80, 40, 80];
    }
    if (distance < 0.8) {
        return [120, 80, 120, 80];
    }
    if (distance < 1.0) {
        return [220, 220];
    }
    return [];
}

function stopVibration() {
    if (window.tizen && tizen.haptic && haptic) {
        try {
            haptic.stop();
        } catch (error) {
            console.warn('Falha ao parar haptics', error);
        }
    }
    if (navigator.vibrate) {
        navigator.vibrate(0);
    }
}

function triggerVibration(distance) {
    const pattern = chooseVibrationPattern(distance);
    if (!pattern.length) {
        stopVibration();
        return;
    }

    if (window.tizen && tizen.haptic && haptic) {
        try {
            haptic.play(pattern);
            return;
        } catch (error) {
            console.warn('Falha haptics, fallback vibrate', error);
        }
    }

    if (navigator.vibrate) {
        navigator.vibrate(pattern);
    }
}

function updateRangeDisplay(value) {
    const meters = 0.5 + (value / 100) * 1.5;
    currentRange.textContent = formatDistance(meters);
    return meters;
}

function saveConfiguration() {
    calibrationRange = updateRangeDisplay(rangeSlider.value);
    localStorage.setItem('guiaSenseRange', calibrationRange);
    feedbackText.textContent = 'Configuração salva no relógio.';
    setTimeout(() => {
        feedbackText.textContent = '';
    }, 2200);

    if (isConnected) {
        sendConfigToGlasses(calibrationRange);
    }
}

function sendConfigToGlasses(range) {
    console.log('Enviando alcance para o óculos:', range);
    // TODO: aqui você pode implementar envio real via Bluetooth usando tizen.bluetooth
}

function initHaptic() {
    if (window.tizen && tizen.haptic) {
        try {
            haptic = tizen.haptic.getHaptic('Haptic');
            haptic.setFeedbackMode('software');
        } catch (error) {
            console.warn('Não foi possível inicializar haptics:', error);
        }
    }
}

function connectToGlasses() {
    if (!isConnected) {
        setStatus('Conectando...', false);
        connectBtn.disabled = true;

        setTimeout(() => {
            isConnected = true;
            setStatus('Conectado');
            connectBtn.textContent = 'Desconectar';
            connectBtn.disabled = false;
            startSensorSimulation();
        }, 1000);
    } else {
        isConnected = false;
        setStatus('Desconectado', false);
        connectBtn.textContent = 'Conectar ao Óculos';
        stopSensorSimulation();
    }
}

let simulationInterval = null;
function startSensorSimulation() {
    if (simulationInterval) return;
    simulationInterval = setInterval(() => {
        currentDistance = Math.max(0.45, Math.min(1.8, currentDistance + (Math.random() - 0.5) * 0.2));
        distanceValue.textContent = formatDistance(currentDistance);
        updateIntensity(currentDistance);
    }, 1800);
}

function stopSensorSimulation() {
    clearInterval(simulationInterval);
    simulationInterval = null;
    distanceValue.textContent = '--- m';
    intensityValue.textContent = '---';
    vibrationLabel.textContent = 'Desligada';
    intensityBar.style.width = '0%';
    stopVibration();
}

function bindEvents() {
    connectBtn.addEventListener('click', connectToGlasses);
    saveBtn.addEventListener('click', saveConfiguration);
    rangeSlider.addEventListener('input', () => {
        currentRange.textContent = formatDistance(0.5 + (rangeSlider.value / 100) * 1.5);
    });
    presets.forEach(button => {
        button.addEventListener('click', () => {
            rangeSlider.value = String(button.dataset.value * 100);
            currentRange.textContent = formatDistance(Number(button.dataset.value));
        });
    });
}

function initialize() {
    setStatus('Desconectado', false);
    rangeSlider.value = String((calibrationRange - 0.5) / 1.5 * 100);
    updateRangeDisplay(rangeSlider.value);
    initHaptic();
    bindEvents();
}

window.onload = initialize;

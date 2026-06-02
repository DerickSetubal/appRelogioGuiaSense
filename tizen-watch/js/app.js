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
let liveListener = null;
const firebaseEnabled = typeof firebase !== 'undefined' && firebase.database;
const firebaseConfig = {
    apiKey: "AIzaSyBDA9Sao0jGoXUKqLYDLxNOUwrviUi5Z14",
    authDomain: "guiasense.firebaseapp.com",
    databaseURL: "https://guiasense-default-rtdb.firebaseio.com",
    projectId: "guiasense",
    storageBucket: "guiasense.firebasestorage.app",
    messagingSenderId: "658225888828",
    appId: "1:658225888828:android:1aaecef723f0452db24d39"
};

if (firebaseEnabled && !firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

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
    feedbackText.textContent = 'Configuração salva localmente.';
    setTimeout(() => {
        feedbackText.textContent = '';
    }, 2200);

    if (firebaseEnabled) {
        sendConfigToGlasses(calibrationRange);
    }
}

function saveConfigToFirebase(range) {
    if (!firebaseEnabled) return;
    const payload = {
        alcance_maximo: range,
        timestamp: Date.now()
    };
    firebase.database().ref('configuracoes/usuario_id').set(payload)
        .then(() => {
            console.log('Configuração salva no Firebase:', payload);
            feedbackText.textContent = 'Configuração enviada ao hardware.';
            setTimeout(() => { feedbackText.textContent = ''; }, 2200);
        })
        .catch(error => {
            console.error('Falha ao salvar config no Firebase:', error);
            feedbackText.textContent = 'Erro ao enviar configuração.';
            setTimeout(() => { feedbackText.textContent = ''; }, 2200);
        });
}

function listenDeviceStatus() {
    if (!firebaseEnabled) return;
    const ref = firebase.database().ref('estado_dispositivo');
    if (liveListener) {
        ref.off('value', liveListener);
    }
    liveListener = snapshot => {
        const data = snapshot.val();
        if (!data) {
            setStatus('Aguardando hardware...', true);
            return;
        }

        setStatus('Conectado ao hardware', true);
        const rawDistance = Number(data.ultima_distancia || data.distance || currentDistance);
        const distanceMeters = rawDistance > 20 ? rawDistance / 100 : rawDistance;
        distanceValue.textContent = formatDistance(distanceMeters);
        updateIntensity(distanceMeters);
        if (data.vibracao_atual) {
            intensityValue.textContent = data.vibracao_atual;
            vibrationLabel.textContent = data.vibracao_atual;
        }
    };
    ref.on('value', liveListener, error => {
        console.error('Erro no listener Firebase:', error);
    });
}

function stopDeviceStatusListener() {
    if (!firebaseEnabled || !liveListener) return;
    firebase.database().ref('estado_dispositivo/usuario_id').off('value', liveListener);
    liveListener = null;
}

function sendConfigToGlasses(range) {
    if (firebaseEnabled) {
        saveConfigToFirebase(range);
        return;
    }
    console.log('Sem Firebase. Envio local não implementado.');
}

function connectToGlasses() {
    if (!isConnected) {
        setStatus('Conectando...', false);
        connectBtn.disabled = true;

        setTimeout(() => {
            isConnected = true;
            setStatus('Conectado', true);
            connectBtn.textContent = 'Desconectar';
            connectBtn.disabled = false;
            if (firebaseEnabled) {
                listenDeviceStatus();
            } else {
                startSensorSimulation();
            }
        }, 1000);
    } else {
        isConnected = false;
        setStatus('Desconectado', false);
        connectBtn.textContent = 'Conectar ao Óculos';
        if (firebaseEnabled) {
            stopDeviceStatusListener();
        }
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

// Initialize with anonymous Firebase auth when available
function initializeWithAuth() {
    setStatus('Desconectado', false);
    rangeSlider.value = String((calibrationRange - 0.5) / 1.5 * 100);
    updateRangeDisplay(rangeSlider.value);
    initHaptic();
    bindEvents();
    if (firebaseEnabled) {
        if (!firebase.auth) {
            console.warn('firebase.auth não disponível, prosseguindo sem autenticação');
            listenDeviceStatus();
        } else {
            firebase.auth().onAuthStateChanged(user => {
                if (user) {
                    console.log('Tizen app autenticado', user.uid);
                    listenDeviceStatus();
                } else {
                    firebase.auth().signInAnonymously().catch(err => console.error('Falha auth anon:', err));
                }
            });
        }
    }
}

window.onload = function() {
    if (firebaseEnabled) {
        initializeWithAuth();
    } else {
        initialize();
    }
};

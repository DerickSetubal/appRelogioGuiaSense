const connectBtn = document.getElementById('connectBtn');
const statusLabel = document.getElementById('statusLabel');
const distanceValue = document.getElementById('distanceValue');
const intensityValue = document.getElementById('intensityValue');
const vibrationLabel = document.getElementById('vibrationLabel');
const intensityBar = document.getElementById('intensityBar');

let isConnected = false;
let currentDistance = 1.0;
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

    if (navigator.vibrate) {
        navigator.vibrate(pattern);
    }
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
    };
    ref.on('value', liveListener, error => {
        console.error('Erro no listener Firebase:', error);
    });
}

function stopDeviceStatusListener() {
    if (!firebaseEnabled || !liveListener) return;
    firebase.database().ref('estado_dispositivo').off('value', liveListener);
    liveListener = null;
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
            }
        }, 1000);
    } else {
        isConnected = false;
        setStatus('Desconectado', false);
        connectBtn.textContent = 'Conectar ao Óculos';
        if (firebaseEnabled) {
            stopDeviceStatusListener();
        }
        distanceValue.textContent = '--- m';
        intensityValue.textContent = '---';
        vibrationLabel.textContent = 'Desligada';
        intensityBar.style.width = '0%';
        stopVibration();
    }
}

function initialize() {
    setStatus('Desconectado', false);
    connectBtn.addEventListener('click', connectToGlasses);

    if (firebaseEnabled) {
        // If auth is available, sign in anonymously then auto-connect.
        if (firebase.auth) {
            firebase.auth().onAuthStateChanged(user => {
                if (user) {
                    console.log('Tizen app autenticado', user.uid);
                    // Auto-connect after successful auth
                    if (!isConnected) connectToGlasses();
                } else {
                    firebase.auth().signInAnonymously().catch(err => console.error('Falha auth anon:', err));
                }
            });
        } else {
            // No auth module available; still auto-connect to listen if DB rules allow it
            console.warn('firebase.auth não disponível, conectando sem autenticação');
            if (!isConnected) connectToGlasses();
        }
    }
}

window.onload = initialize;

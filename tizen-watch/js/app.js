const connectBtn = document.getElementById('connectBtn');
const statusLabel = document.getElementById('statusLabel');
const distanceValue = document.getElementById('distanceValue');
const intensityValue = document.getElementById('intensityValue');
const vibrationLabel = document.getElementById('vibrationLabel');
const intensityBar = document.getElementById('intensityBar');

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

let liveListener = null;

if (firebaseEnabled && !firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

function formatDistance(value) {
    return `${value.toFixed(2).replace('.', ',')} m`;
}

function setStatus(text, connected = false) {
    statusLabel.textContent = text;
    statusLabel.style.color = connected ? '#2e7d32' : '#555';
}

function updateIntensityBar(label) {
    const width = label === 'Forte' ? 100 : label === 'Média' ? 70 : label === 'Leve' ? 40 : 10;
    intensityBar.style.width = width + '%';
}

function chooseVibrationPattern(distance) {
    if (distance < 0.6) return [80, 40, 80, 40, 80];
    if (distance < 0.8) return [120, 80, 120, 80];
    if (distance < 1.0) return [220, 220];
    return [];
}

function triggerVibration(distance) {
    const pattern = chooseVibrationPattern(distance);
    if (!pattern.length) {
        if (navigator.vibrate) navigator.vibrate(0);
        return;
    }
    if (navigator.vibrate) navigator.vibrate(pattern);
}

function listenDeviceStatus() {
    if (!firebaseEnabled) return;
    const statusPath = 'estado_dispositivo';
    if (liveListener) {
        firebase.database().ref(statusPath).off('value', liveListener);
    }
    liveListener = snapshot => {
        const data = snapshot.val();
        if (!data) {
            setStatus('Aguardando hardware...', false);
            return;
        }
        setStatus('Hardware conectado', true);
        const distance = Number(data.ultima_distancia || data.distance || 0);
        const meters = distance > 20 ? distance / 100 : distance;
        distanceValue.textContent = meters > 0 ? formatDistance(meters) : '---';
        // prefer explicit vibration label from DB, otherwise compute
        const vibLabel = data.vibracao_atual || (meters < 0.6 ? 'Forte' : meters < 0.8 ? 'Média' : meters < 1.0 ? 'Leve' : 'Desligada');
        intensityValue.textContent = vibLabel;
        vibrationLabel.textContent = vibLabel;
        updateIntensityBar(vibLabel);
        // trigger vibration based on measured meters
        triggerVibration(meters);
    };
    firebase.database().ref(statusPath).on('value', liveListener, error => {
        console.error('Erro no listener Firebase:', error);
    });
}

function stopDeviceStatusListener() {
    if (!firebaseEnabled || !liveListener) return;
    firebase.database().ref('estado_dispositivo').off('value', liveListener);
    liveListener = null;
}

function connectToGlasses() {
    // keep connect button as manual fallback
    if (liveListener) return;
    setStatus('Conectando...', false);
    if (firebaseEnabled) {
        // ensure anonymous auth when available, then start listener
        if (firebase.auth) {
            firebase.auth().onAuthStateChanged(user => {
                if (user) listenDeviceStatus();
            });
            firebase.auth().signInAnonymously().catch(err => console.error('Falha auth anon:', err));
        } else {
            listenDeviceStatus();
        }
    }
}

function initialize() {
    setStatus('Desconectado', false);
    connectBtn.addEventListener('click', connectToGlasses);
    // Auto-start like dashboard: authenticate and listen
    if (firebaseEnabled) {
        if (firebase.auth) {
            firebase.auth().onAuthStateChanged(user => {
                if (user) {
                    console.log('Autenticado anonimamente', user.uid);
                    listenDeviceStatus();
                } else {
                    firebase.auth().signInAnonymously().catch(err => console.error('Falha auth anon:', err));
                }
            });
        } else {
            // no auth available, still attempt to listen
            console.warn('firebase.auth não está disponível');
            listenDeviceStatus();
        }
    } else {
        listenDeviceStatus();
    }
}

window.onload = initialize;

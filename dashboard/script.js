const statusLabel = document.getElementById('statusLabel');
const distanceValue = document.getElementById('distanceValue');
const intensityValue = document.getElementById('intensityValue');
const vibrationLabel = document.getElementById('vibrationLabel');
const intensityBar = document.getElementById('intensityBar');

const firebaseEnabled = typeof firebase !== 'undefined' && firebase.database;
const configPath = 'configuracoes/usuario_id';
const statusPath = 'estado_dispositivo';

function formatMeters(value) {
  return `${value.toFixed(2)}m`;
}

function setStatus(text, connected = false) {
  statusLabel.textContent = text;
  statusLabel.style.color = connected ? '#2e7d32' : '#555';
}

function updateIntensityBar(label) {
  const width = label === 'Forte' ? 100 : label === 'Média' ? 70 : label === 'Leve' ? 40 : 10;
  intensityBar.style.width = width + '%';
}

function listenDeviceStatus() {
  if (!firebaseEnabled) return;
  firebase.database().ref(statusPath).on('value', snapshot => {
    const data = snapshot.val();
    if (!data) {
      setStatus('Aguardando hardware...', false);
      return;
    }
    setStatus('Hardware conectado', true);
    const distance = Number(data.ultima_distancia || data.distance || 0);
    const meters = distance > 20 ? distance / 100 : distance;
    distanceValue.textContent = meters > 0 ? formatMeters(meters) : '---';
    intensityValue.textContent = data.vibracao_atual || '---';
    vibrationLabel.textContent = data.vibracao_atual || '---';
    updateIntensityBar(data.vibracao_atual);
  }, error => {
    console.error('Erro no listener do hardware:', error);
  });
}

function initialize() {
  setStatus('Desconectado', false);
  listenDeviceStatus();
}

window.onload = initialize;

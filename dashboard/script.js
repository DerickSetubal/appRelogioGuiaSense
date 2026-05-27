const statusLabel = document.getElementById('statusLabel');
const distanceValue = document.getElementById('distanceValue');
const intensityValue = document.getElementById('intensityValue');
const vibrationLabel = document.getElementById('vibrationLabel');
const intensityBar = document.getElementById('intensityBar');
const btnSave = document.getElementById('btnSave');
const feedbackText = document.getElementById('feedbackText');
const rangeInput = document.getElementById('rangeInput');
const rangeValue = document.getElementById('rangeValue');
const modeButtons = document.querySelectorAll('.mode');
const infoHelp = document.getElementById('infoHelp');

const firebaseEnabled = typeof firebase !== 'undefined' && firebase.database;
const configPath = 'configuracoes/usuario_id';
const statusPath = 'estado_dispositivo';

function formatMeters(value) {
  return `${value.toFixed(2)}m`;
}

function showFeedback(message) {
  feedbackText.textContent = message;
  feedbackText.style.opacity = '1';
  setTimeout(() => { feedbackText.style.opacity = '0'; }, 3000);
}

function setStatus(text, connected = false) {
  statusLabel.textContent = text;
  statusLabel.style.color = connected ? '#2e7d32' : '#555';
}

function updateIntensityBar(label) {
  const width = label === 'Forte' ? 100 : label === 'Média' ? 70 : label === 'Leve' ? 40 : 10;
  intensityBar.style.width = width + '%';
}

function updateInfoHelp(range) {
  const forte = (range * 0.4).toFixed(2);
  const media = (range * 0.7).toFixed(2);
  infoHelp.textContent =
    `📏 Alcance atual: ${range.toFixed(2)}m\n` +
    `• < ${forte}m → Vibração Forte\n` +
    `• ${forte}m - ${media}m → Vibração Média\n` +
    `• ${media}m - ${range.toFixed(2)}m → Vibração Leve`;
}

function saveConfig(range) {
  if (!firebaseEnabled) {
    showFeedback('Firebase não disponível. Não foi possível salvar.');
    return;
  }

  firebase.database().ref(configPath).set({
    alcance_maximo: range,
    timestamp: Date.now()
  })
  .then(() => showFeedback('✅ Configuração salva no banco de dados.'))
  .catch((error) => {
    console.error('Erro ao salvar config:', error);
    showFeedback('Erro ao salvar configuração.');
  });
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

function loadConfig() {
  if (!firebaseEnabled) return;
  firebase.database().ref(configPath).once('value').then(snapshot => {
    const data = snapshot.val();
    if (data && data.alcance_maximo) {
      const range = Number(data.alcance_maximo);
      rangeInput.value = Math.round((range - 0.5) * 100 / 1.5);
      rangeValue.textContent = formatMeters(range);
      updateInfoHelp(range);
    }
  });
}

function bindEvents() {
  btnSave.addEventListener('click', () => {
    const range = 0.5 + (Number(rangeInput.value) / 100) * 1.5;
    saveConfig(range);
    updateInfoHelp(range);
  });

  rangeInput.addEventListener('input', () => {
    const range = 0.5 + (Number(rangeInput.value) / 100) * 1.5;
    rangeValue.textContent = formatMeters(range);
    updateInfoHelp(range);
  });

  modeButtons.forEach(button => {
    button.addEventListener('click', () => {
      modeButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');
      const range = Number(button.dataset.value);
      rangeInput.value = Math.round((range - 0.5) * 100 / 1.5);
      rangeValue.textContent = formatMeters(range);
      updateInfoHelp(range);
      saveConfig(range);
    });
  });
}

function initialize() {
  setStatus('Desconectado', false);
  rangeValue.textContent = formatMeters(1.00);
  updateInfoHelp(1.00);
  bindEvents();
  loadConfig();
  listenDeviceStatus();
}

window.onload = initialize;

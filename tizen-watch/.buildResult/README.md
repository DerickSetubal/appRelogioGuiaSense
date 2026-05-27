# Guia Sense Watch - Tizen

Este é um projeto inicial de app Tizen Web para o Samsung Galaxy Watch (SM-R810).

## O que está incluído
- `config.xml`: manifesto Tizen para app wearables
- `index.html`: interface adaptada para relógio
- `css/style.css`: estilo circular e legível em watch
- `js/app.js`: lógica de conexão simulada, leitura de distância e configuração de alcance

## Como usar
1. Abra o Tizen Studio.
2. Importe a pasta `tizen-watch` como um projeto de aplicativo Web.
3. Conecte o Galaxy Watch e instale o app.

## Observações
- A conexão Bluetooth ainda precisa ser implementada com `tizen.bluetooth` na plataforma Tizen.
- O app agora aciona vibração tátil no relógio conforme a distância do obstáculo:
  - < 0,60 m → vibração forte e pulsante
  - 0,60 - 0,80 m → vibração média
  - 0,80 - 1,00 m → vibração leve
  - > 1,00 m → sem vibração
- A lógica de vibração usa `tizen.haptic` quando disponível e `navigator.vibrate` como fallback.

# GuiaSense Dashboard

Este dashboard usa o Firebase Realtime Database para enviar configurações e ler o estado do hardware em tempo real.

Como usar:
1. Abra `dashboard/index.html` no navegador.
2. Use os botões de modo rápido ou arraste o controle para ajustar o alcance.
3. Clique em `Salvar Configuração` para enviar o valor ao banco.
4. O hardware deve escrever em `estado_dispositivo/usuario_id` para que o dashboard mostre a distância e a intensidade ao vivo.

O hardware deve estar executando o firmware que sincroniza com o mesmo projeto Firebase (o arquivo de exemplo `sketch.ino` no projeto original).
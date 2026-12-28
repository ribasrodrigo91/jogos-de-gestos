#!/bin/bash
# Duplo clique para jogar. Feche esta janela quando terminar.
cd "$(dirname "$0")" || exit 1
URL="http://localhost:8137/"
abrir() { open -a "Google Chrome" "$URL" 2>/dev/null || open "$URL"; }
if curl -s "$URL" | grep -q "Estoura Bolhas"; then abrir; exit 0; fi
(sleep 1; abrir) &
echo "Jogo aberto em $URL (feche esta janela para encerrar)"
exec python3 -m http.server 8137 --bind 127.0.0.1 >/dev/null 2>&1

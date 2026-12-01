#!/usr/bin/env bash
# Sobe o simulador de campo e o controlador, roda o RT-001 e gera o relatório.
# Usado pelo GitHub Actions; também funciona no Linux, macOS ou Git Bash no Windows.
set -u
cd "$(dirname "$0")"
rm -f resultado_rt001.json

# espera uma porta TCP local aceitar conexão (até 60 s)
espera_porta() {
  for _ in $(seq 1 60); do
    (echo > "/dev/tcp/127.0.0.1/$1") 2>/dev/null && return 0
    sleep 1
  done
  echo "porta $1 não abriu"; return 1
}

npx node-red -s settings_sim.js > sim.log 2>&1 &
SIM=$!
CTRL=""
trap 'kill $SIM $CTRL 2>/dev/null' EXIT

espera_porta 1880 && espera_porta 5020    # editor e Modbus do simulador de campo

node controlador.js > controlador.log 2>&1 &
CTRL=$!
espera_porta 5021                         # Modbus do controlador
sleep 2

node roteiro.js
node relatorio.js resultado_rt001.json ../site

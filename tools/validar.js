#!/usr/bin/env node
/* Confere o data/dados.json antes de publicar. Uso: node tools/validar.js */
const fs = require('fs');
const path = require('path');
const Placar = require('../js/core.js');

const raiz = path.join(__dirname, '..');
const erros = [];
const avisos = [];

function ler(arquivo) {
  try {
    return JSON.parse(fs.readFileSync(path.join(raiz, arquivo), 'utf8'));
  } catch (e) {
    console.error('ERRO em ' + arquivo + ': ' + e.message);
    process.exit(1);
  }
}

const catalogo = ler('data/atividades.json');
const dados = ler('data/dados.json');

/* campos obrigatórios por tipo (um dos campos de cada grupo) */
const OBRIGATORIOS = {
  frequencia: [['presenciais', 'online']],
  testemunho: [['participante']],
  servico: [],
  resgate: [['jovem']],
  orm: [['participantes']],
  templo: [['participantes']],
  recepcao: [['participantes'], ['data']],
  referencia: [['jovem']],
  batismo: [['jovem']],
  forca_jovens: [['participantes']]
};

const ids = new Set();
const catIds = new Set(catalogo.atividades.map((a) => a.id));
for (const def of Object.values(Placar.TIPOS)) if (!catIds.has(def.cat)) erros.push('atividades.json: falta a atividade "' + def.cat + '"');

if (!Array.isArray(dados.equipes) || !dados.equipes.length) erros.push('dados.json: "equipes" está vazio.');

for (const eq of dados.equipes || []) {
  const onde = 'Equipe "' + (eq.nome || eq.id || '?') + '"';
  if (!eq.id || !/^[a-z0-9-]+$/.test(eq.id)) erros.push(onde + ': "id" precisa ter só letras minúsculas, números e hífen.');
  if (ids.has(eq.id)) erros.push(onde + ': "id" repetido.');
  ids.add(eq.id);
  if (!eq.nome) erros.push(onde + ': falta "nome".');
  if (eq.cor && !/^#[0-9a-fA-F]{6}$/.test(eq.cor)) erros.push(onde + ': "cor" precisa ser no formato #RRGGBB.');
  if (!Array.isArray(eq.participantes) || !eq.participantes.length) erros.push(onde + ': "participantes" está vazio.');

  const membros = Placar.montarMembros(eq);
  const nomes = membros.map((m) => m.nome);
  const capitaes = membros.filter((m) => m.capitao).length;
  if (capitaes !== 1) erros.push(onde + ': precisa ter exatamente 1 capitão (tem ' + capitaes + '). Use {"nome": "...", "capitao": true}.');
  if (!eq.responsavel) avisos.push(onde + ': falta o "responsavel".');
  if (new Set(nomes).size !== nomes.length) erros.push(onde + ': há nomes repetidos nos participantes.');

  for (const [mes, eventos] of Object.entries(eq.meses || {})) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) { erros.push(onde + ': mês "' + mes + '" deve ser AAAA-MM.'); continue; }
    if (!Array.isArray(eventos)) { erros.push(onde + ' / ' + mes + ': precisa ser uma lista.'); continue; }
    eventos.forEach((ev, i) => {
      const local = onde + ' / ' + mes + ' / registro ' + (i + 1) + ' (' + ev.tipo + ')';
      if (!Placar.TIPOS[ev.tipo]) { erros.push(local + ': tipo desconhecido. Use: ' + Object.keys(Placar.TIPOS).join(', ') + '.'); return; }
      for (const grupo of OBRIGATORIOS[ev.tipo]) {
        if (!grupo.some((c) => ev[c] != null)) erros.push(local + ': falta o campo "' + grupo.join('" ou "') + '".');
      }
      if (ev.data) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(ev.data) || isNaN(Date.parse(ev.data))) erros.push(local + ': "data" deve ser AAAA-MM-DD.');
        else if (ev.data.slice(0, 7) !== mes) erros.push(local + ': a data ' + ev.data + ' não pertence a ' + mes + '.');
      }
      const ref = ev.data || mes + '-31';
      const ativos = Placar.membrosAtivos(membros, ref);
      for (const campo of Placar.TIPOS[ev.tipo].nomes) {
        for (const n of Placar.nomesDe(ev, campo)) {
          if (!ativos.includes(n)) erros.push(local + ': "' + n + '" não é membro da equipe nessa data (confira a grafia).');
        }
      }
    });
  }
}

const motor = Placar.criarMotor(catalogo);
const res = motor.calcular(dados);
res.avisos.forEach((a) => avisos.push(a));

if (avisos.length) { console.log('Avisos:'); avisos.forEach((a) => console.log('  - ' + a)); }
if (erros.length) {
  console.error('\n' + erros.length + ' problema(s) encontrado(s):');
  erros.forEach((e) => console.error('  - ' + e));
  process.exit(1);
}

console.log('dados.json válido: ' + res.equipes.length + ' equipes, meses com dados: ' + res.meses.join(', ') + '\n');
for (const mes of res.meses.slice(0, 3)) {
  console.log(Placar.nomeMes(mes));
  Placar.ranking(res, mes).forEach((l) => console.log('  ' + l.posicao + 'º ' + l.equipe.nome.padEnd(10) + String(l.total).padStart(5) + ' pts (acumulado ' + l.acumulado + ')'));
}

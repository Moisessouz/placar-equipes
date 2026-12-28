#!/usr/bin/env node
/* Testes das regras de pontuação. Uso: node tools/testar.js */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Placar = require('../js/core.js');

const catalogo = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'atividades.json'), 'utf8'));
const motor = Placar.criarMotor(catalogo);

const quatro = ['A', 'B', 'C', 'D'];
const oito = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const pts = (ev, ativos) => motor.pontuarEvento(ev, ativos || quatro).pontos;
let n = 0;
const t = (nome, fn) => { fn(); n++; console.log('  ok  ' + nome); };

console.log('Regras de pontuação');

t('frequência: 50 presencial + 25 online', () => {
  assert.strictEqual(pts({ tipo: 'frequencia', presenciais: ['A', 'B'], online: ['C'] }), 125);
});
t('frequência: bônus de 50 com 100% presencial', () => {
  assert.strictEqual(pts({ tipo: 'frequencia', presenciais: quatro }), 250);
});
t('frequência: um online impede o bônus', () => {
  assert.strictEqual(pts({ tipo: 'frequencia', presenciais: ['A', 'B', 'C'], online: ['D'] }), 175);
});
t('frequência: nome repetido conta uma vez', () => {
  assert.strictEqual(pts({ tipo: 'frequencia', presenciais: ['A', 'A'], online: ['A'] }), 50);
});
t('testemunho/discurso: 15', () => assert.strictEqual(pts({ tipo: 'testemunho', participante: 'A' }), 15));
t('projeto de serviço: 35', () => assert.strictEqual(pts({ tipo: 'servico' }), 35));
t('resgate: 40', () => assert.strictEqual(pts({ tipo: 'resgate', jovem: 'Z' }), 40));
t('ORM: 15 por membro', () => assert.strictEqual(pts({ tipo: 'orm', participantes: ['A', 'B', 'C'] }), 45));
t('templo: 40 por visita', () => assert.strictEqual(pts({ tipo: 'templo', participantes: ['A', 'B'] }), 80));
t('Força dos Jovens: 25 por membro', () => assert.strictEqual(pts({ tipo: 'forca_jovens', participantes: quatro }), 100));
t('referência: 45', () => assert.strictEqual(pts({ tipo: 'referencia', jovem: 'Z' }), 45));
t('referência com batismo: 45 + 30', () => assert.strictEqual(pts({ tipo: 'referencia', jovem: 'Z', batizado: true }), 75));
t('batismo avulso: 30', () => assert.strictEqual(pts({ tipo: 'batismo', jovem: 'Z' }), 30));

t('recepção: 100% = 100', () => assert.strictEqual(pts({ tipo: 'recepcao', participantes: quatro }), 100));
t('recepção: 25% = 25', () => assert.strictEqual(pts({ tipo: 'recepcao', participantes: ['A'] }), 25));
t('recepção: 50% = 50', () => assert.strictEqual(pts({ tipo: 'recepcao', participantes: ['A', 'B'] }), 50));
t('recepção: 75% = 75', () => assert.strictEqual(pts({ tipo: 'recepcao', participantes: ['A', 'B', 'C'] }), 75));
t('recepção: 0% = 0', () => assert.strictEqual(pts({ tipo: 'recepcao', participantes: [] }), 0));
t('recepção: 2 de 8 (25%) = 25', () => assert.strictEqual(pts({ tipo: 'recepcao', participantes: ['A', 'B'] }, oito), 25));
t('recepção: 3 de 8 (37,5%) = 50', () => assert.strictEqual(pts({ tipo: 'recepcao', participantes: ['A', 'B', 'C'] }, oito), 50));
t('recepção: 7 de 8 (87,5%) = 75', () => assert.strictEqual(pts({ tipo: 'recepcao', participantes: oito.slice(0, 7) }, oito), 75));

t('tipo desconhecido gera erro', () => assert.ok(motor.pontuarEvento({ tipo: 'xyz' }, quatro).erro));

console.log('Equipes, resgate e ranking');

const dados = {
  equipes: [
    { id: 'x', nome: 'X', participantes: ['A', 'B'], meses: {
      '2026-11': [
        { tipo: 'frequencia', data: '2026-11-01', presenciais: ['A', 'B'] },
        { tipo: 'resgate', data: '2026-11-08', jovem: 'C' },
        { tipo: 'frequencia', data: '2026-11-15', presenciais: ['A', 'B'] },
        { tipo: 'frequencia', data: '2026-11-22', presenciais: ['A', 'B', 'C'] }
      ],
      '2026-12': [{ tipo: 'orm', data: '2026-12-12', participantes: ['A'] }]
    } },
    { id: 'y', nome: 'Y', participantes: ['D'], meses: { '2026-11': [{ tipo: 'frequencia', data: '2026-11-01', presenciais: ['D'] }] } },
    { id: 'z', nome: 'Z', participantes: ['E'], meses: { '2026-11': [{ tipo: 'frequencia', data: '2026-11-01', presenciais: ['E'] }] } }
  ]
};
const res = motor.calcular(dados);

t('resgatado entra na equipe só a partir da data do resgate', () => {
  const x = res.equipes[0].meses['2026-11'];
  // 01/11: A,B presenciais (equipe de 2) = 100 + 50; resgate = 40;
  // 15/11: equipe agora tem 3 e C faltou, sem bônus = 100; 22/11: 3 presentes = 150 + 50
  assert.strictEqual(x.total, 150 + 40 + 100 + 200);
});
t('meses com dados ficam em ordem decrescente', () => assert.deepStrictEqual(res.meses, ['2026-12', '2026-11']));
t('ranking: ordena e empata pontos iguais', () => {
  const r = Placar.ranking(res, '2026-11');
  assert.strictEqual(r[0].equipe.id, 'x');
  assert.strictEqual(r[1].posicao, 2);
  assert.strictEqual(r[2].posicao, 2);
  assert.strictEqual(r[1].faltaParaLider, r[0].total - r[1].total);
});
t('ranking: acumulado soma meses até o escolhido', () => {
  const r = Placar.ranking(res, '2026-12');
  const x = r.find((l) => l.equipe.id === 'x');
  assert.strictEqual(x.total, 15);
  assert.strictEqual(x.acumulado, 490 + 15);
});
t('mês padrão: mês atual se tiver dados', () => assert.strictEqual(Placar.mesPadrao(res.meses, '2026-11').mes, '2026-11'));
t('mês padrão: usa o mais recente e avisa', () => {
  const p = Placar.mesPadrao(res.meses, '2027-01');
  assert.strictEqual(p.mes, '2026-12');
  assert.ok(p.aviso);
});

console.log('Virada de ano');

const dados2 = {
  equipes: [
    { id: 'x', nome: 'X', participantes: ['A'], meses: {
      '2026-11': [{ tipo: 'orm', data: '2026-11-14', participantes: ['A'] }],
      '2026-12': [{ tipo: 'orm', data: '2026-12-12', participantes: ['A'] }],
      '2027-01': [{ tipo: 'orm', data: '2027-01-16', participantes: ['A'] }]
    } }
  ]
};
const res2 = motor.calcular(dados2);

t('anos com dados, do mais recente para o mais antigo', () => assert.deepStrictEqual(Placar.anos(res2.meses), ['2027', '2026']));
t('acumulado soma só dentro do ano (dez/2026 = nov + dez)', () => assert.strictEqual(Placar.ranking(res2, '2026-12')[0].acumulado, 30));
t('acumulado reinicia em janeiro (jan/2027 = só janeiro)', () => assert.strictEqual(Placar.ranking(res2, '2027-01')[0].acumulado, 15));
t('mês atual em outro ano abre o mês mais recente', () => assert.strictEqual(Placar.mesPadrao(res2.meses, '2027-01').mes, '2027-01'));

console.log('Capitão e responsável');
t('capitão e responsável chegam ao resultado', () => {
  const r = motor.calcular({ equipes: [{ id: 'k', nome: 'K', responsavel: 'Fulana', participantes: [{ nome: 'A', capitao: true }, 'B'], meses: { '2026-12': [] } }] });
  assert.strictEqual(r.equipes[0].responsavel, 'Fulana');
  assert.deepStrictEqual(r.equipes[0].membros.map((m) => m.capitao), [true, false]);
});
t('mês declarado vazio aparece nos filtros', () => {
  const r = motor.calcular({ equipes: [{ id: 'k', nome: 'K', participantes: ['A'], meses: { '2026-12': [] } }] });
  assert.deepStrictEqual(r.meses, ['2026-12']);
});

console.log('\n' + n + ' testes passaram.');

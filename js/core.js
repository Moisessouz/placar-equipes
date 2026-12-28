/* core.js: regras de pontuação e ranking.
   Não depende do navegador: roda no site e também em Node (tools/). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Placar = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

  /* tipo do evento no dados.json -> atividade em atividades.json
     e campos que contêm nomes de participantes */
  const TIPOS = {
    frequencia:   { cat: 'frequencia',   nomes: ['presenciais', 'online'] },
    testemunho:   { cat: 'testemunho',   nomes: ['participante'] },
    servico:      { cat: 'servico',      nomes: [] },
    resgate:      { cat: 'resgate',      nomes: [] },
    orm:          { cat: 'orm',          nomes: ['participantes'] },
    templo:       { cat: 'templo',       nomes: ['participantes'] },
    recepcao:     { cat: 'recepcao',     nomes: ['participantes'] },
    referencia:   { cat: 'referencia',   nomes: [] },
    batismo:      { cat: 'referencia',   nomes: [] },
    forca_jovens: { cat: 'forca_jovens', nomes: ['participantes'] }
  };

  const nomeMes = (ym) => { const [a, m] = ym.split('-'); return MESES[Number(m) - 1] + ' ' + a; };
  const nomeMesCurto = (ym) => MESES[Number(ym.split('-')[1]) - 1].slice(0, 3);
  const soMes = (ym) => MESES[Number(ym.split('-')[1]) - 1];
  const anos = (meses) => Array.from(new Set(meses.map((m) => m.slice(0, 4)))).sort().reverse();
  const formatarData = (d) => { if (!d) return ''; const p = d.split('-'); return p[2] + '/' + p[1]; };
  const mesAtual = (hoje) => { const d = hoje || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  const unicos = (a) => Array.from(new Set(a));
  const nomesDe = (ev, campo) => {
    const v = ev[campo];
    if (v == null) return [];
    return (Array.isArray(v) ? v : [v]).map((s) => String(s).trim()).filter(Boolean);
  };

  /* Lista de membros da equipe. Jovens resgatados entram na equipe
     na data do resgate, mesmo que não estejam em "participantes". */
  function montarMembros(eq) {
    const lista = (eq.participantes || []).map((p) =>
      typeof p === 'string' ? { nome: p.trim(), desde: null, capitao: false }
        : { nome: String(p.nome).trim(), desde: p.desde || null, capitao: !!p.capitao });
    for (const mes of Object.keys(eq.meses || {}).sort()) {
      for (const ev of eq.meses[mes] || []) {
        if (ev.tipo !== 'resgate' || !ev.jovem) continue;
        const quando = ev.data || mes + '-01';
        const ja = lista.find((m) => m.nome === ev.jovem);
        if (ja) { if (!ja.desde) ja.desde = quando; ja.resgatado = true; }
        else lista.push({ nome: ev.jovem, desde: quando, resgatado: true });
      }
    }
    return lista;
  }

  const membrosAtivos = (membros, ref) => membros.filter((m) => !m.desde || m.desde <= ref).map((m) => m.nome);

  function criarMotor(catalogo) {
    const porId = {};
    const V = {};
    for (const a of catalogo.atividades) {
      porId[a.id] = a;
      V[a.id] = {};
      for (const i of (a.pontuacao || []).concat(a.bonus || [])) V[a.id][i.chave] = Number(i.pontos) || 0;
    }

    function pontuarEvento(ev, ativos) {
      const def = TIPOS[ev.tipo];
      if (!def) return { erro: 'tipo desconhecido "' + ev.tipo + '"' };
      const cat = porId[def.cat];
      if (!cat) return { erro: 'atividade "' + def.cat + '" não existe em atividades.json' };
      const v = V[def.cat];
      const partes = [];
      const add = (rotulo, pontos) => { if (pontos) partes.push({ rotulo, pontos }); };
      let detalhe = '';
      let titulo = cat.nome;

      switch (ev.tipo) {
        case 'frequencia': {
          const pres = unicos(nomesDe(ev, 'presenciais'));
          const onl = unicos(nomesDe(ev, 'online')).filter((n) => !pres.includes(n));
          add(pres.length + ' presencial', pres.length * v.presencial);
          add(onl.length + ' online', onl.length * v.online);
          if (ativos.length && ativos.every((n) => pres.includes(n))) add('Bônus: equipe toda presencial', v.grupo100);
          detalhe = pres.length + ' presencial, ' + onl.length + ' online';
          break;
        }
        case 'testemunho': {
          const q = Number(ev.quantidade) || 1;
          add('Testemunho ou discurso', q * v.testemunho);
          detalhe = nomesDe(ev, 'participante').join(', ');
          break;
        }
        case 'servico':
          add('Projeto de serviço', v.projeto);
          detalhe = ev.descricao || '';
          break;
        case 'resgate':
          add('Jovem resgatado', v.jovem);
          detalhe = ev.jovem ? ev.jovem + ' entrou na equipe' : '';
          break;
        case 'orm': {
          const p = unicos(nomesDe(ev, 'participantes'));
          add(p.length + ' participantes', p.length * v.membro);
          detalhe = p.length + ' participantes';
          break;
        }
        case 'templo': {
          const p = nomesDe(ev, 'participantes');
          add(p.length + (p.length === 1 ? ' visita' : ' visitas'), p.length * v.visita);
          detalhe = p.join(', ');
          break;
        }
        case 'recepcao': {
          const p = unicos(nomesDe(ev, 'participantes')).filter((n) => ativos.includes(n));
          const total = ativos.length;
          const pct = total ? (p.length / total) * 100 : 0;
          let pts = 0;
          if (p.length > 0 && total) {
            if (p.length >= total) pts = v.completo;
            else if (pct <= 25) pts = v.ate25;
            else if (pct <= 50) pts = v.ate50;
            else pts = v.ate99;
          }
          add(p.length >= total && total ? 'Equipe completa' : Math.round(pct) + '% da equipe', pts);
          detalhe = p.length + ' de ' + total + ' presentes (' + Math.round(pct) + '%)';
          break;
        }
        case 'referencia':
          add('Referência', v.referencia);
          if (ev.batizado) add('Bônus de batismo', v.batismo);
          detalhe = (ev.jovem || '') + (ev.batizado ? ' foi batizado(a)' : '');
          break;
        case 'batismo':
          titulo = 'Batismo';
          add('Bônus de batismo', v.batismo);
          detalhe = ev.jovem ? ev.jovem + ' foi batizado(a)' : '';
          break;
        case 'forca_jovens': {
          const p = unicos(nomesDe(ev, 'participantes'));
          add(p.length + ' membros', p.length * v.membro);
          detalhe = p.length + ' membros cumpriram a meta';
          break;
        }
      }
      const pontos = partes.reduce((s, p) => s + p.pontos, 0);
      return { tipo: def.cat, tipoEvento: ev.tipo, titulo, icone: cat.icone, data: ev.data || null, pontos, partes, detalhe };
    }

    function resumirMes(eq, membros, mes, eventos, avisos) {
      const itens = [];
      const porTipo = {};
      const participacoes = {};
      let total = 0;
      for (const ev of eventos) {
        const ref = ev.data || mes + '-31';
        const r = pontuarEvento(ev, membrosAtivos(membros, ref));
        if (r.erro) { avisos.push(eq.nome + ' / ' + mes + ': ' + r.erro); continue; }
        itens.push(r);
        total += r.pontos;
        porTipo[r.tipo] = (porTipo[r.tipo] || 0) + r.pontos;
        for (const campo of TIPOS[ev.tipo].nomes) {
          for (const n of unicos(nomesDe(ev, campo))) participacoes[n] = (participacoes[n] || 0) + 1;
        }
      }
      itens.sort((a, b) => (b.data || '').localeCompare(a.data || ''));
      return { total, porTipo, eventos: itens, participacoes };
    }

    function calcular(dados) {
      const avisos = [];
      const mesesSet = new Set();
      const equipes = (dados.equipes || []).map((eq) => {
        const membros = montarMembros(eq);
        const meses = {};
        for (const mes of Object.keys(eq.meses || {})) {
          if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) { avisos.push(eq.nome + ': mês inválido "' + mes + '"'); continue; }
          const lista = Array.isArray(eq.meses[mes]) ? eq.meses[mes] : [];
          mesesSet.add(mes);
          meses[mes] = resumirMes(eq, membros, mes, lista, avisos);
        }
        return { id: eq.id, nome: eq.nome, cor: eq.cor || '#2F5BFF', emoji: eq.emoji || '⭐', responsavel: eq.responsavel || '', membros, meses };
      });
      return { equipes, meses: Array.from(mesesSet).sort().reverse(), avisos, atualizadoEm: dados.atualizadoEm || null };
    }

    return { calcular, pontuarEvento, catalogo: porId, valores: V };
  }

  /* Ranking de um mês. Empate em pontos = mesma posição. */
  function ranking(res, mes) {
    const linhas = res.equipes.map((e) => {
      const m = e.meses[mes] || null;
      let acumulado = 0;
      // a pontuação reinicia a cada ano: soma só de janeiro até o mês escolhido, no mesmo ano
      for (const k of Object.keys(e.meses)) if (k <= mes && k.slice(0, 4) === mes.slice(0, 4)) acumulado += e.meses[k].total;
      return { equipe: e, total: m ? m.total : 0, acumulado, resumo: m };
    });
    linhas.sort((a, b) => b.total - a.total || b.acumulado - a.acumulado || a.equipe.nome.localeCompare(b.equipe.nome, 'pt-BR'));
    const lider = linhas.length ? linhas[0].total : 0;
    linhas.forEach((l, i) => {
      l.posicao = i > 0 && l.total === linhas[i - 1].total ? linhas[i - 1].posicao : i + 1;
      l.faltaParaLider = lider - l.total;
    });
    return linhas;
  }

  /* Mês aberto por padrão: o mês atual, se já tiver dados; senão o mais recente. */
  function mesPadrao(meses, hoje) {
    const atual = hoje || mesAtual();
    if (!meses.length) return { mes: null, aviso: null };
    if (meses.includes(atual)) return { mes: atual, aviso: null };
    const recente = meses[0];
    return { mes: recente, aviso: atual > recente ? 'Ainda não há registros de ' + nomeMes(atual) + '. Mostrando ' + nomeMes(recente) + '.' : null };
  }

  return { TIPOS, criarMotor, ranking, mesPadrao, nomeMes, nomeMesCurto, soMes, anos, formatarData, mesAtual, nomesDe, montarMembros, membrosAtivos };
});

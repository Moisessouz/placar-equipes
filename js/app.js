/* app.js: menu, carregamento dos dados e as quatro páginas. */
(function () {
  'use strict';

  const P = window.Placar;
  const pagina = document.body.dataset.page;
  const main = document.getElementById('main');
  const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pl = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
  const dataCompleta = (d) => (d ? d.split('-').reverse().join('/') : '');

  const PAGINAS = [
    { id: 'home', href: 'index.html', ic: '🏠', txt: 'Home' },
    { id: 'status', href: 'status.html', ic: '📊', txt: 'Status das Equipes' },
    { id: 'ranking', href: 'ranking.html', ic: '🏆', txt: 'Ranking Geral' },
    { id: 'atividades', href: 'atividades.html', ic: '📋', txt: 'Lista de Atividades' }
  ];

  /* ---------- menu lateral ---------- */
  function montarMenu() {
    const side = document.getElementById('sidebar');
    const links = PAGINAS.map((p) =>
      '<a href="' + p.href + '"' + (p.id === pagina ? ' aria-current="page"' : '') + '><span class="ic" aria-hidden="true">' + p.ic + '</span>' + p.txt + '</a>').join('');
    side.innerHTML =
      '<a class="marca" href="index.html"><span class="marca-selo" aria-hidden="true">🏆</span>' +
      '<span class="marca-nome"><span data-marca-nome>Gincana ORM</span><span class="marca-ala" data-marca-ala>Ala Cecília</span></span></a>' +
      '<nav class="nav" aria-label="Páginas do site">' + links + '</nav>' +
      '<p class="lado-rodape" data-atualizado></p>';

    const atual = PAGINAS.find((p) => p.id === pagina) || PAGINAS[0];
    document.getElementById('topbar').innerHTML =
      '<button type="button" id="btn-menu" aria-label="Abrir menu" aria-expanded="false" aria-controls="sidebar">' +
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>' +
      '<span class="tt">' + atual.txt + '</span>';

    const btn = document.getElementById('btn-menu');
    const overlay = document.getElementById('overlay');
    const pequeno = window.matchMedia('(max-width: 900px)');

    const sincronizar = () => { side.inert = pequeno.matches && !document.body.classList.contains('menu-aberto'); };
    const abrir = (sim) => {
      document.body.classList.toggle('menu-aberto', sim);
      btn.setAttribute('aria-expanded', String(sim));
      btn.setAttribute('aria-label', sim ? 'Fechar menu' : 'Abrir menu');
      sincronizar();
      if (sim) side.querySelector('.nav a').focus(); else if (pequeno.matches) btn.focus();
    };
    btn.addEventListener('click', () => abrir(!document.body.classList.contains('menu-aberto')));
    overlay.addEventListener('click', () => abrir(false));
    side.addEventListener('click', (e) => { if (e.target.closest('.nav a') && document.body.classList.contains('menu-aberto')) abrir(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-aberto')) abrir(false); });
    const aoMudar = () => { if (!pequeno.matches) document.body.classList.remove('menu-aberto'); sincronizar(); };
    if (pequeno.addEventListener) pequeno.addEventListener('change', aoMudar); else pequeno.addListener(aoMudar);
    sincronizar();
  }

  function atualizarMarca(gincana, res) {
    document.querySelectorAll('[data-marca-nome]').forEach((e) => { e.textContent = gincana.nome || 'Gincana ORM'; });
    document.querySelectorAll('[data-marca-ala]').forEach((e) => { e.textContent = gincana.ala || ''; });
    const txt = res.atualizadoEm ? 'Atualizado em ' + dataCompleta(res.atualizadoEm) : '';
    document.querySelectorAll('[data-atualizado]').forEach((e) => { e.textContent = txt; });
    document.getElementById('rodape').textContent = txt;
    const atual = PAGINAS.find((p) => p.id === pagina);
    document.title = (atual && pagina !== 'home' ? atual.txt + ' - ' : '') + (gincana.nome || 'Gincana ORM');
  }

  /* ---------- peças reutilizáveis ---------- */
  function digitos(n, cls) {
    const s = String(n);
    return '<span class="digitos" role="img" aria-label="' + n + ' pontos" data-n="' + n + '">' +
      s.split('').map((c) => '<span class="dg' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + c + '</span>').join('') + '</span>';
  }

  /* Os dígitos giram até o valor final, como um placar. */
  function animar(raiz) {
    if (reduz) return;
    raiz.querySelectorAll('.digitos[data-n]').forEach((el) => {
      const alvo = Number(el.dataset.n);
      if (!alvo) return;
      const tam = String(alvo).length;
      const celulas = el.querySelectorAll('.dg');
      const t0 = performance.now();
      const dur = 900;
      const quadro = (agora) => {
        const k = Math.min(1, (agora - t0) / dur);
        const txt = String(Math.round(alvo * (1 - Math.pow(1 - k, 3)))).padStart(tam, '0');
        celulas.forEach((c, i) => { c.textContent = txt[i]; });
        if (k < 1) requestAnimationFrame(quadro);
      };
      requestAnimationFrame(quadro);
    });
  }

  function titulo(h1, texto) {
    return '<header class="pag-titulo"><h1>' + h1 + '</h1>' + (texto ? '<p>' + texto + '</p>' : '') + '</header>';
  }

  function vazio(h, texto) {
    return '<div class="vazio"><h2>' + h + '</h2><p>' + texto + '</p></div>';
  }

  function selecionar(id, rotulo, opcoes, valor) {
    return '<label class="campo"><span>' + rotulo + '</span><select id="' + id + '">' +
      opcoes.map((o) => '<option value="' + esc(o[0]) + '"' + (o[0] === valor ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') +
      '</select></label>';
  }

  function gravarParams(obj) {
    try {
      const p = new URLSearchParams(location.search);
      Object.keys(obj).forEach((k) => { if (obj[k]) p.set(k, obj[k]); else p.delete(k); });
      const q = p.toString();
      history.replaceState(null, '', location.pathname + (q ? '?' + q : ''));
    } catch (e) { /* abrindo direto do arquivo: ignora */ }
  }

  /* Filtros de ano (só aparece com mais de um ano de dados) e mês.
     Trocar o ano abre o mês mais recente daquele ano. */
  function montarPeriodo(res, el, mesInicial, aoMudar) {
    let mes = mesInicial;
    const desenhar = (focoAno) => {
      const anos = P.anos(res.meses);
      const ano = mes.slice(0, 4);
      const meses = res.meses.filter((k) => k.slice(0, 4) === ano);
      el.innerHTML =
        (anos.length > 1 ? selecionar('f-ano', 'Ano', anos.map((a) => [a, a]), ano) : '') +
        selecionar('f-mes', 'Mês', meses.map((k) => [k, anos.length > 1 ? P.soMes(k) : P.nomeMes(k)]), mes);
      const selAno = el.querySelector('#f-ano');
      const selMes = el.querySelector('#f-mes');
      if (selAno) {
        selAno.addEventListener('change', () => {
          mes = res.meses.find((k) => k.slice(0, 4) === selAno.value);
          desenhar(true);
          aoMudar(mes);
        });
        if (focoAno) selAno.focus();
      }
      selMes.addEventListener('change', () => { mes = selMes.value; aoMudar(mes); });
    };
    desenhar(false);
  }

  const semDados = () => titulo('Placar', '') + vazio('Ainda não há pontos registrados', 'Assim que os primeiros registros forem adicionados ao arquivo data/dados.json, o placar aparece aqui.');

  /* ---------- Home ---------- */
  function paginaHome(ctx) {
    const { res, gincana } = ctx;
    const { mes, aviso } = P.mesPadrao(res.meses);
    let placar = '';
    if (mes) {
      const rk = P.ranking(res, mes);
      placar =
        (aviso ? '<p class="aviso">' + esc(aviso) + '</p>' : '') +
        '<section class="placar" aria-labelledby="placar-h"><div class="placar-topo"><h2 id="placar-h">Placar de ' + esc(P.nomeMes(mes)) + '</h2>' +
        '<a href="ranking.html">Ver ranking completo</a></div><ol class="placar-lista">' +
        rk.slice(0, 5).map((l) =>
          '<li class="placar-linha" style="--cor:' + esc(l.equipe.cor) + '"><span class="placar-pos">' + l.posicao + '</span>' +
          '<span class="placar-eq"><span class="camisa" aria-hidden="true"></span><span class="tx">' + esc(l.equipe.emoji) + ' ' + esc(l.equipe.nome) + '</span></span>' +
          '<span class="placar-pts">' + digitos(l.total) + '</span></li>').join('') +
        '</ol></section>';
    }
    main.innerHTML =
      '<section class="hero"><h1>' + esc(gincana.nome || 'Gincana ORM') + '</h1>' +
      '<p>Acompanhe os pontos das equipes da ' + esc(gincana.ala || 'ala') + ', semana a semana.</p>' + (res.meses.length ? placar : semDados()) + '</section>' +
      '<nav class="blocos" aria-label="Principais páginas">' +
      '<a class="bloco largo" style="--cor:#ffd23f" href="ranking.html"><span class="em" aria-hidden="true">🏆</span><span><h3>Ranking Geral</h3><p>Quem lidera o mês e como foram os meses anteriores.</p></span></a>' +
      '<a class="bloco" style="--cor:#7be0ad" href="status.html"><span class="em" aria-hidden="true">📊</span><span><h3>Status das Equipes</h3><p>Pontos, participantes e atividades de cada equipe.</p></span></a>' +
      '<a class="bloco" style="--cor:#ff9a8c" href="atividades.html"><span class="em" aria-hidden="true">📋</span><span><h3>Lista de Atividades</h3><p>Quanto vale cada meta, com os bônus.</p></span></a>' +
      '</nav>';
    animar(main);
  }

  /* ---------- Status das Equipes ---------- */
  function gradeEquipes(res, mes) {
    const rk = P.ranking(res, mes);
    const max = Math.max(1, rk[0] ? rk[0].total : 1);
    return '<div class="grade-eq">' + rk.map((l) => {
      const e = l.equipe;
      const ativos = P.membrosAtivos(e.membros, mes + '-31').length;
      const regs = l.resumo ? l.resumo.eventos.length : 0;
      return '<button type="button" class="card-eq" data-eq="' + esc(e.id) + '" style="--cor:' + esc(e.cor) + '" aria-label="Ver ' + esc(e.nome) + '">' +
        '<span class="topo"><h3>' + esc(e.nome) + '</h3><span class="em" aria-hidden="true">' + esc(e.emoji) + '</span></span>' +
        '<span><span class="selo-pos' + (l.posicao === 1 ? ' p1' : '') + '">' + l.posicao + 'º lugar</span></span>' +
        '<span class="pts">' + digitos(l.total) + '</span>' +
        '<span class="barra" aria-hidden="true"><i style="--w:' + Math.round((l.total / max) * 100) + '%"></i></span>' +
        '<span class="meta">' + pl(ativos, 'membro', 'membros') + ', ' + pl(regs, 'registro', 'registros') + ' no mês</span></button>';
    }).join('') + '</div>';
  }

  function perfilEquipe(res, motor, cat, eqId, mes) {
    const e = res.equipes.find((x) => x.id === eqId);
    const rk = P.ranking(res, mes);
    const l = rk.find((x) => x.equipe.id === eqId);
    const m = e.meses[mes];
    const cor = 'style="--cor:' + esc(e.cor) + '"';
    const voltar = '<button type="button" class="voltar" data-voltar>Ver todas as equipes</button>';

    let falta = 'Líder do mês';
    if (l.total === 0) falta = 'Sem pontos neste mês';
    else if (l.faltaParaLider > 0) falta = 'A ' + pl(l.faltaParaLider, 'ponto', 'pontos') + ' do líder';

    const topo =
      '<section class="perfil" ' + cor + '><div><h2><span class="em" aria-hidden="true">' + esc(e.emoji) + '</span>' + esc(e.nome) + '</h2>' +
      (e.responsavel ? '<p class="resp">Responsável: <strong>' + esc(e.responsavel) + '</strong></p>' : '') +
      '<div class="linha"><span class="selo-pos' + (l.posicao === 1 ? ' p1' : '') + '">' + l.posicao + 'º lugar</span><span>' + esc(falta) + '</span></div></div>' +
      '<div class="pts-grande">' + digitos(l.total) + '<small>pontos em ' + esc(P.nomeMes(mes)) + '</small></div></section>';

    const membros = e.membros.filter((x) => !x.desde || x.desde.slice(0, 7) <= mes);
    const listaMembros = membros.map((x) => {
      const n = (m && m.participacoes[x.nome]) || 0;
      const cap = x.capitao ? ' <span class="cap" title="Capitão">C</span>' : '';
      const novo = x.resgatado && x.desde && x.desde.slice(0, 7) === mes ? ' <span class="novo">Novo na equipe</span>' : '';
      return '<li class="membro" ' + cor + '><span class="av" aria-hidden="true">' + esc(x.nome.charAt(0).toUpperCase()) + '</span><span>' + esc(x.nome) + cap + novo +
        ' <small>' + pl(n, 'participação', 'participações') + '</small></span></li>';
    }).join('');

    if (!m || !m.eventos.length) {
      return voltar + topo +
        '<section class="secao"><h3>Participantes</h3><ul class="membros">' + listaMembros + '</ul></section>' +
        vazio('Nenhum registro em ' + esc(P.nomeMes(mes)), esc(e.nome) + ' ainda não tem atividades registradas neste mês.');
    }

    const atvs = cat.atividades;
    const maxAtv = Math.max(1, ...atvs.map((a) => m.porTipo[a.id] || 0));
    const barras = atvs.map((a) => {
      const v = m.porTipo[a.id] || 0;
      return '<div class="atv-barra' + (v ? '' : ' zero') + '"><span class="ic" aria-hidden="true">' + esc(a.icone) + '</span><span class="rot">' + esc(a.nome) + '</span>' +
        '<span class="barra" aria-hidden="true"><i style="--w:' + Math.round((v / maxAtv) * 100) + '%;--cor:' + esc(a.cor) + '"></i></span><span class="val">' + v + '</span></div>';
    }).join('');

    const ordem = res.meses.filter((k) => k.slice(0, 4) === mes.slice(0, 4)).reverse();
    const totais = ordem.map((k) => (e.meses[k] ? e.meses[k].total : 0));
    const maxHist = Math.max(1, ...totais);
    const historico = ordem.map((k, i) =>
      '<div class="hist-col' + (k === mes ? ' atual' : '') + '" ' + cor + '><span class="v">' + totais[i] + '</span>' +
      '<span class="b" style="--h:' + Math.round((totais[i] / maxHist) * 100) + '"></span><span class="m">' + esc(P.nomeMesCurto(k)) + '</span></div>').join('');

    const eventos = m.eventos.map((ev) =>
      '<li class="evento"><span class="dt">' + esc(ev.data ? P.formatarData(ev.data) : 'mês') + '</span><span class="ic" aria-hidden="true">' + esc(ev.icone) + '</span>' +
      '<span><span class="tt">' + esc(ev.titulo) + '</span><br><span class="dd">' + esc(ev.detalhe) + '</span></span>' +
      '<span class="pt' + (ev.pontos ? '' : ' zero') + '">+' + ev.pontos + '</span></li>').join('');

    return voltar + topo +
      '<section class="secao"><h3>Participantes</h3><ul class="membros">' + listaMembros + '</ul></section>' +
      '<section class="secao"><h3>Pontos por atividade</h3><div class="atv-barras">' + barras + '</div></section>' +
      '<section class="secao"><h3>Mês a mês em ' + mes.slice(0, 4) + '</h3><div class="historico" role="img" aria-label="Pontos de ' + esc(e.nome) + ' em cada mês">' + historico + '</div></section>' +
      '<section class="secao"><h3>Atividades registradas</h3><ul class="eventos">' + eventos + '</ul></section>';
  }

  function paginaStatus(ctx) {
    const { res, motor, cat } = ctx;
    if (!res.meses.length) { main.innerHTML = semDados(); return; }
    const params = new URLSearchParams(location.search);
    let eq = params.get('equipe') || 'todas';
    if (eq !== 'todas' && !res.equipes.some((e) => e.id === eq)) eq = 'todas';
    let mes = params.get('mes');
    if (!res.meses.includes(mes)) mes = P.mesPadrao(res.meses).mes;

    main.innerHTML =
      titulo('Status das Equipes', 'Escolha uma equipe e o mês para ver pontos, participantes e atividades.') +
      '<div class="filtros">' +
      selecionar('f-equipe', 'Equipe', [['todas', 'Todas as equipes']].concat(res.equipes.map((e) => [e.id, e.emoji + ' ' + e.nome])), eq) +
      '<span class="periodo" id="periodo"></span>' +
      '</div><div id="resultado" aria-live="polite"></div>';

    const alvo = document.getElementById('resultado');
    const selEq = document.getElementById('f-equipe');
    const desenhar = () => {
      alvo.innerHTML = eq === 'todas' ? gradeEquipes(res, mes) : perfilEquipe(res, motor, cat, eq, mes);
      gravarParams({ equipe: eq === 'todas' ? '' : eq, mes });
      animar(alvo);
    };
    montarPeriodo(res, document.getElementById('periodo'), mes, (novo) => { mes = novo; desenhar(); });
    selEq.addEventListener('change', () => { eq = selEq.value; desenhar(); });
    alvo.addEventListener('click', (ev) => {
      const card = ev.target.closest('[data-eq]');
      if (card) { eq = card.dataset.eq; selEq.value = eq; desenhar(); window.scrollTo({ top: 0, behavior: reduz ? 'auto' : 'smooth' }); return; }
      if (ev.target.closest('[data-voltar]')) { eq = 'todas'; selEq.value = 'todas'; desenhar(); }
    });
    desenhar();
  }

  /* ---------- Ranking Geral ---------- */
  function listaRanking(res, mes) {
    const rk = P.ranking(res, mes);
    const max = Math.max(1, rk[0] ? rk[0].total : 1);
    const top = rk.slice(0, 3);
    const colunas = 'style="grid-template-columns:repeat(' + top.length + ',1fr)"';
    const podio = top.length
      ? '<div class="podio" ' + colunas + '>' + top.map((l, i) =>
        '<div class="podio-item p' + (i + 1) + '" style="--cor:' + esc(l.equipe.cor) + '"><span class="em" aria-hidden="true">' + esc(l.equipe.emoji) + '</span>' +
        '<span class="nm">' + esc(l.equipe.nome) + '</span><span class="pts">' + digitos(l.total) + '</span>' +
        '<span class="degrau" aria-label="' + l.posicao + 'º lugar">' + l.posicao + 'º</span></div>').join('') + '</div>'
      : '';
    const linhas = rk.map((l) => {
      let sub = 'Líder do mês';
      if (l.total === 0) sub = 'Sem pontos neste mês';
      else if (l.faltaParaLider > 0) sub = 'A ' + pl(l.faltaParaLider, 'ponto', 'pontos') + ' do líder';
      return '<li class="linha-rank" style="--cor:' + esc(l.equipe.cor) + '"><span class="pos">' + l.posicao + '</span>' +
        '<span class="quem"><span class="nome"><span aria-hidden="true">' + esc(l.equipe.emoji) + '</span>' +
        '<a href="status.html?equipe=' + encodeURIComponent(l.equipe.id) + '&amp;mes=' + mes + '">' + esc(l.equipe.nome) + '</a></span>' +
        '<span class="barra" aria-hidden="true"><i style="--w:' + Math.round((l.total / max) * 100) + '%"></i></span><span class="sub">' + esc(sub) + '</span></span>' +
        '<span class="total">' + digitos(l.total) + '<small>' + l.acumulado + ' pts acumulados em ' + mes.slice(0, 4) + '</small></span></li>';
    }).join('');
    return podio + '<h2 class="sr-only">Classificação completa</h2><ol class="lista-rank">' + linhas + '</ol>';
  }

  function paginaRanking(ctx) {
    const { res } = ctx;
    if (!res.meses.length) { main.innerHTML = semDados(); return; }
    const params = new URLSearchParams(location.search);
    const padrao = P.mesPadrao(res.meses);
    let mes = params.get('mes');
    if (!res.meses.includes(mes)) mes = padrao.mes;
    const aviso = mes === padrao.mes && padrao.aviso ? '<p class="aviso">' + esc(padrao.aviso) + '</p>' : '';

    main.innerHTML =
      titulo('Ranking Geral', 'Pontos de cada equipe no mês escolhido, com o total acumulado no ano até ele.') +
      '<div class="filtros" id="periodo"></div><div id="resultado" aria-live="polite"></div>';

    const alvo = document.getElementById('resultado');
    const desenhar = () => {
      alvo.innerHTML = (mes === padrao.mes ? aviso : '') + listaRanking(res, mes);
      gravarParams({ mes });
      animar(alvo);
    };
    montarPeriodo(res, document.getElementById('periodo'), mes, (novo) => { mes = novo; desenhar(); });
    desenhar();
  }

  /* ---------- Lista de Atividades ---------- */
  function paginaAtividades(ctx) {
    const { cat } = ctx;
    const cartoes = cat.atividades.map((a) => {
      const regulares = (a.pontuacao || []).map((i) =>
        '<li><span class="r">' + esc(i.rotulo) + '<small>' + esc(i.unidade) + '</small></span><span class="n">' + i.pontos + '<small>pts</small></span></li>').join('');
      const bonus = (a.bonus || []).map((i) =>
        '<li class="bonus"><span class="r">' + esc(i.rotulo) + '<small>' + esc(i.unidade) + '</small></span><span class="n">+' + i.pontos + '<small>pts</small></span></li>').join('');
      return '<article class="atv" style="--cor:' + esc(a.cor) + '"><div class="atv-topo"><span class="em" aria-hidden="true">' + esc(a.icone) + '</span><h2>' + esc(a.nome).replace(/\//g, '/<wbr>') + '</h2></div>' +
        '<div class="atv-corpo"><p>' + esc(a.descricao) + '</p><ul class="pontos">' + regulares + bonus + '</ul>' +
        (a.observacao ? '<p class="nota">' + esc(a.observacao) + '</p>' : '') + '</div></article>';
    }).join('');
    main.innerHTML = titulo('Lista de Atividades', 'Quanto vale cada meta. Os pontos são calculados a partir dos registros da semana.') + '<div class="atv-grade">' + cartoes + '</div>';
  }

  /* ---------- início ---------- */
  function mostrarErro(e) {
    main.innerHTML = '<div class="erro" role="alert"><h2>Não foi possível carregar os dados</h2>' +
      '<p>Confira se os arquivos data/dados.json e data/atividades.json existem e estão no formato correto. ' +
      'Para testar no computador, abra o site por um servidor local (por exemplo, python3 -m http.server) e não direto pelo arquivo.</p>' +
      '<p><small>' + esc(e && e.message) + '</small></p></div>';
  }

  async function carregar(url) {
    const r = await fetch(url + '?v=' + Math.floor(Date.now() / 600000));
    if (!r.ok) throw new Error(url + ': erro ' + r.status);
    try { return await r.json(); } catch (e) { throw new Error(url + ' não é um JSON válido (' + e.message + ')'); }
  }

  montarMenu();
  Promise.all([carregar('data/atividades.json'), carregar('data/dados.json')]).then((r) => {
    const cat = r[0];
    const dados = r[1];
    const motor = P.criarMotor(cat);
    const res = motor.calcular(dados);
    const gincana = dados.gincana || {};
    if (res.avisos.length) console.warn('Avisos nos dados:\n' + res.avisos.join('\n'));
    atualizarMarca(gincana, res);
    const ctx = { res, motor, cat, gincana };
    ({ home: paginaHome, status: paginaStatus, ranking: paginaRanking, atividades: paginaAtividades }[pagina] || paginaHome)(ctx);
    main.focus({ preventScroll: true });
  }).catch(mostrarErro);
})();

const KEY_LANCAMENTOS = 'dw1_financas_lancamentos_v1';
const KEY_LIMITES = 'dw1_financas_limites_v1';
const KEY_TEMA = 'dw1_financas_tema_v1';
const CATEGORIAS = ['Alimentação', 'Moradia', 'Transporte', 'Saúde', 'Lazer', 'Salário', 'Outros'];

let lancamentos = carregarListaStorage();
let limitesMes = carregarLimitesStorage();
let tema = localStorage.getItem(KEY_TEMA) || 'claro';
let cotacaoUsd = null;
let acaoPendente = null;

function carregarListaStorage() {
  try {
    const dados = JSON.parse(localStorage.getItem(KEY_LANCAMENTOS));
    return Array.isArray(dados) ? dados : [];
  } catch {
    return [];
  }
}

function carregarLimitesStorage() {
  try {
    const dados = JSON.parse(localStorage.getItem(KEY_LIMITES));
    if (dados && typeof dados === 'object') return dados;
  } catch {}
  return { padrao: 2500 };
}

const btnTema = document.querySelector('#btn-tema');
const inputMes = document.querySelector('#mes-referencia');
const form = document.querySelector('#form-lancamento');
const secaoForm = document.querySelector('#secao-form');
const campoId = document.querySelector('#id-lancamento');
const campoTipo = document.querySelector('#tipo');
const campoDescricao = document.querySelector('#descricao');
const campoValor = document.querySelector('#valor');
const campoCategoria = document.querySelector('#categoria');
const campoData = document.querySelector('#data');

const tituloForm = document.querySelector('#titulo-form');
const badgeModo = document.querySelector('#badge-modo');
const btnSalvar = document.querySelector('#btn-salvar');
const btnCancelar = document.querySelector('#btn-cancelar');
const btnLimparMes = document.querySelector('#btn-limpar-mes');
const btnEditarLimite = document.querySelector('#btn-editar-limite');
const btnAtualizarCotacao = document.querySelector('#btn-atualizar-cotacao');
const btnTopo = document.querySelector('#btn-topo');

const buscaInput = document.querySelector('#busca');
const filtroTipo = document.querySelector('#filtro-tipo');
const filtroCategoria = document.querySelector('#filtro-categoria');
const ordenacaoSelect = document.querySelector('#ordenacao');
const corpoTabela = document.querySelector('#corpo-tabela');

const saldoAtualEl = document.querySelector('#saldo-atual');
const saldoInfoEl = document.querySelector('#saldo-info');
const totalEntradasEl = document.querySelector('#total-entradas');
const totalSaidasEl = document.querySelector('#total-saidas');
const usdEntradasEl = document.querySelector('#usd-entradas');
const usdSaidasEl = document.querySelector('#usd-saidas');

const limiteValorEl = document.querySelector('#limite-valor');
const barraLimiteEl = document.querySelector('#barra-limite');
const limitePercentualEl = document.querySelector('#limite-percentual');
const limiteRestanteEl = document.querySelector('#limite-restante');

const resumoCategoriasEl = document.querySelector('#resumo-categorias');
const labelMesCatEl = document.querySelector('#label-mes-cat');
const labelMesListaEl = document.querySelector('#label-mes-lista');
const cotacaoUsdEl = document.querySelector('#cotacao-usd');
const statusStorageEl = document.querySelector('#status-storage');

const modalLimite = document.querySelector('#modal-limite');
const formLimite = document.querySelector('#form-limite');
const inputNovoLimite = document.querySelector('#input-novo-limite');
const btnFecharLimite = document.querySelector('#btn-fechar-limite');

const modalConfirmar = document.querySelector('#modal-confirmar');
const confirmarTitulo = document.querySelector('#confirmar-titulo');
const confirmarTexto = document.querySelector('#confirmar-texto');
const btnCancelarExclusao = document.querySelector('#btn-cancelar-exclusao');
const btnConfirmarExclusao = document.querySelector('#btn-confirmar-exclusao');

function trocarTema(novoTema) {
  tema = novoTema === 'escuro' ? 'escuro' : 'claro';
  if (tema === 'escuro') {
    document.body.setAttribute('data-tema', 'escuro');
    btnTema.textContent = 'Tema claro';
    btnTema.setAttribute('aria-pressed', 'true');
  } else {
    document.body.removeAttribute('data-tema');
    btnTema.textContent = 'Tema escuro';
    btnTema.setAttribute('aria-pressed', 'false');
  }
  localStorage.setItem(KEY_TEMA, tema);
}

btnTema.addEventListener('click', () => {
  trocarTema(tema === 'escuro' ? 'claro' : 'escuro');
});

function mesAtual() {
  return new Date().toISOString().slice(0, 7);
}

function mesSelecionado() {
  return inputMes.value || mesAtual();
}

function pegarLimite(mes) {
  return Number(limitesMes[mes] || limitesMes.padrao || 2500);
}

function nomeMes(ym) {
  const [ano, mes] = ym.split('-');
  return new Date(Number(ano), Number(mes) - 1, 1).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric'
  });
}

function acertarDataPadrao() {
  const mes = mesSelecionado();
  const hoje = new Date().toISOString().split('T')[0];
  campoData.value = hoje.startsWith(mes) ? hoje : `${mes}-01`;
}

function salvar() {
  localStorage.setItem(KEY_LANCAMENTOS, JSON.stringify(lancamentos));
  localStorage.setItem(KEY_LIMITES, JSON.stringify(limitesMes));
  const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  statusStorageEl.textContent = `Sincronizado às ${hora}`;
}

function brl(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function dataFormatada(iso) {
  if (!iso || !iso.includes('-')) return iso || '-';
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

function pedirConfirmacao(titulo, texto, aoConfirmar) {
  confirmarTitulo.textContent = titulo;
  confirmarTexto.textContent = texto;
  acaoPendente = aoConfirmar;
  modalConfirmar.showModal();
}

btnCancelarExclusao.addEventListener('click', () => {
  acaoPendente = null;
  modalConfirmar.close();
});

btnConfirmarExclusao.addEventListener('click', () => {
  if (acaoPendente) acaoPendente();
  acaoPendente = null;
  modalConfirmar.close();
});

btnEditarLimite.addEventListener('click', () => {
  inputNovoLimite.value = pegarLimite(mesSelecionado());
  modalLimite.showModal();
  inputNovoLimite.select();
});

btnFecharLimite.addEventListener('click', () => modalLimite.close());

formLimite.addEventListener('submit', e => {
  e.preventDefault();
  const valor = Number(inputNovoLimite.value);
  if (Number.isNaN(valor) || valor <= 0) return;

  const mes = mesSelecionado();
  limitesMes[mes] = valor;
  limitesMes.padrao = valor;
  salvar();
  atualizarResumo();
  modalLimite.close();
});

async function atualizarCotacao() {
  cotacaoUsdEl.textContent = 'Buscando...';
  try {
    const res = await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL');
    if (!res.ok) throw new Error();
    const data = await res.json();
    const bid = Number(data?.USDBRL?.bid);
    if (!bid || Number.isNaN(bid)) throw new Error();

    cotacaoUsd = bid;
    cotacaoUsdEl.textContent = brl(cotacaoUsd);
    atualizarResumo();
  } catch {
    cotacaoUsdEl.textContent = 'Indisponível';
    usdEntradasEl.textContent = 'Sem cotação no momento';
    usdSaidasEl.textContent = 'Sem cotação no momento';
  }
}

function itensDoMes() {
  const mes = mesSelecionado();
  return lancamentos.filter(item => item.data && item.data.startsWith(mes));
}

function atualizarResumo() {
  const mes = mesSelecionado();
  const listaMes = itensDoMes();
  const limite = pegarLimite(mes);

  const entradas = listaMes
    .filter(item => item.tipo === 'entrada')
    .reduce((soma, item) => soma + item.valor, 0);

  const saidas = listaMes
    .filter(item => item.tipo === 'saida')
    .reduce((soma, item) => soma + item.valor, 0);

  const saldo = entradas - saidas;

  saldoAtualEl.textContent = brl(saldo);
  saldoAtualEl.classList.toggle('negativo', saldo < 0);
  saldoAtualEl.classList.toggle('positivo', saldo > 0);
  saldoInfoEl.textContent = `${listaMes.length} ${listaMes.length === 1 ? 'lançamento' : 'lançamentos'} em ${nomeMes(mes)}`;

  totalEntradasEl.textContent = brl(entradas);
  totalSaidasEl.textContent = brl(saidas);

  if (cotacaoUsd) {
    usdEntradasEl.textContent = `US$ ${(entradas / cotacaoUsd).toFixed(2)}`;
    usdSaidasEl.textContent = `US$ ${(saidas / cotacaoUsd).toFixed(2)}`;
  }

  const pctBarra = Math.min((saidas / limite) * 100, 100);
  const pctReal = ((saidas / limite) * 100).toFixed(0);
  const restante = limite - saidas;

  limiteValorEl.textContent = brl(limite);
  barraLimiteEl.style.width = `${pctBarra}%`;
  barraLimiteEl.classList.remove('alerta', 'estourado');
  limiteRestanteEl.classList.remove('estourado');
  limitePercentualEl.textContent = `${pctReal}% utilizado`;

  if (restante < 0) {
    barraLimiteEl.classList.add('estourado');
    limiteRestanteEl.classList.add('estourado');
    limiteRestanteEl.textContent = `Excedeu ${brl(Math.abs(restante))}`;
  } else {
    if (pctBarra >= 80) barraLimiteEl.classList.add('alerta');
    limiteRestanteEl.textContent = `Faltam ${brl(restante)}`;
  }
}

function atualizarCategorias() {
  const mes = mesSelecionado();
  const listaMes = itensDoMes();
  labelMesCatEl.textContent = nomeMes(mes);

  const porCategoria = listaMes
    .filter(item => item.tipo === 'saida')
    .reduce((acc, item) => {
      acc[item.categoria] = (acc[item.categoria] || 0) + item.valor;
      return acc;
    }, {});

  resumoCategoriasEl.innerHTML = '';

  CATEGORIAS.forEach(cat => {
    if (cat === 'Salário') return;
    const card = document.createElement('div');
    card.className = 'cat-card';
    card.innerHTML = `<span>${cat}</span><strong>${brl(porCategoria[cat] || 0)}</strong>`;
    resumoCategoriasEl.appendChild(card);
  });
}

function filtrarEOrdenar() {
  const termo = buscaInput.value.trim().toLowerCase();
  const tipo = filtroTipo.value;
  const cat = filtroCategoria.value;
  const ordem = ordenacaoSelect.value;

  const filtrados = itensDoMes().filter(item => {
    const bateBusca = !termo || item.descricao.toLowerCase().includes(termo);
    const bateTipo = tipo === 'todos' || item.tipo === tipo;
    const bateCat = cat === 'Todas' || item.categoria === cat;
    return bateBusca && bateTipo && bateCat;
  });

  return [...filtrados].sort((a, b) => {
    if (ordem === 'data-desc') return b.data.localeCompare(a.data) || b.id - a.id;
    if (ordem === 'data-asc') return a.data.localeCompare(b.data) || a.id - b.id;
    if (ordem === 'valor-desc') return b.valor - a.valor;
    if (ordem === 'valor-asc') return a.valor - b.valor;
    return 0;
  });
}

function renderizarTabela() {
  labelMesListaEl.textContent = nomeMes(mesSelecionado());
  const lista = filtrarEOrdenar();
  corpoTabela.innerHTML = '';

  if (!lista.length) {
    corpoTabela.innerHTML = '<tr><td colspan="6" class="vazio">Nenhum lançamento encontrado neste período.</td></tr>';
    return;
  }

  lista.forEach(item => {
    const tr = document.createElement('tr');
    const entrada = item.tipo === 'entrada';

    tr.innerHTML = `
      <td>${dataFormatada(item.data)}</td>
      <td>${item.descricao}</td>
      <td><span class="pill pill-cat">${item.categoria}</span></td>
      <td><span class="pill ${entrada ? 'pill-entrada' : 'pill-saida'}">${entrada ? 'Entrada' : 'Saída'}</span></td>
      <td class="${entrada ? 'positivo' : 'negativo'}"><strong>${entrada ? '+' : '-'} ${brl(item.valor)}</strong></td>
      <td>
        <button type="button" class="btn-acao btn-editar" onclick="editarLancamento(${item.id})">Editar</button>
        <button type="button" class="btn-acao btn-excluir" onclick="excluirLancamento(${item.id})">Excluir</button>
      </td>
    `;

    corpoTabela.appendChild(tr);
  });
}

function renderizarTudo() {
  atualizarResumo();
  atualizarCategorias();
  renderizarTabela();
}

form.addEventListener('submit', e => {
  e.preventDefault();

  const tipo = campoTipo.value;
  const descricao = campoDescricao.value.trim();
  const valor = Number(campoValor.value);
  const categoria = campoCategoria.value;
  const data = campoData.value;

  if (!descricao || Number.isNaN(valor) || valor <= 0 || !categoria || !data) return;

  const dados = { tipo, descricao, valor, categoria, data };

  if (campoId.value) {
    const idEditado = Number(campoId.value);
    lancamentos = lancamentos.map(item => (item.id === idEditado ? { id: idEditado, ...dados } : item));
    resetarForm();
  } else {
    lancamentos.push({ id: Date.now(), ...dados });
    form.reset();
    acertarDataPadrao();
  }

  inputMes.value = data.slice(0, 7);
  salvar();
  renderizarTudo();
});

function editarLancamento(id) {
  const item = lancamentos.find(reg => reg.id === id);
  if (!item) return;

  campoId.value = item.id;
  campoTipo.value = item.tipo;
  campoDescricao.value = item.descricao;
  campoValor.value = item.valor;
  campoCategoria.value = item.categoria;
  campoData.value = item.data;

  tituloForm.textContent = 'Editar lançamento';
  badgeModo.textContent = 'Edição';
  btnSalvar.textContent = 'Atualizar lançamento';
  btnCancelar.classList.remove('escondido');
  secaoForm.classList.add('editando');
  campoDescricao.focus();
}

function resetarForm() {
  form.reset();
  campoId.value = '';
  tituloForm.textContent = 'Novo lançamento';
  badgeModo.textContent = 'Criação';
  btnSalvar.textContent = 'Salvar lançamento';
  btnCancelar.classList.add('escondido');
  secaoForm.classList.remove('editando');
  acertarDataPadrao();
}

function excluirLancamento(id) {
  const item = lancamentos.find(reg => reg.id === id);
  if (!item) return;

  pedirConfirmacao(
    'Excluir lançamento',
    `Deseja remover "${item.descricao}" (${brl(item.valor)})?`,
    () => {
      lancamentos = lancamentos.filter(reg => reg.id !== id);
      if (Number(campoId.value) === id) resetarForm();
      salvar();
      renderizarTudo();
    }
  );
}

btnLimparMes.addEventListener('click', () => {
  const mes = mesSelecionado();
  const doMes = itensDoMes();
  if (!doMes.length) return;

  pedirConfirmacao(
    'Limpar lançamentos do mês',
    `Deseja apagar todos os ${doMes.length} lançamentos de ${nomeMes(mes)}? Os outros meses continuam salvos.`,
    () => {
      lancamentos = lancamentos.filter(item => !item.data.startsWith(mes));
      resetarForm();
      salvar();
      renderizarTudo();
    }
  );
});

btnTopo.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

inputMes.addEventListener('change', () => {
  if (!campoId.value) acertarDataPadrao();
  renderizarTudo();
});

btnCancelar.addEventListener('click', resetarForm);
btnAtualizarCotacao.addEventListener('click', atualizarCotacao);

[buscaInput, filtroTipo, filtroCategoria, ordenacaoSelect].forEach(el => {
  el.addEventListener('input', renderizarTabela);
  el.addEventListener('change', renderizarTabela);
});

trocarTema(tema);
inputMes.value = mesAtual();
acertarDataPadrao();
renderizarTudo();
atualizarCotacao();
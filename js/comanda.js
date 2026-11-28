const STORAGE_KEY = "quiosque_praia_estado_v2";

const MESAS_PADRAO = Array.from({ length: 12 }, (_, i) => {
  const num = String(i + 1).padStart(2, "0");
  return `Mesa ${num}`;
});

const CARDAPIO_INICIAL = [
  { id: "beb-1", categoria: "Bebidas", nome: "Água Mineral (500ml)", preco: 6.0, disponivel: true },
  { id: "beb-2", categoria: "Bebidas", nome: "Água de Coco Gelada", preco: 10.0, disponivel: true },
  { id: "beb-3", categoria: "Bebidas", nome: "Refrigerante Lata", preco: 7.0, disponivel: true },
  { id: "beb-4", categoria: "Bebidas", nome: "Cerveja 600ml", preco: 16.0, disponivel: true },
  { id: "coq-1", categoria: "Coquetéis", nome: "Caipirinha de Limão", preco: 22.0, disponivel: true },
  { id: "coq-2", categoria: "Coquetéis", nome: "Caipirinha de Morango", preco: 25.0, disponivel: true },
  { id: "coq-3", categoria: "Coquetéis", nome: "Drink Tropical (Sem Álcool)", preco: 19.0, disponivel: true },
  { id: "por-1", categoria: "Porções", nome: "Batata Frita Crocante", preco: 34.0, disponivel: true },
  { id: "por-2", categoria: "Porções", nome: "Isca de Peixe", preco: 54.0, disponivel: true },
  { id: "por-3", categoria: "Porções", nome: "Camarão ao Alho e Óleo", preco: 68.0, disponivel: true },
  { id: "lan-1", categoria: "Lanches", nome: "X-Burguer da Praia", preco: 28.0, disponivel: true },
  { id: "lan-2", categoria: "Lanches", nome: "Beirute Frango com Catupiry", preco: 32.0, disponivel: true }
];

const COLABORADORES_INICIAIS = [
  { id: "col-1", nome: "Balcão / Caixa", funcao: "Atendimento Geral", ativo: true }
];

function horaAtual() {
  const agora = new Date();
  return agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function estadoInicial() {
  const comandas = {};
  MESAS_PADRAO.forEach((mesa) => {
    comandas[mesa] = [];
  });

  return {
    identidade: {
      nome: "Quiosque Beira Mar",
      logoUrl: "",
      praiaUrl: ""
    },
    mesaAtual: "Mesa 01",
    categoriaAtiva: "Todas",
    modoQuiosque: false,
    cardapio: [...CARDAPIO_INICIAL],
    colaboradores: [...COLABORADORES_INICIAIS],
    carrinhoQR: [],
    comandas
  };
}

function carregarEstado() {
  try {
    const salvo = localStorage.getItem(STORAGE_KEY);
    if (!salvo) return estadoInicial();
    const parsed = JSON.parse(salvo);
    const base = estadoInicial();
    return {
      ...base,
      ...parsed,
      identidade: { ...base.identidade, ...(parsed.identidade || {}) },
      cardapio: Array.isArray(parsed.cardapio) && parsed.cardapio.length ? parsed.cardapio : base.cardapio,
      colaboradores:
        Array.isArray(parsed.colaboradores) && parsed.colaboradores.length
          ? parsed.colaboradores
          : base.colaboradores,
      comandas: { ...base.comandas, ...(parsed.comandas || {}) }
    };
  } catch {
    return estadoInicial();
  }
}

let estado = carregarEstado();

function salvarEstado() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
}

const el = {
  logoBox: document.getElementById("logo-quiosque-box"),
  tituloQuiosque: document.getElementById("nome-quiosque-titulo"),
  seletorMesa: document.getElementById("seletor-mesa"),
  btnAlternarModo: document.getElementById("btn-alternar-modo"),
  visaoCliente: document.getElementById("visao-cliente"),
  visaoQuiosque: document.getElementById("visao-quiosque"),
  barraCategorias: document.getElementById("barra-categorias"),
  listaCardapio: document.getElementById("lista-cardapio"),
  carrinhoCliente: document.getElementById("carrinho-cliente"),
  btnEnviarPedidoQR: document.getElementById("btn-enviar-pedido-qr"),
  comandaClienteLista: document.getElementById("comanda-cliente-lista"),
  comandaClienteTotal: document.getElementById("comanda-cliente-total"),
  inputNomeQuiosque: document.getElementById("input-nome-quiosque"),
  inputUrlLogo: document.getElementById("input-url-logo"),
  inputUrlPraia: document.getElementById("input-url-praia"),
  btnSalvarIdentidade: document.getElementById("btn-salvar-identidade"),
  boxQrCentral: document.getElementById("box-qr-central"),
  formNovoItem: document.getElementById("form-novo-item"),
  inputNomeItem: document.getElementById("input-nome-item"),
  selectCatItem: document.getElementById("select-cat-item"),
  inputPrecoItem: document.getElementById("input-preco-item"),
  listaGestaoCardapio: document.getElementById("lista-gestao-cardapio"),
  formNovoColaborador: document.getElementById("form-novo-colaborador"),
  inputNomeColaborador: document.getElementById("input-nome-colaborador"),
  inputFuncaoColaborador: document.getElementById("input-funcao-colaborador"),
  listaColaboradores: document.getElementById("lista-colaboradores"),
  formLancamentoFisico: document.getElementById("form-lancamento-fisico"),
  selectItemFisico: document.getElementById("select-item-fisico"),
  inputQtdFisico: document.getElementById("input-qtd-fisico"),
  selectColaboradorFisico: document.getElementById("select-colaborador-fisico"),
  comandaQuiosqueLista: document.getElementById("comanda-quiosque-lista"),
  comandaQuiosqueTotal: document.getElementById("comanda-quiosque-total")
};

function garantirBotaoFecharMesa() {
  if (!el.comandaQuiosqueTotal) return;
  let btnFechar = document.getElementById("btn-fechar-comanda-mesa");
  if (!btnFechar) {
    btnFechar = document.createElement("button");
    btnFechar.type = "button";
    btnFechar.id = "btn-fechar-comanda-mesa";
    btnFechar.className = "btn btn-principal btn-cheio";
    btnFechar.style.marginTop = "12px";
    btnFechar.textContent = "Fechar e Limpar Comanda da Mesa";

    const blocoTotalQuiosque = el.comandaQuiosqueTotal.closest(".total-comanda");
    if (blocoTotalQuiosque && blocoTotalQuiosque.parentNode) {
      blocoTotalQuiosque.insertAdjacentElement("afterend", btnFechar);
    }
  }
  return btnFechar;
}

function aplicarIdentidade() {
  const { nome, logoUrl, praiaUrl } = estado.identidade;
  el.tituloQuiosque.textContent = nome || "Quiosque Beira Mar";

  if (logoUrl && logoUrl.trim()) {
    el.logoBox.innerHTML = `<img src="${logoUrl.trim()}" alt="Logo do quiosque" />`;
  } else {
    const iniciais =
      (nome || "QB")
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0] || "")
        .join("")
        .toUpperCase() || "QB";
    el.logoBox.innerHTML = `<span>${iniciais}</span>`;
  }

  if (praiaUrl && praiaUrl.trim()) {
    document.body.style.setProperty("--foto-praia", `url("${praiaUrl.trim()}")`);
  } else {
    document.body.style.removeProperty("--foto-praia");
  }

  el.inputNomeQuiosque.value = nome || "";
  el.inputUrlLogo.value = logoUrl || "";
  el.inputUrlPraia.value = praiaUrl || "";

  const urlAtual = encodeURIComponent(window.location.href);
  const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${urlAtual}`;
  el.boxQrCentral.innerHTML = `
    <p style="font-weight:700;margin-bottom:8px;">QR Code Central do Quiosque</p>
    <img src="${qrImg}" alt="QR Code Central" width="160" height="160" />
    <p class="dica-transparencia" style="margin-top:6px;">Aponte a câmera para abrir o cardápio e a comanda.</p>
  `;
}

function renderizarMesas() {
  el.seletorMesa.innerHTML = MESAS_PADRAO.map(
    (m) => `<option value="${m}" ${m === estado.mesaAtual ? "selected" : ""}>${m}</option>`
  ).join("");
}

function renderizarCategorias() {
  const botoes = el.barraCategorias.querySelectorAll(".cat-btn");
  botoes.forEach((btn) => {
    btn.classList.toggle("ativa", btn.dataset.cat === estado.categoriaAtiva);
  });
}

function renderizarCardapioCliente() {
  const itensFiltrados = estado.cardapio.filter((item) => {
    if (!item.disponivel) return false;
    return estado.categoriaAtiva === "Todas" || item.categoria === estado.categoriaAtiva;
  });

  if (!itensFiltrados.length) {
    el.listaCardapio.innerHTML = `<p class="dica-transparencia">Nenhum item disponível nesta categoria no momento.</p>`;
    return;
  }

  el.listaCardapio.innerHTML = itensFiltrados
    .map(
      (item) => `
      <article class="item-cardapio">
        <div>
          <span class="item-cat">${item.categoria}</span>
          <h3 class="item-nome">${item.nome}</h3>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="item-preco">${formatarMoeda(item.preco)}</span>
          <button type="button" class="btn btn-principal btn-sm" data-add-id="${item.id}">
            + Pedir
          </button>
        </div>
      </article>
    `
    )
    .join("");
}

function renderizarGestaoCardapio() {
  el.listaGestaoCardapio.innerHTML = estado.cardapio
    .map(
      (item) => `
      <div class="linha-comanda">
        <div>
          <strong>${item.nome}</strong>
          <div class="dica-transparencia" style="margin:0;">
            ${item.categoria} • ${formatarMoeda(item.preco)} • ${item.disponivel ? "Ativo" : "Pausado"}
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" data-edit-preco="${item.id}">Preço</button>
          <button type="button" class="btn btn-sm ${item.disponivel ? "btn-destaque" : "btn-principal"}" data-toggle-item="${item.id}">
            ${item.disponivel ? "Pausar" : "Ativar"}
          </button>
          <button type="button" class="btn btn-sm" data-del-item="${item.id}">Remover</button>
        </div>
      </div>
    `
    )
    .join("");

  const itensDisponiveis = estado.cardapio.filter((item) => item.disponivel);
  el.selectItemFisico.innerHTML = itensDisponiveis.length
    ? itensDisponiveis
        .map((item) => `<option value="${item.id}">${item.nome} — ${formatarMoeda(item.preco)}</option>`)
        .join("")
    : `<option value="">Nenhum item ativo no cardápio</option>`;
}

function renderizarColaboradores() {
  const ativos = estado.colaboradores.filter((c) => c.ativo);

  el.listaColaboradores.innerHTML = estado.colaboradores
    .map(
      (col) => `
      <div class="linha-comanda">
        <div>
          <strong>${col.nome}</strong>
          <div class="dica-transparencia" style="margin:0;">
            ${col.funcao} • ${col.ativo ? "Ativo" : "Afastado"}
          </div>
        </div>
        <button type="button" class="btn btn-sm" data-toggle-col="${col.id}">
          ${col.ativo ? "Desativar" : "Ativar"}
        </button>
      </div>
    `
    )
    .join("");

  el.selectColaboradorFisico.innerHTML = ativos.length
    ? ativos.map((col) => `<option value="${col.nome} (${col.funcao})">${col.nome} — ${col.funcao}</option>`).join("")
    : `<option value="Atendimento Físico">Atendimento Físico</option>`;
}

function renderizarCarrinhoQR() {
  if (!estado.carrinhoQR.length) {
    el.carrinhoCliente.innerHTML = `<p class="dica-transparencia">Nenhum item selecionado ainda.</p>`;
    return;
  }

  el.carrinhoCliente.innerHTML = estado.carrinhoQR
    .map(
      (item, idx) => `
      <div class="linha-comanda">
        <div>
          <strong>${item.quantidade}x ${item.nome}</strong>
          <div class="dica-transparencia" style="margin:0;">${formatarMoeda(item.preco * item.quantidade)}</div>
        </div>
        <button type="button" class="btn btn-sm" data-rem-idx="${idx}">Remover</button>
      </div>
    `
    )
    .join("");
}

function montarLinhaComanda(it, permitirCancelar) {
  const cancelado = it.status === "cancelado";
  const ehQR = it.origem === "qr_cliente";
  const rotuloOrigem = ehQR ? "Via QR Cliente" : "Atendimento Físico";
  const classeTag = ehQR ? "tag-qr" : "tag-equipe";
  const infoCancel = cancelado
    ? `<div class="dica-transparencia" style="margin:2px 0 0;color:#991b1b;font-weight:600;">
         CANCELADO (${it.motivoCancelamento || "Cancelado pelo quiosque"}${it.canceladoEm ? ` • ${it.canceladoEm}` : ""})
       </div>`
    : "";

  let acaoDireita = "";
  if (permitirCancelar) {
    acaoDireita = cancelado
      ? `<span class="dica-transparencia" style="margin:0;font-weight:700;">Cancelado</span>`
      : `<button type="button" class="btn btn-sm" data-cancel-comanda="${it.id}">Cancelar</button>`;
  } else if (cancelado) {
    acaoDireita = `<span class="dica-transparencia" style="margin:0;color:#991b1b;font-weight:700;">Cancelado</span>`;
  }

  return `
    <div class="linha-comanda" style="${cancelado ? "opacity:0.78;" : ""}">
      <div>
        <strong style="${cancelado ? "text-decoration:line-through;" : ""}">${it.quantidade}x ${it.nome}</strong>
        <div class="dica-transparencia" style="margin:0;">
          ${it.responsavel} • ${it.hora}
        </div>
        <span class="tag-origem ${classeTag}">${rotuloOrigem}</span>
        ${infoCancel}
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;">
        <strong style="${cancelado ? "text-decoration:line-through;color:#64748b;" : ""}">
          ${cancelado ? "R$ 0,00" : formatarMoeda(it.preco * it.quantidade)}
        </strong>
        ${acaoDireita}
      </div>
    </div>
  `;
}

function renderizarComandaCompartilhada() {
  const itensMesa = estado.comandas[estado.mesaAtual] || [];
  const total = itensMesa
    .filter((it) => it.status !== "cancelado")
    .reduce((acc, it) => acc + it.preco * it.quantidade, 0);

  const vazioHtml = `<p class="dica-transparencia">Comanda da ${estado.mesaAtual} vazia no momento.</p>`;
  el.comandaClienteLista.innerHTML = itensMesa.length
    ? itensMesa.map((it) => montarLinhaComanda(it, false)).join("")
    : vazioHtml;

  el.comandaQuiosqueLista.innerHTML = itensMesa.length
    ? itensMesa.map((it) => montarLinhaComanda(it, true)).join("")
    : vazioHtml;

  el.comandaClienteTotal.textContent = formatarMoeda(total);
  el.comandaQuiosqueTotal.textContent = formatarMoeda(total);

  const btnFechar = garantirBotaoFecharMesa();
  if (btnFechar) {
    btnFechar.disabled = itensMesa.length === 0;
    btnFechar.textContent = `Fechar e Limpar ${estado.mesaAtual}`;
  }
}

function renderizarModo() {
  el.visaoCliente.classList.toggle("painel-ativo", !estado.modoQuiosque);
  el.visaoCliente.classList.toggle("painel-oculto", estado.modoQuiosque);
  el.visaoQuiosque.classList.toggle("painel-ativo", estado.modoQuiosque);
  el.visaoQuiosque.classList.toggle("painel-oculto", !estado.modoQuiosque);
  el.btnAlternarModo.textContent = estado.modoQuiosque
    ? "Ver Visão do Cliente (QR)"
    : "Ver Painel do Quiosque";
}

function renderizarTudo() {
  garantirBotaoFecharMesa();
  aplicarIdentidade();
  renderizarMesas();
  renderizarCategorias();
  renderizarCardapioCliente();
  renderizarGestaoCardapio();
  renderizarColaboradores();
  renderizarCarrinhoQR();
  renderizarComandaCompartilhada();
  renderizarModo();
}

el.seletorMesa.addEventListener("change", (e) => {
  estado.mesaAtual = e.target.value;
  salvarEstado();
  renderizarComandaCompartilhada();
});

el.btnAlternarModo.addEventListener("click", () => {
  estado.modoQuiosque = !estado.modoQuiosque;
  salvarEstado();
  renderizarModo();
});

el.barraCategorias.addEventListener("click", (e) => {
  const btn = e.target.closest(".cat-btn");
  if (!btn) return;
  estado.categoriaAtiva = btn.dataset.cat;
  salvarEstado();
  renderizarCategorias();
  renderizarCardapioCliente();
});

el.listaCardapio.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-add-id]");
  if (!btn) return;
  const produto = estado.cardapio.find((p) => p.id === btn.dataset.addId && p.disponivel);
  if (!produto) return;

  const existente = estado.carrinhoQR.find((c) => c.id === produto.id);
  if (existente) {
    existente.quantidade += 1;
  } else {
    estado.carrinhoQR.push({ id: produto.id, nome: produto.nome, preco: produto.preco, quantidade: 1 });
  }
  salvarEstado();
  renderizarCarrinhoQR();
});

el.carrinhoCliente.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-rem-idx]");
  if (!btn) return;
  const idx = Number(btn.dataset.remIdx);
  estado.carrinhoQR.splice(idx, 1);
  salvarEstado();
  renderizarCarrinhoQR();
});

el.btnEnviarPedidoQR.addEventListener("click", () => {
  if (!estado.carrinhoQR.length) return;
  const mesa = estado.mesaAtual;
  const hora = horaAtual();

  estado.carrinhoQR.forEach((item) => {
    estado.comandas[mesa].push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nome: item.nome,
      preco: item.preco,
      quantidade: item.quantidade,
      origem: "qr_cliente",
      responsavel: `Cliente (${mesa})`,
      hora,
      status: "ativo"
    });
  });

  estado.carrinhoQR = [];
  salvarEstado();
  renderizarCarrinhoQR();
  renderizarComandaCompartilhada();
});

el.btnSalvarIdentidade.addEventListener("click", () => {
  estado.identidade = {
    nome: el.inputNomeQuiosque.value.trim() || "Quiosque Beira Mar",
    logoUrl: el.inputUrlLogo.value.trim(),
    praiaUrl: el.inputUrlPraia.value.trim()
  };
  salvarEstado();
  aplicarIdentidade();
});

el.formNovoItem.addEventListener("submit", (e) => {
  e.preventDefault();
  const nome = el.inputNomeItem.value.trim();
  const categoria = el.selectCatItem.value;
  const preco = Number(el.inputPrecoItem.value);
  if (!nome || !preco || preco <= 0) return;

  estado.cardapio.push({
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    categoria,
    nome,
    preco,
    disponivel: true
  });

  el.inputNomeItem.value = "";
  el.inputPrecoItem.value = "";
  salvarEstado();
  renderizarCardapioCliente();
  renderizarGestaoCardapio();
});

el.listaGestaoCardapio.addEventListener("click", (e) => {
  const btnPreco = e.target.closest("[data-edit-preco]");
  if (btnPreco) {
    const item = estado.cardapio.find((p) => p.id === btnPreco.dataset.editPreco);
    if (!item) return;
    const novoValor = prompt(`Novo valor para "${item.nome}" (em R$):`, String(item.preco));
    if (novoValor === null) return;
    const convertido = Number(novoValor.replace(",", "."));
    if (!Number.isNaN(convertido) && convertido > 0) {
      item.preco = convertido;
      salvarEstado();
      renderizarCardapioCliente();
      renderizarGestaoCardapio();
    }
    return;
  }

  const btnToggle = e.target.closest("[data-toggle-item]");
  if (btnToggle) {
    const item = estado.cardapio.find((p) => p.id === btnToggle.dataset.toggleItem);
    if (!item) return;
    item.disponivel = !item.disponivel;
    salvarEstado();
    renderizarCardapioCliente();
    renderizarGestaoCardapio();
    return;
  }

  const btnDel = e.target.closest("[data-del-item]");
  if (btnDel) {
    const item = estado.cardapio.find((p) => p.id === btnDel.dataset.delItem);
    if (!item) return;
    if (!confirm(`Remover "${item.nome}" do cardápio?`)) return;
    estado.cardapio = estado.cardapio.filter((p) => p.id !== item.id);
    estado.carrinhoQR = estado.carrinhoQR.filter((c) => c.id !== item.id);
    salvarEstado();
    renderizarCardapioCliente();
    renderizarGestaoCardapio();
    renderizarCarrinhoQR();
  }
});

el.formNovoColaborador.addEventListener("submit", (e) => {
  e.preventDefault();
  const nome = el.inputNomeColaborador.value.trim();
  const funcao = el.inputFuncaoColaborador.value.trim();
  if (!nome || !funcao) return;

  estado.colaboradores.push({
    id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    nome,
    funcao,
    ativo: true
  });

  el.inputNomeColaborador.value = "";
  el.inputFuncaoColaborador.value = "";
  salvarEstado();
  renderizarColaboradores();
});

el.listaColaboradores.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-toggle-col]");
  if (!btn) return;
  const col = estado.colaboradores.find((c) => c.id === btn.dataset.toggleCol);
  if (!col) return;
  col.ativo = !col.ativo;
  salvarEstado();
  renderizarColaboradores();
});

el.formLancamentoFisico.addEventListener("submit", (e) => {
  e.preventDefault();
  const produto = estado.cardapio.find((p) => p.id === el.selectItemFisico.value && p.disponivel);
  const qtd = Math.max(1, Number(el.inputQtdFisico.value) || 1);
  const responsavel = el.selectColaboradorFisico.value || "Atendimento Físico";
  if (!produto) return;

  estado.comandas[estado.mesaAtual].push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nome: produto.nome,
    preco: produto.preco,
    quantidade: qtd,
    origem: "equipe_fisica",
    responsavel,
    hora: horaAtual(),
    status: "ativo"
  });

  el.inputQtdFisico.value = "1";
  salvarEstado();
  renderizarComandaCompartilhada();
});

el.comandaQuiosqueLista.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-cancel-comanda]");
  if (!btn) return;
  const itensMesa = estado.comandas[estado.mesaAtual] || [];
  const item = itensMesa.find((it) => it.id === btn.dataset.cancelComanda);
  if (!item || item.status === "cancelado") return;

  const motivo = prompt(
    `Motivo do cancelamento de "${item.nome}" (ex.: Erro de digitação, Desistência por demora):`,
    "Erro de digitação"
  );
  if (motivo === null) return;

  item.status = "cancelado";
  item.motivoCancelamento = motivo.trim() || "Cancelado pelo quiosque";
  item.canceladoEm = horaAtual();

  salvarEstado();
  renderizarComandaCompartilhada();
});

document.addEventListener("click", (e) => {
  const btn = e.target.closest("#btn-fechar-comanda-mesa");
  if (!btn) return;

  const mesa = estado.mesaAtual;
  const itensMesa = estado.comandas[mesa] || [];
  if (!itensMesa.length) return;

  const ativos = itensMesa.filter((it) => it.status !== "cancelado");
  const cancelados = itensMesa.filter((it) => it.status === "cancelado");
  const totalAtivo = ativos.reduce((acc, it) => acc + it.preco * it.quantidade, 0);

  const resumo =
    `Confirmar fechamento e limpeza da ${mesa}?\n\n` +
    `• Total a receber (itens ativos): ${formatarMoeda(totalAtivo)}\n` +
    `• Lançamentos ativos: ${ativos.length}\n` +
    `• Lançamentos cancelados: ${cancelados.length}`;

  if (!confirm(resumo)) return;

  estado.comandas[mesa] = [];
  estado.carrinhoQR = [];
  salvarEstado();
  renderizarCarrinhoQR();
  renderizarComandaCompartilhada();
});

renderizarTudo();

const STORAGE_KEY = "quiosque_praia_estado_v1";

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

function horaAtual() {
  const agora = new Date();
  return agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function formatarMoeda(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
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
  logoTexto: document.getElementById("logo-quiosque-texto"),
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
  formLancamentoFisico: document.getElementById("form-lancamento-fisico"),
  selectItemFisico: document.getElementById("select-item-fisico"),
  inputQtdFisico: document.getElementById("input-qtd-fisico"),
  inputAtendenteFisico: document.getElementById("input-atendente-fisico"),
  comandaQuiosqueLista: document.getElementById("comanda-quiosque-lista"),
  comandaQuiosqueTotal: document.getElementById("comanda-quiosque-total")
};

function aplicarIdentidade() {
  const { nome, logoUrl, praiaUrl } = estado.identidade;
  el.tituloQuiosque.textContent = nome || "Quiosque Beira Mar";

  if (logoUrl && logoUrl.trim()) {
    el.logoBox.innerHTML = `<img src="${logoUrl.trim()}" alt="Logo do quiosque" />`;
  } else {
    const iniciais = (nome || "QB")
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

function renderizarCardapio() {
  const itensFiltrados =
    estado.categoriaAtiva === "Todas"
      ? CARDAPIO_INICIAL
      : CARDAPIO_INICIAL.filter((item) => item.categoria === estado.categoriaAtiva);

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

  el.selectItemFisico.innerHTML = CARDAPIO_INICIAL.map(
    (item) => `<option value="${item.id}">${item.nome} — ${formatarMoeda(item.preco)}</option>`
  ).join("");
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

function renderizarComandaCompartilhada() {
  const itensMesa = estado.comandas[estado.mesaAtual] || [];
  const total = itensMesa.reduce((acc, it) => acc + it.preco * it.quantidade, 0);

  const htmlItens = itensMesa.length
    ? itensMesa
        .map((it) => {
          const ehQR = it.origem === "qr_cliente";
          const rotuloOrigem = ehQR ? "Via QR Cliente" : "Atendimento Físico";
          const classeTag = ehQR ? "tag-qr" : "tag-equipe";
          return `
            <div class="linha-comanda">
              <div>
                <strong>${it.quantidade}x ${it.nome}</strong>
                <div class="dica-transparencia" style="margin:0;">
                  ${it.responsavel} • ${it.hora}
                </div>
                <span class="tag-origem ${classeTag}">${rotuloOrigem}</span>
              </div>
              <strong>${formatarMoeda(it.preco * it.quantidade)}</strong>
            </div>
          `;
        })
        .join("")
    : `<p class="dica-transparencia">Comanda da ${estado.mesaAtual} vazia no momento.</p>`;

  el.comandaClienteLista.innerHTML = htmlItens;
  el.comandaQuiosqueLista.innerHTML = htmlItens;
  el.comandaClienteTotal.textContent = formatarMoeda(total);
  el.comandaQuiosqueTotal.textContent = formatarMoeda(total);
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
  aplicarIdentidade();
  renderizarMesas();
  renderizarCategorias();
  renderizarCardapio();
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
  renderizarCardapio();
});

el.listaCardapio.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-add-id]");
  if (!btn) return;
  const produto = CARDAPIO_INICIAL.find((p) => p.id === btn.dataset.addId);
  if (!produto) return;

  const existente = estado.carrinhoQR.find((c) => c.id === produto.id);
  if (existente) {
    existente.quantidade += 1;
  } else {
    estado.carrinhoQR.push({ ...produto, quantidade: 1 });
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
      hora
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

el.formLancamentoFisico.addEventListener("submit", (e) => {
  e.preventDefault();
  const produto = CARDAPIO_INICIAL.find((p) => p.id === el.selectItemFisico.value);
  const qtd = Math.max(1, Number(el.inputQtdFisico.value) || 1);
  const atendente = el.inputAtendenteFisico.value.trim() || "Atendimento Físico";
  if (!produto) return;

  estado.comandas[estado.mesaAtual].push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nome: produto.nome,
    preco: produto.preco,
    quantidade: qtd,
    origem: "equipe_fisica",
    responsavel: atendente,
    hora: horaAtual()
  });

  el.inputQtdFisico.value = "1";
  salvarEstado();
  renderizarComandaCompartilhada();
});

renderizarTudo();

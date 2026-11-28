import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCTJoIPCG0X6pNYZhk4c71rJYEkXRBbhvE",
  authDomain: "quiosque-praia-adm.firebaseapp.com",
  projectId: "quiosque-praia-adm",
  storageBucket: "quiosque-praia-adm.firebasestorage.app",
  messagingSenderId: "305279697863",
  appId: "1:305279697863:web:864736674ccc3a797e0fe2"
};

const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });
const db = getFirestore(app);

const LIMITE_MAX_MESAS = 100;
const MESA_PADRAO_INICIAL = "Mesa 01";

const CATEGORIAS_INICIAIS = ["Bebidas", "Coquetéis", "Porções", "Lanches"];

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

const PRECOS_PADRAO_PLANOS = {
  essencial: 69,
  addComanda: 45,
  addCompleto: 48
};

const NOMES_PLANOS_MONTADOR = {
  essencial: "Essencial",
  comanda: "Comanda na Mesa",
  completo: "Completo"
};

function sanitizarIdEstabelecimento(raw) {
  const limpo = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return limpo || "quiosque-beira-mar";
}

function obterEstabelecimentoInicial() {
  const params = new URLSearchParams(window.location.search);
  const daUrl = params.get("loja") || params.get("estabelecimento");
  const salvo = localStorage.getItem("quiosque_praia_estab_ativo");
  return sanitizarIdEstabelecimento(daUrl || salvo || "quiosque-beira-mar");
}

function dataMais30DiasISO() {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().slice(0, 10);
}

function formatarDataBR(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "Não definida";
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

function statusRenovacao(iso, statusAssinatura) {
  if (statusAssinatura === "inativo") {
    return { texto: "Inativo / Suspenso", cor: "#991b1b" };
  }
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return { texto: "Sem data", cor: "#475569" };
  }
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const alvo = new Date(`${iso}T00:00:00`);
  const diffDias = Math.ceil((alvo - hoje) / (1000 * 60 * 60 * 24));

  if (diffDias < 0) return { texto: `Vencido há ${Math.abs(diffDias)}d`, cor: "#991b1b" };
  if (diffDias === 0) return { texto: "Vence hoje", cor: "#b45309" };
  if (diffDias <= 5) return { texto: `Vence em ${diffDias}d`, cor: "#b45309" };
  return { texto: "Em dia", cor: "#166534" };
}

function formatarNomeMesa(numeroOuTexto) {
  if (typeof numeroOuTexto === "number" && Number.isFinite(numeroOuTexto)) {
    const num = Math.min(LIMITE_MAX_MESAS, Math.max(1, Math.floor(numeroOuTexto)));
    return `Mesa ${String(num).padStart(2, "0")}`;
  }
  const texto = String(numeroOuTexto || "").trim();
  if (!texto) return MESA_PADRAO_INICIAL;
  const matchNum = texto.match(/^mesa\s*0*(\d+)$/i);
  if (matchNum) {
    const n = Math.min(LIMITE_MAX_MESAS, Math.max(1, Number(matchNum[1])));
    return `Mesa ${String(n).padStart(2, "0")}`;
  }
  return texto;
}

function obterMesasDisponiveis(comandasObj = {}) {
  const base = Array.from({ length: LIMITE_MAX_MESAS }, (_, idx) => formatarNomeMesa(idx + 1));
  const extras = Object.keys(comandasObj && typeof comandasObj === "object" ? comandasObj : {}).filter(
    (mesa) => !base.includes(mesa)
  );
  return [...base, ...extras];
}

function garantirMesaNasComandas(comandasObj = {}, nomeMesa) {
  const mesaFormatada = formatarNomeMesa(nomeMesa);
  const copia = comandasObj && typeof comandasObj === "object" ? { ...comandasObj } : {};
  if (!Array.isArray(copia[mesaFormatada])) {
    copia[mesaFormatada] = [];
  }
  return { comandas: copia, mesa: mesaFormatada };
}

let estabelecimentoId = obterEstabelecimentoInicial();
let usuarioAdmin = null;
let unsubscribeDoc = null;
let listaEstabelecimentos = [];
let ultimoQrEstabId = "";

function horaAtual() {
  const agora = new Date();
  return agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function normalizarCategoria(nome) {
  return String(nome || "").trim().replace(/\s+/g, " ");
}

function assinaturaPadrao() {
  return {
    plano: "Starter",
    status: "ativo",
    dataRenovacao: dataMais30DiasISO(),
    planoChave: "essencial",
    planoMontado: "Essencial",
    valorMensalMontado: PRECOS_PADRAO_PLANOS.essencial,
    indicacoesValidas: 0,
    voucherFidelidade: false,
    mesesGratisVoucher: 0,
    economiaVoucherMensal: 0,
    valoresTabela: { ...PRECOS_PADRAO_PLANOS }
  };
}

function estadoPadrao() {
  return {
    identidade: {
      nome: "Quiosque Beira Mar",
      logoUrl: "",
      praiaUrl: "",
      ativo: true
    },
    assinatura: assinaturaPadrao(),
    categorias: [...CATEGORIAS_INICIAIS],
    cardapio: [...CARDAPIO_INICIAL],
    colaboradores: [...COLABORADORES_INICIAIS],
    comandas: {}
  };
}

function normalizarDadosDocumento(raw = {}) {
  const base = estadoPadrao();
  const categoriasSalvas = Array.isArray(raw.categorias)
    ? raw.categorias.map(normalizarCategoria).filter(Boolean)
    : [];
  const categoriasDoCardapio = Array.isArray(raw.cardapio)
    ? raw.cardapio.map((item) => normalizarCategoria(item.categoria)).filter(Boolean)
    : [];
  const categoriasUnificadas = Array.from(
    new Set([...CATEGORIAS_INICIAIS, ...categoriasSalvas, ...categoriasDoCardapio])
  );

  const comandasNormalizadas = {};
  const comandasRecebidas = raw.comandas && typeof raw.comandas === "object" ? raw.comandas : {};
  Object.entries(comandasRecebidas).forEach(([mesa, itens]) => {
    const chaveMesa = formatarNomeMesa(mesa);
    comandasNormalizadas[chaveMesa] = Array.isArray(itens) ? itens : [];
  });

  const assRaw = raw.assinatura && typeof raw.assinatura === "object" ? raw.assinatura : {};
  const valoresTabRaw =
    assRaw.valoresTabela && typeof assRaw.valoresTabela === "object" ? assRaw.valoresTabela : {};

  return {
    identidade: {
      ...base.identidade,
      ...(raw.identidade && typeof raw.identidade === "object" ? raw.identidade : {})
    },
    assinatura: {
      ...base.assinatura,
      ...assRaw,
      valoresTabela: {
        ...base.assinatura.valoresTabela,
        ...valoresTabRaw
      }
    },
    categorias: categoriasUnificadas,
    cardapio: Array.isArray(raw.cardapio) && raw.cardapio.length ? raw.cardapio : base.cardapio,
    colaboradores:
      Array.isArray(raw.colaboradores) && raw.colaboradores.length
        ? raw.colaboradores
        : base.colaboradores,
    comandas: comandasNormalizadas
  };
}

let estado = {
  ...estadoPadrao(),
  mesaAtual: MESA_PADRAO_INICIAL,
  categoriaAtiva: "Todas",
  modoQuiosque: false,
  carrinhoQR: []
};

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
  statusAuthAdmin: document.getElementById("status-auth-admin"),
  btnEntrarGoogle: document.getElementById("btn-entrar-google"),
  formLoginAdmin: document.getElementById("form-login-admin"),
  inputEmailAdmin: document.getElementById("input-email-admin"),
  inputSenhaAdmin: document.getElementById("input-senha-admin"),
  areaIdentidadeAdmin: document.getElementById("area-identidade-admin"),
  labelEstabAtivo: document.getElementById("label-estab-ativo"),
  btnSairAdmin: document.getElementById("btn-sair-admin"),
  inputIdEstabelecimento: document.getElementById("input-id-estabelecimento"),
  inputNomeQuiosque: document.getElementById("input-nome-quiosque"),
  inputUrlLogo: document.getElementById("input-url-logo"),
  inputUrlPraia: document.getElementById("input-url-praia"),
  selectPlanoAdmin: document.getElementById("select-plano-admin"),
  selectStatusAssinatura: document.getElementById("select-status-assinatura"),
  inputDataRenovacao: document.getElementById("input-data-renovacao"),
  btnSalvarIdentidade: document.getElementById("btn-salvar-identidade"),
  btnAtualizarListaEstab: document.getElementById("btn-atualizar-lista-estab"),
  listaEstabelecimentosAdmin: document.getElementById("lista-estabelecimentos-admin"),
  boxQrCentral: document.getElementById("box-qr-central"),
  formNovaCategoria: document.getElementById("form-nova-categoria"),
  inputNomeCategoria: document.getElementById("input-nome-categoria"),
  listaCategoriasGestao: document.getElementById("lista-categorias-gestao"),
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
  comandaQuiosqueTotal: document.getElementById("comanda-quiosque-total"),
  valEssencial: document.getElementById("val-essencial"),
  valComanda: document.getElementById("val-comanda"),
  valCompleto: document.getElementById("val-completo"),
  precoEssencial: document.getElementById("preco-essencial"),
  precoComanda: document.getElementById("preco-comanda"),
  precoCompleto: document.getElementById("preco-completo"),
  qtdIndicacoesAdm: document.getElementById("qtd-indicacoes-adm"),
  voucherFidelidadeAdm: document.getElementById("voucher-fidelidade-adm"),
  nomePlanoResumo: document.getElementById("nome-plano-resumo"),
  valorPlanoResumo: document.getElementById("valor-plano-resumo"),
  mesesGratisResumo: document.getElementById("meses-gratis-resumo"),
  economiaVoucherResumo: document.getElementById("economia-voucher-resumo")
};

function obterPrecosPlanos() {
  const essencial = Math.max(
    0,
    Number(el.valEssencial?.value ?? estado.assinatura?.valoresTabela?.essencial ?? PRECOS_PADRAO_PLANOS.essencial)
  );
  const addComanda = Math.max(
    0,
    Number(el.valComanda?.value ?? estado.assinatura?.valoresTabela?.addComanda ?? PRECOS_PADRAO_PLANOS.addComanda)
  );
  const addCompleto = Math.max(
    0,
    Number(el.valCompleto?.value ?? estado.assinatura?.valoresTabela?.addCompleto ?? PRECOS_PADRAO_PLANOS.addCompleto)
  );

  const comanda = essencial + addComanda;
  const completo = comanda + addCompleto;

  return { essencial, addComanda, addCompleto, comanda, completo };
}

function obterDadosMontador() {
  const precos = obterPrecosPlanos();
  const selecionado =
    document.querySelector('input[name="planoSelecionado"]:checked')?.value || "essencial";
  const nomePlano = NOMES_PLANOS_MONTADOR[selecionado] || "Essencial";
  const valorMensal = precos[selecionado] ?? precos.essencial;

  const indicacoes = Math.max(0, Number(el.qtdIndicacoesAdm?.value || 0));
  const mesesIndicacao = Math.floor(indicacoes / 3);
  const voucherFidelidade = Boolean(el.voucherFidelidadeAdm?.checked);
  const mesesFidelidade = voucherFidelidade ? 1 : 0;
  const mesesGratis = mesesIndicacao + mesesFidelidade;
  const economiaMensal = mesesGratis * valorMensal;

  return {
    selecionado,
    nomePlano,
    valorMensal,
    indicacoes,
    voucherFidelidade,
    mesesGratis,
    economiaMensal,
    precos
  };
}

function sincronizarMontadorComAssinatura() {
  const ass = estado.assinatura || assinaturaPadrao();
  const valoresTab = ass.valoresTabela || PRECOS_PADRAO_PLANOS;

  if (el.valEssencial && document.activeElement !== el.valEssencial) {
    el.valEssencial.value = valoresTab.essencial ?? PRECOS_PADRAO_PLANOS.essencial;
  }
  if (el.valComanda && document.activeElement !== el.valComanda) {
    el.valComanda.value = valoresTab.addComanda ?? PRECOS_PADRAO_PLANOS.addComanda;
  }
  if (el.valCompleto && document.activeElement !== el.valCompleto) {
    el.valCompleto.value = valoresTab.addCompleto ?? PRECOS_PADRAO_PLANOS.addCompleto;
  }
  if (el.qtdIndicacoesAdm && document.activeElement !== el.qtdIndicacoesAdm) {
    el.qtdIndicacoesAdm.value = ass.indicacoesValidas ?? 0;
  }
  if (el.voucherFidelidadeAdm && document.activeElement !== el.voucherFidelidadeAdm) {
    el.voucherFidelidadeAdm.checked = Boolean(ass.voucherFidelidade);
  }

  const chavePlano =
    ass.planoChave ||
    (ass.planoMontado === "Comanda na Mesa"
      ? "comanda"
      : ass.planoMontado === "Completo"
      ? "completo"
      : "essencial");

  const radio = document.querySelector(`input[name="planoSelecionado"][value="${chavePlano}"]`);
  if (radio && document.activeElement !== radio) {
    radio.checked = true;
  }
}

function atualizarPainelPlanos() {
  const dados = obterDadosMontador();

  if (el.precoEssencial) el.precoEssencial.textContent = formatarMoeda(dados.precos.essencial);
  if (el.precoComanda) el.precoComanda.textContent = formatarMoeda(dados.precos.comanda);
  if (el.precoCompleto) el.precoCompleto.textContent = formatarMoeda(dados.precos.completo);

  if (el.nomePlanoResumo) el.nomePlanoResumo.textContent = dados.nomePlano;
  if (el.valorPlanoResumo) el.valorPlanoResumo.textContent = formatarMoeda(dados.valorMensal);
  if (el.mesesGratisResumo) el.mesesGratisResumo.textContent = `${dados.mesesGratis} mês(es)`;
  if (el.economiaVoucherResumo) {
    el.economiaVoucherResumo.textContent = formatarMoeda(dados.economiaMensal);
  }
}

function refEstabelecimento(id = estabelecimentoId) {
  return doc(db, "estabelecimentos", id);
}

function selecionarEstabelecimento(novoId) {
  const idLimpo = sanitizarIdEstabelecimento(novoId);
  estabelecimentoId = idLimpo;
  localStorage.setItem("quiosque_praia_estab_ativo", estabelecimentoId);
  const url = new URL(window.location.href);
  url.searchParams.set("loja", estabelecimentoId);
  window.history.replaceState({}, "", url.toString());
  assinarEstabelecimento();
  renderizarListaEstabelecimentosAdmin();
}

async function carregarTodosEstabelecimentos() {
  if (!usuarioAdmin) {
    listaEstabelecimentos = [];
    renderizarListaEstabelecimentosAdmin();
    return;
  }

  try {
    const snap = await getDocs(collection(db, "estabelecimentos"));
    const itens = [];
    snap.forEach((docSnap) => {
      const dados = normalizarDadosDocumento(docSnap.data());
      itens.push({
        id: docSnap.id,
        nome: dados.identidade.nome || docSnap.id,
        plano: dados.assinatura.plano || "Starter",
        planoMontado: dados.assinatura.planoMontado || "Essencial",
        valorMensalMontado:
          dados.assinatura.valorMensalMontado ?? PRECOS_PADRAO_PLANOS.essencial,
        status: dados.assinatura.status || "ativo",
        dataRenovacao: dados.assinatura.dataRenovacao || ""
      });
    });
    itens.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    listaEstabelecimentos = itens;
    renderizarListaEstabelecimentosAdmin();
  } catch (err) {
    console.error("Erro ao listar estabelecimentos:", err);
  }
}

function renderizarListaEstabelecimentosAdmin() {
  if (!el.listaEstabelecimentosAdmin) return;
  if (!usuarioAdmin) {
    el.listaEstabelecimentosAdmin.innerHTML = "";
    return;
  }

  if (!listaEstabelecimentos.length) {
    el.listaEstabelecimentosAdmin.innerHTML = `
      <p class="dica-transparencia">Nenhum estabelecimento salvo ainda. Preencha os campos acima e clique em "Salvar Estabelecimento e Plano".</p>
    `;
    return;
  }

  el.listaEstabelecimentosAdmin.innerHTML = listaEstabelecimentos
    .map((item) => {
      const atual = item.id === estabelecimentoId;
      const situacao = statusRenovacao(item.dataRenovacao, item.status);
      return `
        <div class="linha-comanda" style="${atual ? "border: 2px solid #0f766e;" : ""}">
          <div>
            <strong>${item.nome}</strong>
            <div class="dica-transparencia" style="margin: 2px 0 0;">
              ID: <code>${item.id}</code> • Plano: <strong>${item.plano}</strong>
              (${item.planoMontado} — ${formatarMoeda(item.valorMensalMontado)}/mês)
            </div>
            <div class="dica-transparencia" style="margin: 2px 0 0;">
              Renovação: <strong>${formatarDataBR(item.dataRenovacao)}</strong> •
              <span style="color: ${situacao.cor}; font-weight: 700;">${situacao.texto}</span>
            </div>
          </div>
          <button type="button" class="btn btn-sm ${atual ? "btn-destaque" : "btn-principal"}" data-abrir-estab="${item.id}">
            ${atual ? "Em Edição" : "Abrir"}
          </button>
        </div>
      `;
    })
    .join("");
}

async function salvarCamposOperacionais(campos) {
  try {
    await updateDoc(refEstabelecimento(), {
      ...campos,
      atualizadoEm: serverTimestamp()
    });
  } catch (err) {
    const snap = await getDoc(refEstabelecimento());
    if (!snap.exists()) {
      const base = estadoPadrao();
      await setDoc(refEstabelecimento(), {
        ...base,
        ...campos,
        criadoEm: serverTimestamp(),
        atualizadoEm: serverTimestamp()
      });
      if (usuarioAdmin) {
        await carregarTodosEstabelecimentos();
      }
    } else {
      console.error("Erro ao salvar no Firestore:", err);
      alert("Não foi possível salvar no Firestore. Verifique a conexão e as regras.");
    }
  }
}

async function salvarIdentidadeExclusiva() {
  if (!usuarioAdmin) {
    alert("Apenas o administrador geral autenticado pode alterar estabelecimentos e planos.");
    return;
  }

  const novoId = sanitizarIdEstabelecimento(el.inputIdEstabelecimento.value);
  const novaIdentidade = {
    nome: el.inputNomeQuiosque.value.trim() || "Quiosque Beira Mar",
    logoUrl: el.inputUrlLogo.value.trim(),
    praiaUrl: el.inputUrlPraia.value.trim(),
    ativo: (el.selectStatusAssinatura.value || "ativo") === "ativo"
  };

  const montador = obterDadosMontador();
  const novaAssinatura = {
    plano: el.selectPlanoAdmin.value || "Starter",
    status: el.selectStatusAssinatura.value || "ativo",
    dataRenovacao: el.inputDataRenovacao.value || dataMais30DiasISO(),
    planoChave: montador.selecionado,
    planoMontado: montador.nomePlano,
    valorMensalMontado: montador.valorMensal,
    indicacoesValidas: montador.indicacoes,
    voucherFidelidade: montador.voucherFidelidade,
    mesesGratisVoucher: montador.mesesGratis,
    economiaVoucherMensal: montador.economiaMensal,
    valoresTabela: {
      essencial: montador.precos.essencial,
      addComanda: montador.precos.addComanda,
      addCompleto: montador.precos.addCompleto
    }
  };

  if (novoId !== estabelecimentoId) {
    selecionarEstabelecimento(novoId);
  }

  const snap = await getDoc(refEstabelecimento(novoId));
  if (!snap.exists()) {
    await setDoc(refEstabelecimento(novoId), {
      ...estadoPadrao(),
      identidade: novaIdentidade,
      assinatura: novaAssinatura,
      criadoEm: serverTimestamp(),
      atualizadoEm: serverTimestamp()
    });
  } else {
    await updateDoc(refEstabelecimento(novoId), {
      identidade: novaIdentidade,
      assinatura: novaAssinatura,
      atualizadoEm: serverTimestamp()
    });
  }

  await carregarTodosEstabelecimentos();
  alert(`Estabelecimento "${novaIdentidade.nome}" (${novoId}) salvo com sucesso.`);
}

function assinarEstabelecimento() {
  if (unsubscribeDoc) {
    unsubscribeDoc();
    unsubscribeDoc = null;
  }

  localStorage.setItem("quiosque_praia_estab_ativo", estabelecimentoId);
  if (el.labelEstabAtivo) {
    el.labelEstabAtivo.textContent = `Estabelecimento: ${estabelecimentoId}`;
  }
  if (el.inputIdEstabelecimento && document.activeElement !== el.inputIdEstabelecimento) {
    el.inputIdEstabelecimento.value = estabelecimentoId;
  }

  unsubscribeDoc = onSnapshot(
    refEstabelecimento(estabelecimentoId),
    (snap) => {
      if (snap.exists()) {
        const dados = normalizarDadosDocumento(snap.data());
        const mesasValidas = obterMesasDisponiveis(dados.comandas);
        estado = {
          ...estado,
          ...dados,
          mesaAtual: mesasValidas.includes(estado.mesaAtual)
            ? estado.mesaAtual
            : MESA_PADRAO_INICIAL,
          categoriaAtiva:
            estado.categoriaAtiva === "Todas" || dados.categorias.includes(estado.categoriaAtiva)
              ? estado.categoriaAtiva
              : "Todas"
        };
      } else {
        estado = {
          ...estado,
          ...estadoPadrao(),
          categoriaAtiva: "Todas"
        };
      }
      renderizarTudo();
    },
    (err) => {
      console.error("Erro ao ouvir estabelecimento no Firestore:", err);
    }
  );
}

function atualizarPainelAuth() {
  const logado = Boolean(usuarioAdmin);
  if (el.btnEntrarGoogle) {
    el.btnEntrarGoogle.style.display = logado ? "none" : "block";
  }
  if (el.formLoginAdmin) {
    el.formLoginAdmin.style.display = logado ? "none" : "flex";
  }
  if (el.areaIdentidadeAdmin) {
    el.areaIdentidadeAdmin.style.display = logado ? "flex" : "none";
  }
  if (el.statusAuthAdmin) {
    el.statusAuthAdmin.textContent = logado
      ? `Administrador autenticado: ${usuarioAdmin.email}`
      : "Status: Desconectado (apenas o administrador autenticado pode gerenciar lojas e planos).";
  }
}

function garantirBotaoFecharMesa() {
  if (!el.comandaQuiosqueTotal) return null;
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
  const { plano, status, dataRenovacao } = estado.assinatura;
  el.tituloQuiosque.textContent = nome || "Quiosque Beira Mar";

  const logoLimpa = String(logoUrl || "").trim().replace(/"/g, "&quot;");
  if (logoLimpa) {
    el.logoBox.innerHTML = `<img src="${logoLimpa}" alt="Logo do quiosque" />`;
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

  const praiaLimpa = String(praiaUrl || "").trim().replace(/"/g, "");
  if (praiaLimpa) {
    document.body.style.setProperty("--foto-praia", `url("${praiaLimpa}")`);
  } else {
    document.body.style.removeProperty("--foto-praia");
  }

  if (document.activeElement !== el.inputNomeQuiosque) {
    el.inputNomeQuiosque.value = nome || "";
  }
  if (document.activeElement !== el.inputUrlLogo) {
    el.inputUrlLogo.value = logoUrl || "";
  }
  if (document.activeElement !== el.inputUrlPraia) {
    el.inputUrlPraia.value = praiaUrl || "";
  }
  if (el.selectPlanoAdmin && document.activeElement !== el.selectPlanoAdmin) {
    el.selectPlanoAdmin.value = plano || "Starter";
  }
  if (el.selectStatusAssinatura && document.activeElement !== el.selectStatusAssinatura) {
    el.selectStatusAssinatura.value = status || "ativo";
  }
  if (el.inputDataRenovacao && document.activeElement !== el.inputDataRenovacao) {
    el.inputDataRenovacao.value = dataRenovacao || "";
  }

  if (el.boxQrCentral && ultimoQrEstabId !== estabelecimentoId) {
    ultimoQrEstabId = estabelecimentoId;
    const urlEstab = new URL(window.location.href);
    urlEstab.searchParams.set("loja", estabelecimentoId);
    const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(urlEstab.toString())}`;
    el.boxQrCentral.innerHTML = `
      <p style="font-weight:700;margin-bottom:8px;">QR Code Central (${estabelecimentoId})</p>
      <img src="${qrImg}" alt="QR Code Central" width="160" height="160" />
      <p class="dica-transparencia" style="margin-top:6px;">Aponte a câmera para abrir o cardápio e a comanda.</p>
    `;
  }
}

function renderizarMesas() {
  if (!el.seletorMesa) return;
  const mesas = obterMesasDisponiveis(estado.comandas);
  if (!mesas.includes(estado.mesaAtual)) {
    estado.mesaAtual = mesas[0] || MESA_PADRAO_INICIAL;
  }
  el.seletorMesa.innerHTML = mesas
    .map((m) => `<option value="${m}" ${m === estado.mesaAtual ? "selected" : ""}>${m}</option>`)
    .join("");
}

function renderizarCategorias() {
  const todasOpcoes = ["Todas", ...estado.categorias];
  el.barraCategorias.innerHTML = todasOpcoes
    .map((cat) => {
      const ativa = cat === estado.categoriaAtiva ? "ativa" : "";
      return `<button type="button" class="cat-btn ${ativa}" data-cat="${cat}">${cat}</button>`;
    })
    .join("");

  if (el.selectCatItem) {
    const valorAtual = el.selectCatItem.value;
    el.selectCatItem.innerHTML = estado.categorias
      .map((cat) => `<option value="${cat}">${cat}</option>`)
      .join("");
    if (valorAtual && estado.categorias.includes(valorAtual)) {
      el.selectCatItem.value = valorAtual;
    }
  }

  if (el.listaCategoriasGestao) {
    el.listaCategoriasGestao.innerHTML = estado.categorias
      .map((cat) => {
        const qtdItens = estado.cardapio.filter((item) => item.categoria === cat).length;
        const ehPadrao = CATEGORIAS_INICIAIS.includes(cat);
        const btnRemover = ehPadrao
          ? `<span class="dica-transparencia" style="margin:0;">Padrão</span>`
          : `<button type="button" class="btn btn-sm" data-del-cat="${cat}">Remover</button>`;

        return `
          <div class="linha-comanda">
            <div>
              <strong>${cat}</strong>
              <div class="dica-transparencia" style="margin:0;">
                ${qtdItens} ${qtdItens === 1 ? "item" : "itens"} cadastrados
              </div>
            </div>
            ${btnRemover}
          </div>
        `;
      })
      .join("");
  }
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

function renderizarCarrinhoQR() {
  if (!el.carrinhoCliente) return;
  if (!estado.carrinhoQR.length) {
    el.carrinhoCliente.innerHTML = `<p class="dica-transparencia">Seu pedido atual está vazio.</p>`;
    return;
  }

  el.carrinhoCliente.innerHTML = estado.carrinhoQR
    .map(
      (item, idx) => `
      <div class="linha-comanda">
        <div>
          <strong>${item.nome}</strong>
          <div class="dica-transparencia" style="margin:0;">
            ${item.quantidade}x ${formatarMoeda(item.preco)} = ${formatarMoeda(item.preco * item.quantidade)}
          </div>
        </div>
        <button type="button" class="btn btn-sm" data-rem-idx="${idx}">Remover</button>
      </div>
    `
    )
    .join("");
}

function renderizarComandas() {
  const mesa = formatarNomeMesa(estado.mesaAtual);
  const itens = Array.isArray(estado.comandas[mesa]) ? estado.comandas[mesa] : [];
  const ativos = itens.filter((it) => it.status !== "cancelado");
  const total = ativos.reduce((acc, it) => acc + (Number(it.preco) || 0) * (Number(it.quantidade) || 1), 0);

  if (el.comandaClienteLista) {
    el.comandaClienteLista.innerHTML = ativos.length
      ? ativos
          .map(
            (it) => `
            <div class="linha-comanda">
              <div>
                <strong>${it.nome}</strong>
                <div class="dica-transparencia" style="margin:0;">
                  ${it.quantidade}x ${formatarMoeda(it.preco)} • ${it.hora || ""} • ${it.responsavel || ""}
                </div>
              </div>
              <strong>${formatarMoeda((Number(it.preco) || 0) * (Number(it.quantidade) || 1))}</strong>
            </div>
          `
          )
          .join("")
      : `<p class="dica-transparencia">Nenhum lançamento na ${mesa} até o momento.</p>`;
  }

  if (el.comandaClienteTotal) {
    el.comandaClienteTotal.textContent = formatarMoeda(total);
  }

  if (el.comandaQuiosqueLista) {
    el.comandaQuiosqueLista.innerHTML = itens.length
      ? itens
          .map((it) => {
            const cancelado = it.status === "cancelado";
            return `
              <div class="linha-comanda" style="${cancelado ? "opacity: 0.6;" : ""}">
                <div>
                  <strong>${it.nome}</strong> ${cancelado ? `<span style="color:#991b1b;">(Cancelado)</span>` : ""}
                  <div class="dica-transparencia" style="margin:0;">
                    ${it.quantidade}x ${formatarMoeda(it.preco)} • ${it.hora || ""} • ${it.responsavel || ""}
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                  <strong>${formatarMoeda((Number(it.preco) || 0) * (Number(it.quantidade) || 1))}</strong>
                  ${
                    !cancelado
                      ? `<button type="button" class="btn btn-sm" data-cancel-comanda="${it.id}">Cancelar</button>`
                      : ""
                  }
                </div>
              </div>
            `;
          })
          .join("")
      : `<p class="dica-transparencia">Sem lançamentos na ${mesa}.</p>`;
  }

  if (el.comandaQuiosqueTotal) {
    el.comandaQuiosqueTotal.textContent = formatarMoeda(total);
  }

  garantirBotaoFecharMesa();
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
    ? ativos
        .map((col) => `<option value="${col.nome} (${col.funcao})">${col.nome} — ${col.funcao}</option>`)
        .join("")
    : `<option value="Balcão / Caixa (Atendimento Geral)">Balcão / Caixa — Atendimento Geral</option>`;
}

function aplicarModoVisual() {
  if (el.visaoCliente && el.visaoQuiosque) {
    el.visaoCliente.className = estado.modoQuiosque ? "painel-oculto" : "painel-ativo";
    el.visaoQuiosque.className = estado.modoQuiosque ? "painel-ativo" : "painel-oculto";
  }
  if (el.btnAlternarModo) {
    el.btnAlternarModo.textContent = estado.modoQuiosque
      ? "Ver Cardápio / Cliente"
      : "Ver Painel do Quiosque";
  }
}

function renderizarTudo() {
  aplicarIdentidade();
  aplicarModoVisual();
  sincronizarMontadorComAssinatura();
  atualizarPainelPlanos();
  renderizarMesas();
  renderizarCategorias();
  renderizarCardapioCliente();
  renderizarCarrinhoQR();
  renderizarComandas();
  renderizarGestaoCardapio();
  renderizarColaboradores();
  renderizarListaEstabelecimentosAdmin();
}

if (el.btnAlternarModo) {
  el.btnAlternarModo.addEventListener("click", () => {
    estado.modoQuiosque = !estado.modoQuiosque;
    aplicarModoVisual();
  });
}

if (el.seletorMesa) {
  el.seletorMesa.addEventListener("change", (e) => {
    estado.mesaAtual = formatarNomeMesa(e.target.value);
    renderizarComandas();
  });
}

if (el.barraCategorias) {
  el.barraCategorias.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cat]");
    if (!btn) return;
    estado.categoriaAtiva = btn.dataset.cat || "Todas";
    renderizarCategorias();
    renderizarCardapioCliente();
  });
}

if (el.btnEntrarGoogle) {
  el.btnEntrarGoogle.addEventListener("click", async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Erro no login Google:", err);
      alert("Não foi possível entrar com o Google.");
    }
  });
}

if (el.formLoginAdmin) {
  el.formLoginAdmin.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = el.inputEmailAdmin?.value.trim();
    const senha = el.inputSenhaAdmin?.value || "";
    if (!email || !senha) return;

    try {
      await signInWithEmailAndPassword(auth, email, senha);
      if (el.inputSenhaAdmin) el.inputSenhaAdmin.value = "";
    } catch (err) {
      console.error("Erro no login e-mail/senha:", err);
      alert("Falha no login. Confira e-mail e senha do administrador.");
    }
  });
}

if (el.btnSairAdmin) {
  el.btnSairAdmin.addEventListener("click", async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Erro ao sair:", err);
    }
  });
}

if (el.btnSalvarIdentidade) {
  el.btnSalvarIdentidade.addEventListener("click", salvarIdentidadeExclusiva);
}

if (el.btnAtualizarListaEstab) {
  el.btnAtualizarListaEstab.addEventListener("click", carregarTodosEstabelecimentos);
}

if (el.listaEstabelecimentosAdmin) {
  el.listaEstabelecimentosAdmin.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-abrir-estab]");
    if (!btn) return;
    selecionarEstabelecimento(btn.dataset.abrirEstab);
  });
}

[
  el.valEssencial,
  el.valComanda,
  el.valCompleto,
  el.qtdIndicacoesAdm,
  el.voucherFidelidadeAdm
].forEach((campo) => {
  if (!campo) return;
  campo.addEventListener("input", atualizarPainelPlanos);
  campo.addEventListener("change", atualizarPainelPlanos);
});

document.querySelectorAll('input[name="planoSelecionado"]').forEach((radio) => {
  radio.addEventListener("change", atualizarPainelPlanos);
});

if (el.formNovaCategoria) {
  el.formNovaCategoria.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nomeCat = normalizarCategoria(el.inputNomeCategoria.value);
    if (!nomeCat) return;
    const novas = estado.categorias.includes(nomeCat)
      ? estado.categorias
      : [...estado.categorias, nomeCat];
    el.inputNomeCategoria.value = "";
    await salvarCamposOperacionais({ categorias: novas });
  });
}

if (el.listaCategoriasGestao) {
  el.listaCategoriasGestao.addEventListener("click", async (e) => {
    const btnDel = e.target.closest("[data-del-cat]");
    if (!btnDel) return;
    const cat = btnDel.dataset.delCat;
    if (!cat || CATEGORIAS_INICIAIS.includes(cat)) return;

    const temItens = estado.cardapio.some((item) => item.categoria === cat);
    if (temItens) {
      alert(`Não é possível remover "${cat}" porque há itens cadastrados nela.`);
      return;
    }

    if (!confirm(`Remover a categoria "${cat}"?`)) return;
    const novasCategorias = estado.categorias.filter((c) => c !== cat);
    if (estado.categoriaAtiva === cat) {
      estado.categoriaAtiva = "Todas";
    }
    await salvarCamposOperacionais({ categorias: novasCategorias });
  });
}

if (el.listaCardapio) {
  el.listaCardapio.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add-id]");
    if (!btn) return;
    const item = estado.cardapio.find((i) => i.id === btn.dataset.addId && i.disponivel);
    if (!item) return;

    const existente = estado.carrinhoQR.find((c) => c.id === item.id);
    if (existente) {
      existente.quantidade += 1;
    } else {
      estado.carrinhoQR.push({
        id: item.id,
        nome: item.nome,
        preco: Number(item.preco) || 0,
        quantidade: 1
      });
    }
    renderizarCarrinhoQR();
  });
}

if (el.carrinhoCliente) {
  el.carrinhoCliente.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-rem-idx]");
    if (!btn) return;
    const idx = Number(btn.dataset.remIdx);
    if (!Number.isNaN(idx)) {
      estado.carrinhoQR.splice(idx, 1);
      renderizarCarrinhoQR();
    }
  });
}

if (el.btnEnviarPedidoQR) {
  el.btnEnviarPedidoQR.addEventListener("click", async () => {
    if (!estado.carrinhoQR.length) {
      alert("Adicione ao menos um item ao pedido antes de enviar.");
      return;
    }

    const { comandas: comandasAtualizadas, mesa } = garantirMesaNasComandas(
      estado.comandas,
      estado.mesaAtual
    );
    const atualMesa = [...comandasAtualizadas[mesa]];
    const novosLancamentos = estado.carrinhoQR.map((item, idx) => ({
      id: `qr-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      nome: item.nome,
      preco: Number(item.preco) || 0,
      quantidade: Number(item.quantidade) || 1,
      responsavel: "Cliente (QR Code)",
      origem: "qr_cliente",
      status: "ativo",
      hora: horaAtual()
    }));

    estado.carrinhoQR = [];
    renderizarCarrinhoQR();

    await salvarCamposOperacionais({
      comandas: {
        ...comandasAtualizadas,
        [mesa]: [...atualMesa, ...novosLancamentos]
      }
    });
  });
}

if (el.formNovoItem) {
  el.formNovoItem.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = el.inputNomeItem.value.trim();
    const categoria = normalizarCategoria(el.selectCatItem.value) || "Bebidas";
    const preco = Number(el.inputPrecoItem.value);
    if (!nome || Number.isNaN(preco) || preco <= 0) return;

    const novoItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      categoria,
      nome,
      preco,
      disponivel: true
    };

    const novasCategorias = estado.categorias.includes(categoria)
      ? estado.categorias
      : [...estado.categorias, categoria];

    el.inputNomeItem.value = "";
    el.inputPrecoItem.value = "";

    await salvarCamposOperacionais({
      categorias: novasCategorias,
      cardapio: [...estado.cardapio, novoItem]
    });
  });
}

if (el.listaGestaoCardapio) {
  el.listaGestaoCardapio.addEventListener("click", async (e) => {
    const btnPreco = e.target.closest("[data-edit-preco]");
    if (btnPreco) {
      const item = estado.cardapio.find((i) => i.id === btnPreco.dataset.editPreco);
      if (!item) return;
      const novoValorStr = prompt(`Novo valor (R$) para "${item.nome}":`, String(item.preco));
      if (novoValorStr === null) return;
      const novoValor = Number(String(novoValorStr).replace(",", "."));
      if (Number.isNaN(novoValor) || novoValor <= 0) {
        alert("Informe um valor válido maior que zero.");
        return;
      }
      const novoCardapio = estado.cardapio.map((i) =>
        i.id === item.id ? { ...i, preco: novoValor } : i
      );
      await salvarCamposOperacionais({ cardapio: novoCardapio });
      return;
    }

    const btnToggle = e.target.closest("[data-toggle-item]");
    if (btnToggle) {
      const novoCardapio = estado.cardapio.map((i) =>
        i.id === btnToggle.dataset.toggleItem ? { ...i, disponivel: !i.disponivel } : i
      );
      await salvarCamposOperacionais({ cardapio: novoCardapio });
      return;
    }

    const btnDel = e.target.closest("[data-del-item]");
    if (btnDel) {
      const item = estado.cardapio.find((i) => i.id === btnDel.dataset.delItem);
      if (!item) return;
      if (!confirm(`Remover "${item.nome}" do cardápio?`)) return;
      const novoCardapio = estado.cardapio.filter((i) => i.id !== item.id);
      await salvarCamposOperacionais({ cardapio: novoCardapio });
    }
  });
}

if (el.formNovoColaborador) {
  el.formNovoColaborador.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = el.inputNomeColaborador.value.trim();
    const funcao = el.inputFuncaoColaborador.value.trim();
    if (!nome || !funcao) return;

    const novoCol = {
      id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nome,
      funcao,
      ativo: true
    };

    el.inputNomeColaborador.value = "";
    el.inputFuncaoColaborador.value = "";
    await salvarCamposOperacionais({
      colaboradores: [...estado.colaboradores, novoCol]
    });
  });
}

if (el.listaColaboradores) {
  el.listaColaboradores.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-toggle-col]");
    if (!btn) return;
    const novosCols = estado.colaboradores.map((c) =>
      c.id === btn.dataset.toggleCol ? { ...c, ativo: !c.ativo } : c
    );
    await salvarCamposOperacionais({ colaboradores: novosCols });
  });
}

if (el.formLancamentoFisico) {
  el.formLancamentoFisico.addEventListener("submit", async (e) => {
    e.preventDefault();
    const itemId = el.selectItemFisico.value;
    const item = estado.cardapio.find((i) => i.id === itemId && i.disponivel);
    if (!item) {
      alert("Selecione um item disponível no cardápio.");
      return;
    }

    const quantidade = Math.max(1, Number(el.inputQtdFisico.value) || 1);
    const responsavel = el.selectColaboradorFisico.value || "Atendimento Físico";
    const { comandas: comandasAtualizadas, mesa } = garantirMesaNasComandas(
      estado.comandas,
      estado.mesaAtual
    );
    const atualMesa = [...comandasAtualizadas[mesa]];

    const lancamento = {
      id: `fis-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nome: item.nome,
      preco: Number(item.preco) || 0,
      quantidade,
      responsavel,
      origem: "equipe_fisico",
      status: "ativo",
      hora: horaAtual()
    };

    el.inputQtdFisico.value = "1";
    await salvarCamposOperacionais({
      comandas: {
        ...comandasAtualizadas,
        [mesa]: [...atualMesa, lancamento]
      }
    });
  });
}

if (el.comandaQuiosqueLista) {
  el.comandaQuiosqueLista.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-cancel-comanda]");
    if (!btn) return;
    const idItem = btn.dataset.cancelComanda;
    const mesa = formatarNomeMesa(estado.mesaAtual);
    const atualMesa = Array.isArray(estado.comandas[mesa]) ? estado.comandas[mesa] : [];
    const alvo = atualMesa.find((it) => it.id === idItem);
    if (!alvo || alvo.status === "cancelado") return;

    const motivo = prompt("Motivo do cancelamento (opcional):", "Cancelado pelo quiosque");
    if (motivo === null) return;

    const novaMesa = atualMesa.map((it) =>
      it.id === idItem
        ? {
            ...it,
            status: "cancelado",
            motivoCancelamento: motivo.trim() || "Cancelado pelo quiosque",
            canceladoEm: horaAtual()
          }
        : it
    );

    await salvarCamposOperacionais({
      comandas: {
        ...estado.comandas,
        [mesa]: novaMesa
      }
    });
  });
}

document.addEventListener("click", async (e) => {
  const btnFechar = e.target.closest("#btn-fechar-comanda-mesa");
  if (!btnFechar) return;

  const mesa = formatarNomeMesa(estado.mesaAtual);
  const itensMesa = estado.comandas[mesa] || [];
  if (!itensMesa.length) return;

  const total = itensMesa
    .filter((it) => it.status !== "cancelado")
    .reduce((acc, it) => acc + it.preco * it.quantidade, 0);

  if (!confirm(`Fechar e limpar todos os lançamentos da ${mesa} (Total: ${formatarMoeda(total)})?`)) {
    return;
  }

  await salvarCamposOperacionais({
    comandas: {
      ...estado.comandas,
      [mesa]: []
    }
  });
});

let eventoInstalacaoPwa = null;
const btnInstalarApp = document.getElementById("btn-instalar-app");

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  eventoInstalacaoPwa = event;
  if (btnInstalarApp) {
    btnInstalarApp.disabled = false;
    btnInstalarApp.textContent = "Instalar Aplicativo";
  }
});

if (btnInstalarApp) {
  btnInstalarApp.addEventListener("click", async () => {
    if (!eventoInstalacaoPwa) {
      alert(
        "O navegador ainda não liberou o prompt automático de instalação. Confira se manifest.json, sw.js, icon-192.png e icon-512.png estão publicados na raiz do repositório e teste pelo menu do navegador (⋮)."
      );
      return;
    }

    eventoInstalacaoPwa.prompt();
    const escolha = await eventoInstalacaoPwa.userChoice;
    if (escolha.outcome === "accepted") {
      btnInstalarApp.textContent = "Aplicativo Instalado";
      btnInstalarApp.disabled = true;
    }
    eventoInstalacaoPwa = null;
  });
}

window.addEventListener("appinstalled", () => {
  eventoInstalacaoPwa = null;
  if (btnInstalarApp) {
    btnInstalarApp.textContent = "Aplicativo Instalado";
    btnInstalarApp.disabled = true;
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      const registro = await navigator.serviceWorker.register("./sw.js", {
        scope: "./"
      });
      await registro.update();
    } catch (erro) {
      console.error("Falha ao registrar Service Worker:", erro);
    }
  });
}

onAuthStateChanged(auth, async (user) => {
  usuarioAdmin = user || null;
  atualizarPainelAuth();
  if (usuarioAdmin) {
    await carregarTodosEstabelecimentos();
  } else {
    listaEstabelecimentos = [];
    renderizarListaEstabelecimentosAdmin();
  }
  renderizarTudo();
});

assinarEstabelecimento();
renderizarTudo();

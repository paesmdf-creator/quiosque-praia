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

const LIMITE_MESAS_BASE = 100;
const VALOR_PADRAO_MESA_EXTRA = 3.0;
const MESA_PADRAO = "Mesa 01";
const PIN_DONO_PADRAO = "0000";
const COMISSAO_PADRAO_PCT = 10;
const CARENCIA_MINIMA_MESES = 6;

const PLANOS_DISPONIVEIS = [
  {
    id: "plano-essencial-6m",
    nome: "Plano Essencial (Carência 6 Meses)",
    faixaMesas: 100,
    valorMensal: 149.0,
    cicloMeses: CARENCIA_MINIMA_MESES,
    descricao: "Até 100 mesas, QR Code, comandas, insumos, comissão separada e fechamento diário."
  },
  {
    id: "plano-temporada-6m",
    nome: "Plano Temporada Pico (Carência 6 Meses)",
    faixaMesas: 120,
    valorMensal: 199.0,
    cicloMeses: CARENCIA_MINIMA_MESES,
    descricao: "Até 120 mesas base + excedente pontual calculado na renovação, ideal para alta movimentação."
  },
  {
    id: "plano-reduzido-6m",
    nome: "Plano Baixa Temporada (Carência 6 Meses)",
    faixaMesas: 60,
    valorMensal: 99.0,
    cicloMeses: CARENCIA_MINIMA_MESES,
    descricao: "Faixa reduzida para períodos de menor movimento sem precisar cancelar a operação."
  }
];

const CATEGORIAS_INICIAIS = ["Bebidas", "Coquetéis", "Porções", "Lanches"];

const CARDAPIO_INICIAL = [
  { id: "beb-1", categoria: "Bebidas", nome: "Água Mineral (500ml)", preco: 6.0, disponivel: true, insumoId: "", baixaPorVenda: 0 },
  { id: "beb-2", categoria: "Bebidas", nome: "Água de Coco Gelada", preco: 10.0, disponivel: true, insumoId: "", baixaPorVenda: 0 },
  { id: "beb-3", categoria: "Bebidas", nome: "Refrigerante Lata", preco: 7.0, disponivel: true, insumoId: "ins-ref-1", baixaPorVenda: 1 },
  { id: "beb-4", categoria: "Bebidas", nome: "Cerveja 600ml", preco: 16.0, disponivel: true, insumoId: "ins-cerv-1", baixaPorVenda: 1 },
  { id: "coq-1", categoria: "Coquetéis", nome: "Caipirinha de Limão", preco: 22.0, disponivel: true, insumoId: "", baixaPorVenda: 0 },
  { id: "coq-2", categoria: "Coquetéis", nome: "Drink Tropical (Sem Álcool)", preco: 19.0, disponivel: true, insumoId: "", baixaPorVenda: 0 },
  { id: "por-1", categoria: "Porções", nome: "Batata Frita Crocante", preco: 34.0, disponivel: true, insumoId: "ins-por-1", baixaPorVenda: 0.5 },
  { id: "por-2", categoria: "Porções", nome: "Isca de Peixe", preco: 54.0, disponivel: true, insumoId: "ins-por-3", baixaPorVenda: 0.5 },
  { id: "por-3", categoria: "Porções", nome: "Camarão ao Alho e Óleo", preco: 68.0, disponivel: true, insumoId: "ins-por-2", baixaPorVenda: 0.5 },
  { id: "lan-1", categoria: "Lanches", nome: "X-Burguer da Praia", preco: 28.0, disponivel: true, insumoId: "", baixaPorVenda: 0 }
];

const PRE_LISTA_INSUMOS = [
  { id: "ins-cerv-1", nome: "Skol", categoria: "Cervejas", unidade: "un", saldo: 24, minimo: 6, consumido: 0 },
  { id: "ins-cerv-2", nome: "Brahma", categoria: "Cervejas", unidade: "un", saldo: 24, minimo: 6, consumido: 0 },
  { id: "ins-cerv-3", nome: "Itaipava", categoria: "Cervejas", unidade: "un", saldo: 24, minimo: 6, consumido: 0 },
  { id: "ins-cerv-4", nome: "Heineken", categoria: "Cervejas", unidade: "un", saldo: 24, minimo: 6, consumido: 0 },
  { id: "ins-cerv-5", nome: "Amstel", categoria: "Cervejas", unidade: "un", saldo: 24, minimo: 6, consumido: 0 },
  { id: "ins-ref-1", nome: "Coca-Cola", categoria: "Refrigerantes", unidade: "un", saldo: 24, minimo: 6, consumido: 0 },
  { id: "ins-ref-2", nome: "Guaraná", categoria: "Refrigerantes", unidade: "un", saldo: 24, minimo: 6, consumido: 0 },
  { id: "ins-ref-3", nome: "Fanta", categoria: "Refrigerantes", unidade: "un", saldo: 24, minimo: 6, consumido: 0 },
  { id: "ins-por-1", nome: "Batata", categoria: "Ingredientes de Porções", unidade: "kg", saldo: 10, minimo: 2, consumido: 0 },
  { id: "ins-por-2", nome: "Camarão", categoria: "Ingredientes de Porções", unidade: "kg", saldo: 5, minimo: 1.5, consumido: 0 },
  { id: "ins-por-3", nome: "Peixe (Tilápia / Filé)", categoria: "Ingredientes de Porções", unidade: "kg", saldo: 8, minimo: 2, consumido: 0 }
];

const COLABORADORES_INICIAIS = [
  {
    id: "col-1",
    nome: "Balcão / Caixa",
    funcao: "Caixa",
    login: "caixa",
    senha: "0000",
    comissaoPct: 0,
    ativo: true
  }
];

function sanitizarId(raw) {
  const limpo = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return limpo || "quiosque-beira-mar";
}

function normalizarLoginSimples(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");
}

function normalizarEmail(raw) {
  return String(raw || "").trim().toLowerCase();
}

function normalizarNomeItemCardapio(nome) {
  return String(nome || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function ehFuncaoCaixa(colaborador) {
  return String(colaborador?.funcao || "").toLowerCase().includes("caixa");
}

function obterEstabelecimentoInicial() {
  const params = new URLSearchParams(window.location.search);
  const daUrl = params.get("loja") || params.get("estabelecimento");
  const salvo = localStorage.getItem("quiosque_praia_estab_ativo");
  return sanitizarId(daUrl || salvo || "quiosque-beira-mar");
}

function adicionarMesesISO(meses = CARENCIA_MINIMA_MESES, baseDate = new Date()) {
  const d = new Date(baseDate.getTime());
  d.setMonth(d.getMonth() + Number(meses || CARENCIA_MINIMA_MESES));
  return d.toISOString().slice(0, 10);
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

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function horaAtual() {
  return new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function extrairIniciais(nome) {
  const partes = String(nome || "")
    .trim()
    .split(/\s+/)
    .filter((p) => !["da", "de", "do", "das", "dos", "e"].includes(p.toLowerCase()));
  if (partes.length >= 2) {
    return (partes[0][0] + partes[1][0]).toUpperCase();
  }
  return (partes[0] || "QP").slice(0, 2).toUpperCase();
}

function criarSvgPaisagemIniciais(iniciais, tamanho = 60) {
  const sig = String(iniciais || "QP").slice(0, 3).toUpperCase();
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${tamanho}" height="${tamanho}" viewBox="0 0 120 120" role="img" aria-label="Marca ${sig}">
      <defs>
        <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="100%" stop-color="#bae6fd"/>
        </linearGradient>
        <linearGradient id="mar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0284c7"/>
          <stop offset="100%" stop-color="#0c3b52"/>
        </linearGradient>
        <linearGradient id="areia" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#fde68a"/>
          <stop offset="100%" stop-color="#e09f1f"/>
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill="url(#ceu)"/>
      <circle cx="90" cy="30" r="14" fill="#fef08a"/>
      <path d="M0 58 Q32 48 64 58 T120 56 L120 84 L0 84 Z" fill="url(#mar)"/>
      <path d="M0 76 Q40 66 80 76 T120 74 L120 120 L0 120 Z" fill="url(#areia)"/>
      <rect x="18" y="34" width="84" height="44" rx="12" fill="rgba(12, 59, 82, 0.82)" stroke="#ffffff" stroke-width="2.5"/>
      <text x="60" y="64" font-family="Arial, sans-serif" font-size="28" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="1">${sig}</text>
    </svg>
  `;
}

function normalizarNomeMesa(valor) {
  if (typeof valor === "number" && Number.isFinite(valor)) {
    const n = Math.max(1, Math.floor(valor));
    return `Mesa ${String(n).padStart(2, "0")}`;
  }
  const txt = String(valor || "").trim();
  if (!txt) return MESA_PADRAO;
  const m = txt.match(/^mesa\s*0*(\d+)$/i);
  if (m) {
    return `Mesa ${String(Math.max(1, Number(m[1]))).padStart(2, "0")}`;
  }
  if (/^\d+$/.test(txt)) {
    return `Mesa ${String(Math.max(1, Number(txt))).padStart(2, "0")}`;
  }
  return txt;
}

function numeroDaMesa(nomeMesa) {
  const m = String(nomeMesa || "").match(/(\d+)/);
  return m ? Number(m[1]) : 1;
}

function estadoPadrao() {
  const hojeISO = new Date().toISOString().slice(0, 10);
  const planoPadrao = PLANOS_DISPONIVEIS[0];
  return {
    identidade: {
      nome: "Quiosque Beira Mar",
      subtitulo: "Cardápio digital e comanda compartilhada da mesa",
      email: ""
    },
    assinatura: {
      status: "ativo",
      planoId: planoPadrao.id,
      planoNome: planoPadrao.nome,
      valorMensalPlano: planoPadrao.valorMensal,
      cicloCarenciaMeses: CARENCIA_MINIMA_MESES,
      dataInicioCarencia: hojeISO,
      dataFimCarencia: adicionarMesesISO(CARENCIA_MINIMA_MESES),
      dataRenovacao: dataMais30DiasISO(),
      limiteBaseMesas: planoPadrao.faixaMesas,
      valorMesaExtra: VALOR_PADRAO_MESA_EXTRA,
      mesasExcedentesPontuais: 0,
      historicoExcedentes: [],
      ultimaEscolhaAdm: null
    },
    pinDono: PIN_DONO_PADRAO,
    categorias: [...CATEGORIAS_INICIAIS],
    cardapio: CARDAPIO_INICIAL.map((i) => ({ ...i })),
    insumos: PRE_LISTA_INSUMOS.map((i) => ({ ...i })),
    colaboradores: COLABORADORES_INICIAIS.map((c) => ({ ...c })),
    comandas: {},
    comissoesMesas: {},
    pedidos: [],
    despesas: [],
    fechamentos: [],
    ultimaAtualizacao: ""
  };
}

function normalizarDadosDoc(raw = {}) {
  const base = estadoPadrao();
  const ass = raw.assinatura && typeof raw.assinatura === "object" ? raw.assinatura : {};
  const comandasRaw = raw.comandas && typeof raw.comandas === "object" ? raw.comandas : {};
  const comandasNorm = {};
  Object.entries(comandasRaw).forEach(([mesa, itens]) => {
    comandasNorm[normalizarNomeMesa(mesa)] = Array.isArray(itens) ? itens : [];
  });

  const comissoesRaw = raw.comissoesMesas && typeof raw.comissoesMesas === "object" ? raw.comissoesMesas : {};
  const comissoesNorm = {};
  Object.entries(comissoesRaw).forEach(([mesa, cfg]) => {
    const mesaNorm = normalizarNomeMesa(mesa);
    comissoesNorm[mesaNorm] = {
      ativa: cfg?.ativa !== false,
      percentual: Number(cfg?.percentual ?? COMISSAO_PADRAO_PCT),
      alteradoPor: cfg?.alteradoPor || "",
      alteradoEm: cfg?.alteradoEm || ""
    };
  });

  const colsNorm =
    Array.isArray(raw.colaboradores) && raw.colaboradores.length
      ? raw.colaboradores.map((c, idx) => {
          const funcao = c.funcao || "Atendimento";
          const pctPadrao = funcao.toLowerCase().includes("caixa") ? 0 : COMISSAO_PADRAO_PCT;
          return {
            id: c.id || `col-${idx + 1}`,
            nome: c.nome || "Atendente",
            funcao,
            login: normalizarLoginSimples(c.login || c.nome || `atendente${idx + 1}`),
            senha: String(c.senha ?? c.pin ?? "1234").trim(),
            comissaoPct: Number.isFinite(Number(c.comissaoPct)) ? Math.max(0, Number(c.comissaoPct)) : pctPadrao,
            ativo: c.ativo !== false
          };
        })
      : base.colaboradores.map((c) => ({ ...c }));

  const identRaw = raw.identidade && typeof raw.identidade === "object" ? raw.identidade : {};
  const cicloCarenciaMeses = Math.max(CARENCIA_MINIMA_MESES, Number(ass.cicloCarenciaMeses || CARENCIA_MINIMA_MESES));
  const dataInicioCarencia = /^\d{4}-\d{2}-\d{2}$/.test(ass.dataInicioCarencia || "")
    ? ass.dataInicioCarencia
    : base.assinatura.dataInicioCarencia;
  const dataFimCarencia = /^\d{4}-\d{2}-\d{2}$/.test(ass.dataFimCarencia || "")
    ? ass.dataFimCarencia
    : adicionarMesesISO(cicloCarenciaMeses, new Date(`${dataInicioCarencia}T12:00:00`));

  return {
    identidade: {
      ...base.identidade,
      ...identRaw,
      email: normalizarEmail(identRaw.email || "")
    },
    assinatura: {
      ...base.assinatura,
      ...ass,
      planoId: ass.planoId || base.assinatura.planoId,
      planoNome: ass.planoNome || base.assinatura.planoNome,
      valorMensalPlano: Number(ass.valorMensalPlano ?? base.assinatura.valorMensalPlano) || base.assinatura.valorMensalPlano,
      cicloCarenciaMeses,
      dataInicioCarencia,
      dataFimCarencia,
      limiteBaseMesas: Number(ass.limiteBaseMesas ?? LIMITE_MESAS_BASE) || LIMITE_MESAS_BASE,
      valorMesaExtra: Number(ass.valorMesaExtra ?? VALOR_PADRAO_MESA_EXTRA) || VALOR_PADRAO_MESA_EXTRA,
      mesasExcedentesPontuais: Math.max(0, Number(ass.mesasExcedentesPontuais || 0)),
      historicoExcedentes: Array.isArray(ass.historicoExcedentes) ? ass.historicoExcedentes : [],
      ultimaEscolhaAdm: ass.ultimaEscolhaAdm || null
    },
    pinDono: String(raw.pinDono || PIN_DONO_PADRAO),
    categorias: Array.isArray(raw.categorias) && raw.categorias.length ? raw.categorias : [...base.categorias],
    cardapio: Array.isArray(raw.cardapio) && raw.cardapio.length ? raw.cardapio : [...base.cardapio],
    insumos: Array.isArray(raw.insumos) ? raw.insumos : [...base.insumos],
    colaboradores: colsNorm,
    comandas: comandasNorm,
    comissoesMesas: comissoesNorm,
    pedidos: Array.isArray(raw.pedidos) ? raw.pedidos : [],
    despesas: Array.isArray(raw.despesas) ? raw.despesas : [],
    fechamentos: Array.isArray(raw.fechamentos) ? raw.fechamentos : [],
    ultimaAtualizacao: String(raw.ultimaAtualizacao || "")
  };
}

let estabelecimentoId = obterEstabelecimentoInicial();
let usuarioAdmin = null;
let unsubscribeDoc = null;
let listaEstabelecimentos = [];
let modoModalAcesso = "quiosque";
let financeiroLiberado = false;
let eventoInstalacao = null;
let atendenteSessao = null;
let somAlertaAtivo = true;
let idsPendentesConhecidos = new Set();
let primeiraCargaSnapshot = true;

let estado = {
  ...estadoPadrao(),
  mesaAtual: MESA_PADRAO,
  categoriaAtiva: "Todas",
  modoQuiosque: false,
  carrinhoQR: []
};

const el = {
  logoBox: document.getElementById("logo-quiosque-box"),
  tituloQuiosque: document.getElementById("nome-quiosque-titulo"),
  subtituloQuiosque: document.getElementById("subtitulo-quiosque"),
  labelMesaTopo: document.getElementById("label-mesa-topo"),
  labelMesaCardapio: document.getElementById("label-mesa-cardapio"),
  labelMesaQuiosque: document.getElementById("label-mesa-quiosque"),
  bannerBloqueado: document.getElementById("banner-servico-bloqueado"),
  btnAlternarModo: document.getElementById("btn-alternar-modo"),
  btnVoltarCliente: document.getElementById("btn-voltar-cliente"),
  visaoCliente: document.getElementById("visao-cliente"),
  visaoQuiosque: document.getElementById("visao-quiosque"),
  seletorMesa: document.getElementById("seletor-mesa"),
  inputMesaManual: document.getElementById("input-mesa-manual"),
  infoMesasEmUso: document.getElementById("info-mesas-em-uso"),
  infoCotaBaseMesas: document.getElementById("info-cota-base-mesas"),
  infoExcedentePontual: document.getElementById("info-excedente-pontual"),
  btnSolicitarMaisMesas: document.getElementById("btn-solicitar-mais-mesas"),
  resumoSolicitacaoMesas: document.getElementById("resumo-solicitacao-mesas"),
  barraCategorias: document.getElementById("barra-categorias"),
  listaCardapio: document.getElementById("lista-cardapio"),
  carrinhoCliente: document.getElementById("carrinho-cliente"),
  btnEnviarPedidoQR: document.getElementById("btn-enviar-pedido-qr"),
  comandaClienteLista: document.getElementById("comanda-cliente-lista"),
  comandaClienteTotal: document.getElementById("comanda-cliente-total"),
  comandaQuiosqueLista: document.getElementById("comanda-quiosque-lista"),
  comandaQuiosqueTotal: document.getElementById("comanda-quiosque-total"),
  btnLimparComanda: document.getElementById("btn-limpar-comanda"),
  formLancamentoFisico: document.getElementById("form-lancamento-fisico"),
  selectItemFisico: document.getElementById("select-item-fisico"),
  inputQtdFisico: document.getElementById("input-qtd-fisico"),
  selectColaboradorFisico: document.getElementById("select-colaborador-fisico"),
  formNovaCategoria: document.getElementById("form-nova-categoria"),
  inputNomeCategoria: document.getElementById("input-nome-categoria"),
  listaCategoriasGestao: document.getElementById("lista-categorias-gestao"),
  formNovoItem: document.getElementById("form-novo-item"),
  inputNomeItem: document.getElementById("input-nome-item"),
  selectCatItem: document.getElementById("select-cat-item"),
  inputPrecoItem: document.getElementById("input-preco-item"),
  selectInsumoItem: document.getElementById("select-insumo-item"),
  inputBaixaInsumo: document.getElementById("input-baixa-insumo"),
  listaGestaoCardapio: document.getElementById("lista-gestao-cardapio"),
  btnCarregarPrelistaInsumos: document.getElementById("btn-carregar-prelista-insumos"),
  formNovoInsumo: document.getElementById("form-novo-insumo"),
  inputNomeInsumo: document.getElementById("input-nome-insumo"),
  selectCatInsumo: document.getElementById("select-cat-insumo"),
  inputUnidadeInsumo: document.getElementById("input-unidade-insumo"),
  inputSaldoInsumo: document.getElementById("input-saldo-insumo"),
  inputMinimoInsumo: document.getElementById("input-minimo-insumo"),
  graficoSaldoMinimo: document.getElementById("grafico-saldo-minimo"),
  graficoConsumoPeriodo: document.getElementById("grafico-consumo-periodo"),
  listaInsumosGestao: document.getElementById("lista-insumos-gestao"),
  formNovoColaborador: document.getElementById("form-novo-colaborador"),
  inputNomeColaborador: document.getElementById("input-nome-colaborador"),
  inputFuncaoColaborador: document.getElementById("input-funcao-colaborador"),
  listaColaboradores: document.getElementById("lista-colaboradores"),
  boxQrCentral: document.getElementById("box-qr-central"),
  inputPinDonoLogin: document.getElementById("input-pin-dono-login"),
  btnAbrirFinanceiroDono: document.getElementById("btn-abrir-financeiro-dono"),
  areaFinanceiroDono: document.getElementById("area-financeiro-dono"),
  finFaturamentoBruto: document.getElementById("fin-faturamento-bruto"),
  finTotalDespesas: document.getElementById("fin-total-despesas"),
  finSaldoLiquido: document.getElementById("fin-saldo-liquido"),
  formNovaDespesa: document.getElementById("form-nova-despesa"),
  inputDescDespesa: document.getElementById("input-desc-despesa"),
  inputValorDespesa: document.getElementById("input-valor-despesa"),
  listaDespesasDono: document.getElementById("lista-despesas-dono"),
  btnEncerrarExpediente: document.getElementById("btn-encerrar-expediente"),
  listaFechamentosDono: document.getElementById("lista-fechamentos-dono"),
  secaoAdminGeral: document.getElementById("secao-admin-geral"),
  btnSairAdmin: document.getElementById("btn-sair-admin"),
  btnInstalarApp: document.getElementById("btn-instalar-app"),
  labelEstabAtivo: document.getElementById("label-estab-ativo"),
  btnAtualizarListaEstab: document.getElementById("btn-atualizar-lista-estab"),
  inputIdEstabelecimento: document.getElementById("input-id-estabelecimento"),
  inputNomeQuiosque: document.getElementById("input-nome-quiosque"),
  inputValorMesaExtra: document.getElementById("input-valor-mesa-extra"),
  inputDataRenovacao: document.getElementById("input-data-renovacao"),
  selectStatusAssinatura: document.getElementById("select-status-assinatura"),
  btnSalvarIdentidade: document.getElementById("btn-salvar-identidade"),
  listaEstabelecimentosAdmin: document.getElementById("lista-estabelecimentos-admin"),
  modalLogin: document.getElementById("modal-login-admin"),
  tituloModalAcesso: document.getElementById("titulo-modal-acesso"),
  textoModalAcesso: document.getElementById("texto-modal-acesso"),
  inputEmailAdmin: document.getElementById("input-email-admin"),
  inputSenhaAdmin: document.getElementById("input-senha-admin"),
  erroPinModal: document.getElementById("erro-pin-modal"),
  btnEntrarGoogle: document.getElementById("btn-entrar-google"),
  btnCancelarPinModal: document.getElementById("btn-cancelar-pin-modal"),
  btnConfirmarPinModal: document.getElementById("btn-confirmar-pin-modal"),
  avisoToast: document.getElementById("aviso-toast")
};

function mostrarAviso(msg) {
  if (!el.avisoToast) return;
  el.avisoToast.textContent = msg;
  el.avisoToast.classList.add("visivel");
  clearTimeout(mostrarAviso._t);
  mostrarAviso._t = setTimeout(() => el.avisoToast.classList.remove("visivel"), 3200);
}

function podeGerenciarCardapioAdm() {
  return Boolean(usuarioAdmin || financeiroLiberado);
}

function extrairItensCandidatosDeTexto(textoBruto = "") {
  const linhas = String(textoBruto || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const candidatos = [];
  linhas.forEach((linha) => {
    const matchPreco = linha.match(/(?:R\$\s*)?(\d{1,3}(?:[.,]\d{2}))\s*$/i);
    if (!matchPreco) return;

    const preco = Number(matchPreco[1].replace(",", "."));
    const nomeLimpo = linha
      .replace(matchPreco[0], "")
      .replace(/[-–—•·|]+$/g, "")
      .trim();

    if (nomeLimpo.length >= 2 && preco > 0) {
      candidatos.push({
        nome: nomeLimpo,
        preco,
        categoria: estado.categorias?.[0] || "Bebidas"
      });
    }
  });

  return candidatos;
}

async function lerImagemCardapioFisico(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const img = new Image();
      img.onload = async () => {
        let textoOcr = "";
        if (window.Tesseract && typeof window.Tesseract.recognize === "function") {
          try {
            const res = await window.Tesseract.recognize(dataUrl, "por");
            textoOcr = res?.data?.text || "";
          } catch {
            textoOcr = "";
          }
        }
        resolve({ dataUrl, largura: img.width, altura: img.height, textoOcr });
      };
      img.onerror = reject;
      img.src = dataUrl;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function garantirBlocoImportacaoImagemAdm() {
  if (!el.formNovoItem?.parentElement || document.getElementById("bloco-cardapio-imagem-adm")) return;

  const box = document.createElement("div");
  box.id = "bloco-cardapio-imagem-adm";
  box.style.marginTop = "14px";
  box.style.padding = "12px";
  box.style.borderRadius = "10px";
  box.style.background = "#f8fafc";
  box.style.border = "1px solid #cbd5e1";
  box.innerHTML = `
    <strong>Digitalizar Cardápio Físico por Imagem (Somente ADM do Quiosque)</strong>
    <p class="dica-transparencia" style="margin:4px 0 8px;">
      Copie/fotografe o cardápio local para interpretar os itens e criar o modelo digital sem duplicar o que já existe. O acréscimo manual de produtos e valores acima continua ativo.
    </p>
    <input type="file" id="input-imagem-cardapio-adm" accept="image/*" />
    <div id="preview-imagem-cardapio-adm" style="margin-top:8px;"></div>
    <div id="lista-candidatos-imagem-adm" style="margin-top:8px;"></div>
    <button type="button" class="btn btn-principal btn-sm" id="btn-importar-candidatos-adm" style="margin-top:8px;display:none;">
      Adicionar Itens Novos (Sem Duplicar)
    </button>
  `;

  el.formNovoItem.insertAdjacentElement("afterend", box);

  let candidatosPendentes = [];
  const inpFile = document.getElementById("input-imagem-cardapio-adm");
  const previewBox = document.getElementById("preview-imagem-cardapio-adm");
  const candBox = document.getElementById("lista-candidatos-imagem-adm");
  const btnImportar = document.getElementById("btn-importar-candidatos-adm");

  function renderizarCandidatos() {
    if (!candBox) return;
    if (!candidatosPendentes.length) {
      candBox.innerHTML = `<p class="dica-transparencia">Nenhum item válido encontrado.</p>`;
      if (btnImportar) btnImportar.style.display = "none";
      return;
    }

    candBox.innerHTML = candidatosPendentes
      .map(
        (c) => `
        <div class="linha-comanda" style="background:#fff;border-radius:8px;padding:6px 8px;margin-top:4px;">
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
            <input type="checkbox" data-cand-check="${c.id}" ${c.duplicado ? "disabled" : c.selecionado ? "checked" : ""} />
            <span><strong>${c.nome}</strong> — ${formatarMoeda(c.preco)}</span>
          </label>
          <span class="dica-transparencia" style="color:${c.duplicado ? "#991b1b" : "#166534"};font-weight:700;">
            ${c.duplicado ? "Já existe (sem duplicar)" : "Novo item"}
          </span>
        </div>
      `
      )
      .join("");

    candBox.querySelectorAll("[data-cand-check]").forEach((chk) => {
      chk.addEventListener("change", () => {
        const alvo = candidatosPendentes.find((x) => x.id === chk.dataset.candCheck);
        if (alvo && !alvo.duplicado) alvo.selecionado = chk.checked;
      });
    });

    const temNovo = candidatosPendentes.some((c) => !c.duplicado && c.selecionado);
    if (btnImportar) btnImportar.style.display = temNovo ? "inline-block" : "none";
  }

  inpFile?.addEventListener("change", async (e) => {
    if (!podeGerenciarCardapioAdm()) {
      mostrarAviso("Apenas o ADM do quiosque pode importar cardápio por imagem.");
      inpFile.value = "";
      return;
    }

    const file = e.target.files?.[0];
    if (!file) return;

    const leitura = await lerImagemCardapioFisico(file);
    const nomesExistentes = new Set(
      (estado.cardapio || []).map((i) => normalizarNomeItemCardapio(i.nome))
    );

    const extraidos = extrairItensCandidatosDeTexto(leitura.textoOcr);
    candidatosPendentes = extraidos.map((c, idx) => {
      const chave = normalizarNomeItemCardapio(c.nome);
      const duplicado = !chave || nomesExistentes.has(chave);
      return {
        id: `cand-${idx}`,
        nome: c.nome,
        preco: c.preco,
        categoria: estado.categorias?.[0] || c.categoria,
        duplicado,
        selecionado: !duplicado
      };
    });

    if (previewBox) {
      previewBox.innerHTML = `
        <img src="${leitura.dataUrl}" alt="Prévia do cardápio físico" style="max-width:180px;max-height:130px;border-radius:8px;border:1px solid #cbd5e1;" />
        <div class="dica-transparencia">Imagem carregada (${leitura.largura}x${leitura.altura}px).</div>
      `;
    }

    if (!candBox) return;

    if (!candidatosPendentes.length) {
      candBox.innerHTML = `
        <div class="dica-transparencia" style="color:#92400e;">
          Nenhum item com preço reconhecido automaticamente nesta imagem. Você pode adicionar manualmente acima ou colar linhas no formato <code>Nome do Item - 25,00</code>:
        </div>
        <textarea id="textarea-fallback-cardapio-adm" rows="3" placeholder="Ex: Porção de Lula - 48,00&#10;Suco Natural - 12,00" style="width:100%;margin-top:6px;"></textarea>
        <button type="button" class="btn btn-sm btn-principal" id="btn-processar-texto-adm" style="margin-top:6px;">Interpretar Linhas</button>
      `;
      if (btnImportar) btnImportar.style.display = "none";

      document.getElementById("btn-processar-texto-adm")?.addEventListener("click", () => {
        if (!podeGerenciarCardapioAdm()) {
          mostrarAviso("Apenas o ADM do quiosque pode executar esta ação.");
          return;
        }
        const txt = document.getElementById("textarea-fallback-cardapio-adm")?.value || "";
        const linhasManuais = extrairItensCandidatosDeTexto(txt);
        const setAtual = new Set((estado.cardapio || []).map((i) => normalizarNomeItemCardapio(i.nome)));
        candidatosPendentes = linhasManuais.map((c, idx) => ({
          id: `cand-${idx}`,
          nome: c.nome,
          preco: c.preco,
          categoria: estado.categorias?.[0] || c.categoria,
          duplicado: setAtual.has(normalizarNomeItemCardapio(c.nome)),
          selecionado: !setAtual.has(normalizarNomeItemCardapio(c.nome))
        }));
        renderizarCandidatos();
      });
      return;
    }

    renderizarCandidatos();
  });

  btnImportar?.addEventListener("click", async () => {
    if (!podeGerenciarCardapioAdm()) {
      mostrarAviso("Apenas o ADM do quiosque pode importar itens do cardápio.");
      return;
    }

    const nomesExistentes = new Set(
      (estado.cardapio || []).map((i) => normalizarNomeItemCardapio(i.nome))
    );

    const novosItens = [];
    candidatosPendentes.forEach((c) => {
      const chave = normalizarNomeItemCardapio(c.nome);
      if (c.duplicado || !c.selecionado || !chave || nomesExistentes.has(chave)) return;
      nomesExistentes.add(chave);
      novosItens.push({
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        nome: c.nome,
        categoria: c.categoria || estado.categorias?.[0] || "Bebidas",
        preco: Number(c.preco) || 0,
        disponivel: true,
        insumoId: "",
        baixaPorVenda: 0
      });
    });

    if (!novosItens.length) {
      mostrarAviso("Nenhum item novo para adicionar (duplicidades evitadas).");
      return;
    }

    await salvarCampos({ cardapio: [...estado.cardapio, ...novosItens] });
    candidatosPendentes = [];
    if (candBox) candBox.innerHTML = "";
    if (previewBox) previewBox.innerHTML = "";
    if (inpFile) inpFile.value = "";
    if (btnImportar) btnImportar.style.display = "none";
    mostrarAviso(`${novosItens.length} item(ns) adicionado(s) ao cardápio digital sem duplicar.`);
  });
}

function validarAlteracaoDataAssinatura(novaDataRenovacao, novaDataFimCarencia = null) {
  const hojeISO = new Date().toISOString().slice(0, 10);
  const fimAtual = estado.assinatura?.dataFimCarencia || adicionarMesesISO(CARENCIA_MINIMA_MESES);
  const dentroCarencia = hojeISO <= fimAtual;

  if (novaDataFimCarencia && novaDataFimCarencia !== fimAtual) {
    if (!usuarioAdmin) {
      mostrarAviso(`Trava de segurança: apenas o ADM Geral pode alterar a data de carência (fim em ${formatarDataBR(fimAtual)}).`);
      return false;
    }
  }

  if (novaDataRenovacao && novaDataRenovacao !== estado.assinatura?.dataRenovacao) {
    if (!usuarioAdmin && dentroCarencia) {
      mostrarAviso(`Trava de segurança: o ciclo atual possui carência até ${formatarDataBR(fimAtual)}. Alteração de data bloqueada.`);
      return false;
    }
    if (!usuarioAdmin) {
      mostrarAviso("Trava de segurança: apenas o ADM Geral pode alterar a data de renovação.");
      return false;
    }
  }

  return true;
}

function dentroDaCarenciaAtual() {
  const hojeISO = new Date().toISOString().slice(0, 10);
  const fim = estado.assinatura?.dataFimCarencia || adicionarMesesISO(CARENCIA_MINIMA_MESES);
  return hojeISO <= fim;
}

function garantirBlocoPlanosETrava() {
  if (document.getElementById("bloco-planos-carencia")) return;
  const ancoragem = el.secaoAdminGeral || el.areaFinanceiroDono || el.visaoQuiosque;
  if (!ancoragem?.parentElement) return;

  const bloco = document.createElement("section");
  bloco.id = "bloco-planos-carencia";
  bloco.className = "painel-card";
  bloco.style.marginTop = "16px";
  bloco.style.padding = "16px";
  bloco.style.borderRadius = "12px";
  bloco.style.background = "#ffffff";
  bloco.style.border = "1px solid #cbd5e1";
  bloco.innerHTML = `<div id="conteudo-planos-carencia"></div>`;
  ancoragem.insertAdjacentElement("beforebegin", bloco);
}

function renderizarQuadroPlanosEValores() {
  garantirBlocoPlanosETrava();
  const container = document.getElementById("conteudo-planos-carencia");
  if (!container) return;

  const ass = estado.assinatura || {};
  const planoAtualId = ass.planoId || PLANOS_DISPONIVEIS[0].id;
  const planoAtual = PLANOS_DISPONIVEIS.find((p) => p.id === planoAtualId) || PLANOS_DISPONIVEIS[0];
  const emCarencia = dentroDaCarenciaAtual();
  const { excessoReal, valorExcedente } = calcularExcedenteAtual();

  const cardsHtml = PLANOS_DISPONIVEIS.map((plano) => {
    const selecionado = plano.id === planoAtual.id;
    return `
      <div style="flex:1;min-width:220px;padding:12px;border-radius:10px;border:2px solid ${selecionado ? "#0284c7" : "#e2e8f0"};background:${selecionado ? "#f0f9ff" : "#f8fafc"};">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong>${plano.nome}</strong>
          ${selecionado ? `<span style="font-size:12px;font-weight:800;color:#0369a1;">ATUAL</span>` : ""}
        </div>
        <div style="font-size:18px;font-weight:900;color:#0f172a;margin:6px 0;">${formatarMoeda(plano.valorMensal)}/mês</div>
        <div class="dica-transparencia">Capacidade base: <strong>${plano.faixaMesas} mesas</strong> • Carência: <strong>${plano.cicloMeses} meses</strong></div>
        <p class="dica-transparencia" style="margin-top:6px;">${plano.descricao}</p>
        <button
          type="button"
          class="btn btn-sm ${selecionado ? "" : "btn-principal"}"
          style="margin-top:8px;"
          data-escolher-plano="${plano.id}"
        >
          ${selecionado ? "Plano Escolhido" : "Escolher Este Plano"}
        </button>
      </div>
    `;
  }).join("");

  const resumoEnvioAdm = ass.ultimaEscolhaAdm
    ? `Última escolha registrada: <strong>${ass.ultimaEscolhaAdm.planoNome}</strong> (${formatarMoeda(ass.ultimaEscolhaAdm.valorMensal)}/mês) em ${ass.ultimaEscolhaAdm.registradoEm}.`
    : "O resultado escolhido aqui fica salvo no registro do estabelecimento para o seu acompanhamento.";

  container.innerHTML = `
    <h3 style="margin-bottom:6px;">Planos, Carência Mínima de 6 Meses e Trava de Datas</h3>
    <p class="dica-transparencia" style="margin-bottom:10px;">
      Para evitar cancelamento na baixa temporada, o plano tem <strong>carência mínima de ${CARENCIA_MINIMA_MESES} meses</strong> (sem troca livre mês a mês) permitindo adequar a faixa conforme a operação. Excedentes pontuais de mesa são somados na renovação.
    </p>
    <div style="padding:10px;border-radius:8px;background:#fefce8;border:1px solid #facc15;margin-bottom:12px;font-size:13px;">
      <strong>Plano ativo:</strong> ${ass.planoNome || planoAtual.nome} • <strong>Base:</strong> ${ass.limiteBaseMesas || planoAtual.faixaMesas} mesas •
      <strong>Carência até:</strong> <strong>${formatarDataBR(ass.dataFimCarencia)}</strong> (${emCarencia ? "Em carência — alteração de data bloqueada sem ADM Geral" : "Carência concluída"}) •
      <strong>Excedente pontual:</strong> ${excessoReal} mesa(s) (+${formatarMoeda(valorExcedente)})
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px;">${cardsHtml}</div>
    <div class="dica-transparencia">${resumoEnvioAdm}</div>
  `;

  container.querySelectorAll("[data-escolher-plano]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const planoId = btn.dataset.escolherPlano;
      const escolhido = PLANOS_DISPONIVEIS.find((p) => p.id === planoId);
      if (!escolhido) return;

      const assAtual = estado.assinatura || {};
      const hojeISO = new Date().toISOString().slice(0, 10);
      const jaTevePlano = Boolean(assAtual.ultimaEscolhaAdm || assAtual.dataInicioCarencia);

      if (jaTevePlano && dentroDaCarenciaAtual() && !usuarioAdmin && escolhido.id !== assAtual.planoId) {
        const confirmarAjuste = confirm(
          `Este estabelecimento está no ciclo de carência até ${formatarDataBR(assAtual.dataFimCarencia)}.\n` +
          `A data de carência e renovação permanece travada pela segurança do sistema.\n` +
          `Deseja registrar a preferência por "${escolhido.nome}" (${formatarMoeda(escolhido.valorMensal)}/mês) para o ADM revisar?`
        );
        if (!confirmarAjuste) return;
      }

      const dataInicio = assAtual.dataInicioCarencia || hojeISO;
      const dataFimTravada = assAtual.dataFimCarencia || adicionarMesesISO(CARENCIA_MINIMA_MESES, new Date(`${dataInicio}T12:00:00`));

      const escolhaResumo = {
        planoId: escolhido.id,
        planoNome: escolhido.nome,
        valorMensal: escolhido.valorMensal,
        faixaMesas: escolhido.faixaMesas,
        cicloCarenciaMeses: CARENCIA_MINIMA_MESES,
        dataFimCarencia: dataFimTravada,
        registradoEm: new Date().toLocaleString("pt-BR")
      };

      await salvarCampos({
        assinatura: {
          ...assAtual,
          planoId: escolhido.id,
          planoNome: escolhido.nome,
          valorMensalPlano: escolhido.valorMensal,
          limiteBaseMesas: escolhido.faixaMesas,
          cicloCarenciaMeses: CARENCIA_MINIMA_MESES,
          dataInicioCarencia: dataInicio,
          dataFimCarencia: dataFimTravada,
          ultimaEscolhaAdm: escolhaResumo
        },
        ultimaAtualizacao: new Date().toISOString()
      });

      mostrarAviso(`Escolha registrada (${escolhido.nome}). Data de carência mantida em ${formatarDataBR(dataFimTravada)}.`);
    });
  });
}

function verificarAlertaInsumos(itens = []) {
  const alertasCriticos = [];
  const alertasMinimo = [];

  (Array.isArray(itens) ? itens : []).forEach((venda) => {
    const itemCard = (estado.cardapio || []).find(
      (c) => c.nome === venda.nome || c.id === venda.itemId
    );
    if (!itemCard || !itemCard.insumoId || !(Number(itemCard.baixaPorVenda) > 0)) return;

    const ins = (estado.insumos || []).find((i) => i.id === itemCard.insumoId);
    if (!ins) return;

    const qtdNecessaria = Number(itemCard.baixaPorVenda) * Number(venda.quantidade || 1);
    const saldoAtual = Number(ins.saldo || 0);
    const minimoAtual = Number(ins.minimo || 0);

    if (saldoAtual <= 0 || saldoAtual < qtdNecessaria) {
      alertasCriticos.push(`${ins.nome} (saldo: ${saldoAtual} ${ins.unidade}, necessário: ${qtdNecessaria} ${ins.unidade})`);
    } else if (saldoAtual - qtdNecessaria <= minimoAtual) {
      alertasMinimo.push(`${ins.nome} (restará ${Number((saldoAtual - qtdNecessaria).toFixed(2))} ${ins.unidade} • mín. ${minimoAtual})`);
    }
  });

  if (alertasCriticos.length) {
    return confirm(
      `Atenção — Insumo sem saldo suficiente:\n• ${alertasCriticos.join("\n• ")}\n\nDeseja prosseguir mesmo assim?`
    );
  }

  if (alertasMinimo.length) {
    mostrarAviso(`Estoque no limite: ${alertasMinimo.join(" | ")}`);
  }

  return true;
}

window.addEventListener("offline", () => {
  mostrarAviso("Sem conexão com a internet. Aguarde a rede voltar para sincronizar.");
});

window.addEventListener("online", () => {
  mostrarAviso("Conexão com a internet restabelecida.");
});

function tocarAlertaNovoPedido() {
  if (!somAlertaAtivo) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
    setTimeout(() => ctx.close().catch(() => {}), 250);
  } catch {
    // Bloqueio automático de áudio antes da primeira interação do usuário
  }
}

function verificarNovosPedidosPendentes(pedidos = []) {
  const pendentesAtuais = Array.isArray(pedidos) ? pedidos.filter((p) => p.status === "pendente") : [];
  const idsAtuais = new Set(pendentesAtuais.map((p) => p.id));

  if (primeiraCargaSnapshot) {
    idsPendentesConhecidos = idsAtuais;
    primeiraCargaSnapshot = false;
    return;
  }

  const chegouNovo = pendentesAtuais.some((p) => !idsPendentesConhecidos.has(p.id));
  idsPendentesConhecidos = idsAtuais;
  if (chegouNovo) {
    tocarAlertaNovoPedido();
  }
}

function garantirCampoEmailQuiosque() {
  if (!el.inputNomeQuiosque || document.getElementById("input-email-quiosque")) return;
  const inputEmail = document.createElement("input");
  inputEmail.type = "email";
  inputEmail.id = "input-email-quiosque";
  inputEmail.placeholder = "E-mail do quiosque (ex: quiosque@email.com)";
  inputEmail.autocomplete = "off";
  inputEmail.style.marginTop = "8px";
  el.inputNomeQuiosque.insertAdjacentElement("afterend", inputEmail);
}

function garantirCamposCadastroColaborador() {
  if (!el.formNovoColaborador || document.getElementById("input-login-colaborador")) return;
  const wrap = document.createElement("div");
  wrap.style.display = "flex";
  wrap.style.gap = "8px";
  wrap.style.flexWrap = "wrap";
  wrap.style.marginTop = "8px";
  wrap.innerHTML = `
    <input type="text" id="input-login-colaborador" placeholder="Login simples (ex: jose)" autocomplete="off" style="flex:1;min-width:140px;" />
    <input type="password" id="input-senha-colaborador" placeholder="Senha / PIN (ex: 1234)" autocomplete="off" style="flex:1;min-width:140px;" />
    <input type="number" id="input-comissao-colaborador" placeholder="Comissão %" value="10" min="0" max="100" step="0.5" style="width:115px;" />
  `;
  const submitBtn = el.formNovoColaborador.querySelector("button[type='submit']");
  if (submitBtn) {
    el.formNovoColaborador.insertBefore(wrap, submitBtn);
  } else {
    el.formNovoColaborador.appendChild(wrap);
  }
}

function obterResponsavelComissionadoDaMesa(mesa, atendenteOperador = null) {
  const mesaNorm = normalizarNomeMesa(mesa);
  const itensMesa = Array.isArray(estado.comandas?.[mesaNorm]) ? estado.comandas[mesaNorm] : [];

  for (let i = itensMesa.length - 1; i >= 0; i--) {
    const resp = String(itensMesa[i]?.responsavel || "").trim();
    if (resp && !resp.toLowerCase().includes("caixa") && !resp.toLowerCase().includes("qr code")) {
      return resp;
    }
  }

  if (atendenteOperador && !ehFuncaoCaixa(atendenteOperador)) {
    return `${atendenteOperador.nome} (${atendenteOperador.funcao})`;
  }

  const colCombo = (estado.colaboradores || []).find(
    (c) => `${c.nome} (${c.funcao})` === el.selectColaboradorFisico?.value
  );
  if (colCombo && !ehFuncaoCaixa(colCombo)) {
    return `${colCombo.nome} (${colCombo.funcao})`;
  }

  return atendenteOperador
    ? `${atendenteOperador.nome} (${atendenteOperador.funcao})`
    : "Atendimento da Mesa";
}

function garantirBarraAtendenteAtivo() {
  if (!el.comandaQuiosqueLista?.parentElement || document.getElementById("barra-atendente-ativo")) return;
  const barra = document.createElement("div");
  barra.id = "barra-atendente-ativo";
  barra.style.padding = "10px";
  barra.style.borderRadius = "10px";
  barra.style.background = "#f0f9ff";
  barra.style.border = "1px solid #7dd3fc";
  barra.style.marginBottom = "12px";
  barra.style.display = "flex";
  barra.style.justifyContent = "space-between";
  barra.style.alignItems = "center";
  barra.style.flexWrap = "wrap";
  barra.style.gap = "8px";
  barra.innerHTML = `
    <div id="info-atendente-ativo"><strong>Atendente ativo:</strong> Nenhum selecionado</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;">
      <button type="button" class="btn btn-sm" id="btn-toggle-som-alerta">${somAlertaAtivo ? "Som: Ligado" : "Som: Mudo"}</button>
      <button type="button" class="btn btn-sm btn-principal" id="btn-entrar-atendente">Entrar Atendente / Caixa</button>
      <button type="button" class="btn btn-sm" id="btn-sair-atendente">Trocar / Sair</button>
    </div>
  `;
  el.comandaQuiosqueLista.parentElement.insertBefore(barra, el.comandaQuiosqueLista);

  document.getElementById("btn-toggle-som-alerta")?.addEventListener("click", () => {
    somAlertaAtivo = !somAlertaAtivo;
    const btn = document.getElementById("btn-toggle-som-alerta");
    if (btn) btn.textContent = somAlertaAtivo ? "Som: Ligado" : "Som: Mudo";
    if (somAlertaAtivo) tocarAlertaNovoPedido();
    mostrarAviso(somAlertaAtivo ? "Alerta sonoro ativado." : "Alerta sonoro silenciado.");
  });

  document.getElementById("btn-entrar-atendente")?.addEventListener("click", () => {
    solicitarCredencialAtendente(null, { forcarNovaValidacao: true });
  });

  document.getElementById("btn-sair-atendente")?.addEventListener("click", () => {
    atendenteSessao = null;
    renderizarAtendenteAtivo();
    mostrarAviso("Sessão encerrada.");
  });
}

function renderizarAtendenteAtivo() {
  garantirBarraAtendenteAtivo();
  const box = document.getElementById("info-atendente-ativo");
  const btnSom = document.getElementById("btn-toggle-som-alerta");
  if (btnSom) btnSom.textContent = somAlertaAtivo ? "Som: Ligado" : "Som: Mudo";
  if (!box) return;

  const respMesaAtual = obterResponsavelComissionadoDaMesa(estado.mesaAtual, atendenteSessao);

  if (atendenteSessao) {
    const modoCaixaTxt = ehFuncaoCaixa(atendenteSessao)
      ? " • Sessão contínua do Caixa (sem senha repetida no turno)"
      : ` • Comissão: ${atendenteSessao.comissaoPct ?? COMISSAO_PADRAO_PCT}%`;
    box.innerHTML = `<strong>Operador ativo:</strong> ${atendenteSessao.nome} (${atendenteSessao.funcao})${modoCaixaTxt} • <strong>Mesa ${estado.mesaAtual}:</strong> ${respMesaAtual}`;
  } else {
    box.innerHTML = `<strong>Operador ativo:</strong> Nenhum selecionado • <strong>Mesa ${estado.mesaAtual}:</strong> ${respMesaAtual}`;
  }
}

function autenticarAtendenteLocal(loginDigitado, senhaDigitada, colaboradorSugerido = null) {
  const loginLimpo = normalizarLoginSimples(loginDigitado || colaboradorSugerido?.login || "");
  const senhaLimpa = String(senhaDigitada || "").trim();
  const ativos = (estado.colaboradores || []).filter((c) => c.ativo !== false);

  if (colaboradorSugerido && !loginDigitado) {
    const matchDireto = ativos.find(
      (c) =>
        (c.id && colaboradorSugerido.id && c.id === colaboradorSugerido.id) ||
        normalizarLoginSimples(c.login) === normalizarLoginSimples(colaboradorSugerido.login) ||
        c.nome === colaboradorSugerido.nome
    );
    if (matchDireto && String(matchDireto.senha || "") === senhaLimpa) {
      return matchDireto;
    }
    return null;
  }

  return (
    ativos.find(
      (c) =>
        normalizarLoginSimples(c.login || c.nome) === loginLimpo &&
        String(c.senha || "").trim() === senhaLimpa
    ) || null
  );
}

function solicitarCredencialAtendente(colaboradorSugerido = null, { forcarNovaValidacao = false } = {}) {
  if (!forcarNovaValidacao && atendenteSessao) {
    const aindaAtivo = (estado.colaboradores || []).find(
      (c) => c.ativo !== false && normalizarLoginSimples(c.login) === normalizarLoginSimples(atendenteSessao.login)
    );
    if (aindaAtivo) {
      atendenteSessao = aindaAtivo;
      renderizarAtendenteAtivo();
      return aindaAtivo;
    }
    atendenteSessao = null;
  }

  const loginSugerido = colaboradorSugerido?.login || atendenteSessao?.login || "";
  const loginInformado = prompt("Login do atendente ou caixa (ex: jose ou caixa):", loginSugerido);
  if (loginInformado === null) return null;

  const loginLimpo = normalizarLoginSimples(loginInformado);
  const candidato = (estado.colaboradores || []).find(
    (c) => c.ativo !== false && normalizarLoginSimples(c.login || c.nome) === loginLimpo
  );

  if (
    candidato &&
    ehFuncaoCaixa(candidato) &&
    atendenteSessao &&
    normalizarLoginSimples(atendenteSessao.login) === loginLimpo
  ) {
    renderizarAtendenteAtivo();
    return candidato;
  }

  const senhaInformada = prompt(`Senha / PIN de "${candidato?.nome || loginLimpo || "operador"}":`, "");
  if (senhaInformada === null) return null;

  const valido = autenticarAtendenteLocal(loginInformado, senhaInformada, colaboradorSugerido);
  if (!valido) {
    mostrarAviso("Login ou senha inválidos.");
    return null;
  }

  atendenteSessao = valido;
  renderizarAtendenteAtivo();
  return valido;
}

function garantirContainerPedidosPendentes() {
  let boxCliente = document.getElementById("pedidos-pendentes-cliente");
  if (!boxCliente && el.comandaClienteLista?.parentElement) {
    boxCliente = document.createElement("div");
    boxCliente.id = "pedidos-pendentes-cliente";
    boxCliente.style.marginBottom = "12px";
    el.comandaClienteLista.parentElement.insertBefore(boxCliente, el.comandaClienteLista);
  }

  let boxQuiosque = document.getElementById("pedidos-pendentes-quiosque");
  if (!boxQuiosque && el.comandaQuiosqueLista?.parentElement) {
    boxQuiosque = document.createElement("div");
    boxQuiosque.id = "pedidos-pendentes-quiosque";
    boxQuiosque.style.marginBottom = "14px";
    el.comandaQuiosqueLista.parentElement.insertBefore(boxQuiosque, el.comandaQuiosqueLista);
  }

  return { boxCliente, boxQuiosque };
}

function servicoBloqueado() {
  return estado.assinatura?.status === "inativo";
}

function refEstab(id = estabelecimentoId) {
  return doc(db, "estabelecimentos", id);
}

async function salvarCampos(campos, { incluirTimestamp = true } = {}) {
  if (!navigator.onLine) {
    mostrarAviso("Sem conexão com a internet no momento. Tente novamente quando o sinal voltar.");
    return;
  }

  const podeIncluirTimestamp = incluirTimestamp && Boolean(usuarioAdmin);
  const payloadBase = podeIncluirTimestamp
    ? { ...campos, atualizadoEm: serverTimestamp() }
    : { ...campos };

  try {
    await updateDoc(refEstab(), payloadBase);
  } catch (err) {
    console.error("Falha no updateDoc:", err);
    const snap = await getDoc(refEstab()).catch(() => null);
    if (snap && !snap.exists() && usuarioAdmin) {
      await setDoc(refEstab(), {
        ...estadoPadrao(),
        ...payloadBase,
        criadoEm: serverTimestamp()
      });
      await carregarTodosEstabelecimentos();
    } else {
      const semRede =
        !navigator.onLine ||
        err?.code === "unavailable" ||
        err?.code === "network-request-failed";
      mostrarAviso(
        semRede
          ? "Sem sinal de rede no momento. Tente novamente quando a conexão estabilizar."
          : err?.code === "permission-denied"
            ? "Sem permissão para alterar estes dados sem login."
            : `Erro ao salvar no Firestore: ${err?.code || err?.message || "desconhecido"}`
      );
      throw err;
    }
  }
}

function contarMesasEmUso() {
  const comandas = estado.comandas || {};
  return Object.entries(comandas).filter(([, itens]) =>
    Array.isArray(itens) && itens.some((it) => it.status !== "cancelado")
  ).length;
}

function calcularExcedenteAtual() {
  const valorUnit = Number(estado.assinatura?.valorMesaExtra ?? VALOR_PADRAO_MESA_EXTRA) || VALOR_PADRAO_MESA_EXTRA;
  const limiteBase = Number(estado.assinatura?.limiteBaseMesas ?? LIMITE_MESAS_BASE) || LIMITE_MESAS_BASE;
  const mesasExtrasPontuais = Math.max(0, Number(estado.assinatura?.mesasExcedentesPontuais || 0));
  const maiorMesaEmUso = Object.keys(estado.comandas || {}).reduce((max, nomeMesa) => {
    const itens = estado.comandas[nomeMesa];
    const ativa = Array.isArray(itens) && itens.some((it) => it.status !== "cancelado");
    return ativa ? Math.max(max, numeroDaMesa(nomeMesa)) : max;
  }, 0);

  const excessoReal = Math.max(mesasExtrasPontuais, Math.max(0, maiorMesaEmUso - limiteBase));
  const valorExcedente = excessoReal * valorUnit;
  return { excessoReal, valorExcedente, valorUnit };
}

function obterPercentualComissaoMesa(mesa) {
  const mesaNorm = normalizarNomeMesa(mesa);
  const cfg = estado.comissoesMesas?.[mesaNorm];
  if (cfg && Number.isFinite(Number(cfg.percentual))) {
    return Math.max(0, Number(cfg.percentual));
  }
  if (atendenteSessao && !ehFuncaoCaixa(atendenteSessao) && Number.isFinite(Number(atendenteSessao.comissaoPct))) {
    return Math.max(0, Number(atendenteSessao.comissaoPct));
  }
  return COMISSAO_PADRAO_PCT;
}

function comissaoAtivaNaMesa(mesa) {
  const mesaNorm = normalizarNomeMesa(mesa);
  const cfg = estado.comissoesMesas?.[mesaNorm];
  return cfg ? cfg.ativa !== false : true;
}

function calcularResumoComandaMesa(mesa) {
  const mesaNorm = normalizarNomeMesa(mesa);
  const itens = Array.isArray(estado.comandas?.[mesaNorm]) ? estado.comandas[mesaNorm] : [];
  const subtotalItens = itens
    .filter((i) => i.status !== "cancelado")
    .reduce((acc, i) => acc + (Number(i.preco) || 0) * (Number(i.quantidade) || 1), 0);

  const ativa = comissaoAtivaNaMesa(mesaNorm);
  const pct = obterPercentualComissaoMesa(mesaNorm);
  const valorComissao = ativa ? Number(((subtotalItens * pct) / 100).toFixed(2)) : 0;
  const totalGeral = Number((subtotalItens + valorComissao).toFixed(2));

  return {
    subtotalItens,
    comissaoAtiva: ativa,
    percentual: pct,
    valorComissao,
    totalGeral
  };
}

function calcularComissoesPorAtendente() {
  const mapa = new Map();

  Object.entries(estado.comandas || {}).forEach(([nomeMesa, itens]) => {
    if (!Array.isArray(itens)) return;
    const ativa = comissaoAtivaNaMesa(nomeMesa);
    const pctMesa = obterPercentualComissaoMesa(nomeMesa);

    itens.forEach((it) => {
      if (it.status === "cancelado") return;
      const resp = it.responsavel || "Atendimento da Mesa";
      const valorItem = (Number(it.preco) || 0) * (Number(it.quantidade) || 1);
      const colMatch = (estado.colaboradores || []).find(
        (c) => resp.toLowerCase().includes(String(c.nome || "").toLowerCase())
      );
      const ehCaixa = resp.toLowerCase().includes("caixa") || (colMatch && ehFuncaoCaixa(colMatch));
      const pct = ehCaixa
        ? 0
        : colMatch && Number.isFinite(Number(colMatch.comissaoPct))
          ? Number(colMatch.comissaoPct)
          : pctMesa;
      const comissaoItem = ativa && !ehCaixa ? Number(((valorItem * pct) / 100).toFixed(2)) : 0;

      const atual = mapa.get(resp) || { responsavel: resp, vendas: 0, comissao: 0 };
      atual.vendas = Number((atual.vendas + valorItem).toFixed(2));
      atual.comissao = Number((atual.comissao + comissaoItem).toFixed(2));
      mapa.set(resp, atual);
    });
  });

  return Array.from(mapa.values());
}

function aplicarBaixaInsumosPorVenda(itensVendidos) {
  const insumosAtualizados = (estado.insumos || []).map((ins) => ({ ...ins }));
  itensVendidos.forEach((venda) => {
    const itemCard = estado.cardapio.find((c) => c.nome === venda.nome || c.id === venda.itemId);
    if (!itemCard || !itemCard.insumoId || !(Number(itemCard.baixaPorVenda) > 0)) return;
    const idx = insumosAtualizados.findIndex((i) => i.id === itemCard.insumoId);
    if (idx < 0) return;
    const totalBaixa = Number(itemCard.baixaPorVenda) * Number(venda.quantidade || 1);
    insumosAtualizados[idx].saldo = Math.max(0, Number((Number(insumosAtualizados[idx].saldo || 0) - totalBaixa).toFixed(2)));
    insumosAtualizados[idx].consumido = Number((Number(insumosAtualizados[idx].consumido || 0) + totalBaixa).toFixed(2));
  });
  return insumosAtualizados;
}

function estornarInsumoPorCancelamento(itemCancelado) {
  const itemCard = estado.cardapio.find((c) => c.nome === itemCancelado.nome || c.id === itemCancelado.itemId);
  if (!itemCard || !itemCard.insumoId || !(Number(itemCard.baixaPorVenda) > 0)) {
    return estado.insumos || [];
  }
  const estorno = Number(itemCard.baixaPorVenda) * Number(itemCancelado.quantidade || 1);
  return (estado.insumos || []).map((ins) => {
    if (ins.id !== itemCard.insumoId) return ins;
    return {
      ...ins,
      saldo: Number((Number(ins.saldo || 0) + estorno).toFixed(2)),
      consumido: Math.max(0, Number((Number(ins.consumido || 0) - estorno).toFixed(2)))
    };
  });
}

function aplicarIdentidade() {
  const nome = estado.identidade?.nome || "Quiosque Beira Mar";
  const subtitulo = estado.identidade?.subtitulo || "Cardápio digital e comanda compartilhada da mesa";
  const iniciais = extrairIniciais(nome);

  document.title = `${nome} — Cardápio e Comanda`;
  if (el.tituloQuiosque) el.tituloQuiosque.textContent = nome;
  if (el.subtituloQuiosque) el.subtituloQuiosque.textContent = subtitulo;
  if (el.logoBox) {
    el.logoBox.innerHTML = criarSvgPaisagemIniciais(iniciais, 60);
  }

  if (el.bannerBloqueado) {
    el.bannerBloqueado.classList.toggle("painel-oculto", !servicoBloqueado());
  }

  if (el.boxQrCentral) {
    const urlLoja = new URL(window.location.href);
    urlLoja.searchParams.set("loja", estabelecimentoId);
    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(urlLoja.toString())}`;
    el.boxQrCentral.innerHTML = `
      <img src="${qrSrc}" alt="QR Code da loja" width="140" height="140" />
      <div>
        <strong>${nome}</strong>
        <p class="dica-transparencia" style="margin-top: 4px;">ID: <code>${estabelecimentoId}</code> • Até ${estado.assinatura?.limiteBaseMesas || LIMITE_MESAS_BASE} mesas base.</p>
      </div>
    `;
  }
}

function renderizarMesas() {
  const limiteBase = Number(estado.assinatura?.limiteBaseMesas ?? LIMITE_MESAS_BASE) || LIMITE_MESAS_BASE;
  const numAtual = numeroDaMesa(estado.mesaAtual);
  const maiorSolicitada = Math.max(
    limiteBase,
    limiteBase + Number(estado.assinatura?.mesasExcedentesPontuais || 0),
    numAtual
  );

  if (el.seletorMesa) {
    const opcoes = [];
    for (let i = 1; i <= maiorSolicitada; i++) {
      const m = `Mesa ${String(i).padStart(2, "0")}`;
      opcoes.push(`<option value="${m}" ${m === estado.mesaAtual ? "selected" : ""}>${m}</option>`);
    }
    el.seletorMesa.innerHTML = opcoes.join("");
  }

  const labelMesa = `Mesa ${String(numAtual).padStart(2, "0")}`;
  if (el.labelMesaTopo) el.labelMesaTopo.textContent = labelMesa;
  if (el.labelMesaCardapio) el.labelMesaCardapio.textContent = labelMesa;
  if (el.labelMesaQuiosque) el.labelMesaQuiosque.textContent = labelMesa;

  const emUso = contarMesasEmUso();
  const { excessoReal, valorExcedente, valorUnit } = calcularExcedenteAtual();

  if (el.infoMesasEmUso) el.infoMesasEmUso.textContent = `${emUso} mesa(s)`;
  if (el.infoCotaBaseMesas) el.infoCotaBaseMesas.textContent = `${limiteBase} mesas base`;
  if (el.infoExcedentePontual) {
    el.infoExcedentePontual.textContent = `${excessoReal} extra (${formatarMoeda(valorExcedente)})`;
  }
  if (el.resumoSolicitacaoMesas) {
    el.resumoSolicitacaoMesas.textContent = `Base do plano: ${limiteBase} mesas (carência ${CARENCIA_MINIMA_MESES} meses). Excedente pontual: ${formatarMoeda(valorUnit)} por mesa extra na renovação.`;
  }
}

function renderizarCategorias() {
  const todas = ["Todas", ...estado.categorias];
  if (el.barraCategorias) {
    el.barraCategorias.innerHTML = todas
      .map((cat) => `<button type="button" class="cat-btn ${cat === estado.categoriaAtiva ? "ativa" : ""}" data-cat="${cat}">${cat}</button>`)
      .join("");
  }

  if (el.selectCatItem) {
    el.selectCatItem.innerHTML = estado.categorias.map((c) => `<option value="${c}">${c}</option>`).join("");
  }

  if (el.listaCategoriasGestao) {
    el.listaCategoriasGestao.innerHTML = estado.categorias
      .map((cat) => `<span class="cat-btn">${cat}</span>`)
      .join("");
  }
}

function renderizarCardapio() {
  if (el.listaCardapio) {
    const itens = estado.cardapio.filter(
      (i) => i.disponivel && (estado.categoriaAtiva === "Todas" || i.categoria === estado.categoriaAtiva)
    );
    el.listaCardapio.innerHTML = itens.length
      ? itens
          .map(
            (item) => `
            <article class="item-cardapio">
              <div>
                <span class="item-cat">${item.categoria}</span>
                <h3 class="item-nome">${item.nome}</h3>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="item-preco">${formatarMoeda(item.preco)}</span>
                <button type="button" class="btn btn-principal btn-sm" data-add-id="${item.id}">+ Pedir</button>
              </div>
            </article>
          `
          )
          .join("")
      : `<p class="dica-transparencia">Nenhum item disponível nesta categoria.</p>`;
  }

  if (el.selectItemFisico) {
    const ativos = estado.cardapio.filter((i) => i.disponivel);
    el.selectItemFisico.innerHTML = ativos
      .map((i) => `<option value="${i.id}">${i.nome} — ${formatarMoeda(i.preco)}</option>`)
      .join("");
  }

  if (el.selectInsumoItem) {
    const opcoesInsumos = [`<option value="">Sem vínculo de insumo</option>`].concat(
      (estado.insumos || []).map(
        (ins) => `<option value="${ins.id}">${ins.nome} (${ins.categoria} • ${ins.unidade})</option>`
      )
    );
    el.selectInsumoItem.innerHTML = opcoesInsumos.join("");
  }

  garantirBlocoImportacaoImagemAdm();

  if (el.listaGestaoCardapio) {
    el.listaGestaoCardapio.innerHTML = estado.cardapio
      .map((item) => {
        const ins = (estado.insumos || []).find((x) => x.id === item.insumoId);
        const vinculoTxt = ins && item.baixaPorVenda ? ` • Baixa: ${item.baixaPorVenda} ${ins.unidade} de ${ins.nome}` : "";
        return `
          <div class="linha-comanda">
            <div>
              <strong>${item.nome}</strong>
              <div class="dica-transparencia">${item.categoria} • ${formatarMoeda(item.preco)}${vinculoTxt}</div>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-sm ${item.disponivel ? "btn-destaque" : "btn-principal"}" data-toggle-item="${item.id}">
                ${item.disponivel ? "Pausar" : "Ativar"}
              </button>
              <button type="button" class="btn btn-perigo btn-sm" data-del-item="${item.id}">Remover</button>
            </div>
          </div>
        `;
      })
      .join("");
  }
}

function renderizarCarrinho() {
  if (!el.carrinhoCliente) return;
  if (!estado.carrinhoQR.length) {
    el.carrinhoCliente.innerHTML = `<p class="dica-transparencia">Seu pedido atual está vazio.</p>`;
    return;
  }
  el.carrinhoCliente.innerHTML = estado.carrinhoQR
    .map(
      (it, idx) => `
      <div class="linha-comanda">
        <div>
          <strong>${it.nome}</strong>
          <div class="dica-transparencia">${it.quantidade}x ${formatarMoeda(it.preco)} = ${formatarMoeda(it.quantidade * it.preco)}</div>
        </div>
        <button type="button" class="btn btn-sm" data-rem-cart="${idx}">Remover</button>
      </div>
    `
    )
    .join("");
}

function renderizarStatusPedidosDetalhado() {
  const mesa = normalizarNomeMesa(estado.mesaAtual);
  const pedidos = Array.isArray(estado.pedidos) ? estado.pedidos : [];
  const pendentesTotal = pedidos.filter((p) => p.status === "pendente" || p.status === "visualizado").length;
  const pedidosMesa = pedidos.filter(
    (p) =>
      normalizarNomeMesa(p.mesa) === mesa &&
      (p.status === "pendente" || p.status === "visualizado" || p.status === "recusado")
  );

  const { boxCliente, boxQuiosque } = garantirContainerPedidosPendentes();

  if (el.labelMesaQuiosque && pendentesTotal > 0) {
    el.labelMesaQuiosque.textContent = `${mesa} • ${pendentesTotal} solicitação(ões)`;
  }

  if (boxCliente) {
    boxCliente.innerHTML = pedidosMesa.length
      ? `
        <div style="padding:10px;border-radius:10px;background:#fef9c3;border:1px solid #eab308;margin-bottom:8px;">
          <strong style="display:block;margin-bottom:6px;color:#854d0e;">Solicitações da ${mesa}</strong>
          ${pedidosMesa
            .map((ped) => {
              const itensTxt = (ped.itens || []).map((i) => `${i.quantidade}x ${i.nome}`).join(", ");
              let statusTxt = `Enviado às ${ped.hora || ""} • Aguardando visualização do quiosque`;
              if (ped.status === "visualizado") {
                statusTxt = `Visualizado por ${ped.visualizadoPor || "Atendente"} às ${ped.visualizadoEm || ped.hora || ""}`;
              } else if (ped.status === "recusado") {
                statusTxt = `Recusado às ${ped.recusadoEm || ped.hora || ""}${ped.motivoRecusa ? ` • Motivo: ${ped.motivoRecusa}` : ""}`;
              }
              return `
                <div class="linha-comanda" style="background:#fff;border-radius:8px;padding:8px;margin-top:6px;">
                  <div>
                    <strong>${itensTxt}</strong>
                    <div class="dica-transparencia">${statusTxt}</div>
                  </div>
                  <strong>${formatarMoeda(ped.total || 0)}</strong>
                </div>
              `;
            })
            .join("")}
        </div>
      `
      : "";
  }

  if (boxQuiosque) {
    const filaAtendimento = pedidos.filter((p) => p.status === "pendente" || p.status === "visualizado");
    boxQuiosque.innerHTML = filaAtendimento.length
      ? `
        <div style="padding:12px;border-radius:10px;background:#eff6ff;border:1px solid #3b82f6;">
          <strong style="display:block;margin-bottom:8px;color:#1e3a8a;">Solicitações das mesas (${filaAtendimento.length})</strong>
          ${filaAtendimento
            .map((ped) => {
              const mesaPed = normalizarNomeMesa(ped.mesa);
              const respMesa = obterResponsavelComissionadoDaMesa(mesaPed, atendenteSessao);
              const itensTxt = (ped.itens || []).map((i) => `${i.quantidade}x ${i.nome}`).join(", ");
              const vistoInfo =
                ped.status === "visualizado"
                  ? ` • Visto por ${ped.visualizadoPor || "Equipe"} (${ped.visualizadoEm || ""})`
                  : " • Novo pedido";
              return `
                <div class="linha-comanda" style="background:#fff;border-radius:8px;padding:8px;margin-top:6px;">
                  <div>
                    <strong>${mesaPed}</strong> • <span>Resp. mesa: <strong>${respMesa}</strong></span> • ${itensTxt}
                    <div class="dica-transparencia">Às ${ped.hora || ""}${vistoInfo} • ${formatarMoeda(ped.total || 0)}</div>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    ${
                      ped.status === "pendente"
                        ? `<button type="button" class="btn btn-sm" data-marcar-visto="${ped.id}">Visualizar</button>`
                        : ""
                    }
                    <button type="button" class="btn btn-principal btn-sm" data-confirmar-pedido="${ped.id}">Confirmar</button>
                    <button type="button" class="btn btn-perigo btn-sm" data-recusar-pedido="${ped.id}">Recusar</button>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      `
      : `<p class="dica-transparencia" style="margin-bottom:8px;">Nenhuma solicitação de mesa pendente.</p>`;
  }
}

function renderizarLinhaComanda(it, mostrarBotaoCancelar) {
  const cancelado = it.status === "cancelado";
  const autorizacaoTxt = it.confirmadoPor ? ` • Autorizado por: ${it.confirmadoPor}` : "";
  const detalheCancelamento = cancelado
    ? `<div class="dica-transparencia" style="color:#991b1b;font-weight:700;">Cancelado às ${it.canceladoEm || horaAtual()} • Motivo: ${it.motivoCancelamento || "Não informado"}${it.canceladoPor ? ` (${it.canceladoPor})` : ""}</div>`
    : "";

  return `
    <div class="linha-comanda ${cancelado ? "linha-cancelada" : ""}">
      <div>
        <strong class="${cancelado ? "texto-cancelado" : ""}">${it.nome}</strong>
        ${cancelado ? `<span class="dica-transparencia" style="color:#991b1b;font-weight:800;"> • Item cancelado</span>` : ""}
        <div class="dica-transparencia">${it.quantidade}x ${formatarMoeda(it.preco)} • ${it.hora || ""} • Resp.: ${it.responsavel || ""}${autorizacaoTxt}</div>
        ${detalheCancelamento}
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <strong class="${cancelado ? "texto-cancelado" : ""}">${formatarMoeda((Number(it.preco) || 0) * (Number(it.quantidade) || 1))}</strong>
        ${mostrarBotaoCancelar && !cancelado ? `<button type="button" class="btn btn-perigo btn-sm" data-cancel-item="${it.id}">Cancelar</button>` : ""}
      </div>
    </div>
  `;
}

function renderizarComandas() {
  const mesa = normalizarNomeMesa(estado.mesaAtual);
  const itens = Array.isArray(estado.comandas[mesa]) ? estado.comandas[mesa] : [];
  const { subtotalItens, comissaoAtiva, percentual, valorComissao, totalGeral } = calcularResumoComandaMesa(mesa);
  const cfgComissao = estado.comissoesMesas?.[mesa];

  renderizarStatusPedidosDetalhado();

  if (el.comandaClienteLista) {
    const linhasItens = itens.length
      ? itens.map((it) => renderizarLinhaComanda(it, false)).join("")
      : `<p class="dica-transparencia">Nenhum item confirmado na comanda da ${mesa}.</p>`;

    const resumoCliente =
      subtotalItens > 0
        ? `
          <div class="linha-comanda" style="margin-top:8px;background:#f8fafc;">
            <span>Subtotal dos itens</span>
            <strong>${formatarMoeda(subtotalItens)}</strong>
          </div>
          <div class="linha-comanda" style="background:#f8fafc;">
            <span>Comissão de atendimento (${percentual}%)${comissaoAtiva ? "" : " — dispensada pelo atendimento"}</span>
            <strong>${formatarMoeda(valorComissao)}</strong>
          </div>
        `
        : "";

    el.comandaClienteLista.innerHTML = linhasItens + resumoCliente;
  }

  if (el.comandaClienteTotal) el.comandaClienteTotal.textContent = formatarMoeda(totalGeral);

  if (el.comandaQuiosqueLista) {
    const linhasItensQ = itens.length
      ? itens.map((it) => renderizarLinhaComanda(it, true)).join("")
      : `<p class="dica-transparencia">Sem lançamentos na ${mesa}.</p>`;

    const infoAlteracaoComissao =
      !comissaoAtiva && cfgComissao?.alteradoPor
        ? `<div class="dica-transparencia" style="color:#991b1b;">Comissão excluída por ${cfgComissao.alteradoPor} às ${cfgComissao.alteradoEm || ""}</div>`
        : "";

    const blocoComissaoQuiosque = `
      <div class="linha-comanda" style="margin-top:10px;background:#fffbeb;border:1px solid #fcd34d;border-radius:8px;padding:10px;">
        <div>
          <strong>Comissão separada dos itens (${percentual}%)</strong>
          <div class="dica-transparencia">
            Itens: <strong>${formatarMoeda(subtotalItens)}</strong> • Comissão: <strong>${formatarMoeda(valorComissao)}</strong>
          </div>
          ${infoAlteracaoComissao}
        </div>
        <button
          type="button"
          class="btn btn-sm ${comissaoAtiva ? "btn-perigo" : "btn-principal"}"
          data-toggle-comissao-mesa="${mesa}"
        >
          ${comissaoAtiva ? "Excluir Comissão" : "Incluir Comissão"}
        </button>
      </div>
    `;

    el.comandaQuiosqueLista.innerHTML = linhasItensQ + blocoComissaoQuiosque;
  }

  if (el.comandaQuiosqueTotal) el.comandaQuiosqueTotal.textContent = formatarMoeda(totalGeral);
}

function renderizarInsumosEGráficos() {
  const insumos = estado.insumos || [];

  if (el.graficoSaldoMinimo) {
    el.graficoSaldoMinimo.innerHTML = insumos.length
      ? insumos
          .slice(0, 8)
          .map((ins) => {
            const saldo = Number(ins.saldo || 0);
            const minimo = Math.max(1, Number(ins.minimo || 1));
            const pct = Math.min(100, Math.round((saldo / (minimo * 2)) * 100));
            const abaixo = saldo <= minimo;
            return `
              <div class="barra-insumo-item">
                <div class="barra-insumo-topo">
                  <span>${ins.nome}</span>
                  <span>${saldo} / mín ${ins.minimo} ${ins.unidade}</span>
                </div>
                <div class="barra-trilho">
                  <div class="barra-preenchimento ${abaixo ? "alerta" : ""}" style="width:${pct}%"></div>
                </div>
              </div>
            `;
          })
          .join("")
      : `<p class="dica-transparencia">Cadastre ou carregue a pré-lista de insumos para visualizar.</p>`;
  }

  if (el.graficoConsumoPeriodo) {
    const maiorConsumo = Math.max(1, ...insumos.map((i) => Number(i.consumido || 0)));
    el.graficoConsumoPeriodo.innerHTML = insumos.length
      ? insumos
          .slice(0, 8)
          .map((ins) => {
            const cons = Number(ins.consumido || 0);
            const pct = Math.min(100, Math.round((cons / maiorConsumo) * 100));
            return `
              <div class="barra-insumo-item">
                <div class="barra-insumo-topo">
                  <span>${ins.nome}</span>
                  <span>${cons} ${ins.unidade}</span>
                </div>
                <div class="barra-trilho">
                  <div class="barra-preenchimento destaque" style="width:${pct}%"></div>
                </div>
              </div>
            `;
          })
          .join("")
      : `<p class="dica-transparencia">Sem saídas registradas no período.</p>`;
  }

  if (el.listaInsumosGestao) {
    el.listaInsumosGestao.innerHTML = insumos.length
      ? insumos
          .map((ins) => {
            const saldo = Number(ins.saldo || 0);
            const minimo = Number(ins.minimo || 0);
            const alerta = saldo <= minimo;
            return `
              <div class="linha-comanda">
                <div>
                  <strong>${ins.nome}</strong>
                  <div class="dica-transparencia">
                    ${ins.categoria} • Saldo: <strong>${saldo} ${ins.unidade}</strong> (Mín.: ${minimo} ${ins.unidade}) • Saída: ${Number(ins.consumido || 0)} ${ins.unidade}
                    ${alerta ? `<span style="color:#991b1b;font-weight:800;"> • Repor</span>` : ""}
                  </div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-principal btn-sm" data-repor-insumo="${ins.id}">+ Repor</button>
                  <button type="button" class="btn btn-sm" data-ajustar-insumo="${ins.id}">Ajustar Saldo</button>
                </div>
              </div>
            `;
          })
          .join("")
      : `<p class="dica-transparencia">Nenhum insumo cadastrado ainda.</p>`;
  }
}

function renderizarColaboradores() {
  garantirCamposCadastroColaborador();
  const ativos = (estado.colaboradores || []).filter((c) => c.ativo);
  if (el.selectColaboradorFisico) {
    el.selectColaboradorFisico.innerHTML = ativos.length
      ? ativos
          .map((c) => {
            const pctTxt = ehFuncaoCaixa(c) ? "Sem comissão" : `${c.comissaoPct ?? COMISSAO_PADRAO_PCT}%`;
            return `<option value="${c.nome} (${c.funcao})">${c.nome} — ${c.funcao} (${pctTxt})</option>`;
          })
          .join("")
      : `<option value="Balcão / Caixa">Balcão / Caixa</option>`;
  }

  if (el.listaColaboradores) {
    const resumos = calcularComissoesPorAtendente();
    el.listaColaboradores.innerHTML = (estado.colaboradores || [])
      .map((c) => {
        const stat = resumos.find((r) => r.responsavel.toLowerCase().includes(String(c.nome || "").toLowerCase()));
        const comissaoLabel = ehFuncaoCaixa(c) ? "Não comissionado (Caixa)" : `${c.comissaoPct ?? COMISSAO_PADRAO_PCT}%`;
        const vendasTxt = stat
          ? ` • Vendas: ${formatarMoeda(stat.vendas)} • Comissão: <strong>${formatarMoeda(stat.comissao)}</strong>`
          : "";
        return `
          <div class="linha-comanda">
            <div>
              <strong>${c.nome}</strong>
              <div class="dica-transparencia">
                ${c.funcao} • Login: <code>${c.login || "-"}</code> • ${comissaoLabel} • ${c.ativo ? "Ativo" : "Afastado"}${vendasTxt}
              </div>
            </div>
            <button type="button" class="btn btn-sm" data-toggle-col="${c.id}">${c.ativo ? "Desativar" : "Ativar"}</button>
          </div>
        `;
      })
      .join("");
  }
}

function calcularFaturamentoBruto() {
  let total = 0;
  Object.values(estado.comandas || {}).forEach((itens) => {
    if (!Array.isArray(itens)) return;
    itens.forEach((it) => {
      if (it.status !== "cancelado") {
        total += (Number(it.preco) || 0) * (Number(it.quantidade) || 1);
      }
    });
  });
  return total;
}

function renderizarFinanceiroDono() {
  if (!el.areaFinanceiroDono) return;
  el.areaFinanceiroDono.classList.toggle("painel-oculto", !financeiroLiberado);
  if (!financeiroLiberado) return;

  const bruto = calcularFaturamentoBruto();
  const despesasTotal = (estado.despesas || []).reduce((acc, d) => acc + (Number(d.valor) || 0), 0);
  const saldo = bruto - despesasTotal;

  if (el.finFaturamentoBruto) el.finFaturamentoBruto.textContent = formatarMoeda(bruto);
  if (el.finTotalDespesas) el.finTotalDespesas.textContent = formatarMoeda(despesasTotal);
  if (el.finSaldoLiquido) el.finSaldoLiquido.textContent = formatarMoeda(saldo);

  if (el.listaDespesasDono) {
    el.listaDespesasDono.innerHTML = (estado.despesas || []).length
      ? estado.despesas
          .map(
            (d, idx) => `
            <div class="linha-comanda">
              <span><strong>${d.descricao}</strong> <small>(${d.hora || ""})</small></span>
              <div style="display:flex;gap:8px;align-items:center;">
                <strong style="color:#991b1b;">${formatarMoeda(d.valor)}</strong>
                <button type="button" class="btn btn-perigo btn-sm" data-del-desp="${idx}">Excluir</button>
              </div>
            </div>
          `
          )
          .join("")
      : `<p class="dica-transparencia">Nenhuma despesa registrada no expediente.</p>`;
  }

  if (el.listaFechamentosDono) {
    el.listaFechamentosDono.innerHTML = (estado.fechamentos || []).length
      ? estado.fechamentos
          .slice()
          .reverse()
          .map(
            (f) => `
            <div class="linha-comanda">
              <span><strong>${f.dataHora}</strong> • Bruto: ${formatarMoeda(f.bruto)} • Despesas: ${formatarMoeda(f.despesas)}</span>
              <strong style="color:#166534;">Saldo: ${formatarMoeda(f.saldo)}</strong>
            </div>
          `
          )
          .join("")
      : `<p class="dica-transparencia">Nenhum fechamento salvo ainda.</p>`;
  }
}

async function carregarTodosEstabelecimentos() {
  if (!usuarioAdmin) {
    listaEstabelecimentos = [];
    renderizarAdminGeral();
    return;
  }
  try {
    const snap = await getDocs(collection(db, "estabelecimentos"));
    const itens = [];
    snap.forEach((docSnap) => {
      const dados = normalizarDadosDoc(docSnap.data());
      const mesasExtras = Number(dados.assinatura?.mesasExcedentesPontuais || 0);
      const valorUnit = Number(dados.assinatura?.valorMesaExtra ?? VALOR_PADRAO_MESA_EXTRA) || VALOR_PADRAO_MESA_EXTRA;
      itens.push({
        id: docSnap.id,
        nome: dados.identidade?.nome || docSnap.id,
        email: dados.identidade?.email || "",
        planoNome: dados.assinatura?.planoNome || PLANOS_DISPONIVEIS[0].nome,
        valorMensal: Number(dados.assinatura?.valorMensalPlano || PLANOS_DISPONIVEIS[0].valorMensal),
        dataFimCarencia: dados.assinatura?.dataFimCarencia || "",
        status: dados.assinatura?.status || "ativo",
        dataRenovacao: dados.assinatura?.dataRenovacao || "",
        mesasExtras,
        valorExcedente: mesasExtras * valorUnit
      });
    });
    listaEstabelecimentos = itens.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    renderizarAdminGeral();
  } catch (err) {
    console.error("Erro ao carregar estabelecimentos:", err);
  }
}

function renderizarAdminGeral() {
  garantirCampoEmailQuiosque();
  const visivel = Boolean(usuarioAdmin);
  if (el.secaoAdminGeral) {
    el.secaoAdminGeral.classList.toggle("painel-oculto", !visivel);
  }
  if (!visivel) return;

  if (el.labelEstabAtivo) el.labelEstabAtivo.textContent = `Estabelecimento: ${estabelecimentoId}`;
  if (el.inputIdEstabelecimento && document.activeElement !== el.inputIdEstabelecimento) {
    el.inputIdEstabelecimento.value = estabelecimentoId;
  }
  if (el.inputNomeQuiosque && document.activeElement !== el.inputNomeQuiosque) {
    el.inputNomeQuiosque.value = estado.identidade?.nome || "";
  }
  const inpEmailQuiosque = document.getElementById("input-email-quiosque");
  if (inpEmailQuiosque && document.activeElement !== inpEmailQuiosque) {
    inpEmailQuiosque.value = estado.identidade?.email || "";
  }
  if (el.inputValorMesaExtra && document.activeElement !== el.inputValorMesaExtra) {
    el.inputValorMesaExtra.value = String(estado.assinatura?.valorMesaExtra ?? VALOR_PADRAO_MESA_EXTRA);
  }
  if (el.inputDataRenovacao && document.activeElement !== el.inputDataRenovacao) {
    el.inputDataRenovacao.value = estado.assinatura?.dataRenovacao || dataMais30DiasISO();
  }
  if (el.selectStatusAssinatura && document.activeElement !== el.selectStatusAssinatura) {
    el.selectStatusAssinatura.value = estado.assinatura?.status || "ativo";
  }

  if (el.listaEstabelecimentosAdmin) {
    el.listaEstabelecimentosAdmin.innerHTML = listaEstabelecimentos.length
      ? listaEstabelecimentos
          .map(
            (item) => `
            <div class="linha-comanda">
              <div>
                <strong>${item.nome}</strong> (<code>${item.id}</code>)${item.email ? ` • E-mail: <code>${item.email}</code>` : ""} • Plano: <strong>${item.planoNome}</strong> (${formatarMoeda(item.valorMensal)}/mês) • Carência até: <strong>${formatarDataBR(item.dataFimCarencia)}</strong>
                <div class="dica-transparencia">
                  Status: <strong>${item.status}</strong> • Renovação: <strong>${formatarDataBR(item.dataRenovacao)}</strong> • Excedente pontual: <strong>${item.mesasExtras} mesa(s)</strong> (+${formatarMoeda(item.valorExcedente)})
                </div>
              </div>
              <button type="button" class="btn btn-sm btn-principal" data-abrir-estab="${item.id}">Abrir</button>
            </div>
          `
          )
          .join("")
      : `<p class="dica-transparencia">Nenhum estabelecimento encontrado.</p>`;
  }
}

function aplicarModoVisual() {
  if (el.visaoCliente && el.visaoQuiosque) {
    el.visaoCliente.className = estado.modoQuiosque ? "painel-oculto" : "painel-ativo";
    el.visaoQuiosque.className = estado.modoQuiosque ? "painel-ativo" : "painel-oculto";
  }
  if (el.btnAlternarModo) {
    el.btnAlternarModo.textContent = estado.modoQuiosque ? "Ver Cardápio" : "Painel do Quiosque";
  }
}

function renderizarTudo() {
  aplicarIdentidade();
  aplicarModoVisual();
  renderizarMesas();
  renderizarCategorias();
  renderizarCardapio();
  renderizarCarrinho();
  renderizarComandas();
  renderizarInsumosEGráficos();
  renderizarColaboradores();
  renderizarAtendenteAtivo();
  renderizarFinanceiroDono();
  renderizarQuadroPlanosEValores();
  renderizarAdminGeral();
}

function abrirModalAcesso(modo = "quiosque") {
  modoModalAcesso = modo;
  const emailQuiosque = normalizarEmail(estado.identidade?.email || "");

  if (el.tituloModalAcesso) {
    el.tituloModalAcesso.textContent =
      modo === "admin" ? "Acesso Restrito — ADM Geral" : "Acesso Restrito — Painel do Quiosque";
  }
  if (el.textoModalAcesso) {
    el.textoModalAcesso.textContent =
      modo === "admin"
        ? "Entre com sua conta autenticada do ADM Geral."
        : emailQuiosque
          ? `E-mail do quiosque carregado (${emailQuiosque}). Digite a senha ou entre com Google.`
          : "Informe o e-mail e senha do quiosque ou o PIN do proprietário.";
  }
  if (el.inputEmailAdmin) {
    el.inputEmailAdmin.value = modo === "quiosque" ? emailQuiosque : "";
  }
  if (el.erroPinModal) el.erroPinModal.textContent = "";
  if (el.inputSenhaAdmin) {
    el.inputSenhaAdmin.value = "";
    if (modo === "quiosque" && emailQuiosque) {
      el.inputSenhaAdmin.focus();
    }
  }
  if (el.modalLogin) el.modalLogin.classList.add("aberto");
}

function fecharModalAcesso() {
  if (el.modalLogin) el.modalLogin.classList.remove("aberto");
}

function assinarEstabelecimento() {
  if (unsubscribeDoc) {
    unsubscribeDoc();
    unsubscribeDoc = null;
  }
  primeiraCargaSnapshot = true;
  localStorage.setItem("quiosque_praia_estab_ativo", estabelecimentoId);
  unsubscribeDoc = onSnapshot(refEstab(estabelecimentoId), (snap) => {
    if (snap.exists()) {
      const dados = normalizarDadosDoc(snap.data());
      estado = {
        ...estado,
        ...dados
      };
    } else {
      estado = {
        ...estado,
        ...estadoPadrao()
      };
    }
    verificarNovosPedidosPendentes(estado.pedidos);
    renderizarTudo();
  });
}

if (el.btnAlternarModo) {
  el.btnAlternarModo.addEventListener("click", () => {
    if (estado.modoQuiosque) {
      estado.modoQuiosque = false;
      aplicarModoVisual();
      return;
    }
    if (usuarioAdmin || financeiroLiberado) {
      estado.modoQuiosque = true;
      renderizarTudo();
      return;
    }
    abrirModalAcesso("quiosque");
  });
}

if (el.btnVoltarCliente) {
  el.btnVoltarCliente.addEventListener("click", () => {
    estado.modoQuiosque = false;
    aplicarModoVisual();
  });
}

if (el.seletorMesa) {
  el.seletorMesa.addEventListener("change", (e) => {
    estado.mesaAtual = normalizarNomeMesa(e.target.value);
    renderizarMesas();
    renderizarComandas();
    renderizarAtendenteAtivo();
  });
}

if (el.inputMesaManual) {
  el.inputMesaManual.addEventListener("change", (e) => {
    const num = Math.max(1, parseInt(String(e.target.value || "").replace(/\D+/g, ""), 10) || 1);
    estado.mesaAtual = normalizarNomeMesa(num);
    renderizarMesas();
    renderizarComandas();
    renderizarAtendenteAtivo();
  });
}

if (el.btnSolicitarMaisMesas) {
  el.btnSolicitarMaisMesas.addEventListener("click", async () => {
    const qtdStr = prompt("Quantas mesas adicionais acima da base do plano você precisa nesta ocasião pontual?", "10");
    if (qtdStr === null) return;
    const qtdExtra = Math.max(0, parseInt(String(qtdStr).replace(/\D+/g, ""), 10) || 0);
    if (!qtdExtra) return;

    const valorUnit = Number(estado.assinatura?.valorMesaExtra ?? VALOR_PADRAO_MESA_EXTRA) || VALOR_PADRAO_MESA_EXTRA;
    const valorCalculado = qtdExtra * valorUnit;
    const confirmar = confirm(
      `Confirmar ${qtdExtra} mesa(s) extra(s) nesta ocasião?\nValor excedente calculado: +${formatarMoeda(valorCalculado)} (apresentado na renovação).`
    );
    if (!confirmar) return;

    const novasExtras = Math.max(Number(estado.assinatura?.mesasExcedentesPontuais || 0), qtdExtra);
    const historico = [
      ...(estado.assinatura?.historicoExcedentes || []),
      { data: new Date().toLocaleDateString("pt-BR"), mesasExtras: qtdExtra, valorUnit, total: valorCalculado }
    ];

    await salvarCampos({
      assinatura: {
        ...estado.assinatura,
        mesasExcedentesPontuais: novasExtras,
        historicoExcedentes: historico
      }
    });
    mostrarAviso(`Excedente pontual de ${qtdExtra} mesa(s) (+${formatarMoeda(valorCalculado)}) registrado para renovação.`);
  });
}

if (el.barraCategorias) {
  el.barraCategorias.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cat]");
    if (!btn) return;
    estado.categoriaAtiva = btn.dataset.cat || "Todas";
    renderizarCategorias();
    renderizarCardapio();
  });
}

if (el.listaCardapio) {
  el.listaCardapio.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add-id]");
    if (!btn || servicoBloqueado()) return;
    const item = estado.cardapio.find((i) => i.id === btn.dataset.addId && i.disponivel);
    if (!item) return;

    const existente = estado.carrinhoQR.find((c) => c.itemId === item.id);
    if (existente) {
      existente.quantidade += 1;
    } else {
      estado.carrinhoQR.push({
        itemId: item.id,
        nome: item.nome,
        preco: Number(item.preco) || 0,
        quantidade: 1
      });
    }
    renderizarCarrinho();
  });
}

if (el.carrinhoCliente) {
  el.carrinhoCliente.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-rem-cart]");
    if (!btn) return;
    estado.carrinhoQR.splice(Number(btn.dataset.remCart), 1);
    renderizarCarrinho();
  });
}

if (el.btnEnviarPedidoQR) {
  el.btnEnviarPedidoQR.addEventListener("click", async () => {
    if (servicoBloqueado()) {
      mostrarAviso("Serviço suspenso no momento.");
      return;
    }
    if (!estado.carrinhoQR.length) {
      mostrarAviso("Adicione ao menos um item ao pedido.");
      return;
    }

    const mesa = normalizarNomeMesa(estado.mesaAtual);
    const hora = horaAtual();
    const itensBackup = estado.carrinhoQR.map((it) => ({ ...it }));
    const itensPedido = itensBackup.map((it, idx) => ({
      id: `qr-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      itemId: it.itemId,
      nome: it.nome,
      preco: Number(it.preco) || 0,
      quantidade: Number(it.quantidade) || 1,
      responsavel: "Cliente (QR Code)",
      status: "ativo",
      hora
    }));

    const totalPedido = itensPedido.reduce(
      (acc, i) => acc + (Number(i.preco) || 0) * (Number(i.quantidade) || 1),
      0
    );

    const novoPedidoPendente = {
      id: `ped-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      mesa,
      itens: itensPedido,
      total: totalPedido,
      status: "pendente",
      hora,
      criadoEmIso: new Date().toISOString()
    };

    const pedidosAtualizados = [...(Array.isArray(estado.pedidos) ? estado.pedidos : []), novoPedidoPendente];
    estado.carrinhoQR = [];
    renderizarCarrinho();

    try {
      await salvarCampos(
        {
          pedidos: pedidosAtualizados,
          ultimaAtualizacao: new Date().toISOString()
        },
        { incluirTimestamp: false }
      );
      mostrarAviso("Pedido enviado! Aguardando confirmação do quiosque.");
    } catch (err) {
      console.error("Erro ao enviar pedido QR:", err);
      estado.carrinhoQR = itensBackup;
      renderizarCarrinho();
    }
  });
}

if (el.comandaQuiosqueLista?.parentElement) {
  el.comandaQuiosqueLista.parentElement.addEventListener("click", async (e) => {
    const btnVisto = e.target.closest("[data-marcar-visto]");
    if (btnVisto) {
      const pedidoId = btnVisto.dataset.marcarVisto;
      const pedidosAtuais = Array.isArray(estado.pedidos) ? [...estado.pedidos] : [];
      const idx = pedidosAtuais.findIndex((p) => p.id === pedidoId && p.status === "pendente");
      if (idx < 0) return;

      const atendente = solicitarCredencialAtendente();
      if (!atendente) return;

      const operadorNome = `${atendente.nome} (${atendente.funcao})`;
      const horaVisto = horaAtual();
      pedidosAtuais[idx] = {
        ...pedidosAtuais[idx],
        status: "visualizado",
        visualizadoPor: operadorNome,
        visualizadoEm: horaVisto
      };

      await salvarCampos({
        pedidos: pedidosAtuais,
        ultimaAtualizacao: new Date().toISOString()
      });
      mostrarAviso(`Pedido de ${normalizarNomeMesa(pedidosAtuais[idx].mesa)} visto por ${operadorNome}.`);
      return;
    }

    const btnConfirmar = e.target.closest("[data-confirmar-pedido]");
    if (btnConfirmar) {
      const pedidoId = btnConfirmar.dataset.confirmarPedido;
      const pedidosAtuais = Array.isArray(estado.pedidos) ? [...estado.pedidos] : [];
      const idx = pedidosAtuais.findIndex(
        (p) => p.id === pedidoId && (p.status === "pendente" || p.status === "visualizado")
      );
      if (idx < 0) return;

      const atendente = solicitarCredencialAtendente();
      if (!atendente) return;

      const pedidoAlvo = pedidosAtuais[idx];
      if (!verificarAlertaInsumos(pedidoAlvo.itens || [])) return;

      const mesa = normalizarNomeMesa(pedidoAlvo.mesa);
      const operadorNome = `${atendente.nome} (${atendente.funcao})`;
      const responsavelComissao = obterResponsavelComissionadoDaMesa(mesa, atendente);
      const horaConfirmacao = horaAtual();
      const atualMesa = Array.isArray(estado.comandas[mesa]) ? [...estado.comandas[mesa]] : [];

      const itensConfirmados = (pedidoAlvo.itens || []).map((it) => ({
        ...it,
        responsavel: responsavelComissao,
        confirmadoPor: operadorNome,
        validadoPor: operadorNome,
        status: "ativo",
        confirmadoEm: horaConfirmacao
      }));

      const insumosPosVenda = aplicarBaixaInsumosPorVenda(itensConfirmados);
      pedidosAtuais[idx] = {
        ...pedidoAlvo,
        status: "confirmado",
        confirmadoPor: operadorNome,
        validadoPor: operadorNome,
        confirmadoEm: horaConfirmacao
      };

      const pctMesa = estado.comissoesMesas?.[mesa]?.percentual ?? COMISSAO_PADRAO_PCT;
      const ativaMesa = estado.comissoesMesas?.[mesa]?.ativa !== false;

      await salvarCampos({
        comandas: {
          ...estado.comandas,
          [mesa]: [...atualMesa, ...itensConfirmados]
        },
        comissoesMesas: {
          ...estado.comissoesMesas,
          [mesa]: {
            ativa: ativaMesa,
            percentual: pctMesa,
            alteradoPor: estado.comissoesMesas?.[mesa]?.alteradoPor || "",
            alteradoEm: estado.comissoesMesas?.[mesa]?.alteradoEm || ""
          }
        },
        insumos: insumosPosVenda,
        pedidos: pedidosAtuais,
        ultimaAtualizacao: new Date().toISOString()
      });
      mostrarAviso(`Pedido da ${mesa} autorizado por ${operadorNome} (Resp.: ${responsavelComissao}).`);
      return;
    }

    const btnRecusar = e.target.closest("[data-recusar-pedido]");
    if (btnRecusar) {
      const pedidoId = btnRecusar.dataset.recusarPedido;
      const pedidosAtuais = Array.isArray(estado.pedidos) ? [...estado.pedidos] : [];
      const idx = pedidosAtuais.findIndex(
        (p) => p.id === pedidoId && (p.status === "pendente" || p.status === "visualizado")
      );
      if (idx < 0) return;

      const atendente = solicitarCredencialAtendente();
      if (!atendente) return;

      const motivoInput = prompt("Motivo da recusa do pedido:", "Item indisponível no momento");
      if (motivoInput === null) return;
      const motivoRecusa = motivoInput.trim() || "Recusado pelo atendimento";
      const horaRecusa = horaAtual();
      const operadorNome = `${atendente.nome} (${atendente.funcao})`;

      pedidosAtuais[idx] = {
        ...pedidosAtuais[idx],
        status: "recusado",
        motivoRecusa,
        recusadoPor: operadorNome,
        recusadoEm: horaRecusa
      };

      await salvarCampos({
        pedidos: pedidosAtuais,
        ultimaAtualizacao: new Date().toISOString()
      });
      mostrarAviso(`Pedido recusado por ${operadorNome}.`);
    }
  });
}

if (el.formLancamentoFisico) {
  el.formLancamentoFisico.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (servicoBloqueado()) return;
    const item = estado.cardapio.find((i) => i.id === el.selectItemFisico.value && i.disponivel);
    if (!item) return;

    const colSelecionado = (estado.colaboradores || []).find(
      (c) => `${c.nome} (${c.funcao})` === el.selectColaboradorFisico?.value
    );
    const atendente = solicitarCredencialAtendente(colSelecionado || null);
    if (!atendente) return;

    const quantidade = Math.max(1, Number(el.inputQtdFisico.value) || 1);
    const operadorNome = `${atendente.nome} (${atendente.funcao})`;
    const mesa = normalizarNomeMesa(estado.mesaAtual);
    const responsavelComissao = obterResponsavelComissionadoDaMesa(mesa, atendente);
    const atualMesa = Array.isArray(estado.comandas[mesa]) ? [...estado.comandas[mesa]] : [];

    const novo = {
      id: `fis-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      itemId: item.id,
      nome: item.nome,
      preco: Number(item.preco) || 0,
      quantidade,
      responsavel: responsavelComissao,
      confirmadoPor: operadorNome,
      status: "ativo",
      hora: horaAtual()
    };

    if (!verificarAlertaInsumos([novo])) return;

    const insumosPosVenda = aplicarBaixaInsumosPorVenda([novo]);
    el.inputQtdFisico.value = "1";

    const pctMesa = estado.comissoesMesas?.[mesa]?.percentual ?? COMISSAO_PADRAO_PCT;
    const ativaMesa = estado.comissoesMesas?.[mesa]?.ativa !== false;

    await salvarCampos({
      comandas: {
        ...estado.comandas,
        [mesa]: [...atualMesa, novo]
      },
      comissoesMesas: {
        ...estado.comissoesMesas,
        [mesa]: {
          ativa: ativaMesa,
          percentual: pctMesa,
          alteradoPor: estado.comissoesMesas?.[mesa]?.alteradoPor || "",
          alteradoEm: estado.comissoesMesas?.[mesa]?.alteradoEm || ""
        }
      },
      insumos: insumosPosVenda,
      ultimaAtualizacao: new Date().toISOString()
    });
    mostrarAviso(`Lançado ${quantidade}x ${item.nome} na ${mesa} (Autorizado por ${operadorNome}).`);
  });
}

if (el.comandaQuiosqueLista) {
  el.comandaQuiosqueLista.addEventListener("click", async (e) => {
    const btnComissao = e.target.closest("[data-toggle-comissao-mesa]");
    if (btnComissao) {
      const mesa = normalizarNomeMesa(btnComissao.dataset.toggleComissaoMesa || estado.mesaAtual);
      const atendente = solicitarCredencialAtendente();
      if (!atendente) return;

      const atualCfg = estado.comissoesMesas?.[mesa] || {
        ativa: true,
        percentual: COMISSAO_PADRAO_PCT
      };
      const novaAtiva = !(atualCfg.ativa !== false);
      const horaAlt = horaAtual();
      const respAlt = `${atendente.nome} (${atendente.funcao})`;

      await salvarCampos({
        comissoesMesas: {
          ...estado.comissoesMesas,
          [mesa]: {
            ativa: novaAtiva,
            percentual: Number(atualCfg.percentual ?? COMISSAO_PADRAO_PCT),
            alteradoPor: novaAtiva ? "" : respAlt,
            alteradoEm: novaAtiva ? "" : horaAlt
          }
        },
        ultimaAtualizacao: new Date().toISOString()
      });
      mostrarAviso(
        novaAtiva
          ? `Comissão da ${mesa} incluída novamente por ${respAlt}.`
          : `Comissão da ${mesa} excluída por ${respAlt}.`
      );
      return;
    }

    const btn = e.target.closest("[data-cancel-item]");
    if (!btn) return;
    const mesa = normalizarNomeMesa(estado.mesaAtual);
    const atualMesa = Array.isArray(estado.comandas[mesa]) ? [...estado.comandas[mesa]] : [];
    const alvo = atualMesa.find((x) => x.id === btn.dataset.cancelItem);
    if (!alvo || alvo.status === "cancelado") return;

    const atendente = solicitarCredencialAtendente();
    if (!atendente) return;

    const motivoInput = prompt(
      `Motivo do cancelamento de "${alvo.nome}" (${mesa}):`,
      "Demora no preparo / desistência do cliente"
    );
    if (motivoInput === null) return;
    const motivoCancelamento = motivoInput.trim() || "Cancelado pelo atendimento";
    const horaCancel = horaAtual();
    const canceladoPor = `${atendente.nome} (${atendente.funcao})`;

    const novaMesa = atualMesa.map((x) =>
      x.id === alvo.id
        ? {
            ...x,
            status: "cancelado",
            canceladoEm: horaCancel,
            motivoCancelamento,
            canceladoPor
          }
        : x
    );
    const insumosEstornados = estornarInsumoPorCancelamento(alvo);

    await salvarCampos({
      comandas: {
        ...estado.comandas,
        [mesa]: novaMesa
      },
      insumos: insumosEstornados,
      ultimaAtualizacao: new Date().toISOString()
    });
    mostrarAviso(`Item "${alvo.nome}" cancelado por ${canceladoPor} às ${horaCancel}.`);
  });
}

if (el.btnLimparComanda) {
  el.btnLimparComanda.addEventListener("click", async () => {
    const mesa = normalizarNomeMesa(estado.mesaAtual);
    if (!confirm(`Fechar e limpar a comanda da ${mesa}?`)) return;
    const comissoesSemMesa = { ...(estado.comissoesMesas || {}) };
    delete comissoesSemMesa[mesa];
    await salvarCampos({
      comandas: {
        ...estado.comandas,
        [mesa]: []
      },
      comissoesMesas: comissoesSemMesa,
      ultimaAtualizacao: new Date().toISOString()
    });
    mostrarAviso(`Comanda da ${mesa} limpa.`);
  });
}

if (el.formNovaCategoria) {
  el.formNovaCategoria.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nomeCat = el.inputNomeCategoria.value.trim();
    if (!nomeCat) return;
    const cats = estado.categorias.includes(nomeCat) ? estado.categorias : [...estado.categorias, nomeCat];
    el.inputNomeCategoria.value = "";
    await salvarCampos({ categorias: cats });
  });
}

if (el.formNovoItem) {
  el.formNovoItem.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = el.inputNomeItem.value.trim();
    const categoria = el.selectCatItem.value || "Bebidas";
    const preco = Number(el.inputPrecoItem.value);
    const insumoId = el.selectInsumoItem.value || "";
    const baixaPorVenda = insumoId ? Math.max(0.1, Number(el.inputBaixaInsumo.value) || 1) : 0;
    if (!nome || !(preco > 0)) return;

    const novoItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nome,
      categoria,
      preco,
      disponivel: true,
      insumoId,
      baixaPorVenda
    };

    el.inputNomeItem.value = "";
    el.inputPrecoItem.value = "";
    await salvarCampos({ cardapio: [...estado.cardapio, novoItem] });
    mostrarAviso(`Item "${nome}" salvo.`);
  });
}

if (el.listaGestaoCardapio) {
  el.listaGestaoCardapio.addEventListener("click", async (e) => {
    const btnToggle = e.target.closest("[data-toggle-item]");
    if (btnToggle) {
      const novoCard = estado.cardapio.map((i) =>
        i.id === btnToggle.dataset.toggleItem ? { ...i, disponivel: !i.disponivel } : i
      );
      await salvarCampos({ cardapio: novoCard });
      return;
    }
    const btnDel = e.target.closest("[data-del-item]");
    if (btnDel) {
      const novoCard = estado.cardapio.filter((i) => i.id !== btnDel.dataset.delItem);
      await salvarCampos({ cardapio: novoCard });
    }
  });
}

if (el.btnCarregarPrelistaInsumos) {
  el.btnCarregarPrelistaInsumos.addEventListener("click", async () => {
    const atuais = Array.isArray(estado.insumos) ? [...estado.insumos] : [];
    PRE_LISTA_INSUMOS.forEach((padrao) => {
      const existe = atuais.some((x) => x.nome.toLowerCase() === padrao.nome.toLowerCase());
      if (!existe) atuais.push({ ...padrao });
    });
    await salvarCampos({ insumos: atuais });
    mostrarAviso("Pré-lista padrão de bebidas e ingredientes carregada.");
  });
}

if (el.formNovoInsumo) {
  el.formNovoInsumo.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = el.inputNomeInsumo.value.trim();
    const categoria = el.selectCatInsumo.value || "Outros";
    const unidade = (el.inputUnidadeInsumo.value || "un").trim();
    const saldo = Math.max(0, Number(el.inputSaldoInsumo.value) || 0);
    const minimo = Math.max(0, Number(el.inputMinimoInsumo.value) || 0);
    if (!nome) return;

    const novoInsumo = {
      id: `ins-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nome,
      categoria,
      unidade,
      saldo,
      minimo,
      consumido: 0
    };

    e.target.reset();
    if (el.inputUnidadeInsumo) el.inputUnidadeInsumo.value = "un";
    if (el.inputSaldoInsumo) el.inputSaldoInsumo.value = "0";
    if (el.inputMinimoInsumo) el.inputMinimoInsumo.value = "5";

    await salvarCampos({ insumos: [...(estado.insumos || []), novoInsumo] });
    mostrarAviso(`Insumo "${nome}" adicionado.`);
  });
}

if (el.listaInsumosGestao) {
  el.listaInsumosGestao.addEventListener("click", async (e) => {
    const btnRepor = e.target.closest("[data-repor-insumo]");
    if (btnRepor) {
      const ins = (estado.insumos || []).find((x) => x.id === btnRepor.dataset.reporInsumo);
      if (!ins) return;
      const qtdStr = prompt(`Quantidade a repor para "${ins.nome}" (${ins.unidade}):`, "10");
      if (qtdStr === null) return;
      const qtd = Number(String(qtdStr).replace(",", "."));
      if (!(qtd > 0)) return;
      const novos = (estado.insumos || []).map((x) =>
        x.id === ins.id ? { ...x, saldo: Number((Number(x.saldo || 0) + qtd).toFixed(2)) } : x
      );
      await salvarCampos({ insumos: novos });
      mostrarAviso(`Reposição de +${qtd} ${ins.unidade} em "${ins.nome}".`);
      return;
    }

    const btnAjustar = e.target.closest("[data-ajustar-insumo]");
    if (btnAjustar) {
      const ins = (estado.insumos || []).find((x) => x.id === btnAjustar.dataset.ajustarInsumo);
      if (!ins) return;
      const novoSaldoStr = prompt(`Novo saldo exato de "${ins.nome}" (${ins.unidade}):`, String(ins.saldo || 0));
      if (novoSaldoStr === null) return;
      const novoSaldo = Number(String(novoSaldoStr).replace(",", "."));
      if (Number.isNaN(novoSaldo) || novoSaldo < 0) return;
      const novos = (estado.insumos || []).map((x) =>
        x.id === ins.id ? { ...x, saldo: Number(novoSaldo.toFixed(2)) } : x
      );
      await salvarCampos({ insumos: novos });
      mostrarAviso(`Saldo de "${ins.nome}" ajustado para ${novoSaldo} ${ins.unidade}.`);
    }
  });
}

if (el.formNovoColaborador) {
  garantirCamposCadastroColaborador();
  el.formNovoColaborador.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = el.inputNomeColaborador.value.trim();
    const funcao = el.inputFuncaoColaborador.value.trim();
    const loginRaw = document.getElementById("input-login-colaborador")?.value || nome;
    const login = normalizarLoginSimples(loginRaw);
    const senha = String(document.getElementById("input-senha-colaborador")?.value || "").trim() || "1234";
    const pctPadrao = funcao.toLowerCase().includes("caixa") ? 0 : COMISSAO_PADRAO_PCT;
    const comissaoRaw = Number(document.getElementById("input-comissao-colaborador")?.value);
    const comissaoPct = funcao.toLowerCase().includes("caixa")
      ? 0
      : Number.isFinite(comissaoRaw)
        ? Math.max(0, comissaoRaw)
        : pctPadrao;

    if (!nome || !funcao || !login) return;

    const loginDuplicado = (estado.colaboradores || []).some(
      (c) => c.ativo !== false && normalizarLoginSimples(c.login) === login
    );
    if (loginDuplicado) {
      mostrarAviso(`O login "${login}" já está em uso por outro colaborador ativo.`);
      return;
    }

    el.inputNomeColaborador.value = "";
    el.inputFuncaoColaborador.value = "";
    const inpLogin = document.getElementById("input-login-colaborador");
    const inpSenha = document.getElementById("input-senha-colaborador");
    const inpCom = document.getElementById("input-comissao-colaborador");
    if (inpLogin) inpLogin.value = "";
    if (inpSenha) inpSenha.value = "";
    if (inpCom) inpCom.value = String(COMISSAO_PADRAO_PCT);

    await salvarCampos({
      colaboradores: [
        ...(estado.colaboradores || []),
        {
          id: `col-${Date.now()}`,
          nome,
          funcao,
          login,
          senha,
          comissaoPct,
          ativo: true
        }
      ]
    });
    mostrarAviso(`Colaborador "${nome}" (login: ${login}) cadastrado.`);
  });
}

if (el.listaColaboradores) {
  el.listaColaboradores.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-toggle-col]");
    if (!btn) return;
    const cols = (estado.colaboradores || []).map((c) =>
      c.id === btn.dataset.toggleCol ? { ...c, ativo: !c.ativo } : c
    );
    await salvarCampos({ colaboradores: cols });
  });
}

if (el.btnAbrirFinanceiroDono) {
  el.btnAbrirFinanceiroDono.addEventListener("click", () => {
    const pin = (el.inputPinDonoLogin?.value || "").trim();
    if (pin === String(estado.pinDono || PIN_DONO_PADRAO) || usuarioAdmin) {
      financeiroLiberado = true;
      if (el.inputPinDonoLogin) el.inputPinDonoLogin.value = "";
      renderizarFinanceiroDono();
      mostrarAviso("Financeiro liberado.");
    } else {
      mostrarAviso("PIN do proprietário inválido.");
    }
  });
}

if (el.formNovaDespesa) {
  el.formNovaDespesa.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!financeiroLiberado && !usuarioAdmin) return;
    const descricao = el.inputDescDespesa.value.trim();
    const valor = Number(el.inputValorDespesa.value);
    if (!descricao || !(valor > 0)) return;
    const novas = [...(estado.despesas || []), { descricao, valor, hora: horaAtual() }];
    el.inputDescDespesa.value = "";
    el.inputValorDespesa.value = "";
    await salvarCampos({ despesas: novas });
    mostrarAviso("Despesa registrada.");
  });
}

if (el.listaDespesasDono) {
  el.listaDespesasDono.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-del-desp]");
    if (!btn || (!financeiroLiberado && !usuarioAdmin)) return;
    const novas = [...(estado.despesas || [])];
    novas.splice(Number(btn.dataset.delDesp), 1);
    await salvarCampos({ despesas: novas });
  });
}

if (el.btnEncerrarExpediente) {
  el.btnEncerrarExpediente.addEventListener("click", async () => {
    if (!financeiroLiberado && !usuarioAdmin) return;
    if (!confirm("Encerrar expediente e salvar o fechamento atual?")) return;
    const bruto = calcularFaturamentoBruto();
    const despesasTotal = (estado.despesas || []).reduce((acc, d) => acc + (Number(d.valor) || 0), 0);
    const saldo = bruto - despesasTotal;
    const comissoes = calcularComissoesPorAtendente();
    const novoFech = {
      dataHora: new Date().toLocaleString("pt-BR"),
      bruto,
      despesas: despesasTotal,
      saldo,
      comissoes
    };
    await salvarCampos({
      fechamentos: [...(estado.fechamentos || []), novoFech],
      comandas: {},
      comissoesMesas: {},
      pedidos: [],
      despesas: []
    });
    atendenteSessao = null;
    mostrarAviso("Expediente encerrado e salvo.");
  });
}

if (el.btnSalvarIdentidade) {
  garantirCampoEmailQuiosque();
  el.btnSalvarIdentidade.addEventListener("click", async () => {
    if (!usuarioAdmin) {
      abrirModalAcesso("admin");
      return;
    }
    const novoId = sanitizarId(el.inputIdEstabelecimento.value);
    const novoNome = el.inputNomeQuiosque.value.trim() || "Quiosque Beira Mar";
    const emailQuiosque = normalizarEmail(document.getElementById("input-email-quiosque")?.value || "");
    const valorMesaExtra = Math.max(0, Number(el.inputValorMesaExtra.value) || VALOR_PADRAO_MESA_EXTRA);
    const dataRenovacaoSolicitada = el.inputDataRenovacao.value || estado.assinatura?.dataRenovacao || dataMais30DiasISO();
    const status = el.selectStatusAssinatura.value || "ativo";

    if (!validarAlteracaoDataAssinatura(dataRenovacaoSolicitada)) {
      if (el.inputDataRenovacao) {
        el.inputDataRenovacao.value = estado.assinatura?.dataRenovacao || dataMais30DiasISO();
      }
      return;
    }

    const hojeISO = new Date().toISOString().slice(0, 10);
    const dataInicio = estado.assinatura?.dataInicioCarencia || hojeISO;
    const dataFimCarencia =
      estado.assinatura?.dataFimCarencia ||
      adicionarMesesISO(CARENCIA_MINIMA_MESES, new Date(`${dataInicio}T12:00:00`));

    estabelecimentoId = novoId;
    localStorage.setItem("quiosque_praia_estab_ativo", novoId);

    const snap = await getDoc(refEstab(novoId));
    const payload = {
      identidade: {
        ...estado.identidade,
        nome: novoNome,
        email: emailQuiosque
      },
      assinatura: {
        ...estado.assinatura,
        cicloCarenciaMeses: CARENCIA_MINIMA_MESES,
        dataInicioCarencia: dataInicio,
        dataFimCarencia,
        valorMesaExtra,
        dataRenovacao: dataRenovacaoSolicitada,
        status
      },
      atualizadoEm: serverTimestamp()
    };

    if (!snap.exists()) {
      await setDoc(refEstab(novoId), {
        ...estadoPadrao(),
        ...payload,
        criadoEm: serverTimestamp()
      });
    } else {
      await updateDoc(refEstab(novoId), payload);
    }

    assinarEstabelecimento();
    await carregarTodosEstabelecimentos();
    mostrarAviso(`Estabelecimento "${novoNome}" salvo.`);
  });
}

if (el.btnAtualizarListaEstab) {
  el.btnAtualizarListaEstab.addEventListener("click", carregarTodosEstabelecimentos);
}

if (el.listaEstabelecimentosAdmin) {
  el.listaEstabelecimentosAdmin.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-abrir-estab]");
    if (!btn) return;
    estabelecimentoId = sanitizarId(btn.dataset.abrirEstab);
    assinarEstabelecimento();
    renderizarAdminGeral();
  });
}

if (el.btnEntrarGoogle) {
  el.btnEntrarGoogle.addEventListener("click", async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      financeiroLiberado = true;
      fecharModalAcesso();
      estado.modoQuiosque = true;
      renderizarTudo();
    } catch (err) {
      console.error("Erro login Google:", err);
      if (el.erroPinModal) el.erroPinModal.textContent = "Não foi possível entrar com o Google.";
    }
  });
}

if (el.btnConfirmarPinModal) {
  el.btnConfirmarPinModal.addEventListener("click", async () => {
    const email = normalizarEmail(el.inputEmailAdmin?.value || "");
    const senhaOuPin = (el.inputSenhaAdmin?.value || "").trim();

    if (email && senhaOuPin) {
      try {
        await signInWithEmailAndPassword(auth, email, senhaOuPin);
        financeiroLiberado = true;
        fecharModalAcesso();
        estado.modoQuiosque = true;
        renderizarTudo();
        return;
      } catch (err) {
        if (el.erroPinModal) el.erroPinModal.textContent = "E-mail ou senha inválidos.";
        return;
      }
    }

    if (modoModalAcesso === "quiosque" && senhaOuPin === String(estado.pinDono || PIN_DONO_PADRAO)) {
      financeiroLiberado = true;
      fecharModalAcesso();
      estado.modoQuiosque = true;
      renderizarTudo();
      mostrarAviso("Painel do quiosque liberado.");
      return;
    }

    if (el.erroPinModal) {
      el.erroPinModal.textContent = "Credenciais ou PIN inválidos.";
    }
  });
}

if (el.btnCancelarPinModal) {
  el.btnCancelarPinModal.addEventListener("click", fecharModalAcesso);
}

if (el.btnSairAdmin) {
  el.btnSairAdmin.addEventListener("click", async () => {
    financeiroLiberado = false;
    atendenteSessao = null;
    estado.modoQuiosque = false;
    try {
      await signOut(auth);
    } catch {}
    renderizarTudo();
  });
}

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  eventoInstalacao = e;
});

if (el.btnInstalarApp) {
  el.btnInstalarApp.addEventListener("click", async () => {
    if (!eventoInstalacao) {
      mostrarAviso("Para instalar, use a opção 'Adicionar à tela inicial' no menu do navegador.");
      return;
    }
    eventoInstalacao.prompt();
    await eventoInstalacao.userChoice.catch(() => null);
    eventoInstalacao = null;
  });
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {});
  });
}

onAuthStateChanged(auth, async (user) => {
  usuarioAdmin = user || null;
  if (usuarioAdmin) {
    financeiroLiberado = true;
    await carregarTodosEstabelecimentos();
  } else {
    listaEstabelecimentos = [];
  }
  renderizarTudo();
});

assinarEstabelecimento();
renderizarTudo();

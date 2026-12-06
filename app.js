import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://blnrlwqazfvtbtqbadnd.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_q2ZR47lLDti-QxcCLsfCtw_guDx1Bsy";

const sb = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const STORAGE_KEY = "quiosque_pwa_cache_v16";
const LOJA_DEMO_ID = "quiosque-beira-mar";
const TOLERANCIA_ASSINATURA_DIAS = 5;
const MESAS_BASE_PLANO = 100;
const TEMPO_BLOQUEIO_INATIVIDADE_MS = 10 * 60 * 1000;
const MAX_TAMANHO_FOTO_BYTES = 1.5 * 1024 * 1024;
const TIPOS_FOTO_PERMITIDOS = ["image/jpeg", "image/png", "image/webp"];

window.__deferredInstallPrompt = window.__deferredInstallPrompt || null;
window.__pwaPromptPronto = Boolean(window.__deferredInstallPrompt);

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  window.__deferredInstallPrompt = e;
  window.__pwaPromptPronto = true;
  const btnInstalar = document.getElementById("btn-instalar-app");
  if (btnInstalar) btnInstalar.dataset.installReady = "1";
});

window.addEventListener("appinstalled", () => {
  window.__deferredInstallPrompt = null;
  window.__pwaPromptPronto = false;
  const btnInstalar = document.getElementById("btn-instalar-app");
  if (btnInstalar) btnInstalar.dataset.installReady = "0";
  mostrarToast("Aplicativo instalado com sucesso.");
});

const PLANOS_TABELA = {
  Essencial: {
    nome: "Essencial (Até 50 mesas)",
    limiteMesas: "Até 50 mesas",
    maxMesasBase: 50,
    acessos: "7 acessos (1 ADM titular + 1 caixa + 5 equipe/cozinha)",
    valorMensal: 149.9,
    valorTexto: "R$ 149,90 / mês"
  },
  Profissional: {
    nome: "Profissional (Até 100 mesas)",
    limiteMesas: "Até 100 mesas",
    maxMesasBase: 100,
    acessos: "12 acessos (1 ADM titular + 1 caixa + até 10 equipe/cozinha)",
    valorMensal: 249.9,
    valorTexto: "R$ 249,90 / mês"
  },
  "Rede / Multi-Quiosque": {
    nome: "Rede / Multi-Quiosque",
    limiteMesas: "Mais de 1 estabelecimento (configurável por unidade)",
    maxMesasBase: 100,
    acessos: "Acessos por unidade conforme pacote contratado",
    valorMensal: 399.9,
    valorTexto: "R$ 399,90 / mês (base até 2 unidades)"
  }
};

const ICONE_CARGO = {
  Cozinha: "🍳",
  Garçom: "🍽️",
  Atendente: "🏖️",
  Caixa: "💳",
  Gerente: "📋"
};

const SLIDES_APRESENTACAO = [
  {
    etapa: "1/6 • Visão Geral",
    titulo: "Quiosque & Bar em Tempo Real",
    foco: "Agilidade no atendimento da areia ao caixa e à cozinha",
    pontos: [
      "Cardápio digital com QR Code direto por mesa e categorias",
      "Comanda compartilhada por mesa com divisão de conta",
      "Tela exclusiva do setor Cozinha e sincronização em tempo real"
    ],
    narracao: "Com o Quiosque Praia, o cliente pede pela mesa, a cozinha recebe na hora e a equipe acompanha tudo sem perder pedidos."
  },
  {
    etapa: "2/6 • Plano Essencial",
    titulo: "Essencial — R$ 149,90 / mês",
    foco: "Até 50 mesas • 7 acessos inclusos",
    pontos: [
      "Limite: Até 50 mesas",
      "Acessos: 7 acessos (1 ADM titular + 1 caixa + 5 equipe/cozinha)",
      "Tolerância de 5 dias no vencimento"
    ],
    narracao: "O plano Essencial atende até 50 mesas com 7 acessos inclusos e tolerância de 5 dias."
  },
  {
    etapa: "3/6 • Plano Profissional",
    titulo: "Profissional — R$ 249,90 / mês",
    foco: "Até 100 mesas • 12 acessos inclusos",
    pontos: [
      "Limite: Até 100 mesas",
      "Acessos: 12 acessos (1 ADM titular + 1 caixa + até 10 equipe/cozinha)",
      "Inclui mapa de mesas, financeiro com balanço circular e tela da cozinha"
    ],
    narracao: "O plano Profissional amplia para até 100 mesas e 12 acessos para operação completa."
  },
  {
    etapa: "4/6 • Rede / Multi-Quiosque",
    titulo: "Rede / Multi-Quiosque — R$ 399,90 / mês (base até 2 unidades)",
    foco: "Mais de 1 estabelecimento • Acessos configuráveis por unidade",
    pontos: [
      "Limite: Mais de 1 estabelecimento (configurável por unidade)",
      "Acessos: Acessos por unidade conforme pacote contratado",
      "Valor base de R$ 399,90/mês até 2 unidades com gestão centralizada"
    ],
    narracao: "Para operações com mais de um quiosque, o plano Rede / Multi-Quiosque centraliza unidades com acessos por unidade."
  },
  {
    etapa: "5/6 • Módulo Mesas Adicionais",
    titulo: "Módulo Mesas Adicionais — R$ 2,50 / mesa extra",
    foco: "Pacote avulso de mesas extras (ou 10 mesas por R$ 20,00)",
    pontos: [
      "Valor avulso: R$ 2,50 por mesa extra ou pacote de 10 mesas por R$ 20,00",
      "Acessos: Sem alteração de acessos base",
      "Ideal para picos de movimento e alta temporada"
    ],
    narracao: "Precisou de mais mesas? O módulo adicional custa R$ 2,50 por mesa ou 10 mesas por R$ 20,00 sem alterar os acessos base."
  },
  {
    etapa: "6/6 • Segurança e Cozinha",
    titulo: "Setor Cozinha Dedicado, QR por Mesa e RLS",
    foco: "Isolamento por loja_id, RPC idempotente e fila da cozinha",
    pontos: [
      "Cadastro de equipe com ícone 🍳 Cozinha e tela exclusiva de preparo",
      "QR Code direto no painel do cardápio por mesa",
      "Políticas RLS por loja_id e função RPC com preço validado no cardápio"
    ],
    narracao: "Cada quiosque opera com segurança no banco, QR por mesa no cardápio e fila dedicada para a cozinha."
  }
];

function escapeHtml(valor) {
  return String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizarIdLoja(valor) {
  const limpo = String(valor || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return limpo.slice(0, 60);
}

function normalizarNumeroMesa(val) {
  const num = parseInt(String(val || "1").replace(/\D+/g, ""), 10);
  if (isNaN(num) || num < 1) return 1;
  return Math.min(200, num);
}

function formatarMesa(val) {
  const n = normalizarNumeroMesa(val);
  return `Mesa ${String(n).padStart(2, "0")}`;
}

function formatarMoeda(v) {
  return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatarDataISO(dateObj) {
  const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
  if (Number.isNaN(d.getTime())) return "";
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

function somarDiasOuMesesISO(dataBaseISO, { dias = 0, meses = 0 } = {}) {
  const base = dataBaseISO && /^\d{4}-\d{2}-\d{2}$/.test(dataBaseISO)
    ? new Date(`${dataBaseISO}T00:00:00`)
    : new Date();
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const inicio = base < hoje ? hoje : base;
  const alvo = new Date(inicio.getFullYear(), inicio.getMonth() + meses, inicio.getDate() + dias);
  return formatarDataISO(alvo);
}

function gerarIdEvento(prefixo = "evt") {
  return `${prefixo}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function mostrarToast(msg) {
  const el = document.getElementById("aviso-toast");
  if (!el) return;
  el.textContent = String(msg || "");
  el.classList.add("visivel");
  clearTimeout(mostrarToast._t);
  mostrarToast._t = setTimeout(() => el.classList.remove("visivel"), 3200);
}

function atualizarStatusNuvem(texto) {
  const el = document.getElementById("texto-nuvem-status");
  if (el) el.textContent = `Nuvem: ${texto}`;
}

function avaliarAssinatura(statusAssinatura, dataRenovacao) {
  const statusNorm = String(statusAssinatura || "ativo").toLowerCase();
  if (["bloqueado", "suspenso", "cancelado", "inativo", "vencido"].includes(statusNorm)) {
    return {
      permitida: false,
      emTolerancia: false,
      diasAtraso: 0,
      mensagem: "Serviço temporariamente bloqueado/suspenso por pendência de pagamento do ciclo mensal."
    };
  }

  if (!dataRenovacao || !/^\d{4}-\d{2}-\d{2}$/.test(dataRenovacao)) {
    return { permitida: true, emTolerancia: false, diasAtraso: 0, mensagem: "" };
  }

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const venc = new Date(`${dataRenovacao}T00:00:00`);
  const diffDias = Math.floor((hoje - venc) / (1000 * 60 * 60 * 24));

  if (diffDias <= 0) {
    return { permitida: true, emTolerancia: false, diasAtraso: 0, mensagem: "" };
  }

  if (diffDias <= TOLERANCIA_ASSINATURA_DIAS) {
    return {
      permitida: true,
      emTolerancia: true,
      diasAtraso: diffDias,
      mensagem: `Assinatura vencida há ${diffDias} dia(s). Período de tolerância de ${TOLERANCIA_ASSINATURA_DIAS} dias ativo.`
    };
  }

  return {
    permitida: false,
    emTolerancia: false,
    diasAtraso: diffDias,
    mensagem: `Assinatura vencida há ${diffDias} dias (tolerância de ${TOLERANCIA_ASSINATURA_DIAS} dias encerrada).`
  };
}

function criarLojaPadrao(id = LOJA_DEMO_ID, nome = "Quiosque Beira Mar (Demo)") {
  const idLimpo = sanitizarIdLoja(id) || LOJA_DEMO_ID;
  return {
    id: idLimpo,
    nomeEstabelecimento: String(nome || idLimpo).trim().slice(0, 100),
    subtitulo: "Cardápio digital e comanda compartilhada da mesa",
    plano: "Profissional",
    statusAssinatura: "ativo",
    dataRenovacao: somarDiasOuMesesISO("", { dias: 30 }),
    ehDemo: idLimpo === LOJA_DEMO_ID,
    qtdMesas: MESAS_BASE_PLANO,
    mesasExtras: 0,
    valorMesaExtra: 2.5,
    acrescimoMesasLiberado: true,
    rascunhoQuiosque: "",
    somAlertaAtivo: true,
    intensidadeSom: "normal",
    categorias: ["Porções", "Bebidas", "Petiscos", "Sobremesas"],
    cardapio: [
      { id: "item-1", nome: "Porção Batata Frita", categoria: "Porções", preco: 32.0, foto: "", vaiParaCozinha: true },
      { id: "item-2", nome: "Água de Coco Gelada", categoria: "Bebidas", preco: 9.0, foto: "", vaiParaCozinha: false },
      { id: "item-3", nome: "Cerveja Long Neck", categoria: "Bebidas", preco: 12.0, foto: "", vaiParaCozinha: false },
      { id: "item-4", nome: "Isca de Peixe", categoria: "Petiscos", preco: 44.0, foto: "", vaiParaCozinha: true }
    ],
    funcionarios: [
      { id: "func-1", nome: "Cozinha Principal", cargo: "Cozinha", codigo: "CZ-01" },
      { id: "func-2", nome: "Carlos Silva", cargo: "Garçom", codigo: "G-01" },
      { id: "func-3", nome: "Marina Souza", cargo: "Caixa", codigo: "C-01" }
    ],
    comandas: {},
    ultimaAtividadeMesa: {},
    comandasFechadasExpediente: [],
    despesas: [],
    fechamentos: []
  };
}

function carregarDbInicial() {
  try {
    ["quiosque_pwa_db_v12", "quiosque_pwa_db_v13", "quiosque_pwa_cache_v14", "quiosque_pwa_cache_v15"].forEach((k) =>
      localStorage.removeItem(k)
    );
  } catch {}

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.dadosPorLoja && typeof parsed.dadosPorLoja === "object") {
        const lojaId = sanitizarIdLoja(parsed.idEstabelecimento) || LOJA_DEMO_ID;
        return {
          idEstabelecimento: lojaId,
          mesaAtiva: formatarMesa(parsed.mesaAtiva || "Mesa 01"),
          categoriaAtiva: parsed.categoriaAtiva || "Todas",
          modoPainel: "cliente",
          usuarioAutenticadoId: "",
          usuarioAutenticadoEmail: "",
          adminMasterAutorizado: false,
          lojasMembroAutorizadas: [],
          slideAtual: Number(parsed.slideAtual || 0),
          autoApresentacao: false,
          filaEventos: Array.isArray(parsed.filaEventos) ? parsed.filaEventos : [],
          dadosPorLoja: parsed.dadosPorLoja
        };
      }
    }
  } catch {}

  return {
    idEstabelecimento: LOJA_DEMO_ID,
    mesaAtiva: "Mesa 01",
    categoriaAtiva: "Todas",
    modoPainel: "cliente",
    usuarioAutenticadoId: "",
    usuarioAutenticadoEmail: "",
    adminMasterAutorizado: false,
    lojasMembroAutorizadas: [],
    slideAtual: 0,
    autoApresentacao: false,
    filaEventos: [],
    dadosPorLoja: {
      [LOJA_DEMO_ID]: criarLojaPadrao(LOJA_DEMO_ID, "Quiosque Beira Mar (Demo)")
    }
  };
}

let db = carregarDbInicial();
let carrinhoCliente = [];
let fotoItemRascunho = "";
let pendenteAcaoPosLogin = null;
let timerAutoSlide = null;
let timerInatividade = null;
let canalRealtimeLoja = null;
let realtimeLojaAssinada = "";
let verificandoSessaoPromise = null;
let ultimoUserIdChecado = null;
let audioCtxGlobal = null;

function desbloquearAudio() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxGlobal) audioCtxGlobal = new AudioCtx();
    if (audioCtxGlobal.state === "suspended") {
      audioCtxGlobal.resume().catch(() => {});
    }
    return audioCtxGlobal;
  } catch {
    return null;
  }
}

function loja(idAlvo = null) {
  const id = sanitizarIdLoja(idAlvo || db.idEstabelecimento) || LOJA_DEMO_ID;
  if (!idAlvo) db.idEstabelecimento = id;
  if (!db.dadosPorLoja[id]) {
    db.dadosPorLoja[id] = criarLojaPadrao(id, id === LOJA_DEMO_ID ? "Quiosque Beira Mar (Demo)" : id);
  }
  const l = db.dadosPorLoja[id];
  const planoObj = PLANOS_TABELA[l.plano] || PLANOS_TABELA.Profissional;
  if (!l.plano || !PLANOS_TABELA[l.plano]) l.plano = "Profissional";
  if (!l.statusAssinatura) l.statusAssinatura = "ativo";
  if (!l.qtdMesas) l.qtdMesas = planoObj.maxMesasBase;
  if (typeof l.mesasExtras !== "number") l.mesasExtras = 0;
  if (typeof l.valorMesaExtra !== "number") l.valorMesaExtra = 2.5;
  if (typeof l.acrescimoMesasLiberado !== "boolean") l.acrescimoMesasLiberado = true;
  if (!Array.isArray(l.funcionarios)) l.funcionarios = [];
  if (!l.ultimaAtividadeMesa) l.ultimaAtividadeMesa = {};
  if (!Array.isArray(l.comandasFechadasExpediente)) l.comandasFechadasExpediente = [];
  if (!Array.isArray(l.despesas)) l.despesas = [];
  if (!Array.isArray(l.fechamentos)) l.fechamentos = [];
  return l;
}

function itemVaiParaCozinha(l, item) {
  if (typeof item?.vaiParaCozinha === "boolean") return item.vaiParaCozinha;
  const doCardapio = (l.cardapio || []).find(
    (c) => String(c.id) === String(item?.id) || String(c.nome).toLowerCase() === String(item?.nome || "").toLowerCase()
  );
  if (doCardapio && typeof doCardapio.vaiParaCozinha === "boolean") {
    return doCardapio.vaiParaCozinha;
  }
  const cat = String(item?.categoria || doCardapio?.categoria || "").toLowerCase();
  return !cat.includes("bebida");
}

function usuarioTemAcessoLoja(lojaId) {
  if (db.adminMasterAutorizado) return true;
  const idLimpo = sanitizarIdLoja(lojaId);
  return Array.isArray(db.lojasMembroAutorizadas) && db.lojasMembroAutorizadas.includes(idLimpo);
}

function obterTotalMesasLoja(l) {
  const planoObj = PLANOS_TABELA[l.plano] || PLANOS_TABELA.Profissional;
  const base = Math.max(1, Math.min(planoObj.maxMesasBase, Number(l.qtdMesas || planoObj.maxMesasBase)));
  const extra = l.acrescimoMesasLiberado ? Math.max(0, Math.min(100, Number(l.mesasExtras || 0))) : 0;
  return Math.min(200, base + extra);
}

function obterCobrancaMesasExtras(l) {
  const extra = l.acrescimoMesasLiberado ? Math.max(0, Math.min(100, Number(l.mesasExtras || 0))) : 0;
  const valorUnit = Math.max(0, Number(l.valorMesaExtra ?? 2.5));
  const pacotesDeDez = Math.floor(extra / 10);
  const avulsas = extra % 10;
  const valorPacoteDez = valorUnit === 2.5 ? 20.0 : 10 * valorUnit;
  return pacotesDeDez * valorPacoteDez + avulsas * valorUnit;
}

function salvarCacheOffline() {
  try {
    const cachePorLoja = {};
    Object.entries(db.dadosPorLoja).forEach(([id, item]) => {
      cachePorLoja[id] = {
        id: item.id,
        nomeEstabelecimento: item.nomeEstabelecimento,
        subtitulo: item.subtitulo,
        rascunhoQuiosque: item.rascunhoQuiosque || "",
        somAlertaAtivo: item.somAlertaAtivo !== false,
        intensidadeSom: item.intensidadeSom || "normal",
        categorias: item.categorias || [],
        cardapio: item.cardapio || [],
        comandas: item.comandas || {},
        ultimaAtividadeMesa: item.ultimaAtividadeMesa || {}
      };
    });

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        idEstabelecimento: db.idEstabelecimento,
        mesaAtiva: db.mesaAtiva,
        categoriaAtiva: db.categoriaAtiva,
        slideAtual: db.slideAtual,
        filaEventos: db.filaEventos,
        dadosPorLoja: cachePorLoja
      })
    );
  } catch {}
}

function salvar(tipoEvento = null, payload = null) {
  if (tipoEvento) {
    db.filaEventos.push({
      id: payload?.idEvento || gerarIdEvento(tipoEvento),
      lojaId: sanitizarIdLoja(payload?.lojaId || db.idEstabelecimento),
      tipo: tipoEvento,
      payload: payload || {},
      criadoEm: new Date().toISOString()
    });
  }
  salvarCacheOffline();
  renderTudo();
  if (tipoEvento && navigator.onLine) {
    processarFilaSincronizacao();
  }
}

function aplicarVisibilidadeAdminDOM(autorizado) {
  document.querySelectorAll("[data-admin-only]").forEach((el) => {
    el.classList.toggle("oculto-adm", !autorizado);
  });
}

async function verificarSessaoEAdminMaster(forcar = false) {
  if (verificandoSessaoPromise && !forcar) {
    return verificandoSessaoPromise;
  }

  verificandoSessaoPromise = (async () => {
    try {
      const { data: { session }, error } = await sb.auth.getSession();
      if (error || !session || !session.user) {
        ultimoUserIdChecado = null;
        db.usuarioAutenticadoId = "";
        db.usuarioAutenticadoEmail = "";
        db.adminMasterAutorizado = false;
        db.lojasMembroAutorizadas = [];
        if (db.modoPainel !== "cliente") db.modoPainel = "cliente";
        aplicarVisibilidadeAdminDOM(false);
        renderTudo();
        return { autenticado: false, isAdminMaster: false };
      }

      const uid = session.user.id;
      if (!forcar && ultimoUserIdChecado === uid) {
        return { autenticado: true, isAdminMaster: Boolean(db.adminMasterAutorizado) };
      }

      ultimoUserIdChecado = uid;
      db.usuarioAutenticadoId = uid;
      db.usuarioAutenticadoEmail = session.user.email || uid;

      const { data: perfil, error: errPerfil } = await sb
        .from("perfis_acesso")
        .select("role, ativo")
        .eq("user_id", uid)
        .maybeSingle();

      const isMaster = Boolean(!errPerfil && perfil && perfil.ativo && perfil.role === "admin_master");
      db.adminMasterAutorizado = isMaster;

      const { data: vinculos, error: errVinc } = await sb
        .from("membros_loja")
        .select("loja_id")
        .eq("user_id", uid)
        .eq("ativo", true);

      db.lojasMembroAutorizadas = !errVinc && Array.isArray(vinculos)
        ? vinculos.map((v) => sanitizarIdLoja(v.loja_id)).filter(Boolean)
        : [];

      if (!isMaster && db.modoPainel === "admin") {
        db.modoPainel = "quiosque";
      }

      aplicarVisibilidadeAdminDOM(isMaster);
      renderTudo();
      return { autenticado: true, isAdminMaster: isMaster };
    } catch {
      db.adminMasterAutorizado = false;
      aplicarVisibilidadeAdminDOM(false);
      return { autenticado: false, isAdminMaster: false };
    } finally {
      verificandoSessaoPromise = null;
    }
  })();

  return verificandoSessaoPromise;
}

function abrirModalLogin(callback) {
  pendenteAcaoPosLogin = callback || null;
  document.getElementById("input-login-senha").value = "";
  const modal = document.getElementById("modal-login-operador");
  modal.classList.add("aberto");
  modal.setAttribute("aria-hidden", "false");
  document.getElementById("input-login-email").focus();
}

function fecharModalLogin() {
  pendenteAcaoPosLogin = null;
  const modal = document.getElementById("modal-login-operador");
  modal.classList.remove("aberto");
  modal.setAttribute("aria-hidden", "true");
}

async function realizarLoginOperador() {
  desbloquearAudio();
  const email = (document.getElementById("input-login-email").value || "").trim();
  const password = document.getElementById("input-login-senha").value || "";
  if (!email || !password) {
    mostrarToast("Informe e-mail e senha.");
    return;
  }

  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) {
    mostrarToast("Falha na autenticação. Verifique suas credenciais.");
    return;
  }

  const cb = pendenteAcaoPosLogin;
  fecharModalLogin();
  const status = await verificarSessaoEAdminMaster(true);
  await carregarDadosLojaDoSupabase(db.idEstabelecimento);
  await processarFilaSincronizacao();
  mostrarToast("Sessão autenticada.");
  if (cb) cb(status);
}

async function encerrarSessaoOperador() {
  try {
    await sb.auth.signOut();
  } catch {}
  ultimoUserIdChecado = null;
  db.usuarioAutenticadoId = "";
  db.usuarioAutenticadoEmail = "";
  db.adminMasterAutorizado = false;
  db.lojasMembroAutorizadas = [];
  db.modoPainel = "cliente";
  aplicarVisibilidadeAdminDOM(false);
  renderTudo();
  mostrarToast("Sessão encerrada.");
}

async function selecionarModoPainel(modo) {
  desbloquearAudio();

  if (modo === "cliente") {
    db.modoPainel = "cliente";
    renderTudo();
    return;
  }

  if (db.usuarioAutenticadoId) {
    if (modo === "admin") {
      if (!db.adminMasterAutorizado) {
        mostrarToast("Acesso restrito ao perfil ADM Master.");
        return;
      }
      db.modoPainel = "admin";
      renderTudo();
      carregarEstabelecimentosMasterSupabase();
      return;
    }

    if (!usuarioTemAcessoLoja(db.idEstabelecimento)) {
      mostrarToast("Conta sem vínculo ativo com este estabelecimento.");
      return;
    }

    db.modoPainel = modo;
    renderTudo();
    carregarDadosLojaDoSupabase(db.idEstabelecimento);
    return;
  }

  const status = await verificarSessaoEAdminMaster(true);
  if (!status.autenticado) {
    abrirModalLogin((novoStatus) => {
      if (!novoStatus.autenticado) return;
      if (modo === "admin" && !novoStatus.isAdminMaster) {
        mostrarToast("Acesso restrito ao perfil ADM Master.");
        return;
      }
      if (modo !== "admin" && !usuarioTemAcessoLoja(db.idEstabelecimento)) {
        mostrarToast("Conta sem vínculo ativo com este estabelecimento.");
        return;
      }
      db.modoPainel = modo;
      renderTudo();
      if (modo === "admin") carregarEstabelecimentosMasterSupabase();
      else carregarDadosLojaDoSupabase(db.idEstabelecimento);
    });
    return;
  }

  if (modo === "admin" && !status.isAdminMaster) {
    mostrarToast("Acesso restrito ao perfil ADM Master.");
    return;
  }
  if (modo !== "admin" && !usuarioTemAcessoLoja(db.idEstabelecimento)) {
    mostrarToast("Conta sem vínculo ativo com este estabelecimento.");
    return;
  }

  db.modoPainel = modo;
  renderTudo();
  if (modo === "admin") carregarEstabelecimentosMasterSupabase();
  else carregarDadosLojaDoSupabase(db.idEstabelecimento);
}

function tocarAlertaSonoro(intensidade = "normal") {
  const l = loja();
  if (l.somAlertaAtivo === false) return;
  const ctx = desbloquearAudio();
  if (!ctx) return;

  try {
    const agora = ctx.currentTime;
    const mult = intensidade === "maximo" ? 0.5 : intensidade === "alto" ? 0.32 : 0.18;
    [0, 0.18].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(idx === 0 ? 780 : 980, agora + offset);
      gain.gain.setValueAtTime(mult, agora + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, agora + offset + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(agora + offset);
      osc.stop(agora + offset + 0.17);
    });
  } catch {}
}

async function sincronizarEventoNoSupabase(evento) {
  if (!evento) return false;
  const lojaId = sanitizarIdLoja(evento.lojaId || db.idEstabelecimento);
  const l = loja(lojaId);
  const payload = evento.payload || {};

  try {
    if (evento.tipo === "pedido_qr") {
      const itensMinimos = (Array.isArray(payload.itens) ? payload.itens : [])
        .filter((it) => it && (it.id || it.nome))
        .map((it) => ({
          id: it.id ? String(it.id) : "",
          nome: it.nome ? String(it.nome) : "",
          qtd: Math.max(1, Math.min(50, parseInt(it.qtd || "1", 10)))
        }));

      if (!itensMinimos.length) return true;

      const { data, error } = await sb.rpc("registrar_pedido_cliente", {
        p_loja_id: lojaId,
        p_mesa: formatarMesa(payload.mesa || db.mesaAtiva),
        p_itens: itensMinimos,
        p_id_evento: evento.id
      });

      if (error) {
        if (error.message?.toLowerCase().includes("assinatura_bloqueada")) {
          mostrarToast("Pedido não aceito: assinatura do estabelecimento bloqueada ou vencida.");
        }
        return Number(error.status) >= 400;
      }

      if (data && data.ok === false) {
        if (data.erro === "assinatura_bloqueada") {
          mostrarToast("Assinatura do estabelecimento bloqueada ou vencida.");
        }
        return true;
      }
      return true;
    }

    if (evento.tipo === "config_estabelecimento" && db.usuarioAutenticadoId && usuarioTemAcessoLoja(lojaId)) {
      const planoObj = PLANOS_TABELA[l.plano] || PLANOS_TABELA.Profissional;
      const { error } = await sb
        .from("estabelecimentos")
        .update({
          nome: l.nomeEstabelecimento,
          subtitulo: l.subtitulo,
          qtd_mesas: Math.max(1, Math.min(planoObj.maxMesasBase, Number(l.qtdMesas || planoObj.maxMesasBase))),
          mesas_extras: l.acrescimoMesasLiberado ? Math.max(0, Math.min(100, Number(l.mesasExtras || 0))) : 0,
          atualizado_em: new Date().toISOString()
        })
        .eq("id", lojaId);
      if (error) return Number(error.status) >= 400;
      return true;
    }

    if (evento.tipo === "item_cardapio" && payload.item && db.usuarioAutenticadoId && usuarioTemAcessoLoja(lojaId)) {
      const it = payload.item;
      const { error } = await sb.from("cardapio").upsert(
        {
          id: it.id,
          loja_id: lojaId,
          nome: it.nome,
          categoria_nome: it.categoria || "Geral",
          preco: Number(it.preco || 0),
          vai_para_cozinha: typeof it.vaiParaCozinha === "boolean" ? it.vaiParaCozinha : true,
          ativo: true,
          atualizado_em: new Date().toISOString()
        },
        { onConflict: "id" }
      );
      if (error) return Number(error.status) >= 400;
      return true;
    }

    if (evento.tipo === "funcionario_add" && payload.funcionario && db.usuarioAutenticadoId && usuarioTemAcessoLoja(lojaId)) {
      const f = payload.funcionario;
      const { error } = await sb.from("funcionarios_loja").upsert(
        {
          id: f.id,
          loja_id: lojaId,
          nome: f.nome,
          cargo: f.cargo || "Atendente",
          codigo: f.codigo || "",
          ativo: true
        },
        { onConflict: "id" }
      );
      if (error) return Number(error.status) >= 400;
      return true;
    }

    if (evento.tipo === "funcionario_remove" && payload.idFuncionario && db.usuarioAutenticadoId && usuarioTemAcessoLoja(lojaId)) {
      const { error } = await sb
        .from("funcionarios_loja")
        .delete()
        .eq("id", payload.idFuncionario)
        .eq("loja_id", lojaId);
      if (error) return Number(error.status) >= 400;
      return true;
    }

    if (evento.tipo === "lancamento_item_comanda" && payload.item && db.usuarioAutenticadoId && usuarioTemAcessoLoja(lojaId)) {
      const it = payload.item;
      const { error } = await sb.from("comandas_itens").upsert(
        {
          loja_id: lojaId,
          mesa: formatarMesa(payload.mesa || db.mesaAtiva),
          item_cardapio_id: it.id || null,
          nome: it.nome,
          categoria: it.categoria || "Geral",
          preco: Number(it.preco || 0),
          qtd: Number(it.qtd || 1),
          responsavel: it.responsavel || "Equipe",
          pago_na_hora: Boolean(it.pagoNaHora),
          status: it.status || "ativo",
          status_cozinha: it.statusCozinha || "na_fila",
          id_evento: evento.id,
          atualizado_em: new Date().toISOString()
        },
        { onConflict: "id_evento", ignoreDuplicates: true }
      );
      if (error) return Number(error.status) >= 400;
      return true;
    }

    if (evento.tipo === "toggle_cancelamento_item" && payload.itemIdDb && db.usuarioAutenticadoId && usuarioTemAcessoLoja(lojaId)) {
      const { error } = await sb
        .from("comandas_itens")
        .update({ status: payload.novoStatus, atualizado_em: new Date().toISOString() })
        .eq("id", payload.itemIdDb)
        .eq("loja_id", lojaId);
      if (error) return Number(error.status) >= 400;
      return true;
    }

    if (evento.tipo === "status_cozinha_item" && payload.itemIdDb && db.usuarioAutenticadoId && usuarioTemAcessoLoja(lojaId)) {
      const { error } = await sb
        .from("comandas_itens")
        .update({ status_cozinha: payload.novoStatusCozinha, atualizado_em: new Date().toISOString() })
        .eq("id", payload.itemIdDb)
        .eq("loja_id", lojaId);
      if (error) return Number(error.status) >= 400;
      return true;
    }

    if (evento.tipo === "fechar_comanda" && db.usuarioAutenticadoId && usuarioTemAcessoLoja(lojaId)) {
      const mesaAlvo = formatarMesa(payload.mesa || db.mesaAtiva);
      const { error: errFechada } = await sb.from("comandas_fechadas").upsert(
        {
          loja_id: lojaId,
          mesa: mesaAlvo,
          hora_fechamento: payload.horaFechamento || "",
          resumo_itens: payload.resumoItens || "",
          total: Number(payload.total || 0),
          id_evento: evento.id
        },
        { onConflict: "id_evento", ignoreDuplicates: true }
      );
      if (errFechada) return Number(errFechada.status) >= 400;

      if (Array.isArray(payload.itensIdsDb) && payload.itensIdsDb.length) {
        await sb.from("comandas_itens").delete().eq("loja_id", lojaId).in("id", payload.itensIdsDb);
      } else {
        await sb.from("comandas_itens").delete().eq("loja_id", lojaId).eq("mesa", mesaAlvo);
      }
      return true;
    }

    if (evento.tipo === "despesa_nova" && payload.despesa && db.usuarioAutenticadoId && usuarioTemAcessoLoja(lojaId)) {
      const d = payload.despesa;
      const { error } = await sb.from("despesas").upsert(
        {
          loja_id: lojaId,
          descricao: d.descricao,
          valor: Number(d.valor || 0),
          hora_registro: d.hora || "",
          id_evento: evento.id
        },
        { onConflict: "id_evento", ignoreDuplicates: true }
      );
      if (error) return Number(error.status) >= 400;
      return true;
    }

    if (evento.tipo === "encerrar_expediente" && payload.fechamento && db.usuarioAutenticadoId && usuarioTemAcessoLoja(lojaId)) {
      const f = payload.fechamento;
      const { error } = await sb.from("fechamentos_expediente").upsert(
        {
          loja_id: lojaId,
          data_hora_texto: f.dataHora,
          faturamento_bruto: Number(f.bruto || 0),
          total_despesas: Number(f.despesas || 0),
          saldo_liquido: Number(f.saldo || 0),
          id_evento: evento.id
        },
        { onConflict: "id_evento", ignoreDuplicates: true }
      );
      if (error) return Number(error.status) >= 400;
      return true;
    }

    return true;
  } catch {
    return false;
  }
}

async function processarFilaSincronizacao() {
  if (!navigator.onLine) {
    atualizarStatusNuvem("Offline • Fila salva");
    return;
  }
  if (!Array.isArray(db.filaEventos) || !db.filaEventos.length) {
    atualizarStatusNuvem("Sincronizado");
    return;
  }

  const restantes = [];
  for (const evt of db.filaEventos) {
    const ok = await sincronizarEventoNoSupabase(evt);
    if (!ok) restantes.push(evt);
  }
  db.filaEventos = restantes;
  salvarCacheOffline();
  atualizarStatusNuvem(restantes.length ? `${restantes.length} pendente(s)` : "Sincronizado");
}

function aplicarDadosEstabelecimentoNaLoja(row) {
  const idLimpo = sanitizarIdLoja(row?.id);
  if (!idLimpo) return;
  const alvo = loja(idLimpo);
  if (row.nome) alvo.nomeEstabelecimento = row.nome;
  if (row.subtitulo) alvo.subtitulo = row.subtitulo;
  if (row.plano && PLANOS_TABELA[row.plano]) alvo.plano = row.plano;
  if (row.status_assinatura) alvo.statusAssinatura = row.status_assinatura;
  const renov = row.data_renovacao || row.data_vencimento || "";
  alvo.dataRenovacao = renov ? String(renov).slice(0, 10) : "";
  if (typeof row.eh_demo === "boolean") alvo.ehDemo = row.eh_demo;
  if (typeof row.qtd_mesas === "number" && row.qtd_mesas > 0) alvo.qtdMesas = row.qtd_mesas;
  if (typeof row.mesas_extras === "number") alvo.mesasExtras = row.mesas_extras;
  if (typeof row.valor_mesa_extra === "number") alvo.valorMesaExtra = Number(row.valor_mesa_extra);
  if (typeof row.acrescimo_mesas_liberado === "boolean") alvo.acrescimoMesasLiberado = row.acrescimo_mesas_liberado;
}

async function carregarEstabelecimentosMasterSupabase() {
  if (!navigator.onLine || !db.adminMasterAutorizado) return;
  try {
    const { data, error } = await sb
      .from("estabelecimentos")
      .select("id, nome, subtitulo, qtd_mesas, mesas_extras, valor_mesa_extra, acrescimo_mesas_liberado, plano, status_assinatura, data_vencimento, data_renovacao, eh_demo")
      .order("nome", { ascending: true });

    if (error || !Array.isArray(data)) return;
    data.forEach((row) => aplicarDadosEstabelecimentoNaLoja(row));
    salvarCacheOffline();
    renderTudo();
  } catch {}
}

async function carregarDadosLojaDoSupabase(lojaId) {
  const idLimpo = sanitizarIdLoja(lojaId);
  if (!idLimpo || !navigator.onLine) return false;

  try {
    const { data: estab } = await sb
      .from("estabelecimentos")
      .select("id, nome, subtitulo, qtd_mesas, mesas_extras, valor_mesa_extra, acrescimo_mesas_liberado, plano, status_assinatura, data_vencimento, data_renovacao, eh_demo")
      .eq("id", idLimpo)
      .maybeSingle();

    const l = loja(idLimpo);
    if (estab) {
      aplicarDadosEstabelecimentoNaLoja(estab);
    }

    const { data: itensCardapio } = await sb
      .from("cardapio")
      .select("id, nome, categoria_nome, preco, vai_para_cozinha, ativo")
      .eq("loja_id", idLimpo)
      .eq("ativo", true);

    if (Array.isArray(itensCardapio) && itensCardapio.length) {
      const anterioresPorId = new Map((l.cardapio || []).map((x) => [String(x.id), x]));
      l.cardapio = itensCardapio.map((it, idx) => {
        const anterior = anterioresPorId.get(String(it.id));
        const catNome = it.categoria_nome || "Geral";
        return {
          id: it.id || `sb-${idx}`,
          nome: it.nome,
          categoria: catNome,
          preco: Number(it.preco || 0),
          foto: anterior?.foto || "",
          vaiParaCozinha: typeof it.vai_para_cozinha === "boolean"
            ? it.vai_para_cozinha
            : !String(catNome).toLowerCase().includes("bebida")
        };
      });
      l.categorias = [...new Set([...l.categorias, ...l.cardapio.map((x) => x.categoria)])];
    }

    if (db.usuarioAutenticadoId && usuarioTemAcessoLoja(idLimpo)) {
      const { data: itensComandaDb } = await sb
        .from("comandas_itens")
        .select("id, mesa, item_cardapio_id, nome, categoria, preco, qtd, responsavel, pago_na_hora, status, status_cozinha, criado_em")
        .eq("loja_id", idLimpo)
        .order("criado_em", { ascending: true });

      if (Array.isArray(itensComandaDb)) {
        const agrupado = {};
        const tempos = {};
        itensComandaDb.forEach((row) => {
          const m = formatarMesa(row.mesa);
          if (!agrupado[m]) agrupado[m] = [];
          agrupado[m].push({
            id: row.item_cardapio_id || row.id,
            idDb: row.id,
            nome: row.nome,
            categoria: row.categoria || "Geral",
            preco: Number(row.preco || 0),
            qtd: Number(row.qtd || 1),
            responsavel: row.responsavel || "Equipe",
            pagoNaHora: Boolean(row.pago_na_hora),
            status: row.status || "ativo",
            statusCozinha: row.status_cozinha || "na_fila",
            criadoEm: row.criado_em ? Date.parse(row.criado_em) : Date.now()
          });
          const ts = row.criado_em ? Date.parse(row.criado_em) : Date.now();
          if (!tempos[m] || ts > tempos[m]) tempos[m] = ts;
        });
        l.comandas = agrupado;
        l.ultimaAtividadeMesa = tempos;
      }

      const { data: funcsDb } = await sb
        .from("funcionarios_loja")
        .select("id, nome, cargo, codigo, ativo")
        .eq("loja_id", idLimpo)
        .eq("ativo", true);

      if (Array.isArray(funcsDb)) {
        l.funcionarios = funcsDb.map((f) => ({
          id: f.id,
          nome: f.nome,
          cargo: f.cargo || "Atendente",
          codigo: f.codigo || ""
        }));
      }

      const { data: despesasDb } = await sb
        .from("despesas")
        .select("id, descricao, valor, hora_registro")
        .eq("loja_id", idLimpo)
        .order("criado_em", { ascending: true });

      if (Array.isArray(despesasDb)) {
        l.despesas = despesasDb.map((d) => ({
          idDb: d.id,
          descricao: d.descricao,
          valor: Number(d.valor || 0),
          hora: d.hora_registro || ""
        }));
      }

      const { data: fechadasDb } = await sb
        .from("comandas_fechadas")
        .select("id, mesa, hora_fechamento, resumo_itens, total")
        .eq("loja_id", idLimpo)
        .order("criado_em", { ascending: true });

      if (Array.isArray(fechadasDb)) {
        l.comandasFechadasExpediente = fechadasDb.map((c) => ({
          id: c.id,
          mesa: formatarMesa(c.mesa),
          horaFechamento: c.hora_fechamento || "",
          resumoItens: c.resumo_itens || "",
          total: Number(c.total || 0)
        }));
      }

      const { data: fechamentosDb } = await sb
        .from("fechamentos_expediente")
        .select("id, data_hora_texto, faturamento_bruto, total_despesas, saldo_liquido")
        .eq("loja_id", idLimpo)
        .order("criado_em", { ascending: true });

      if (Array.isArray(fechamentosDb)) {
        l.fechamentos = fechamentosDb.map((f) => ({
          dataHora: f.data_hora_texto,
          bruto: Number(f.faturamento_bruto || 0),
          despesas: Number(f.total_despesas || 0),
          saldo: Number(f.saldo_liquido || 0)
        }));
      }
    }

    salvarCacheOffline();
    renderTudo();
    atualizarStatusNuvem("Sincronizado");
    return true;
  } catch {
    atualizarStatusNuvem("Cache offline ativo");
    return false;
  }
}

function assinarRealtimeLoja(lojaId) {
  const idLimpo = sanitizarIdLoja(lojaId);
  if (!idLimpo) return;
  if (realtimeLojaAssinada === idLimpo && canalRealtimeLoja) return;

  if (canalRealtimeLoja) {
    sb.removeChannel(canalRealtimeLoja).catch(() => {});
    canalRealtimeLoja = null;
  }

  realtimeLojaAssinada = idLimpo;
  canalRealtimeLoja = sb
    .channel(`quiosque-realtime-${idLimpo}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "comandas_itens", filter: `loja_id=eq.${idLimpo}` },
      async (payload) => {
        if (payload.eventType === "INSERT") {
          const mesaPedido = formatarMesa(payload.new?.mesa || db.mesaAtiva);
          const banner = document.getElementById("banner-novo-pedido-quiosque");
          document.getElementById("texto-novo-pedido-quiosque").textContent = `Novo pedido na ${mesaPedido}!`;
          if (banner) banner.classList.remove("painel-oculto");
          tocarAlertaSonoro(loja().intensidadeSom || "normal");
        }
        await carregarDadosLojaDoSupabase(idLimpo);
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "cardapio", filter: `loja_id=eq.${idLimpo}` },
      async () => carregarDadosLojaDoSupabase(idLimpo)
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "estabelecimentos", filter: `id=eq.${idLimpo}` },
      async () => carregarDadosLojaDoSupabase(idLimpo)
    )
    .subscribe();
}

function definirMesa(mesa) {
  db.mesaAtiva = formatarMesa(mesa);
  const l = loja();
  if (!l.ultimaAtividadeMesa[db.mesaAtiva]) {
    l.ultimaAtividadeMesa[db.mesaAtiva] = Date.now();
  }
  salvarCacheOffline();
  renderTudo();
}

function atualizarStatusCozinha(mesa, idx, novoStatus) {
  const l = loja();
  const lista = l.comandas[mesa];
  if (!lista || !lista[idx]) return;
  const alvo = lista[idx];
  alvo.statusCozinha = novoStatus;
  salvar("status_cozinha_item", {
    idEvento: gerarIdEvento("coz"),
    lojaId: db.idEstabelecimento,
    mesa,
    itemIdDb: alvo.idDb || null,
    novoStatusCozinha: novoStatus
  });
  mostrarToast(`Pedido da ${mesa} marcado como ${novoStatus === "pronto" ? "Pronto" : "Em preparo"}.`);
}

function adicionarAoCarrinho(itemId) {
  desbloquearAudio();
  const item = loja().cardapio.find((x) => String(x.id) === String(itemId));
  if (!item) return;
  const existente = carrinhoCliente.find((x) => String(x.id) === String(item.id));
  if (existente) {
    existente.qtd += 1;
  } else {
    carrinhoCliente.push({
      id: item.id,
      nome: item.nome,
      categoria: item.categoria,
      preco: Number(item.preco),
      qtd: 1,
      vaiParaCozinha: itemVaiParaCozinha(loja(), item)
    });
  }
  renderCarrinhoCliente();
  mostrarToast(`${item.nome} adicionado ao pedido.`);
}

function removerDoCarrinho(idx) {
  carrinhoCliente.splice(idx, 1);
  renderCarrinhoCliente();
}

function enviarPedidoCliente() {
  desbloquearAudio();
  if (!carrinhoCliente.length) {
    mostrarToast("Adicione pelo menos um item ao pedido.");
    return;
  }
  const l = loja();
  const avaliacao = avaliarAssinatura(l.statusAssinatura, l.dataRenovacao);
  if (!avaliacao.permitida) {
    mostrarToast("Estabelecimento com assinatura bloqueada ou vencida.");
    return;
  }

  const mesa = formatarMesa(db.mesaAtiva);
  if (!l.comandas[mesa]) l.comandas[mesa] = [];

  const itensEnviados = carrinhoCliente.map((it) => ({
    id: it.id,
    nome: it.nome,
    categoria: it.categoria,
    preco: Number(it.preco),
    qtd: Math.max(1, Math.min(50, Number(it.qtd || 1))),
    vaiParaCozinha: itemVaiParaCozinha(l, it)
  }));

  itensEnviados.forEach((it) => {
    l.comandas[mesa].push({
      ...it,
      responsavel: "Cliente",
      status: "ativo",
      statusCozinha: "na_fila",
      pagoNaHora: false,
      criadoEm: Date.now()
    });
  });
  l.ultimaAtividadeMesa[mesa] = Date.now();
  carrinhoCliente = [];

  const banner = document.getElementById("banner-novo-pedido-quiosque");
  document.getElementById("texto-novo-pedido-quiosque").textContent = `Novo pedido enviado na ${mesa}!`;
  if (banner) banner.classList.remove("painel-oculto");
  tocarAlertaSonoro(l.intensidadeSom || "normal");

  const idEvento = gerarIdEvento("pedido_qr");
  salvar("pedido_qr", {
    idEvento,
    lojaId: db.idEstabelecimento,
    mesa,
    itens: itensEnviados.map((it) => ({ id: it.id, nome: it.nome, qtd: it.qtd }))
  });
  mostrarToast(`Pedido enviado para a ${mesa}.`);
}

function lancarItemManualComanda() {
  const l = loja();
  const itemId = document.getElementById("select-item-lancamento").value;
  const qtd = Math.max(1, parseInt(document.getElementById("input-qtd-lancamento").value || "1", 10));
  const responsavel = (document.getElementById("input-responsavel-lancamento").value || "").trim().slice(0, 60) || "Equipe";
  const pagoNaHora = document.getElementById("check-pago-na-hora-lancamento").checked;

  const item = l.cardapio.find((x) => String(x.id) === String(itemId));
  if (!item) return;

  const mesa = formatarMesa(db.mesaAtiva);
  if (!l.comandas[mesa]) l.comandas[mesa] = [];
  const novoItem = {
    id: item.id,
    nome: item.nome,
    categoria: item.categoria,
    preco: Number(item.preco),
    qtd,
    responsavel,
    status: "ativo",
    statusCozinha: "na_fila",
    vaiParaCozinha: itemVaiParaCozinha(l, item),
    pagoNaHora,
    criadoEm: Date.now()
  };
  l.comandas[mesa].push(novoItem);
  l.ultimaAtividadeMesa[mesa] = Date.now();
  document.getElementById("input-qtd-lancamento").value = "1";
  document.getElementById("check-pago-na-hora-lancamento").checked = false;

  const idEvento = gerarIdEvento("lanc_item");
  salvar("lancamento_item_comanda", { idEvento, lojaId: db.idEstabelecimento, mesa, item: novoItem });
  mostrarToast(`${qtd}x ${item.nome} lançado na ${mesa}.`);
}

function alternarCancelamentoItem(mesa, idx) {
  const l = loja();
  const lista = l.comandas[mesa];
  if (!lista || !lista[idx]) return;
  const alvo = lista[idx];
  const novoStatus = alvo.status === "cancelado" ? "ativo" : "cancelado";
  alvo.status = novoStatus;
  l.ultimaAtividadeMesa[mesa] = Date.now();
  salvar("toggle_cancelamento_item", {
    lojaId: db.idEstabelecimento,
    mesa,
    itemIdDb: alvo.idDb || null,
    novoStatus
  });
}

function fecharComandaMesa() {
  const l = loja();
  const mesa = formatarMesa(db.mesaAtiva);
  const todosItensMesa = l.comandas[mesa] || [];
  const itensAtivos = todosItensMesa.filter((x) => x.status !== "cancelado");
  if (!itensAtivos.length) {
    mostrarToast(`A ${mesa} não possui itens ativos para fechar.`);
    return;
  }

  const total = itensAtivos.reduce((acc, it) => acc + Number(it.preco || 0) * Number(it.qtd || 1), 0);
  const resumoItens = itensAtivos.map((it) => `${it.qtd}x ${it.nome}`).join(", ");
  const horaFechamento = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const itensIdsDb = todosItensMesa.map((x) => x.idDb).filter(Boolean);

  l.comandasFechadasExpediente.push({
    id: Date.now(),
    mesa,
    horaFechamento,
    resumoItens,
    total
  });
  delete l.comandas[mesa];
  delete l.ultimaAtividadeMesa[mesa];

  const idEvento = gerarIdEvento("fechar_comanda");
  salvar("fechar_comanda", {
    idEvento,
    lojaId: db.idEstabelecimento,
    mesa,
    horaFechamento,
    resumoItens,
    total,
    itensIdsDb
  });
  mostrarToast(`Comanda da ${mesa} fechada (${formatarMoeda(total)}).`);
}

function registrarDespesa() {
  const descEl = document.getElementById("input-descricao-despesa");
  const valEl = document.getElementById("input-valor-despesa");
  const descricao = (descEl.value || "").trim().slice(0, 120);
  const valor = parseFloat(valEl.value || "0");
  if (!descricao || !(valor > 0)) {
    mostrarToast("Informe descrição e valor válido para a despesa.");
    return;
  }

  const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const despesa = { descricao, valor, hora };
  loja().despesas.push(despesa);
  descEl.value = "";
  valEl.value = "";
  const idEvento = gerarIdEvento("despesa");
  salvar("despesa_nova", { idEvento, lojaId: db.idEstabelecimento, despesa });
  mostrarToast("Despesa registrada.");
}

function encerrarExpediente() {
  const l = loja();
  const bruto = l.comandasFechadasExpediente.reduce((s, c) => s + Number(c.total || 0), 0);
  const despesas = l.despesas.reduce((s, d) => s + Number(d.valor || 0), 0);
  const saldo = bruto - despesas;
  const dataHora = new Date().toLocaleString("pt-BR");
  const fechamento = { dataHora, bruto, despesas, saldo };

  l.fechamentos.push(fechamento);
  l.comandasFechadasExpediente = [];
  l.despesas = [];
  const idEvento = gerarIdEvento("encerrar_exp");
  salvar("encerrar_expediente", { idEvento, lojaId: db.idEstabelecimento, fechamento });
  mostrarToast("Expediente encerrado e salvo no histórico.");
}

function adicionarCategoria() {
  const inp = document.getElementById("input-nova-categoria");
  const nome = (inp.value || "").trim().slice(0, 50);
  if (!nome) return;
  const l = loja();
  if (!l.categorias.includes(nome)) {
    l.categorias.push(nome);
  }
  inp.value = "";
  salvarCacheOffline();
  renderTudo();
  mostrarToast(`Categoria "${nome}" adicionada.`);
}

function salvarItemCardapio() {
  const nomeEl = document.getElementById("input-nome-item");
  const catEl = document.getElementById("select-categoria-item");
  const precoEl = document.getElementById("input-preco-item");
  const cozinhaEl = document.getElementById("check-vai-cozinha-item");

  const nome = (nomeEl.value || "").trim().slice(0, 100);
  const categoria = (catEl.value || "Geral").trim().slice(0, 50);
  const preco = parseFloat(precoEl.value || "0");
  const vaiParaCozinha = Boolean(cozinhaEl?.checked);

  if (!nome || !(preco > 0)) {
    mostrarToast("Preencha o nome e um preço válido.");
    return;
  }

  const l = loja();
  if (!l.categorias.includes(categoria)) l.categorias.push(categoria);
  const novoItem = {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nome,
    categoria,
    preco,
    foto: fotoItemRascunho || "",
    vaiParaCozinha
  };
  l.cardapio.push(novoItem);

  nomeEl.value = "";
  precoEl.value = "";
  if (cozinhaEl) cozinhaEl.checked = true;
  fotoItemRascunho = "";
  document.getElementById("input-foto-item-cardapio").value = "";
  document.getElementById("preview-foto-item-box").innerHTML = "<span>Sem foto selecionada</span>";

  const idEvento = gerarIdEvento("item_card");
  salvar("item_cardapio", { idEvento, lojaId: db.idEstabelecimento, item: novoItem });
  mostrarToast(`"${nome}" salvo no cardápio.`);
}

function adicionarFuncionario() {
  const nomeEl = document.getElementById("input-nome-funcionario");
  const cargoEl = document.getElementById("select-cargo-funcionario");
  const codEl = document.getElementById("input-identificador-funcionario");

  const nome = (nomeEl.value || "").trim().slice(0, 80);
  const cargo = cargoEl.value || "Atendente";
  const codigo = (codEl.value || "").trim().slice(0, 24);
  if (!nome) {
    mostrarToast("Informe o nome do funcionário.");
    return;
  }

  const funcionario = {
    id: `func-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    nome,
    cargo,
    codigo
  };
  loja().funcionarios.push(funcionario);
  nomeEl.value = "";
  codEl.value = "";
  salvar("funcionario_add", {
    idEvento: gerarIdEvento("func_add"),
    lojaId: db.idEstabelecimento,
    funcionario
  });
  mostrarToast(`${ICONE_CARGO[cargo] || ""} ${nome} (${cargo}) cadastrado.`);
}

function removerFuncionario(idFunc) {
  const l = loja();
  l.funcionarios = l.funcionarios.filter((f) => f.id !== idFunc);
  salvar("funcionario_remove", {
    idEvento: gerarIdEvento("func_rem"),
    lojaId: db.idEstabelecimento,
    idFuncionario: idFunc
  });
  mostrarToast("Funcionário removido.");
}

function salvarDadosQuiosque() {
  const l = loja();
  const planoObj = PLANOS_TABELA[l.plano] || PLANOS_TABELA.Profissional;
  const nome = (document.getElementById("input-nome-quiosque").value || "").trim().slice(0, 100);
  const subtitulo = (document.getElementById("input-subtitulo-quiosque").value || "").trim().slice(0, 140);
  const qtdMesas = Math.max(1, Math.min(planoObj.maxMesasBase, parseInt(document.getElementById("input-qtd-mesas").value || String(planoObj.maxMesasBase), 10)));
  const mesasExtrasSolicitadas = Math.max(0, Math.min(100, parseInt(document.getElementById("input-mesas-extras-quiosque").value || "0", 10)));

  if (nome) l.nomeEstabelecimento = nome;
  if (subtitulo) l.subtitulo = subtitulo;
  l.qtdMesas = qtdMesas;

  if (!l.acrescimoMesasLiberado && mesasExtrasSolicitadas > 0) {
    l.mesasExtras = 0;
    mostrarToast("Acréscimo de mesas extras bloqueado pelo ADM Master. Mesas base salvas.");
  } else {
    l.mesasExtras = mesasExtrasSolicitadas;
    mostrarToast("Dados do quiosque salvos.");
  }

  salvar("config_estabelecimento", { idEvento: gerarIdEvento("cfg_loja"), lojaId: db.idEstabelecimento, nome: l.nomeEstabelecimento });
}

async function salvarAssinaturaAdmin() {
  if (!db.adminMasterAutorizado) {
    mostrarToast("Acesso restrito ao ADM Master.");
    return;
  }
  const idEstab = sanitizarIdLoja(document.getElementById("select-estabelecimento-admin").value) || db.idEstabelecimento;
  const plano = document.getElementById("select-plano-admin").value;
  const status = document.getElementById("select-status-assinatura").value;
  const extrasLiberadas = Math.max(0, Math.min(100, parseInt(document.getElementById("input-mesas-extras-admin").value || "0", 10)));
  const valorExtra = Math.max(0, parseFloat(document.getElementById("input-valor-mesa-extra-admin").value || "2.5"));
  const renovacao = document.getElementById("input-data-renovacao").value || somarDiasOuMesesISO("", { dias: 30 });
  const permitirAcrescimo = document.getElementById("check-liberar-acrescimo-mesas-admin").checked;

  const { error } = await sb.rpc("admin_salvar_estabelecimento", {
    p_loja_id: idEstab,
    p_nome: null,
    p_plano_codigo: plano,
    p_status_assinatura: status,
    p_data_renovacao: renovacao,
    p_qtd_mesas: null,
    p_mesas_extras: extrasLiberadas,
    p_valor_mesa_extra: valorExtra,
    p_acrescimo_liberado: permitirAcrescimo,
    p_titular_email: null
  });

  if (error) {
    mostrarToast(`Erro ao salvar no Supabase: ${error.message}`);
    return;
  }

  db.idEstabelecimento = idEstab;
  await carregarEstabelecimentosMasterSupabase();
  await carregarDadosLojaDoSupabase(idEstab);
  mostrarToast("Assinatura, prazo e mesas extras salvos no Supabase.");
}

async function criarNovoEstabelecimento() {
  if (!db.adminMasterAutorizado) {
    mostrarToast("Acesso restrito ao ADM Master.");
    return;
  }
  const idEl = document.getElementById("input-novo-estab-id");
  const nomeEl = document.getElementById("input-novo-estab-nome");
  const planoEl = document.getElementById("select-novo-estab-plano");
  const extrasEl = document.getElementById("input-novo-estab-extras");
  const renovEl = document.getElementById("input-novo-estab-renovacao");
  const emailEl = document.getElementById("input-novo-estab-titular-email");

  const id = sanitizarIdLoja(idEl.value);
  const nome = (nomeEl.value || "").trim().slice(0, 100);
  const plano = planoEl.value || "Profissional";
  const planoObj = PLANOS_TABELA[plano] || PLANOS_TABELA.Profissional;
  const extras = Math.max(0, Math.min(100, parseInt(extrasEl.value || "0", 10)));
  const renovacao = renovEl.value || somarDiasOuMesesISO("", { dias: 30 });
  const titularEmail = (emailEl.value || "").trim();

  if (!id || !nome) {
    mostrarToast("Informe um ID válido e o nome do novo estabelecimento.");
    return;
  }

  const { error } = await sb.rpc("admin_salvar_estabelecimento", {
    p_loja_id: id,
    p_nome: nome,
    p_plano_codigo: plano,
    p_status_assinatura: "ativo",
    p_data_renovacao: renovacao,
    p_qtd_mesas: planoObj.maxMesasBase,
    p_mesas_extras: extras,
    p_valor_mesa_extra: 2.5,
    p_acrescimo_liberado: true,
    p_titular_email: titularEmail || null
  });

  if (error) {
    mostrarToast(`Falha ao cadastrar estabelecimento: ${error.message}`);
    return;
  }

  idEl.value = "";
  nomeEl.value = "";
  extrasEl.value = "0";
  emailEl.value = "";

  db.idEstabelecimento = id;
  await verificarSessaoEAdminMaster(true);
  await carregarEstabelecimentosMasterSupabase();
  await carregarDadosLojaDoSupabase(id);
  mostrarToast(`Estabelecimento "${nome}" cadastrado no Supabase.`);
}

async function selecionarModoPainel(modo) {
  desbloquearAudio();

  if (modo === "cliente") {
    db.modoPainel = "cliente";
    renderTudo();
    return;
  }

  if (db.usuarioAutenticadoId) {
    if (modo === "admin") {
      if (!db.adminMasterAutorizado) {
        mostrarToast("Acesso restrito ao perfil ADM Master.");
        return;
      }
      db.modoPainel = "admin";
      renderTudo();
      carregarEstabelecimentosMasterSupabase();
      return;
    }

    if (!usuarioTemAcessoLoja(db.idEstabelecimento)) {
      mostrarToast("Conta sem vínculo ativo com este estabelecimento.");
      return;
    }

    db.modoPainel = modo;
    renderTudo();
    carregarDadosLojaDoSupabase(db.idEstabelecimento);
    return;
  }

  const status = await verificarSessaoEAdminMaster(true);
  if (!status.autenticado) {
    abrirModalLogin((novoStatus) => {
      if (!novoStatus.autenticado) return;
      if (modo === "admin" && !novoStatus.isAdminMaster) {
        mostrarToast("Acesso restrito ao perfil ADM Master.");
        return;
      }
      if (modo !== "admin" && !usuarioTemAcessoLoja(db.idEstabelecimento)) {
        mostrarToast("Conta sem vínculo ativo com este estabelecimento.");
        return;
      }
      db.modoPainel = modo;
      renderTudo();
      if (modo === "admin") carregarEstabelecimentosMasterSupabase();
      else carregarDadosLojaDoSupabase(db.idEstabelecimento);
    });
    return;
  }

  if (modo === "admin" && !status.isAdminMaster) {
    mostrarToast("Acesso restrito ao perfil ADM Master.");
    return;
  }
  if (modo !== "admin" && !usuarioTemAcessoLoja(db.idEstabelecimento)) {
    mostrarToast("Conta sem vínculo ativo com este estabelecimento.");
    return;
  }

  db.modoPainel = modo;
  renderTudo();
  if (modo === "admin") carregarEstabelecimentosMasterSupabase();
  else carregarDadosLojaDoSupabase(db.idEstabelecimento);
}

function montarUrlQrMesa(mesa) {
  const url = new URL(window.location.href);
  url.searchParams.set("loja", db.idEstabelecimento);
  url.searchParams.set("mesa", formatarMesa(mesa));
  return url.toString();
}

function desenharQrFallbackCanvas(canvas, texto) {
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const size = canvas.width;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);

  const cells = 21;
  const pad = 10;
  const cellSize = Math.floor((size - pad * 2) / cells);
  let hash = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    hash ^= texto.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  ctx.fillStyle = "#0c3b52";
  const drawFinder = (gx, gy) => {
    ctx.fillRect(pad + gx * cellSize, pad + gy * cellSize, cellSize * 7, cellSize * 7);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(pad + (gx + 1) * cellSize, pad + (gy + 1) * cellSize, cellSize * 5, cellSize * 5);
    ctx.fillStyle = "#0c3b52";
    ctx.fillRect(pad + (gx + 2) * cellSize, pad + (gy + 2) * cellSize, cellSize * 3, cellSize * 3);
  };

  drawFinder(0, 0);
  drawFinder(cells - 7, 0);
  drawFinder(0, cells - 7);

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= cells - 8;
      const inBottomLeft = r >= cells - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      const bit = ((hash >>> ((r * cells + c) % 24)) ^ (r * 31 + c * 17)) & 1;
      if (bit) {
        ctx.fillRect(pad + c * cellSize, pad + r * cellSize, cellSize - 1, cellSize - 1);
      }
    }
  }
}

function atualizarQrVisual(imgEl, canvasEl, linkQr) {
  if (!imgEl) return;
  const urlExterna = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(linkQr)}`;
  imgEl.style.display = "block";
  if (canvasEl) canvasEl.style.display = "none";
  imgEl.onerror = () => {
    imgEl.style.display = "none";
    if (canvasEl) {
      canvasEl.style.display = "block";
      desenharQrFallbackCanvas(canvasEl, linkQr);
    }
  };
  imgEl.src = urlExterna;
}

function renderCarrinhoCliente() {
  const box = document.getElementById("carrinho-cliente");
  if (!box) return;
  if (!carrinhoCliente.length) {
    box.innerHTML = `<p class="dica-transparencia" style="margin:0;">Nenhum item no seu pedido atual.</p>`;
    return;
  }
  box.innerHTML = carrinhoCliente.map((it, idx) => `
    <div class="linha-lista">
      <span><strong>${Number(it.qtd)}x</strong> ${escapeHtml(it.nome)} ${itemVaiParaCozinha(loja(), it) ? `<span class="dica-transparencia">• 🍳 Cozinha</span>` : ""} <span class="dica-transparencia">(${escapeHtml(formatarMoeda(it.preco * it.qtd))})</span></span>
      <button type="button" class="btn btn-sm btn-perigo" data-action="remover-carrinho" data-idx="${idx}">Remover</button>
    </div>
  `).join("");
}

function renderCozinha(l) {
  const listaEl = document.getElementById("lista-pedidos-cozinha");
  const badgeTopo = document.getElementById("badge-fila-cozinha-topo");
  if (!listaEl) return;

  const pedidosCozinha = [];
  Object.entries(l.comandas || {}).forEach(([mesa, itens]) => {
    (itens || []).forEach((it, idx) => {
      if (it.status === "cancelado") return;
      if (!itemVaiParaCozinha(l, it)) return;
      pedidosCozinha.push({
        mesa,
        idx,
        nome: it.nome,
        qtd: Number(it.qtd || 1),
        responsavel: it.responsavel || "Cliente",
        statusCozinha: it.statusCozinha || "na_fila",
        criadoEm: it.criadoEm || Date.now()
      });
    });
  });

  const qtdFila = pedidosCozinha.filter((p) => p.statusCozinha === "na_fila").length;
  const qtdPreparo = pedidosCozinha.filter((p) => p.statusCozinha === "em_preparo").length;
  const qtdProntos = pedidosCozinha.filter((p) => p.statusCozinha === "pronto").length;

  document.getElementById("cozinha-qtd-fila").textContent = String(qtdFila);
  document.getElementById("cozinha-qtd-preparo").textContent = String(qtdPreparo);
  document.getElementById("cozinha-qtd-prontos").textContent = String(qtdProntos);
  if (badgeTopo) badgeTopo.textContent = String(qtdFila + qtdPreparo);

  if (!pedidosCozinha.length) {
    listaEl.innerHTML = `<p class="dica-transparencia" style="margin:0;">Nenhum item pendente ou em preparo na cozinha no momento.</p>`;
    return;
  }

  listaEl.innerHTML = pedidosCozinha.map((p) => {
    const labelStatus = p.statusCozinha === "pronto"
      ? "Pronto"
      : p.statusCozinha === "em_preparo"
        ? "Em preparo"
        : "Na fila";
    return `
      <div class="linha-lista">
        <div>
          <span><strong>🍳 ${escapeHtml(p.mesa)}</strong> — <strong>${p.qtd}x ${escapeHtml(p.nome)}</strong></span>
          <span class="dica-transparencia">(${escapeHtml(p.responsavel)} • Status: <strong>${labelStatus}</strong>)</span>
        </div>
        <div class="form-linha">
          <button type="button" class="btn btn-sm btn-destaque" data-action="status-cozinha" data-mesa="${escapeHtml(p.mesa)}" data-idx="${p.idx}" data-status="em_preparo">Em Preparo</button>
          <button type="button" class="btn btn-sm btn-principal" data-action="status-cozinha" data-mesa="${escapeHtml(p.mesa)}" data-idx="${p.idx}" data-status="pronto">Pronto</button>
        </div>
      </div>
    `;
  }).join("");
}

function renderRoscaFinanceiro(bruto, despesas, saldo) {
  const circ = 2 * Math.PI * 82;
  const totalRef = Math.max(bruto, Math.abs(saldo) + despesas, 1);
  const liquidoPositivo = Math.max(0, saldo);
  const compLiq = (liquidoPositivo / totalRef) * circ;
  const compDesp = (Math.max(0, despesas) / totalRef) * circ;

  const circleLiq = document.getElementById("rosca-liquido");
  const circleDesp = document.getElementById("rosca-despesas");
  if (circleLiq) {
    circleLiq.setAttribute("stroke-dasharray", `${compLiq.toFixed(2)} ${circ.toFixed(2)}`);
    circleLiq.setAttribute("stroke-dashoffset", "0");
  }
  if (circleDesp) {
    circleDesp.setAttribute("stroke-dasharray", `${compDesp.toFixed(2)} ${circ.toFixed(2)}`);
    circleDesp.setAttribute("stroke-dashoffset", `${(-compLiq).toFixed(2)}`);
  }

  const percLiq = bruto > 0 ? Math.round((liquidoPositivo / bruto) * 100) : 100;
  const percDesp = bruto > 0 ? Math.round((despesas / bruto) * 100) : 0;

  document.getElementById("rosca-valor-central").textContent = formatarMoeda(saldo);
  document.getElementById("rosca-legenda-central").textContent = "Saldo Líquido";
  document.getElementById("fin-balanco-resumo-perc").textContent = `Liquidez: ${percLiq}% • Despesas: ${percDesp}%`;
  document.getElementById("legenda-rosca-liquido").textContent = `Saldo Líquido: ${formatarMoeda(saldo)} (${percLiq}%)`;
  document.getElementById("legenda-rosca-despesas").textContent = `Despesas do Expediente: ${formatarMoeda(despesas)} (${percDesp}%)`;
  document.getElementById("legenda-rosca-bruto").textContent = `Faturamento Bruto: ${formatarMoeda(bruto)}`;
}

function renderApresentacaoVendas() {
  const idx = Math.max(0, Math.min(SLIDES_APRESENTACAO.length - 1, Number(db.slideAtual || 0)));
  const s = SLIDES_APRESENTACAO[idx];
  document.getElementById("indicador-slide-vendas").textContent = `Slide ${idx + 1} / ${SLIDES_APRESENTACAO.length}`;
  document.getElementById("card-slide-apresentacao").innerHTML = `
    <div class="slide-vitrine-topo">
      <span class="selo-slide-etapa">${escapeHtml(s.etapa)}</span>
      <span class="dica-transparencia">Tolerância de ${TOLERANCIA_ASSINATURA_DIAS} dias</span>
    </div>
    <h4 class="slide-vitrine-titulo">${escapeHtml(s.titulo)}</h4>
    <p class="slide-vitrine-foco">${escapeHtml(s.foco)}</p>
    <ul class="slide-vitrine-pontos">
      ${s.pontos.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}
    </ul>
    <div class="slide-vitrine-narracao">"${escapeHtml(s.narracao)}"</div>
    <div class="barra-progresso-slides">
      ${SLIDES_APRESENTACAO.map((_, i) => `<div class="ponto-slide-barra ${i === idx ? "ativo" : ""}"></div>`).join("")}
    </div>
  `;
}

function renderTudo() {
  const l = loja();
  const mesaAtual = formatarMesa(db.mesaAtiva);
  const totalMesas = obterTotalMesasLoja(l);
  const cobrancaExtra = obterCobrancaMesasExtras(l);
  const avaliacao = avaliarAssinatura(l.statusAssinatura, l.dataRenovacao);
  const bloqueado = !avaliacao.permitida;
  const planoInfo = PLANOS_TABELA[l.plano] || PLANOS_TABELA.Profissional;

  aplicarVisibilidadeAdminDOM(Boolean(db.adminMasterAutorizado));

  const btnSairTopo = document.getElementById("btn-sair-sessao-topo");
  if (btnSairTopo) {
    btnSairTopo.classList.toggle("painel-oculto", !db.usuarioAutenticadoId);
  }

  const seloSessao = document.getElementById("selo-sessao-status");
  const txtSessao = document.getElementById("texto-sessao-status");
  if (seloSessao && txtSessao) {
    if (db.adminMasterAutorizado) {
      txtSessao.textContent = "Sessão: ADM Master";
      seloSessao.classList.add("autenticado");
    } else if (db.usuarioAutenticadoEmail) {
      txtSessao.textContent = `Sessão: ${db.usuarioAutenticadoEmail}`;
      seloSessao.classList.add("autenticado");
    } else {
      txtSessao.textContent = "Sessão: Visitante";
      seloSessao.classList.remove("autenticado");
    }
  }

  document.getElementById("nome-quiosque-titulo").textContent = l.nomeEstabelecimento;
  document.getElementById("subtitulo-quiosque").textContent = l.subtitulo;
  const iniciais = l.nomeEstabelecimento
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "QP";
  document.getElementById("sigla-quiosque").textContent = iniciais;

  document.getElementById("label-mesa-topo").textContent = mesaAtual;
  document.getElementById("label-mesa-cardapio").textContent = mesaAtual;
  document.getElementById("label-qr-cardapio-mesa").textContent = mesaAtual;
  document.getElementById("label-mesa-quiosque").textContent = mesaAtual;
  const labelMesaComandaQuiosque = document.getElementById("label-mesa-comanda-quiosque");
  if (labelMesaComandaQuiosque) labelMesaComandaQuiosque.textContent = mesaAtual;
  document.getElementById("label-qr-mesa").textContent = mesaAtual;

  const bannerBloq = document.getElementById("banner-servico-bloqueado");
  if (bannerBloq) {
    bannerBloq.textContent =
      avaliacao.mensagem ||
      "Serviço temporariamente bloqueado/suspenso por pendência de pagamento do ciclo mensal.";
    bannerBloq.classList.toggle("painel-oculto", !bloqueado);
  }

  const bannerTol = document.getElementById("banner-tolerancia-assinatura");
  if (bannerTol) {
    bannerTol.textContent = avaliacao.mensagem || `Assinatura em período de tolerância de ${TOLERANCIA_ASSINATURA_DIAS} dias.`;
    bannerTol.classList.toggle("painel-oculto", !avaliacao.emTolerancia);
  }

  const modo = db.modoPainel === "admin" && !db.adminMasterAutorizado ? "cliente" : (db.modoPainel || "cliente");
  document.getElementById("visao-cliente").className = modo === "cliente" ? "painel-ativo" : "painel-oculto";
  document.getElementById("visao-cozinha").className = modo === "cozinha" ? "painel-ativo" : "painel-oculto";
  document.getElementById("visao-quiosque").className = modo === "quiosque" ? "painel-ativo" : "painel-oculto";
  document.getElementById("visao-admin-geral").className =
    modo === "admin" && db.adminMasterAutorizado ? "painel-ativo" : "painel-oculto oculto-adm";
  document.getElementById("btn-alternar-modo").textContent = modo === "cliente" ? "Painel do Quiosque" : "Voltar ao Cardápio";

  const cats = ["Todas", ...l.categorias];
  document.getElementById("barra-categorias").innerHTML = cats.map((c) => `
    <button type="button" class="chip-cat ${db.categoriaAtiva === c ? "ativo" : ""}" data-cat-chip="${escapeHtml(c)}">${escapeHtml(c)}</button>
  `).join("");

  const selCatItem = document.getElementById("select-categoria-item");
  selCatItem.innerHTML = l.categorias.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");

  const itensFiltrados = db.categoriaAtiva === "Todas"
    ? l.cardapio
    : l.cardapio.filter((x) => x.categoria === db.categoriaAtiva);

  document.getElementById("lista-cardapio").innerHTML = itensFiltrados.map((it) => {
    const fotoSegura = typeof it.foto === "string" && /^data:image\/(jpeg|png|webp);base64,/i.test(it.foto) ? it.foto : "";
    return `
      <div class="item-cardapio">
        <div>
          ${fotoSegura ? `<img src="${fotoSegura}" alt="${escapeHtml(it.nome)}" class="item-foto-thumb" />` : ""}
          <div class="item-topo">
            <div>
              <div class="item-nome">${escapeHtml(it.nome)}</div>
              <div class="item-cat">${escapeHtml(it.categoria)} ${itemVaiParaCozinha(l, it) ? "• 🍳 Cozinha" : ""}</div>
            </div>
            <div class="item-preco">${escapeHtml(formatarMoeda(it.preco))}</div>
          </div>
        </div>
        <button type="button" class="btn btn-principal btn-sm btn-cheio" data-action="add-carrinho" data-item-id="${escapeHtml(it.id)}">Adicionar ao Pedido</button>
      </div>
    `;
  }).join("");

  document.getElementById("lista-cardapio-admin").innerHTML = l.cardapio.map((it) => `
    <div class="linha-lista">
      <span><strong>${escapeHtml(it.nome)}</strong> <span class="dica-transparencia">(${escapeHtml(it.categoria)} • ${itemVaiParaCozinha(l, it) ? "🍳 Cozinha" : "Balcão"})</span></span>
      <strong>${escapeHtml(formatarMoeda(it.preco))}</strong>
    </div>
  `).join("");

  document.getElementById("select-item-lancamento").innerHTML = l.cardapio
    .map((it) => `<option value="${escapeHtml(it.id)}">${escapeHtml(it.nome)} — ${escapeHtml(formatarMoeda(it.preco))}</option>`)
    .join("");

  const buscaMesa = (document.getElementById("input-busca-mesa-mapa").value || "").trim().replace(/\D+/g, "");
  const seletorMesa = document.getElementById("seletor-mesa");
  const selectLivre = document.getElementById("select-mesa-cliente-livre");
  const selectQrCardapio = document.getElementById("select-mesa-qr-cardapio");
  seletorMesa.innerHTML = "";
  selectLivre.innerHTML = "";
  if (selectQrCardapio) selectQrCardapio.innerHTML = "";

  const agora = Date.now();
  let htmlMapa = "";
  for (let i = 1; i <= totalMesas; i++) {
    const nomeMesa = `Mesa ${String(i).padStart(2, "0")}`;
    const opt = `<option value="${nomeMesa}" ${nomeMesa === mesaAtual ? "selected" : ""}>${nomeMesa}</option>`;
    seletorMesa.insertAdjacentHTML("beforeend", opt);
    selectLivre.insertAdjacentHTML("beforeend", opt);
    if (selectQrCardapio) selectQrCardapio.insertAdjacentHTML("beforeend", opt);

    if (buscaMesa && !String(i).includes(buscaMesa) && !nomeMesa.toLowerCase().includes(buscaMesa.toLowerCase())) {
      continue;
    }

    const itensMesa = (l.comandas[nomeMesa] || []).filter((x) => x.status !== "cancelado");
    const ultimaRef = l.ultimaAtividadeMesa[nomeMesa] || (itensMesa[0]?.criadoEm) || agora;
    const minsSemConsumo = Math.max(0, Math.floor((agora - ultimaRef) / 60000));

    let corClasse = "mesa-cor-verde";
    let statusTxt = "Vaga";
    let tempoTxt = i > Number(l.qtdMesas || planoInfo.maxMesasBase) ? "Extra" : "Livre";

    if (itensMesa.length > 0) {
      if (minsSemConsumo >= 60) {
        corClasse = "mesa-cor-vermelho";
        statusTxt = "Alerta 1h+";
        tempoTxt = `${minsSemConsumo}m`;
      } else if (minsSemConsumo <= 30) {
        corClasse = "mesa-cor-amarelo";
        statusTxt = "Pedido";
        tempoTxt = `${itensMesa.length} it`;
      } else {
        corClasse = "mesa-cor-laranja";
        statusTxt = "Ativa";
        tempoTxt = `${minsSemConsumo}m`;
      }
    }

    htmlMapa += `
      <button type="button" class="card-mesa-mapa ${corClasse} ${nomeMesa === mesaAtual ? "selecionada" : ""}" data-action="selecionar-mesa" data-mesa="${nomeMesa}">
        <span class="canto-status"></span>
        <span class="num-mesa">${String(i).padStart(2, "0")}</span>
        <span class="status-mesa-txt">${statusTxt}</span>
        <span class="tempo-mesa-txt">${tempoTxt}</span>
      </button>
    `;
  }
  document.getElementById("grade-mapa-mesas").innerHTML = htmlMapa;

  const itensComanda = l.comandas[mesaAtual] || [];
  let pagoHora = 0;
  let pendente = 0;
  let totalConsumido = 0;

  document.getElementById("comanda-quiosque-lista").innerHTML = itensComanda.length
    ? itensComanda.map((it, idx) => {
        const sub = Number(it.preco || 0) * Number(it.qtd || 1);
        const cancelado = it.status === "cancelado";
        if (!cancelado) {
          totalConsumido += sub;
          if (it.pagoNaHora) pagoHora += sub;
          else pendente += sub;
        }
        return `
          <div class="linha-lista ${cancelado ? "linha-cancelada" : ""}">
            <div>
              <span class="${cancelado ? "texto-cancelado" : ""}"><strong>${Number(it.qtd)}x</strong> ${escapeHtml(it.nome)}</span>
              <span class="dica-transparencia">(${escapeHtml(it.responsavel || "Equipe")} • ${escapeHtml(formatarMoeda(sub))})</span>
              ${cancelado ? `<span class="selo-cancelado">Cancelado</span>` : ""}
              ${!cancelado && it.pagoNaHora ? `<span class="selo-pago-hora">Pago na hora</span>` : ""}
            </div>
            <button type="button" class="btn btn-sm" data-action="toggle-cancelamento" data-mesa="${escapeHtml(mesaAtual)}" data-idx="${idx}">
              ${cancelado ? "Reativar" : "Cancelar"}
            </button>
          </div>
        `;
      }).join("")
    : `<p class="dica-transparencia" style="margin:0;">Nenhum item na ${escapeHtml(mesaAtual)}.</p>`;

  document.getElementById("comanda-cliente-lista").innerHTML = itensComanda.length
    ? itensComanda.filter((x) => x.status !== "cancelado").map((it) => `
        <div class="linha-lista">
          <span><strong>${Number(it.qtd)}x</strong> ${escapeHtml(it.nome)} ${it.pagoNaHora ? `<span class="selo-pago-hora">Pago na hora</span>` : ""}</span>
          <strong>${escapeHtml(formatarMoeda(Number(it.preco || 0) * Number(it.qtd || 1)))}</strong>
        </div>
      `).join("") || `<p class="dica-transparencia" style="margin:0;">Nenhum item ativo na ${escapeHtml(mesaAtual)}.</p>`
    : `<p class="dica-transparencia" style="margin:0;">Nenhum item na ${escapeHtml(mesaAtual)}.</p>`;

  document.getElementById("comanda-quiosque-pago-hora").textContent = formatarMoeda(pagoHora);
  document.getElementById("comanda-quiosque-pendente").textContent = formatarMoeda(pendente);
  document.getElementById("comanda-quiosque-total").textContent = formatarMoeda(totalConsumido);

  document.getElementById("comanda-cliente-pago-hora").textContent = formatarMoeda(pagoHora);
  document.getElementById("comanda-cliente-pendente").textContent = formatarMoeda(pendente);
  document.getElementById("comanda-cliente-total").textContent = formatarMoeda(totalConsumido);

  const qtdPessoas = Math.max(1, parseInt(document.getElementById("input-qtd-pessoas-conta").value || "1", 10));
  document.getElementById("resultado-divisao-conta").innerHTML =
    `<strong>Pendente por pessoa (${qtdPessoas}): ${escapeHtml(formatarMoeda(pendente / qtdPessoas))}</strong>`;

  const vencTexto = l.dataRenovacao ? l.dataRenovacao.split("-").reverse().join("/") : "Sem vencimento";
  document.getElementById("resumo-mesa-selecionada").innerHTML = `
    <span><strong>${escapeHtml(mesaAtual)}</strong> • Plano: <strong>${escapeHtml(planoInfo.nome)}</strong> (${escapeHtml(planoInfo.valorTexto)}) • Renovação: <strong>${escapeHtml(vencTexto)}</strong> • Capacidade: <strong>${totalMesas} mesas</strong></span>
    <span>Cobrança mesas extras: <strong>${escapeHtml(formatarMoeda(cobrancaExtra))}</strong></span>
  `;

  const bruto = l.comandasFechadasExpediente.reduce((s, c) => s + Number(c.total || 0), 0);
  const despesas = l.despesas.reduce((s, d) => s + Number(d.valor || 0), 0);
  const saldo = bruto - despesas;

  document.getElementById("fin-faturamento-bruto").textContent = formatarMoeda(bruto);
  document.getElementById("fin-total-despesas").textContent = formatarMoeda(despesas);
  document.getElementById("fin-saldo-liquido").textContent = formatarMoeda(saldo);
  document.getElementById("fin-qtd-comandas").textContent = String(l.comandasFechadasExpediente.length);
  renderRoscaFinanceiro(bruto, despesas, saldo);

  document.getElementById("lista-despesas-expediente").innerHTML = l.despesas.length
    ? l.despesas.map((d) => `
        <div class="linha-lista">
          <span>${escapeHtml(d.descricao)} <span class="dica-transparencia">${d.hora ? "• " + escapeHtml(d.hora) : ""}</span></span>
          <strong>${escapeHtml(formatarMoeda(d.valor))}</strong>
        </div>
      `).join("")
    : `<p class="dica-transparencia" style="margin:0;">Nenhuma despesa lançada neste expediente.</p>`;

  document.getElementById("lista-comandas-fechadas").innerHTML = l.comandasFechadasExpediente.length
    ? l.comandasFechadasExpediente.map((c) => `
        <div class="linha-lista">
          <span><strong>${escapeHtml(c.mesa)}</strong> às ${escapeHtml(c.horaFechamento)} <span class="dica-transparencia">• ${escapeHtml(c.resumoItens || "")}</span></span>
          <strong>${escapeHtml(formatarMoeda(c.total))}</strong>
        </div>
      `).join("")
    : `<p class="dica-transparencia" style="margin:0;">Nenhuma comanda fechada ainda.</p>`;

  document.getElementById("lista-fechamentos-salvos").innerHTML = l.fechamentos.length
    ? l.fechamentos.slice().reverse().map((f) => `
        <div class="linha-lista">
          <span>${escapeHtml(f.dataHora)} <span class="dica-transparencia">• Bruto: ${escapeHtml(formatarMoeda(f.bruto))} • Desp: ${escapeHtml(formatarMoeda(f.despesas))}</span></span>
          <strong>Saldo: ${escapeHtml(formatarMoeda(f.saldo))}</strong>
        </div>
      `).join("")
    : `<p class="dica-transparencia" style="margin:0;">Nenhum fechamento de expediente salvo.</p>`;

  document.getElementById("lista-funcionarios-quiosque").innerHTML = l.funcionarios.length
    ? l.funcionarios.map((f) => {
        const icone = ICONE_CARGO[f.cargo] || "👤";
        return `
          <div class="linha-lista">
            <span>${icone} <strong>${escapeHtml(f.nome)}</strong> <span class="dica-transparencia">(${escapeHtml(f.cargo)}${f.codigo ? " • " + escapeHtml(f.codigo) : ""})</span></span>
            <button type="button" class="btn btn-sm btn-perigo" data-action="remover-funcionario" data-func-id="${escapeHtml(f.id)}">Remover</button>
          </div>
        `;
      }).join("")
    : `<p class="dica-transparencia" style="margin:0;">Nenhum funcionário cadastrado.</p>`;

  const linkQr = montarUrlQrMesa(mesaAtual);
  document.getElementById("texto-link-qr").textContent = linkQr;
  atualizarQrVisual(document.getElementById("img-qr-code-mesa"), null, linkQr);

  const linkQrCardapioEl = document.getElementById("texto-link-qr-cardapio");
  const linkAbrirMesaEl = document.getElementById("link-abrir-mesa-cardapio");
  if (linkQrCardapioEl) linkQrCardapioEl.textContent = linkQr;
  if (linkAbrirMesaEl) linkAbrirMesaEl.setAttribute("href", linkQr);
  atualizarQrVisual(
    document.getElementById("img-qr-cardapio-mesa"),
    document.getElementById("canvas-qr-cardapio-fallback"),
    linkQr
  );

  let htmlGradeQr = "";
  for (let i = 1; i <= totalMesas; i++) {
    const m = `Mesa ${String(i).padStart(2, "0")}`;
    htmlGradeQr += `
      <button type="button" class="btn btn-sm ${m === mesaAtual ? "btn-destaque" : ""}" data-action="selecionar-mesa" data-mesa="${m}">
        ${m}
      </button>
    `;
  }
  document.getElementById("grade-qr-mesas").innerHTML = htmlGradeQr;

  const inpQtdMesas = document.getElementById("input-qtd-mesas");
  inpQtdMesas.max = String(planoInfo.maxMesasBase);
  document.getElementById("input-nome-quiosque").value = l.nomeEstabelecimento;
  document.getElementById("input-subtitulo-quiosque").value = l.subtitulo;
  inpQtdMesas.value = String(Math.min(planoInfo.maxMesasBase, l.qtdMesas || planoInfo.maxMesasBase));
  document.getElementById("input-mesas-extras-quiosque").value = String(l.mesasExtras || 0);
  document.getElementById("textarea-rascunho-quiosque").value = l.rascunhoQuiosque || "";

  document.getElementById("info-controle-mesas-quiosque").innerHTML = l.acrescimoMesasLiberado
    ? `Plano <strong>${escapeHtml(planoInfo.nome)}</strong> (${escapeHtml(planoInfo.valorTexto)} • ${escapeHtml(planoInfo.acessos)}) • Mesas ativas: <strong>${totalMesas}</strong> (${Number(l.qtdMesas || planoInfo.maxMesasBase)} base + ${Number(l.mesasExtras || 0)} extra = <strong>${escapeHtml(formatarMoeda(cobrancaExtra))}</strong>).`
    : `Plano <strong>${escapeHtml(planoInfo.nome)}</strong> • Acréscimo de mesas extras bloqueado pelo ADM Master. Mesas ativas: <strong>${totalMesas}</strong>.`;

  if (db.adminMasterAutorizado) {
    const selEstab = document.getElementById("select-estabelecimento-admin");
    const idsLojas = Object.keys(db.dadosPorLoja);
    selEstab.innerHTML = idsLojas
      .map((id) => {
        const item = db.dadosPorLoja[id];
        const tagDemo = item.ehDemo || id === LOJA_DEMO_ID ? " [DEMO]" : "";
        return `<option value="${escapeHtml(id)}" ${id === db.idEstabelecimento ? "selected" : ""}>${escapeHtml(item.nomeEstabelecimento || id)} (${escapeHtml(id)})${tagDemo}</option>`;
      })
      .join("");
    document.getElementById("select-plano-admin").value = l.plano || "Profissional";
    document.getElementById("select-status-assinatura").value = l.statusAssinatura || "ativo";
    document.getElementById("input-mesas-extras-admin").value = String(l.mesasExtras || 0);
    document.getElementById("input-valor-mesa-extra-admin").value = String(l.valorMesaExtra ?? 2.5);
    document.getElementById("input-data-renovacao").value = l.dataRenovacao || "";
    document.getElementById("check-liberar-acrescimo-mesas-admin").checked = Boolean(l.acrescimoMesasLiberado);

    const mensalTotal = Number(planoInfo.valorMensal) + cobrancaExtra;
    document.getElementById("resumo-cobranca-mesas-admin").innerHTML = `
      <span>Plano: <strong>${escapeHtml(planoInfo.nome)}</strong> (${escapeHtml(planoInfo.valorTexto)}) + Mesas extras: <strong>+${Number(l.mesasExtras || 0)}</strong> (${escapeHtml(formatarMoeda(cobrancaExtra))}) • Vencimento: <strong>${escapeHtml(vencTexto)}</strong></span>
      <strong>Total mensal estimado: ${escapeHtml(formatarMoeda(mensalTotal))}</strong>
    `;

    const inpNovoRenov = document.getElementById("input-novo-estab-renovacao");
    if (inpNovoRenov && !inpNovoRenov.value) {
      inpNovoRenov.value = somarDiasOuMesesISO("", { dias: 30 });
    }
  }

  renderCarrinhoCliente();
  renderCozinha(l);
  renderApresentacaoVendas();
}

function registrarAtividadeUsuario() {
  if (!db.usuarioAutenticadoId && db.modoPainel === "cliente") return;
  clearTimeout(timerInatividade);
  timerInatividade = setTimeout(() => {
    if (db.modoPainel !== "cliente") {
      db.modoPainel = "cliente";
      renderTudo();
      mostrarToast("Painel recolhido para a visão do cliente por inatividade.");
    }
  }, TEMPO_BLOQUEIO_INATIVIDADE_MS);
}

function bindEventos() {
  document.addEventListener("click", (e) => {
    desbloquearAudio();
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const acao = btn.getAttribute("data-action");
    if (acao === "add-carrinho") {
      adicionarAoCarrinho(btn.getAttribute("data-item-id"));
    } else if (acao === "remover-carrinho") {
      removerDoCarrinho(Number(btn.getAttribute("data-idx")));
    } else if (acao === "selecionar-mesa") {
      definirMesa(btn.getAttribute("data-mesa"));
    } else if (acao === "toggle-cancelamento") {
      alternarCancelamentoItem(btn.getAttribute("data-mesa"), Number(btn.getAttribute("data-idx")));
    } else if (acao === "status-cozinha") {
      atualizarStatusCozinha(
        btn.getAttribute("data-mesa"),
        Number(btn.getAttribute("data-idx")),
        btn.getAttribute("data-status")
      );
    } else if (acao === "remover-funcionario") {
      removerFuncionario(btn.getAttribute("data-func-id"));
    }
  });

  document.getElementById("btn-alternar-modo").addEventListener("click", () => {
    selecionarModoPainel(db.modoPainel === "cliente" ? "quiosque" : "cliente");
  });
  document.getElementById("btn-abrir-cozinha-topo").addEventListener("click", () => selecionarModoPainel("cozinha"));
  document.getElementById("btn-ir-cozinha-painel").addEventListener("click", () => selecionarModoPainel("cozinha"));
  document.getElementById("btn-voltar-quiosque-cozinha").addEventListener("click", () => selecionarModoPainel("quiosque"));
  document.getElementById("btn-voltar-cliente-cozinha").addEventListener("click", () => selecionarModoPainel("cliente"));
  document.getElementById("btn-voltar-cliente").addEventListener("click", () => selecionarModoPainel("cliente"));
  document.getElementById("btn-admin-topo").addEventListener("click", () => selecionarModoPainel("admin"));
  document.getElementById("btn-sair-admin-geral").addEventListener("click", () => selecionarModoPainel("quiosque"));

  document.getElementById("btn-abrir-conta-demo").addEventListener("click", async () => {
    db.idEstabelecimento = LOJA_DEMO_ID;
    db.modoPainel = "quiosque";
    salvarCacheOffline();
    await carregarDadosLojaDoSupabase(LOJA_DEMO_ID);
    mostrarToast("Conta Demo (Quiosque Beira Mar) aberta.");
  });

  document.getElementById("btn-renovar-30d").addEventListener("click", () => {
    const inp = document.getElementById("input-data-renovacao");
    inp.value = somarDiasOuMesesISO(inp.value, { dias: 30 });
  });
  document.getElementById("btn-renovar-6m").addEventListener("click", () => {
    const inp = document.getElementById("input-data-renovacao");
    inp.value = somarDiasOuMesesISO(inp.value, { meses: 6 });
  });
  document.getElementById("btn-renovar-1a").addEventListener("click", () => {
    const inp = document.getElementById("input-data-renovacao");
    inp.value = somarDiasOuMesesISO(inp.value, { meses: 12 });
  });

  document.getElementById("btn-sair-sessao-topo").addEventListener("click", encerrarSessaoOperador);
  document.getElementById("btn-sair-sessao-supabase").addEventListener("click", encerrarSessaoOperador);
  document.getElementById("btn-bloquear-sessao-quiosque").addEventListener("click", encerrarSessaoOperador);

  document.getElementById("btn-cancelar-login").addEventListener("click", fecharModalLogin);
  document.getElementById("btn-confirmar-login").addEventListener("click", realizarLoginOperador);
  document.getElementById("input-login-senha").addEventListener("keydown", (e) => {
    if (e.key === "Enter") realizarLoginOperador();
  });

  document.getElementById("barra-categorias").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-cat-chip]");
    if (!chip) return;
    db.categoriaAtiva = chip.getAttribute("data-cat-chip") || "Todas";
    salvarCacheOffline();
    renderTudo();
  });

  document.getElementById("select-mesa-qr-cardapio").addEventListener("change", (e) => definirMesa(e.target.value));
  document.getElementById("btn-copiar-qr-cardapio").addEventListener("click", async () => {
    const link = montarUrlQrMesa(db.mesaAtiva);
    try {
      await navigator.clipboard.writeText(link);
      mostrarToast("Link direto da mesa copiado.");
    } catch {
      mostrarToast(link);
    }
  });

  document.getElementById("btn-confirmar-mesa-cliente").addEventListener("click", () => {
    definirMesa(document.getElementById("select-mesa-cliente-livre").value);
    document.getElementById("box-escolha-mesa-sem-qr").classList.add("painel-oculto");
  });

  document.getElementById("btn-enviar-pedido-qr").addEventListener("click", enviarPedidoCliente);
  document.getElementById("seletor-mesa").addEventListener("change", (e) => definirMesa(e.target.value));
  document.getElementById("input-busca-mesa-mapa").addEventListener("input", renderTudo);
  document.getElementById("input-mesa-manual").addEventListener("change", (e) => {
    if (e.target.value) definirMesa(e.target.value);
  });
  document.getElementById("input-qtd-pessoas-conta").addEventListener("input", renderTudo);
  document.getElementById("btn-lancar-item-comanda").addEventListener("click", lancarItemManualComanda);
  document.getElementById("btn-fechar-comanda-mesa").addEventListener("click", fecharComandaMesa);
  document.getElementById("btn-registrar-despesa").addEventListener("click", registrarDespesa);
  document.getElementById("btn-encerrar-expediente").addEventListener("click", encerrarExpediente);
  document.getElementById("btn-adicionar-categoria").addEventListener("click", adicionarCategoria);
  document.getElementById("btn-salvar-item-cardapio").addEventListener("click", salvarItemCardapio);
  document.getElementById("btn-adicionar-funcionario").addEventListener("click", adicionarFuncionario);

  document.getElementById("input-foto-item-cardapio").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!TIPOS_FOTO_PERMITIDOS.includes(file.type)) {
      mostrarToast("Use imagem JPG, PNG ou WebP.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_TAMANHO_FOTO_BYTES) {
      mostrarToast("A imagem deve ter no máximo 1,5 MB.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      fotoItemRascunho = String(reader.result || "");
      document.getElementById("preview-foto-item-box").innerHTML =
        `<img src="${fotoItemRascunho}" alt="Prévia do item" style="width:100%;height:100%;object-fit:cover;border-radius:8px;" />`;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("btn-limpar-foto-item").addEventListener("click", () => {
    fotoItemRascunho = "";
    document.getElementById("input-foto-item-cardapio").value = "";
    document.getElementById("preview-foto-item-box").innerHTML = "<span>Sem foto selecionada</span>";
  });

  document.getElementById("btn-copiar-link-qr").addEventListener("click", async () => {
    const link = montarUrlQrMesa(db.mesaAtiva);
    try {
      await navigator.clipboard.writeText(link);
      mostrarToast("Link da mesa copiado.");
    } catch {
      mostrarToast(link);
    }
  });

  document.getElementById("btn-baixar-qr-mesa").addEventListener("click", () => {
    const img = document.getElementById("img-qr-code-mesa");
    if (!img || !img.src) return;
    const a = document.createElement("a");
    a.href = img.src;
    a.download = `qr-${db.idEstabelecimento}-${db.mesaAtiva.toLowerCase().replace(/\s+/g, "-")}.png`;
    a.click();
  });

  document.getElementById("btn-salvar-config-quiosque").addEventListener("click", salvarDadosQuiosque);
  document.getElementById("btn-salvar-rascunho-quiosque").addEventListener("click", () => {
    loja().rascunhoQuiosque = document.getElementById("textarea-rascunho-quiosque").value || "";
    salvarCacheOffline();
    mostrarToast("Rascunho do quiosque salvo.");
  });
  document.getElementById("btn-limpar-rascunho-quiosque").addEventListener("click", () => {
    loja().rascunhoQuiosque = "";
    document.getElementById("textarea-rascunho-quiosque").value = "";
    salvarCacheOffline();
    mostrarToast("Rascunho limpo.");
  });

  document.getElementById("btn-slide-anterior").addEventListener("click", () => {
    db.slideAtual = (Number(db.slideAtual || 0) - 1 + SLIDES_APRESENTACAO.length) % SLIDES_APRESENTACAO.length;
    salvarCacheOffline();
    renderApresentacaoVendas();
  });

  document.getElementById("btn-slide-proximo").addEventListener("click", () => {
    db.slideAtual = (Number(db.slideAtual || 0) + 1) % SLIDES_APRESENTACAO.length;
    salvarCacheOffline();
    renderApresentacaoVendas();
  });

  document.getElementById("btn-auto-apresentacao").addEventListener("click", () => {
    db.autoApresentacao = !db.autoApresentacao;
    document.getElementById("btn-auto-apresentacao").textContent =
      `Auto-Apresentar: ${db.autoApresentacao ? "Ligado" : "Desligado"}`;
    clearInterval(timerAutoSlide);
    if (db.autoApresentacao) {
      timerAutoSlide = setInterval(() => {
        db.slideAtual = (Number(db.slideAtual || 0) + 1) % SLIDES_APRESENTACAO.length;
        renderApresentacaoVendas();
      }, 5000);
    }
  });

  document.getElementById("btn-copiar-roteiro-vendas").addEventListener("click", async () => {
    const texto = [
      "TABELA DE PLANOS — QUIOSQUE PRAIA",
      "• Essencial (Até 50 mesas): R$ 149,90 / mês | 7 acessos (1 ADM titular + 1 caixa + 5 equipe/cozinha)",
      "• Profissional (Até 100 mesas): R$ 249,90 / mês | 12 acessos (1 ADM titular + 1 caixa + até 10 equipe/cozinha)",
      "• Rede / Multi-Quiosque: R$ 399,90 / mês (base até 2 unidades) | Mais de 1 estabelecimento (configurável por unidade) | Acessos por unidade conforme pacote contratado",
      "• Módulo Mesas Adicionais: R$ 2,50 / mesa extra (ou pacote de 10 mesas por R$ 20,00) | Sem alteração de acessos base",
      "• Tolerância de 5 dias no vencimento"
    ].join("\n");
    try {
      await navigator.clipboard.writeText(texto);
      mostrarToast("Tabela de planos copiada.");
    } catch {
      mostrarToast("Não foi possível copiar automaticamente.");
    }
  });

  document.querySelectorAll(".select-intensidade-som").forEach((sel) => {
    sel.addEventListener("change", (e) => {
      loja().intensidadeSom = e.target.value;
      salvarCacheOffline();
    });
  });

  const alternarSom = () => {
    desbloquearAudio();
    const l = loja();
    l.somAlertaAtivo = l.somAlertaAtivo === false ? true : false;
    const rotulo = `Som: ${l.somAlertaAtivo ? "Ligado" : "Desligado"}`;
    document.getElementById("btn-toggle-som-alerta").textContent = rotulo;
    document.getElementById("btn-som-quiosque-painel").textContent = rotulo;
    salvarCacheOffline();
    if (l.somAlertaAtivo) tocarAlertaSonoro(l.intensidadeSom || "normal");
  };
  document.getElementById("btn-toggle-som-alerta").addEventListener("click", alternarSom);
  document.getElementById("btn-som-quiosque-painel").addEventListener("click", alternarSom);
  document.getElementById("btn-limpar-alerta-pedido").addEventListener("click", () => {
    document.getElementById("banner-novo-pedido-quiosque").classList.add("painel-oculto");
  });

  document.getElementById("select-estabelecimento-admin").addEventListener("change", async (e) => {
    const novoId = sanitizarIdLoja(e.target.value);
    if (!novoId) return;
    db.idEstabelecimento = novoId;
    salvarCacheOffline();
    await carregarDadosLojaDoSupabase(novoId);
  });

  document.getElementById("btn-salvar-assinatura").addEventListener("click", salvarAssinaturaAdmin);
  document.getElementById("btn-criar-estabelecimento").addEventListener("click", criarNovoEstabelecimento);

  const btnInstalar = document.getElementById("btn-instalar-app");
  if (btnInstalar) {
    btnInstalar.addEventListener("click", async () => {
      const promptEvento = window.__deferredInstallPrompt;
      if (promptEvento) {
        promptEvento.prompt();
        await promptEvento.userChoice;
        window.__deferredInstallPrompt = null;
        window.__pwaPromptPronto = false;
        btnInstalar.dataset.installReady = "0";
      } else {
        mostrarToast("Para instalar, use o menu do navegador e escolha 'Adicionar à tela inicial'.");
      }
    });
  }

  window.addEventListener("online", async () => {
    await processarFilaSincronizacao();
    await carregarDadosLojaDoSupabase(db.idEstabelecimento);
  });
  window.addEventListener("offline", () => atualizarStatusNuvem("Offline • Fila salva"));

  ["click", "keydown", "pointerdown", "scroll"].forEach((evt) => {
    window.addEventListener(evt, registrarAtividadeUsuario, { passive: true });
  });
}

async function iniciarApp() {
  const params = new URLSearchParams(window.location.search);
  const lojaParam = sanitizarIdLoja(params.get("loja"));
  const mesaParam = params.get("mesa");

  if (lojaParam) {
    db.idEstabelecimento = lojaParam;
  }
  if (mesaParam) {
    db.mesaAtiva = formatarMesa(mesaParam);
  } else if (!lojaParam) {
    const boxLivre = document.getElementById("box-escolha-mesa-sem-qr");
    if (boxLivre) boxLivre.classList.remove("painel-oculto");
  }

  bindEventos();
  renderTudo();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  sb.auth.onAuthStateChange(async (event) => {
    if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
      await verificarSessaoEAdminMaster(true);
    }
  });

  await verificarSessaoEAdminMaster(true);
  await carregarDadosLojaDoSupabase(db.idEstabelecimento);
  await processarFilaSincronizacao();
  assinarRealtimeLoja(db.idEstabelecimento);
  registrarAtividadeUsuario();

  setInterval(() => {
    if (navigator.onLine && (db.modoPainel === "quiosque" || db.modoPainel === "cozinha")) {
      carregarDadosLojaDoSupabase(db.idEstabelecimento);
    }
  }, 15000);
}

iniciarApp();

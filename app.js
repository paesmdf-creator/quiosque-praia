import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://blnrlwqazfvtbtqbadnd.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_q2ZR47lLDti-QxcCLsfCtw_guDx1Bsy";

const sb =
  window.supabase && SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
    : createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const STORAGE_KEY = "quiosque_pwa_db_v10";
const TOLERANCIA_ASSINATURA_DIAS = 5;
const MESAS_BASE_PLANO = 100;
const TEMPO_BLOQUEIO_INATIVIDADE_MS = 10 * 60 * 1000;
const MAX_TAMANHO_FOTO_BYTES = 1.5 * 1024 * 1024;
const TIPOS_FOTO_PERMITIDOS = ["image/jpeg", "image/png", "image/webp"];

const SLIDES_APRESENTACAO = [
  {
    etapa: "1/6 • Visão Geral",
    titulo: "Quiosque & Bar em Tempo Real",
    foco: "Agilidade no atendimento da areia ao caixa",
    pontos: [
      "Cardápio digital com categorias, fotos e preços atualizados",
      "Comanda compartilhada por mesa com divisão de conta",
      "Funciona offline no cache local e sincroniza com o Supabase"
    ],
    narracao: "Com o Quiosque Praia, o cliente pede pela mesa e a equipe acompanha tudo na hora com segurança e sem perder pedidos."
  },
  {
    etapa: "2/6 • Mesas Base + Extras",
    titulo: "Mesas Base + Acréscimo Cobrado por Mesa",
    foco: "Escalável para alta temporada e eventos",
    pontos: [
      "Plano base com até 100 mesas/guarda-sóis",
      "Suporte a mesas extras com valor cobrado por mesa adicional",
      "Sem carência de 6 meses e com tolerância de 5 dias no vencimento"
    ],
    narracao: "Cada quiosque opera com flexibilidade comercial, sem carência longa de 6 meses e com tolerância de 5 dias."
  },
  {
    etapa: "3/6 • Mapa e Alertas",
    titulo: "Mapa de Mesas, Tempos e Alerta Sonoro",
    foco: "Zero mesa esquecida ou sem consumo",
    pontos: [
      "Cores indicam mesa vaga, recém-cadastrada, ativa ou há mais de 1h sem consumo",
      "Alerta sonoro configurável com intensidades Normal, Alto e Máximo",
      "Busca rápida e lançamento manual direto na comanda"
    ],
    narracao: "O painel destaca visualmente e por som quando chega pedido ou quando uma mesa passa muito tempo sem consumo."
  },
  {
    etapa: "4/6 • Sessão e Papéis",
    titulo: "Acesso Autenticado e Isolamento por Loja",
    foco: "Segurança real vinculada à sessão e ao banco",
    pontos: [
      "Gestão administrativa e criação de lojas vinculadas ao usuário autenticado",
      "Isolamento multi-tenant por loja_id",
      "Bloqueio automático após inatividade ou troca de aba"
    ],
    narracao: "As operações administrativas e a criação de estabelecimentos ficam amparadas na sessão autenticada e no isolamento por loja_id."
  },
  {
    etapa: "5/6 • Financeiro",
    titulo: "Despesas, Comandas Fechadas e Balanço Circular",
    foco: "Clareza total no fechamento do expediente",
    pontos: [
      "Registro de despesas do dia e encerramento de expediente",
      "Gráfico circular comparando saldo líquido e despesas",
      "Histórico salvo por estabelecimento (loja_id)"
    ],
    narracao: "Ao fim do dia, você enxerga o faturamento bruto, as despesas e o saldo líquido de cada loja separadamente."
  },
  {
    etapa: "6/6 • ADM Master",
    titulo: "Inclusão de Estabelecimentos pelo ADM Master",
    foco: "Expansão rápida com governança centralizada",
    pontos: [
      "Crie novos estabelecimentos diretamente pelo painel ADM Master",
      "Controle de plano, status, mesas extras e data de renovação",
      "Sincronização idempotente com id_evento no Supabase"
    ],
    narracao: "O ADM Master cria e gerencia novos quiosques de forma prática, mantendo segurança e isolamento dos dados."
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
  if (statusNorm === "bloqueado" || statusNorm === "suspenso") {
    return {
      permitida: false,
      emTolerancia: false,
      diasAtraso: 0,
      mensagem: "Serviço temporariamente bloqueado/suspenso por pendência de pagamento do ciclo mensal."
    };
  }

  if (!dataRenovacao) {
    return { permitida: true, emTolerancia: false, diasAtraso: 0, mensagem: "" };
  }

  const renovacaoMs = Date.parse(`${dataRenovacao}T23:59:59`);
  if (Number.isNaN(renovacaoMs)) {
    return { permitida: true, emTolerancia: false, diasAtraso: 0, mensagem: "" };
  }

  const diffDias = Math.floor((Date.now() - renovacaoMs) / (1000 * 60 * 60 * 24));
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

function criarLojaPadrao(id = "quiosque-beira-mar", nome = "Quiosque Beira Mar") {
  const idLimpo = sanitizarIdLoja(id) || "quiosque-beira-mar";
  return {
    id: idLimpo,
    nomeEstabelecimento: String(nome || idLimpo).trim().slice(0, 100),
    subtitulo: "Cardápio digital e comanda compartilhada da mesa",
    qtdMesas: MESAS_BASE_PLANO,
    mesasExtras: 0,
    valorMesaExtra: 5.0,
    acrescimoMesasLiberado: true,
    rascunhoQuiosque: "",
    somAlertaAtivo: true,
    intensidadeSom: "normal",
    categorias: ["Porções", "Bebidas", "Petiscos", "Sobremesas"],
    cardapio: [
      { id: "item-1", nome: "Porção Batata Frita", categoria: "Porções", preco: 32.0, foto: "" },
      { id: "item-2", nome: "Água de Coco Gelada", categoria: "Bebidas", preco: 9.0, foto: "" },
      { id: "item-3", nome: "Cerveja Long Neck", categoria: "Bebidas", preco: 12.0, foto: "" },
      { id: "item-4", nome: "Isca de Peixe", categoria: "Petiscos", preco: 44.0, foto: "" }
    ],
    funcionarios: [
      { id: "func-1", nome: "Carlos Silva", cargo: "Garçom", codigo: "G-01" },
      { id: "func-2", nome: "Marina Souza", cargo: "Caixa", codigo: "C-01" }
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
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.dadosPorLoja && typeof parsed.dadosPorLoja === "object") {
        const lojaId = sanitizarIdLoja(parsed.idEstabelecimento) || "quiosque-beira-mar";
        return {
          idEstabelecimento: lojaId,
          mesaAtiva: formatarMesa(parsed.mesaAtiva || "Mesa 01"),
          categoriaAtiva: parsed.categoriaAtiva || "Todas",
          modoPainel: "cliente",
          statusAssinatura: parsed.statusAssinatura || "ativo",
          planoAdmin: parsed.planoAdmin || "Profissional",
          valorMesaExtraPadrao: Number(parsed.valorMesaExtraPadrao ?? 5.0),
          acrescimoMesasLiberadoAdmin: parsed.acrescimoMesasLiberadoAdmin !== false,
          dataRenovacao: parsed.dataRenovacao || "",
          painelOperacionalLiberado: false,
          adminMasterAutorizado: false,
          usuarioAutenticadoEmail: "",
          slideAtual: Number(parsed.slideAtual || 0),
          autoApresentacao: false,
          filaEventos: Array.isArray(parsed.filaEventos) ? parsed.filaEventos : [],
          dadosPorLoja: parsed.dadosPorLoja
        };
      }
    }
  } catch (err) {
    console.warn("Falha ao carregar estado local:", err);
  }

  return {
    idEstabelecimento: "quiosque-beira-mar",
    mesaAtiva: "Mesa 01",
    categoriaAtiva: "Todas",
    modoPainel: "cliente",
    statusAssinatura: "ativo",
    planoAdmin: "Profissional",
    valorMesaExtraPadrao: 5.0,
    acrescimoMesasLiberadoAdmin: true,
    dataRenovacao: "",
    painelOperacionalLiberado: false,
    adminMasterAutorizado: false,
    usuarioAutenticadoEmail: "",
    slideAtual: 0,
    autoApresentacao: false,
    filaEventos: [],
    dadosPorLoja: {
      "quiosque-beira-mar": criarLojaPadrao("quiosque-beira-mar", "Quiosque Beira Mar")
    }
  };
}

let db = carregarDbInicial();
let carrinhoCliente = [];
let fotoItemRascunho = "";
let pendenteAcaoPosLogin = null;
let timerAutoSlide = null;
let timerInatividade = null;

function loja() {
  const id = sanitizarIdLoja(db.idEstabelecimento) || "quiosque-beira-mar";
  db.idEstabelecimento = id;
  if (!db.dadosPorLoja[id]) {
    db.dadosPorLoja[id] = criarLojaPadrao(id, id);
  }
  const l = db.dadosPorLoja[id];
  if (!l.qtdMesas) l.qtdMesas = MESAS_BASE_PLANO;
  if (typeof l.mesasExtras !== "number") l.mesasExtras = 0;
  if (typeof l.valorMesaExtra !== "number") l.valorMesaExtra = Number(db.valorMesaExtraPadrao ?? 5.0);
  if (typeof l.acrescimoMesasLiberado !== "boolean") l.acrescimoMesasLiberado = true;
  if (!Array.isArray(l.funcionarios)) l.funcionarios = [];
  if (!l.ultimaAtividadeMesa) l.ultimaAtividadeMesa = {};
  return l;
}

function obterTotalMesasLoja(l) {
  const base = Math.max(1, Math.min(200, Number(l.qtdMesas || MESAS_BASE_PLANO)));
  const extra = db.acrescimoMesasLiberadoAdmin && l.acrescimoMesasLiberado
    ? Math.max(0, Math.min(100, Number(l.mesasExtras || 0)))
    : 0;
  return Math.min(200, base + extra);
}

function obterCobrancaMesasExtras(l) {
  const extra = db.acrescimoMesasLiberadoAdmin && l.acrescimoMesasLiberado
    ? Math.max(0, Math.min(100, Number(l.mesasExtras || 0)))
    : 0;
  const valorUnit = Math.max(0, Number(l.valorMesaExtra ?? db.valorMesaExtraPadrao ?? 5.0));
  return extra * valorUnit;
}

function salvarLocal() {
  try {
    const snapshot = {
      idEstabelecimento: db.idEstabelecimento,
      mesaAtiva: db.mesaAtiva,
      categoriaAtiva: db.categoriaAtiva,
      statusAssinatura: db.statusAssinatura,
      planoAdmin: db.planoAdmin,
      valorMesaExtraPadrao: db.valorMesaExtraPadrao,
      acrescimoMesasLiberadoAdmin: db.acrescimoMesasLiberadoAdmin,
      dataRenovacao: db.dataRenovacao,
      slideAtual: db.slideAtual,
      filaEventos: db.filaEventos,
      dadosPorLoja: db.dadosPorLoja
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch (err) {
    console.warn("Falha ao salvar local:", err);
  }
}

function salvar(tipoEvento = null, payload = null) {
  if (tipoEvento) {
    db.filaEventos.push({
      id: gerarIdEvento(tipoEvento),
      lojaId: db.idEstabelecimento,
      tipo: tipoEvento,
      payload: payload || {},
      criadoEm: new Date().toISOString()
    });
  }
  salvarLocal();
  renderTudo();
  if (tipoEvento && sb && navigator.onLine) {
    processarFilaSincronizacao();
  }
}

function aplicarVisibilidadeAdminDOM(autorizado) {
  document.querySelectorAll("[data-admin-only]").forEach((el) => {
    el.classList.toggle("oculto-adm", !autorizado);
  });
}

async function verificarSessaoEAdminMaster() {
  if (!sb) {
    db.adminMasterAutorizado = false;
    db.usuarioAutenticadoEmail = "";
    aplicarVisibilidadeAdminDOM(false);
    return { autenticado: false, isAdminMaster: false };
  }

  try {
    const { data: { session }, error } = await sb.auth.getSession();
    if (error || !session || !session.user) {
      db.adminMasterAutorizado = false;
      db.usuarioAutenticadoEmail = "";
      if (db.modoPainel === "admin") db.modoPainel = "cliente";
      aplicarVisibilidadeAdminDOM(false);
      renderTudo();
      return { autenticado: false, isAdminMaster: false };
    }

    db.usuarioAutenticadoEmail = session.user.email || session.user.id;
    let isMaster = false;

    const { data: perfil, error: errPerfil } = await sb
      .from("perfis_acesso")
      .select("role, ativo")
      .eq("user_id", session.user.id)
      .maybeSingle();

    if (!errPerfil && perfil && perfil.ativo && perfil.role === "admin_master") {
      isMaster = true;
    }

    db.adminMasterAutorizado = isMaster;
    db.painelOperacionalLiberado = true;
    if (!isMaster && db.modoPainel === "admin") {
      db.modoPainel = "quiosque";
    }

    aplicarVisibilidadeAdminDOM(isMaster);
    renderTudo();
    return { autenticado: true, isAdminMaster: isMaster };
  } catch (err) {
    console.warn("Erro ao verificar sessão:", err);
    db.adminMasterAutorizado = false;
    aplicarVisibilidadeAdminDOM(false);
    return { autenticado: false, isAdminMaster: false };
  }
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
  const status = await verificarSessaoEAdminMaster();
  mostrarToast("Sessão autenticada.");
  if (cb) cb(status);
}

async function encerrarSessaoOperador() {
  try {
    if (sb) await sb.auth.signOut();
  } catch {}
  db.adminMasterAutorizado = false;
  db.painelOperacionalLiberado = false;
  db.usuarioAutenticadoEmail = "";
  db.modoPainel = "cliente";
  aplicarVisibilidadeAdminDOM(false);
  renderTudo();
  mostrarToast("Sessão encerrada.");
}

async function exigirSessaoOperacional(callback) {
  const status = await verificarSessaoEAdminMaster();
  if (status.autenticado) {
    callback(status);
    return;
  }
  abrirModalLogin((novoStatus) => {
    if (novoStatus.autenticado) callback(novoStatus);
  });
}

async function exigirAdminMaster(callback) {
  const status = await verificarSessaoEAdminMaster();
  if (status.autenticado && status.isAdminMaster) {
    callback();
    return;
  }
  if (!status.autenticado) {
    abrirModalLogin((novoStatus) => {
      if (novoStatus.autenticado && novoStatus.isAdminMaster) {
        callback();
      } else {
        mostrarToast("Acesso restrito ao perfil ADM Master.");
      }
    });
    return;
  }
  mostrarToast("Sua conta não possui permissão de ADM Master.");
}

function tocarAlertaSonoro(intensidade = "normal") {
  const l = loja();
  if (l.somAlertaAtivo === false) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const mult = intensidade === "maximo" ? 0.35 : intensidade === "alto" ? 0.22 : 0.12;
    osc.type = "sine";
    osc.frequency.setValueAtTime(intensidade === "maximo" ? 920 : 760, ctx.currentTime);
    gain.gain.setValueAtTime(mult, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {}
}

async function sincronizarEventoNoSupabase(evento) {
  if (!sb || !evento) return false;
  try {
    const lojaId = sanitizarIdLoja(evento.lojaId || db.idEstabelecimento);
    const l = db.dadosPorLoja[lojaId] || loja();

    const { error } = await sb.from("eventos_sync").upsert(
      {
        id_evento: evento.id,
        loja_id: lojaId,
        tipo_evento: evento.tipo,
        payload: evento.payload || {},
        criado_em: evento.criadoEm || new Date().toISOString()
      },
      { onConflict: "id_evento", ignoreDuplicates: true }
    );

    if (error) return false;

    if (evento.tipo === "config_estabelecimento" || evento.tipo === "novo_estabelecimento") {
      await sb.from("estabelecimentos").upsert(
        {
          id: lojaId,
          nome: l.nomeEstabelecimento,
          subtitulo: l.subtitulo,
          qtd_mesas: obterTotalMesasLoja(l),
          plano: db.planoAdmin,
          status_assinatura: db.statusAssinatura,
          data_renovacao: db.dataRenovacao || null
        },
        { onConflict: "id" }
      );
    }

    return true;
  } catch {
    return false;
  }
}

async function processarFilaSincronizacao() {
  if (!sb) {
    atualizarStatusNuvem("Cliente inativo");
    return;
  }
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
  salvarLocal();
  atualizarStatusNuvem(restantes.length ? `${restantes.length} pendente(s)` : "Sincronizado");
}

async function carregarEstabelecimentosMasterSupabase() {
  if (!sb || !navigator.onLine || !db.adminMasterAutorizado) return;
  try {
    const { data, error } = await sb
      .from("estabelecimentos")
      .select("id, nome, subtitulo, qtd_mesas, plano, status_assinatura, data_renovacao")
      .order("nome", { ascending: true });

    if (error || !Array.isArray(data)) return;

    data.forEach((row) => {
      const idLimpo = sanitizarIdLoja(row.id);
      if (!idLimpo) return;
      if (!db.dadosPorLoja[idLimpo]) {
        db.dadosPorLoja[idLimpo] = criarLojaPadrao(idLimpo, row.nome || idLimpo);
      }
      const alvo = db.dadosPorLoja[idLimpo];
      if (row.nome) alvo.nomeEstabelecimento = row.nome;
      if (row.subtitulo) alvo.subtitulo = row.subtitulo;
      const totalDb = Number(row.qtd_mesas);
      if (totalDb > 0) {
        alvo.qtdMesas = Math.min(MESAS_BASE_PLANO, totalDb);
        alvo.mesasExtras = Math.max(0, totalDb - alvo.qtdMesas);
      }
    });
    salvarLocal();
    renderTudo();
  } catch (err) {
    console.warn("Falha ao listar estabelecimentos no Master:", err);
  }
}

async function carregarDadosLojaDoSupabase(lojaId) {
  const idLimpo = sanitizarIdLoja(lojaId);
  if (!sb || !idLimpo || !navigator.onLine) return false;

  try {
    const { data: estab } = await sb
      .from("estabelecimentos")
      .select("id, nome, subtitulo, qtd_mesas, plano, status_assinatura, data_renovacao")
      .eq("id", idLimpo)
      .maybeSingle();

    const l = loja();
    if (estab) {
      l.nomeEstabelecimento = estab.nome || l.nomeEstabelecimento;
      l.subtitulo = estab.subtitulo || l.subtitulo;
      const totalDb = Number(estab.qtd_mesas);
      if (totalDb > 0) {
        l.qtdMesas = Math.min(MESAS_BASE_PLANO, totalDb);
        l.mesasExtras = Math.max(0, totalDb - l.qtdMesas);
      }
      if (estab.plano) db.planoAdmin = estab.plano;
      if (estab.status_assinatura) db.statusAssinatura = estab.status_assinatura;
      if (estab.data_renovacao) db.dataRenovacao = estab.data_renovacao;
    }

    const { data: itens } = await sb
      .from("cardapio")
      .select("id, nome, categoria_nome, preco")
      .eq("loja_id", idLimpo);

    if (Array.isArray(itens) && itens.length) {
      l.cardapio = itens.map((it, idx) => ({
        id: it.id || `sb-${idx}`,
        nome: it.nome,
        categoria: it.categoria_nome || "Geral",
        preco: Number(it.preco || 0),
        foto: ""
      }));
      l.categorias = [...new Set([...l.categorias, ...l.cardapio.map((x) => x.categoria)])];
    }

    salvarLocal();
    renderTudo();
    atualizarStatusNuvem("Sincronizado");
    return true;
  } catch {
    atualizarStatusNuvem("Cache local ativo");
    return false;
  }
}

function definirMesa(mesa) {
  db.mesaAtiva = formatarMesa(mesa);
  const l = loja();
  if (!l.ultimaAtividadeMesa[db.mesaAtiva]) {
    l.ultimaAtividadeMesa[db.mesaAtiva] = Date.now();
  }
  salvar();
}

window.definirMesa = definirMesa;

function selecionarModoPainel(modo) {
  if (modo === "admin") {
    exigirAdminMaster(() => {
      db.modoPainel = "admin";
      carregarEstabelecimentosMasterSupabase();
      renderTudo();
    });
    return;
  }
  if (modo === "quiosque") {
    exigirSessaoOperacional(() => {
      db.modoPainel = "quiosque";
      renderTudo();
    });
    return;
  }
  db.modoPainel = "cliente";
  renderTudo();
}

function adicionarAoCarrinho(itemId) {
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
      qtd: 1
    });
  }
  renderCarrinhoCliente();
  mostrarToast(`${item.nome} adicionado ao pedido.`);
}

window.adicionarAoCarrinho = adicionarAoCarrinho;

function removerDoCarrinho(idx) {
  carrinhoCliente.splice(idx, 1);
  renderCarrinhoCliente();
}

window.removerDoCarrinho = removerDoCarrinho;

function enviarPedidoCliente() {
  if (!carrinhoCliente.length) {
    mostrarToast("Adicione pelo menos um item ao pedido.");
    return;
  }
  const l = loja();
  const mesa = formatarMesa(db.mesaAtiva);
  if (!l.comandas[mesa]) l.comandas[mesa] = [];

  carrinhoCliente.forEach((it) => {
    l.comandas[mesa].push({
      nome: it.nome,
      categoria: it.categoria,
      preco: Number(it.preco),
      qtd: Number(it.qtd || 1),
      responsavel: "Cliente",
      status: "ativo",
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

  salvar("pedido_qr", { mesa });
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
  l.comandas[mesa].push({
    nome: item.nome,
    categoria: item.categoria,
    preco: Number(item.preco),
    qtd,
    responsavel,
    status: "ativo",
    pagoNaHora,
    criadoEm: Date.now()
  });
  l.ultimaAtividadeMesa[mesa] = Date.now();
  document.getElementById("input-qtd-lancamento").value = "1";
  document.getElementById("check-pago-na-hora-lancamento").checked = false;

  salvar("lancamento_fisico", { mesa, item: item.nome, qtd, pagoNaHora });
  mostrarToast(`${qtd}x ${item.nome} lançado na ${mesa}.`);
}

function alternarCancelamentoItem(mesa, idx) {
  const l = loja();
  const lista = l.comandas[mesa];
  if (!lista || !lista[idx]) return;
  lista[idx].status = lista[idx].status === "cancelado" ? "ativo" : "cancelado";
  l.ultimaAtividadeMesa[mesa] = Date.now();
  salvar("lancamento_fisico", { mesa });
}

window.alternarCancelamentoItem = alternarCancelamentoItem;

function fecharComandaMesa() {
  const l = loja();
  const mesa = formatarMesa(db.mesaAtiva);
  const itens = (l.comandas[mesa] || []).filter((x) => x.status !== "cancelado");
  if (!itens.length) {
    mostrarToast(`A ${mesa} não possui itens ativos para fechar.`);
    return;
  }

  const total = itens.reduce((acc, it) => acc + Number(it.preco || 0) * Number(it.qtd || 1), 0);
  const resumoItens = itens.map((it) => `${it.qtd}x ${it.nome}`).join(", ");
  const horaFechamento = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  l.comandasFechadasExpediente.push({
    id: Date.now(),
    mesa,
    horaFechamento,
    resumoItens,
    total
  });
  delete l.comandas[mesa];
  delete l.ultimaAtividadeMesa[mesa];

  salvar("fechar_comanda", { mesa, horaFechamento, resumoItens, total });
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
  loja().despesas.push({ descricao, valor, hora });
  descEl.value = "";
  valEl.value = "";
  salvar("despesa_nova", { descricao, valor, hora });
  mostrarToast("Despesa registrada.");
}

function encerrarExpediente() {
  const l = loja();
  const bruto = l.comandasFechadasExpediente.reduce((s, c) => s + Number(c.total || 0), 0);
  const despesas = l.despesas.reduce((s, d) => s + Number(d.valor || 0), 0);
  const saldo = bruto - despesas;
  const dataHora = new Date().toLocaleString("pt-BR");

  l.fechamentos.push({ dataHora, bruto, despesas, saldo });
  l.comandasFechadasExpediente = [];
  l.despesas = [];
  salvar("encerrar_expediente", { dataHora, bruto, despesas, saldo });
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
  salvar();
  mostrarToast(`Categoria "${nome}" adicionada.`);
}

function salvarItemCardapio() {
  const nomeEl = document.getElementById("input-nome-item");
  const catEl = document.getElementById("select-categoria-item");
  const precoEl = document.getElementById("input-preco-item");

  const nome = (nomeEl.value || "").trim().slice(0, 100);
  const categoria = (catEl.value || "Geral").trim().slice(0, 50);
  const preco = parseFloat(precoEl.value || "0");

  if (!nome || !(preco > 0)) {
    mostrarToast("Preencha o nome e um preço válido.");
    return;
  }

  const l = loja();
  if (!l.categorias.includes(categoria)) l.categorias.push(categoria);
  l.cardapio.push({
    id: `item-${Date.now()}`,
    nome,
    categoria,
    preco,
    foto: fotoItemRascunho || ""
  });

  nomeEl.value = "";
  precoEl.value = "";
  fotoItemRascunho = "";
  document.getElementById("input-foto-item-cardapio").value = "";
  document.getElementById("preview-foto-item-box").innerHTML = "<span>Sem foto selecionada</span>";

  salvar("item_cardapio", { nome, categoria, preco });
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

  loja().funcionarios.push({
    id: `func-${Date.now()}`,
    nome,
    cargo,
    codigo
  });
  nomeEl.value = "";
  codEl.value = "";
  salvar();
  mostrarToast(`Funcionário ${nome} cadastrado.`);
}

function removerFuncionario(idFunc) {
  const l = loja();
  l.funcionarios = l.funcionarios.filter((f) => f.id !== idFunc);
  salvar();
  mostrarToast("Funcionário removido.");
}

window.removerFuncionario = removerFuncionario;

function salvarDadosQuiosque() {
  const l = loja();
  const nome = (document.getElementById("input-nome-quiosque").value || "").trim().slice(0, 100);
  const subtitulo = (document.getElementById("input-subtitulo-quiosque").value || "").trim().slice(0, 140);
  const qtdMesas = Math.max(1, Math.min(MESAS_BASE_PLANO, parseInt(document.getElementById("input-qtd-mesas").value || "100", 10)));
  const mesasExtrasSolicitadas = Math.max(0, Math.min(100, parseInt(document.getElementById("input-mesas-extras-quiosque").value || "0", 10)));

  if (nome) l.nomeEstabelecimento = nome;
  if (subtitulo) l.subtitulo = subtitulo;
  l.qtdMesas = qtdMesas;

  if (!db.acrescimoMesasLiberadoAdmin && mesasExtrasSolicitadas > 0) {
    l.mesasExtras = 0;
    mostrarToast("Acréscimo de mesas extras bloqueado pelo ADM Master. Mesas base salvas.");
  } else {
    l.mesasExtras = mesasExtrasSolicitadas;
    mostrarToast("Dados do quiosque salvos.");
  }

  salvar("config_estabelecimento", { idLoja: db.idEstabelecimento, nome: l.nomeEstabelecimento });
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
  const valorExtra = Math.max(0, parseFloat(document.getElementById("input-valor-mesa-extra-admin").value || "5"));
  const renovacao = document.getElementById("input-data-renovacao").value;
  const permitirAcrescimo = document.getElementById("check-liberar-acrescimo-mesas-admin").checked;

  db.idEstabelecimento = idEstab;
  db.planoAdmin = plano;
  db.statusAssinatura = status;
  db.valorMesaExtraPadrao = valorExtra;
  db.acrescimoMesasLiberadoAdmin = permitirAcrescimo;
  db.dataRenovacao = renovacao;

  const l = loja();
  l.mesasExtras = permitirAcrescimo ? extrasLiberadas : 0;
  l.valorMesaExtra = valorExtra;
  l.acrescimoMesasLiberado = permitirAcrescimo;

  salvar("config_estabelecimento", { idLoja: idEstab, nome: l.nomeEstabelecimento });
  mostrarToast("Assinatura e controle de mesas extras atualizados.");
}

async function criarNovoEstabelecimento() {
  if (!db.adminMasterAutorizado) {
    mostrarToast("Acesso restrito ao ADM Master.");
    return;
  }
  const idEl = document.getElementById("input-novo-estab-id");
  const nomeEl = document.getElementById("input-novo-estab-nome");
  const mesasEl = document.getElementById("input-novo-estab-mesas");

  const id = sanitizarIdLoja(idEl.value);
  const nome = (nomeEl.value || "").trim().slice(0, 100);
  const mesas = Math.max(1, Math.min(200, parseInt(mesasEl.value || "100", 10)));

  if (!id || !nome) {
    mostrarToast("Informe um ID válido e o nome do novo estabelecimento.");
    return;
  }

  const nova = criarLojaPadrao(id, nome);
  nova.qtdMesas = Math.min(MESAS_BASE_PLANO, mesas);
  nova.mesasExtras = Math.max(0, mesas - MESAS_BASE_PLANO);
  db.dadosPorLoja[id] = nova;
  db.idEstabelecimento = id;

  idEl.value = "";
  nomeEl.value = "";
  mesasEl.value = "100";

  salvar("novo_estabelecimento", { idLoja: id, nome });
  await carregarDadosLojaDoSupabase(id);
  mostrarToast(`Estabelecimento "${nome}" criado pelo ADM Master.`);
}

function montarUrlQrMesa(mesa) {
  const url = new URL(window.location.href);
  url.searchParams.set("loja", db.idEstabelecimento);
  url.searchParams.set("mesa", formatarMesa(mesa));
  return url.toString();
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
      <span><strong>${Number(it.qtd)}x</strong> ${escapeHtml(it.nome)} <span class="dica-transparencia">(${escapeHtml(formatarMoeda(it.preco * it.qtd))})</span></span>
      <button type="button" class="btn btn-sm btn-perigo" onclick="removerDoCarrinho(${idx})">Remover</button>
    </div>
  `).join("");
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
      <span class="dica-transparencia">Sem carência de 6 meses • Tolerância de ${TOLERANCIA_ASSINATURA_DIAS} dias</span>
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
  const avaliacao = avaliarAssinatura(db.statusAssinatura, db.dataRenovacao);
  const bloqueado = !avaliacao.permitida;

  aplicarVisibilidadeAdminDOM(Boolean(db.adminMasterAutorizado));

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
  document.getElementById("label-mesa-quiosque").textContent = mesaAtual;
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
  document.getElementById("visao-quiosque").className = modo === "quiosque" ? "painel-ativo" : "painel-oculto";
  document.getElementById("visao-admin-geral").className =
    modo === "admin" && db.adminMasterAutorizado ? "painel-ativo" : "painel-oculto oculto-adm";
  document.getElementById("btn-alternar-modo").textContent = modo === "cliente" ? "Painel do Quiosque" : "Voltar ao Cardápio";

  const cats = ["Todas", ...l.categorias];
  document.getElementById("barra-categorias").innerHTML = cats.map((c) => `
    <button type="button" class="chip-cat ${db.categoriaAtiva === c ? "ativo" : ""}" data-cat-chip="${escapeHtml(c)}">${escapeHtml(c)}</button>
  `).join("");

  document.querySelectorAll("[data-cat-chip]").forEach((btn) => {
    btn.addEventListener("click", () => {
      db.categoriaAtiva = btn.getAttribute("data-cat-chip") || "Todas";
      salvarLocal();
      renderTudo();
    });
  });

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
              <div class="item-cat">${escapeHtml(it.categoria)}</div>
            </div>
            <div class="item-preco">${escapeHtml(formatarMoeda(it.preco))}</div>
          </div>
        </div>
        <button type="button" class="btn btn-principal btn-sm btn-cheio" onclick="adicionarAoCarrinho('${escapeHtml(it.id)}')">Adicionar ao Pedido</button>
      </div>
    `;
  }).join("");

  document.getElementById("lista-cardapio-admin").innerHTML = l.cardapio.map((it) => `
    <div class="linha-lista">
      <span><strong>${escapeHtml(it.nome)}</strong> <span class="dica-transparencia">(${escapeHtml(it.categoria)})</span></span>
      <strong>${escapeHtml(formatarMoeda(it.preco))}</strong>
    </div>
  `).join("");

  document.getElementById("select-item-lancamento").innerHTML = l.cardapio
    .map((it) => `<option value="${escapeHtml(it.id)}">${escapeHtml(it.nome)} — ${escapeHtml(formatarMoeda(it.preco))}</option>`)
    .join("");

  const buscaMesa = (document.getElementById("input-busca-mesa-mapa").value || "").trim().replace(/\D+/g, "");
  const seletorMesa = document.getElementById("seletor-mesa");
  const selectLivre = document.getElementById("select-mesa-cliente-livre");
  seletorMesa.innerHTML = "";
  selectLivre.innerHTML = "";

  const agora = Date.now();
  let htmlMapa = "";
  for (let i = 1; i <= totalMesas; i++) {
    const nomeMesa = `Mesa ${String(i).padStart(2, "0")}`;
    const opt = `<option value="${nomeMesa}" ${nomeMesa === mesaAtual ? "selected" : ""}>${nomeMesa}</option>`;
    seletorMesa.insertAdjacentHTML("beforeend", opt);
    selectLivre.insertAdjacentHTML("beforeend", opt);

    if (buscaMesa && !String(i).includes(buscaMesa) && !nomeMesa.toLowerCase().includes(buscaMesa.toLowerCase())) {
      continue;
    }

    const itensMesa = (l.comandas[nomeMesa] || []).filter((x) => x.status !== "cancelado");
    const ultimaRef = l.ultimaAtividadeMesa[nomeMesa] || (itensMesa[0]?.criadoEm) || agora;
    const minsSemConsumo = Math.floor((agora - ultimaRef) / 60000);

    let corClasse = "mesa-cor-verde";
    let statusTxt = "Vaga";
    let tempoTxt = i > Number(l.qtdMesas || MESAS_BASE_PLANO) ? "Extra" : "Livre";

    if (itensMesa.length > 0) {
      if (minsSemConsumo >= 60) {
        corClasse = "mesa-cor-vermelho";
        statusTxt = "Alerta 1h+";
        tempoTxt = `${minsSemConsumo}m`;
      } else if (minsSemConsumo <= 30) {
        corClasse = "mesa-cor-amarelo";
        statusTxt = "Recente";
        tempoTxt = `${Math.max(1, minsSemConsumo)}m`;
      } else {
        corClasse = "mesa-cor-laranja";
        statusTxt = "Ativa";
        tempoTxt = `${minsSemConsumo}m`;
      }
    }

    htmlMapa += `
      <button type="button" class="card-mesa-mapa ${corClasse} ${nomeMesa === mesaAtual ? "selecionada" : ""}" onclick="definirMesa('${nomeMesa}')">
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
            <button type="button" class="btn btn-sm" onclick="alternarCancelamentoItem('${mesaAtual}', ${idx})">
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

  document.getElementById("resumo-mesa-selecionada").innerHTML = `
    <span><strong>${escapeHtml(mesaAtual)}</strong> • Capacidade ativa: <strong>${totalMesas} mesas</strong> (${Number(l.qtdMesas || MESAS_BASE_PLANO)} base + ${Math.max(0, totalMesas - Number(l.qtdMesas || MESAS_BASE_PLANO))} extra)</span>
    <span>Cobrança extra mensal: <strong>${escapeHtml(formatarMoeda(cobrancaExtra))}</strong></span>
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
    ? l.funcionarios.map((f) => `
        <div class="linha-lista">
          <span><strong>${escapeHtml(f.nome)}</strong> <span class="dica-transparencia">(${escapeHtml(f.cargo)}${f.codigo ? " • " + escapeHtml(f.codigo) : ""})</span></span>
          <button type="button" class="btn btn-sm btn-perigo" onclick="removerFuncionario('${escapeHtml(f.id)}')">Remover</button>
        </div>
      `).join("")
    : `<p class="dica-transparencia" style="margin:0;">Nenhum funcionário cadastrado.</p>`;

  const linkQr = montarUrlQrMesa(mesaAtual);
  document.getElementById("texto-link-qr").textContent = linkQr;
  document.getElementById("img-qr-code-mesa").src =
    `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(linkQr)}`;

  let gradeQrHtml = "";
  for (let i = 1; i <= Math.min(totalMesas, 40); i++) {
    const mLabel = `Mesa ${String(i).padStart(2, "0")}`;
    gradeQrHtml += `
      <div class="linha-lista" style="padding: 8px 10px;">
        <span><strong>${mLabel}</strong></span>
        <button type="button" class="btn btn-sm" onclick="definirMesa('${mLabel}')">Selecionar</button>
      </div>
    `;
  }
  document.getElementById("grade-qr-mesas").innerHTML = gradeQrHtml;

  document.getElementById("input-nome-quiosque").value = l.nomeEstabelecimento;
  document.getElementById("input-subtitulo-quiosque").value = l.subtitulo;
  document.getElementById("input-qtd-mesas").value = l.qtdMesas;
  document.getElementById("input-mesas-extras-quiosque").value = l.mesasExtras;
  document.getElementById("textarea-rascunho-quiosque").value = l.rascunhoQuiosque || "";
  document.getElementById("info-controle-mesas-quiosque").textContent = db.acrescimoMesasLiberadoAdmin
    ? `Acréscimo liberado pelo ADM Master: ${l.mesasExtras} mesa(s) extra(s) a ${formatarMoeda(l.valorMesaExtra)}/mesa (${formatarMoeda(cobrancaExtra)}/mês). Sem carência de 6 meses • Tolerância: ${TOLERANCIA_ASSINATURA_DIAS} dias.`
    : "Acréscimo de mesas extras atualmente bloqueado pelo ADM Master.";

  const somTxt = `Som: ${l.somAlertaAtivo !== false ? "Ligado" : "Desligado"}`;
  document.getElementById("btn-toggle-som-alerta").textContent = somTxt;
  document.getElementById("btn-som-quiosque-painel").textContent = somTxt;
  document.querySelectorAll(".select-intensidade-som").forEach((sel) => {
    sel.value = l.intensidadeSom || "normal";
  });

  const selEstab = document.getElementById("select-estabelecimento-admin");
  selEstab.innerHTML = Object.keys(db.dadosPorLoja).map((idKey) => `
    <option value="${escapeHtml(idKey)}" ${idKey === db.idEstabelecimento ? "selected" : ""}>
      ${escapeHtml(db.dadosPorLoja[idKey].nomeEstabelecimento)} (${escapeHtml(idKey)})
    </option>
  `).join("");
  document.getElementById("select-plano-admin").value = db.planoAdmin;
  document.getElementById("select-status-assinatura").value = db.statusAssinatura;
  document.getElementById("input-mesas-extras-admin").value = l.mesasExtras;
  document.getElementById("input-valor-mesa-extra-admin").value = l.valorMesaExtra;
  document.getElementById("input-data-renovacao").value = db.dataRenovacao || "";
  document.getElementById("check-liberar-acrescimo-mesas-admin").checked = db.acrescimoMesasLiberadoAdmin;

  document.getElementById("resumo-cobranca-mesas-admin").innerHTML = `
    <span>Controle de Capacidade — ${escapeHtml(l.nomeEstabelecimento)}</span>
    <strong>${totalMesas} mesas ativas (${Number(l.qtdMesas || MESAS_BASE_PLANO)} base + ${Math.max(0, totalMesas - Number(l.qtdMesas || MESAS_BASE_PLANO))} extra) • Cobrança extra: ${escapeHtml(formatarMoeda(cobrancaExtra))} • Tolerância: ${TOLERANCIA_ASSINATURA_DIAS}d (sem carência de 6m)</strong>
  `;

  renderCarrinhoCliente();
  renderApresentacaoVendas();
}

function bloquearSessaoPorInatividade() {
  if (db.modoPainel === "cliente") return;
  db.modoPainel = "cliente";
  renderTudo();
  mostrarToast("Painel recolhido por inatividade.");
}

function resetarInatividade() {
  clearTimeout(timerInatividade);
  timerInatividade = setTimeout(bloquearSessaoPorInatividade, TEMPO_BLOQUEIO_INATIVIDADE_MS);
}

document.getElementById("btn-alternar-modo").addEventListener("click", () => {
  if (db.modoPainel === "cliente") selecionarModoPainel("quiosque");
  else selecionarModoPainel("cliente");
});

document.getElementById("btn-voltar-cliente").addEventListener("click", () => selecionarModoPainel("cliente"));
document.getElementById("btn-admin-topo").addEventListener("click", () => selecionarModoPainel("admin"));
document.getElementById("btn-sair-admin-geral").addEventListener("click", () => selecionarModoPainel("quiosque"));
document.getElementById("btn-bloquear-sessao-quiosque").addEventListener("click", () => selecionarModoPainel("cliente"));
document.getElementById("btn-sair-sessao-supabase").addEventListener("click", encerrarSessaoOperador);

document.getElementById("btn-cancelar-login").addEventListener("click", fecharModalLogin);
document.getElementById("btn-confirmar-login").addEventListener("click", realizarLoginOperador);

document.getElementById("seletor-mesa").addEventListener("change", (e) => definirMesa(e.target.value));
document.getElementById("input-mesa-manual").addEventListener("change", (e) => {
  if (e.target.value) definirMesa(e.target.value);
});
document.getElementById("input-busca-mesa-mapa").addEventListener("input", renderTudo);
document.getElementById("input-qtd-pessoas-conta").addEventListener("input", renderTudo);

document.getElementById("btn-confirmar-mesa-cliente").addEventListener("click", () => {
  definirMesa(document.getElementById("select-mesa-cliente-livre").value);
  mostrarToast(`Mesa confirmada: ${db.mesaAtiva}`);
});

document.getElementById("btn-enviar-pedido-qr").addEventListener("click", enviarPedidoCliente);
document.getElementById("btn-lancar-item-comanda").addEventListener("click", lancarItemManualComanda);
document.getElementById("btn-fechar-comanda-mesa").addEventListener("click", fecharComandaMesa);
document.getElementById("btn-registrar-despesa").addEventListener("click", registrarDespesa);
document.getElementById("btn-encerrar-expediente").addEventListener("click", encerrarExpediente);
document.getElementById("btn-adicionar-categoria").addEventListener("click", adicionarCategoria);
document.getElementById("btn-salvar-item-cardapio").addEventListener("click", salvarItemCardapio);
document.getElementById("btn-adicionar-funcionario").addEventListener("click", adicionarFuncionario);
document.getElementById("btn-salvar-config-quiosque").addEventListener("click", salvarDadosQuiosque);
document.getElementById("btn-salvar-assinatura").addEventListener("click", salvarAssinaturaAdmin);
document.getElementById("btn-criar-estabelecimento").addEventListener("click", criarNovoEstabelecimento);

document.getElementById("select-estabelecimento-admin").addEventListener("change", async (e) => {
  db.idEstabelecimento = sanitizarIdLoja(e.target.value) || db.idEstabelecimento;
  salvar();
  await carregarDadosLojaDoSupabase(db.idEstabelecimento);
});

document.getElementById("input-foto-item-cardapio").addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  if (!TIPOS_FOTO_PERMITIDOS.includes(file.type)) {
    e.target.value = "";
    mostrarToast("Formato inválido. Use JPG, PNG ou WebP.");
    return;
  }
  if (file.size > MAX_TAMANHO_FOTO_BYTES) {
    e.target.value = "";
    mostrarToast("Imagem muito grande. Limite de 1,5 MB.");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const resultado = String(reader.result || "");
    if (/^data:image\/(jpeg|png|webp);base64,/i.test(resultado)) {
      fotoItemRascunho = resultado;
      document.getElementById("preview-foto-item-box").innerHTML = `<img src="${fotoItemRascunho}" alt="Prévia do item" />`;
    }
  };
  reader.readAsDataURL(file);
});

document.getElementById("btn-limpar-foto-item").addEventListener("click", () => {
  fotoItemRascunho = "";
  document.getElementById("input-foto-item-cardapio").value = "";
  document.getElementById("preview-foto-item-box").innerHTML = "<span>Sem foto selecionada</span>";
});

document.getElementById("btn-salvar-rascunho-quiosque").addEventListener("click", () => {
  loja().rascunhoQuiosque = (document.getElementById("textarea-rascunho-quiosque").value || "").slice(0, 4000);
  salvar();
  mostrarToast("Rascunho salvo.");
});

document.getElementById("btn-limpar-rascunho-quiosque").addEventListener("click", () => {
  loja().rascunhoQuiosque = "";
  salvar();
  mostrarToast("Rascunho limpo.");
});

function alternarSomAlerta() {
  const l = loja();
  l.somAlertaAtivo = l.somAlertaAtivo === false ? true : false;
  salvar();
  if (l.somAlertaAtivo) tocarAlertaSonoro(l.intensidadeSom || "normal");
}

document.getElementById("btn-toggle-som-alerta").addEventListener("click", alternarSomAlerta);
document.getElementById("btn-som-quiosque-painel").addEventListener("click", alternarSomAlerta);
document.getElementById("btn-limpar-alerta-pedido").addEventListener("click", () => {
  document.getElementById("banner-novo-pedido-quiosque").classList.add("painel-oculto");
});

document.querySelectorAll(".select-intensidade-som").forEach((sel) => {
  sel.addEventListener("change", (e) => {
    loja().intensidadeSom = e.target.value;
    salvar();
    tocarAlertaSonoro(e.target.value);
  });
});

document.getElementById("btn-copiar-link-qr").addEventListener("click", () => {
  const link = montarUrlQrMesa(db.mesaAtiva);
  navigator.clipboard?.writeText(link).catch(() => {});
  mostrarToast("Link da mesa copiado.");
});

document.getElementById("btn-baixar-qr-mesa").addEventListener("click", () => {
  const imgSrc = document.getElementById("img-qr-code-mesa").src;
  const a = document.createElement("a");
  a.href = imgSrc;
  a.download = `qr-${db.idEstabelecimento}-${db.mesaAtiva.toLowerCase().replace(/\s+/g, "-")}.png`;
  a.click();
});

document.getElementById("btn-slide-anterior").addEventListener("click", () => {
  db.slideAtual = (Number(db.slideAtual || 0) - 1 + SLIDES_APRESENTACAO.length) % SLIDES_APRESENTACAO.length;
  salvarLocal();
  renderApresentacaoVendas();
});

document.getElementById("btn-slide-proximo").addEventListener("click", () => {
  db.slideAtual = (Number(db.slideAtual || 0) + 1) % SLIDES_APRESENTACAO.length;
  salvarLocal();
  renderApresentacaoVendas();
});

document.getElementById("btn-auto-apresentacao").addEventListener("click", (e) => {
  db.autoApresentacao = !db.autoApresentacao;
  e.target.textContent = `Auto-Apresentar: ${db.autoApresentacao ? "Ligado" : "Desligado"}`;
  clearInterval(timerAutoSlide);
  if (db.autoApresentacao) {
    timerAutoSlide = setInterval(() => {
      db.slideAtual = (Number(db.slideAtual || 0) + 1) % SLIDES_APRESENTACAO.length;
      renderApresentacaoVendas();
    }, 5000);
  }
});

document.getElementById("btn-copiar-roteiro-vendas").addEventListener("click", () => {
  const roteiro = SLIDES_APRESENTACAO
    .map((s) => `${s.etapa} - ${s.titulo}\nFoco: ${s.foco}\n- ${s.pontos.join("\n- ")}\nNarração: ${s.narracao}`)
    .join("\n\n");
  navigator.clipboard?.writeText(roteiro).catch(() => {});
  mostrarToast("Roteiro de apresentação copiado.");
});

let deferredPromptPwa = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPromptPwa = e;
});
document.getElementById("btn-instalar-app").addEventListener("click", async () => {
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  if (isStandalone) {
    mostrarToast("O aplicativo já está instalado neste dispositivo.");
    return;
  }
  if (deferredPromptPwa) {
    deferredPromptPwa.prompt();
    await deferredPromptPwa.userChoice.catch(() => null);
    deferredPromptPwa = null;
  } else {
    mostrarToast("No navegador: use o menu do aparelho em 'Instalar aplicativo' ou 'Adicionar à tela inicial'.");
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && db.modoPainel !== "cliente") {
    db.modoPainel = "cliente";
    renderTudo();
  }
});

["click", "keydown", "touchstart"].forEach((ev) => {
  document.addEventListener(ev, resetarInatividade, { passive: true });
});

window.addEventListener("online", processarFilaSincronizacao);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

sb?.auth?.onAuthStateChange(async () => {
  await verificarSessaoEAdminMaster();
});

(function lerParametrosUrl() {
  const params = new URLSearchParams(window.location.search);
  const lojaParam = sanitizarIdLoja(params.get("loja"));
  const mesaParam = params.get("mesa");
  if (lojaParam) {
    db.idEstabelecimento = lojaParam;
  }
  if (mesaParam) {
    db.mesaAtiva = formatarMesa(mesaParam);
    db.modoPainel = "cliente";
  } else if (!lojaParam) {
    document.getElementById("box-escolha-mesa-sem-qr")?.classList.remove("painel-oculto");
  }
})();

aplicarVisibilidadeAdminDOM(false);
renderTudo();
resetarInatividade();
verificarSessaoEAdminMaster().then(() => {
  if (sb && navigator.onLine) {
    carregarDadosLojaDoSupabase(db.idEstabelecimento).then(() => processarFilaSincronizacao());
  } else {
    atualizarStatusNuvem("Offline / Cache local");
  }
});

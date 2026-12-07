import {
  sb,
  SUPER_ADMIN_ID,
  SUPER_ADMIN_EMAIL,
  TOLERANCIA_ASSINATURA_DIAS,
  CARENCIA_MINIMA_MESES,
  COMISSAO_PADRAO_PCT,
  PIN_DONO_PADRAO,
  MINUTOS_AVISO_MESA_PADRAO,
  MINUTOS_CRITICO_MESA_PADRAO,
  PRELISTA_INSUMOS_QUIOSQUE,
  sanitizarLojaId,
  formatarDataISO,
  adicionarMesesISO,
  avaliarAssinatura,
  classificarStatusMesaPorTempo,
  verificarAcessoAdminSupabase,
  aplicarVisibilidadeAdminDOM,
  ehFuncaoCaixa,
  autenticarColaborador,
  verificarAlertaInsumos,
  aplicarBaixaInsumosPorVenda,
  estornarInsumoPorCancelamento,
  calcularTotaisComanda,
  sincronizarEventoSupabase,
  carregarLojaSupabase,
  listarEstabelecimentosSupabase
} from "./js/comanda.js";

const STORAGE_KEY = "quiosque_pwa_cache_v17";
const LOJA_PADRAO_ID = "quiosque-beira-mar";

const SLIDES_VITRINE = [
  {
    titulo: "1. Pedido na Mesa via QR Code sem Instalar App",
    texto: "O cliente escaneia o QR Code da mesa, monta o pedido pelo navegador e acompanha a comanda compartilhada em tempo real."
  },
  {
    titulo: "2. Comanda Compartilhada, Cancelamento Seguro e Divisão",
    texto: "Soma subtotal, taxa de serviço configurável e divisão por pessoa; apenas operador autorizado do quiosque cancela ou reativa itens."
  },
  {
    titulo: "3. Painel da Cozinha com Alerta Sonoro Configurável",
    texto: "Pedidos que vão para a cozinha aparecem na fila em tempo real com alerta sonoro ajustável (Normal, Alto ou Máximo)."
  },
  {
    titulo: "4. Multi-Quiosque, Assinaturas e Controle de Estoque",
    texto: "Isolamento por loja_id no Supabase, tolerância automática de 5 dias, baixa/estorno de insumos e fechamento de expediente."
  }
];

function lerParametrosUrl() {
  const params = new URLSearchParams(window.location.search);
  const lojaParam = params.get("loja") || params.get("loja_id");
  const mesaParam = params.get("mesa");
  const modoParam = params.get("modo") || params.get("painel");
  return {
    lojaId: lojaParam ? sanitizarLojaId(lojaParam) : null,
    mesaNum: mesaParam ? Math.max(1, parseInt(mesaParam, 10) || 1) : null,
    modo: modoParam ? String(modoParam).trim().toLowerCase() : null
  };
}

function criarLojaPadrao(idLoja = LOJA_PADRAO_ID, nomeCustom = "", subtituloCustom = "") {
  const idLimpo = sanitizarLojaId(idLoja);
  const nomeFormatado =
    String(nomeCustom || "").trim() ||
    idLimpo
      .split("-")
      .filter(Boolean)
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
      .join(" ");

  return {
    id: idLimpo,
    nomeEstabelecimento: nomeFormatado || "Quiosque Praia",
    subtitulo: String(subtituloCustom || "").trim() || "Cardápio digital e comanda compartilhada da mesa",
    qtdMesas: 20,
    mesasExtras: 0,
    valorMesaExtra: 2.5,
    acrescimoMesasLiberado: true,
    comissaoPct: COMISSAO_PADRAO_PCT,
    comissaoAtiva: true,
    minutosAvisoMesa: MINUTOS_AVISO_MESA_PADRAO,
    minutosCriticoMesa: MINUTOS_CRITICO_MESA_PADRAO,
    cardapio: [
      { id: `${idLimpo}-1`, nome: "Porção de Batata Frita", categoria: "Porções", preco: 34.0, ativo: true, fotoUrl: "", insumoId: "", baixaPorVenda: 0 },
      { id: `${idLimpo}-2`, nome: "Isca de Peixe", categoria: "Porções", preco: 52.0, ativo: true, fotoUrl: "", insumoId: "", baixaPorVenda: 0 },
      { id: `${idLimpo}-3`, nome: "Cerveja Long Neck", categoria: "Bebidas", preco: 12.0, ativo: true, fotoUrl: "", insumoId: "", baixaPorVenda: 0 },
      { id: `${idLimpo}-4`, nome: "Água de Coco Gelada", categoria: "Bebidas", preco: 10.0, ativo: true, fotoUrl: "", insumoId: "", baixaPorVenda: 0 }
    ],
    comandas: {},
    ultimoPedidoPorMesa: {},
    comandasFechadas: [],
    despesas: [],
    fechamentosExpediente: [],
    funcionarios: [
      { id: `${idLimpo}-func-1`, nome: "Dono / Caixa", funcao: "Caixa", pin: PIN_DONO_PADRAO, comissaoPct: COMISSAO_PADRAO_PCT, ativo: true }
    ],
    insumos: []
  };
}

function criarEstadoInicial() {
  const urlCfg = lerParametrosUrl();
  const lojaInicial = urlCfg.lojaId || LOJA_PADRAO_ID;
  const hojeISO = formatarDataISO(new Date());
  const renovacaoPadrao = adicionarMesesISO(hojeISO, 1);

  return {
    idEstabelecimento: lojaInicial,
    mesaSelecionada: urlCfg.mesaNum || 1,
    categoriaAtiva: "Todos",
    modoPainel: urlCfg.modo === "cozinha" ? "cozinha" : urlCfg.modo === "operador" ? "operador" : "cliente",
    somAtivo: true,
    intensidadeSom: "normal",
    usuarioAutenticadoId: null,
    usuarioAutenticadoEmail: "",
    isSuperAdmin: false,
    lojasPermitidas: [],
    planoAdmin: "Profissional (100 mesas + extras)",
    statusAssinatura: "ativo",
    dataRenovacao: renovacaoPadrao,
    mesasExtras: 0,
    valorMesaExtra: 2.5,
    acrescimoMesasLiberado: true,
    slideVitrineIdx: 0,
    rascunhoQuiosque: "",
    catalogoLojas: [
      { id: LOJA_PADRAO_ID, nome: "Quiosque Praia", plano: "Profissional (100 mesas + extras)", status_assinatura: "ativo" }
    ],
    dadosPorLoja: {
      [lojaInicial]: criarLojaPadrao(lojaInicial)
    },
    filaEventos: [],
    alertaNovoPedidoAtivo: false,
    textoAlertaPedido: ""
  };
}

function carregarEstadoLocal() {
  const base = criarEstadoInicial();
  const urlCfg = lerParametrosUrl();

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        Object.assign(base, {
          mesaSelecionada: urlCfg.mesaNum || Number(parsed.mesaSelecionada) || 1,
          categoriaAtiva: parsed.categoriaAtiva || "Todos",
          somAtivo: parsed.somAtivo !== false,
          intensidadeSom: ["normal", "alto", "maximo"].includes(parsed.intensidadeSom) ? parsed.intensidadeSom : "normal",
          planoAdmin: parsed.planoAdmin || base.planoAdmin,
          statusAssinatura: parsed.statusAssinatura || base.statusAssinatura,
          dataRenovacao: parsed.dataRenovacao || base.dataRenovacao,
          mesasExtras: Number(parsed.mesasExtras || 0),
          valorMesaExtra: Number(parsed.valorMesaExtra ?? 2.5),
          acrescimoMesasLiberado: parsed.acrescimoMesasLiberado !== false,
          slideVitrineIdx: Number(parsed.slideVitrineIdx || 0),
          rascunhoQuiosque: String(parsed.rascunhoQuiosque || ""),
          filaEventos: Array.isArray(parsed.filaEventos) ? parsed.filaEventos : [],
          alertaNovoPedidoAtivo: Boolean(parsed.alertaNovoPedidoAtivo),
          textoAlertaPedido: String(parsed.textoAlertaPedido || "")
        });

        if (parsed.dadosPorLoja && typeof parsed.dadosPorLoja === "object") {
          Object.entries(parsed.dadosPorLoja).forEach(([k, val]) => {
            const idK = sanitizarLojaId(k);
            if (val && typeof val === "object") {
              base.dadosPorLoja[idK] = {
                ...criarLojaPadrao(idK),
                ...val,
                id: idK
              };
            }
          });
        }

        if (Array.isArray(parsed.catalogoLojas) && parsed.catalogoLojas.length) {
          base.catalogoLojas = parsed.catalogoLojas;
        }
      }
    }
  } catch {
    // Mantém estado padrão seguro
  }

  const lojaAlvo = urlCfg.lojaId || base.idEstabelecimento || LOJA_PADRAO_ID;
  base.idEstabelecimento = sanitizarLojaId(lojaAlvo);
  if (!base.dadosPorLoja[base.idEstabelecimento]) {
    base.dadosPorLoja[base.idEstabelecimento] = criarLojaPadrao(base.idEstabelecimento);
  }
  if (urlCfg.modo === "cozinha") {
    base.modoPainel = "cozinha";
  } else if (urlCfg.modo === "cliente") {
    base.modoPainel = "cliente";
  } else {
    base.modoPainel = "cliente";
  }

  return base;
}

let db = carregarEstadoLocal();
let fotoRascunhoBase64 = "";
let toastTimer = null;
let audioCtxGlobal = null;
let assinaturasRealtime = [];

function salvarEstadoLocal() {
  try {
    const copiaSegura = {
      idEstabelecimento: db.idEstabelecimento,
      mesaSelecionada: db.mesaSelecionada,
      categoriaAtiva: db.categoriaAtiva,
      somAtivo: db.somAtivo,
      intensidadeSom: db.intensidadeSom,
      planoAdmin: db.planoAdmin,
      statusAssinatura: db.statusAssinatura,
      dataRenovacao: db.dataRenovacao,
      mesasExtras: db.mesasExtras,
      valorMesaExtra: db.valorMesaExtra,
      acrescimoMesasLiberado: db.acrescimoMesasLiberado,
      slideVitrineIdx: db.slideVitrineIdx,
      rascunhoQuiosque: db.rascunhoQuiosque,
      catalogoLojas: db.catalogoLojas,
      dadosPorLoja: db.dadosPorLoja,
      filaEventos: db.filaEventos,
      alertaNovoPedidoAtivo: db.alertaNovoPedidoAtivo,
      textoAlertaPedido: db.textoAlertaPedido
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(copiaSegura));
  } catch {
    // Ignora falha de cota de armazenamento
  }
}

function obterLojaAtual() {
  const idLimpo = sanitizarLojaId(db.idEstabelecimento);
  if (!db.dadosPorLoja[idLimpo]) {
    db.dadosPorLoja[idLimpo] = criarLojaPadrao(idLimpo);
  }
  return db.dadosPorLoja[idLimpo];
}

function usuarioTemAcessoLoja(lojaId) {
  if (!db.usuarioAutenticadoId) return false;
  if (db.isSuperAdmin) return true;
  const limpo = sanitizarLojaId(lojaId);
  return Array.isArray(db.lojasPermitidas) && db.lojasPermitidas.includes(limpo);
}

function podeOperarQuiosque() {
  return Boolean(db.usuarioAutenticadoId) && usuarioTemAcessoLoja(db.idEstabelecimento);
}

function mostrarToast(mensagem) {
  const el = document.getElementById("aviso-toast");
  if (!el) return;
  el.textContent = mensagem;
  el.classList.add("visivel");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove("visivel");
  }, 3200);
}

function formatarMoeda(valor) {
  const num = Number(valor || 0);
  return num.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatarMesaRotulo(num) {
  const n = Math.max(1, Number(num || 1));
  return `Mesa ${String(n).padStart(2, "0")}`;
}

async function garantirAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtxGlobal) {
    audioCtxGlobal = new AudioCtx();
  }
  if (audioCtxGlobal.state === "suspended") {
    try {
      await audioCtxGlobal.resume();
    } catch {
      return null;
    }
  }
  return audioCtxGlobal;
}

async function tocarAlertaSonoro(tipo = "pedido") {
  if (!db.somAtivo) return;
  const ctx = await garantirAudioContext();
  if (!ctx) return;

  const ganhoBase =
    db.intensidadeSom === "maximo" ? 0.42 : db.intensidadeSom === "alto" ? 0.24 : 0.12;
  const repeticoes = tipo === "confirmacao" ? 1 : db.intensidadeSom === "maximo" ? 3 : db.intensidadeSom === "alto" ? 2 : 1;
  const freqs = tipo === "confirmacao" ? [660, 880] : [784, 1046];
  const agora = ctx.currentTime;

  for (let r = 0; r < repeticoes; r++) {
    const offsetRep = r * 0.36;
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, agora + offsetRep + idx * 0.11);

      gain.gain.setValueAtTime(0.0001, agora + offsetRep + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(ganhoBase, agora + offsetRep + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, agora + offsetRep + idx * 0.11 + 0.14);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(agora + offsetRep + idx * 0.11);
      osc.stop(agora + offsetRep + idx * 0.11 + 0.16);
    });
  }
}

function atualizarStatusNuvem(texto, online = true) {
  const el = document.getElementById("status-nuvem");
  if (!el) return;
  el.textContent = texto;
  el.style.borderColor = online ? "#86efac" : "#f5b5b5";
  el.style.color = online ? "#166534" : "#991b1b";
}

function atualizarBotoesSom() {
  const rotulo = db.somAtivo ? `Som: Ligado (${db.intensidadeSom})` : "Som: Desligado";
  ["btn-alternar-som", "btn-painel-som", "btn-cozinha-som"].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.textContent = rotulo;
  });
  const sel = document.getElementById("select-intensidade-som");
  if (sel && sel.value !== db.intensidadeSom) {
    sel.value = db.intensidadeSom;
  }
}

function atualizarEstadoSessaoUI() {
  const selSessao = document.getElementById("status-sessao");
  const btnLogin = document.getElementById("btn-abrir-login");
  const btnSair = document.getElementById("btn-sair-sessao");

  const logado = Boolean(db.usuarioAutenticadoId);
  if (selSessao) {
    if (!logado) {
      selSessao.textContent = "Visitante da mesa";
      selSessao.classList.remove("autenticado");
    } else if (db.isSuperAdmin) {
      selSessao.textContent = `ADM Master (${db.usuarioAutenticadoEmail || "Sessão ativa"})`;
      selSessao.classList.add("autenticado");
    } else if (podeOperarQuiosque()) {
      selSessao.textContent = `Operador (${db.idEstabelecimento})`;
      selSessao.classList.add("autenticado");
    } else {
      selSessao.textContent = "Autenticado (sem vínculo nesta loja)";
      selSessao.classList.remove("autenticado");
    }
  }

  if (btnLogin) btnLogin.classList.toggle("painel-oculto", logado);
  if (btnSair) btnSair.classList.toggle("painel-oculto", !logado);

  aplicarVisibilidadeAdminDOM(Boolean(db.isSuperAdmin));

  const painelQuiosque = document.getElementById("painel-quiosque");
  const secaoMapa = document.getElementById("secao-mapa-mesas");
  const secaoFin = document.getElementById("secao-financeiro");
  const blocoFechadas = document.getElementById("bloco-comandas-fechadas");
  const btnFecharComanda = document.getElementById("btn-fechar-comanda");
  const painelAdmin = document.getElementById("painel-admin-master");

  const opAutorizado = podeOperarQuiosque();
  if (painelQuiosque) painelQuiosque.classList.toggle("painel-oculto", !opAutorizado);
  if (secaoMapa) secaoMapa.classList.toggle("painel-oculto", !opAutorizado);
  if (secaoFin) secaoFin.classList.toggle("painel-oculto", !opAutorizado);
  if (blocoFechadas) blocoFechadas.classList.toggle("painel-oculto", !opAutorizado);
  if (btnFecharComanda) btnFecharComanda.classList.toggle("painel-oculto", !opAutorizado);
  if (painelAdmin) painelAdmin.classList.toggle("painel-oculto", !db.isSuperAdmin);
}

function atualizarBannersAssinatura() {
  const loja = obterLojaAtual();
  const aval = avaliarAssinatura(db.statusAssinatura, db.dataRenovacao);
  const elBloq = document.getElementById("banner-bloqueio-assinatura");
  const elTol = document.getElementById("banner-tolerancia-assinatura");

  if (elBloq) {
    if (!aval.permitida) {
      elBloq.textContent = `${loja.nomeEstabelecimento}: ${aval.mensagem}`;
      elBloq.classList.remove("painel-oculto");
    } else {
      elBloq.classList.add("painel-oculto");
    }
  }

  if (elTol) {
    if (aval.permitida && aval.emTolerancia) {
      elTol.textContent = `${loja.nomeEstabelecimento}: ${aval.mensagem}`;
      elTol.classList.remove("painel-oculto");
    } else {
      elTol.classList.add("painel-oculto");
    }
  }
}

function atualizarAlertaNovoPedidoUI() {
  const banner = document.getElementById("banner-novo-pedido-quiosque");
  const txt = document.getElementById("texto-novo-pedido-quiosque");
  if (!banner || !txt) return;

  if (podeOperarQuiosque() && db.alertaNovoPedidoAtivo) {
    txt.textContent = db.textoAlertaPedido || "Novo pedido recebido na mesa!";
    banner.classList.remove("painel-oculto");
  } else {
    banner.classList.add("painel-oculto");
  }
}

function alternarVisaoCozinha(abrirCozinha) {
  if (abrirCozinha && !podeOperarQuiosque()) {
    mostrarToast("Faça login da equipe do quiosque para acessar o painel da cozinha.");
    abrirModalLogin();
    return;
  }
  db.modoPainel = abrirCozinha ? "cozinha" : "operador";
  const visaoCozinha = document.getElementById("visao-cozinha");
  const visaoPrincipal = document.getElementById("visao-principal");
  if (visaoCozinha) visaoCozinha.classList.toggle("painel-oculto", !abrirCozinha);
  if (visaoPrincipal) visaoPrincipal.classList.toggle("painel-oculto", abrirCozinha);
  if (abrirCozinha) {
    renderizarCozinha();
  } else {
    renderizarTudo();
  }
}

function itemVaiParaCozinha(item) {
  if (typeof item?.vai_para_cozinha === "boolean") return item.vai_para_cozinha;
  const cat = String(item?.categoria || item?.categoria_nome || "").toLowerCase();
  const nome = String(item?.nome || item?.item_nome || "").toLowerCase();
  if (cat.includes("bebida") || cat.includes("drink") || cat.includes("suco") || nome.includes("cerveja") || nome.includes("água") || nome.includes("refrigerante")) {
    return false;
  }
  return true;
}

function renderizarCozinha() {
  const loja = obterLojaAtual();
  const listaEl = document.getElementById("lista-pedidos-cozinha");
  const contEl = document.getElementById("cozinha-resumo-contadores");
  if (!listaEl) return;

  const pedidos = [];
  Object.entries(loja.comandas || {}).forEach(([mesaChave, itens]) => {
    (Array.isArray(itens) ? itens : []).forEach((it, idx) => {
      if (it.status === "cancelado") return;
      if (!itemVaiParaCozinha(it)) return;
      const stCoz = it.status_cozinha || it.status_preparo || "pendente";
      if (stCoz === "pronto" && it.ocultarNaCozinha) return;
      pedidos.push({
        mesa: Number(mesaChave) || 1,
        idx,
        nome: it.nome || it.item_nome || "Item",
        categoria: it.categoria || it.categoria_nome || "Cozinha",
        qtd: Number(it.qtd || it.quantidade || 1),
        responsavel: it.responsavel || "Mesa",
        statusCozinha: stCoz
      });
    });
  });

  const naFila = pedidos.filter((p) => p.statusCozinha === "pendente").length;
  const emPreparo = pedidos.filter((p) => p.statusCozinha === "em_preparo").length;
  const prontos = pedidos.filter((p) => p.statusCozinha === "pronto").length;

  if (contEl) {
    contEl.textContent = `Na fila: ${naFila} • Em preparo: ${emPreparo} • Prontos: ${prontos}`;
  }

  if (!pedidos.length) {
    listaEl.innerHTML = `<div class="linha-lista"><span class="dica-transparencia">Nenhum pedido pendente ou em preparo na cozinha.</span></div>`;
    return;
  }

  listaEl.innerHTML = pedidos
    .map((p) => {
      const badge =
        p.statusCozinha === "pronto"
          ? `<span class="selo-pago-hora">Pronto</span>`
          : p.statusCozinha === "em_preparo"
          ? `<span class="selo-cancelado" style="background:#fff4e5;color:#9c4221;border-color:#fbd38d;">Em preparo</span>`
          : `<span class="selo-cancelado" style="background:#e6f4f8;color:#0c3b52;border-color:#9ecbd9;">Na fila</span>`;

      return `
        <div class="linha-lista">
          <div>
            <strong>${formatarMesaRotulo(p.mesa)}</strong> — ${p.qtd}x <strong>${p.nome}</strong>
            <div class="dica-transparencia">${p.categoria} • Origem: ${p.responsavel}</div>
          </div>
          <div class="form-linha">
            ${badge}
            <button type="button" class="btn btn-sm" data-cozinha-mesa="${p.mesa}" data-cozinha-idx="${p.idx}" data-cozinha-status="em_preparo">Em Preparo</button>
            <button type="button" class="btn btn-sm btn-principal" data-cozinha-mesa="${p.mesa}" data-cozinha-idx="${p.idx}" data-cozinha-status="pronto">Pronto</button>
          </div>
        </div>
      `;
    })
    .join("");
}

async function atualizarStatusCozinha(mesa, idx, novoStatus) {
  if (!podeOperarQuiosque()) {
    mostrarToast("Apenas a equipe autorizada pode atualizar a cozinha.");
    return;
  }
  const loja = obterLojaAtual();
  const lista = loja.comandas?.[mesa];
  if (!Array.isArray(lista) || !lista[idx]) return;

  lista[idx] = {
    ...lista[idx],
    status_cozinha: novoStatus,
    status_preparo: novoStatus
  };
  salvarEstadoLocal();
  renderizarCozinha();

  if (lista[idx].id_evento) {
    try {
      await sb
        .from("comandas_itens")
        .update({ status_cozinha: novoStatus, status_preparo: novoStatus })
        .eq("loja_id", loja.id)
        .eq("id_evento", lista[idx].id_evento);
    } catch {
      // Mantém atualização local se offline
    }
  }
}

function renderizarCategorias() {
  const loja = obterLojaAtual();
  const barra = document.getElementById("barra-categorias");
  if (!barra) return;

  const ativos = (loja.cardapio || []).filter((i) => i.ativo !== false);
  const categorias = ["Todos", ...new Set(ativos.map((i) => i.categoria || "Geral"))];
  if (!categorias.includes(db.categoriaAtiva)) {
    db.categoriaAtiva = "Todos";
  }

  barra.innerHTML = categorias
    .map(
      (cat) =>
        `<button type="button" class="chip-cat ${db.categoriaAtiva === cat ? "ativo" : ""}" data-cat="${cat}">${cat}</button>`
    )
    .join("");
}

function renderizarCardapio() {
  const loja = obterLojaAtual();
  const grid = document.getElementById("lista-cardapio");
  if (!grid) return;

  const itens = (loja.cardapio || []).filter((i) => {
    if (i.ativo === false) return false;
    if (db.categoriaAtiva && db.categoriaAtiva !== "Todos") {
      return (i.categoria || "Geral") === db.categoriaAtiva;
    }
    return true;
  });

  if (!itens.length) {
    grid.innerHTML = `<div class="dica-transparencia">Nenhum item disponível nesta categoria.</div>`;
    return;
  }

  grid.innerHTML = itens
    .map((item) => {
      const fotoHtml = item.fotoUrl
        ? `<img src="${item.fotoUrl}" alt="${item.nome}" class="item-foto-thumb" />`
        : "";
      return `
        <article class="item-cardapio">
          <div>
            ${fotoHtml}
            <div class="item-topo">
              <div>
                <div class="item-nome">${item.nome}</div>
                <div class="item-cat">${item.categoria || "Geral"}</div>
              </div>
              <div class="item-preco">${formatarMoeda(item.preco)}</div>
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-principal btn-cheio" data-add-item-id="${item.id}">
            + Adicionar à Mesa
          </button>
        </article>
      `;
    })
    .join("");
}

function totalMesasLoja(loja) {
  const base = Math.max(1, Number(loja.qtdMesas || 20));
  const extras = db.acrescimoMesasLiberado ? Math.max(0, Number(db.mesasExtras || loja.mesasExtras || 0)) : 0;
  return base + extras;
}

function renderizarSeletoresMesa() {
  const loja = obterLojaAtual();
  const total = totalMesasLoja(loja);
  if (db.mesaSelecionada < 1 || db.mesaSelecionada > total) {
    db.mesaSelecionada = 1;
  }

  const selMesa = document.getElementById("select-mesa");
  const selLanc = document.getElementById("select-mesa-lancamento");
  const selItemLanc = document.getElementById("select-item-lancamento");
  const selInsumoItem = document.getElementById("select-insumo-item");
  const seloMesa = document.getElementById("selo-mesa-cliente");

  const opcoesMesas = Array.from({ length: total }, (_, idx) => {
    const num = idx + 1;
    return `<option value="${num}" ${num === db.mesaSelecionada ? "selected" : ""}>${formatarMesaRotulo(num)}</option>`;
  }).join("");

  if (selMesa) selMesa.innerHTML = opcoesMesas;
  if (selLanc) selLanc.innerHTML = opcoesMesas;
  if (seloMesa) seloMesa.textContent = formatarMesaRotulo(db.mesaSelecionada);

  const ativosCardapio = (loja.cardapio || []).filter((i) => i.ativo !== false);
  if (selItemLanc) {
    selItemLanc.innerHTML = ativosCardapio
      .map((i) => `<option value="${i.id}">${i.nome} (${formatarMoeda(i.preco)})</option>`)
      .join("");
  }

  if (selInsumoItem) {
    selInsumoItem.innerHTML =
      `<option value="">Sem vínculo de insumo</option>` +
      (loja.insumos || [])
        .map((ins) => `<option value="${ins.id}">${ins.nome} (${ins.unidade})</option>`)
        .join("");
  }
}

function adicionarItemNaComanda(itemId, qtd = 1, responsavel = "", pagoNaHora = false) {
  const aval = avaliarAssinatura(db.statusAssinatura, db.dataRenovacao);
  if (!aval.permitida) {
    mostrarToast("Atendimento pausado: assinatura do quiosque pendente ou bloqueada.");
    return;
  }

  const loja = obterLojaAtual();
  const itemCard = (loja.cardapio || []).find((i) => String(i.id) === String(itemId));
  if (!itemCard) return;

  const alertaIns = verificarAlertaInsumos(
    [{ itemId: itemCard.id, nome: itemCard.nome, qtd }],
    loja.cardapio,
    loja.insumos
  );
  if (alertaIns.criticos.length && podeOperarQuiosque()) {
    mostrarToast(`Atenção ao estoque: ${alertaIns.criticos[0]}`);
  }

  const mesa = db.mesaSelecionada;
  if (!loja.comandas[mesa]) loja.comandas[mesa] = [];

  const nomeInput = document.getElementById("input-cliente-nome")?.value?.trim();
  const respFinal = responsavel || nomeInput || "Mesa";
  const novoItem = {
    id_evento: `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    itemId: itemCard.id,
    nome: itemCard.nome,
    categoria: itemCard.categoria || "Geral",
    preco: Number(itemCard.preco || 0),
    qtd: Math.max(1, Number(qtd || 1)),
    responsavel: respFinal,
    pagoNaHora: Boolean(pagoNaHora),
    status: "ativo",
    status_cozinha: itemVaiParaCozinha(itemCard) ? "pendente" : "nao_aplica",
    vai_para_cozinha: itemVaiParaCozinha(itemCard),
    hora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
  };

  loja.comandas[mesa].push(novoItem);
  loja.ultimoPedidoPorMesa[mesa] = Date.now();
  loja.insumos = aplicarBaixaInsumosPorVenda(
    [{ itemId: itemCard.id, nome: itemCard.nome, qtd: novoItem.qtd }],
    loja.cardapio,
    loja.insumos
  );

  salvarEstadoLocal();
  renderizarComanda();
  if (podeOperarQuiosque()) {
    renderizarMapaMesas();
    renderizarFinanceiro();
    renderizarInsumos();
  }
  mostrarToast(`${novoItem.qtd}x ${novoItem.nome} adicionado à ${formatarMesaRotulo(mesa)}.`);
}

async function alternarCancelamentoItem(mesa, idx) {
  if (!podeOperarQuiosque()) {
    mostrarToast("Apenas a equipe do quiosque pode cancelar ou reativar itens da comanda.");
    return;
  }

  const loja = obterLojaAtual();
  const lista = loja.comandas?.[mesa];
  if (!Array.isArray(lista) || !lista[idx]) return;

  const atual = lista[idx];
  const vaiCancelar = atual.status !== "cancelado";
  lista[idx] = {
    ...atual,
    status: vaiCancelar ? "cancelado" : "ativo"
  };

  if (vaiCancelar) {
    loja.insumos = estornarInsumoPorCancelamento(atual, loja.cardapio, loja.insumos);
  } else {
    loja.insumos = aplicarBaixaInsumosPorVenda([atual], loja.cardapio, loja.insumos);
  }

  salvarEstadoLocal();
  renderizarComanda();
  renderizarMapaMesas();
  renderizarFinanceiro();
  renderizarInsumos();
  renderizarCozinha();

  if (atual.id_evento) {
    try {
      await sb
        .from("comandas_itens")
        .update({ status: lista[idx].status })
        .eq("loja_id", loja.id)
        .eq("id_evento", atual.id_evento);
    } catch {
      // Mantém alteração local em caso de instabilidade de rede
    }
  }

  mostrarToast(vaiCancelar ? "Item cancelado e insumo estornado." : "Item reativado na comanda.");
}

function renderizarComanda() {
  const loja = obterLojaAtual();
  const listaEl = document.getElementById("lista-itens-comanda");
  const itens = loja.comandas?.[db.mesaSelecionada] || [];
  const operador = podeOperarQuiosque();

  if (listaEl) {
    if (!itens.length) {
      listaEl.innerHTML = `<div class="linha-lista"><span class="dica-transparencia">Nenhum item lançado nesta mesa ainda.</span></div>`;
    } else {
      listaEl.innerHTML = itens
        .map((it, idx) => {
          const cancelado = it.status === "cancelado";
          const totalLinha = Number(it.preco || 0) * Number(it.qtd || 1);
          const seloPago = it.pagoNaHora ? `<span class="selo-pago-hora">Pago na hora</span>` : "";
          const seloCanc = cancelado ? `<span class="selo-cancelado">Cancelado</span>` : "";
          const btnCancelar = operador
            ? `<button type="button" class="btn btn-sm ${cancelado ? "btn-principal" : "btn-perigo"}" data-toggle-cancel="${idx}">${cancelado ? "Reativar" : "Cancelar"}</button>`
            : "";

          return `
            <div class="linha-lista ${cancelado ? "linha-cancelada" : ""}">
              <div>
                <strong class="${cancelado ? "texto-cancelado" : ""}">${it.qtd}x ${it.nome}</strong>
                <div class="dica-transparencia">${it.responsavel || "Mesa"} ${it.hora ? `• ${it.hora}` : ""}</div>
              </div>
              <div class="form-linha">
                ${seloPago}
                ${seloCanc}
                <strong class="${cancelado ? "texto-cancelado" : ""}">${formatarMoeda(totalLinha)}</strong>
                ${btnCancelar}
              </div>
            </div>
          `;
        })
        .join("");
    }
  }

  const totais = calcularTotaisComanda(itens, {
    ativa: loja.comissaoAtiva !== false,
    percentual: loja.comissaoPct ?? COMISSAO_PADRAO_PCT
  });

  const pessoas = Math.max(1, parseInt(document.getElementById("input-qtd-pessoas-divisao")?.value || "1", 10) || 1);
  const porPessoa = totais.totalComComissao / pessoas;

  const elSub = document.getElementById("comanda-subtotal");
  const elPct = document.getElementById("comanda-comissao-pct");
  const elCom = document.getElementById("comanda-comissao");
  const elTot = document.getElementById("comanda-total");
  const elPes = document.getElementById("comanda-valor-pessoa");

  if (elSub) elSub.textContent = formatarMoeda(totais.subtotal);
  if (elPct) elPct.textContent = String(totais.percentual);
  if (elCom) elCom.textContent = formatarMoeda(totais.valorComissao);
  if (elTot) elTot.textContent = formatarMoeda(totais.totalComComissao);
  if (elPes) elPes.textContent = formatarMoeda(porPessoa);
}

async function enviarPedidoClienteMesa() {
  const aval = avaliarAssinatura(db.statusAssinatura, db.dataRenovacao);
  if (!aval.permitida) {
    mostrarToast("Assinatura do quiosque bloqueada ou vencida.");
    return;
  }

  const loja = obterLojaAtual();
  const mesa = db.mesaSelecionada;
  const ativos = (loja.comandas?.[mesa] || []).filter((x) => x.status !== "cancelado");
  if (!ativos.length) {
    mostrarToast("Adicione pelo menos um item à comanda antes de enviar o pedido.");
    return;
  }

  const idEvento = `ped_${loja.id}_m${mesa}_${Date.now()}`;
  const evento = {
    id: idEvento,
    lojaId: loja.id,
    tipo: "pedido_qr",
    payload: { mesa }
  };

  const payloadRpc = ativos.map((it, i) => ({
    id_evento: `${idEvento}_${i}`,
    item_nome: it.nome,
    categoria_nome: it.categoria || "Geral",
    preco_unitario: Number(it.preco || 0),
    qtd: Number(it.qtd || 1),
    vai_para_cozinha: itemVaiParaCozinha(it)
  }));

  try {
    const { error } = await sb.rpc("registrar_pedido_cliente", {
      p_loja_id: loja.id,
      p_mesa: String(mesa),
      p_itens: payloadRpc,
      p_id_evento: idEvento
    });
    if (error) throw error;
    atualizarStatusNuvem("Nuvem: sincronizado", true);
    mostrarToast(`Pedido da ${formatarMesaRotulo(mesa)} enviado com sucesso!`);
  } catch {
    db.filaEventos.push(evento);
    salvarEstadoLocal();
    atualizarStatusNuvem("Nuvem: pendente na fila", false);
    mostrarToast("Pedido salvo na fila para envio automático à nuvem.");
  }
}

async function fecharComandaMesa() {
  if (!podeOperarQuiosque()) {
    mostrarToast("Apenas a equipe do quiosque pode fechar comandas.");
    return;
  }

  const loja = obterLojaAtual();
  const mesa = db.mesaSelecionada;
  const itens = loja.comandas?.[mesa] || [];
  const ativos = itens.filter((x) => x.status !== "cancelado");
  if (!ativos.length) {
    mostrarToast("Não há itens ativos para fechar nesta mesa.");
    return;
  }

  const totais = calcularTotaisComanda(ativos, {
    ativa: loja.comissaoAtiva !== false,
    percentual: loja.comissaoPct ?? COMISSAO_PADRAO_PCT
  });

  const resumo = ativos.map((i) => `${i.qtd}x ${i.nome}`).join(", ");
  const horaFechamento = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const fechamento = {
    id: `fech_${Date.now()}`,
    mesa,
    horaFechamento,
    resumoItens: resumo,
    total: totais.totalComComissao
  };

  loja.comandasFechadas = Array.isArray(loja.comandasFechadas) ? loja.comandasFechadas : [];
  loja.comandasFechadas.push(fechamento);
  loja.comandas[mesa] = [];
  delete loja.ultimoPedidoPorMesa[mesa];

  const evento = {
    id: fechamento.id,
    lojaId: loja.id,
    tipo: "fechar_comanda",
    payload: fechamento
  };

  try {
    await sincronizarEventoSupabase(evento, db);
    atualizarStatusNuvem("Nuvem: sincronizado", true);
  } catch {
    db.filaEventos.push(evento);
    atualizarStatusNuvem("Nuvem: pendente na fila", false);
  }

  salvarEstadoLocal();
  renderizarComanda();
  renderizarComandasFechadas();
  renderizarMapaMesas();
  renderizarFinanceiro();
  renderizarCozinha();
  mostrarToast(`${formatarMesaRotulo(mesa)} fechada (${formatarMoeda(totais.totalComComissao)}).`);
}

function renderizarComandasFechadas() {
  const loja = obterLojaAtual();
  const el = document.getElementById("lista-comandas-fechadas");
  if (!el) return;

  const lista = loja.comandasFechadas || [];
  if (!lista.length) {
    el.innerHTML = `<div class="linha-lista"><span class="dica-transparencia">Nenhuma comanda fechada hoje.</span></div>`;
    return;
  }

  el.innerHTML = lista
    .slice()
    .reverse()
    .map(
      (f) => `
        <div class="linha-lista">
          <div>
            <strong>${formatarMesaRotulo(f.mesa)}</strong> • ${f.horaFechamento || ""}
            <div class="dica-transparencia">${f.resumoItens || ""}</div>
          </div>
          <strong>${formatarMoeda(f.total)}</strong>
        </div>
      `
    )
    .join("");
}

function renderizarMapaMesas() {
  const loja = obterLojaAtual();
  const grade = document.getElementById("grade-mapa-mesas");
  const resumoEl = document.getElementById("resumo-mesa-selecionada");
  if (!grade) return;

  const total = totalMesasLoja(loja);
  const agora = Date.now();
  const cards = [];

  for (let m = 1; m <= total; m++) {
    const itens = loja.comandas?.[m] || [];
    const infoTempo = classificarStatusMesaPorTempo(
      itens,
      loja.ultimoPedidoPorMesa?.[m],
      loja.minutosAvisoMesa ?? MINUTOS_AVISO_MESA_PADRAO,
      loja.minutosCriticoMesa ?? MINUTOS_CRITICO_MESA_PADRAO,
      agora
    );
    const totais = calcularTotaisComanda(itens, {
      ativa: loja.comissaoAtiva !== false,
      percentual: loja.comissaoPct ?? COMISSAO_PADRAO_PCT
    });
    const selClass = m === db.mesaSelecionada ? "selecionada" : "";

    cards.push(`
      <button type="button" class="card-mesa-mapa ${infoTempo.classeCss} ${selClass}" data-mesa-mapa="${m}">
        <span class="canto-status"></span>
        <span class="num-mesa">${String(m).padStart(2, "0")}</span>
        <span class="status-mesa-txt">${infoTempo.codigo === "livre" ? "Livre" : formatarMoeda(totais.totalComComissao)}</span>
        <span class="tempo-mesa-txt">${infoTempo.rotulo}</span>
      </button>
    `);
  }

  grade.innerHTML = cards.join("");

  if (resumoEl) {
    const itensSel = loja.comandas?.[db.mesaSelecionada] || [];
    const totSel = calcularTotaisComanda(itensSel, {
      ativa: loja.comissaoAtiva !== false,
      percentual: loja.comissaoPct ?? COMISSAO_PADRAO_PCT
    });
    resumoEl.innerHTML = `
      <div><strong>Selecionada: ${formatarMesaRotulo(db.mesaSelecionada)}</strong> • ${itensSel.filter((x) => x.status !== "cancelado").length} item(ns) ativo(s)</div>
      <div>Total: <strong>${formatarMoeda(totSel.totalComComissao)}</strong></div>
    `;
  }
}

function renderizarRoscaBalanco(abertas, fechadas, despesas) {
  const svg = document.getElementById("grafico-rosca-balanco");
  const legenda = document.getElementById("legenda-rosca-balanco");
  const valCentral = document.getElementById("rosca-valor-central");
  if (!svg || !legenda) return;

  const vAbertas = Math.max(0, Number(abertas || 0));
  const vFechadas = Math.max(0, Number(fechadas || 0));
  const vDespesas = Math.max(0, Number(despesas || 0));
  const soma = vAbertas + vFechadas + vDespesas;

  if (valCentral) valCentral.textContent = formatarMoeda(soma);

  const segmentos = [
    { rotulo: "Comandas Abertas", valor: vAbertas, cor: "#0c7b93" },
    { rotulo: "Comandas Fechadas", valor: vFechadas, cor: "#198754" },
    { rotulo: "Despesas", valor: vDespesas, cor: "#c62828" }
  ];

  legenda.innerHTML = segmentos
    .map(
      (s) => `
        <div class="legenda-rosca-item">
          <span class="cor-legenda" style="background:${s.cor}"></span>
          <span style="flex:1">${s.rotulo}</span>
          <strong>${formatarMoeda(s.valor)}</strong>
        </div>
      `
    )
    .join("");

  const cx = 110;
  const cy = 110;
  const r = 78;
  const circ = 2 * Math.PI * r;

  if (soma <= 0) {
    svg.innerHTML = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="22" />`;
    return;
  }

  let acumulado = 0;
  svg.innerHTML = segmentos
    .map((s) => {
      const frac = s.valor / soma;
      const dash = frac * circ;
      const gap = circ - dash;
      const offset = -acumulado * circ;
      acumulado += frac;
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.cor}" stroke-width="22" stroke-dasharray="${dash} ${gap}" stroke-dashoffset="${offset}" transform="rotate(-90 ${cx} ${cy})" />`;
    })
    .join("");
}

function renderizarFinanceiro() {
  const loja = obterLojaAtual();
  const totalMesas = totalMesasLoja(loja);

  let abertasTotal = 0;
  for (let m = 1; m <= totalMesas; m++) {
    const t = calcularTotaisComanda(loja.comandas?.[m] || [], {
      ativa: loja.comissaoAtiva !== false,
      percentual: loja.comissaoPct ?? COMISSAO_PADRAO_PCT
    });
    abertasTotal += t.totalComComissao;
  }

  const fechadasTotal = (loja.comandasFechadas || []).reduce((acc, f) => acc + Number(f.total || 0), 0);
  const despesasTotal = (loja.despesas || []).reduce((acc, d) => acc + Number(d.valor || 0), 0);
  const saldoLiquido = fechadasTotal - despesasTotal;

  const elAb = document.getElementById("fin-comandas-abertas");
  const elFe = document.getElementById("fin-comandas-fechadas");
  const elDe = document.getElementById("fin-despesas");
  const elSa = document.getElementById("fin-saldo-liquido");

  if (elAb) elAb.textContent = formatarMoeda(abertasTotal);
  if (elFe) elFe.textContent = formatarMoeda(fechadasTotal);
  if (elDe) elDe.textContent = formatarMoeda(despesasTotal);
  if (elSa) elSa.textContent = formatarMoeda(saldoLiquido);

  renderizarRoscaBalanco(abertasTotal, fechadasTotal, despesasTotal);
}

function renderizarFuncionarios() {
  const loja = obterLojaAtual();
  const el = document.getElementById("lista-funcionarios");
  if (!el) return;

  const lista = loja.funcionarios || [];
  if (!lista.length) {
    el.innerHTML = `<div class="linha-lista"><span class="dica-transparencia">Nenhum colaborador cadastrado.</span></div>`;
    return;
  }

  el.innerHTML = lista
    .map(
      (f) => `
        <div class="linha-lista">
          <div>
            <strong>${f.nome}</strong> — ${f.funcao || "Equipe"}
            <div class="dica-transparencia">Comissão: ${f.comissaoPct ?? COMISSAO_PADRAO_PCT}% ${ehFuncaoCaixa(f.funcao) ? "• Caixa" : ""}</div>
          </div>
          <button type="button" class="btn btn-sm btn-perigo" data-remover-func="${f.id}">Remover</button>
        </div>
      `
    )
    .join("");
}

function renderizarInsumos() {
  const loja = obterLojaAtual();
  const el = document.getElementById("lista-insumos");
  if (!el) return;

  const lista = loja.insumos || [];
  if (!lista.length) {
    el.innerHTML = `<div class="linha-lista"><span class="dica-transparencia">Nenhum insumo cadastrado nesta loja.</span></div>`;
    return;
  }

  el.innerHTML = lista
    .map((ins) => {
      const saldo = Number(ins.saldoAtual ?? ins.saldo ?? 0);
      const min = Number(ins.estoqueMinimo ?? ins.minimo ?? 0);
      const baixo = saldo <= min;
      return `
        <div class="linha-lista ${baixo ? "linha-cancelada" : ""}">
          <div>
            <strong>${ins.nome}</strong> (${ins.categoria || "Estoque"})
            <div class="dica-transparencia">Saldo: <strong>${saldo} ${ins.unidade}</strong> • Mínimo: ${min} ${ins.unidade}</div>
          </div>
          <div class="form-linha">
            <button type="button" class="btn btn-sm" data-repor-insumo="${ins.id}">+10 ${ins.unidade}</button>
            <button type="button" class="btn btn-sm btn-perigo" data-remover-insumo="${ins.id}">Excluir</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderizarDespesasEFechamentos() {
  const loja = obterLojaAtual();
  const elDesp = document.getElementById("lista-despesas");
  const elFech = document.getElementById("lista-fechamentos");

  if (elDesp) {
    const desp = loja.despesas || [];
    elDesp.innerHTML = desp.length
      ? desp
          .slice()
          .reverse()
          .map(
            (d) => `
              <div class="linha-lista">
                <div><strong>${d.descricao}</strong> <span class="dica-transparencia">${d.hora || ""}</span></div>
                <strong>${formatarMoeda(d.valor)}</strong>
              </div>
            `
          )
          .join("")
      : `<div class="linha-lista"><span class="dica-transparencia">Nenhuma despesa registrada hoje.</span></div>`;
  }

  if (elFech) {
    const fech = loja.fechamentosExpediente || [];
    elFech.innerHTML = fech.length
      ? fech
          .slice()
          .reverse()
          .map(
            (f) => `
              <div class="linha-lista">
                <div><strong>Expediente ${f.dataHora || ""}</strong> <span class="dica-transparencia">Bruto ${formatarMoeda(f.bruto)} • Desp. ${formatarMoeda(f.despesas)}</span></div>
                <strong>Saldo: ${formatarMoeda(f.saldo)}</strong>
              </div>
            `
          )
          .join("")
      : `<div class="linha-lista"><span class="dica-transparencia">Nenhum encerramento de expediente registrado.</span></div>`;
  }
}

function construirUrlMesa(mesaNum) {
  const base = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams();
  params.set("loja", db.idEstabelecimento);
  params.set("mesa", String(mesaNum));
  params.set("modo", "cliente");
  return `${base}?${params.toString()}`;
}

function renderizarQrMesas() {
  const loja = obterLojaAtual();
  const total = totalMesasLoja(loja);
  const urlAtual = construirUrlMesa(db.mesaSelecionada);

  const imgQr = document.getElementById("img-qr-mesa");
  const txtLink = document.getElementById("texto-link-qr-mesa");
  const gradeQr = document.getElementById("grade-qr-mesas");

  if (imgQr) {
    imgQr.src = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(urlAtual)}`;
  }
  if (txtLink) txtLink.textContent = urlAtual;

  if (gradeQr) {
    gradeQr.innerHTML = Array.from({ length: total }, (_, idx) => {
      const m = idx + 1;
      const ativo = m === db.mesaSelecionada ? "btn-principal" : "";
      return `<button type="button" class="btn btn-sm ${ativo}" data-qr-mesa="${m}">M${String(m).padStart(2, "0")}</button>`;
    }).join("");
  }
}

function renderizarAdminMaster() {
  if (!db.isSuperAdmin) return;
  const loja = obterLojaAtual();

  const selLoja = document.getElementById("select-loja-admin");
  if (selLoja) {
    const opcoes = new Map();
    opcoes.set(db.idEstabelecimento, loja.nomeEstabelecimento || db.idEstabelecimento);
    (db.catalogoLojas || []).forEach((l) => {
      if (l?.id) opcoes.set(sanitizarLojaId(l.id), l.nome || l.id);
    });
    selLoja.innerHTML = Array.from(opcoes.entries())
      .map(([id, nome]) => `<option value="${id}" ${id === db.idEstabelecimento ? "selected" : ""}>${nome} (${id})</option>`)
      .join("");
  }

  const selPlano = document.getElementById("select-plano-admin");
  const selStatus = document.getElementById("select-status-assinatura");
  const inpRen = document.getElementById("input-data-renovacao");
  const inpExtras = document.getElementById("input-mesas-extras");
  const inpValExtra = document.getElementById("input-valor-mesa-extra");
  const chkLib = document.getElementById("check-liberar-acrescimo-mesas");
  const txtRascunho = document.getElementById("textarea-rascunho-quiosque");

  if (selPlano) selPlano.value = db.planoAdmin;
  if (selStatus) selStatus.value = db.statusAssinatura;
  if (inpRen && db.dataRenovacao) inpRen.value = db.dataRenovacao;
  if (inpExtras) inpExtras.value = String(db.mesasExtras ?? 0);
  if (inpValExtra) inpValExtra.value = String(db.valorMesaExtra ?? 2.5);
  if (chkLib) chkLib.checked = db.acrescimoMesasLiberado !== false;
  if (txtRascunho && document.activeElement !== txtRascunho) {
    txtRascunho.value = db.rascunhoQuiosque || "";
  }

  renderizarSlideVitrine();
}

function renderizarSlideVitrine() {
  const total = SLIDES_VITRINE.length;
  db.slideVitrineIdx = ((Number(db.slideVitrineIdx) % total) + total) % total;
  const slide = SLIDES_VITRINE[db.slideVitrineIdx];

  const elTit = document.getElementById("vitrine-slide-titulo");
  const elTxt = document.getElementById("vitrine-slide-texto");
  const elCnt = document.getElementById("vitrine-slide-contador");

  if (elTit) elTit.textContent = slide.titulo;
  if (elTxt) elTxt.textContent = slide.texto;
  if (elCnt) elCnt.textContent = `Slide ${db.slideVitrineIdx + 1} de ${total}`;
}

function preencherCamposQuiosque() {
  const loja = obterLojaAtual();
  const h1 = document.getElementById("titulo-quiosque");
  const sub = document.getElementById("subtitulo-quiosque");
  if (h1) h1.textContent = loja.nomeEstabelecimento || "Quiosque Praia";
  if (sub) sub.textContent = loja.subtitulo || "Cardápio digital e comanda compartilhada da mesa";

  if (!podeOperarQuiosque()) return;
  const inpNome = document.getElementById("input-nome-estabelecimento");
  const inpSub = document.getElementById("input-subtitulo-estabelecimento");
  const inpMesas = document.getElementById("input-qtd-mesas");

  if (inpNome && document.activeElement !== inpNome) inpNome.value = loja.nomeEstabelecimento || "";
  if (inpSub && document.activeElement !== inpSub) inpSub.value = loja.subtitulo || "";
  if (inpMesas && document.activeElement !== inpMesas) inpMesas.value = String(loja.qtdMesas || 20);
}

function renderizarTudo() {
  atualizarEstadoSessaoUI();
  atualizarBannersAssinatura();
  atualizarAlertaNovoPedidoUI();
  atualizarBotoesSom();
  preencherCamposQuiosque();
  renderizarCategorias();
  renderizarCardapio();
  renderizarSeletoresMesa();
  renderizarComanda();

  if (podeOperarQuiosque()) {
    renderizarMapaMesas();
    renderizarFinanceiro();
    renderizarComandasFechadas();
    renderizarFuncionarios();
    renderizarInsumos();
    renderizarDespesasEFechamentos();
    renderizarQrMesas();
    renderizarCozinha();
  }

  if (db.isSuperAdmin) {
    renderizarAdminMaster();
  }
}

function abrirModalLogin() {
  const modal = document.getElementById("modal-login");
  if (modal) modal.classList.add("aberto");
  document.getElementById("input-login-email")?.focus();
}

function fecharModalLogin() {
  const modal = document.getElementById("modal-login");
  if (modal) modal.classList.remove("aberto");
}

async function realizarLogin(e) {
  e.preventDefault();
  await garantirAudioContext();

  const email = document.getElementById("input-login-email")?.value?.trim() || "";
  const password = document.getElementById("input-login-senha")?.value || "";
  if (!email || !password) {
    mostrarToast("Informe e-mail e senha.");
    return;
  }

  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error || !data?.user) {
    mostrarToast("Falha ao autenticar. Verifique suas credenciais.");
    return;
  }

  fecharModalLogin();
  document.getElementById("input-login-senha").value = "";
  await sincronizarSessaoESeguranca();
  mostrarToast("Sessão iniciada com sucesso.");
}

async function realizarLogout() {
  await sb.auth.signOut();
  db.usuarioAutenticadoId = null;
  db.usuarioAutenticadoEmail = "";
  db.isSuperAdmin = false;
  db.lojasPermitidas = [];
  if (db.modoPainel === "cozinha") {
    alternarVisaoCozinha(false);
  }
  renderizarTudo();
  mostrarToast("Sessão encerrada.");
}

async function sincronizarSessaoESeguranca() {
  const acesso = await verificarAcessoAdminSupabase(sb, db.idEstabelecimento);
  if (!acesso.user) {
    db.usuarioAutenticadoId = null;
    db.usuarioAutenticadoEmail = "";
    db.isSuperAdmin = false;
    db.lojasPermitidas = [];
    renderizarTudo();
    return;
  }

  db.usuarioAutenticadoId = acesso.user.id;
  db.usuarioAutenticadoEmail = acesso.user.email || "";
  db.isSuperAdmin = Boolean(acesso.isSuperAdmin);

  const lojasSet = new Set();
  if (db.isSuperAdmin) {
    try {
      const listaEst = await listarEstabelecimentosSupabase();
      db.catalogoLojas = listaEst;
      listaEst.forEach((l) => l?.id && lojasSet.add(sanitizarLojaId(l.id)));
    } catch {
      // Mantém catálogo local
    }
  } else {
    try {
      const { data: membros } = await sb
        .from("membros_loja")
        .select("loja_id, ativo")
        .eq("user_id", acesso.user.id);
      (membros || []).forEach((m) => {
        if (m && m.ativo !== false && m.loja_id) {
          lojasSet.add(sanitizarLojaId(m.loja_id));
        }
      });
    } catch {
      // Ignora erro de consulta
    }
  }

  db.lojasPermitidas = Array.from(lojasSet);
  await carregarDadosLojaDoSupabase(db.idEstabelecimento);
  renderizarTudo();
}

async function carregarDadosLojaDoSupabase(lojaId) {
  const idLimpo = sanitizarLojaId(lojaId);
  const loja = obterLojaAtual();

  try {
    const dados = await carregarLojaSupabase(idLimpo);
    if (dados.estabelecimento) {
      loja.nomeEstabelecimento = dados.estabelecimento.nome || loja.nomeEstabelecimento;
      loja.subtitulo = dados.estabelecimento.subtitulo || loja.subtitulo;
      if (Number(dados.estabelecimento.qtd_mesas) > 0) {
        loja.qtdMesas = Number(dados.estabelecimento.qtd_mesas);
      }
      if (dados.estabelecimento.plano) db.planoAdmin = dados.estabelecimento.plano;
      if (dados.estabelecimento.status_assinatura) db.statusAssinatura = dados.estabelecimento.status_assinatura;
      if (dados.estabelecimento.data_renovacao || dados.estabelecimento.data_vencimento) {
        db.dataRenovacao = String(dados.estabelecimento.data_renovacao || dados.estabelecimento.data_vencimento).slice(0, 10);
      }
    }

    if (Array.isArray(dados.itensCardapio) && dados.itensCardapio.length) {
      loja.cardapio = dados.itensCardapio.map((c) => ({
        id: c.id,
        nome: c.nome || c.item_nome,
        categoria: c.categoria || c.categoria_nome || "Geral",
        preco: Number(c.preco ?? c.preco_unitario ?? 0),
        ativo: c.ativo !== false,
        fotoUrl: c.foto_url || "",
        insumoId: c.insumo_id || "",
        baixaPorVenda: Number(c.baixa_por_venda || 0)
      }));
    }

    if (usuarioTemAcessoLoja(idLimpo)) {
      loja.comandasFechadas = (dados.comandasFechadas || []).map((f) => ({
        id: f.id_evento || f.id,
        mesa: Number(f.mesa) || 1,
        horaFechamento: f.hora_fechamento || "",
        resumoItens: f.resumo_itens || "",
        total: Number(f.total || 0)
      }));
      loja.despesas = (dados.despesas || []).map((d) => ({
        id: d.id_evento || d.id,
        descricao: d.descricao || "",
        valor: Number(d.valor || 0),
        hora: d.hora_registro || ""
      }));
      loja.fechamentosExpediente = (dados.fechamentosExpediente || []).map((fe) => ({
        id: fe.id_evento || fe.id,
        dataHora: fe.data_hora_texto || "",
        bruto: Number(fe.faturamento_bruto || 0),
        despesas: Number(fe.total_despesas || 0),
        saldo: Number(fe.saldo_liquido || 0)
      }));
      loja.insumos = (dados.insumos || []).map((ins) => ({
        id: ins.id,
        nome: ins.nome,
        categoria: ins.categoria || "Estoque",
        unidade: ins.unidade || "un",
        saldoAtual: Number(ins.saldo ?? 0),
        estoqueMinimo: Number(ins.minimo ?? 0),
        consumidoTotal: Number(ins.consumido ?? 0)
      }));
      if (Array.isArray(dados.equipe) && dados.equipe.length) {
        loja.funcionarios = dados.equipe.map((eq) => ({
          id: eq.id,
          nome: eq.nome,
          funcao: eq.funcao || "Garçom",
          pin: eq.pin || PIN_DONO_PADRAO,
          comissaoPct: Number(eq.comissao_pct ?? COMISSAO_PADRAO_PCT),
          ativo: eq.ativo !== false
        }));
      }
    }

    salvarEstadoLocal();
    atualizarStatusNuvem("Nuvem: online", true);
  } catch {
    atualizarStatusNuvem("Nuvem: modo offline", false);
  }
}

async function processarFilaEventos() {
  if (!Array.isArray(db.filaEventos) || !db.filaEventos.length) return;
  const restantes = [];

  for (const ev of db.filaEventos) {
    try {
      await sincronizarEventoSupabase(ev, db);
    } catch {
      restantes.push(ev);
    }
  }

  db.filaEventos = restantes;
  salvarEstadoLocal();
  if (!restantes.length) {
    atualizarStatusNuvem("Nuvem: sincronizado", true);
  }
}

function assinarRealtimeLoja() {
  assinaturasRealtime.forEach((ch) => {
    try {
      sb.removeChannel(ch);
    } catch {
      // Ignora erro de remoção
    }
  });
  assinaturasRealtime = [];

  const canal = sb
    .channel(`quiosque_itens_${db.idEstabelecimento}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "comandas_itens",
        filter: `loja_id=eq.${db.idEstabelecimento}`
      },
      async (payload) => {
        const novo = payload?.new;
        if (!novo) return;
        const loja = obterLojaAtual();
        const mesaNum = Math.max(1, parseInt(novo.mesa, 10) || 1);
        if (!loja.comandas[mesaNum]) loja.comandas[mesaNum] = [];

        const jaExiste = loja.comandas[mesaNum].some((x) => x.id_evento && x.id_evento === novo.id_evento);
        if (!jaExiste) {
          loja.comandas[mesaNum].push({
            id_evento: novo.id_evento,
            nome: novo.item_nome || novo.nome || "Item",
            categoria: novo.categoria_nome || novo.categoria || "Geral",
            preco: Number(novo.preco_unitario ?? novo.preco ?? 0),
            qtd: Number(novo.qtd || 1),
            responsavel: novo.responsavel || "Mesa",
            pagoNaHora: Boolean(novo.pago_na_hora),
            status: novo.status === "cancelado" ? "cancelado" : "ativo",
            status_cozinha: novo.status_cozinha || novo.status_preparo || "pendente",
            vai_para_cozinha: Boolean(novo.vai_para_cozinha)
          });
          loja.ultimoPedidoPorMesa[mesaNum] = Date.now();
        }

        if (podeOperarQuiosque()) {
          db.alertaNovoPedidoAtivo = true;
          db.textoAlertaPedido = `Novo pedido na ${formatarMesaRotulo(mesaNum)}: ${novo.qtd || 1}x ${novo.item_nome || "Item"}`;
          await tocarAlertaSonoro("pedido");
        }

        salvarEstadoLocal();
        renderizarComanda();
        if (podeOperarQuiosque()) {
          renderizarMapaMesas();
          renderizarFinanceiro();
          renderizarCozinha();
          atualizarAlertaNovoPedidoUI();
        }
      }
    )
    .subscribe();

  assinaturasRealtime.push(canal);
}

async function salvarConfigUnidade() {
  if (!podeOperarQuiosque()) return;
  const loja = obterLojaAtual();
  const nome = document.getElementById("input-nome-estabelecimento")?.value?.trim();
  const sub = document.getElementById("input-subtitulo-estabelecimento")?.value?.trim();
  const mesas = Math.max(1, Math.min(200, parseInt(document.getElementById("input-qtd-mesas")?.value || "20", 10) || 20));

  if (nome) loja.nomeEstabelecimento = nome;
  if (sub) loja.subtitulo = sub;
  loja.qtdMesas = mesas;

  salvarEstadoLocal();
  renderizarTudo();

  try {
    await sincronizarEventoSupabase(
      { id: `cfg_${Date.now()}`, lojaId: loja.id, tipo: "config_estabelecimento", payload: { idLoja: loja.id, nome: loja.nomeEstabelecimento } },
      db
    );
    mostrarToast("Configurações da unidade salvas.");
  } catch {
    mostrarToast("Configurações salvas localmente; sincronizará com a nuvem.");
  }
}

async function salvarItemCardapio() {
  if (!podeOperarQuiosque()) return;
  const loja = obterLojaAtual();
  const nome = document.getElementById("input-nome-item")?.value?.trim();
  const categoria = document.getElementById("input-categoria-item")?.value?.trim() || "Geral";
  const preco = Number(document.getElementById("input-preco-item")?.value || 0);
  const insumoId = document.getElementById("select-insumo-item")?.value || "";
  const baixaPorVenda = Number(document.getElementById("input-baixa-item")?.value || 0);

  if (!nome || preco <= 0) {
    mostrarToast("Informe nome e preço válido para o item.");
    return;
  }

  const novoItem = {
    id: `${loja.id}-item-${Date.now()}`,
    nome,
    categoria,
    preco,
    ativo: true,
    fotoUrl: fotoRascunhoBase64 || "",
    insumoId,
    baixaPorVenda
  };

  loja.cardapio.push(novoItem);
  fotoRascunhoBase64 = "";
  const prev = document.getElementById("preview-foto-item");
  const inpFoto = document.getElementById("input-foto-item");
  if (prev) prev.innerHTML = "Sem foto";
  if (inpFoto) inpFoto.value = "";
  document.getElementById("input-nome-item").value = "";
  document.getElementById("input-preco-item").value = "";

  salvarEstadoLocal();
  renderizarCategorias();
  renderizarCardapio();
  renderizarSeletoresMesa();
  mostrarToast("Item salvo no cardápio.");

  try {
    await sincronizarEventoSupabase(
      { id: `card_${Date.now()}`, lojaId: loja.id, tipo: "item_cardapio", payload: novoItem },
      db
    );
  } catch {
    // Mantém item salvo localmente
  }
}

function adicionarFuncionario() {
  if (!podeOperarQuiosque()) return;
  const loja = obterLojaAtual();
  const nome = document.getElementById("input-nome-funcionario")?.value?.trim();
  const funcao = document.getElementById("input-funcao-funcionario")?.value?.trim() || "Garçom";
  const pin = document.getElementById("input-pin-funcionario")?.value?.trim() || PIN_DONO_PADRAO;
  const comissaoPct = Number(document.getElementById("input-comissao-funcionario")?.value ?? COMISSAO_PADRAO_PCT);

  if (!nome) {
    mostrarToast("Informe o nome do colaborador.");
    return;
  }

  const col = {
    id: `${loja.id}-col-${Date.now()}`,
    nome,
    funcao,
    pin,
    comissaoPct,
    ativo: true
  };
  loja.funcionarios.push(col);
  document.getElementById("input-nome-funcionario").value = "";
  salvarEstadoLocal();
  renderizarFuncionarios();
  mostrarToast("Colaborador salvo.");
}

function adicionarInsumo() {
  if (!podeOperarQuiosque()) return;
  const loja = obterLojaAtual();
  const nome = document.getElementById("input-nome-insumo")?.value?.trim();
  const categoria = document.getElementById("input-categoria-insumo")?.value?.trim() || "Estoque";
  const unidade = document.getElementById("input-unidade-insumo")?.value?.trim() || "un";
  const saldo = Number(document.getElementById("input-saldo-insumo")?.value || 0);
  const minimo = Number(document.getElementById("input-minimo-insumo")?.value || 0);

  if (!nome) {
    mostrarToast("Informe o nome do insumo.");
    return;
  }

  loja.insumos.push({
    id: `${loja.id}-ins-${Date.now()}`,
    nome,
    categoria,
    unidade,
    saldoAtual: saldo,
    estoqueMinimo: minimo,
    consumidoTotal: 0
  });
  document.getElementById("input-nome-insumo").value = "";
  salvarEstadoLocal();
  renderizarInsumos();
  renderizarSeletoresMesa();
  mostrarToast("Insumo adicionado.");
}

function carregarPrelistaInsumos() {
  if (!podeOperarQuiosque()) return;
  const loja = obterLojaAtual();
  const existentes = new Set((loja.insumos || []).map((i) => String(i.nome || "").toLowerCase()));

  PRELISTA_INSUMOS_QUIOSQUE.forEach((item, idx) => {
    if (!existentes.has(item.nome.toLowerCase())) {
      loja.insumos.push({
        id: `${loja.id}-pre-${Date.now()}-${idx}`,
        nome: item.nome,
        categoria: item.categoria,
        unidade: item.unidade,
        saldoAtual: item.saldoInicial,
        estoqueMinimo: item.estoqueMinimo,
        consumidoTotal: 0
      });
    }
  });

  salvarEstadoLocal();
  renderizarInsumos();
  renderizarSeletoresMesa();
  mostrarToast("Pré-lista de insumos de praia carregada.");
}

async function adicionarDespesa() {
  if (!podeOperarQuiosque()) return;
  const loja = obterLojaAtual();
  const descricao = document.getElementById("input-descricao-despesa")?.value?.trim();
  const valor = Number(document.getElementById("input-valor-despesa")?.value || 0);
  if (!descricao || valor <= 0) {
    mostrarToast("Informe descrição e valor válido da despesa.");
    return;
  }

  const desp = {
    id: `desp_${Date.now()}`,
    descricao,
    valor,
    hora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
  };
  loja.despesas.push(desp);
  document.getElementById("input-descricao-despesa").value = "";
  document.getElementById("input-valor-despesa").value = "";

  salvarEstadoLocal();
  renderizarDespesasEFechamentos();
  renderizarFinanceiro();
  mostrarToast("Despesa registrada.");

  try {
    await sincronizarEventoSupabase({ id: desp.id, lojaId: loja.id, tipo: "despesa_nova", payload: desp }, db);
  } catch {
    db.filaEventos.push({ id: desp.id, lojaId: loja.id, tipo: "despesa_nova", payload: desp });
    salvarEstadoLocal();
  }
}

async function encerrarExpediente() {
  if (!podeOperarQuiosque()) return;
  const loja = obterLojaAtual();
  const bruto = (loja.comandasFechadas || []).reduce((acc, f) => acc + Number(f.total || 0), 0);
  const despesas = (loja.despesas || []).reduce((acc, d) => acc + Number(d.valor || 0), 0);
  const saldo = bruto - despesas;
  const registro = {
    id: `exp_${Date.now()}`,
    dataHora: new Date().toLocaleString("pt-BR"),
    bruto,
    despesas,
    saldo
  };

  loja.fechamentosExpediente.push(registro);
  salvarEstadoLocal();
  renderizarDespesasEFechamentos();
  renderizarFinanceiro();
  mostrarToast(`Expediente encerrado. Saldo: ${formatarMoeda(saldo)}`);

  try {
    await sincronizarEventoSupabase(
      { id: registro.id, lojaId: loja.id, tipo: "encerrar_expediente", payload: registro },
      db
    );
  } catch {
    db.filaEventos.push({ id: registro.id, lojaId: loja.id, tipo: "encerrar_expediente", payload: registro });
    salvarEstadoLocal();
  }
}

async function salvarAssinaturaAdmin() {
  if (!db.isSuperAdmin) return;
  const lojaId = sanitizarLojaId(document.getElementById("select-loja-admin")?.value || db.idEstabelecimento);
  const plano = document.getElementById("select-plano-admin")?.value || db.planoAdmin;
  const status = document.getElementById("select-status-assinatura")?.value || db.statusAssinatura;
  const renovacao = document.getElementById("input-data-renovacao")?.value || db.dataRenovacao;
  const extras = Math.max(0, parseInt(document.getElementById("input-mesas-extras")?.value || "0", 10) || 0);
  const valExtra = Math.max(0, Number(document.getElementById("input-valor-mesa-extra")?.value || 2.5));
  const liberado = Boolean(document.getElementById("check-liberar-acrescimo-mesas")?.checked);
  const titularEmail = document.getElementById("input-titular-email-admin")?.value?.trim() || null;

  db.idEstabelecimento = lojaId;
  db.planoAdmin = plano;
  db.statusAssinatura = status;
  db.dataRenovacao = renovacao;
  db.mesasExtras = extras;
  db.valorMesaExtra = valExtra;
  db.acrescimoMesasLiberado = liberado;

  const loja = obterLojaAtual();
  loja.mesasExtras = extras;
  loja.valorMesaExtra = valExtra;
  loja.acrescimoMesasLiberado = liberado;

  salvarEstadoLocal();
  renderizarTudo();

  try {
    const { error } = await sb.rpc("admin_salvar_estabelecimento", {
      p_loja_id: lojaId,
      p_nome: loja.nomeEstabelecimento,
      p_plano_codigo: plano,
      p_status_assinatura: status,
      p_data_renovacao: renovacao || formatarDataISO(new Date()),
      p_qtd_mesas: loja.qtdMesas,
      p_mesas_extras: extras,
      p_valor_mesa_extra: valExtra,
      p_acrescimo_liberado: liberado,
      p_titular_email: titularEmail
    });
    if (error) throw error;
    mostrarToast("Assinatura e plano salvos no Supabase.");
  } catch {
    mostrarToast("Alterações aplicadas localmente; revise permissões da RPC no Supabase.");
  }
}

async function criarNovoEstabelecimento() {
  if (!db.isSuperAdmin) return;
  const idRaw = document.getElementById("input-novo-estabelecimento-id")?.value || "";
  const nomeRaw = document.getElementById("input-novo-estabelecimento-nome")?.value || "";
  const idNovo = sanitizarLojaId(idRaw);

  if (!idRaw.trim()) {
    mostrarToast("Informe o ID do novo estabelecimento.");
    return;
  }

  const novaLoja = criarLojaPadrao(idNovo, nomeRaw);
  db.dadosPorLoja[idNovo] = novaLoja;
  db.idEstabelecimento = idNovo;
  if (!db.catalogoLojas.some((l) => sanitizarLojaId(l.id) === idNovo)) {
    db.catalogoLojas.push({ id: idNovo, nome: novaLoja.nomeEstabelecimento, plano: db.planoAdmin, status_assinatura: "ativo" });
  }

  document.getElementById("input-novo-estabelecimento-id").value = "";
  document.getElementById("input-novo-estabelecimento-nome").value = "";

  salvarEstadoLocal();
  assinarRealtimeLoja();
  renderizarTudo();
  mostrarToast(`Estabelecimento "${novaLoja.nomeEstabelecimento}" criado.`);

  try {
    await sb.rpc("admin_salvar_estabelecimento", {
      p_loja_id: idNovo,
      p_nome: novaLoja.nomeEstabelecimento,
      p_plano_codigo: db.planoAdmin,
      p_status_assinatura: "ativo",
      p_data_renovacao: db.dataRenovacao || formatarDataISO(new Date()),
      p_qtd_mesas: novaLoja.qtdMesas,
      p_mesas_extras: 0,
      p_valor_mesa_extra: db.valorMesaExtra,
      p_acrescimo_liberado: db.acrescimoMesasLiberado,
      p_titular_email: null
    });
  } catch {
    // Mantém criação local
  }
}

function bindEventos() {
  document.getElementById("btn-abrir-login")?.addEventListener("click", abrirModalLogin);
  document.getElementById("btn-fechar-modal-login")?.addEventListener("click", fecharModalLogin);
  document.getElementById("btn-confirmar-login")?.addEventListener("click", realizarLogin);
  document.getElementById("input-login-senha")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") realizarLogin(e);
  });
  document.getElementById("btn-sair-sessao")?.addEventListener("click", realizarLogout);

  const toggleSom = async () => {
    db.somAtivo = !db.somAtivo;
    salvarEstadoLocal();
    atualizarBotoesSom();
    if (db.somAtivo) {
      await tocarAlertaSonoro("confirmacao");
      mostrarToast("Alerta sonoro ativado.");
    } else {
      mostrarToast("Alerta sonoro desativado.");
    }
  };

  document.getElementById("btn-alternar-som")?.addEventListener("click", toggleSom);
  document.getElementById("btn-painel-som")?.addEventListener("click", toggleSom);
  document.getElementById("btn-cozinha-som")?.addEventListener("click", toggleSom);

  document.getElementById("select-intensidade-som")?.addEventListener("change", async (e) => {
    db.intensidadeSom = e.target.value;
    salvarEstadoLocal();
    atualizarBotoesSom();
    if (db.somAtivo) {
      await tocarAlertaSonoro("confirmacao");
    }
  });

  document.getElementById("btn-abrir-cozinha")?.addEventListener("click", () => alternarVisaoCozinha(true));
  document.getElementById("btn-painel-ir-cozinha")?.addEventListener("click", () => alternarVisaoCozinha(true));
  document.getElementById("btn-cozinha-voltar-quiosque")?.addEventListener("click", () => alternarVisaoCozinha(false));

  document.getElementById("lista-pedidos-cozinha")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cozinha-status]");
    if (!btn) return;
    const mesa = Number(btn.dataset.cozinhaMesa);
    const idx = Number(btn.dataset.cozinhaIdx);
    const st = btn.dataset.cozinhaStatus;
    atualizarStatusCozinha(mesa, idx, st);
  });

  document.getElementById("btn-limpar-alerta-pedido")?.addEventListener("click", () => {
    db.alertaNovoPedidoAtivo = false;
    db.textoAlertaPedido = "";
    salvarEstadoLocal();
    atualizarAlertaNovoPedidoUI();
  });

  document.getElementById("barra-categorias")?.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-cat]");
    if (!chip) return;
    db.categoriaAtiva = chip.dataset.cat;
    salvarEstadoLocal();
    renderizarCategorias();
    renderizarCardapio();
  });

  document.getElementById("lista-cardapio")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add-item-id]");
    if (!btn) return;
    adicionarItemNaComanda(btn.dataset.addItemId, 1);
  });

  document.getElementById("select-mesa")?.addEventListener("change", (e) => {
    db.mesaSelecionada = Math.max(1, Number(e.target.value) || 1);
    salvarEstadoLocal();
    renderizarSeletoresMesa();
    renderizarComanda();
    if (podeOperarQuiosque()) {
      renderizarMapaMesas();
      renderizarQrMesas();
    }
  });

  document.getElementById("input-qtd-pessoas-divisao")?.addEventListener("input", () => renderizarComanda());
  document.getElementById("btn-enviar-pedido-cliente")?.addEventListener("click", enviarPedidoClienteMesa);
  document.getElementById("btn-fechar-comanda")?.addEventListener("click", fecharComandaMesa);

  document.getElementById("lista-itens-comanda")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-toggle-cancel]");
    if (!btn) return;
    alternarCancelamentoItem(db.mesaSelecionada, Number(btn.dataset.toggleCancel));
  });

  document.getElementById("grade-mapa-mesas")?.addEventListener("click", (e) => {
    const card = e.target.closest("[data-mesa-mapa]");
    if (!card) return;
    db.mesaSelecionada = Math.max(1, Number(card.dataset.mesaMapa) || 1);
    salvarEstadoLocal();
    renderizarSeletoresMesa();
    renderizarComanda();
    renderizarMapaMesas();
    renderizarQrMesas();
  });

  document.getElementById("btn-salvar-config")?.addEventListener("click", salvarConfigUnidade);

  document.getElementById("btn-lancar-item-mesa")?.addEventListener("click", () => {
    if (!podeOperarQuiosque()) return;
    const mesa = Math.max(1, Number(document.getElementById("select-mesa-lancamento")?.value) || db.mesaSelecionada);
    const itemId = document.getElementById("select-item-lancamento")?.value;
    const qtd = Math.max(1, Number(document.getElementById("input-qtd-lancamento")?.value) || 1);
    const resp = document.getElementById("input-responsavel-lancamento")?.value?.trim() || "Garçom";
    const pago = Boolean(document.getElementById("check-pago-na-hora")?.checked);
    db.mesaSelecionada = mesa;
    adicionarItemNaComanda(itemId, qtd, resp, pago);
  });

  document.getElementById("input-foto-item")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      fotoRascunhoBase64 = String(reader.result || "");
      const prev = document.getElementById("preview-foto-item");
      if (prev) prev.innerHTML = `<img src="${fotoRascunhoBase64}" alt="Prévia" style="width:100%;height:100%;object-fit:cover;" />`;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("btn-limpar-foto-item")?.addEventListener("click", () => {
    fotoRascunhoBase64 = "";
    const prev = document.getElementById("preview-foto-item");
    const inp = document.getElementById("input-foto-item");
    if (prev) prev.innerHTML = "Sem foto";
    if (inp) inp.value = "";
  });

  document.getElementById("btn-adicionar-item-cardapio")?.addEventListener("click", salvarItemCardapio);
  document.getElementById("btn-adicionar-funcionario")?.addEventListener("click", adicionarFuncionario);

  document.getElementById("lista-funcionarios")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remover-func]");
    if (!btn || !podeOperarQuiosque()) return;
    const loja = obterLojaAtual();
    loja.funcionarios = (loja.funcionarios || []).filter((f) => String(f.id) !== String(btn.dataset.removerFunc));
    salvarEstadoLocal();
    renderizarFuncionarios();
  });

  document.getElementById("btn-adicionar-insumo")?.addEventListener("click", adicionarInsumo);
  document.getElementById("btn-carregar-prelista-insumos")?.addEventListener("click", carregarPrelistaInsumos);

  document.getElementById("lista-insumos")?.addEventListener("click", (e) => {
    if (!podeOperarQuiosque()) return;
    const loja = obterLojaAtual();
    const btnRep = e.target.closest("[data-repor-insumo]");
    if (btnRep) {
      loja.insumos = (loja.insumos || []).map((ins) => {
        if (String(ins.id) !== String(btnRep.dataset.reporInsumo)) return ins;
        const novo = Number((Number(ins.saldoAtual ?? ins.saldo ?? 0) + 10).toFixed(2));
        return { ...ins, saldoAtual: novo, saldo: novo };
      });
      salvarEstadoLocal();
      renderizarInsumos();
      mostrarToast("Estoque reposto em +10.");
      return;
    }

    const btnRem = e.target.closest("[data-remover-insumo]");
    if (btnRem) {
      loja.insumos = (loja.insumos || []).filter((ins) => String(ins.id) !== String(btnRem.dataset.removerInsumo));
      salvarEstadoLocal();
      renderizarInsumos();
      renderizarSeletoresMesa();
    }
  });

  document.getElementById("btn-adicionar-despesa")?.addEventListener("click", adicionarDespesa);
  document.getElementById("btn-encerrar-expediente")?.addEventListener("click", encerrarExpediente);

  document.getElementById("btn-copiar-link-qr")?.addEventListener("click", async () => {
    const link = construirUrlMesa(db.mesaSelecionada);
    try {
      await navigator.clipboard.writeText(link);
      mostrarToast("Link da mesa copiado.");
    } catch {
      mostrarToast(link);
    }
  });

  document.getElementById("btn-abrir-link-qr")?.addEventListener("click", () => {
    window.open(construirUrlMesa(db.mesaSelecionada), "_blank", "noopener,noreferrer");
  });

  document.getElementById("grade-qr-mesas")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-qr-mesa]");
    if (!btn) return;
    db.mesaSelecionada = Math.max(1, Number(btn.dataset.qrMesa) || 1);
    salvarEstadoLocal();
    renderizarSeletoresMesa();
    renderizarComanda();
    renderizarQrMesas();
  });

  // ADM Master
  document.getElementById("select-loja-admin")?.addEventListener("change", async (e) => {
    if (!db.isSuperAdmin) return;
    db.idEstabelecimento = sanitizarLojaId(e.target.value);
    if (!db.dadosPorLoja[db.idEstabelecimento]) {
      db.dadosPorLoja[db.idEstabelecimento] = criarLojaPadrao(db.idEstabelecimento);
    }
    salvarEstadoLocal();
    assinarRealtimeLoja();
    await carregarDadosLojaDoSupabase(db.idEstabelecimento);
    renderizarTudo();
  });

  const aplicarAtalhoRenovacao = (tipo) => {
    const inp = document.getElementById("input-data-renovacao");
    const baseISO = inp?.value && /^\d{4}-\d{2}-\d{2}$/.test(inp.value) ? inp.value : formatarDataISO(new Date());
    let novaISO = baseISO;
    if (tipo === "30d") {
      const d = new Date(`${baseISO}T00:00:00`);
      d.setDate(d.getDate() + 30);
      novaISO = formatarDataISO(d);
    } else if (tipo === "6m") {
      novaISO = adicionarMesesISO(baseISO, 6);
    } else if (tipo === "1a") {
      novaISO = adicionarMesesISO(baseISO, 12);
    }
    if (inp) inp.value = novaISO;
    db.dataRenovacao = novaISO;
    salvarEstadoLocal();
    atualizarBannersAssinatura();
  };

  document.getElementById("btn-renovacao-30d")?.addEventListener("click", () => aplicarAtalhoRenovacao("30d"));
  document.getElementById("btn-renovacao-6m")?.addEventListener("click", () => aplicarAtalhoRenovacao("6m"));
  document.getElementById("btn-renovacao-1a")?.addEventListener("click", () => aplicarAtalhoRenovacao("1a"));
  document.getElementById("btn-salvar-assinatura-admin")?.addEventListener("click", salvarAssinaturaAdmin);
  document.getElementById("btn-criar-estabelecimento")?.addEventListener("click", criarNovoEstabelecimento);

  document.getElementById("btn-vitrine-anterior")?.addEventListener("click", () => {
    db.slideVitrineIdx = Number(db.slideVitrineIdx || 0) - 1;
    salvarEstadoLocal();
    renderizarSlideVitrine();
  });

  document.getElementById("btn-vitrine-proximo")?.addEventListener("click", () => {
    db.slideVitrineIdx = Number(db.slideVitrineIdx || 0) + 1;
    salvarEstadoLocal();
    renderizarSlideVitrine();
  });

  document.getElementById("textarea-rascunho-quiosque")?.addEventListener("input", (e) => {
    db.rascunhoQuiosque = e.target.value;
    salvarEstadoLocal();
  });

  window.addEventListener("online", async () => {
    atualizarStatusNuvem("Nuvem: reconectando...", true);
    await processarFilaEventos();
    await carregarDadosLojaDoSupabase(db.idEstabelecimento);
    renderizarTudo();
  });

  window.addEventListener("offline", () => {
    atualizarStatusNuvem("Nuvem: offline", false);
  });

  if (sb?.auth?.onAuthStateChange) {
    sb.auth.onAuthStateChange(async () => {
      await sincronizarSessaoESeguranca();
    });
  }
}

async function registrarServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    await navigator.serviceWorker.register("./sw.js");
  } catch {
    // Ignora falha em ambiente local não-HTTPS
  }
}

async function inicializarApp() {
  bindEventos();
  renderizarTudo();
  await registrarServiceWorker();
  await sincronizarSessaoESeguranca();
  if (!db.usuarioAutenticadoId) {
    await carregarDadosLojaDoSupabase(db.idEstabelecimento);
    renderizarTudo();
  }
  await processarFilaEventos();
  assinarRealtimeLoja();
}

inicializarApp();

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const SUPABASE_URL = "https://blnrlwqazfvtbtqbadnd.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_q2ZR47lLDti-QxcCLsfCtw_guDx1Bsy";
export const SUPER_ADMIN_ID = "bfb3eecc-daa4-42c2-86bd-1566cf801c1f";
export const SUPER_ADMIN_EMAIL = "paesmdf@gmail.com";
export const TOLERANCIA_ASSINATURA_DIAS = 5;
export const CARENCIA_MINIMA_MESES = 6;
export const COMISSAO_PADRAO_PCT = 10;
export const PIN_DONO_PADRAO = "1234";
export const MINUTOS_AVISO_MESA_PADRAO = 15;
export const MINUTOS_CRITICO_MESA_PADRAO = 30;

export const sb = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

export const PRELISTA_INSUMOS_QUIOSQUE = [
  { nome: "Cerveja / Chopp", categoria: "Bebidas", unidade: "un", saldoInicial: 48, estoqueMinimo: 12 },
  { nome: "Refrigerante / Água", categoria: "Bebidas", unidade: "un", saldoInicial: 60, estoqueMinimo: 15 },
  { nome: "Gelo em Cubos / Escama", categoria: "Bebidas", unidade: "kg", saldoInicial: 25, estoqueMinimo: 6 },
  { nome: "Limão / Hortelã / Frutas", categoria: "Bebidas", unidade: "kg", saldoInicial: 8, estoqueMinimo: 2 },
  { nome: "Batata / Mandioca / Porções", categoria: "Cozinha", unidade: "kg", saldoInicial: 15, estoqueMinimo: 3 },
  { nome: "Peixe / Camarão / Frutos do Mar", categoria: "Cozinha", unidade: "kg", saldoInicial: 10, estoqueMinimo: 2 },
  { nome: "Óleo de Fritura", categoria: "Cozinha", unidade: "L", saldoInicial: 10, estoqueMinimo: 3 },
  { nome: "Embalagens / Guardanapos / Canudos", categoria: "Operação", unidade: "pct", saldoInicial: 12, estoqueMinimo: 3 }
];

export function sanitizarLojaId(raw) {
  const limpo = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return limpo || "quiosque-beira-mar";
}

export function formatarDataISO(dateObj) {
  const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
  if (Number.isNaN(d.getTime())) return "";
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

export function adicionarMesesISO(dataBaseISO, meses = CARENCIA_MINIMA_MESES) {
  const base = dataBaseISO && /^\d{4}-\d{2}-\d{2}$/.test(dataBaseISO)
    ? new Date(`${dataBaseISO}T00:00:00`)
    : new Date();
  const alvo = new Date(base.getFullYear(), base.getMonth() + Number(meses || 0), base.getDate());
  return formatarDataISO(alvo);
}

export function avaliarAssinatura(statusAssinatura, dataRenovacaoISO) {
  const statusNorm = String(statusAssinatura || "ativo").toLowerCase();
  if (statusNorm === "bloqueado" || statusNorm === "inativo" || statusNorm === "suspenso" || statusNorm === "cancelado") {
    return {
      permitida: false,
      emTolerancia: false,
      diasAtraso: 0,
      mensagem: "Assinatura suspensa ou bloqueada. Contate o administrador geral."
    };
  }

  if (!dataRenovacaoISO || !/^\d{4}-\d{2}-\d{2}$/.test(dataRenovacaoISO)) {
    return { permitida: true, emTolerancia: false, diasAtraso: 0, mensagem: "" };
  }

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const venc = new Date(`${dataRenovacaoISO}T00:00:00`);
  const diasAtraso = Math.floor((hoje - venc) / (1000 * 60 * 60 * 24));

  if (diasAtraso <= 0) {
    return { permitida: true, emTolerancia: false, diasAtraso: 0, mensagem: "" };
  }

  if (diasAtraso <= TOLERANCIA_ASSINATURA_DIAS) {
    const restam = TOLERANCIA_ASSINATURA_DIAS - diasAtraso;
    return {
      permitida: true,
      emTolerancia: true,
      diasAtraso,
      mensagem: `Assinatura vencida há ${diasAtraso} dia(s). Tolerância de 5 dias ativa (${restam} dia(s) restante(s)).`
    };
  }

  return {
    permitida: false,
    emTolerancia: false,
    diasAtraso,
    mensagem: `Assinatura vencida há ${diasAtraso} dia(s) — prazo de tolerância de 5 dias encerrado.`
  };
}

export function classificarStatusMesaPorTempo(
  itensMesa = [],
  ultimoPedidoTimestamp = null,
  minutosAviso = MINUTOS_AVISO_MESA_PADRAO,
  minutosCritico = MINUTOS_CRITICO_MESA_PADRAO,
  agoraMs = Date.now()
) {
  const ativos = (Array.isArray(itensMesa) ? itensMesa : []).filter((x) => x.status !== "cancelado");
  if (!ativos.length) {
    return { codigo: "livre", classeCss: "mesa-cor-livre", rotulo: "Livre", minutosSemPedido: 0 };
  }

  const baseTs = Number(ultimoPedidoTimestamp) || agoraMs;
  const minutosSemPedido = Math.max(0, Math.floor((agoraMs - baseTs) / 60000));
  const limAviso = Math.max(1, Number(minutosAviso || MINUTOS_AVISO_MESA_PADRAO));
  const limCritico = Math.max(limAviso + 1, Number(minutosCritico || MINUTOS_CRITICO_MESA_PADRAO));

  if (minutosSemPedido >= limCritico) {
    return {
      codigo: "vermelho",
      classeCss: "mesa-cor-vermelho",
      rotulo: `${minutosSemPedido} min`,
      minutosSemPedido
    };
  }

  if (minutosSemPedido >= limAviso) {
    return {
      codigo: "laranja",
      classeCss: "mesa-cor-laranja",
      rotulo: `${minutosSemPedido} min`,
      minutosSemPedido
    };
  }

  return {
    codigo: "verde",
    classeCss: "mesa-cor-verde",
    rotulo: minutosSemPedido > 0 ? `${minutosSemPedido} min` : "Ativa",
    minutosSemPedido
  };
}

export async function verificarAcessoAdminSupabase(clienteSupabase = sb, lojaId = null) {
  if (!clienteSupabase?.auth) {
    return { user: null, isSuperAdmin: false, autorizado: false };
  }

  const { data: sessData, error } = await clienteSupabase.auth.getSession();
  const user = sessData?.session?.user || null;
  if (error || !user) {
    return { user: null, isSuperAdmin: false, autorizado: false };
  }

  const emailMatch = String(user.email || "").toLowerCase() === SUPER_ADMIN_EMAIL;
  const idMatch = user.id === SUPER_ADMIN_ID;

  let isSuperAdmin = Boolean(emailMatch && idMatch);
  try {
    const { data: rpcAdmin } = await clienteSupabase.rpc("eh_admin_master");
    if (rpcAdmin === true) {
      isSuperAdmin = true;
    }
  } catch {
    // Fallback para verificação direta caso RPC não seja invocável no contexto
  }

  if (!isSuperAdmin) {
    try {
      const { data: perfilRow } = await clienteSupabase
        .from("perfis_acesso")
        .select("role, ativo")
        .eq("user_id", user.id)
        .eq("role", "admin_master")
        .maybeSingle();
      if (perfilRow && perfilRow.ativo !== false) {
        isSuperAdmin = true;
      }
    } catch {
      // Ignora erro de consulta de perfil
    }
  }

  if (isSuperAdmin) {
    return { user, isSuperAdmin: true, autorizado: true };
  }

  if (lojaId) {
    const lojaLimpa = sanitizarLojaId(lojaId);
    try {
      const { data: membroRow } = await clienteSupabase
        .from("membros_loja")
        .select("loja_id, ativo")
        .eq("user_id", user.id)
        .eq("loja_id", lojaLimpa)
        .maybeSingle();
      if (membroRow && membroRow.ativo !== false) {
        return { user, isSuperAdmin: false, autorizado: true };
      }
    } catch {
      // Ignora erro de consulta
    }

    try {
      const { data: donoRow } = await clienteSupabase
        .from("estabelecimentos")
        .select("id")
        .eq("id", lojaLimpa)
        .eq("dono_user_id", user.id)
        .maybeSingle();
      if (donoRow?.id) {
        return { user, isSuperAdmin: false, autorizado: true };
      }
    } catch {
      // Ignora erro de consulta
    }
  }

  return { user, isSuperAdmin: false, autorizado: false };
}

export async function verificarSessaoESuperAdmin() {
  return verificarAcessoAdminSupabase(sb, null);
}

export function aplicarVisibilidadeAdminDOM(autorizado) {
  const permit = Boolean(autorizado);
  document.querySelectorAll("[data-admin-only]").forEach((elAdm) => {
    elAdm.classList.toggle("oculto-adm", !permit);
  });
}

export function ehFuncaoCaixa(funcao) {
  return String(funcao || "").trim().toLowerCase().includes("caixa");
}

export function autenticarColaborador(colaboradores = [], loginOuNome = "", senhaOuPin = "") {
  const chave = String(loginOuNome || "").trim().toLowerCase();
  const segredo = String(senhaOuPin || "").trim();
  if (!segredo) return null;

  const ativos = (Array.isArray(colaboradores) ? colaboradores : []).filter((c) => c.ativo !== false);

  if (chave) {
    const exato = ativos.find(
      (c) =>
        String(c.id || "").toLowerCase() === chave ||
        String(c.login || "").toLowerCase() === chave ||
        String(c.nome || "").toLowerCase() === chave
    );
    if (exato && String(exato.senha || exato.pin || "").trim() === segredo) {
      return exato;
    }
  }

  return ativos.find((c) => String(c.senha || c.pin || "").trim() === segredo) || null;
}

export function verificarAlertaInsumos(itensVenda = [], cardapio = [], insumos = []) {
  const criticos = [];
  const baixos = [];

  (Array.isArray(itensVenda) ? itensVenda : []).forEach((venda) => {
    const itemCard = (cardapio || []).find(
      (c) => String(c.id) === String(venda.itemId || venda.id) || c.nome === venda.nome
    );
    if (!itemCard || !itemCard.insumoId || !(Number(itemCard.baixaPorVenda) > 0)) return;

    const ins = (insumos || []).find((i) => String(i.id) === String(itemCard.insumoId));
    if (!ins) return;

    const qtdVendida = Number(venda.qtd || venda.quantidade || 1);
    const necessario = Number((Number(itemCard.baixaPorVenda) * qtdVendida).toFixed(3));
    const saldo = Number(ins.saldoAtual ?? ins.saldo ?? 0);
    const minimo = Number(ins.estoqueMinimo ?? ins.minimo ?? 0);

    if (saldo < necessario) {
      criticos.push(`${ins.nome}: saldo ${saldo} ${ins.unidade} < necessário ${necessario} ${ins.unidade}`);
    } else if (saldo - necessario <= minimo) {
      baixos.push(`${ins.nome}: restará ${(saldo - necessario).toFixed(2)} ${ins.unidade} (mín. ${minimo})`);
    }
  });

  return { criticos, baixos };
}

export function aplicarBaixaInsumosPorVenda(itensVenda = [], cardapio = [], insumos = []) {
  const copia = (Array.isArray(insumos) ? insumos : []).map((i) => ({
    ...i,
    saldoAtual: Number(i.saldoAtual ?? i.saldo ?? 0),
    consumidoTotal: Number(i.consumidoTotal ?? i.consumido ?? 0),
    estoqueMinimo: Number(i.estoqueMinimo ?? i.minimo ?? 0)
  }));

  (Array.isArray(itensVenda) ? itensVenda : []).forEach((venda) => {
    const itemCard = (cardapio || []).find(
      (c) => String(c.id) === String(venda.itemId || venda.id) || c.nome === venda.nome
    );
    if (!itemCard || !itemCard.insumoId || !(Number(itemCard.baixaPorVenda) > 0)) return;

    const idx = copia.findIndex((i) => String(i.id) === String(itemCard.insumoId));
    if (idx < 0) return;

    const qtdVendida = Number(venda.qtd || venda.quantidade || 1);
    const baixa = Number((Number(itemCard.baixaPorVenda) * qtdVendida).toFixed(3));
    const novoSaldo = Math.max(0, Number((copia[idx].saldoAtual - baixa).toFixed(2)));
    const novoConsumido = Number((copia[idx].consumidoTotal + baixa).toFixed(2));

    copia[idx] = {
      ...copia[idx],
      saldoAtual: novoSaldo,
      saldo: novoSaldo,
      consumidoTotal: novoConsumido,
      consumido: novoConsumido
    };
  });

  return copia;
}

export function estornarInsumoPorCancelamento(itemCancelado, cardapio = [], insumos = []) {
  const copia = (Array.isArray(insumos) ? insumos : []).map((i) => ({
    ...i,
    saldoAtual: Number(i.saldoAtual ?? i.saldo ?? 0),
    consumidoTotal: Number(i.consumidoTotal ?? i.consumido ?? 0),
    estoqueMinimo: Number(i.estoqueMinimo ?? i.minimo ?? 0)
  }));

  if (!itemCancelado) return copia;

  const itemCard = (cardapio || []).find(
    (c) => String(c.id) === String(itemCancelado.itemId || itemCancelado.id) || c.nome === itemCancelado.nome
  );
  if (!itemCard || !itemCard.insumoId || !(Number(itemCard.baixaPorVenda) > 0)) return copia;

  const qtdItem = Number(itemCancelado.qtd || itemCancelado.quantidade || 1);
  const estorno = Number((Number(itemCard.baixaPorVenda) * qtdItem).toFixed(3));
  const idx = copia.findIndex((i) => String(i.id) === String(itemCard.insumoId));
  if (idx >= 0) {
    const novoSaldo = Number((copia[idx].saldoAtual + estorno).toFixed(2));
    const novoConsumido = Math.max(0, Number((copia[idx].consumidoTotal - estorno).toFixed(2)));
    copia[idx] = {
      ...copia[idx],
      saldoAtual: novoSaldo,
      saldo: novoSaldo,
      consumidoTotal: novoConsumido,
      consumido: novoConsumido
    };
  }

  return copia;
}

export function calcularTotaisComanda(itensMesa = [], cfgComissaoMesa = null) {
  const ativos = (Array.isArray(itensMesa) ? itensMesa : []).filter((x) => x.status !== "cancelado");
  const subtotal = ativos.reduce(
    (acc, it) => acc + Number(it.preco ?? it.preco_unitario ?? 0) * Number(it.qtd ?? it.quantidade ?? 1),
    0
  );
  const ativa = cfgComissaoMesa ? cfgComissaoMesa.ativa !== false : true;
  const percentual = Number.isFinite(Number(cfgComissaoMesa?.percentual))
    ? Math.max(0, Number(cfgComissaoMesa.percentual))
    : COMISSAO_PADRAO_PCT;
  const valorComissao = ativa ? Number(((subtotal * percentual) / 100).toFixed(2)) : 0;
  const totalComComissao = Number((subtotal + valorComissao).toFixed(2));

  return {
    subtotal,
    ativa,
    percentual,
    valorComissao,
    totalComComissao
  };
}

export async function sincronizarEventoSupabase(evento, dbState) {
  if (!evento || !sb) return false;
  const lojaId = sanitizarLojaId(evento.lojaId || dbState?.idEstabelecimento);
  const p = evento.payload || {};
  const idEvento = evento.id;

  if (evento.tipo === "pedido_qr" || evento.tipo === "lancamento_fisico") {
    const itensMesa = (dbState?.dadosPorLoja?.[lojaId]?.comandas?.[p.mesa] || []).filter(
      (x) => x.status !== "cancelado"
    );
    if (!itensMesa.length) return true;

    const rows = itensMesa.map((it, idx) => ({
      id_evento: `${idEvento}_${idx}`,
      loja_id: lojaId,
      mesa: p.mesa,
      item_nome: it.nome || it.item_nome,
      categoria_nome: it.categoria || it.categoria_nome || "Geral",
      preco_unitario: Number(it.preco ?? it.preco_unitario ?? 0),
      qtd: Number(it.qtd ?? it.quantidade ?? 1),
      responsavel: it.responsavel || (evento.tipo === "pedido_qr" ? "Cliente QR" : "Equipe"),
      pago_na_hora: Boolean(it.pagoNaHora),
      status: it.status === "aberta" ? "aberta" : "ativo"
    }));

    const { error } = await sb.from("comandas_itens").upsert(rows, { onConflict: "id_evento" });
    if (error) throw error;
    return true;
  }

  if (evento.tipo === "fechar_comanda") {
    const { error } = await sb.from("comandas_fechadas").upsert(
      [
        {
          id_evento: idEvento,
          loja_id: lojaId,
          mesa: p.mesa,
          hora_fechamento:
            p.horaFechamento || new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
          resumo_itens: p.resumoItens || "",
          total: Number(p.total || 0)
        }
      ],
      { onConflict: "id_evento" }
    );
    if (error) throw error;
    return true;
  }

  if (evento.tipo === "despesa_nova") {
    const { error } = await sb.from("despesas").upsert(
      [
        {
          id_evento: idEvento,
          loja_id: lojaId,
          descricao: p.descricao,
          valor: Number(p.valor || 0),
          hora_registro: p.hora || ""
        }
      ],
      { onConflict: "id_evento" }
    );
    if (error) throw error;
    return true;
  }

  if (evento.tipo === "encerrar_expediente") {
    const { error } = await sb.from("fechamentos_expediente").upsert(
      [
        {
          id_evento: idEvento,
          loja_id: lojaId,
          data_hora_texto: p.dataHora,
          faturamento_bruto: Number(p.bruto || 0),
          total_despesas: Number(p.despesas || 0),
          saldo_liquido: Number(p.saldo || 0)
        }
      ],
      { onConflict: "id_evento" }
    );
    if (error) throw error;
    return true;
  }

  if (evento.tipo === "item_cardapio") {
    const row = {
      loja_id: lojaId,
      categoria_nome: p.categoria || p.categoria_nome || "Geral",
      nome: p.nome,
      preco: Number(p.preco || 0),
      insumo_id: p.insumoId || null,
      baixa_por_venda: Number(p.baixaPorVenda || 0),
      ativo: p.ativo !== false,
      atualizado_em: new Date().toISOString()
    };
    if (p.id && !String(p.id).startsWith("item-")) {
      row.id = String(p.id);
    }
    const { error } = await sb.from("cardapio").upsert([row], { onConflict: "id" });
    if (error) throw error;
    return true;
  }

  if (evento.tipo === "insumo_upsert") {
    const ins = p.insumo;
    if (!ins?.id) return true;
    const { error } = await sb.from("insumos").upsert(
      [
        {
          id: String(ins.id),
          loja_id: lojaId,
          nome: ins.nome,
          categoria: ins.categoria || "Estoque",
          unidade: ins.unidade || "un",
          saldo: Number(ins.saldoAtual ?? ins.saldo ?? 0),
          minimo: Number(ins.estoqueMinimo ?? ins.minimo ?? 0),
          consumido: Number(ins.consumidoTotal ?? ins.consumido ?? 0),
          atualizado_em: new Date().toISOString()
        }
      ],
      { onConflict: "id" }
    );
    if (error) throw error;
    return true;
  }

  if (evento.tipo === "equipe_upsert") {
    const col = p.colaborador;
    if (!col?.id) return true;
    const { error } = await sb.from("funcionarios_loja").upsert(
      [
        {
          id: String(col.id),
          loja_id: lojaId,
          nome: col.nome,
          funcao: col.funcao || "Garçom",
          pin: String(col.senha || col.pin || "1234"),
          comissao_pct: Number(col.comissaoPct ?? COMISSAO_PADRAO_PCT),
          ativo: col.ativo !== false
        }
      ],
      { onConflict: "id" }
    );
    if (error) throw error;
    return true;
  }

  if (evento.tipo === "config_estabelecimento" || evento.tipo === "novo_estabelecimento") {
    const targetId = sanitizarLojaId(p.idLoja || lojaId);
    const l = dbState?.dadosPorLoja?.[targetId];
    const payloadEst = {
      id: targetId,
      nome: l?.nomeEstabelecimento || p.nome || targetId,
      subtitulo: l?.subtitulo || "Cardápio digital e comanda compartilhada da mesa",
      qtd_mesas: Number(l?.qtdMesas || 100) + Number(l?.mesasExtras || 0),
      plano: dbState?.planoAdmin || "Profissional (100 mesas + extras)",
      status_assinatura: dbState?.statusAssinatura || "ativo",
      atualizado_em: new Date().toISOString()
    };
    if (dbState?.dataRenovacao && /^\d{4}-\d{2}-\d{2}$/.test(dbState.dataRenovacao)) {
      payloadEst.data_renovacao = dbState.dataRenovacao;
    }
    const { error } = await sb.from("estabelecimentos").upsert([payloadEst], { onConflict: "id" });
    if (error) throw error;
    return true;
  }

  return true;
}

export async function carregarLojaSupabase(lojaId) {
  const idLimpo = sanitizarLojaId(lojaId);
  const [estRes, cardRes, fechadasRes, despRes, fechExpRes, insRes, eqRes] = await Promise.all([
    sb.from("estabelecimentos").select("*").eq("id", idLimpo).maybeSingle(),
    sb.from("cardapio").select("*").eq("loja_id", idLimpo).eq("ativo", true),
    sb.from("comandas_fechadas").select("*").eq("loja_id", idLimpo).order("fechado_em", { ascending: true }),
    sb.from("despesas").select("*").eq("loja_id", idLimpo).order("criado_em", { ascending: true }),
    sb.from("fechamentos_expediente").select("*").eq("loja_id", idLimpo).order("criado_em", { ascending: true }),
    sb.from("insumos").select("*").eq("loja_id", idLimpo),
    sb.from("funcionarios_loja").select("*").eq("loja_id", idLimpo)
  ]);

  if (estRes.error || cardRes.error) {
    throw new Error("Erro ao consultar dados públicos da loja no Supabase.");
  }

  const assinaturaAvaliada = avaliarAssinatura(
    estRes.data?.status_assinatura,
    estRes.data?.data_renovacao || estRes.data?.data_vencimento
  );

  return {
    estabelecimento: estRes.data || null,
    assinaturaAvaliada,
    itensCardapio: cardRes.data || [],
    comandasFechadas: fechadasRes.error ? [] : fechadasRes.data || [],
    despesas: despRes.error ? [] : despRes.data || [],
    fechamentosExpediente: fechExpRes.error ? [] : fechExpRes.data || [],
    insumos: insRes.error ? [] : insRes.data || [],
    equipe: eqRes.error ? [] : eqRes.data || []
  };
}

export async function listarEstabelecimentosSupabase() {
  const { data, error } = await sb.from("estabelecimentos").select("*").order("id", { ascending: true });
  if (error) throw error;
  return data || [];
}

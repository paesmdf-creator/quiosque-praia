import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const SUPABASE_URL = "https://blnrlwqazfvtbtqbadnd.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_q2ZR47lLDti-QxcCLsfCtw_guDx1Bsy";
export const SUPER_ADMIN_ID = "bfb3eecc-daa4-42c2-86bd-1566cf801c1f";
export const SUPER_ADMIN_EMAIL = "paesmdf@gmail.com";
export const TOLERANCIA_ASSINATURA_DIAS = 5;
export const COMISSAO_PADRAO_PCT = 10;

export const sb = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

export const INSUMOS_PADRAO = [
  { id: "ins-cerv-1", nome: "Cerveja / Chopp", categoria: "Bebidas", unidade: "un", saldo: 48, minimo: 12, consumido: 0 },
  { id: "ins-ref-1", nome: "Refrigerante / Água", categoria: "Bebidas", unidade: "un", saldo: 60, minimo: 15, consumido: 0 },
  { id: "ins-por-1", nome: "Batata / Porções", categoria: "Cozinha", unidade: "kg", saldo: 15, minimo: 3, consumido: 0 },
  { id: "ins-por-2", nome: "Peixe / Camarão", categoria: "Cozinha", unidade: "kg", saldo: 10, minimo: 2, consumido: 0 }
];

export const EQUIPE_PADRAO = [
  { id: "eq-caixa", nome: "Caixa Principal", funcao: "Caixa", pin: "0000", comissaoPct: 0, ativo: true },
  { id: "eq-garcom-1", nome: "Atendente 01", funcao: "Garçom", pin: "1234", comissaoPct: 10, ativo: true }
];

export function sanitizarLojaId(raw) {
  const limpo = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return limpo || "quiosque-beira-mar";
}

export function avaliarAssinatura(statusAssinatura, dataRenovacaoISO) {
  const statusNorm = String(statusAssinatura || "ativo").toLowerCase();
  if (statusNorm === "bloqueado" || statusNorm === "inativo") {
    return {
      permitida: false,
      emTolerancia: false,
      mensagem: "Assinatura suspensa ou bloqueada. Entre em contato com o suporte."
    };
  }

  if (!dataRenovacaoISO || !/^\d{4}-\d{2}-\d{2}$/.test(dataRenovacaoISO)) {
    return { permitida: true, emTolerancia: false, mensagem: "" };
  }

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const venc = new Date(`${dataRenovacaoISO}T00:00:00`);
  const diasAtraso = Math.floor((hoje - venc) / (1000 * 60 * 60 * 24));

  if (diasAtraso <= 0) {
    return { permitida: true, emTolerancia: false, mensagem: "" };
  }

  if (diasAtraso <= TOLERANCIA_ASSINATURA_DIAS) {
    const restam = TOLERANCIA_ASSINATURA_DIAS - diasAtraso;
    return {
      permitida: true,
      emTolerancia: true,
      mensagem: `Assinatura vencida há ${diasAtraso} dia(s). Prazo de tolerância de 5 dias ativo (${restam} dia(s) restante(s)).`
    };
  }

  return {
    permitida: false,
    emTolerancia: false,
    mensagem: `Assinatura vencida há ${diasAtraso} dia(s) — tolerância de 5 dias encerrada.`
  };
}

export async function verificarSessaoESuperAdmin() {
  const { data, error } = await sb.auth.getUser();
  if (error || !data?.user) {
    return { user: null, isSuperAdmin: false };
  }

  const user = data.user;
  const emailMatch = String(user.email || "").toLowerCase() === SUPER_ADMIN_EMAIL;
  const idMatch = user.id === SUPER_ADMIN_ID;

  let adminDb = false;
  try {
    const { data: row } = await sb
      .from("platform_admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();
    adminDb = Boolean(row?.user_id);
  } catch {
    adminDb = false;
  }

  return {
    user,
    isSuperAdmin: Boolean(adminDb || (emailMatch && idMatch))
  };
}

export function autenticarMembroEquipe(equipe = [], pinDigitado = "", membroSugeridoId = "") {
  const pinLimpo = String(pinDigitado || "").trim();
  if (!pinLimpo) return null;
  const ativos = (Array.isArray(equipe) ? equipe : []).filter((m) => m.ativo !== false);

  if (membroSugeridoId) {
    const direto = ativos.find((m) => String(m.id) === String(membroSugeridoId));
    if (direto && String(direto.pin || "").trim() === pinLimpo) {
      return direto;
    }
  }

  return ativos.find((m) => String(m.pin || "").trim() === pinLimpo) || null;
}

export function avaliarEstoqueVenda(itensVenda = [], cardapio = [], insumos = []) {
  const criticos = [];
  const baixos = [];

  (Array.isArray(itensVenda) ? itensVenda : []).forEach((venda) => {
    const itemCard = (cardapio || []).find(
      (c) => String(c.id) === String(venda.itemId || venda.id) || c.nome === venda.nome
    );
    if (!itemCard || !itemCard.insumoId || !(Number(itemCard.baixaPorVenda) > 0)) return;

    const ins = (insumos || []).find((i) => String(i.id) === String(itemCard.insumoId));
    if (!ins) return;

    const qtdNecessaria = Number(itemCard.baixaPorVenda) * Number(venda.qtd || venda.quantidade || 1);
    const saldo = Number(ins.saldo || 0);
    const minimo = Number(ins.minimo || 0);

    if (saldo < qtdNecessaria) {
      criticos.push(`${ins.nome} (saldo ${saldo} ${ins.unidade}, precisa ${qtdNecessaria} ${ins.unidade})`);
    } else if (saldo - qtdNecessaria <= minimo) {
      baixos.push(`${ins.nome} (restará ${(saldo - qtdNecessaria).toFixed(2)} ${ins.unidade} • mín. ${minimo})`);
    }
  });

  return { criticos, baixos };
}

export function aplicarBaixaInsumosPorVenda(itensVenda = [], cardapio = [], insumos = []) {
  const copia = (Array.isArray(insumos) ? insumos : []).map((i) => ({ ...i }));
  (Array.isArray(itensVenda) ? itensVenda : []).forEach((venda) => {
    const itemCard = (cardapio || []).find(
      (c) => String(c.id) === String(venda.itemId || venda.id) || c.nome === venda.nome
    );
    if (!itemCard || !itemCard.insumoId || !(Number(itemCard.baixaPorVenda) > 0)) return;

    const idx = copia.findIndex((i) => String(i.id) === String(itemCard.insumoId));
    if (idx < 0) return;

    const baixa = Number(itemCard.baixaPorVenda) * Number(venda.qtd || venda.quantidade || 1);
    copia[idx].saldo = Math.max(0, Number((Number(copia[idx].saldo || 0) - baixa).toFixed(2)));
    copia[idx].consumido = Number((Number(copia[idx].consumido || 0) + baixa).toFixed(2));
  });
  return copia;
}

export function estornarInsumoPorCancelamento(itemCancelado, cardapio = [], insumos = []) {
  const copia = (Array.isArray(insumos) ? insumos : []).map((i) => ({ ...i }));
  if (!itemCancelado) return copia;

  const itemCard = (cardapio || []).find(
    (c) => String(c.id) === String(itemCancelado.itemId || itemCancelado.id) || c.nome === itemCancelado.nome
  );
  if (!itemCard || !itemCard.insumoId || !(Number(itemCard.baixaPorVenda) > 0)) return copia;

  const estorno = Number(itemCard.baixaPorVenda) * Number(itemCancelado.qtd || itemCancelado.quantidade || 1);
  const idx = copia.findIndex((i) => String(i.id) === String(itemCard.insumoId));
  if (idx >= 0) {
    copia[idx].saldo = Number((Number(copia[idx].saldo || 0) + estorno).toFixed(2));
    copia[idx].consumido = Math.max(0, Number((Number(copia[idx].consumido || 0) - estorno).toFixed(2)));
  }
  return copia;
}

export function calcularTotaisComandaComissao(itensMesa = [], cfgMesa = null) {
  const ativos = (Array.isArray(itensMesa) ? itensMesa : []).filter((x) => x.status !== "cancelado");
  const subtotal = ativos.reduce(
    (acc, it) => acc + Number(it.preco || 0) * Number(it.qtd || it.quantidade || 1),
    0
  );
  const ativa = cfgMesa ? cfgMesa.ativa !== false : true;
  const percentual = Number.isFinite(Number(cfgMesa?.percentual))
    ? Math.max(0, Number(cfgMesa.percentual))
    : COMISSAO_PADRAO_PCT;
  const comissao = ativa ? Number(((subtotal * percentual) / 100).toFixed(2)) : 0;
  const totalGeral = Number((subtotal + comissao).toFixed(2));

  return {
    subtotal,
    ativa,
    percentual,
    comissao,
    totalGeral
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
      item_nome: it.nome,
      categoria_nome: it.categoria || "Geral",
      preco_unitario: Number(it.preco || 0),
      qtd: Number(it.qtd || it.quantidade || 1),
      responsavel: it.responsavel || (evento.tipo === "pedido_qr" ? "Cliente QR" : "Equipe"),
      pago_na_hora: Boolean(it.pagoNaHora),
      status: "ativo"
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
    const { error } = await sb.from("itens_cardapio").upsert(
      [
        {
          loja_id: lojaId,
          categoria_nome: p.categoria || "Geral",
          nome: p.nome,
          preco: Number(p.preco || 0),
          ativo: true,
          atualizado_em: new Date().toISOString()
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
    const { error } = await sb.from("estabelecimentos").upsert(
      [
        {
          id: targetId,
          nome: l?.nomeEstabelecimento || p.nome || targetId,
          subtitulo: l?.subtitulo || "Cardápio digital e comanda compartilhada da mesa",
          qtd_mesas: Number(l?.qtdMesas || 100) + Number(l?.mesasExtras || 0),
          plano: dbState?.planoAdmin || "Profissional (100 mesas + extras)",
          status_assinatura: dbState?.statusAssinatura || "ativo",
          atualizado_em: new Date().toISOString()
        }
      ],
      { onConflict: "id" }
    );
    if (error) throw error;
    return true;
  }

  return true;
}

export async function carregarLojaSupabase(lojaId) {
  const idLimpo = sanitizarLojaId(lojaId);
  const [estRes, itensRes, fechadasRes, despRes, fechExpRes] = await Promise.all([
    sb.from("estabelecimentos").select("*").eq("id", idLimpo).maybeSingle(),
    sb.from("itens_cardapio").select("*").eq("loja_id", idLimpo).eq("ativo", true),
    sb.from("comandas_fechadas").select("*").eq("loja_id", idLimpo).order("fechado_em", { ascending: true }),
    sb.from("despesas").select("*").eq("loja_id", idLimpo).order("criado_em", { ascending: true }),
    sb.from("fechamentos_expediente").select("*").eq("loja_id", idLimpo).order("criado_em", { ascending: true })
  ]);

  if (estRes.error || itensRes.error || fechadasRes.error || despRes.error || fechExpRes.error) {
    throw new Error("Erro ao consultar dados da loja no Supabase.");
  }

  return {
    estabelecimento: estRes.data || null,
    itensCardapio: itensRes.data || [],
    comandasFechadas: fechadasRes.data || [],
    despesas: despRes.data || [],
    fechamentosExpediente: fechExpRes.data || []
  };
}

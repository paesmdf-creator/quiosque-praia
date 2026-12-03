import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const SUPABASE_URL = "https://blnrlwqazfvtbtqbadnd.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_q2ZR47lLDti-QxcCLsfCtw_guDx1Bsy";
export const SUPER_ADMIN_ID = "bfb3eecc-daa4-42c2-86bd-1566cf801c1f";
export const SUPER_ADMIN_EMAIL = "paesmdf@gmail.com";
export const TOLERANCIA_ASSINATURA_DIAS = 5;

export const sb = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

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
      qtd: Number(it.qtd || 1),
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

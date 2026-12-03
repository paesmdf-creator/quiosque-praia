import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://blnrlwqazfvtbtqbadnd.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_q2ZR47lLDti-QxcCLsfCtw_guDx1Bsy";
const SUPER_ADMIN_ID = "bfb3eecc-daa4-42c2-86bd-1566cf801c1f";
const SUPER_ADMIN_EMAIL = "paesmdf@gmail.com";

export const sb = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const TOLERANCIA_ASSINATURA_DIAS = 5;

export function sanitizarLojaId(raw) {
  const limpo = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return limpo || "quiosque-beira-mar";
}

export function avaliarAssinaturaComTolerancia(statusAssinatura, dataRenovacaoISO) {
  if (statusAssinatura === "bloqueado" || statusAssinatura === "inativo") {
    return { permitida: false, emTolerancia: false, motivo: "Assinatura bloqueada no sistema." };
  }
  if (!dataRenovacaoISO || !/^\d{4}-\d{2}-\d{2}$/.test(dataRenovacaoISO)) {
    return { permitida: true, emTolerancia: false, motivo: "Sem data de vencimento definida." };
  }

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const vencimento = new Date(`${dataRenovacaoISO}T00:00:00`);
  const diasAtraso = Math.floor((hoje - vencimento) / (1000 * 60 * 60 * 24));

  if (diasAtraso <= 0) {
    return { permitida: true, emTolerancia: false, motivo: "Assinatura em dia." };
  }
  if (diasAtraso <= TOLERANCIA_ASSINATURA_DIAS) {
    return {
      permitida: true,
      emTolerancia: true,
      motivo: `Vencida há ${diasAtraso} dia(s) — dentro da tolerância de ${TOLERANCIA_ASSINATURA_DIAS} dias.`
    };
  }
  return {
    permitida: false,
    emTolerancia: false,
    motivo: `Vencida há ${diasAtraso} dia(s) (tolerância de ${TOLERANCIA_ASSINATURA_DIAS} dias encerrada).`
  };
}

export async function verificarSuperAdmin() {
  const { data: authData, error: authErr } = await sb.auth.getUser();
  if (authErr || !authData?.user) {
    return { isSuperAdmin: false, user: null };
  }

  const user = authData.user;
  const emailMatch = String(user.email || "").toLowerCase() === SUPER_ADMIN_EMAIL;
  const idMatch = user.id === SUPER_ADMIN_ID;

  const { data: adminRow } = await sb
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  return {
    isSuperAdmin: Boolean(adminRow?.user_id || (emailMatch && idMatch)),
    user
  };
}

export async function enfileirarEventoSupabase(evento, dadosDbAtual) {
  if (!evento || !sb) return false;
  const lojaId = sanitizarLojaId(evento.lojaId || dadosDbAtual?.idEstabelecimento);
  const p = evento.payload || {};
  const idEvento = evento.id;

  if (evento.tipo === "pedido_qr" || evento.tipo === "lancamento_fisico") {
    const itensMesa = (dadosDbAtual?.dadosPorLoja?.[lojaId]?.comandas?.[p.mesa] || []).filter(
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
    const l = dadosDbAtual?.dadosPorLoja?.[targetId];
    const { error } = await sb.from("estabelecimentos").upsert(
      [
        {
          id: targetId,
          nome: l?.nomeEstabelecimento || p.nome || targetId,
          subtitulo: l?.subtitulo || "Cardápio digital e comanda compartilhada da mesa",
          qtd_mesas: Number(l?.qtdMesas || 100) + Number(l?.mesasExtras || 0),
          plano: dadosDbAtual?.planoAdmin || "Profissional (100 mesas + extras)",
          status_assinatura: dadosDbAtual?.statusAssinatura || "ativo",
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

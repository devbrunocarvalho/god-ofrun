export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Método não permitido." });
  }

  try {
    const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

    if (!STRIPE_SECRET_KEY || !STRIPE_SECRET_KEY.startsWith("sk_live_")) {
      return res.status(500).json({
        error: "Stripe de produção não configurada."
      });
    }

    const sessionId = req.query?.session_id;

    if (!sessionId || !String(sessionId).startsWith("cs_")) {
      return res.status(400).json({ error: "Sessão inválida." });
    }

    const response = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${STRIPE_SECRET_KEY}`
        }
      }
    );

    const session = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: session?.error?.message || "Não foi possível verificar o pagamento."
      });
    }

    return res.status(200).json({
      id: session.id,
      payment_status: session.payment_status,
      status: session.status,
      customer_email: session.customer_details?.email || session.customer_email || null,
      customer_name: session.customer_details?.name || session.metadata?.participant_name || null,
      reference_id: session.client_reference_id || session.metadata?.reference_id || null,
      kit: session.metadata?.kit || null
    });
  } catch (error) {
    console.error("Erro ao verificar sessão Stripe:", error);
    return res.status(500).json({ error: "Erro ao verificar pagamento." });
  }
}

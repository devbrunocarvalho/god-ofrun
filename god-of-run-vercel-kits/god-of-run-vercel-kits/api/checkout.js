const KITS = {
  medalha: {
    name: "God of Run - Kit Medalha - Medusa 100 km",
    unit_amount: 6000,
    reference_id: "MEDUSA-100K-MEDALHA"
  },
  camisa_medalha: {
    name: "God of Run - Kit Camisa + Medalha - Medusa 100 km",
    unit_amount: 12000,
    reference_id: "MEDUSA-100K-CAMISA-MEDALHA"
  }
};

const clean = (value = "") => String(value).trim();

function setParam(params, key, value) {
  if (value !== undefined && value !== null && value !== "") {
    params.set(key, String(value));
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Método não permitido." });
  }

  try {
    const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
    const SITE_URL = process.env.SITE_URL;

    if (!STRIPE_SECRET_KEY) {
      return res.status(500).json({
        error: "STRIPE_SECRET_KEY não configurada na Vercel."
      });
    }

    // Esta versão foi preparada para produção.
    // Evita publicar sem querer usando chave de teste.
    if (!STRIPE_SECRET_KEY.startsWith("sk_live_")) {
      return res.status(500).json({
        error: "A STRIPE_SECRET_KEY precisa ser uma chave de produção (sk_live_...)."
      });
    }

    if (!SITE_URL) {
      return res.status(500).json({
        error: "SITE_URL não configurada na Vercel."
      });
    }

    const customer = req.body || {};
    const selectedKit = KITS[customer.kit];

    if (!selectedKit) {
      return res.status(400).json({ error: "Kit inválido." });
    }

    if (
      !customer.name ||
      !customer.email ||
      !customer.tax_id ||
      !customer.phone ||
      !customer.address?.postal_code ||
      !customer.address?.city ||
      !customer.address?.state ||
      !customer.address?.street ||
      !customer.address?.number
    ) {
      return res.status(400).json({
        error: "Preencha todos os dados obrigatórios."
      });
    }

    if (customer.kit === "camisa_medalha" && !customer.shirt_size) {
      return res.status(400).json({
        error: "Selecione o tamanho da camisa."
      });
    }

    const referenceId = `GODRUN-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)
      .toUpperCase()}`;

    const normalizedSiteUrl = SITE_URL.replace(/\/+$/, "");

    const params = new URLSearchParams();

    // Checkout
    params.set("mode", "payment");
    params.set("client_reference_id", referenceId);
    params.set("customer_email", clean(customer.email));
    params.set("locale", "pt-BR");
    params.set("automatic_payment_methods[enabled]", "true");
    params.set("success_url", `${normalizedSiteUrl}/sucesso.html?session_id={CHECKOUT_SESSION_ID}`);
    params.set("cancel_url", `${normalizedSiteUrl}/#inscricao`);

    // Produto
    params.set("line_items[0][price_data][currency]", "brl");
    params.set("line_items[0][price_data][unit_amount]", String(selectedKit.unit_amount));
    params.set("line_items[0][price_data][product_data][name]", selectedKit.name);
    params.set("line_items[0][quantity]", "1");

    // Dados da inscrição no Checkout Session
    const metadata = {
      reference_id: referenceId,
      kit: customer.kit,
      kit_reference: selectedKit.reference_id,
      participant_name: clean(customer.name),
      participant_email: clean(customer.email),
      participant_phone: clean(customer.phone),
      participant_cpf: clean(customer.tax_id),
      shirt_size: customer.shirt_size || "",
      postal_code: clean(customer.address.postal_code),
      city: clean(customer.address.city),
      state: clean(customer.address.state).toUpperCase(),
      street: clean(customer.address.street),
      number: clean(customer.address.number),
      complement: clean(customer.address.complement || "")
    };

    Object.entries(metadata).forEach(([key, value]) => {
      setParam(params, `metadata[${key}]`, value);
      // Duplica os dados essenciais no PaymentIntent para facilitar consulta no Dashboard.
      setParam(params, `payment_intent_data[metadata][${key}]`, value);
    });

    const stripeResponse = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: params.toString()
    });

    const data = await stripeResponse.json();

    if (!stripeResponse.ok) {
      console.error("Stripe Checkout error:", data);
      return res.status(stripeResponse.status).json({
        error:
          data?.error?.message ||
          "A Stripe recusou a criação do checkout."
      });
    }

    if (!data.url) {
      return res.status(502).json({
        error: "Checkout criado, mas a Stripe não retornou a URL de pagamento."
      });
    }

    return res.status(200).json({
      checkout_id: data.id,
      reference_id: referenceId,
      kit: customer.kit,
      amount: selectedKit.unit_amount,
      pay_url: data.url
    });
  } catch (error) {
    console.error("Erro ao criar Stripe Checkout:", error);
    return res.status(500).json({
      error: "Erro interno ao criar o checkout."
    });
  }
}

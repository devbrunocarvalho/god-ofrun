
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

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Método não permitido." });
  }

  try {
    const PAGBANK_TOKEN = process.env.PAGBANK_TOKEN;
    const PAGBANK_API_BASE =
      process.env.PAGBANK_API_BASE || "https://sandbox.api.pagseguro.com";
    const SITE_URL = process.env.SITE_URL;

    if (!PAGBANK_TOKEN) {
      return res.status(500).json({
        error: "PAGBANK_TOKEN não configurado na Vercel."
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
      !customer.phone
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

    const clean = (value = "") => String(value).trim();
    const referenceId = `GODRUN-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)
      .toUpperCase()}`;

    const payload = {
      reference_id: referenceId,
      customer: {
        name: clean(customer.name),
        email: clean(customer.email),
        tax_id: clean(customer.tax_id),
        phones: [
          {
            country: "55",
            area: customer.phone.slice(0, 2),
            number: customer.phone.slice(2),
            type: "MOBILE"
          }
        ]
      },
      items: [
        {
          reference_id: selectedKit.reference_id,
          name: selectedKit.name,
          quantity: 1,
          unit_amount: selectedKit.unit_amount
        }
      ],
      payment_methods: [
        { type: "PIX" },
        {
          type: "CREDIT_CARD",
          brands: ["VISA", "MASTERCARD", "ELO", "AMEX", "HIPERCARD"]
        }
      ],
      payment_methods_configs: [
        {
          type: "CREDIT_CARD",
          config_options: [
            { option: "INSTALLMENTS_LIMIT", value: "3" }
          ]
        }
      ],
      redirect_url: `${SITE_URL}/sucesso.html`,
      return_url: `${SITE_URL}/`,
      notification_urls: [`${SITE_URL}/api/webhook`]
    };

  // LOG TEMPORÁRIO PARA HOMOLOGAÇÃO PAGBANK
// Só registra quando estivermos no Sandbox.
// O token NÃO é registrado.
if (PAGBANK_API_BASE.includes("sandbox")) {
  console.log("=== PAGBANK HOMOLOGACAO - REQUEST ===");
  console.log(
    JSON.stringify(
      {
        method: "POST",
        endpoint: `${PAGBANK_API_BASE}/checkouts`,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: "Bearer [TOKEN OCULTO]"
        },
        body: payload
      },
      null,
      2
    )
  );
}

const response = await fetch(`${PAGBANK_API_BASE}/checkouts`, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${PAGBANK_TOKEN}`,
    "Content-Type": "application/json",
    Accept: "application/json"
  },
  body: JSON.stringify(payload)
});

const data = await response.json();

if (PAGBANK_API_BASE.includes("sandbox")) {
  console.log("=== PAGBANK HOMOLOGACAO - RESPONSE ===");
  console.log(
    JSON.stringify(
      {
        status: response.status,
        statusText: response.statusText,
        body: data
      },
      null,
      2
    )
  );
}

    if (!response.ok) {
      console.error("PagBank checkout error:", data);
      return res.status(response.status).json({
        error: "O PagBank recusou a criação do checkout.",
        details:
          process.env.NODE_ENV === "development"
            ? data
            : undefined
      });
    }

    const payLink =
      data.links?.find((link) =>
        ["PAY", "PAYMENT"].includes(link.rel)
      )?.href ||
      data.links?.find((link) => link.href)?.href;

    if (!payLink) {
      return res.status(502).json({
        error: "Checkout criado, mas sem URL de pagamento."
      });
    }

    return res.status(200).json({
      checkout_id: data.id,
      reference_id: referenceId,
      kit: customer.kit,
      amount: selectedKit.unit_amount,
      pay_url: payLink
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: "Erro interno ao criar o checkout."
    });
  }
}

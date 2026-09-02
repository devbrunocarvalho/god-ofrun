
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Método não permitido." });
  }

  try {
    // Em produção:
    // 1) valide a autenticidade do webhook conforme a documentação vigente do PagBank;
    // 2) identifique a cobrança/pedido;
    // 3) atualize seu banco apenas quando o pagamento estiver efetivamente aprovado;
    // 4) torne o processamento idempotente.
    console.log("Webhook PagBank:", JSON.stringify(req.body));

    return res.status(204).end();
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: "Falha ao processar webhook."
    });
  }
}

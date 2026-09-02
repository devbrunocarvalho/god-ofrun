
const form = document.getElementById("registrationForm");
const statusEl = document.getElementById("formStatus");
const payButton = document.getElementById("payButton");
const shirtField = document.getElementById("shirtSizeField");
const shirtSelect = form.querySelector('[name="shirt_size"]');

const onlyDigits = (value) => value.replace(/\D/g, "");

const formatBRL = (cents) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
  }).format(cents / 100);

const cpfInput = form.querySelector('[name="tax_id"]');
cpfInput.addEventListener("input", (e) => {
  let v = onlyDigits(e.target.value).slice(0, 11);
  v = v.replace(/(\d{3})(\d)/, "$1.$2")
       .replace(/(\d{3})(\d)/, "$1.$2")
       .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  e.target.value = v;
});

const cepInput = form.querySelector('[name="postal_code"]');
cepInput.addEventListener("input", (e) => {
  let v = onlyDigits(e.target.value).slice(0, 8);
  if (v.length > 5) v = v.replace(/(\d{5})(\d+)/, "$1-$2");
  e.target.value = v;
});

form.querySelectorAll('input[name="kit"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    const selected = form.querySelector('input[name="kit"]:checked');
    if (!selected) return;

    const isShirtKit = selected.value === "camisa_medalha";
    shirtSelect.required = isShirtKit;
    shirtField.style.opacity = isShirtKit ? "1" : ".55";

    if (!isShirtKit) {
      shirtSelect.value = "";
    }

    payButton.textContent = `IR PARA O PAGAMENTO • ${formatBRL(Number(selected.dataset.price))}`;
  });
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  statusEl.textContent = "";

  const selectedKit = form.querySelector('input[name="kit"]:checked');

  if (!selectedKit) {
    statusEl.textContent = "Escolha um kit para continuar.";
    return;
  }

  if (selectedKit.value === "camisa_medalha" && !shirtSelect.value) {
    statusEl.textContent = "Selecione o tamanho da camisa.";
    shirtSelect.focus();
    return;
  }

  payButton.disabled = true;
  payButton.textContent = "CRIANDO PAGAMENTO...";

  const raw = Object.fromEntries(new FormData(form).entries());

  const payload = {
    kit: selectedKit.value,
    name: raw.name,
    email: raw.email,
    phone: onlyDigits(raw.phone),
    tax_id: onlyDigits(raw.tax_id),
    shirt_size: raw.shirt_size || null,
    address: {
      postal_code: onlyDigits(raw.postal_code),
      city: raw.city,
      state: raw.state.toUpperCase(),
      street: raw.address,
      number: raw.number,
      complement: raw.complement || ""
    }
  };

  try {
    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Não foi possível criar o pagamento.");
    }

    if (!data.pay_url) {
      throw new Error("O PagBank não retornou um link de pagamento.");
    }

    window.location.href = data.pay_url;
  } catch (error) {
    console.error(error);
    statusEl.textContent = error.message;
    payButton.disabled = false;
    payButton.textContent = `IR PARA O PAGAMENTO • ${formatBRL(Number(selectedKit.dataset.price))}`;
  }
});

# God of Run — versão GitHub + Vercel

Projeto preparado para publicação direta na Vercel.

## Estrutura

- `index.html` — página principal
- `styles.css` — layout mobile first
- `app.js` — formulário e chamada do checkout
- `sucesso.html` — retorno do pagamento
- `assets/` — logo, vídeo, medalha e patrocinadores
- `api/checkout.js` — função serverless que cria o checkout no PagBank
- `api/webhook.js` — função serverless para notificações do PagBank
- `vercel.json` — configuração da Vercel
- `.env.example` — exemplo das variáveis necessárias

## Como subir no GitHub

1. Crie um novo repositório.
2. Envie todos os arquivos desta pasta para o repositório.
3. Não envie `.env` nem tokens reais.

## Como publicar na Vercel

1. Entre na Vercel.
2. Clique em `Add New Project`.
3. Importe seu repositório GitHub.
4. Framework Preset: `Other`.
5. Build Command: deixe vazio.
6. Output Directory: deixe vazio.
7. Adicione as variáveis em `Settings > Environment Variables`:

   - `PAGBANK_TOKEN`
   - `PAGBANK_API_BASE`
   - `SITE_URL`

## Para testar no Sandbox

Use:

`PAGBANK_API_BASE=https://sandbox.api.pagseguro.com`

e um token Sandbox.

A `SITE_URL` deve ser a URL publicada na Vercel, por exemplo:

`https://god-of-run.vercel.app`

## Produção

Antes de trocar para produção:

- finalize testes no Sandbox;
- implemente banco de dados;
- confirme o webhook e validação da assinatura/autenticidade conforme a documentação vigente do PagBank;
- marque inscrição como confirmada somente após retorno aprovado;
- adicione regulamento, privacidade e política de cancelamento;
- teste uma compra real de pequeno valor;
- troque o endpoint/token para produção.

## Segurança

Nunca coloque `PAGBANK_TOKEN` em `index.html`, `app.js`, GitHub público ou qualquer JavaScript do navegador.


## Kits atuais

- Kit Medalha: R$ 60,00
- Kit Camisa + Medalha: R$ 120,00

O valor enviado ao PagBank é definido no backend em `api/checkout.js`.
Nunca confie em preço enviado pelo navegador.

# ⛏️ Garimpo: radar de imóveis abaixo do mercado

> **Os imóveis mais baratos do Brasil, garimpados a cada 3 dias.**

SaaS para investidores: um robô varre a internet a cada 3 dias, junta imóveis à venda abaixo do valor de mercado e dá a cada um uma nota de 0 a 100 (o **Score Garimpo**). O assinante nunca vê de onde o imóvel veio. Só o administrador vê a fonte original.

Stack: Next.js 15 · React 19 · Tailwind v4 · Supabase (Auth com e-mail/senha e Google, Postgres com RLS) · GitHub Actions (coleta) · Vercel (hospedagem). Tudo cabe nos planos gratuitos.

---

## O que tem no MVP

| Para o investidor | Para você (admin) |
|---|---|
| **Oportunidades**: busca com filtros (estado, cidade, tipo, preço, desconto, quartos, modalidade, financiável, FGTS), 6 ordenações e paginação | **Painel de validação**: usuários, ativos em 7 dias, cadastros por dia, quantos querem assinar e receita potencial |
| **Score Garimpo (0 a 100)** com a explicação de cada ponto | **Fonte original de cada imóvel** (só admin, protegida por RLS no banco) com link para o anúncio |
| **Achados da semana** e o selo "X novidades desde a sua última visita" | Ocultar ou destacar imóveis |
| **Detalhe do imóvel**: comparação do R$/m² com a mediana da região, valor de mercado estimado, margem potencial e histórico de preço | Histórico das coletas: coletados, novos, saíram do ar, baixaram de preço, alertas enviados |
| **Calculadora do investidor**: revenda (ITBI, cartório, leiloeiro, reforma, corretagem, IR, comparação com o CDI) e aluguel (yield e payback) | Botão "Rodar coleta agora" |
| **Checklist antes do lance**: matrícula, edital, ocupação, débitos... | Métricas de engajamento e imóveis mais vistos |
| **Radar**: buscas salvas com **alerta por e-mail** quando surge imóvel novo | |
| **Carteira**: kanban de negociação (radar → análise → visita → proposta → comprado) com anotações | |
| **Mapa das barganhas**: estados por volume e desconto médio | |
| **Planos**: página de preços com "reservar preço de fundador" (mede a intenção de pagar **sem cobrar nada**) | |

### Como a fonte fica escondida
- O imóvel recebe um código próprio (`GRM-XXXXXXXX`), gerado por hash. Não dá para deduzir o id original a partir dele.
- URL, id e dados brutos da fonte ficam na tabela `listing_sources`, que **só administradores conseguem ler** (regra de RLS no Postgres, não só na interface).
- Descrições e endereços passam por uma limpeza que remove nomes da fonte e links.
- **Não usamos fotos da fonte**: o link da imagem revelaria a origem. Cada imóvel ganha uma ilustração própria, gerada pelo tipo.

### Score Garimpo
| Critério | Peso |
|---|---|
| Desconto sobre a avaliação oficial (60% ou mais = nota máxima) | 45 |
| Preço/m² contra a mediana da cidade para o mesmo tipo (40% abaixo = nota máxima) | 30 |
| Aceita financiamento (8) e FGTS (4) | 12 |
| Modalidade: compra direta > venda online > licitação > leilão | 8 |
| O preço acabou de cair | 5 |

Código em `src/lib/score.ts`, com testes em `tests/`.

---

## Ver funcionando agora (modo demonstração)

Sem nenhuma configuração, o site roda com cerca de 520 imóveis fictícios e login liberado:

```bash
cd garimpo
npm install
npm run dev        # http://localhost:3000
```

## Colocar no ar (cerca de 20 minutos, custo zero)

### 1. Supabase
1. Crie um projeto em https://supabase.com (região São Paulo).
2. No **SQL Editor**, cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. Em **Authentication → Providers**:
   - **Email**: ligado.
   - **Google**: crie um OAuth Client (tipo Web) no Google Cloud Console, use como redirect URI a URL de callback que o Supabase mostra, cole o Client ID e o Secret e ative.
4. Em **Authentication → URL Configuration**: Site URL = `https://SEU-APP.vercel.app`; Redirect URLs = `https://SEU-APP.vercel.app/auth/callback`.

### 2. Vercel
1. Importe o repositório e defina **Root Directory = `garimpo`**.
2. Em Environment Variables, adicione `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL` e `NEXT_PUBLIC_GOOGLE_AUTH=true` (detalhes em `.env.example`).
3. Clique em Deploy.

### 3. Vire administrador
Crie sua conta no site e rode no SQL Editor:
```sql
update public.profiles set role = 'admin' where email = 'SEU@EMAIL.com';
```

### 4. Coleta automática a cada 3 dias
O workflow `.github/workflows/garimpo-scrape.yml` (na raiz do repositório) roda sozinho a cada 3 dias. Em **GitHub → Settings → Secrets and variables → Actions**, crie:

| Secret | Valor |
|---|---|
| `GARIMPO_SUPABASE_URL` | Project URL |
| `GARIMPO_SUPABASE_SERVICE_ROLE_KEY` | service_role key |
| `GARIMPO_SITE_URL` | `https://SEU-APP.vercel.app` |
| `GARIMPO_RESEND_API_KEY` | (opcional) chave do Resend, para os alertas por e-mail |
| `GARIMPO_ALERT_FROM_EMAIL` | (opcional) `Garimpo <alertas@seudominio.com.br>` |

Para a primeira coleta, vá em **Actions → Garimpo · coleta → Run workflow**.

Quer testar o banco antes da primeira coleta real? Rode `npm run seed:demo` (com as variáveis no `.env.local`) para carregar os imóveis fictícios, e `npm run seed:demo -- --clean` para removê-los depois.

---

## Fontes de imóveis

A primeira fonte é a **lista pública de imóveis à venda da Caixa** (CSV oficial por estado, com preço, valor de avaliação e desconto), ideal para encontrar imóveis abaixo do mercado. O coletor:
- baixa os 27 estados com novas tentativas e pausa entre eles;
- calcula a mediana regional de R$/m² e o Score;
- grava imóveis novos, atualiza preços (gerando histórico e o selo "baixou") e marca como "saiu do ar" os que sumiram. Por segurança, não remove nada se mais da metade sumir de uma vez (sinal de falha na fonte);
- envia os alertas dos radares.

**Para adicionar um novo portal**, crie um adaptador em `src/lib/ingest/` que implemente `SourceAdapter` (veja `caixa.ts`) e inclua-o em `scripts/scrape.ts`.

> ⚖️ Antes de incluir qualquer portal, leia os termos de uso e o `robots.txt` dele. Muitos proíbem coleta automatizada e a republicação de textos e fotos. Prefira fontes públicas e oficiais (bancos, leilões judiciais, editais) ou parcerias e APIs. Os textos do site dizem que os dados vêm de fontes públicas e pedem ao usuário que confirme tudo antes de comprar.

## Quando for cobrar
- `profiles.plan` já existe (`beta`, `free`, `pro`, `founder`). Hoje todo mundo entra como `beta` (acesso total).
- `NEXT_PUBLIC_PAYWALL=true` faz o usuário `free` ver só 6 imóveis, com os demais borrados e um botão para desbloquear.
- Quem clicou em "quero assinar" fica em `profiles.interested_plan`: é a sua lista de lançamento.
- Próximo passo: Stripe ou Mercado Pago Checkout, com um webhook que atualiza `profiles.plan`.

## Comandos
```bash
npm run dev          # desenvolvimento
npm test             # testes do parser e do Score
npm run scrape       # coleta (SCRAPE_UFS=PR,SC para só alguns estados; DRY_RUN=1 para simular)
npm run seed:demo    # popula o Supabase com dados fictícios
npm run build        # build de produção
```

## Estrutura
```
garimpo/
├─ supabase/schema.sql        tabelas, RLS e funções
├─ scripts/                   coletor (scrape.ts), seed e pipeline de gravação e alertas
├─ src/lib/ingest/            adaptadores de fonte, normalização e mediana regional
├─ src/lib/score.ts           Score Garimpo
├─ src/lib/data.ts            acesso a dados (Supabase ou modo demo)
├─ src/app/(app)/             telas logadas: imoveis, carteira, radar, mapa, admin
└─ src/app/                   landing, planos, login e cadastro
```

## Telas
| | |
|---|---|
| ![Início](docs/screenshots/home.png) | ![Oportunidades](docs/screenshots/imoveis.png) |
| ![Imóvel](docs/screenshots/detalhe.png) | ![Admin](docs/screenshots/admin.png) |
| ![Carteira](docs/screenshots/carteira.png) | ![Mapa](docs/screenshots/mapa.png) |

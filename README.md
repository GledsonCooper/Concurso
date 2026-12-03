# Simulados — Agente Administrativo · Prefeitura de Curitiba (FAFIPA)

Plataforma web de simulados com 715 questões (400 FAFIPA + 315 da apostila), explicação de todas as alternativas, login, histórico, dashboard e análise de desempenho.

Stack: Next.js 15 · React 19 · Tailwind v4 · Supabase (Auth + Postgres) · hospedagem gratuita na Vercel.

---

## Publicar (cerca de 15 minutos, custo zero)

### 1. Supabase (banco + login)
1. Crie uma conta em https://supabase.com e um projeto (região **South America (São Paulo)**).
2. Abra **SQL Editor**, cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. Em **Authentication → Sign In / Providers**, deixe **Email** habilitado.
   - Opcional: desative "Confirm email" para o usuário entrar sem confirmar o e-mail.
4. Em **Project Settings → API**, copie a **Project URL** e a **anon public key**.

### 2. GitHub
1. Crie um repositório (pode ser privado) e suba esta pasta:
   ```bash
   git init && git add . && git commit -m "simulados"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/simulados-curitiba.git
   git push -u origin main
   ```
   O `.gitignore` já impede que o `.env.local` seja enviado.

### 3. Vercel (hospedagem)
1. Em https://vercel.com, clique em **Add New → Project** e importe o repositório.
2. Em **Environment Variables**, adicione:

   | Variável | Valor |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL do Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key |
   | `NEXT_PUBLIC_SITE_URL` | `https://SEU-APP.vercel.app` |
   | `NEXT_PUBLIC_GOOGLE_AUTH` | `false` (ou `true`, ver abaixo) |

3. Clique em **Deploy**. Ao final, você recebe o link do app.

### 4. Ligar o Supabase ao link do app
Em **Authentication → URL Configuration**:
- **Site URL**: `https://SEU-APP.vercel.app`
- **Redirect URLs**: `https://SEU-APP.vercel.app/auth/callback`

Pronto: é só compartilhar o link. Cada pessoa cria a própria conta.

### Opcional: login com Google
1. No Google Cloud Console, crie um OAuth Client do tipo Web. Use como redirect URI a URL de callback que aparece no Supabase, em Providers → Google.
2. Cole o Client ID e o Secret em **Supabase → Providers → Google** e habilite o provedor.
3. Na Vercel, defina `NEXT_PUBLIC_GOOGLE_AUTH=true` e faça um redeploy.

---

## Rodar localmente
```bash
cp .env.example .env.local   # preencha com os dados do Supabase
npm install
npm run dev                  # http://localhost:3000
```

## Estrutura
- `data/questions.json`: banco de questões, com enunciado, alternativas, gabarito, explicações e tópico do edital.
- `data/topics.json`: tópicos do edital, com a página correspondente na apostila.
- `supabase/schema.sql`: tabelas de sessões e respostas, com RLS (cada usuário vê só os próprios dados).
- `src/app/(app)`: dashboard, novo simulado, execução, resultado e histórico.
- `src/lib/analysis.ts`: desempenho por matéria e tópico, e recomendações.

## Regras da prova usadas no simulado completo
40 questões (Português 5, Raciocínio 5, Informática 5, Legislação 5, Conhecimentos Específicos 20), 2,5 pontos cada, mínimo de 60 pontos, 4 horas.

## Editar ou corrigir questões
Edite `data/questions.json`. O campo `answer` é o gabarito, `explanation` traz as explicações e `note` é a observação exibida ao aluno. Depois, faça commit e push: a Vercel republica sozinha.

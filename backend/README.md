# Cuidar+ — Backend (Node.js + Express + TypeScript + SQLite)

API do Cuidar+: contas com login (JWT + refresh token), remédios por usuário e registro
de doses por dia. Os dados ficam num arquivo **SQLite** (`data/cuidarmais.db`).

> Projeto de estudo/demonstração. Para uso real, publique com HTTPS, defina `JWT_SECRET`
> e avalie migrar para PostgreSQL (veja "Próximos passos").

## Requisitos
- **Node.js 22.13 ou superior** (usa o módulo `node:sqlite` embutido — sem instalar banco).

## Como rodar
```bash
# na raiz do projeto (CuidarMais)
npm run api:install     # só na primeira vez
npm run api             # http://localhost:3333  (reinicia ao salvar)
```
Ou dentro de `backend/`: `npm install` e `npm run dev`.

Teste no navegador: <http://localhost:3333/health>

Outros comandos (dentro de `backend/`):
`npm test` (24 testes de ponta a ponta, banco em memória) · `npm run build` · `npm start` · `npm run typecheck`.

## Variáveis de ambiente (`.env`, veja `.env.example`)
| Variável | Para que serve | Padrão |
|---|---|---|
| `PORT` | Porta do servidor | `3333` |
| `CORS_ORIGIN` | Origens permitidas (vírgula) | `*` |
| `DATABASE_PATH` | Arquivo do SQLite (`:memory:` para testes) | `data/cuidarmais.db` |
| `JWT_SECRET` | Segredo dos tokens. **Obrigatório em produção** | valor de desenvolvimento |

## Rotas (`/api/v1`)
Resposta de erro sempre em JSON: `{ "error": "mensagem em português" }`.

| Método | Rota | Auth | O que faz |
|---|---|---|---|
| GET | `/health` | — | Servidor no ar |
| POST | `/api/v1/auth/register` | — | Cria conta → `{ user, accessToken, refreshToken, expiresIn }` |
| POST | `/api/v1/auth/login` | — | Entra → mesmo formato |
| POST | `/api/v1/auth/refresh` | — | Troca o `refreshToken` por um par novo (rotação) |
| POST | `/api/v1/auth/logout` | — | Revoga o `refreshToken` |
| GET / PATCH | `/api/v1/me` | ✔ | Ver / alterar o nome |
| GET | `/api/v1/me/export` | ✔ | **LGPD:** baixa todos os seus dados |
| DELETE | `/api/v1/me` | ✔ | **LGPD:** apaga a conta e tudo dela (corpo: `{ "password" }`) |
| GET / POST | `/api/v1/medicines` | ✔ | Lista (por horário) / cria |
| GET / PATCH / DELETE | `/api/v1/medicines/:id` | ✔ | Busca / altera / remove |
| POST | `/api/v1/medicines/:id/doses` | ✔ | Marca como tomado (`{ "date": "AAAA-MM-DD" }`, opcional) |
| DELETE | `/api/v1/medicines/:id/doses/:date` | ✔ | Desfaz a marcação daquele dia |
| GET | `/api/v1/medicines/:id/doses?from=&to=` | ✔ | Histórico de doses |
| GET / POST | `/api/v1/contacts` | ✔ | Lista (por nome) / cria um contato (máx. 20 por usuário) |
| GET / PATCH / DELETE | `/api/v1/contacts/:id` | ✔ | Busca / altera / remove |
| GET | `/api/v1/health/days?from=&to=` | ✔ | Registros de saúde (check-up + medidas), do mais novo ao mais antigo |
| GET | `/api/v1/health/days/:date` | ✔ | Registro de um dia (404 se não houver) |
| PUT | `/api/v1/health/days/:date` | ✔ | Cria/altera só os campos enviados; `{ "completeCheckup": true }` marca o check-up como concluído |

Registro de saúde (`health_days`): `{ date, feeling, sleep, pain, painWhere, appetite, energy,
symptoms: [], notes, systolic, diastolic, pulse, waterCups, weightKg, checkupAt }` (tudo opcional;
`null` = não informado). O app NÃO mede nada: guarda o que a pessoa informa. O campo `notes` guarda o
texto livre do passo 8 do check-up (digitado ou ditado) — o áudio nunca é enviado nem guardado.

Contato: `{ id, name, phone, kind: "familia" | "medico" | "vizinho" | "outro", notes }`. O telefone aceita
máscara ("(11) 99999-1234") e é guardado só com os 10 ou 11 dígitos.

Remédio: `{ id, name, dose, time: "HH:MM", notes, lastTakenOn: "AAAA-MM-DD" | null }` —
o mesmo formato usado pelo app (`src/features/medicines/types.ts`).

### Exemplo
```bash
# criar conta e guardar o token
curl -s -X POST localhost:3333/api/v1/auth/register -H "Content-Type: application/json" \
  -d '{"name":"Maria","email":"maria@email.com","password":"segredo1"}'

# criar remédio (troque SEU_TOKEN pelo accessToken)
curl -s -X POST localhost:3333/api/v1/medicines -H "Authorization: Bearer SEU_TOKEN" \
  -H "Content-Type: application/json" -d '{"name":"Losartana","dose":"50 mg","time":"08:30"}'
```
O `accessToken` dura 15 min; o `refreshToken`, 30 dias (use `/auth/refresh`).

## Banco de dados (SQLite)
```
users(id, name, email UNIQUE, password_hash, created_at)
medicines(id, user_id → users, name, dose, time, notes, created_at, updated_at)
doses(id, medicine_id → medicines, taken_on "AAAA-MM-DD", taken_at)   UNIQUE(medicine_id, taken_on)
refresh_tokens(id, user_id → users, token_hash, expires_at, revoked_at, created_at)
contacts(id, user_id → users, name, phone (só dígitos, com DDD), kind, notes, created_at, updated_at)
health_days(user_id → users, date, feeling, sleep, pain, pain_where, appetite, energy,
            symptoms (JSON), notes, systolic, diastolic, pulse, water_cups, weight_kg, checkup_at)
```
- Apagar um usuário apaga em cascata remédios, doses e sessões.
- As tabelas são criadas sozinhas na primeira execução (migrações em `src/db/migrations.ts`;
  para mudar o banco, **adicione** uma migração nova ao fim da lista).
- Para zerar tudo em desenvolvimento: pare o servidor e apague a pasta `data/`.

## Segurança já implementada
- Senha guardada com **scrypt** (hash + sal); nunca é devolvida pela API.
- JWT de acesso curto + refresh token **aleatório, guardado só como hash** e com rotação.
- Cada usuário só acessa os próprios dados (todas as consultas filtram por `user_id`).
- Validação de entrada com **Zod**, `helmet`, CORS configurável e limite de tentativas no login.
- Mensagem igual para "e-mail inexistente" e "senha errada".

## Estrutura
```
src/
├── server.ts / app.ts / config.ts
├── db/              database.ts (conexão + migrações) · migrations.ts
├── repositories/    users.repo.ts · medicines.repo.ts   (todo o SQL fica aqui)
├── routes/          auth · me · medicines · health
├── security/        password.ts (scrypt) · tokens.ts (JWT + refresh)
├── validation/      schemas.ts (Zod) · parse.ts
├── middleware/      auth.ts · error-handler.ts · http-error.ts
└── tests/           api.test.ts
```

## Usando com o app
Na tela de login do app, escolha **Servidor**, informe o endereço (navegador: `http://localhost:3333`;
celular: `http://IP-DO-COMPUTADOR:3333`, na mesma rede Wi-Fi, com o firewall liberando a porta) e toque em
**Testar conexão**. O app usa `/auth/*` e `/medicines` desta API, renova o token sozinho e, sem conexão,
mostra os últimos dados salvos (alterações exigem conexão).

> Android: chamadas `http://` (sem HTTPS) funcionam em desenvolvimento; em um app publicado use HTTPS.

## Próximos passos
1. Configurações por usuário (tema, texto maior).
2. Sincronizar alterações feitas sem conexão.
3. Migrar para PostgreSQL se o app for publicado (as consultas ficam isoladas em `repositories/`).
4. Vínculo cuidador–idoso, alertas push e SOS.

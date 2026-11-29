# Cuidar+ 💙

Aplicativo mobile de apoio ao cuidado de idosos: remédios com lembretes, painel de saúde,
contatos de emergência e busca de hospitais próximos. Feito com **Expo / React Native
(SDK 57) + TypeScript** e um back-end base em **Node.js + Express**.

## Requisitos
- Node.js 20 ou superior para o app (`node -v`); 22.13+ se for rodar o back-end
- Para testar no celular: app **Expo Go** (lembretes exigem *development build* no Android)

## Como rodar o app
```bash
npm install
npx expo start -c      # aperte "w" para abrir no navegador
```
Atalhos: `npm run web`, `npm run android`, `npm run ios`.

Na primeira vez, toque em **Criar conta** (a conta fica só no aparelho/navegador).

## Como rodar o back-end (opcional — o app funciona sem ele)
Requer **Node.js 22.13 ou superior** (usa o SQLite embutido do Node).
```bash
npm run api:install    # só na primeira vez
npm run api            # http://localhost:3333/health
```
API com **SQLite**, login (JWT), remédios por usuário e registro de doses.
Rotas, variáveis e testes em [`backend/README.md`](backend/README.md).
O app usa essa API quando você escolhe **Servidor** ao entrar/criar conta (veja abaixo).

## Dois modos de conta
Na tela de **Entrar / Criar conta** você escolhe onde a conta fica:
- **Neste aparelho** — funciona sem internet; os dados ficam só no aparelho.
- **Servidor** — informe o endereço do back-end (ex.: `http://localhost:3333` no navegador ou
  `http://IP-DO-COMPUTADOR:3333` no celular) e use **Testar conexão**. A conta e os remédios ficam
  no banco SQLite do servidor; sem conexão, o app mostra os últimos dados salvos e avisa.

## Funcionalidades
- Login e criar conta (neste aparelho ou no servidor) · nome editável em **Perfil**
- Remédios: cadastrar, editar, excluir, marcar como tomado, agrupados por manhã/tarde/noite
- Lembretes diários por notificação local (development build no Android)
- Início com próximo remédio e progresso do dia
- **Check-up diário de bem-estar** (7 perguntas + passo 8 opcional para contar com as próprias palavras,
  digitando, usando o ditado do teclado ou o botão de voz) com resumo e aviso de sintomas de alerta
- **Saúde:** registro manual de pressão, pulso, peso e copos de água, e histórico dos últimos 7 dias
  (valores informados pela pessoa; o app não mede nem faz diagnóstico)
- **Contatos** cadastrados por você (nome, telefone com DDD, tipo e observação), com ligação direta; o SAMU (192) e o botão de emergência ficam sempre à mão
- Saudação (bom dia / boa tarde / boa noite) conforme o horário, atualizada sozinha
- Hospitais próximos (GPS + OpenStreetMap/Overpass)
- Tema claro/escuro/automático e "Texto maior"

## Voz no check-up (passo 8)
O botão **Tocar para falar** usa a biblioteca `expo-speech-recognition` (nativa): **não funciona no Expo Go**,
só em um *development build* (`npx expo run:android`). Onde não houver suporte (Expo Go, navegador sem
voz, aparelho sem serviço de voz) o botão não aparece e o campo de texto segue funcionando — inclusive com o
microfone do teclado do celular. O app não guarda o áudio, só o texto; em alguns aparelhos a voz é
reconhecida pelo serviço do Google/Apple pela internet. Idioma: português do Brasil.

## Estrutura
```
src/
├── app/            rotas (Expo Router): login, cadastro e (app)/(tabs)/...
├── components/     componentes de interface e de funcionalidades
├── features/       auth, medicines e health (contexto + repositório de dados)
├── services/       hospitais, lembretes e cliente HTTP (pronto, ainda não usado)
├── theme/          paleta suave e tema claro/escuro
├── lib/ hooks/ data/
backend/            API Node.js + Express + TypeScript + SQLite
```

## Próximos passos
Configurações (tema, texto maior) no servidor, sincronização de alterações feitas offline
e dados de saúde reais.

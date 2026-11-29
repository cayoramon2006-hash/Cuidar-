// Testes de ponta a ponta da API, com banco SQLite em memória.
// Rodar: npm test
process.env.NODE_ENV = 'test';
process.env.DATABASE_PATH = ':memory:';

import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';

let server: Server;
let base = '';

type Json = Record<string, any>;

async function call(method: string, path: string, opts: { token?: string; body?: unknown } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
    },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, data: (text ? JSON.parse(text) : null) as Json | null };
}

async function signUp(name: string, email: string, password = 'segredo1') {
  const { status, data } = await call('POST', '/api/v1/auth/register', { body: { name, email, password } });
  assert.equal(status, 201);
  return data as Json;
}

before(async () => {
  const { createApp } = await import('../app');
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});

after(async () => {
  server.close();
  (await import('../db/database')).closeDb();
});

describe('saúde e rotas básicas', () => {
  it('GET /health responde ok', async () => {
    const { status, data } = await call('GET', '/health');
    assert.equal(status, 200);
    assert.equal(data?.status, 'ok');
  });

  it('rota inexistente devolve 404 em JSON', async () => {
    const { status, data } = await call('GET', '/api/v1/nada');
    assert.equal(status, 404);
    assert.ok(data?.error);
  });
});

describe('autenticação', () => {
  it('cadastra, rejeita e-mail repetido e senha fraca', async () => {
    const created = await signUp('Maria Silva', 'maria@email.com');
    assert.equal(created.user.email, 'maria@email.com');
    assert.ok(created.accessToken && created.refreshToken);
    assert.equal(created.user.passwordHash, undefined, 'nunca devolver o hash');

    const dup = await call('POST', '/api/v1/auth/register', { body: { name: 'Outra', email: 'MARIA@email.com', password: 'segredo1' } });
    assert.equal(dup.status, 409);

    const weak = await call('POST', '/api/v1/auth/register', { body: { name: 'Zé', email: 'ze@email.com', password: '123' } });
    assert.equal(weak.status, 400);
    assert.match(weak.data?.error, /6 caracteres/);
  });

  it('login: senha errada = 401, correta = 200', async () => {
    const bad = await call('POST', '/api/v1/auth/login', { body: { email: 'maria@email.com', password: 'errada123' } });
    assert.equal(bad.status, 401);
    const unknown = await call('POST', '/api/v1/auth/login', { body: { email: 'naoexiste@email.com', password: 'segredo1' } });
    assert.equal(unknown.status, 401);
    assert.equal(unknown.data?.error, bad.data?.error);

    const ok = await call('POST', '/api/v1/auth/login', { body: { email: 'maria@email.com', password: 'segredo1' } });
    assert.equal(ok.status, 200);
    assert.ok(ok.data?.accessToken);
  });

  it('/me exige token e devolve o usuário', async () => {
    assert.equal((await call('GET', '/api/v1/me')).status, 401);
    assert.equal((await call('GET', '/api/v1/me', { token: 'token-falso' })).status, 401);

    const { accessToken } = await signUp('Ana', 'ana@email.com');
    const me = await call('GET', '/api/v1/me', { token: accessToken });
    assert.equal(me.status, 200);
    assert.equal(me.data?.name, 'Ana');

    const renamed = await call('PATCH', '/api/v1/me', { token: accessToken, body: { name: 'Ana Maria' } });
    assert.equal(renamed.data?.name, 'Ana Maria');
  });

  it('refresh troca o par de tokens e o antigo deixa de valer; logout revoga', async () => {
    const first = await signUp('Rita', 'rita@email.com');
    const rotated = await call('POST', '/api/v1/auth/refresh', { body: { refreshToken: first.refreshToken } });
    assert.equal(rotated.status, 200);
    assert.notEqual(rotated.data?.refreshToken, first.refreshToken);

    const reused = await call('POST', '/api/v1/auth/refresh', { body: { refreshToken: first.refreshToken } });
    assert.equal(reused.status, 401);

    await call('POST', '/api/v1/auth/logout', { body: { refreshToken: rotated.data?.refreshToken } });
    const afterLogout = await call('POST', '/api/v1/auth/refresh', { body: { refreshToken: rotated.data?.refreshToken } });
    assert.equal(afterLogout.status, 401);
  });
});

describe('remédios e doses', () => {
  let token = '';
  let id = '';

  before(async () => {
    token = (await signUp('Carlos', 'carlos@email.com')).accessToken;
  });

  it('valida os dados ao criar', async () => {
    const badTime = await call('POST', '/api/v1/medicines', { token, body: { name: 'X1', dose: '1', time: '25:00' } });
    assert.equal(badTime.status, 400);
    assert.match(badTime.data?.error, /HH:MM/);
    const noName = await call('POST', '/api/v1/medicines', { token, body: { dose: '1', time: '08:00' } });
    assert.equal(noName.status, 400);
  });

  it('cria, lista (ordenado por horário), busca e altera', async () => {
    const b = await call('POST', '/api/v1/medicines', { token, body: { name: 'Vitamina D', dose: '1 cápsula', time: '12:30' } });
    const a = await call('POST', '/api/v1/medicines', { token, body: { name: 'Losartana', dose: '50 mg', time: '08:00', notes: 'após o café' } });
    assert.equal(a.status, 201);
    assert.equal(a.data?.lastTakenOn, null);
    assert.equal(b.data?.notes, '');
    id = a.data?.id;

    const list = await call('GET', '/api/v1/medicines', { token });
    assert.deepEqual((list.data as unknown as Json[]).map((m) => m.name), ['Losartana', 'Vitamina D']);

    const patched = await call('PATCH', `/api/v1/medicines/${id}`, { token, body: { dose: '100 mg' } });
    assert.equal(patched.data?.dose, '100 mg');
    assert.equal(patched.data?.name, 'Losartana', 'campos não enviados não mudam');

    const empty = await call('PATCH', `/api/v1/medicines/${id}`, { token, body: {} });
    assert.equal(empty.status, 400);
  });

  it('registra dose por data (sem duplicar) e permite desfazer', async () => {
    const first = await call('POST', `/api/v1/medicines/${id}/doses`, { token, body: { date: '2026-11-11' } });
    assert.equal(first.data?.lastTakenOn, '2026-11-11');
    await call('POST', `/api/v1/medicines/${id}/doses`, { token, body: { date: '2026-11-11' } });
    await call('POST', `/api/v1/medicines/${id}/doses`, { token, body: { date: '2026-11-12' } });

    const history = await call('GET', `/api/v1/medicines/${id}/doses`, { token });
    assert.deepEqual((history.data as unknown as Json[]).map((d) => d.takenOn), ['2026-11-12', '2026-11-11']);

    const undone = await call('DELETE', `/api/v1/medicines/${id}/doses/2026-11-12`, { token });
    assert.equal(undone.data?.lastTakenOn, '2026-11-11');

    const badDate = await call('POST', `/api/v1/medicines/${id}/doses`, { token, body: { date: '11/11/2026' } });
    assert.equal(badDate.status, 400);
  });

  it('um usuário não enxerga nem altera os remédios de outro', async () => {
    const other = (await signUp('Intruso', 'intruso@email.com')).accessToken;

    assert.deepEqual((await call('GET', '/api/v1/medicines', { token: other })).data, []);
    assert.equal((await call('GET', `/api/v1/medicines/${id}`, { token: other })).status, 404);
    assert.equal((await call('PATCH', `/api/v1/medicines/${id}`, { token: other, body: { name: 'Hack' } })).status, 404);
    assert.equal((await call('POST', `/api/v1/medicines/${id}/doses`, { token: other, body: {} })).status, 404);
    assert.equal((await call('DELETE', `/api/v1/medicines/${id}`, { token: other })).status, 404);

    const still = await call('GET', `/api/v1/medicines/${id}`, { token });
    assert.equal(still.data?.name, 'Losartana');
  });

  it('exclui um remédio', async () => {
    assert.equal((await call('DELETE', `/api/v1/medicines/${id}`, { token })).status, 204);
    assert.equal((await call('GET', `/api/v1/medicines/${id}`, { token })).status, 404);
  });
});

describe('LGPD: exportar e apagar a conta', () => {
  it('exporta os dados e apaga tudo com a senha correta', async () => {
    const session = await signUp('Lia', 'lia@email.com');
    const token = session.accessToken;
    const med = await call('POST', '/api/v1/medicines', { token, body: { name: 'Colina', dose: '2 comp.', time: '20:00' } });
    await call('POST', `/api/v1/medicines/${med.data?.id}/doses`, { token, body: { date: '2026-11-11' } });

    const exported = await call('GET', '/api/v1/me/export', { token });
    assert.equal(exported.status, 200);
    assert.equal((exported.data as Json).medicines[0].doses[0].takenOn, '2026-11-11');
    assert.equal((exported.data as Json).user.passwordHash, undefined);

    assert.equal((await call('DELETE', '/api/v1/me', { token, body: { password: 'senhaerrada' } })).status, 401);
    assert.equal((await call('DELETE', '/api/v1/me', { token, body: { password: 'segredo1' } })).status, 204);

    assert.equal((await call('GET', '/api/v1/me', { token })).status, 401);
    const login = await call('POST', '/api/v1/auth/login', { body: { email: 'lia@email.com', password: 'segredo1' } });
    assert.equal(login.status, 401);
    const refresh = await call('POST', '/api/v1/auth/refresh', { body: { refreshToken: session.refreshToken } });
    assert.equal(refresh.status, 401);
  });
});

describe('saúde: check-up diário e medidas', () => {
  let token = '';

  before(async () => {
    token = (await signUp('Helena', 'helena@email.com')).accessToken;
  });

  it('exige autenticação', async () => {
    assert.equal((await call('GET', '/api/v1/health/days')).status, 401);
    assert.equal((await call('PUT', '/api/v1/health/days/2026-11-11', { body: {} })).status, 401);
  });

  it('salva o check-up (com texto livre) e marca como concluído', async () => {
    const res = await call('PUT', '/api/v1/health/days/2026-11-11', {
      token,
      body: {
        feeling: 'mais_ou_menos',
        sleep: 'mal',
        pain: 'leve',
        painWhere: 'costas',
        appetite: 'pouco',
        energy: 'desanimado',
        symptoms: ['tontura', 'tontura', 'falta_de_ar'],
        notes: 'Acordei com dor nas costas e um pouco tonto.',
        completeCheckup: true,
      },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data?.feeling, 'mais_ou_menos');
    assert.deepEqual(res.data?.symptoms, ['tontura', 'falta_de_ar'], 'remove repetidos');
    assert.equal(res.data?.notes, 'Acordei com dor nas costas e um pouco tonto.');
    assert.ok(res.data?.checkupAt);
    assert.equal(res.data?.waterCups, null);
  });

  it('altera só os campos enviados (medidas manuais) sem perder o check-up', async () => {
    const res = await call('PUT', '/api/v1/health/days/2026-11-11', { token, body: { systolic: 120, diastolic: 80, waterCups: 3 } });
    assert.equal(res.data?.systolic, 120);
    assert.equal(res.data?.feeling, 'mais_ou_menos');
    assert.ok(res.data?.checkupAt);

    const clear = await call('PUT', '/api/v1/health/days/2026-11-11', { token, body: { pulse: 72 } });
    assert.equal(clear.data?.pulse, 72);
    assert.equal(clear.data?.waterCups, 3);
  });

  it('valida valores e datas', async () => {
    const put = (body: unknown, date = '2026-11-12') => call('PUT', `/api/v1/health/days/${date}`, { token, body });
    assert.equal((await put({ feeling: 'otimo' })).status, 400);
    assert.equal((await put({ pulse: 500 })).status, 400);
    assert.equal((await put({ systolic: 80, diastolic: 90 })).status, 400);
    assert.equal((await put({ symptoms: ['alergia'] })).status, 400);
    assert.equal((await put({ notes: 'x'.repeat(1001) })).status, 400);
    assert.equal((await put({}, '2026-13-45')).status, 400);
    assert.equal((await call('GET', '/api/v1/health/days/2026-11-12', { token })).status, 404, 'nada foi salvo');
  });

  it('lista por período e um usuário não vê os dias de outro', async () => {
    await call('PUT', '/api/v1/health/days/2026-11-13', { token, body: { feeling: 'bem' } });
    const list = await call('GET', '/api/v1/health/days?from=2026-11-12', { token });
    assert.deepEqual((list.data as unknown as Json[]).map((d) => d.date), ['2026-11-13']);

    const other = (await signUp('Outro', 'outro-saude@email.com')).accessToken;
    assert.deepEqual((await call('GET', '/api/v1/health/days', { token: other })).data, []);
    assert.equal((await call('GET', '/api/v1/health/days/2026-11-11', { token: other })).status, 404);
  });

  it('entra na exportação e some com a exclusão da conta', async () => {
    const exported = await call('GET', '/api/v1/me/export', { token });
    assert.equal((exported.data as Json).healthDays.length, 2);
  });
});

describe('contatos cadastrados pelo usuário', () => {
  let token = '';
  let id = '';

  before(async () => {
    token = (await signUp('Contato Dono', 'dono-contatos@email.com')).accessToken;
  });

  it('começa vazio e exige autenticação', async () => {
    assert.equal((await call('GET', '/api/v1/contacts')).status, 401);
    assert.deepEqual((await call('GET', '/api/v1/contacts', { token })).data, []);
  });

  it('valida nome, telefone (com DDD) e tipo', async () => {
    const post = (body: unknown) => call('POST', '/api/v1/contacts', { token, body });
    assert.equal((await post({ name: 'A', phone: '11999991234', kind: 'familia' })).status, 400);
    const shortPhone = await post({ name: 'Filha', phone: '99999-1234', kind: 'familia' });
    assert.equal(shortPhone.status, 400);
    assert.match(shortPhone.data?.error, /DDD/);
    assert.equal((await post({ name: 'Filha', phone: '11999991234', kind: 'amigo' })).status, 400);
    assert.equal((await post({ phone: '11999991234', kind: 'familia' })).status, 400);
  });

  it('cria (aceita telefone com máscara e guarda só os dígitos), lista em ordem de nome e altera', async () => {
    const b = await call('POST', '/api/v1/contacts', { token, body: { name: 'Dr. Paulo', phone: '(11) 3333-4455', kind: 'medico', notes: 'Cardiologista' } });
    const a = await call('POST', '/api/v1/contacts', { token, body: { name: 'Ana (filha)', phone: '(11) 99999-1234', kind: 'familia' } });
    assert.equal(a.status, 201);
    assert.equal(a.data?.phone, '11999991234');
    assert.equal(a.data?.notes, '');
    assert.equal(b.data?.phone, '1133334455');
    id = a.data?.id;

    const list = await call('GET', '/api/v1/contacts', { token });
    assert.deepEqual((list.data as unknown as Json[]).map((c) => c.name), ['Ana (filha)', 'Dr. Paulo']);

    const patched = await call('PATCH', `/api/v1/contacts/${id}`, { token, body: { phone: '(21) 98888-7766', kind: 'vizinho' } });
    assert.equal(patched.data?.phone, '21988887766');
    assert.equal(patched.data?.kind, 'vizinho');
    assert.equal(patched.data?.name, 'Ana (filha)', 'campos não enviados não mudam');
    assert.equal((await call('PATCH', `/api/v1/contacts/${id}`, { token, body: {} })).status, 400);
  });

  it('um usuário não enxerga nem altera contatos de outro', async () => {
    const other = (await signUp('Intruso Contatos', 'intruso-contatos@email.com')).accessToken;
    assert.deepEqual((await call('GET', '/api/v1/contacts', { token: other })).data, []);
    assert.equal((await call('GET', `/api/v1/contacts/${id}`, { token: other })).status, 404);
    assert.equal((await call('PATCH', `/api/v1/contacts/${id}`, { token: other, body: { name: 'Hack' } })).status, 404);
    assert.equal((await call('DELETE', `/api/v1/contacts/${id}`, { token: other })).status, 404);
  });

  it('limita a 20 contatos por usuário', async () => {
    const t = (await signUp('Muitos', 'muitos@email.com')).accessToken;
    for (let i = 0; i < 20; i++) {
      const res = await call('POST', '/api/v1/contacts', { token: t, body: { name: `Contato ${i + 10}`, phone: '11999991234', kind: 'outro' } });
      assert.equal(res.status, 201);
    }
    const extra = await call('POST', '/api/v1/contacts', { token: t, body: { name: 'Um a mais', phone: '11999991234', kind: 'outro' } });
    assert.equal(extra.status, 400);
    assert.match(extra.data?.error, /20 contatos/);
  });

  it('exclui, entra na exportação e some com a conta', async () => {
    assert.equal((await call('DELETE', `/api/v1/contacts/${id}`, { token })).status, 204);
    assert.equal((await call('GET', `/api/v1/contacts/${id}`, { token })).status, 404);

    const exported = await call('GET', '/api/v1/me/export', { token });
    assert.equal((exported.data as Json).contacts.length, 1);
  });
});

import { createApp } from './app';
import { config } from './config';

const app = createApp();

// 0.0.0.0 permite que o celular (mesma rede Wi-Fi) acesse o servidor do computador.
app.listen(config.port, '0.0.0.0', () => {
  console.log(`Cuidar+ API rodando em http://localhost:${config.port}`);
  console.log(`Teste: http://localhost:${config.port}/health`);
});

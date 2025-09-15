import Fastify from 'fastify';
import { env } from './env.js';
import { mercadoPagoIntegration } from './routes/MercadoPago.js';

const app = Fastify({
  logger: true,
});

app.get('/health', async () => ({ status: 'ok' }));

await app.register(mercadoPagoIntegration);

app.listen({ port: env.PORT, host: '0.0.0.0' })
  .then(addr => app.log.info(`API up: ${addr} (${env.NODE_ENV})`))
  .catch(err => {
    app.log.error(err);
    process.exit(1);
  });

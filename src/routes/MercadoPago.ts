import { FastifyInstance } from "fastify";
import { MercadoPagoConfig, Payment } from "mercadopago";
import { z } from "zod";
import { sendWebhook } from "../services/AgendiBarberApi.js";

const paymentSchema = z.object({
  token: z.string().min(1, "token obrigatório"),
  issuerId: z.number().int().positive(),
  paymentMethodId: z.string().min(1, "paymentMethodId obrigatório"),
  transactionAmount: z.number().positive("valor deve ser > 0"),
  applicationFee: z.number().nonnegative().optional(), // pode ser 0 ou não vir
  installments: z.number().int().min(1, "parcelas mínimas = 1"),
  description: z.string().min(1),
  payer: z.object({
    email: z.string().email("email inválido"),
    identification: z.object({
      type: z.string().min(1, "tipo obrigatório"),
      number: z.string().regex(/^\d+$/, "apenas dígitos"),
    }),
    firstName: z.string().min(1),
    lastName: z.string().min(1),
  }),
  statementDescriptor: z.string().min(1),
  externalReference: z.string().min(1),
  item: z.object({
    id: z.union([z.string(), z.number()]),
    quantity: z.number().int().min(1),
    unitPrice: z.number().positive(),
  }),
});

const webhookSchema = z.object({
  orderId: z.number().int().positive(),
  status: z.boolean()
})

const headerSchema = z.object({
  accesstokenvendedor: z.string().min(1, "AccessTokenVendedor obrigatório"),
  hassplit: z.string().optional(), // se quiser ler também
});

export async function mercadoPagoIntegration(app: FastifyInstance) {
  app.post("/api/payment/card", async (req, reply) => {
    try {
      const { accesstokenvendedor } = headerSchema.parse(req.headers);
      const body = paymentSchema.parse(req.body);

      console.log("[53]: >>>", {
        body,
        accesstokenvendedor,
      });

      const mpClient = new MercadoPagoConfig({
        accessToken: accesstokenvendedor!,
        options: { timeout: 10000 },
      });

      const payload = {
        ...(body.issuerId != null && { issuer_id: Number(body.issuerId) }),
        transaction_amount: Number(body.transactionAmount),
        token: body.token,
        installments: Number(body.installments ?? 1),
        payment_method_id: body.paymentMethodId,
        description: String(body.description ?? 'Pedido custom'),
        payer: {
          email: body.payer.email,
          first_name: body.payer.firstName,
          last_name: body.payer.lastName,
          identification: {
            type: String(body.payer.identification?.type),
            number: String(body.payer.identification?.number).replace(/\D/g, ''),
          },
        },
      }

      const idempotencyKey = crypto.randomUUID();

      const payment = new Payment(mpClient);



      const created = await payment.create({
        body: payload,
        requestOptions: { idempotencyKey },
      });

      console.log('[67]: >>>', {
        created
      })

      return reply.code(201).send({
        id: created.id,
        status: created.status,
        status_detail: created.status_detail,
      });
    } catch (err: any) {
      console.error("MP pay error:", err);
      return reply.code(201).send({
        error: err?.message ?? "Erro ao criar pagamento",
        status: 400,
      });
    }
  });

  app.post("/api/payment/webhook", async (req, reply) => {
    try {
      const body = webhookSchema.parse(req.body);

      const data = await sendWebhook(body);

      return reply.code(201).send({
        data,
      });
    } catch (err: any) {
      console.error("MP pay error in webhook", err);
      return reply.code(500).send({
        error: err?.message ?? "Erro no webhook",
      });
    }
  });
}


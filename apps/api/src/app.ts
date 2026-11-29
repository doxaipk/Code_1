import Fastify, { type FastifyInstance } from "fastify";
import {
  ConvertRequestSchema,
  EvaluateRequestSchema,
  FormulaSolveRequestSchema,
  type ConvertResult,
  type EvaluateResult,
  type FormulaDef,
  type FormulaSolveResult,
  type UnitCategory,
} from "@code1/shared";
import {
  CalcError,
  convert,
  evaluate,
  formulas,
  getFormula,
  solveFormula,
  unitCategories,
} from "@code1/calc-core";

interface ValidationError {
  issues: { path: (string | number)[]; message: string }[];
}

function formatError(error: ValidationError): string {
  return error.issues
    .map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message))
    .join("; ");
}

/** Thrown inside handlers for zod validation failures; mapped to 400 by the error handler. */
class BadRequest extends Error {}

function parse<T>(
  schema: { safeParse(data: unknown): { success: true; data: T } | { success: false; error: ValidationError } },
  data: unknown,
): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new BadRequest(formatError(parsed.error));
  return parsed.data;
}

export function buildApp(): FastifyInstance {
  const app = Fastify({ logger: false });

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof BadRequest || error instanceof CalcError) {
      return reply.code(400).send({ error: error.message });
    }
    // Fastify's own client errors (e.g. malformed JSON body)
    const { statusCode: status, message } = error as { statusCode?: number; message?: string };
    if (typeof status === "number" && status >= 400 && status < 500) {
      return reply.code(status).send({ error: message ?? "bad request" });
    }
    return reply.code(500).send({ error: "internal server error" });
  });

  app.get("/api/health", async () => ({ status: "ok" }));

  app.post("/api/evaluate", async (request): Promise<EvaluateResult> => {
    return evaluate(parse(EvaluateRequestSchema, request.body));
  });

  app.post("/api/convert", async (request): Promise<ConvertResult> => {
    return convert(parse(ConvertRequestSchema, request.body));
  });

  app.get("/api/units", async (): Promise<UnitCategory[]> => unitCategories);

  app.get("/api/formulas", async (): Promise<FormulaDef[]> => formulas);

  app.post<{ Params: { id: string } }>(
    "/api/formulas/:id/solve",
    async (request, reply): Promise<FormulaSolveResult | void> => {
      const { id } = request.params;
      if (!getFormula(id)) {
        return reply.code(404).send({ error: `unknown formula: ${id}` });
      }
      return solveFormula(id, parse(FormulaSolveRequestSchema, request.body));
    },
  );

  return app;
}

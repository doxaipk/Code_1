import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type {
  ConvertResult,
  EvaluateResult,
  FormulaDef,
  FormulaSolveResult,
  UnitCategory,
} from "@code1/shared";
import { buildApp } from "./app.js";

let app: FastifyInstance;

beforeEach(async () => {
  app = buildApp();
  await app.ready();
});

afterEach(async () => {
  await app.close();
});

function post(url: string, payload: unknown) {
  return app.inject({ method: "POST", url, payload: payload as object });
}

describe("health", () => {
  it("GET /api/health", async () => {
    const res = await app.inject({ method: "GET", url: "/api/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: "ok" });
  });
});

describe("POST /api/evaluate", () => {
  it("evaluates arithmetic with precedence", async () => {
    const res = await post("/api/evaluate", { expr: "2 + 3 * 4" });
    expect(res.statusCode).toBe(200);
    const body = res.json<EvaluateResult>();
    expect(body.value).toBeCloseTo(14);
    expect(typeof body.display).toBe("string");
  });

  it("evaluates unit expressions", async () => {
    const res = await post("/api/evaluate", { expr: "10 kohm * 2 mA" });
    expect(res.statusCode).toBe(200);
    const body = res.json<EvaluateResult>();
    expect(body.unit).toBe("V");
    expect(body.value).toBeCloseTo(20);
  });

  it("returns 400 for a malformed expression", async () => {
    const res = await post("/api/evaluate", { expr: "2 +" });
    expect(res.statusCode).toBe(400);
    expect(typeof res.json().error).toBe("string");
  });

  it("returns 400 for an empty expression", async () => {
    for (const payload of [{ expr: "" }, { expr: "   " }, {}]) {
      const res = await post("/api/evaluate", payload);
      expect(res.statusCode).toBe(400);
      expect(typeof res.json().error).toBe("string");
    }
  });
});

describe("POST /api/convert", () => {
  it("converts psi to kPa", async () => {
    const res = await post("/api/convert", { value: 100, from: "psi", to: "kPa" });
    expect(res.statusCode).toBe(200);
    const body = res.json<ConvertResult>();
    expect(body.value).toBeCloseTo(689.476, 2);
    expect(body.unit).toBe("kPa");
  });

  it("returns 400 for incompatible units", async () => {
    const res = await post("/api/convert", { value: 1, from: "m", to: "kg" });
    expect(res.statusCode).toBe(400);
    expect(typeof res.json().error).toBe("string");
  });

  it("returns 400 for an invalid body", async () => {
    const res = await post("/api/convert", { value: "1", from: "m" });
    expect(res.statusCode).toBe(400);
    expect(typeof res.json().error).toBe("string");
  });
});

describe("GET /api/units", () => {
  it("lists unit categories", async () => {
    const res = await app.inject({ method: "GET", url: "/api/units" });
    expect(res.statusCode).toBe(200);
    const body = res.json<UnitCategory[]>();
    expect(body.length).toBeGreaterThan(0);
    expect(body[0].units.length).toBeGreaterThan(0);
  });
});

describe("formulas", () => {
  it("lists formulas", async () => {
    const res = await app.inject({ method: "GET", url: "/api/formulas" });
    expect(res.statusCode).toBe(200);
    const ids = res.json<FormulaDef[]>().map((f) => f.id);
    expect(ids).toContain("ohms-law");
    expect(ids).toContain("voltage-divider");
  });

  it("solves the voltage divider", async () => {
    const res = await post("/api/formulas/voltage-divider/solve", {
      inputs: {
        Vin: { value: 12, unit: "V" },
        R1: { value: 10000, unit: "ohm" },
        R2: { value: 4700, unit: "ohm" },
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json<FormulaSolveResult>();
    expect(body.outputs.Vout.value).toBeCloseTo(3.837, 3);
  });

  it("returns 404 for an unknown formula", async () => {
    const res = await post("/api/formulas/nope/solve", { inputs: {} });
    expect(res.statusCode).toBe(404);
    expect(typeof res.json().error).toBe("string");
  });

  it("returns 400 when an input is missing", async () => {
    const res = await post("/api/formulas/voltage-divider/solve", {
      inputs: { Vin: { value: 12, unit: "V" }, R1: { value: 10000, unit: "ohm" } },
    });
    expect(res.statusCode).toBe(400);
    expect(typeof res.json().error).toBe("string");
  });

  it("returns 400 for an invalid solve body", async () => {
    const res = await post("/api/formulas/voltage-divider/solve", { inputs: { Vin: 12 } });
    expect(res.statusCode).toBe(400);
    expect(typeof res.json().error).toBe("string");
  });
});

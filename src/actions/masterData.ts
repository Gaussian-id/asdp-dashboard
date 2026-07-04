"use server";

import { z } from "zod";
import { springBootRequestWithReplay } from "@/lib/springBootClient";
import type {
  CreateOperatorInput,
  CreateTariffInput,
  OperatorRecord,
  TariffRecord,
} from "@/types/masterData";

const idempotencyKeySchema = z.string().uuid("Idempotency key must be a UUID");

const createOperatorSchema = z.object({
  customerCode: z.string().trim().min(1, "Customer SAP code is required"),
  companyName: z.string().trim().min(1, "Company name is required"),
  npwp: z.string().trim().optional(),
  incentiveStatus: z.string().trim().optional(),
  ppnRate: z.coerce.number().min(0).optional(),
  pphRate: z.coerce.number().min(0).optional(),
  sktdNumber: z.string().trim().optional(),
  active: z.boolean().optional(),
});

const createTariffSchema = z.object({
  tariffType: z.enum(["SANDAR", "BBM", "AIR"]),
  branchId: z.string().trim().min(1, "Branch is required"),
  portId: z.string().trim().min(1, "Port is required"),
  dockId: z.string().trim().optional(),
  productType: z.string().trim().optional(),
  componentName: z.string().trim().optional(),
  waterType: z.string().trim().optional(),
  tariffPerCall: z.coerce.number().min(0).optional(),
  kepilTariffPerCall: z.coerce.number().min(0).optional(),
  tariffPerTon: z.coerce.number().min(0).optional(),
  effectiveDate: z.string().trim().min(1, "Effective date is required"),
  active: z.boolean().optional(),
}).superRefine((value, ctx) => {
  if ((value.tariffType === "SANDAR" || value.tariffType === "BBM") && !value.dockId) {
    ctx.addIssue({ code: "custom", path: ["dockId"], message: "Dock is required" });
  }
  if (value.tariffType === "SANDAR" && value.tariffPerCall == null) {
    ctx.addIssue({ code: "custom", path: ["tariffPerCall"], message: "Tariff per call is required" });
  }
  if ((value.tariffType === "BBM" || value.tariffType === "AIR") && value.tariffPerTon == null) {
    ctx.addIssue({ code: "custom", path: ["tariffPerTon"], message: "Tariff per ton is required" });
  }
});

type ActionResult<T> =
  | { ok: true; data: T; replayed: boolean }
  | { ok: false; error: string };

function parseKey(rawIdempotencyKey: unknown): string | null {
  const parsed = idempotencyKeySchema.safeParse(rawIdempotencyKey);
  return parsed.success ? parsed.data : null;
}

function validationMessage(error: z.ZodError) {
  return error.issues
    .map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`)
    .join("; ");
}

export async function createOperatorAction(
  rawInput: unknown,
  rawIdempotencyKey: unknown
): Promise<ActionResult<OperatorRecord>> {
  const parsedInput = createOperatorSchema.safeParse(rawInput);
  if (!parsedInput.success) {
    return { ok: false, error: `Validation failed - ${validationMessage(parsedInput.error)}` };
  }
  const idempotencyKey = parseKey(rawIdempotencyKey);
  if (!idempotencyKey) {
    return { ok: false, error: "Invalid idempotency key" };
  }

  try {
    const result = await springBootRequestWithReplay<OperatorRecord>("/v1/master-data/operators", {
      method: "POST",
      body: cleanPayload(parsedInput.data),
      idempotencyKey,
    });
    return { ok: true, data: result.data, replayed: result.replayed };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unknown error creating operator" };
  }
}

export async function createTariffAction(
  rawInput: unknown,
  rawIdempotencyKey: unknown
): Promise<ActionResult<TariffRecord>> {
  const parsedInput = createTariffSchema.safeParse(rawInput);
  if (!parsedInput.success) {
    return { ok: false, error: `Validation failed - ${validationMessage(parsedInput.error)}` };
  }
  const idempotencyKey = parseKey(rawIdempotencyKey);
  if (!idempotencyKey) {
    return { ok: false, error: "Invalid idempotency key" };
  }

  try {
    const result = await springBootRequestWithReplay<TariffRecord>("/v1/master-data/tariffs", {
      method: "POST",
      body: cleanPayload(parsedInput.data),
      idempotencyKey,
    });
    return { ok: true, data: result.data, replayed: result.replayed };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unknown error creating tariff" };
  }
}

function cleanPayload<T extends CreateOperatorInput | CreateTariffInput>(input: T): T {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== "" && value !== undefined)
  ) as T;
}

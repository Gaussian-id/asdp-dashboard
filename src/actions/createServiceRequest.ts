"use server";

import { z } from "zod";
import { getProvider } from "@/providers/ProviderFactory";
import type { CreateServiceRequestResult } from "@/providers/IDashboardProvider";

/**
 * Edge validation (defense-in-depth): the Spring Boot backend re-validates
 * everything with jakarta.validation, but Next.js should never forward a
 * request it can already tell is malformed. Keeping the shape identical to
 * CreateServiceRequestRequest.java / ServiceOrderItemRequest.java on purpose.
 */
const itemSchema = z.object({
  serviceTypeId: z.string().min(1, "Service type is required"),
  quantityOrdered: z.coerce.number().positive("Quantity must be greater than 0"),
  unitOfMeasure: z.string().optional().nullable(),
});

const createServiceRequestSchema = z.object({
  portId: z.string().min(1, "Port is required"),
  shipId: z.string().optional().nullable(),
  items: z.array(itemSchema).min(1, "At least one service item is required"),
});

const idempotencyKeySchema = z
  .string()
  .uuid("Idempotency key must be a UUID (generate one client-side per submission attempt)");

export type CreateServiceRequestActionResult =
  | { ok: true; data: CreateServiceRequestResult; replayed: boolean }
  | { ok: false; error: string };

/**
 * Server Action backing the "New Service Request" form.
 *
 * `idempotencyKey` is generated once in the browser per *logical* submission
 * (see CreateServiceRequestForm) and reused verbatim on retries — that's what
 * lets us prove end-to-end idempotency: submitting the same key twice returns
 * the same serviceOrderId instead of creating a duplicate T_SERVICE_ORDER row.
 */
export async function createServiceRequestAction(
  rawInput: unknown,
  rawIdempotencyKey: unknown
): Promise<CreateServiceRequestActionResult> {
  const parsedInput = createServiceRequestSchema.safeParse(rawInput);
  if (!parsedInput.success) {
    const message = parsedInput.error.issues
      .map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`)
      .join("; ");
    return { ok: false, error: `Validation failed — ${message}` };
  }

  const parsedKey = idempotencyKeySchema.safeParse(rawIdempotencyKey);
  if (!parsedKey.success) {
    return { ok: false, error: parsedKey.error.issues[0]?.message ?? "Invalid idempotency key" };
  }

  const provider = getProvider();
  if (!provider.createServiceRequest) {
    return {
      ok: false,
      error: "Active provider does not support creating service requests. Set DB_PROVIDER=springboot.",
    };
  }

  try {
    const data = await provider.createServiceRequest(parsedInput.data, parsedKey.data);
    return { ok: true, data, replayed: data.replayed };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error creating service request";
    return { ok: false, error: message };
  }
}

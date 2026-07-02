"use client";

import { useState, useTransition } from "react";
import { Loader2, RefreshCw, Send } from "lucide-react";
import { Select } from "@/components/ui/Select";
import { showToast } from "@/components/ui/Toast";
import { SERVICE_TYPES } from "@/lib/serviceTypes";
import { createServiceRequestAction } from "@/actions/createServiceRequest";
import type { CreateServiceRequestInput, CreateServiceRequestResult } from "@/providers/IDashboardProvider";
import type { FilterOption } from "@/types/erd/dashboard";

interface CreateServiceRequestFormProps {
  ports: FilterOption[];
  onCreated?: () => void;
  onClose: () => void;
}

function newIdempotencyKey(): string {
  return crypto.randomUUID();
}

export function CreateServiceRequestForm({ ports, onCreated, onClose }: CreateServiceRequestFormProps) {
  const [portId, setPortId] = useState("all");
  const [serviceTypeId, setServiceTypeId] = useState(SERVICE_TYPES[0].id);
  const [quantity, setQuantity] = useState("1");
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => newIdempotencyKey());
  const [result, setResult] = useState<CreateServiceRequestResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const buildInput = (): CreateServiceRequestInput => ({
    portId,
    items: [{ serviceTypeId, quantityOrdered: Number(quantity) }],
  });

  const submit = (key: string) => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await createServiceRequestAction(buildInput(), key);
      if (!res.ok) {
        setErrorMsg(res.error);
        showToast(res.error);
        return;
      }
      setResult(res.data);
      showToast(
        res.replayed
          ? `Replayed — same idempotency key returned the existing order ${res.data.serviceOrderNo} (no duplicate created)`
          : `Created service order ${res.data.serviceOrderNo}`
      );
      onCreated?.();
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (portId === "all") {
      showToast("Pilih pelabuhan terlebih dahulu.");
      return;
    }
    submit(idempotencyKey);
  };

  const handleReplay = () => {
    // Deliberately resubmit the *same* idempotency key + same body to prove
    // the backend returns the original order instead of creating a new one.
    submit(idempotencyKey);
  };

  const handleReset = () => {
    setResult(null);
    setErrorMsg(null);
    setIdempotencyKey(newIdempotencyKey());
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4 mb-4 bg-gray-50/60">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-gray-700">Buat Service Request Baru</h4>
        <button onClick={onClose} className="text-xs text-gray-400 hover:text-gray-600">
          Tutup
        </button>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div>
          <label className="block text-xs text-gray-500 mb-1 font-medium">Pelabuhan</label>
          <Select
            value={portId}
            onChange={setPortId}
            options={ports}
            placeholder="Pilih Pelabuhan"
            disabled={isPending || !!result}
          />
        </div>

        <div>
          <label className="block text-xs text-gray-500 mb-1 font-medium">Jenis Layanan</label>
          <select
            value={serviceTypeId}
            onChange={(e) => setServiceTypeId(e.target.value)}
            disabled={isPending || !!result}
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:opacity-50"
          >
            {SERVICE_TYPES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} ({s.unit})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-gray-500 mb-1 font-medium">Kuantitas</label>
          <input
            type="number"
            min="1"
            step="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            disabled={isPending || !!result}
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:opacity-50"
          />
        </div>

        {!result && (
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={isPending}
              className="flex items-center gap-2 px-4 py-2 text-sm text-white rounded-lg transition-colors disabled:opacity-60"
              style={{ backgroundColor: "#1A3D7C" }}
            >
              {isPending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              {isPending ? "Mengirim..." : "Kirim Request"}
            </button>
          </div>
        )}
      </form>

      {errorMsg && (
        <p className="mt-3 text-xs text-red-600 bg-red-50 border border-red-100 rounded px-3 py-2">{errorMsg}</p>
      )}

      {result && (
        <div className="mt-3 text-xs bg-white border border-gray-200 rounded-lg p-3 space-y-2">
          <p className="text-gray-700">
            <span className="font-semibold">{result.serviceOrderNo}</span> — status{" "}
            <span className="font-medium">{result.orderStatus}</span>
            {result.replayed && (
              <span className="ml-2 inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-medium">
                Replayed (idempotent)
              </span>
            )}
          </p>
          <p className="text-gray-400 font-mono break-all">Idempotency-Key: {idempotencyKey}</p>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={handleReplay}
              disabled={isPending}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              title="Resubmit the exact same request + idempotency key"
            >
              {isPending ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
              Kirim Ulang (kunci sama)
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50"
            >
              Request Baru
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

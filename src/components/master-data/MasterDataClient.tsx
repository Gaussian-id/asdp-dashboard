"use client";

import { FormEvent, useMemo, useState, useTransition } from "react";
import {
  Anchor,
  Building2,
  CalendarDays,
  Database,
  Droplets,
  Fuel,
  MapPin,
  Plus,
  Search,
  X,
} from "lucide-react";
import { createOperatorAction, createTariffAction } from "@/actions/masterData";
import { showToast } from "@/components/ui/Toast";
import { formatRupiah } from "@/lib/format";
import type {
  LocationOption,
  MasterDataConfiguration,
  OperatorRecord,
  TariffRecord,
  TariffType,
} from "@/types/masterData";

type TabKey = "operators" | "sandar" | "bbm" | "air";
type ModalKind = "operator" | "tariff" | null;

interface MasterDataClientProps {
  initialData: MasterDataConfiguration;
  activeTab?: TabKey;
}

const TABS: { key: TabKey; label: string; tariffType?: TariffType; icon: React.ReactNode }[] = [
  { key: "operators", label: "Operator", icon: <Building2 size={16} /> },
  { key: "sandar", label: "Tarif Sandar dan Kepil", tariffType: "SANDAR", icon: <Anchor size={16} /> },
  { key: "bbm", label: "Tarif BBM", tariffType: "BBM", icon: <Fuel size={16} /> },
  { key: "air", label: "Tarif Air Tawar", tariffType: "AIR", icon: <Droplets size={16} /> },
];

const emptyOperatorForm = {
  customerCode: "",
  companyName: "",
  npwp: "",
  incentiveStatus: "NON_INSENTIF",
  ppnRate: "12",
  pphRate: "2",
  sktdNumber: "",
  active: true,
};

function defaultTariffForm(tariffType: TariffType, branchId: string, portId: string, dockId: string) {
  return {
    tariffType,
    branchId,
    portId,
    dockId,
    productType: tariffType === "BBM" ? "Solar" : "",
    componentName: tariffType === "BBM" ? "PERTAMINA" : "",
    waterType: tariffType === "AIR" ? "PDAM" : "",
    tariffPerCall: "",
    kepilTariffPerCall: tariffType === "SANDAR" ? "0" : "",
    tariffPerTon: "",
    effectiveDate: new Date().toISOString().slice(0, 10),
    active: true,
  };
}

export function MasterDataClient({ initialData, activeTab = "operators" }: MasterDataClientProps) {
  const [operators, setOperators] = useState(initialData.operators);
  const [tariffs, setTariffs] = useState(initialData.tariffs);
  const [search, setSearch] = useState("");
  const [branchId, setBranchId] = useState("all");
  const [portId, setPortId] = useState("all");
  const [dockId, setDockId] = useState("all");
  const [modalKind, setModalKind] = useState<ModalKind>(null);
  const [operatorForm, setOperatorForm] = useState(emptyOperatorForm);
  const [tariffForm, setTariffForm] = useState(defaultTariffForm("SANDAR", "", "", ""));
  const [isPending, startTransition] = useTransition();

  const activeMeta = TABS.find((tab) => tab.key === activeTab) ?? TABS[0];
  const isTariffTab = activeMeta.tariffType != null;

  const portsForFilter = useMemo(
    () => initialData.ports.filter((port) => branchId === "all" || port.parentId === branchId),
    [branchId, initialData.ports]
  );

  const docksForFilter = useMemo(
    () => initialData.docks.filter((dock) => portId === "all" || dock.parentId === portId),
    [portId, initialData.docks]
  );

  const formPorts = useMemo(
    () => initialData.ports.filter((port) => port.parentId === tariffForm.branchId),
    [initialData.ports, tariffForm.branchId]
  );

  const formDocks = useMemo(
    () => initialData.docks.filter((dock) => dock.parentId === tariffForm.portId),
    [initialData.docks, tariffForm.portId]
  );

  const filteredOperators = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return operators;
    return operators.filter((operator) =>
      [operator.customerCode, operator.companyName, operator.npwp, operator.sktdNumber]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    );
  }, [operators, search]);

  const filteredTariffs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const type = activeMeta.tariffType;
    return tariffs.filter((tariff) => {
      if (type && tariff.tariffType !== type) return false;
      if (branchId !== "all" && tariff.branchId !== branchId) return false;
      if (portId !== "all" && tariff.portId !== portId) return false;
      if (dockId !== "all" && tariff.dockId !== dockId) return false;
      if (!q) return true;
      return [
        tariff.branchName,
        tariff.portName,
        tariff.dockName,
        tariff.dockType,
        tariff.productType,
        tariff.componentName,
        tariff.waterType,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [activeMeta.tariffType, branchId, dockId, portId, search, tariffs]);

  const openOperatorModal = () => {
    setOperatorForm(emptyOperatorForm);
    setModalKind("operator");
  };

  const openTariffModal = (tariffType: TariffType) => {
    setTariffForm(defaultTariffForm(
      tariffType,
      branchId !== "all" ? branchId : "",
      portId !== "all" ? portId : "",
      dockId !== "all" ? dockId : ""
    ));
    setModalKind("tariff");
  };

  const handleCreateOperator = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const idempotencyKey = crypto.randomUUID();
    startTransition(() => {
      void (async () => {
        const result = await createOperatorAction(
          {
            ...operatorForm,
            ppnRate: toOptionalNumber(operatorForm.ppnRate),
            pphRate: toOptionalNumber(operatorForm.pphRate),
          },
          idempotencyKey
        );
        if (!result.ok) {
          showToast(result.error);
          return;
        }
        setOperators((current) => [...current, result.data].sort(byCompanyName));
        setModalKind(null);
        showToast(result.replayed ? "Operator replayed from idempotent request" : "Operator saved");
      })();
    });
  };

  const handleCreateTariff = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const idempotencyKey = crypto.randomUUID();
    startTransition(() => {
      void (async () => {
        const result = await createTariffAction(
          {
            ...tariffForm,
            tariffPerCall: toOptionalNumber(tariffForm.tariffPerCall),
            kepilTariffPerCall: toOptionalNumber(tariffForm.kepilTariffPerCall),
            tariffPerTon: toOptionalNumber(tariffForm.tariffPerTon),
          },
          idempotencyKey
        );
        if (!result.ok) {
          showToast(result.error);
          return;
        }
        setTariffs((current) => [...current, result.data].sort(byTariffScope));
        setModalKind(null);
        showToast(result.replayed ? "Tariff replayed from idempotent request" : "Tariff saved");
      })();
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs text-gray-500">Master Data &gt; Konfigurasi Master Data</p>
        <div className="mt-2 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Konfigurasi Master Data</h1>
            <p className="mt-1 text-sm text-gray-500">
              Operator, lokasi, tariff per call, dan placeholder BBM/Air Tawar berbasis Oracle.
            </p>
          </div>
          <button
            type="button"
            onClick={() => isTariffTab ? openTariffModal(activeMeta.tariffType!) : openOperatorModal()}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1A3D7C] px-4 text-sm font-medium text-white hover:bg-[#153369]"
          >
            <Plus size={16} />
            Tambah {isTariffTab ? "Tarif" : "Operator"}
          </button>
        </div>
      </div>

      {isTariffTab && (
        <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-gray-800">
            <MapPin size={18} className="text-[#1A3D7C]" />
            <h2 className="text-base font-semibold">Lokasi</h2>
          </div>
          <div className={`grid gap-3 ${activeTab === "air" ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
            <SelectField
              label="Cabang"
              value={branchId}
              options={initialData.branches}
              placeholder="Semua Cabang"
              onChange={(value) => {
                setBranchId(value);
                setPortId("all");
                setDockId("all");
              }}
            />
            <SelectField
              label="Pelabuhan"
              value={portId}
              options={portsForFilter}
              placeholder="Semua Pelabuhan"
              onChange={(value) => {
                setPortId(value);
                setDockId("all");
              }}
            />
            {activeTab !== "air" && (
              <SelectField
                label="Dermaga"
                value={dockId}
                options={docksForFilter}
                placeholder="Semua Dermaga"
                onChange={setDockId}
              />
            )}
          </div>
        </section>
      )}

      <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <Database size={18} className="text-[#1A3D7C]" />
            <h2 className="text-base font-semibold text-gray-900">{activeMeta.label}</h2>
          </div>
          <label className="relative block w-full md:w-80">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search..."
              className="h-10 w-full rounded-full border border-gray-200 bg-gray-50 pl-9 pr-3 text-sm text-gray-700 outline-none focus:border-[#1A3D7C] focus:ring-2 focus:ring-[#1A3D7C]/20"
            />
          </label>
        </div>

        <div className="overflow-x-auto">
          {activeTab === "operators" ? (
            <OperatorTable rows={filteredOperators} />
          ) : (
            <TariffTable rows={filteredTariffs} tab={activeTab} />
          )}
        </div>

        <div className="border-t border-gray-100 bg-gray-50 px-4 py-3 text-xs text-gray-500">
          Showing {activeTab === "operators" ? filteredOperators.length : filteredTariffs.length} entries
        </div>
      </section>

      {modalKind === "operator" && (
        <Modal title="Tambah Data Operator" onClose={() => setModalKind(null)}>
          <form onSubmit={handleCreateOperator} className="space-y-4">
            <TextField label="Kode Customer SAP" value={operatorForm.customerCode} onChange={(value) => setOperatorForm((form) => ({ ...form, customerCode: value }))} required />
            <TextField label="Nama Perusahaan" value={operatorForm.companyName} onChange={(value) => setOperatorForm((form) => ({ ...form, companyName: value }))} required />
            <TextField label="Nomor NPWP" value={operatorForm.npwp} onChange={(value) => setOperatorForm((form) => ({ ...form, npwp: value }))} />
            <SelectTextField
              label="Status Insentif"
              value={operatorForm.incentiveStatus}
              onChange={(value) => setOperatorForm((form) => ({ ...form, incentiveStatus: value }))}
              options={[
                ["INSENTIF", "Insentif"],
                ["NON_INSENTIF", "Non-Insentif"],
              ]}
            />
            <div className="grid grid-cols-2 gap-3">
              <TextField label="PPN (%)" type="number" value={operatorForm.ppnRate} onChange={(value) => setOperatorForm((form) => ({ ...form, ppnRate: value }))} />
              <TextField label="PPH (%)" type="number" value={operatorForm.pphRate} onChange={(value) => setOperatorForm((form) => ({ ...form, pphRate: value }))} />
            </div>
            <TextField label="SKTD" value={operatorForm.sktdNumber} onChange={(value) => setOperatorForm((form) => ({ ...form, sktdNumber: value }))} />
            <ActiveToggle checked={operatorForm.active} onChange={(active) => setOperatorForm((form) => ({ ...form, active }))} />
            <ModalActions pending={isPending} onCancel={() => setModalKind(null)} />
          </form>
        </Modal>
      )}

      {modalKind === "tariff" && (
        <Modal title={`Tambah Data ${tariffTitle(tariffForm.tariffType)}`} onClose={() => setModalKind(null)}>
          <form onSubmit={handleCreateTariff} className="space-y-4">
            <SelectField
              label="Cabang"
              value={tariffForm.branchId}
              allValue=""
              options={initialData.branches}
              placeholder="Pilih Cabang"
              onChange={(value) => setTariffForm((form) => ({ ...form, branchId: value, portId: "", dockId: "" }))}
              required
            />
            <SelectField
              label="Pelabuhan"
              value={tariffForm.portId}
              allValue=""
              options={formPorts}
              placeholder="Pilih Pelabuhan"
              onChange={(value) => setTariffForm((form) => ({ ...form, portId: value, dockId: "" }))}
              required
            />
            {tariffForm.tariffType !== "AIR" && (
              <SelectField
                label="Dermaga"
                value={tariffForm.dockId}
                allValue=""
                options={formDocks}
                placeholder="Pilih Dermaga"
                onChange={(value) => setTariffForm((form) => ({ ...form, dockId: value }))}
                required
              />
            )}
            {tariffForm.tariffType === "SANDAR" && (
              <div className="grid grid-cols-2 gap-3">
                <TextField label="Tarif/Call" type="number" value={tariffForm.tariffPerCall} onChange={(value) => setTariffForm((form) => ({ ...form, tariffPerCall: value }))} required />
                <TextField label="Tarif Kepil" type="number" value={tariffForm.kepilTariffPerCall} onChange={(value) => setTariffForm((form) => ({ ...form, kepilTariffPerCall: value }))} />
              </div>
            )}
            {tariffForm.tariffType === "BBM" && (
              <>
                <TextField label="Jenis BBM" value={tariffForm.productType} onChange={(value) => setTariffForm((form) => ({ ...form, productType: value }))} />
                <TextField label="Komponen Tarif" value={tariffForm.componentName} onChange={(value) => setTariffForm((form) => ({ ...form, componentName: value }))} />
                <TextField label="Tarif/Ton (Rp)" type="number" value={tariffForm.tariffPerTon} onChange={(value) => setTariffForm((form) => ({ ...form, tariffPerTon: value }))} required />
              </>
            )}
            {tariffForm.tariffType === "AIR" && (
              <>
                <TextField label="Jenis Air" value={tariffForm.waterType} onChange={(value) => setTariffForm((form) => ({ ...form, waterType: value }))} />
                <TextField label="Tarif/Ton" type="number" value={tariffForm.tariffPerTon} onChange={(value) => setTariffForm((form) => ({ ...form, tariffPerTon: value }))} required />
              </>
            )}
            <TextField label="Tanggal Mulai" type="date" value={tariffForm.effectiveDate} onChange={(value) => setTariffForm((form) => ({ ...form, effectiveDate: value }))} required icon={<CalendarDays size={16} />} />
            <ActiveToggle checked={tariffForm.active} onChange={(active) => setTariffForm((form) => ({ ...form, active }))} />
            <ModalActions pending={isPending} onCancel={() => setModalKind(null)} />
          </form>
        </Modal>
      )}
    </div>
  );
}

function OperatorTable({ rows }: { rows: OperatorRecord[] }) {
  if (rows.length === 0) return <EmptyState />;
  return (
    <table className="min-w-[980px] w-full text-sm">
      <thead className="bg-[#F3F0FA] text-gray-600">
        <tr>
          {["Kode Customer SAP", "Nama Perusahaan", "Nomor NPWP", "Status Insentif", "PPN", "PPH", "SKTD", "Aktif"].map((header) => (
            <th key={header} className="px-4 py-3 text-left font-medium">{header}</th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100 text-gray-700">
        {rows.map((row) => (
          <tr key={row.operatorId} className="hover:bg-gray-50">
            <td className="px-4 py-3 tabular-nums">{row.customerCode}</td>
            <td className="px-4 py-3 font-medium text-gray-900">{row.companyName}</td>
            <td className="px-4 py-3">{row.npwp ?? "-"}</td>
            <td className="px-4 py-3">{operatorStatus(row.incentiveStatus)}</td>
            <td className="px-4 py-3">{row.ppnRate ?? 0}%</td>
            <td className="px-4 py-3">{row.pphRate ?? 0}%</td>
            <td className="px-4 py-3 text-[#3B82F6]">{row.sktdNumber ?? "-"}</td>
            <td className="px-4 py-3"><StatusPill active={row.active} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TariffTable({ rows, tab }: { rows: TariffRecord[]; tab: TabKey }) {
  if (rows.length === 0) return <EmptyState />;
  const headers = tab === "sandar"
    ? ["No", "Cabang", "Pelabuhan", "Dermaga", "Jenis Dermaga", "Tarif/Call", "Tarif Kepil", "Start Date", "Aktif"]
    : tab === "bbm"
      ? ["No", "Cabang", "Pelabuhan", "Dermaga", "Jenis BBM", "Komponen Tarif", "Tarif/Ton", "Start Date", "Aktif"]
      : ["No", "Cabang", "Pelabuhan", "Jenis Air", "Tarif/Ton", "Start Date", "Aktif"];

  return (
    <table className="min-w-[980px] w-full text-sm">
      <thead className="bg-[#F3F0FA] text-gray-700">
        <tr>
          {headers.map((header) => (
            <th key={header} className="px-4 py-3 text-left font-medium">{header}</th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100 text-gray-700">
        {rows.map((row, index) => (
          <tr key={row.tariffId} className="hover:bg-gray-50">
            <td className="px-4 py-3 tabular-nums">{index + 1}</td>
            <td className="px-4 py-3">{branchLabel(row.branchName)}</td>
            <td className="px-4 py-3">{row.portName}</td>
            {tab !== "air" && <td className="px-4 py-3">{row.dockName ?? "-"}</td>}
            {tab === "sandar" && (
              <>
                <td className="px-4 py-3">{row.dockType ?? "-"}</td>
                <td className="px-4 py-3 font-medium">{formatRupiah(row.tariffPerCall ?? 0)}</td>
                <td className="px-4 py-3">{formatRupiah(row.kepilTariffPerCall ?? 0)}</td>
              </>
            )}
            {tab === "bbm" && (
              <>
                <td className="px-4 py-3"><span className="rounded-md border border-gray-200 bg-gray-50 px-2 py-1 text-xs">{row.productType ?? "Solar"}</span></td>
                <td className="px-4 py-3">{row.componentName ?? "-"}</td>
                <td className="px-4 py-3 font-medium">{formatPlainNumber(row.tariffPerTon ?? 0)}</td>
              </>
            )}
            {tab === "air" && (
              <>
                <td className="px-4 py-3">{row.waterType ?? "-"}</td>
                <td className="px-4 py-3 font-medium">{formatPlainNumber(row.tariffPerTon ?? 0)}</td>
              </>
            )}
            <td className="px-4 py-3">{formatDateOnly(row.effectiveDate)}</td>
            <td className="px-4 py-3"><StatusPill active={row.active} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SelectField({
  label,
  value,
  options,
  placeholder,
  onChange,
  required = false,
  allValue = "all",
}: {
  label: string;
  value: string;
  options: LocationOption[];
  placeholder: string;
  onChange: (value: string) => void;
  required?: boolean;
  allValue?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-gray-500">{label}</span>
      <select
        value={value}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 outline-none focus:border-[#1A3D7C] focus:ring-2 focus:ring-[#1A3D7C]/20"
      >
        <option value={allValue}>{placeholder}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function SelectTextField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: [string, string][];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-gray-500">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 outline-none focus:border-[#1A3D7C] focus:ring-2 focus:ring-[#1A3D7C]/20"
      >
        {options.map(([id, label]) => (
          <option key={id} value={id}>{label}</option>
        ))}
      </select>
    </label>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  icon,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-gray-500">{label}</span>
      <span className="relative block">
        {icon && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">{icon}</span>}
        <input
          type={type}
          required={required}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 outline-none focus:border-[#1A3D7C] focus:ring-2 focus:ring-[#1A3D7C]/20 ${icon ? "pl-9" : ""}`}
        />
      </span>
    </label>
  );
}

function ActiveToggle({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm text-gray-600">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 rounded border-gray-300 text-[#1A3D7C] focus:ring-[#1A3D7C]"
      />
      Aktif
    </label>
  );
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-hidden rounded-lg bg-white shadow-xl">
        <div className="flex h-14 items-center justify-between border-b border-gray-200 px-5">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <button type="button" onClick={onClose} className="text-gray-500 hover:text-gray-800" aria-label="Close modal">
            <X size={20} />
          </button>
        </div>
        <div className="max-h-[calc(90vh-3.5rem)] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

function ModalActions({ pending, onCancel }: { pending: boolean; onCancel: () => void }) {
  return (
    <div className="-mx-5 -mb-5 mt-5 flex justify-end gap-3 border-t border-gray-200 bg-gray-50 px-5 py-4">
      <button
        type="button"
        onClick={onCancel}
        className="h-10 rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-700 hover:bg-white"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={pending}
        className="h-10 rounded-lg bg-[#1A3D7C] px-4 text-sm font-medium text-white hover:bg-[#153369] disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? "Menyimpan..." : "Simpan"}
      </button>
    </div>
  );
}

function StatusPill({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
      active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"
    }`}>
      {active ? "Ya" : "Tidak"}
    </span>
  );
}

function EmptyState() {
  return (
    <div className="flex h-40 items-center justify-center text-sm text-gray-500">
      Data tidak ditemukan.
    </div>
  );
}

function toOptionalNumber(value: string) {
  return value === "" ? undefined : Number(value);
}

function formatPlainNumber(value: number) {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);
}

function formatDateOnly(value: string | null) {
  if (!value) return "-";
  return new Date(`${value}T00:00:00`).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function operatorStatus(value: string | null) {
  return value === "INSENTIF" ? "Insentif" : "Non-Insentif";
}

function branchLabel(value: string) {
  return value.replace(/^Cabang\s+/i, "");
}

function tariffTitle(type: TariffType) {
  if (type === "SANDAR") return "Tarif Sandar";
  if (type === "BBM") return "Tarif BBM";
  return "Air Tawar";
}

function byCompanyName(a: OperatorRecord, b: OperatorRecord) {
  return a.companyName.localeCompare(b.companyName);
}

function byTariffScope(a: TariffRecord, b: TariffRecord) {
  return `${a.tariffType}-${a.branchName}-${a.portName}-${a.dockName ?? ""}`.localeCompare(
    `${b.tariffType}-${b.branchName}-${b.portName}-${b.dockName ?? ""}`
  );
}

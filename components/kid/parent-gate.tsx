"use client";

import { useEffect, useState } from "react";

async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode("banafsha:" + pin);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Pintu PIN untuk halaman orang tua. PIN dibuat saat pertama kali dibuka dan disimpan di perangkat ini. */
export function ParentGate({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<"loading" | "create" | "ask" | "open">("loading");
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      if (sessionStorage.getItem("banafsha-parent-ok") === "1") setMode("open");
      else setMode(localStorage.getItem("banafsha-parent-pin") ? "ask" : "create");
    } catch {
      setMode("open");
    }
  }, []);

  async function submit() {
    setError("");
    if (!/^\d{4,6}$/.test(pin)) {
      setError("PIN harus 4 sampai 6 angka.");
      return;
    }
    if (mode === "create") {
      if (pin !== pin2) {
        setError("Kedua PIN harus sama.");
        return;
      }
      localStorage.setItem("banafsha-parent-pin", await hashPin(pin));
    } else if ((await hashPin(pin)) !== localStorage.getItem("banafsha-parent-pin")) {
      setError("PIN salah. Coba lagi.");
      return;
    }
    sessionStorage.setItem("banafsha-parent-ok", "1");
    setMode("open");
  }

  if (mode === "loading") return <div className="p-8 text-center">Memuat...</div>;
  if (mode === "open") return <>{children}</>;

  return (
    <div className="mx-auto mt-10 max-w-sm space-y-4 rounded-3xl bg-card p-6 text-center shadow-md">
      <p className="text-5xl" aria-hidden="true">🔒</p>
      <h1 className="text-2xl font-bold">Halaman Orang Tua</h1>
      <p className="text-muted-foreground">
        {mode === "create" ? "Buat PIN 4-6 angka untuk mengunci halaman ini dari anak." : "Masukkan PIN untuk masuk."}
      </p>
      <input
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={6}
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
        placeholder="PIN"
        className="w-full rounded-2xl border-2 p-3 text-center text-2xl tracking-widest outline-none focus:border-primary"
      />
      {mode === "create" && (
        <input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={6}
          value={pin2}
          onChange={(e) => setPin2(e.target.value.replace(/\D/g, ""))}
          placeholder="Ulangi PIN"
          className="w-full rounded-2xl border-2 p-3 text-center text-2xl tracking-widest outline-none focus:border-primary"
        />
      )}
      {error && <p className="font-medium text-red-600">{error}</p>}
      <button onClick={submit} className="w-full rounded-full bg-primary py-3 text-lg font-bold text-primary-foreground hover:opacity-90">
        {mode === "create" ? "Simpan PIN" : "Masuk"}
      </button>
    </div>
  );
}

import type { Metadata } from "next"

export const metadata: Metadata = { title: "Dashboard - BANAFSHA" }

export default function Page() {
  return (
    <div className="flex flex-col gap-6 p-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Selamat datang, Banafsha! 👋</h1>
        <p className="text-muted-foreground">
          Ini adalah pusat pembelajaranmu. Pilih menu di sebelah kiri untuk mulai berlatih soal atau melihat bank soal.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
        {/* Kartu 1 */}
        <div className="rounded-xl border bg-card text-card-foreground shadow-sm p-6">
          <h3 className="font-semibold leading-none tracking-tight">Latihan Interaktif</h3>
          <p className="text-sm text-muted-foreground mt-2">Kerjakan soal-soal seru untuk menguji pemahamanmu.</p>
          <a href="/analytics" className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 px-4 py-2 mt-4 w-full">
            Mulai Latihan
          </a>
        </div>

        {/* Kartu 2 */}
        <div className="rounded-xl border bg-card text-card-foreground shadow-sm p-6">
          <h3 className="font-semibold leading-none tracking-tight">Bank Soal</h3>
          <p className="text-sm text-muted-foreground mt-2">Lihat koleksi soal yang tersedia untuk dipelajari.</p>
          <a href="/tasks" className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 px-4 py-2 mt-4 w-full">
            Buka Bank Soal
          </a>
        </div>

        {/* Kartu 3 */}
        <div className="rounded-xl border bg-card text-card-foreground shadow-sm p-6">
          <h3 className="font-semibold leading-none tracking-tight">Data Siswa</h3>
          <p className="text-sm text-muted-foreground mt-2">Kelola profil dan pantau riwayat belajar.</p>
          <a href="/users" className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-secondary text-secondary-foreground hover:bg-secondary/80 h-9 px-4 py-2 mt-4 w-full">
            Lihat Profil
          </a>
        </div>
      </div>
    </div>
  )
}
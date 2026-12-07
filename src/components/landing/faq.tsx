"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FadeIn } from "@/components/landing/fade-in";
import { SectionHeading } from "@/components/landing/section-heading";

const FAQ_ITEMS = [
  {
    question: "Apakah ScaleUP benar-benar gratis?",
    answer:
      "Ya, 100% gratis. Semua fitur — Kalkulator HPP + AI, Kasir POS, Stok Bahan, Cashflow, sampai Laporan Laba Rugi — aktif penuh tanpa biaya apa pun. Tidak ada versi berbayar, tagihan bulanan, atau perpanjangan tersembunyi.",
  },
  {
    question: "Apakah ada biaya tersembunyi?",
    answer:
      "Tidak ada. Anda tidak perlu memasukkan kartu kredit atau data pembayaran sama sekali. Buka aplikasi, langsung pakai semua fitur selamanya.",
  },
  {
    question: "Apakah bisa didownload ke ponsel?",
    answer:
      "Bisa. Buka ScaleUP di Chrome atau Edge lalu klik tombol Install — aplikasi akan terpasang di layar utama seperti aplikasi biasa. Di iPhone, gunakan Safari: ketuk ikon Share lalu pilih Tambahkan ke Layar Utama.",
  },
  {
    question: "Bagaimana jika saya tidak tahu semua komponen biaya HPP?",
    answer:
      "Fitur AI membantu mengidentifikasi biaya yang sering terlewat seperti kemasan, stiker, listrik, dan gas. Anda tinggal konfirmasi komponen yang disarankan, sisanya dihitung otomatis.",
  },
  {
    question: "Saya punya toko offline, apakah bisa dipakai?",
    answer:
      "Bisa. Kasir POS-nya didesain untuk toko offline: transaksi cepat, cetak struk, dan rekap shift berjalan normal tanpa perlu integrasi marketplace sama sekali.",
  },
  {
    question: "Apakah bisa diakses dari banyak perangkat?",
    answer:
      "Bisa. Aplikasi berbasis web, jadi cukup satu akun untuk login dari laptop, tablet, maupun HP. Data stok dan transaksi tersinkron real-time di semua perangkat.",
  },
  {
    question: "Apakah saya butuh training khusus?",
    answer:
      "Tidak perlu. Setup awal kurang dari 10 menit dan setiap fitur dilengkapi panduan singkat. Kalau masih bingung, grup WhatsApp Premium dan priority support siap membantu.",
  },
  {
    question: "Bagaimana keamanan data bisnis saya?",
    answer:
      "Data tersimpan aman dengan enkripsi dan hanya bisa diakses melalui akun Anda. Anda juga bisa mengatur permission per karyawan sehingga data sensitif tetap terbatas.",
  },
] as const;

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-24 bg-muted/40 py-16 md:py-24">
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <SectionHeading title="Pertanyaan yang sering diajukan." />
        </FadeIn>
        <FadeIn delay={0.1}>
          <Accordion
            type="single"
            collapsible
            className="mt-10 rounded-2xl border border-border bg-card px-5 sm:px-6"
          >
            {FAQ_ITEMS.map((item) => (
              <AccordionItem key={item.question} value={item.question}>
                <AccordionTrigger className="text-left text-sm font-semibold text-foreground sm:text-base">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </FadeIn>
      </div>
    </section>
  );
}

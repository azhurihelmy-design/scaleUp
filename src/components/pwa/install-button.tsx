"use client";

import { useState } from "react";
import { Share2, SquarePlus, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useInstallApp, type InstallOutcome } from "./use-install";

interface InstallAppButtonProps {
  className?: string;
  variant?: "default" | "outline" | "secondary" | "ghost" | "link" | "destructive";
  size?: "default" | "sm" | "lg" | "icon";
  label?: string;
}

/** Tombol install PWA — pakai prompt bawaan browser, dialog petunjuk di iOS */
export function InstallAppButton({
  className,
  variant = "outline",
  size = "lg",
  label = "Install ke Ponsel",
}: InstallAppButtonProps) {
  const { canInstall, install, installed, isIos } = useInstallApp();
  const [iosOpen, setIosOpen] = useState(false);

  if (installed || !canInstall) return null;

  const handleClick = async () => {
    const outcome: InstallOutcome = await install();
    if (outcome === "unavailable" && isIos) setIosOpen(true);
  };

  return (
    <>
      <Button variant={variant} size={size} className={className} onClick={handleClick}>
        <Smartphone className="h-4 w-4" /> {label}
      </Button>
      <IosInstallDialog open={iosOpen} onOpenChange={setIosOpen} />
    </>
  );
}

/** Petunjuk "Tambahkan ke Layar Utama" untuk iPhone/iPad (Safari tidak menyediakan prompt) */
export function IosInstallDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-primary" /> Install ke iPhone/iPad
          </DialogTitle>
          <DialogDescription>
            Di iOS, install dilakukan lewat menu Safari (3 langkah):
          </DialogDescription>
        </DialogHeader>
        <ol className="space-y-3 text-sm leading-relaxed">
          <li className="flex items-start gap-3 rounded-lg border p-3">
            <Share2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              Buka ScaleUP di <strong>Safari</strong>, lalu ketuk ikon{" "}
              <strong>Share</strong> (kotak dengan panah ke atas).
            </span>
          </li>
          <li className="flex items-start gap-3 rounded-lg border p-3">
            <SquarePlus className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              Gulir ke bawah dan pilih <strong>Tambahkan ke Layar Utama</strong>.
            </span>
          </li>
          <li className="flex items-start gap-3 rounded-lg border p-3">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              Ketuk <strong>Tambah</strong>. ScaleUP kini ada di layar utama
              seperti aplikasi biasa.
            </span>
          </li>
        </ol>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { useEffect } from "react";

/** Registrasi service worker (wajib agar PWA bisa diinstall & jalan offline) */
export function RegisterSW() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // SW gagal register tidak boleh memblokir aplikasi
      });
    }
  }, []);

  return null;
}

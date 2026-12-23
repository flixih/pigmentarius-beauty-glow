import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { callFn } from "@/lib/club";

/**
 * "Añadir a Apple Wallet" / "Añadir a Google Wallet" for a card token. Each one shows only when that
 * wallet is set up on the server; the card token is the only key, like the card page itself.
 */
export default function WalletButtons({ token, apple, google }: { token: string; apple: boolean; google: boolean }) {
  const { lang } = useLanguage();
  const es = lang === "es";
  const [state, setState] = useState<"" | "busy" | "error">("");
  if (!apple && !google) return null;
  // The server signs the Google pass for this card.
  const addToGoogle = async () => {
    setState("busy");
    try {
      const r = await callFn("club-public", { action: "wallet", token });
      if (!r.url) throw new Error("off");
      window.location.href = r.url;
    } catch { setState("error"); }
  };
  return (
    <div className="space-y-3">
      {apple && (
        <a href={`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/apple-wallet/pass?t=${encodeURIComponent(token)}`} className="w-full flex items-center justify-center gap-3"
          style={{ minHeight: 56, padding: "0 24px", borderRadius: 12, background: "#000", border: "1px solid #A6A6A6", color: "#fff", fontSize: 17, fontWeight: 500 }}>
          <svg width="30" height="24" viewBox="0 0 30 24" aria-hidden="true">
            <rect x="1" y="1" width="28" height="22" rx="4" fill="#DEDBCE" />
            <rect x="3" y="3" width="24" height="5" rx="1.5" fill="#40A5D9" />
            <rect x="3" y="6" width="24" height="5" rx="1.5" fill="#FFB003" />
            <rect x="3" y="9" width="24" height="5" rx="1.5" fill="#40C740" />
            <rect x="3" y="12" width="24" height="5" rx="1.5" fill="#F26D5F" />
            <path d="M1 14h8c1.2 0 1.6.6 2.1 1.6.8 1.5 2 2.4 3.9 2.4s3.1-.9 3.9-2.4c.5-1 .9-1.6 2.1-1.6h8v5a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4z" fill="#DEDBCE" />
          </svg>
          {es ? "Añadir a Apple Wallet" : "Add to Apple Wallet"}
        </a>
      )}
      {google && (
        <button type="button" onClick={addToGoogle} disabled={state === "busy"} className="w-full flex items-center justify-center gap-3"
          style={{ minHeight: 52, padding: "0 24px", borderRadius: 999, background: "#1F1F1F", border: "1px solid #747775", color: "#fff", fontSize: 16, fontWeight: 500 }}>
          <svg width="28" height="24" viewBox="0 0 28 24" aria-hidden="true">
            <rect x="1" y="1" width="26" height="22" rx="5" fill="#34A853" />
            <rect x="1" y="5" width="26" height="18" rx="5" fill="#FBBC04" />
            <rect x="1" y="9" width="26" height="14" rx="5" fill="#EA4335" />
            <path d="M1 13c5 0 8 4 13 4s8-4 13-4v5a5 5 0 0 1-5 5H6a5 5 0 0 1-5-5z" fill="#4285F4" />
          </svg>
          {state === "busy" ? (es ? "Abriendo…" : "Opening…") : es ? "Añadir a Google Wallet" : "Add to Google Wallet"}
        </button>
      )}
      {state === "error" && (
        <p role="alert" className="text-sm mt-2 text-center" style={{ color: "hsl(0 60% 40%)" }}>
          {es ? "No se pudo abrir Google Wallet. Intenta de nuevo en un momento." : "Google Wallet could not be opened. Please try again in a moment."}
        </p>
      )}
    </div>
  );
}

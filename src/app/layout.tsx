import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Comedor de campamento",
  description: "Demo con datos inventados: control de comidas en un campamento minero.",
  robots: { index: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR">
      <body className="min-h-dvh antialiased">
        <p className="bg-casco px-4 py-1 text-center text-sm font-medium text-roca">Demo: empresas, personas y cifras son inventadas.</p>
        {children}
      </body>
    </html>
  );
}

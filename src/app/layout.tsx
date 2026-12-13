import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Simulador MASC México | Entrenamiento en Mediación LGMASC",
  description:
    "Simulador web de entrenamiento práctico para Personas Facilitadoras en México conforme a la Ley General de Mecanismos Alternativos de Solución de Controversias (LGMASC) y Rúbrica Oficial de 20 Criterios.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-MX">
      <body className="min-h-screen bg-[#F8FAFC] font-sans text-[#0F172A] antialiased">
        {children}
      </body>
    </html>
  );
}

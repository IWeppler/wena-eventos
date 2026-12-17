import type { Metadata } from "next";
import { funnelDisplay } from "@/shared/ui/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wena Eventos",
  description: "Invitaciones digitales con confirmación de asistencia.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`${funnelDisplay.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}

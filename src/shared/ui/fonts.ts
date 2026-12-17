import { Archivo_Black, Cormorant_Garamond, DM_Serif_Display, Fraunces, Fredoka, Funnel_Display, Instrument_Sans, Space_Grotesk } from "next/font/google";

export const funnelDisplay = Funnel_Display({ variable: "--font-funnel-display", subsets: ["latin"], display: "swap" });

export const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"] });

export const instrument = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin"] });

export const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
});

export const archivo = Archivo_Black({ variable: "--font-archivo", subsets: ["latin"], weight: "400", preload: false });
export const dmSerif = DM_Serif_Display({ variable: "--font-dm-serif", subsets: ["latin"], weight: "400", preload: false });
export const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], preload: false });
export const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"], preload: false });

"use client";

import { ArrowUpRight, Asterisk, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { previewData } from "./plantillas/preview-data";
import styles from "./home.module.css";

const scenes = [
  { id: "noche", title: "Tu fiesta", type: "Casamiento" },
  { id: "postal", title: "Tu cumple", type: "Cumpleaños" },
  { id: "moderna", title: "Tus quince", type: "Quince años" },
];

export function EventHero() {
  const [index, setIndex] = useState(0);
  const scene = scenes[index];
  const example = previewData(scene.id);
  const href = "/plantillas/" + scene.id;

  return (
    <section className={styles.hero} aria-label="Invitaciones digitales" data-motion="hero">
      <div key={scene.id} className={styles.scene} data-scene={scene.id} />
      <header className={styles.header}>
        <span className={styles.logo}><Asterisk aria-hidden strokeWidth={4} />wena</span>
        <nav aria-label="Navegación principal">
          <Link href="/plantillas">Plantillas</Link>
          <Link href="#como-funciona">Cómo funciona</Link>
          <Link href="/ingresar" className={styles.login}>Ingresar</Link>
        </nav>
      </header>
      <div className={styles.stage}>
        <h1>{scene.title}<br />{scene.id === "moderna" ? "empiezan" : "empieza"} acá</h1>
        <p>Creá tu invitación digital, compartila por WhatsApp y recibí las confirmaciones en un solo lugar.</p>
        <div className={styles.actions}>
          <Link href="/plantillas" className={styles.primary}>Crear invitación <ArrowUpRight size={20} aria-hidden /></Link>
          <Link href={href}>Ver ejemplo</Link>
        </div>
      </div>
      <div className={styles.explore}>
        <div className={styles.picker} role="group" aria-label="Elegí una celebración">
          {scenes.map(({ id, type }, i) => (
            <button key={id} onClick={() => setIndex(i)} aria-pressed={i === index}>{type}</button>
          ))}
        </div>
        <div className={styles.controls}>
          <button aria-label="Ejemplo anterior" onClick={() => setIndex((index + scenes.length - 1) % scenes.length)}><ChevronLeft /></button>
          <Link href={href} aria-live="polite">{example.hosts} <ArrowUpRight size={16} aria-hidden /></Link>
          <button aria-label="Ejemplo siguiente" onClick={() => setIndex((index + 1) % scenes.length)}><ChevronRight /></button>
        </div>
      </div>
    </section>
  );
}

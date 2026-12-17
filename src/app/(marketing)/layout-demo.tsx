"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Clock, MapPin, Shirt, MailCheck } from "lucide-react";
import styles from "./home.module.css";

const sections = [
  { title: "Ubicación", detail: "Salón Los Aromos, Santa Fe", Icon: MapPin },
  { title: "Cronograma", detail: "20:30 Recepción · 22:00 Cena", Icon: Clock },
  { title: "Vestimenta", detail: "Elegante sport", Icon: Shirt },
  { title: "Confirmación", detail: "Hasta el 10 de noviembre", Icon: MailCheck },
];

export function LayoutDemo() {
  const [order, setOrder] = useState(sections);
  const list = useRef<HTMLOListElement>(null);
  const positions = useRef(new Map<HTMLElement, number>());

  useLayoutEffect(() => {
    for (const [item, top] of positions.current) {
      if (top === item.offsetTop) continue;
      item.animate(
        [{ transform: `translateY(${top - item.offsetTop}px)` }, { transform: "translateY(0)" }],
        { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" },
      );
    }
    positions.current.clear();
  }, [order]);

  function move(index: number, direction: number) {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      list.current?.querySelectorAll("li").forEach((item) => positions.current.set(item, item.offsetTop));
    }
    const next = [...order];
    const [section] = next.splice(index, 1);
    next.splice(index + direction, 0, section);
    setOrder(next);
  }

  return (
    <ol ref={list} className={styles.demo} aria-label="Secciones de ejemplo" aria-live="polite">
      {order.map(({ title, detail, Icon }, index) => (
        <li key={title}>
          <Icon aria-hidden size={21} />
          <span>{title}<small>{detail}</small></span>
          <button aria-label={`Subir ${title}`} disabled={index === 0} onClick={() => move(index, -1)}>
            <ArrowUp size={18} aria-hidden />
          </button>
          <button aria-label={`Bajar ${title}`} disabled={index === order.length - 1} onClick={() => move(index, 1)}>
            <ArrowDown size={18} aria-hidden />
          </button>
        </li>
      ))}
    </ol>
  );
}

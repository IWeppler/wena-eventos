import { ArrowUp, ArrowUpRight, Asterisk, Link2, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { templates } from "@/modules/templates";
import { EventHero } from "./event-hero";
import { LandingMotion } from "./landing-motion";
import { LayoutDemo } from "./layout-demo";
import { TemplateThumbnail } from "./plantillas/template-thumbnail";
import { RecoveryRedirect } from "./recovery-redirect";
import styles from "./home.module.css";

const occasions = [
  { label: "Casamiento", template: templates.ribera },
  { label: "Quince años", template: templates.moderna },
  { label: "Cumpleaños", template: templates.postal },
  { label: "Casamiento", template: templates.noche },
];

const casualPlans = [
  { template: templates.sobremesa, description: "Para comidas, asados y juntadas." },
  { template: templates.escapada, description: "Para viajes cortos y salidas en grupo." },
];

export default function Home() {
  return (
    <>
      <Landing />
      <Footer />
    </>
  );
}

function Landing() {
  return (
    <main id="inicio" className={styles.home}>
      <RecoveryRedirect />
      <LandingMotion />
      <EventHero />
      <section className={styles.gallery} data-motion="cards">
        <div className={styles.heading}>
          <h2>Elegí tu estilo</h2>
          <Link href="/plantillas">Ver todas las plantillas <ArrowUpRight size={19} aria-hidden /></Link>
        </div>
        <ul className={styles.deck}>
          {occasions.map(({ label, template }) => (
            <li key={template.id} className="min-w-0">
              <Link href={`/plantillas/${template.id}`} className={styles.card}>
                <TemplateThumbnail template={template} className="aspect-[5/6] rounded-xl" />
                <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-2">
                  <h3 className="text-lg font-bold">{template.name}</h3>
                  <span className="text-sm">{template.premium ? "Plan Completo" : "Gratis"}</span>
                </div>
                <p className="text-sm text-tinta-suave">{label}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section id="eventos-casuales" aria-labelledby="casual-title" className={styles.casual}>
        <div className={styles.casualInner}>
          <div className={styles.casualIntro}>
            <h2 id="casual-title">Eventos casuales</h2>
            <p>Mandá un solo enlace con la hora y el lugar, y enterate de quién se suma.</p>
          </div>
          <ul className={styles.casualPlans}>
            {casualPlans.map(({ template, description }) => (
              <li key={template.id}>
                <Link href={`/plantillas/${template.id}`} className={styles.casualCard}>
                  <TemplateThumbnail template={template} className="aspect-[5/6] rounded-xl" />
                  <div>
                    <h3>{template.name}</h3>
                    <p>{description}</p>
                  </div>
                  <ArrowUpRight size={20} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <div className={styles.story}>
        <section id="como-funciona" className={styles.layout} data-motion="edit">
          <div className={styles.feature}>
            <div>
              <h2>Armá tu invitación a tu manera</h2>
              <p>¿Primero el mapa o los horarios? Probá las flechas para ordenar las secciones. En el editor podés sumar una cuenta regresiva, regalos y un contacto para consultas.</p>
            </div>
            <LayoutDemo />
          </div>
        </section>
        <section className={styles.share} data-motion="send">
          <div className={styles.feature}>
            <div>
              <h2>Compartila por WhatsApp</h2>
              <p>Mandá el enlace al grupo o por chat individual. Si cambia el horario, editá y volvé a publicar. Tus invitados verán los cambios en el mismo enlace.</p>
            </div>
            <div className={styles.chat}>
              <span className={styles.flap} aria-hidden />
              <div>
                <p>¡Nos casamos! 💍 ¿Nos acompañás? Acá te dejamos todos los detalles.</p>
                <Link href="/plantillas/botanica">
                  <TemplateThumbnail template={templates.botanica} className="w-20 shrink-0 aspect-[5/6] rounded-lg" />
                  <span>Juli y Fran<small>Ver invitación de ejemplo</small></span>
                  <ArrowUpRight aria-hidden />
                </Link>
              </div>
            </div>
          </div>
        </section>
        <section className={styles.guests} data-motion="guests">
          <div className={styles.feature}>
            <div>
              <h2>¿Quién viene a la fiesta?</h2>
              <p>Consultá quién confirmó, cuántos acompañantes vienen y qué menú necesitan. En los casamientos también podés recibir sugerencias de canciones.</p>
              <Link href="/mis-eventos" className={styles.primary}>Ir a Mis eventos <ArrowUpRight size={19} aria-hidden /></Link>
            </div>
            <ul className={styles.list} aria-label="Ejemplo de lista de invitados">
              <li><span>Carla Pérez<small>1 acompañante · Menú sin gluten</small></span><strong>Confirmó</strong></li>
              <li><span>Tomás Ruiz</span><strong>Pendiente</strong></li>
              <li><span>Ana Torres</span><strong>No asiste</strong></li>
            </ul>
          </div>
        </section>
      </div>
      <section id="privacidad" className={styles.privacy}>
        <h2>¿A quién querés invitar?</h2>
        <div>
          <article>
            <Link2 aria-hidden />
            <h3>Evento público</h3>
            <p>Compartí el enlace en redes o en tus grupos. Cualquier persona que lo reciba puede abrir la invitación.</p>
          </article>
          <article>
            <LockKeyhole aria-hidden />
            <h3>Evento privado <small>En desarrollo</small></h3>
            <p>Para celebraciones más íntimas, la idea es que solo puedan ver los detalles las personas que invites.</p>
          </article>
        </div>
      </section>
      <section className={styles.guide} data-motion="final">
        <div>
          <h2>¿Ya tenés fecha?</h2>
          <Link href="/plantillas" className={styles.primary}>Elegir diseño <ArrowUpRight size={21} aria-hidden /></Link>
        </div>
      </section>
    </main>
  );
}

function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <div className={styles.footerBrand}>
          <Asterisk aria-hidden strokeWidth={4} />wena
        </div>
        <nav aria-label="Pie de página" className={styles.footerNav}>
          <div>
            <h2>Invitaciones</h2>
            <Link href="/plantillas">Plantillas</Link>
            <Link href="#eventos-casuales">Eventos casuales</Link>
            <Link href="#como-funciona">Cómo funciona</Link>
            <Link href="#privacidad">Tipos de evento</Link>
          </div>
          <div>
            <h2>Tu cuenta</h2>
            <Link href="/mis-eventos">Mis eventos</Link>
            <Link href="/ingresar">Ingresar</Link>
            <Link href="/registro">Crear cuenta</Link>
          </div>
        </nav>
        <div className={styles.footerBase}>
          <small>© Wena Eventos</small>
          <a href="#inicio">Volver arriba <ArrowUp size={18} aria-hidden /></a>
        </div>
      </div>
    </footer>
  );
}

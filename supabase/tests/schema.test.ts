/**
 * Prueba la migración y sus reglas de seguridad (RLS y permisos por columna) sobre PGlite,
 * un Postgres que corre dentro de Node. No reemplaza probar contra Supabase, pero cubre
 * lo que más importa: quién puede ver y tocar qué.
 */
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const dir = (p: string) => fileURLToPath(new URL(p, import.meta.url));

const ANA = "00000000-0000-4000-8000-0000000000a1";
const BETO = "00000000-0000-4000-8000-0000000000b2";

let db: PGlite;

type Role = "anon" | "authenticated" | "service_role";

/** Corre `fn` como un rol de la API (y un usuario), y deshace todo al terminar. */
async function as<T>(role: Role, userId: string | null, fn: (tx: Transaction) => Promise<T>): Promise<T> {
  let result!: T;
  await db
    .transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [userId ?? ""]);
      await tx.exec(`set local role ${role}`);
      result = await fn(tx);
      throw new Rollback();
    })
    .catch((e) => {
      if (!(e instanceof Rollback)) throw e;
    });
  return result;
}
class Rollback extends Error {}

/** Comprueba que la consulta falle con ese error, sin abortar el resto de la transacción. */
async function fails(tx: Transaction, error: RegExp, sql: string, params: unknown[] = []) {
  await tx.exec("savepoint esperado");
  await expect(tx.query(sql, params)).rejects.toThrow(error);
  await tx.exec("rollback to savepoint esperado");
}

async function rows<T = Record<string, unknown>>(tx: Transaction, sql: string, params: unknown[] = []) {
  return (await tx.query<T>(sql, params)).rows;
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(readFileSync(dir("./supabase-stub.sql"), "utf8"));
  for (const file of readdirSync(dir("../migrations")).sort()) {
    await db.exec(readFileSync(dir(`../migrations/${file}`), "utf8"));
  }
  // Datos base, como superusuario: dos organizadores, un evento con invitación cada uno.
  await db.exec(`
    insert into auth.users (id, email, raw_user_meta_data) values
      ('${ANA}', 'ana@example.com', '{"full_name": "  Ana Pérez "}'),
      ('${BETO}', 'beto@example.com', '{}');
    insert into public.events (id, owner_id, type, title, hosts, main_date) values
      ('10000000-0000-4000-8000-000000000001', '${ANA}', 'quince', 'Mis 15', 'Sofía', '2027-04-10'),
      ('20000000-0000-4000-8000-000000000002', '${BETO}', 'casamiento', 'Nos casamos', 'Juli y Fran', '2027-05-20');
    insert into public.invitations (id, event_id, name, slug, template_id, starts_at) values
      ('11000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Cena', 'sofi-15', 'moderna', '2027-04-10T21:30:00-03:00'),
      ('22000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 'Fiesta', 'juli-y-fran', 'moderna', '2027-05-20T20:00:00-03:00');
    insert into public.guests (id, event_id, name) values
      ('12000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Martina'),
      ('23000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 'Lucas');
  `);
});

const ANA_EVENT = "10000000-0000-4000-8000-000000000001";
const ANA_INV = "11000000-0000-4000-8000-000000000001";
const ANA_GUEST = "12000000-0000-4000-8000-000000000001";
const BETO_EVENT = "20000000-0000-4000-8000-000000000002";
const BETO_GUEST = "23000000-0000-4000-8000-000000000002";

describe("perfiles", () => {
  it("se crean solos al registrarse, con el nombre limpio", async () => {
    const profiles = (await db.query<{ id: string; full_name: string | null; role: string }>(
      "select id, full_name, role from public.profiles order by id",
    )).rows;
    expect(profiles).toEqual([
      { id: ANA, full_name: "Ana Pérez", role: "organizador" },
      { id: BETO, full_name: null, role: "organizador" },
    ]);
  });

  it("cada uno ve solo el suyo y no puede cambiarse el rol", async () => {
    await as("authenticated", ANA, async (tx) => {
      expect(await rows(tx, "select id from public.profiles")).toEqual([{ id: ANA }]);
      await fails(tx, /permission denied/, "update public.profiles set role = 'admin'");
    });
  });
});

describe("anon (navegador sin login)", () => {
  it("no puede leer ni escribir ninguna tabla", async () => {
    for (const table of ["profiles", "events", "invitations", "guests", "responses", "payments", "prices", "slug_redirects"]) {
      await as("anon", null, async (tx) => {
        await fails(tx, /permission denied/, `select * from public.${table}`);
      });
    }
  });

  it("no puede publicar", async () => {
    await as("anon", null, async (tx) => {
      await fails(tx, /permission denied/, "select * from public.publish_invitation($1, 1, '{}', '{}', '2027-01-01')", [ANA_INV]);
    });
  });
});

describe("organizador", () => {
  it("solo muestra sugerencias de canciones al organizador del evento", async () => {
    await as("service_role", null, async (tx) => {
      await tx.query("update public.events set type = 'casamiento', main_date = current_date + 60 where id = $1", [ANA_EVENT]);
      await tx.query("update public.invitations set status = 'publicada', published_config = '{}', published_at = now() where id = $1", [ANA_INV]);
      const answer = {
        id: "30000000-0000-4000-8000-000000000001", invitation_id: ANA_INV, guest_id: ANA_GUEST,
        attending: true, companions_count: 0, companions_names: [], song_suggestion: "September — Earth, Wind & Fire",
        client_token: "30000000-0000-4000-8000-000000000002",
      };
      const contact = { name: "Martina", existing_response: false, possible_duplicate: false };
      const save = "select public.save_rsvp_response($1::jsonb, $2::jsonb) as result";
      expect(await rows(tx, save, [JSON.stringify(answer), JSON.stringify(contact)])).toEqual([{ result: { id: answer.id } }]);
      const repeated = { ...answer, id: "30000000-0000-4000-8000-000000000003" };
      expect(await rows(tx, save, [JSON.stringify(repeated), JSON.stringify(contact)])).toEqual([{ result: { id: answer.id } }]);

      await tx.exec("set local role authenticated");
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [ANA]);
      expect(await rows(tx, "select song_suggestion from public.responses where id = $1", [answer.id]))
        .toEqual([{ song_suggestion: answer.song_suggestion }]);
      await fails(tx, /permission denied/, save, [JSON.stringify(answer), JSON.stringify(contact)]);
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [BETO]);
      expect(await rows(tx, "select song_suggestion from public.responses where id = $1", [answer.id])).toEqual([]);

      await tx.exec("set local role service_role");
      await tx.query(save, [JSON.stringify({ ...answer, attending: false }), JSON.stringify({ ...contact, existing_response: true })]);
      expect(await rows(tx, "select song_suggestion from public.responses where id = $1", [answer.id])).toEqual([{ song_suggestion: null }]);
    });
  });

  it("crea el evento y su primera invitación juntos, y revierte si el enlace ya existe", async () => {
    const sql = `select public.create_event_with_draft(
      'otro', 'Mi nuevo evento', '2027-08-01', '2027-08-01T21:30:00-03:00', $1, 'moderna', '{}'
    ) as id`;
    await as("anon", null, async (tx) => {
      await fails(tx, /permission denied/, sql, ["mi-nuevo-evento"]);
    });
    await as("authenticated", ANA, async (tx) => {
      const [created] = await rows<{ id: string }>(tx, sql, ["mi-nuevo-evento"]);
      expect(await rows(tx, `
        select e.owner_id, e.title, i.status, i.draft_version
        from public.invitations i join public.events e on e.id = i.event_id
        where i.id = $1
      `, [created.id])).toEqual([{ owner_id: ANA, title: "Mi nuevo evento", status: "borrador", draft_version: 1 }]);

      await fails(tx, /duplicate key/, sql, ["mi-nuevo-evento"]);
      expect(await rows(tx, "select id from public.events where title = 'Mi nuevo evento'")).toHaveLength(1);

      // La otra cuenta intenta leer y guardar sobre el mismo borrador.
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [BETO]);
      expect(await rows(tx, "select id from public.invitations where id = $1", [created.id])).toEqual([]);
      const result = await tx.query(
        "update public.invitations set draft_version = 2 where id = $1 and draft_version = 1", [created.id],
      );
      expect(result.affectedRows).toBe(0);
    });
  });

  it("ve solo sus eventos, invitaciones e invitados", async () => {
    await as("authenticated", ANA, async (tx) => {
      expect(await rows(tx, "select id from public.events")).toEqual([{ id: ANA_EVENT }]);
      expect(await rows(tx, "select id from public.invitations")).toEqual([{ id: ANA_INV }]);
      expect(await rows(tx, "select id from public.guests")).toEqual([{ id: ANA_GUEST }]);
    });
  });

  it("no puede tocar lo de otro (los cambios afectan 0 filas)", async () => {
    await as("authenticated", ANA, async (tx) => {
      const r = await tx.query("update public.events set title = 'Hackeado' where id = $1", [BETO_EVENT]);
      expect(r.affectedRows).toBe(0);
      const d = await tx.query("delete from public.guests where id = $1", [BETO_GUEST]);
      expect(d.affectedRows).toBe(0);
      await fails(tx, /row-level security/, "insert into public.guests (event_id, name) values ($1, 'Intruso')", [BETO_EVENT]);
      await fails(tx, /row-level security/, "insert into public.invitations (event_id, name, slug, template_id, starts_at) values ($1, 'X', 'robada', 'moderna', now())",
          [BETO_EVENT]);
    });
  });

  it("agrega y edita contactos propios desde la sesión del organizador", async () => {
    await as("authenticated", ANA, async (tx) => {
      const [guest] = await rows<{ id: string }>(tx,
        "insert into public.guests (event_id, name, phone, source) values ($1, 'Invitada', '3491550100', 'manual') returning id",
        [ANA_EVENT]);
      expect(await rows(tx, "select id from public.responses where guest_id = $1", [guest.id])).toEqual([]);
      expect(await rows(tx, "update public.guests set name = 'Nombre corregido' where id = $1 and event_id = $2 returning id", [guest.id, ANA_EVENT]))
        .toEqual([guest]);
      expect(await rows(tx, "update public.guests set name = 'Intruso' where id = $1 and event_id = $2 returning id", [BETO_GUEST, BETO_EVENT]))
        .toEqual([]);
    });
  });

  it("crea un evento propio con plan gratis, y no puede elegir el plan ni el dueño", async () => {
    await as("authenticated", ANA, async (tx) => {
      const [ev] = await rows<{ owner_id: string; plan: string; status: string }>(
        tx,
        "insert into public.events (type, title, main_date) values ('cumpleanos', 'Mis 40', '2027-08-01') returning owner_id, plan, status",
      );
      expect(ev).toEqual({ owner_id: ANA, plan: "gratis", status: "activo" });
      await fails(tx, /permission denied/, "insert into public.events (type, title, main_date, plan) values ('otro', 'Gratis no', '2027-08-01', 'completo')");
      await fails(tx, /permission denied/, "insert into public.events (owner_id, type, title, main_date) values ($1, 'otro', 'A nombre de otro', '2027-08-01')", [BETO]);
      await fails(tx, /permission denied/, "update public.events set plan = 'completo' where id = $1", [ANA_EVENT]);
    });
  });

  it("guarda el borrador con control de versión, pero no puede publicar a mano", async () => {
    await as("authenticated", ANA, async (tx) => {
      const ok = await tx.query(
        "update public.invitations set draft_config = '{\"schemaVersion\":3}', draft_version = draft_version + 1 where id = $1 and draft_version = 1 returning draft_version, updated_at > created_at as touched",
        [ANA_INV],
      );
      expect(ok.rows).toEqual([{ draft_version: 2, touched: true }]);
      // Otra pestaña con la versión vieja no pisa nada.
      const stale = await tx.query("update public.invitations set draft_config = '{}' where id = $1 and draft_version = 1", [ANA_INV]);
      expect(stale.affectedRows).toBe(0);
      for (const col of ["published_config = '{}'", "status = 'publicada'", "slug = 'otro-slug'", "max_companions = 5"]) {
        await fails(tx, /permission denied/, `update public.invitations set ${col} where id = $1`, [ANA_INV]);
      }
      await fails(tx, /permission denied/, "select * from public.publish_invitation($1, 2, '{}', '{}', '2027-01-01')", [ANA_INV]);
    });
  });

  it("no puede crear respuestas (solo entran por el RSVP del servidor) ni ver pagos ajenos", async () => {
    await as("authenticated", ANA, async (tx) => {
      await fails(tx, /permission denied/, "insert into public.responses (event_id, invitation_id, guest_id, attending, client_token) values ($1, $2, $3, true, gen_random_uuid())",
          [ANA_EVENT, ANA_INV, ANA_GUEST]);
      expect(await rows(tx, "select * from public.payments")).toEqual([]);
    });
  });
});

describe("servidor (service_role)", () => {
  it("registra respuestas y evita duplicados por client_token", async () => {
    await as("service_role", null, async (tx) => {
      const token = "99999999-0000-4000-8000-000000000001";
      await tx.query(
        "insert into public.responses (event_id, invitation_id, guest_id, attending, companions_count, client_token) values ($1, $2, $3, true, 1, $4)",
        [ANA_EVENT, ANA_INV, ANA_GUEST, token],
      );
      await fails(tx, /duplicate key/, "insert into public.responses (event_id, invitation_id, guest_id, attending, client_token) values ($1, $2, $3, true, $4)",
          [ANA_EVENT, ANA_INV, ANA_GUEST, token]);
    });
  });

  it("no mezcla invitados e invitaciones de eventos distintos", async () => {
    await as("service_role", null, async (tx) => {
      await fails(tx, /foreign key/, "insert into public.responses (event_id, invitation_id, guest_id, attending, client_token) values ($1, $2, $3, true, gen_random_uuid())",
          [ANA_EVENT, ANA_INV, BETO_GUEST]);
      await fails(tx, /foreign key/, "insert into public.responses (event_id, invitation_id, guest_id, attending, client_token) values ($1, $2, $3, true, gen_random_uuid())",
          [BETO_EVENT, ANA_INV, BETO_GUEST]);
    });
  });

  it("rechaza datos incoherentes", async () => {
    await as("service_role", null, async (tx) => {
      const bad = [
        "update public.invitations set companions = 'cantidad', max_companions = 0 where id = $1",
        "update public.invitations set rsvp_deadline = starts_at + interval '1 day' where id = $1",
        "update public.invitations set status = 'publicada' where id = $1",
        "update public.invitations set slug = 'Con Mayúsculas' where id = $1",
      ];
      for (const sql of bad) {
        await fails(tx, /check constraint/, sql, [ANA_INV]);
      }
    });
  });

  it("publica evento e invitación juntos y detecta borradores desactualizados", async () => {
    await as("service_role", null, async (tx) => {
      const details = {
        event: { title: "Mis 15", hosts: "Sofi" },
        invitation: {
          name: "Cena",
          startsAt: "2027-04-10T21:30:00-03:00",
          venueName: "Salón Nuevo",
          venueAddress: null,
          mapsUrl: null,
          rsvp: { open: true, deadline: "2027-04-01T23:59:00-03:00", companions: "cantidad", maxCompanions: 2 },
        },
      };
      const config = { schemaVersion: 3, templateId: "moderna", blocks: [] };
      const [r] = await rows(tx, "select * from public.publish_invitation($1, 1, $2, $3, '2027-04-10')", [ANA_INV, details, config]);
      expect(r).toEqual({ slug: "sofi-15", event_id: ANA_EVENT, version: 2, draft_version: 2 });

      const [inv] = await rows(
        tx,
        "select status, venue_name, companions, max_companions, draft_details, published_config = draft_config as same from public.invitations where id = $1",
        [ANA_INV],
      );
      expect(inv).toEqual({ status: "publicada", venue_name: "Salón Nuevo", companions: "cantidad", max_companions: 2, draft_details: null, same: true });
      const [ev] = await rows(tx, "select hosts from public.events where id = $1", [ANA_EVENT]);
      expect(ev).toEqual({ hosts: "Sofi" });

      await fails(tx, /conflict/, "select * from public.publish_invitation($1, 1, $2, $3, '2027-04-10')", [ANA_INV, details, config]);
      await fails(tx, /not_found/, "select * from public.publish_invitation($1, 1, $2, $3, '2027-04-10')", ["99000000-0000-4000-8000-000000000009", details, config]);
    });
  });
});

describe("auditoría del esquema", () => {
  it("todas las tablas de public tienen RLS", async () => {
    const r = await db.query("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity");
    expect(r.rows).toEqual([]);
  });

  it("toda clave foránea tiene un índice que empieza por su primera columna", async () => {
    const r = await db.query(`
      select conrelid::regclass::text as tabla, conname from pg_constraint c
      where c.contype = 'f' and c.connamespace = 'public'::regnamespace
        and not exists (
          select 1 from pg_index i
          where i.indrelid = c.conrelid and (i.indkey::int2[])[0] = c.conkey[1]
        )`);
    expect(r.rows).toEqual([]);
  });

  it("anon no accede a tablas y las funciones respetan los permisos de cada rol", async () => {
    const grants = await db.query("select table_name from information_schema.role_table_grants where grantee = 'anon' and table_schema = 'public'");
    expect(grants.rows).toEqual([]);
    const fns = await db.query(`
      select p.proname from pg_proc p
      where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
        and (has_function_privilege('anon', p.oid, 'execute') or (
          has_function_privilege('authenticated', p.oid, 'execute')
          and p.oid <> 'public.create_event_with_draft(public.event_type,text,date,timestamptz,text,text,jsonb)'::regprocedure
        ))
        and p.proname <> 'set_updated_at'`);
    expect(fns.rows).toEqual([]);
  });
});

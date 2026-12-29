/**
 * Locais de leitura criados pela pessoa. Os fixos (casa, trajeto...) ficam em
 * `LOCATION_OPTIONS`.
 */
import { asc, count, eq } from 'drizzle-orm';

import type { Database } from './client';
import { LOCATION_OPTIONS } from './labels';
import { locations, sessions, type SessionLocation } from './schema';

/** Onde a sessão aconteceu: um local fixo ou um criado pela pessoa. */
export type Place = { location: SessionLocation | null; locationId: number | null };

export type CustomLocation = {
  id: number;
  name: string;
  /** Sessões registradas nele */
  sessionCount: number;
};

/** Do primeiro criado ao último. */
export function getCustomLocations(db: Pick<Database, 'select'>): CustomLocation[] {
  return db
    .select({
      id: locations.id,
      name: locations.name,
      sessionCount: count(sessions.id),
    })
    .from(locations)
    .leftJoin(sessions, eq(sessions.locationId, locations.id))
    .groupBy(locations.id)
    .orderBy(asc(locations.id))
    .all();
}

const nameKey = (name: string) =>
  name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/**
 * Cria o local ou devolve o que já existe com esse nome, sem contar acentos e
 * maiúsculas. `null` se o nome estiver vazio.
 */
export function findOrCreateLocation(db: Database, name: string): Place | null {
  const key = nameKey(name);
  if (!key) return null;
  const fixed = LOCATION_OPTIONS.find((option) => nameKey(option.label) === key);
  if (fixed) return { location: fixed.value, locationId: null };
  const existing = getCustomLocations(db).find((location) => nameKey(location.name) === key);
  if (existing) return { location: null, locationId: existing.id };
  const [{ id }] = db
    .insert(locations)
    .values({ name: name.trim() })
    .returning({ id: locations.id })
    .all();
  return { location: null, locationId: id };
}

/** Exclui o local. As sessões registradas nele continuam, sem local. */
export function deleteLocation(db: Database, id: number) {
  db.transaction((tx) => {
    tx.update(sessions).set({ locationId: null }).where(eq(sessions.locationId, id)).run();
    tx.delete(locations).where(eq(locations.id, id)).run();
  });
}

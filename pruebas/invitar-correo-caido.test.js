import { describe, it, expect, afterAll } from 'vitest';
import { query } from '../lib/db.cjs';
import { altaColaborador } from '../lib/colaboradores.cjs';

const correoCaido = async () => { throw Object.assign(new Error('Invalid login: 535 BadCredentials'), { code: 'EAUTH' }); };

const CORREO = 'prueba-correo-caido@ejemplo.test';
afterAll(() => query(`DELETE FROM tokens_acceso WHERE usuario = $1`, [CORREO]));

describe('invitar con el correo caído', () => {
  it('247. la invitación se guarda y se devuelve el enlace aunque Gmail rechace el envío', async () => {
    const r = await altaColaborador({ nombre: 'Persona de prueba', usuario: CORREO, puedeSubirFacturasGenerales: false, invitadoPor: null }, correoCaido);

    expect(r.yaExistia).toBe(false);
    expect(r.correoFallido).toBe(true);
    expect(r.enlace).toMatch(/\/invitacion\/[0-9a-f]{64}$/);
    const { rows } = await query(`SELECT 1 FROM tokens_acceso WHERE usuario = $1 AND tipo = 'invitacion' AND usado_en IS NULL`, [CORREO]);
    expect(rows).toHaveLength(1);
  });
});

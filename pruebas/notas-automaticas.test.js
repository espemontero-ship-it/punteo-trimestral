import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { limpiar, sembrarLinea, lineaPorId } from './ayuda.js';
import {
  parsearCSV, emparejarIngresosConLarpManager, vincularPagoAMano, desvincularPago, resolverPagoLarpManager,
  asegurarTablaPagosLarpManager, rellenarNotasQueFaltan,
} from '../lib/larpmanager.cjs';
import { marcarDevolucion } from '../lib/devoluciones.cjs';
import { query } from '../lib/db.cjs';

const ZAPHOD = 'Zaphod Beeblebrox';
const PROYECTO = 'Wield 2';
const MARCA_UNICA = 'notas-que-faltan';

async function limpiarTodo() {
  await asegurarTablaPagosLarpManager();
  await query(`UPDATE larpmanager_pagos SET movimiento_id = NULL WHERE nombre_real = $1`, [ZAPHOD]);
  await limpiar();
  await query(`DELETE FROM larpmanager_pagos WHERE nombre_real = $1`, [ZAPHOD]);
  await query(`DELETE FROM proyectos WHERE nombre = $1`, [PROYECTO]);
  try { await query(`DELETE FROM ajustes_unicos WHERE nombre = $1`, [MARCA_UNICA]); } catch {  }
}
beforeEach(limpiarTodo);
afterAll(limpiarTodo);

const concepto = 'TRANSFERENCIAS BEEBLEBROX ZAPHOD 140000071';

async function subirPago({ evento = 'Wield #2', neto = 13 } = {}) {
  const csv = Buffer.from(['Member,Method,Event,Net,Date,Info', `"${ZAPHOD} - Zaphod",Wire,${evento},${neto},29/09/2026,`].join('\r\n'));
  const resultados = await emparejarIngresosConLarpManager(parsearCSV(csv), null);
  const { rows: [pago] } = await query(`SELECT * FROM larpmanager_pagos WHERE nombre_real = $1 ORDER BY id DESC LIMIT 1`, [ZAPHOD]);
  return { pago, resultados };
}

async function proyecto() {
  const { rows: [p] } = await query(`INSERT INTO proyectos (nombre) VALUES ($1) RETURNING id`, [PROYECTO]);
  return p.id;
}

const notaDe = async id => (await lineaPorId(id)).nota_final;

describe('las notas que la app escribe sola', () => {
  it('460. al marcar una devolución, su nota pasa a ser "devolución - nombre"; si ya tenía otra, no se toca', async () => {
    const sinNota = await sembrarLinea({ importe: -300, concepto: 'TRANSFERENCIAS ALGUIEN Refund' });
    const conNota = await sembrarLinea({ importe: -90, concepto: 'TRANSFERENCIAS OTRA Refund' });
    await query(`UPDATE movimientos SET nota_final = 'la he escrito yo' WHERE id = $1`, [conNota.id]);

    await marcarDevolucion(sinNota.id, 'Alguien');
    await marcarDevolucion(conNota.id, 'Otra');
    const sinNombre = await sembrarLinea({ importe: -50, concepto: 'TRANSFERENCIAS Refund' });
    await marcarDevolucion(sinNombre.id, '  ');
    expect(await notaDe(sinNombre.id)).toBe('devolución');

    expect(await notaDe(sinNota.id)).toBe('devolución - Alguien');
    expect(await notaDe(conNota.id)).toBe('la he escrito yo');
  });

  it('461. al enlazar un pago de LarpManager a mano, la línea recibe "ingreso ticket - proyecto"', async () => {
    await proyecto();
    const linea = await sembrarLinea({ importe: 13, concepto, fecha: '2026-09-29' });
    const { pago } = await subirPago();

    await vincularPagoAMano(pago.id, linea.id);

    expect(await notaDe(linea.id)).toBe('ingreso ticket - Wield 2');
  });

  it('462. si no se conoce el proyecto, la nota es solo "ingreso ticket"', async () => {
    const linea = await sembrarLinea({ importe: 13, concepto, fecha: '2026-09-29' });
    const { pago } = await subirPago({ evento: 'Evento que no es de ningún proyecto' });

    await vincularPagoAMano(pago.id, linea.id);

    expect(await notaDe(linea.id)).toBe('ingreso ticket');
  });

  it('463. una nota que ya estaba escrita en la línea no se pisa', async () => {
    await proyecto();
    const aMano = await sembrarLinea({ importe: 13, concepto: 'INGRESO SIN NOMBRE', fecha: '2026-09-29', estado: 'resuelta' });
    await query(`UPDATE movimientos SET nota_final = 'nota mía' WHERE id = $1`, [aMano.id]);
    const { pago } = await subirPago();
    await vincularPagoAMano(pago.id, aMano.id);
    expect(await notaDe(aMano.id)).toBe('nota mía');

    await limpiarTodo();
    await proyecto();
    const sola = await sembrarLinea({ importe: 13, concepto, fecha: '2026-09-29', estado: 'resuelta' });
    await query(`UPDATE movimientos SET nota_final = 'nota mía' WHERE id = $1`, [sola.id]);
    await subirPago();
    expect(await notaDe(sola.id)).toBe('nota mía');
  });

  it('464. al aceptar la propuesta de LarpManager de una línea, también recibe la nota', async () => {
    await proyecto();
    const linea = await sembrarLinea({ importe: 13, concepto, fecha: '2026-09-29' });
    const { resultados } = await subirPago();
    const propuesta = resultados.find(r => String(r.movimientoId) === String(linea.id)).candidatos[0];

    await resolverPagoLarpManager(linea.id, propuesta);

    expect(await notaDe(linea.id)).toBe('ingreso ticket - Wield 2');
  });

  it('465. cuando una subida de LarpManager enlaza sola una línea ya resuelta y sin nota, recibe la nota con el proyecto del evento', async () => {
    await proyecto();
    const linea = await sembrarLinea({ importe: 13, concepto, fecha: '2026-09-29', estado: 'resuelta' });

    const { resultados } = await subirPago();

    expect(resultados.find(r => String(r.movimientoId) === String(linea.id))).toMatchObject({ tipo: 'match_ya_resuelta' });
    expect(await notaDe(linea.id)).toBe('ingreso ticket - Wield 2');
  });

  it('466. al desenlazar el pago se quita la nota automática, pero no una que hayas cambiado', async () => {
    await proyecto();
    const a = await sembrarLinea({ importe: 13, concepto, fecha: '2026-09-29' });
    const { pago } = await subirPago();
    await vincularPagoAMano(pago.id, a.id);
    expect(await notaDe(a.id)).toBe('ingreso ticket - Wield 2');

    await desvincularPago(pago.id);
    expect(await notaDe(a.id)).toBeNull();

    await vincularPagoAMano(pago.id, a.id);
    await query(`UPDATE movimientos SET nota_final = 'ticket de Zaphod' WHERE id = $1`, [a.id]);
    await desvincularPago(pago.id);
    expect(await notaDe(a.id)).toBe('ticket de Zaphod');
  });
});

describe('rellenar una sola vez las notas que ya faltaban', () => {
  async function escenario() {
    await proyecto();
    const devolucionSinNota = await sembrarLinea({ importe: -300, concepto: 'TRANSFERENCIAS ALGUIEN Refund' });
    await marcarDevolucion(devolucionSinNota.id, 'Alguien');
    await query(`UPDATE movimientos SET nota_final = NULL WHERE id = $1`, [devolucionSinNota.id]);

    const ingresoSinNota = await sembrarLinea({ importe: 13, concepto, fecha: '2026-09-29' });
    const { pago } = await subirPago();
    await vincularPagoAMano(pago.id, ingresoSinNota.id);
    await query(`UPDATE movimientos SET nota_final = NULL WHERE id = $1`, [ingresoSinNota.id]);

    const ingresoConNota = await sembrarLinea({ importe: 20, concepto: 'OTRO INGRESO', fecha: '2026-09-29', estado: 'resuelta' });
    await query(`UPDATE movimientos SET nota_final = 'ticket' WHERE id = $1`, [ingresoConNota.id]);
    await query(
      `INSERT INTO larpmanager_pagos (nombre_real, evento, importe, fecha, movimiento_id, estado, firma, orden)
       VALUES ($1, 'Wield #2', 20, '2026-09-29', $2, 'resuelta', 'firma-propia-de-la-prueba', 0)`, [ZAPHOD, ingresoConNota.id]
    );

    const proveedorTicket = await sembrarLinea({ importe: 30, concepto: 'INGRESO CON PROVEEDOR TICKET', estado: 'resuelta' });
    await query(`UPDATE movimientos SET proveedor = 'ticket' WHERE id = $1`, [proveedorTicket.id]);

    const stripe = await sembrarLinea({ importe: 149.9, concepto: 'TRANSFERENCIA DE STRIPE', estado: 'resuelta' });
    await query(`UPDATE movimientos SET proveedor = 'Stripe' WHERE id = $1`, [stripe.id]);

    return { devolucionSinNota, ingresoSinNota, ingresoConNota, proveedorTicket, stripe };
  }

  it('467. rellena las devoluciones y los ingresos con pago de LarpManager que no tenían nota, y nada más', async () => {
    const e = await escenario();

    const hechas = await rellenarNotasQueFaltan();

    expect(hechas).toBe(2);
    expect(await notaDe(e.devolucionSinNota.id)).toBe('devolución - Alguien');
    expect(await notaDe(e.ingresoSinNota.id)).toBe('ingreso ticket - Wield 2');
    expect(await notaDe(e.ingresoConNota.id)).toBe('ticket');
    expect(await notaDe(e.proveedorTicket.id)).toBeNull();
    expect(await notaDe(e.stripe.id)).toBeNull();
  });

  it('468. solo se hace una vez: si después se borra una nota, no se vuelve a rellenar', async () => {
    const e = await escenario();
    await rellenarNotasQueFaltan();
    await query(`UPDATE movimientos SET nota_final = NULL WHERE id = $1`, [e.devolucionSinNota.id]);

    const hechas = await rellenarNotasQueFaltan();

    expect(hechas).toBe(0);
    expect(await notaDe(e.devolucionSinNota.id)).toBeNull();
  });
});

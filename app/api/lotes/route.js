const { listarTodosLosLotes } = require('../../../lib/lotes.cjs');
const { crearColaboradores } = require('../../../lib/colaboradores.cjs');

const MAX_PERSONAS = 200;

export async function GET() {
  const lotes = await listarTodosLosLotes();
  return Response.json({ lotes });
}

export async function POST(request) {
  const { personas, proyectoId, puedeSubirFacturasGenerales } = await request.json();
  if (!Array.isArray(personas) || personas.length === 0) {
    return Response.json({ error: 'Faltan nombre y correo.' }, { status: 400 });
  }
  if (personas.length > MAX_PERSONAS) {
    return Response.json({ error: `Máximo ${MAX_PERSONAS} personas de una vez.` }, { status: 400 });
  }
  const limpias = personas.map(p => ({ nombre: String(p?.nombre || '').trim(), usuario: String(p?.usuario || '').trim() }));
  const mala = limpias.find(p => !p.nombre || !p.usuario.includes('@'));
  if (mala) {
    return Response.json({ error: `Falta el nombre o el correo de "${mala.nombre || mala.usuario}".` }, { status: 400 });
  }

  try {
    const resultado = await crearColaboradores(limpias, {
      proyectoId: proyectoId || null, puedeSubirFacturasGenerales: !!puedeSubirFacturasGenerales,
    });
    return Response.json({ ok: true, personas: resultado });
  } catch (err) {
    if (err.status) return Response.json({ error: err.message }, { status: err.status });
    throw err;
  }
}

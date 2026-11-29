const { actualizarEstadoColaborador, actualizarPermisoInvitar, actualizarPermisoFacturasGenerales, actualizarProyectoColaborador } = require('../../../../lib/colaboradores.cjs');

export async function PATCH(request, { params }) {
  const { id } = await params;
  const { estado, puedeInvitar, puedeSubirFacturasGenerales, proyectoId } = await request.json();
  try {
    if (estado !== undefined) await actualizarEstadoColaborador(id, estado);
    if (puedeInvitar !== undefined) await actualizarPermisoInvitar(id, puedeInvitar);
    if (puedeSubirFacturasGenerales !== undefined) await actualizarPermisoFacturasGenerales(id, puedeSubirFacturasGenerales);
    if (proyectoId !== undefined) await actualizarProyectoColaborador(id, proyectoId);
    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ error: err.message }, { status: err.status || 500 });
  }
}

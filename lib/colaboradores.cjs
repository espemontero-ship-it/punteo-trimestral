const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { query } = require('./db.cjs');
const { asegurarEsquemaReembolso } = require('./lotes.cjs');

async function verificarColaborador(usuario, password) {
  const { rows } = await query(
    `SELECT id, nombre, usuario, password_hash, rol, estado FROM colaboradores WHERE usuario = $1`,
    [usuario]
  );
  if (rows.length === 0) return null;
  const colaborador = rows[0];
  const ok = await bcrypt.compare(password || '', colaborador.password_hash);
  if (!ok) return null;
  return { id: colaborador.id, nombre: colaborador.nombre, usuario: colaborador.usuario, rol: colaborador.rol, estado: colaborador.estado };
}

async function listarColaboradores() {
  const { rows } = await query(
    `SELECT id, nombre, usuario, estado, puede_invitar, creado_en FROM colaboradores WHERE rol = 'colaborador' ORDER BY nombre`
  );
  return rows;
}

async function obtenerColaborador(colaboradorId) {
  await asegurarEsquemaReembolso();
  const { rows } = await query(
    `SELECT c.id, c.nombre, c.usuario, c.estado, c.puede_invitar, c.puede_subir_facturas_generales,
            c.proyecto_id, p.nombre AS proyecto_nombre, p.estado AS proyecto_estado
     FROM colaboradores c LEFT JOIN proyectos p ON p.id = c.proyecto_id
     WHERE c.id = $1`,
    [colaboradorId]
  );
  return rows[0] || null;
}

async function comprobarProyectoAbierto(proyectoId) {
  const { rows } = await query(`SELECT estado FROM proyectos WHERE id = $1`, [proyectoId]);
  if (!rows[0]) throw Object.assign(new Error('Proyecto no encontrado.'), { status: 404 });
  if (rows[0].estado === 'cerrado') {
    throw Object.assign(new Error('Ese proyecto está cerrado: no se le puede poner a nadie.'), { status: 409 });
  }
}

async function actualizarProyectoColaborador(colaboradorId, proyectoId) {
  await asegurarEsquemaReembolso();
  if (proyectoId === null || proyectoId === undefined || proyectoId === '') {
    await query(`UPDATE colaboradores SET proyecto_id = NULL WHERE id = $1`, [colaboradorId]);
    return;
  }
  await comprobarProyectoAbierto(proyectoId);
  await query(`UPDATE colaboradores SET proyecto_id = $2 WHERE id = $1`, [colaboradorId, proyectoId]);
}

async function registrarAcceso(colaboradorId) {
  await asegurarEsquemaReembolso();
  await query(`UPDATE colaboradores SET ultimo_acceso = now() WHERE id = $1`, [colaboradorId]);
}

async function actualizarEstadoColaborador(colaboradorId, estado) {
  if (estado !== 'activo' && estado !== 'inactivo') {
    throw Object.assign(new Error("Estado inválido: debe ser 'activo' o 'inactivo'."), { status: 400 });
  }
  await query(`UPDATE colaboradores SET estado = $2 WHERE id = $1`, [colaboradorId, estado]);
}

async function actualizarPermisoInvitar(colaboradorId, puedeInvitar) {
  await query(`UPDATE colaboradores SET puede_invitar = $2 WHERE id = $1`, [colaboradorId, !!puedeInvitar]);
}

async function actualizarPermisoFacturasGenerales(colaboradorId, puedeSubirFacturasGenerales) {
  await query(`UPDATE colaboradores SET puede_subir_facturas_generales = $2 WHERE id = $1`, [colaboradorId, !!puedeSubirFacturasGenerales]);
}

async function existeColaborador(usuario) {
  const { rows } = await query(`SELECT 1 FROM colaboradores WHERE usuario = $1`, [usuario]);
  return rows.length > 0;
}

async function crearColaboradorDesdeInvitacion(nombre, usuario, passwordHash, puedeSubirFacturasGenerales, proyectoId) {
  await asegurarEsquemaReembolso();
  const { rows } = await query(
    `INSERT INTO colaboradores (nombre, usuario, password_hash, puede_subir_facturas_generales, proyecto_id)
     VALUES ($1, $2, $3, $4, $5) RETURNING id, nombre, usuario`,
    [nombre, usuario, passwordHash, !!puedeSubirFacturasGenerales, proyectoId || null]
  );
  return { colaborador: rows[0] };
}

const ALFABETO_CLAVES = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generarClave() {
  let clave = '';
  for (let i = 0; i < 10; i++) clave += ALFABETO_CLAVES[crypto.randomInt(ALFABETO_CLAVES.length)];
  return clave;
}

async function crearColaboradores(personas, { puedeSubirFacturasGenerales = false, proyectoId = null } = {}) {
  await asegurarEsquemaReembolso();
  if (proyectoId) await comprobarProyectoAbierto(proyectoId);

  const resultado = [];
  for (const { nombre, usuario } of personas) {
    const { rows: existentes } = await query(`SELECT id, nombre FROM colaboradores WHERE usuario = $1`, [usuario]);
    if (existentes.length > 0) {
      if (puedeSubirFacturasGenerales) await actualizarPermisoFacturasGenerales(existentes[0].id, true);
      resultado.push({ nombre: existentes[0].nombre, usuario, yaExistia: true });
      continue;
    }
    const clave = generarClave();
    await crearColaboradorDesdeInvitacion(nombre, usuario, await bcrypt.hash(clave, 10), puedeSubirFacturasGenerales, proyectoId);
    resultado.push({ nombre, usuario, yaExistia: false, clave });
  }
  return resultado;
}

module.exports = {
  verificarColaborador, registrarAcceso, listarColaboradores, obtenerColaborador,
  actualizarEstadoColaborador, actualizarPermisoInvitar, actualizarPermisoFacturasGenerales, actualizarProyectoColaborador, crearColaboradorDesdeInvitacion, existeColaborador,
  crearColaboradores,
};

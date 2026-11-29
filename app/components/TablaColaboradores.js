'use client';

import { useEffect, useState, useCallback } from 'react';
import { apiFetch } from '../lib/toast';
import { Modal } from './Modal';

const COLUMNAS = '1fr 1fr 170px 90px 90px 90px 80px 90px 110px 140px';
const CABECERAS = [
  { titulo: 'Nombre', campo: 'colaborador_nombre', tipo: 'texto' },
  { titulo: 'Correo', campo: 'colaborador_usuario', tipo: 'texto' },
  { titulo: 'Proyecto', campo: 'evento', tipo: 'texto' },
  { titulo: 'Subido', campo: 'total_subido', tipo: 'numero' },
  { titulo: 'Pagado', campo: 'total_pagado', tipo: 'numero' },
  { titulo: 'Pendiente', campo: 'pendiente_de_pagar', tipo: 'numero' },
  { titulo: 'Ha entrado', campo: 'ha_entrado', tipo: 'logico', primero: 'asc' },
  { titulo: 'Estado', campo: 'colaborador_estado', tipo: 'texto' },
  { titulo: 'Puede invitar', campo: 'colaborador_puede_invitar', tipo: 'logico' },
  { titulo: 'Sube facturas NOL', campo: 'colaborador_puede_subir_facturas_generales', tipo: 'logico' },
];

const valorDeOrden = (fila, { campo, tipo }) => {
  const v = fila[campo];
  if (v === null || v === undefined || v === '') return null;
  if (tipo === 'numero') return Number(v);
  if (tipo === 'logico') return v ? 1 : 0;
  return String(v);
};

const importe = n => (n === null || n === undefined ? <span className="vacio">—</span> : `${Number(n).toFixed(2)}€`);

export default function TablaColaboradores() {
  const [filas, setFilas] = useState([]);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [nuevo, setNuevo] = useState({ texto: '', proyectoId: '', puedeSubirFacturasGenerales: false });
  const [errorLista, setErrorLista] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [proyectos, setProyectos] = useState([]);
  const [verInactivos, setVerInactivos] = useState(false);
  const [ordenPor, setOrdenPor] = useState(null);

  const cargar = useCallback(async () => {
    const rl = await apiFetch('/api/lotes', undefined, { mensajeError: 'No se pudieron cargar los colaboradores.' });
    setFilas((rl && rl.lotes) || []);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  useEffect(() => {
    apiFetch('/api/proyectos', undefined, { mensajeError: 'No se pudieron cargar los proyectos.' })
      .then(r => setProyectos((r && r.proyectos) || []));
  }, []);

  const proyectosAbiertos = proyectos.filter(p => p.estado !== 'cerrado');
  const filasVisibles = (() => {
    const visibles = filas.filter(l => verInactivos || l.colaborador_estado !== 'inactivo');
    if (!ordenPor) return visibles;
    const factor = ordenPor.dir === 'desc' ? -1 : 1;
    const conValor = visibles.map(l => ({ l, v: valorDeOrden(l, ordenPor.cabecera) }));
    const comparar = (a, b) => (typeof a.v === 'string' ? a.v.localeCompare(b.v, 'es', { sensitivity: 'base' }) : a.v - b.v) * factor;
    const conDato = conValor.filter(x => x.v !== null).sort(comparar);
    return [...conDato, ...conValor.filter(x => x.v === null)].map(x => x.l);
  })();

  function alternarOrden(cabecera) {
    const primera = cabecera.primero || (cabecera.tipo === 'texto' ? 'asc' : 'desc');
    setOrdenPor(prev => {
      if (!prev || prev.cabecera.campo !== cabecera.campo) return { cabecera, dir: primera };
      if (prev.dir === primera) return { cabecera, dir: primera === 'asc' ? 'desc' : 'asc' };
      return null;
    });
  }

  function abrirModal() {
    setNuevo({ texto: '', proyectoId: '', puedeSubirFacturasGenerales: false });
    setResultado(null);
    setErrorLista(null);
    setModalAbierto(true);
  }

  function leerLista(texto) {
    const personas = [];
    for (const linea of texto.split('\n').map(l => l.trim()).filter(Boolean)) {
      const trozos = linea.split(/[,;\t]/).map(t => t.trim()).filter(Boolean);
      const usuario = trozos.find(t => t.includes('@'));
      const nombre = trozos.filter(t => t !== usuario).join(' ');
      if (!usuario || !nombre) return { error: `Falta el nombre o el correo en: "${linea}"` };
      personas.push({ nombre, usuario });
    }
    return personas.length ? { personas } : { error: 'Escribe al menos una persona.' };
  }

  async function crear(e) {
    e.preventDefault();
    const lista = leerLista(nuevo.texto);
    setErrorLista(lista.error || null);
    if (lista.error) return;
    setEnviando(true);
    try {
      const r = await apiFetch('/api/lotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personas: lista.personas, proyectoId: nuevo.proyectoId || null,
          puedeSubirFacturasGenerales: nuevo.puedeSubirFacturasGenerales,
        }),
      }, { mensajeError: 'No se pudo guardar.' });
      if (!r) return;
      setResultado(r.personas);
      cargar();
    } finally {
      setEnviando(false);
    }
  }

  function copiarClaves() {
    const filas = resultado.filter(p => !p.yaExistia).map(p => [p.nombre, p.usuario, p.clave].join('\t'));
    navigator.clipboard.writeText(filas.join('\n'));
  }

  async function cambiarEstado(colaboradorId, estado) {
    const r = await apiFetch(`/api/colaboradores/${colaboradorId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado }),
    }, { mensajeError: 'No se pudo actualizar el estado.' });
    if (r) cargar();
  }

  async function cambiarPuedeInvitar(colaboradorId, puedeInvitar) {
    const r = await apiFetch(`/api/colaboradores/${colaboradorId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ puedeInvitar }),
    }, { mensajeError: 'No se pudo actualizar el permiso.' });
    if (r) cargar();
  }

  async function cambiarPuedeSubirFacturasGenerales(colaboradorId, puedeSubirFacturasGenerales) {
    const r = await apiFetch(`/api/colaboradores/${colaboradorId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ puedeSubirFacturasGenerales }),
    }, { mensajeError: 'No se pudo actualizar el permiso.' });
    if (r) cargar();
  }

  async function cambiarProyecto(colaboradorId, proyectoId) {
    const r = await apiFetch(`/api/colaboradores/${colaboradorId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ proyectoId: proyectoId || null }),
    }, { mensajeError: 'No se pudo cambiar el proyecto.' });
    if (r) cargar();
  }

  return (
    <div>
      <div className="fila" style={{ marginBottom: 8 }}>
        <div>
          <strong>Colaboradores</strong>
          <p className="muted" style={{ margin: '4px 0 0' }}>Una fila por persona. El proyecto es al que sube sus facturas; lo que ya subió a proyectos anteriores se queda en ellos.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <label className="toggle-pendientes">
            <input type="checkbox" checked={verInactivos} onChange={e => setVerInactivos(e.target.checked)} />
            Ver inactivos
          </label>
          <button type="button" className="secundario" onClick={abrirModal}>+ Añadir colaborador</button>
        </div>
      </div>

      <div className="tabla-movimientos-envoltura" role="table" style={{ marginTop: 8 }}>
        <div role="rowgroup">
          <div role="row" className="fila-tabla-cabecera" style={{ gridTemplateColumns: COLUMNAS }}>
            {CABECERAS.map(c => (
              <div key={c.campo} role="columnheader" className="celda">
                <span className="etiqueta-orden" onClick={() => alternarOrden(c)}>
                  {c.titulo}{ordenPor?.cabecera.campo === c.campo ? (ordenPor.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div role="rowgroup">
          {filasVisibles.map(l => (
            <div key={l.colaborador_id} role="row" className="fila-tabla" style={{ gridTemplateColumns: COLUMNAS }}>
              <div role="cell" className="celda">
                {l.id ? <a href={`/lotes/${l.id}`} style={{ color: 'inherit' }}>{l.colaborador_nombre}</a> : l.colaborador_nombre}
              </div>
              <div role="cell" className="celda muted">{l.colaborador_usuario}</div>
              <div role="cell" className="celda">
                <select className="select-estado" value={l.proyecto_id ? String(l.proyecto_id) : ''} onChange={e => cambiarProyecto(l.colaborador_id, e.target.value)}>
                  <option value="">sin proyecto</option>
                  {l.proyecto_id && l.proyecto_estado === 'cerrado' && <option value={String(l.proyecto_id)} disabled>{l.evento} (cerrado)</option>}
                  {proyectosAbiertos.map(p => <option key={p.id} value={String(p.id)}>{p.nombre}</option>)}
                </select>
              </div>
              <div role="cell" className="celda">{importe(l.total_subido)}</div>
              <div role="cell" className="celda">{importe(l.total_pagado)}</div>
              <div role="cell" className="celda">{importe(l.pendiente_de_pagar)}</div>
              <div role="cell" className="celda">{l.ha_entrado ? '✓' : <span className="vacio">—</span>}</div>
              <div role="cell" className="celda">
                <select className="select-estado" value={l.colaborador_estado} onChange={e => cambiarEstado(l.colaborador_id, e.target.value)}>
                  <option value="activo">activo</option>
                  <option value="inactivo">inactivo</option>
                </select>
              </div>
              <div role="cell" className="celda">
                <select className="select-estado" value={l.colaborador_puede_invitar ? 'si' : 'no'} onChange={e => cambiarPuedeInvitar(l.colaborador_id, e.target.value === 'si')}>
                  <option value="no">no</option>
                  <option value="si">sí</option>
                </select>
              </div>
              <div role="cell" className="celda">
                <select className="select-estado" value={l.colaborador_puede_subir_facturas_generales ? 'si' : 'no'} onChange={e => cambiarPuedeSubirFacturasGenerales(l.colaborador_id, e.target.value === 'si')}>
                  <option value="no">no</option>
                  <option value="si">sí</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Modal abierto={modalAbierto} titulo="Añadir colaboradores" onCerrar={() => setModalAbierto(false)}>
        {!resultado && (
          <form onSubmit={crear}>
            <div style={{ marginBottom: 14 }}>
              <span className="etiqueta">Personas (una por línea: nombre, correo)</span>
              <textarea rows={6} placeholder={'Ana López, ana@ejemplo.com\nBerta Gil, berta@ejemplo.com'} value={nuevo.texto}
                onChange={e => setNuevo({ ...nuevo, texto: e.target.value })} style={{ width: '100%' }} />
              {errorLista && <p className="error">{errorLista}</p>}
            </div>
            <div style={{ marginBottom: 14 }}>
              <span className="etiqueta">Proyecto</span>
              <select value={nuevo.proyectoId} onChange={e => setNuevo({ ...nuevo, proyectoId: e.target.value })}>
                <option value="">sin proyecto</option>
                {proyectosAbiertos.map(p => <option key={p.id} value={String(p.id)}>{p.nombre}</option>)}
              </select>
            </div>
            <label className="fila dialogo-cuerpo" style={{ gap: 8, cursor: 'pointer', marginBottom: 14, justifyContent: 'flex-start' }}>
              <input type="checkbox" style={{ width: 'auto' }} checked={nuevo.puedeSubirFacturasGenerales}
                onChange={e => setNuevo({ ...nuevo, puedeSubirFacturasGenerales: e.target.checked })} />
              También pueden subir facturas pagadas por NOL directamente
            </label>
            <p className="dialogo-cuerpo" style={{ marginBottom: 14 }}>
              Las cuentas se crean al momento, sin correo. Se genera una contraseña para cada persona y solo se enseña ahora. Si un correo ya existe, solo se le actualiza el permiso.
            </p>
            <button type="submit" className="secundario" style={{ width: '100%' }} disabled={enviando}>
              {enviando ? 'Creando...' : 'Crear'}
            </button>
          </form>
        )}

        {resultado && (
          <div>
            <p className="dialogo-cuerpo" style={{ marginBottom: 10 }}>
              Estas contraseñas solo se ven ahora. Cópialas antes de cerrar.
            </p>
            <div className="tabla-movimientos-envoltura" role="table">
              {resultado.map(p => (
                <div key={p.usuario} role="row" className="fila-tabla" style={{ gridTemplateColumns: '1fr 1.3fr 1fr' }}>
                  <div role="cell" className="celda">{p.nombre}</div>
                  <div role="cell" className="celda muted">{p.usuario}</div>
                  <div role="cell" className="celda">{p.yaExistia ? <span className="muted">ya tenía cuenta</span> : <code>{p.clave}</code>}</div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              {resultado.some(p => !p.yaExistia) && (
                <button type="button" className="secundario" onClick={copiarClaves}>Copiar todo</button>
              )}
              <button type="button" className="secundario" onClick={() => setModalAbierto(false)}>Cerrar</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

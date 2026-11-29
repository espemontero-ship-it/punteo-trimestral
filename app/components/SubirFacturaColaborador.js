'use client';

import { useRef, useState } from 'react';
import { uploadPresigned } from '@vercel/blob/client';
import { huellaDeArchivo, facturaConEseArchivo } from '../lib/huella';

export default function SubirFacturaColaborador({ proyecto, puedeSubirFacturasGenerales, onSubida }) {
  const inputRef = useRef(null);
  const [archivos, setArchivos] = useState([]);
  const [concepto, setConcepto] = useState('');
  const [quienPaga, setQuienPaga] = useState('colaborador');
  const [subiendo, setSubiendo] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const sinProyecto = !proyecto;
  const cerrado = proyecto?.estado === 'cerrado';

  async function onSubmit(e) {
    e.preventDefault();
    if (archivos.length === 0) { setMensaje('Choose a file first.'); return; }
    setSubiendo(true);
    setMensaje(null);
    const problemas = [];
    let subidas = 0;
    try {
      for (const archivo of archivos) {
        try {

          if (await facturaConEseArchivo(await huellaDeArchivo(archivo))) {
            problemas.push(`${archivo.name}: already uploaded.`);
            continue;
          }
          const blob = await uploadPresigned(`facturas/colaborador-${Date.now()}-${archivo.name}`, archivo, {
            access: 'private',
            handleUploadUrl: '/api/blob-upload',
          });
          const res = await fetch('/api/colaborador/facturas-generales', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              rutaBlob: blob.url, nombreOriginal: archivo.name, concepto,
              quienPaga: puedeSubirFacturasGenerales ? quienPaga : 'colaborador',
            }),
          });
          const data = await res.json();
          if (!res.ok || data?.tipo === 'error') problemas.push(`${archivo.name}: ${data.error || data.detalle || 'could not upload'}`);
          else {
            subidas++;

            if (data.motivoIA) problemas.push(`${archivo.name}: saved, but the amount could not be read (${data.motivoIA}). Edit it in the table below.`);
          }
        } catch (err) {
          problemas.push(`${archivo.name}: ${err.message}`);
        }
      }

      setMensaje([
        subidas ? `${subidas} invoice(s) uploaded.` : null,
        ...problemas,
      ].filter(Boolean).join(' '));
      if (subidas > 0) {
        setConcepto(''); setArchivos([]);
        if (inputRef.current) inputRef.current.value = '';
        onSubida();
      }
    } finally {
      setSubiendo(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="tarjeta" style={{ background: 'rgba(255,255,255,0.03)' }}>
      <strong>Upload invoice</strong>
      <div style={{ height: 8 }} />
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/*"
        capture="environment"
        multiple
        onChange={e => setArchivos([...e.target.files])}
      />
      <div style={{ height: 8 }} />
      <input type="text" placeholder="Description (e.g. petrol, gaffer tape...)" value={concepto} onChange={e => setConcepto(e.target.value)} />
      <div style={{ height: 8 }} />

      <p className="muted" style={{ margin: 0, fontSize: 12 }}>
        Amount, supplier and date are read from the invoice itself. You can correct them afterwards.
      </p>
      <div style={{ height: 8 }} />
      <p style={{ margin: 0 }}>
        {sinProyecto
          ? 'Your project has not been set yet. Ask the administration.'
          : cerrado
            ? `Your project (${proyecto.nombre}) is closed. Ask the administration for the new one.`
            : `Uploading to: ${proyecto.nombre}`}
      </p>

      {puedeSubirFacturasGenerales && (
        <>
          <div style={{ height: 8 }} />
          <select value={quienPaga} onChange={e => setQuienPaga(e.target.value)}>
            <option value="colaborador">I pay</option>
            <option value="nol">NOL pays</option>
          </select>
        </>
      )}

      <div style={{ height: 8 }} />
      <button className="grande" type="submit" disabled={subiendo || sinProyecto || cerrado}>{subiendo ? 'Uploading...' : (archivos.length > 1 ? `Upload ${archivos.length} invoices` : 'Upload invoice')}</button>
      {mensaje && <p className="muted" style={{ marginTop: 8 }}>{mensaje}</p>}
    </form>
  );
}

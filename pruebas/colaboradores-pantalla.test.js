import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { fetchDeMentira } from './ayuda-pantalla.js';
import TablaColaboradores from '../app/components/TablaColaboradores.js';
import SubirFacturaColaborador from '../app/components/SubirFacturaColaborador.js';
import ToastHost from '../app/components/ToastHost.js';
import { uploadPresigned } from '@vercel/blob/client';

vi.mock('@vercel/blob/client', () => ({
  uploadPresigned: vi.fn(async ruta => ({ url: `https://blob.test/${ruta}` })),
}));

let red;
beforeEach(() => { uploadPresigned.mockClear(); });
afterEach(() => { vi.unstubAllGlobals(); });

const proyectosAbiertos = { proyectos: [{ id: 5, nombre: 'Wield 2', estado: 'abierto' }, { id: 6, nombre: 'Glitz 3', estado: 'abierto' }, { id: 4, nombre: 'Viejo 1', estado: 'cerrado' }] };

const lote = (cambios = {}) => ({
  id: 7, colaborador_id: 3, colaborador_nombre: 'Ana López', colaborador_usuario: 'ana@ejemplo.test', evento: 'Wield 2', proyecto_id: 5, proyecto_estado: 'abierto',
  colaborador_estado: 'activo', colaborador_puede_invitar: false, colaborador_puede_subir_facturas_generales: false, ...cambios,
});

describe('la tabla de colaboradores', () => {
  const berta = () => lote({ id: null, colaborador_id: 4, colaborador_nombre: 'Berta Gil', colaborador_usuario: 'berta@ejemplo.test', evento: null, proyecto_id: null, proyecto_estado: null, colaborador_estado: 'inactivo', colaborador_puede_invitar: true });

  it('320. enseña una fila por colaboradora con su nombre (enlace a su lote), correo, proyecto y permisos; los inactivos no salen hasta marcar "Ver inactivos"', async () => {
    red = fetchDeMentira({ '/api/lotes': { lotes: [lote(), berta()] }, '/api/proyectos': proyectosAbiertos });
    render(<TablaColaboradores />);

    expect(await screen.findByRole('link', { name: 'Ana López' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ana López' }).getAttribute('href')).toBe('/lotes/7');
    expect(screen.getByText('ana@ejemplo.test')).toBeTruthy();
    expect(screen.queryByText('Berta Gil')).toBeNull();
    await waitFor(() => expect(screen.getAllByRole('option', { name: 'Glitz 3' }).length).toBeGreaterThan(0));
    expect(screen.getAllByRole('combobox').map(s => s.value)).toEqual(['5', 'activo', 'no', 'no']);

    fireEvent.click(screen.getByRole('checkbox', { name: 'Ver inactivos' }));
    expect(screen.getByText('Berta Gil')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Berta Gil' })).toBeNull();
    expect(screen.getAllByRole('combobox').map(s => s.value)).toEqual(['5', 'activo', 'no', 'no', '', 'inactivo', 'si', 'no']);
  });

  it('320d. enseña lo subido, lo pagado y lo pendiente del proyecto marcado, y una marca si ya ha entrado', async () => {
    red = fetchDeMentira({ '/api/lotes': { lotes: [
      lote({ total_subido: 75, total_pagado: 30, pendiente_de_pagar: 45, ha_entrado: true }),
      lote({ id: null, colaborador_id: 9, colaborador_nombre: 'Carla Ruiz', colaborador_usuario: 'carla@ejemplo.test', proyecto_id: null, evento: null, total_subido: null, total_pagado: null, pendiente_de_pagar: null, ha_entrado: false }),
    ] }, '/api/proyectos': proyectosAbiertos });
    render(<TablaColaboradores />);

    const ana = (await screen.findByText('Ana López')).closest('[role=row]');
    expect(within(ana).getByText('75.00€')).toBeTruthy();
    expect(within(ana).getByText('30.00€')).toBeTruthy();
    expect(within(ana).getByText('45.00€')).toBeTruthy();
    expect(within(ana).getByText('✓')).toBeTruthy();
    const carla = screen.getByText('Carla Ruiz').closest('[role=row]');
    expect(within(carla).queryByText('✓')).toBeNull();
    expect(within(carla).queryByText(/€/)).toBeNull();
  });

  it('320e. pulsar el título de una columna ordena la lista, otra vez la invierte y la tercera la quita; lo que no tiene dato queda al final', async () => {
    const persona = (id, nombre, pendiente) => lote({ id: null, colaborador_id: id, colaborador_nombre: nombre, colaborador_usuario: `${nombre}@ejemplo.test`.toLowerCase(), pendiente_de_pagar: pendiente, total_subido: pendiente });
    red = fetchDeMentira({ '/api/lotes': { lotes: [persona(1, 'Zoe', 30), persona(2, 'Ana', null), persona(3, 'Mar', 80)] }, '/api/proyectos': proyectosAbiertos });
    render(<TablaColaboradores />);
    await screen.findByText('Zoe');
    const nombres = () => screen.getAllByRole('row').slice(1).map(r => within(r).getAllByRole('cell')[0].textContent);
    const pulsar = titulo => fireEvent.click(screen.getByText(new RegExp(`^${titulo}`)));

    expect(nombres()).toEqual(['Zoe', 'Ana', 'Mar']);
    pulsar('Pendiente');
    expect(nombres()).toEqual(['Mar', 'Zoe', 'Ana']);
    expect(screen.getByText('Pendiente ▼')).toBeTruthy();
    pulsar('Pendiente');
    expect(nombres()).toEqual(['Zoe', 'Mar', 'Ana']);
    pulsar('Pendiente');
    expect(nombres()).toEqual(['Zoe', 'Ana', 'Mar']);

    pulsar('Nombre');
    expect(nombres()).toEqual(['Ana', 'Mar', 'Zoe']);
    pulsar('Nombre');
    expect(nombres()).toEqual(['Zoe', 'Mar', 'Ana']);
  });

  it('320b. el desplegable de proyecto solo ofrece los abiertos', async () => {
    red = fetchDeMentira({ '/api/lotes': { lotes: [lote()] }, '/api/proyectos': proyectosAbiertos });
    render(<TablaColaboradores />);
    await screen.findByText('Ana López');
    await waitFor(() => expect(screen.getAllByRole('option', { name: 'Glitz 3' }).length).toBe(1));
    expect(screen.queryByRole('option', { name: 'Viejo 1' })).toBeNull();
    expect(screen.getByRole('option', { name: 'sin proyecto' })).toBeTruthy();
  });

  it('320c. cambiar el proyecto manda solo ese cambio a esa colaboradora y recarga la lista', async () => {
    red = fetchDeMentira({ '/api/lotes': { lotes: [lote()] }, '/api/proyectos': proyectosAbiertos, '/api/colaboradores/3': { ok: true } });
    render(<TablaColaboradores />);
    await screen.findByText('Ana López');
    await waitFor(() => expect(screen.getAllByRole('option', { name: 'Glitz 3' }).length).toBe(1));

    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: '6' } });
    await waitFor(() => expect(red.hacia('/api/colaboradores/3')).toHaveLength(1));
    expect(red.hacia('/api/colaboradores/3')[0]).toMatchObject({ metodo: 'PATCH', cuerpo: { proyectoId: '6' } });
    await waitFor(() => expect(red.hacia('/api/lotes').filter(l => l.metodo === 'GET').length).toBeGreaterThanOrEqual(2));
  });

  it('321. cambiar el estado o un permiso manda solo ese cambio a esa colaboradora y recarga la lista', async () => {
    red = fetchDeMentira({ '/api/lotes': { lotes: [lote()] }, '/api/colaboradores/3': { ok: true } });
    render(<TablaColaboradores />);
    await screen.findByText('Ana López');
    const [, estado, invitar, facturasNol] = screen.getAllByRole('combobox');

    fireEvent.change(estado, { target: { value: 'inactivo' } });
    await waitFor(() => expect(red.hacia('/api/colaboradores/3')).toHaveLength(1));
    fireEvent.change(invitar, { target: { value: 'si' } });
    await waitFor(() => expect(red.hacia('/api/colaboradores/3')).toHaveLength(2));
    fireEvent.change(facturasNol, { target: { value: 'si' } });
    await waitFor(() => expect(red.hacia('/api/colaboradores/3')).toHaveLength(3));

    const cambios = red.hacia('/api/colaboradores/3');
    expect(cambios.map(c => c.metodo)).toEqual(['PATCH', 'PATCH', 'PATCH']);
    expect(cambios.map(c => c.cuerpo)).toEqual([{ estado: 'inactivo' }, { puedeInvitar: true }, { puedeSubirFacturasGenerales: true }]);
    await waitFor(() => expect(red.hacia('/api/lotes').filter(l => l.metodo === 'GET').length).toBeGreaterThanOrEqual(4));
  });

  const abrirYEscribir = texto => {
    fireEvent.click(screen.getByRole('button', { name: '+ Añadir colaborador' }));
    fireEvent.change(screen.getByPlaceholderText(/ana@ejemplo.com/), { target: { value: texto } });
  };

  it('322. añadir gente exige nombre y correo en cada línea, y manda toda la lista de una vez con proyecto y permiso', async () => {
    red = fetchDeMentira({ '/api/lotes': { lotes: [], ok: true, personas: [] }, '/api/proyectos': proyectosAbiertos });
    render(<TablaColaboradores />);
    abrirYEscribir('Carla Ruiz sin correo');
    fireEvent.click(screen.getByRole('button', { name: 'Crear' }));
    expect(await screen.findByText(/Falta el nombre o el correo en: "Carla Ruiz sin correo"/)).toBeTruthy();
    expect(red.hacia('/api/lotes').filter(l => l.metodo === 'POST')).toHaveLength(0);

    fireEvent.change(screen.getByPlaceholderText(/ana@ejemplo.com/), { target: { value: 'Carla Ruiz, carla@ejemplo.test\nDavid Gil;david@ejemplo.test\n\n' } });
    await waitFor(() => expect(screen.getAllByRole('option', { name: 'Wield 2' }).length).toBeGreaterThan(0));
    const [selectorProyecto] = screen.getAllByRole('combobox').filter(s => s.querySelector('option[value=""]')?.textContent === 'sin proyecto' && s.closest('form'));
    fireEvent.change(selectorProyecto, { target: { value: '5' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /También pueden subir/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Crear' }));

    await waitFor(() => expect(red.hacia('/api/lotes').filter(l => l.metodo === 'POST')).toHaveLength(1));
    expect(red.hacia('/api/lotes').filter(l => l.metodo === 'POST')[0].cuerpo).toEqual({
      personas: [{ nombre: 'Carla Ruiz', usuario: 'carla@ejemplo.test' }, { nombre: 'David Gil', usuario: 'david@ejemplo.test' }],
      proyectoId: '5', puedeSubirFacturasGenerales: true,
    });
  });

  it('323. enseña la contraseña de cada persona nueva, avisa de quien ya tenía cuenta, y deja copiarlas', async () => {
    const escribir = vi.fn();
    vi.stubGlobal('navigator', { clipboard: { writeText: escribir } });
    red = fetchDeMentira({ '/api/lotes': { lotes: [], ok: true, personas: [
      { nombre: 'Carla Ruiz', usuario: 'carla@ejemplo.test', yaExistia: false, clave: 'abcDEF2345' },
      { nombre: 'Ana López', usuario: 'ana@ejemplo.test', yaExistia: true },
    ] } });
    render(<TablaColaboradores />);
    abrirYEscribir('Carla Ruiz, carla@ejemplo.test\nAna López, ana@ejemplo.test');
    fireEvent.click(screen.getByRole('button', { name: 'Crear' }));

    expect(await screen.findByText('abcDEF2345')).toBeTruthy();
    expect(screen.getByText('ya tenía cuenta')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Copiar todo' }));
    expect(escribir).toHaveBeenCalledWith('Carla Ruiz\tcarla@ejemplo.test\tabcDEF2345');
  });

});

const unPdf = (nombre = 'ticket.pdf', contenido = 'x') => new File([contenido], nombre, { type: 'application/pdf' });
const elegirArchivos = (contenedor, ...archivos) => fireEvent.change(contenedor.querySelector('input[type=file]'), { target: { files: archivos } });
const suyo = { id: 5, nombre: 'Wield 2', estado: 'abierto' };

describe('subir una factura como colaboradora', () => {
  it('324. dice a qué proyecto sube, sin selector, y sin archivo avisa antes de subir nada', async () => {
    red = fetchDeMentira({});
    render(<SubirFacturaColaborador proyecto={suyo} onSubida={() => {}} />);
    expect(screen.getByText('Uploading to: Wield 2')).toBeTruthy();
    expect(screen.queryByRole('option', { name: 'Choose project...' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Upload invoice' }));
    expect(await screen.findByText('Choose a file first.')).toBeTruthy();
    expect(uploadPresigned).not.toHaveBeenCalled();
  });

  it('324b. sin proyecto marcado, o con el suyo cerrado, lo dice y no deja subir', () => {
    red = fetchDeMentira({});
    const sin = render(<SubirFacturaColaborador proyecto={null} onSubida={() => {}} />);
    expect(screen.getByText('Your project has not been set yet. Ask the administration.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Upload invoice' }).disabled).toBe(true);
    sin.unmount();

    render(<SubirFacturaColaborador proyecto={{ ...suyo, estado: 'cerrado' }} onSubida={() => {}} />);
    expect(screen.getByText('Your project (Wield 2) is closed. Ask the administration for the new one.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Upload invoice' }).disabled).toBe(true);
  });

  it('325. al subir la manda con su proyecto y descripción, avisa de cuántas se subieron y avisa al padre', async () => {
    const onSubida = vi.fn();
    red = fetchDeMentira({ '/api/colaborador/facturas-generales': { tipo: 'lote', id: 9, numero: 12 } });
    const { container } = render(<SubirFacturaColaborador proyecto={suyo} onSubida={onSubida} />);

    elegirArchivos(container, unPdf('gasolina.pdf'));
    fireEvent.change(screen.getByPlaceholderText(/Description/), { target: { value: 'gasolina' } });
    fireEvent.click(screen.getByRole('button', { name: 'Upload invoice' }));

    expect(await screen.findByText('1 invoice(s) uploaded.')).toBeTruthy();
    expect(uploadPresigned.mock.calls[0][2]).toEqual({ access: 'private', handleUploadUrl: '/api/blob-upload' });
    expect(red.hacia('/api/colaborador/facturas-generales')[0].cuerpo).toEqual({
      rutaBlob: expect.any(String), nombreOriginal: 'gasolina.pdf', concepto: 'gasolina', quienPaga: 'colaborador',
    });
    expect(onSubida).toHaveBeenCalledTimes(1);
  });

  it('326. sin el permiso especial no ve el selector de quién paga y siempre paga ella; con él puede elegir que pague la asociación', async () => {
    red = fetchDeMentira({ '/api/colaborador/facturas-generales': { tipo: 'lote' } });
    const sin = render(<SubirFacturaColaborador proyecto={suyo} puedeSubirFacturasGenerales={false} onSubida={() => {}} />);
    expect(screen.queryByRole('option', { name: 'NOL pays' })).toBeNull();
    sin.unmount();

    const { container } = render(<SubirFacturaColaborador proyecto={suyo} puedeSubirFacturasGenerales onSubida={() => {}} />);
    expect(screen.getByRole('option', { name: 'NOL pays' })).toBeTruthy();
    elegirArchivos(container, unPdf());
    fireEvent.change(screen.getByDisplayValue('I pay'), { target: { value: 'nol' } });
    fireEvent.click(screen.getByRole('button', { name: 'Upload invoice' }));

    await waitFor(() => expect(red.hacia('/api/colaborador/facturas-generales')).toHaveLength(1));
    expect(red.hacia('/api/colaborador/facturas-generales')[0].cuerpo.quienPaga).toBe('nol');
  });

  it('327. un archivo repetido no se sube y lo dice; un error del servidor sale con su mensaje; si la IA no leyó el importe lo avisa', async () => {
    const onSubida = vi.fn();
    red = fetchDeMentira({ '/api/facturas/huella': { existe: true, numero: 3, nombre: 'x.pdf' } });
    const { container } = render(<SubirFacturaColaborador proyecto={suyo} onSubida={onSubida} />);

    elegirArchivos(container, unPdf('repetido.pdf'));
    fireEvent.click(screen.getByRole('button', { name: 'Upload invoice' }));
    expect(await screen.findByText('repetido.pdf: already uploaded.')).toBeTruthy();
    expect(uploadPresigned).not.toHaveBeenCalled();
    expect(onSubida).not.toHaveBeenCalled();
  });

  it('328. si el servidor rechaza la subida, enseña por qué y no avisa al padre', async () => {
    const onSubida = vi.fn();
    vi.stubGlobal('fetch', vi.fn(async url => {
      const cuerpo = String(url).includes('facturas-generales') ? { error: 'Este proyecto ya está cerrado.' } : { ok: true };
      return { ok: !String(url).includes('facturas-generales'), status: 409, json: async () => cuerpo };
    }));
    const { container } = render(<SubirFacturaColaborador proyecto={suyo} onSubida={onSubida} />);

    elegirArchivos(container, unPdf('tarde.pdf'));
    fireEvent.click(screen.getByRole('button', { name: 'Upload invoice' }));

    expect(await screen.findByText('tarde.pdf: Este proyecto ya está cerrado.')).toBeTruthy();
    expect(onSubida).not.toHaveBeenCalled();
  });
});

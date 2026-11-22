import { useState } from 'react';
import { districts } from '../config/districts';
import { incidentTypes } from '../config/incidentTypes';

type IncidentForm = {
  consecutivo: string;
  fecha: string;
  denunciante: string;
  telefono: string;
  incidente: string;
  distrito: string;
  direccion: string;
  traslado: string;
  ingreso: string;
  despacho: string;
  finalizado: string;
  operador: string;
  turno: string;
  estado: string;
  comentarios: string;
};

const initialForm: IncidentForm = {
  consecutivo: '', fecha: new Date().toISOString().slice(0, 10), denunciante: '', telefono: '', incidente: '', distrito: '',
  direccion: '', traslado: '', ingreso: '', despacho: '', finalizado: '', operador: 'Centro de monitoreo', turno: '', estado: 'Pendiente', comentarios: '',
};

export function StructuredIncidentForm() {
  const [form, setForm] = useState<IncidentForm>(initialForm);
  const [notice, setNotice] = useState('');
  const set = (key: keyof IncidentForm, value: string) => setForm((current) => ({ ...current, [key]: value }));

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form.incidente || !form.distrito || !form.ingreso) { setNotice('Completa incidente, distrito y hora de ingreso.'); return; }
    const saved = JSON.parse(localStorage.getItem('bitacora-muni-structured-entries') ?? '[]') as IncidentForm[];
    localStorage.setItem('bitacora-muni-structured-entries', JSON.stringify([{ ...form }, ...saved]));
    setNotice(`Registro ${form.consecutivo || 'guardado'} agregado correctamente.`);
    setForm({ ...initialForm, consecutivo: form.consecutivo, fecha: new Date().toISOString().slice(0, 10) });
  }

  return <section className="structured-page">
    <div className="section-heading structured-heading"><div><p className="eyebrow">03 / Formulario alternativo</p><h2>Registro de denuncias</h2><p className="form-subtitle">Captura rápida basada en la plantilla de noviembre.</p></div><span className="structured-badge">FORMATO OPERATIVO</span></div>
    <form className="incident-form" onSubmit={save}>
      <div className="form-band">Identificación del reporte</div>
      <div className="form-grid form-grid-four">
        <Field label="Consecutivo"><input value={form.consecutivo} onChange={(e) => set('consecutivo', e.target.value)} placeholder="DE-01" /></Field>
        <Field label="Fecha" required><input type="date" value={form.fecha} onChange={(e) => set('fecha', e.target.value)} /></Field>
        <Field label="Estado"><select value={form.estado} onChange={(e) => set('estado', e.target.value)}><option>Pendiente</option><option>En proceso</option><option>Finalizado</option><option>Cancelado</option></select></Field>
        <Field label="Turno"><input value={form.turno} onChange={(e) => set('turno', e.target.value)} placeholder="T-1" /></Field>
      </div>
      <div className="form-grid form-grid-two">
        <Field label="Denunciante"><input value={form.denunciante} onChange={(e) => set('denunciante', e.target.value)} placeholder="Nombre de la persona" /></Field>
        <Field label="Teléfono"><input value={form.telefono} onChange={(e) => set('telefono', e.target.value)} placeholder="8888 8888" /></Field>
      </div>

      <div className="form-band">Detalle del incidente</div>
      <div className="form-grid form-grid-two">
        <Field label="Incidente" required><select value={form.incidente} onChange={(e) => set('incidente', e.target.value)}><option value="">Seleccionar tipo…</option>{incidentTypes.map((type) => <option key={type.id}>{type.label}</option>)}<option>Agresión</option><option>Consumo de licor en vía pública</option><option>Alteración al orden público</option><option>Otro</option></select></Field>
        <Field label="Traslado"><select value={form.traslado} onChange={(e) => set('traslado', e.target.value)}><option value="">Sin traslado</option><option>Policía Municipal</option><option>Fuerza Pública</option><option>Tránsito Municipal</option><option>Tránsito Nacional</option><option>9-1-1</option><option>Interinstitucional</option></select></Field>
      </div>
      <div className="form-grid form-grid-two">
        <Field label="Distrito" required><select value={form.distrito} onChange={(e) => set('distrito', e.target.value)}><option value="">Seleccionar distrito…</option>{districts.map((district) => <option key={district.name}>{district.name}</option>)}</select></Field>
        <Field label="Dirección / referencia"><input value={form.direccion} onChange={(e) => set('direccion', e.target.value)} placeholder="Lugar exacto o punto de referencia" /></Field>
      </div>

      <div className="form-band">Registro de horas</div>
      <div className="form-grid form-grid-three time-fields">
        <Field label="Ingreso" required><input type="time" value={form.ingreso} onChange={(e) => set('ingreso', e.target.value)} /></Field>
        <Field label="Hora de despacho"><input type="time" value={form.despacho} onChange={(e) => set('despacho', e.target.value)} /></Field>
        <Field label="Finalizado"><input type="time" value={form.finalizado} onChange={(e) => set('finalizado', e.target.value)} /></Field>
      </div>
      <div className="form-grid form-grid-two">
        <Field label="Operador"><input value={form.operador} onChange={(e) => set('operador', e.target.value)} /></Field>
        <Field label="Comentarios"><textarea value={form.comentarios} onChange={(e) => set('comentarios', e.target.value)} placeholder="Resultado de la atención, observaciones o seguimiento…" rows={4} /></Field>
      </div>
      {notice && <p className={`notice ${notice.includes('correctamente') ? 'success' : ''}`}>{notice}</p>}
      <div className="form-actions"><span><b>*</b> Campos mínimos para registrar</span><button className="save-button" type="submit">Guardar denuncia <span>Ctrl ↵</span></button></div>
    </form>
  </section>;
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return <label className="form-field"><span>{label}{required && <b> *</b>}</span>{children}</label>;
}

'use client'

import { Store, Truck, MapPin, Clock, UserRound } from 'lucide-react'
import {
  type CheckoutCustomer, type DeliveryMethod, PICKUP, REGIONES, formatRut,
} from '@/lib/checkout'

type Props = {
  value: CheckoutCustomer
  onChange: (next: CheckoutCustomer) => void
  errors: Record<string, string>
}

const input =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-500/10'
const label = 'mb-1.5 block text-sm font-semibold text-slate-700'

function Field({ id, title, error, children, className = '' }: {
  id: string; title: string; error?: string; children: React.ReactNode; className?: string
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className={label}>{title}</label>
      {children}
      {error && <p id={`${id}-error`} className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  )
}

export default function CheckoutForm({ value, onChange, errors }: Props) {
  const set = (patch: Partial<CheckoutCustomer>) => onChange({ ...value, ...patch })
  const err = (k: string) => (errors[k] ? `${input} border-red-300 focus:border-red-400` : input)
  const a11y = (k: string) => ({ 'aria-invalid': Boolean(errors[k]), 'aria-describedby': errors[k] ? `co-${k}-error` : undefined })

  const options: { id: DeliveryMethod; title: string; desc: string; Icon: typeof Store; badge: string }[] = [
    { id: 'retiro', title: 'Retiro en tienda', desc: `San Ramón · ${PICKUP.horario}`, Icon: Store, badge: 'Gratis' },
    { id: 'starken', title: 'Envío por Starken', desc: 'A todo Chile · pagas el envío al recibir', Icon: Truck, badge: 'Por pagar' },
  ]

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/40 sm:p-7">
      {/* DATOS DEL CLIENTE */}
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><UserRound size={19} /></div>
        <div>
          <h2 className="font-bold text-slate-900">Tus datos</h2>
          <p className="text-xs text-slate-500">Para la boleta y para coordinar la entrega</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="co-name" title="Nombre y apellido" error={errors.name} className="sm:col-span-2">
          <input id="co-name" autoComplete="name" value={value.name} onChange={(e) => set({ name: e.target.value })}
            placeholder="Juan Pérez" className={err('name')} {...a11y('name')} />
        </Field>
        <Field id="co-rut" title="RUT" error={errors.rut}>
          <input id="co-rut" inputMode="text" value={value.rut} onChange={(e) => set({ rut: formatRut(e.target.value) })}
            placeholder="12.345.678-9" maxLength={12} className={err('rut')} {...a11y('rut')} />
        </Field>
        <Field id="co-phone" title="Teléfono" error={errors.phone}>
          <input id="co-phone" type="tel" autoComplete="tel" value={value.phone} onChange={(e) => set({ phone: e.target.value })}
            placeholder="+56 9 1234 5678" className={err('phone')} {...a11y('phone')} />
        </Field>
        <Field id="co-email" title="Correo" error={errors.email} className="sm:col-span-2">
          <input id="co-email" type="email" autoComplete="email" value={value.email} onChange={(e) => set({ email: e.target.value })}
            placeholder="tu@correo.com" className={err('email')} {...a11y('email')} />
        </Field>
      </div>

      {/* FORMA DE ENTREGA */}
      <h2 className="mb-3 mt-8 font-bold text-slate-900">Forma de entrega</h2>
      <div role="radiogroup" aria-label="Forma de entrega" className="grid gap-3 sm:grid-cols-2">
        {options.map(({ id, title, desc, Icon, badge }) => {
          const active = value.delivery === id
          return (
            <button key={id} type="button" role="radio" aria-checked={active} onClick={() => set({ delivery: id })}
              className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition ${active ? 'border-orange-500 bg-orange-50/60' : 'border-slate-200 hover:border-slate-300'}`}>
              <span className={`mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full border-2 ${active ? 'border-orange-500' : 'border-slate-300'}`}>
                {active && <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                  <Icon size={16} className="text-orange-600" /> {title}
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${id === 'retiro' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{badge}</span>
                </span>
                <span className="mt-1 block text-xs text-slate-500">{desc}</span>
              </span>
            </button>
          )
        })}
      </div>

      {value.delivery === 'retiro' ? (
        <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
          <p className="flex items-start gap-2"><MapPin size={16} className="mt-0.5 flex-none text-orange-600" />
            <span><strong>Retira en:</strong> {PICKUP.direccion}{' '}
              <a href={PICKUP.mapsUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-orange-600 hover:underline">Ver mapa</a></span></p>
          <p className="mt-2 flex items-center gap-2"><Clock size={16} className="flex-none text-orange-600" /> <span><strong>Horario:</strong> {PICKUP.horario}</span></p>
          <p className="mt-2 text-xs text-slate-500">Te avisaremos cuando tu pedido esté listo para retirar. Presenta tu RUT o el correo de confirmación.</p>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
            <strong>Envío por pagar:</strong> despachamos tu pedido por Starken y <strong>el costo del envío lo pagas directamente a Starken</strong> al recibirlo o al retirarlo en la sucursal. No se cobra en esta compra.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="co-region" title="Región" error={errors.region}>
              <select id="co-region" value={value.region} onChange={(e) => set({ region: e.target.value })} className={`${err('region')} appearance-none`} {...a11y('region')}>
                <option value="">Selecciona tu región</option>
                {REGIONES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </Field>
            <Field id="co-commune" title="Comuna" error={errors.commune}>
              <input id="co-commune" autoComplete="address-level2" value={value.commune} onChange={(e) => set({ commune: e.target.value })}
                placeholder="Ej. Puente Alto" className={err('commune')} {...a11y('commune')} />
            </Field>
            <Field id="co-address" title="Dirección" error={errors.address} className="sm:col-span-2">
              <input id="co-address" autoComplete="street-address" value={value.address} onChange={(e) => set({ address: e.target.value })}
                placeholder="Calle, número, depto o casa" className={err('address')} {...a11y('address')} />
            </Field>
            <Field id="co-notes" title="Indicaciones (opcional)" className="sm:col-span-2">
              <textarea id="co-notes" rows={2} value={value.notes} onChange={(e) => set({ notes: e.target.value })}
                placeholder="Referencias, o si prefieres retirar en una sucursal Starken (indica cuál)" className={input} />
            </Field>
          </div>
        </div>
      )}
    </section>
  )
}

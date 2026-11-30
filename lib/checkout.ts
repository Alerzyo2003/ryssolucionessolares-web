/*
  Datos del cliente y de la entrega que se piden en el carrito.
  Este archivo se usa en el navegador (formulario) y en el servidor (validación).
*/

export type DeliveryMethod = 'retiro' | 'starken'

export type CheckoutCustomer = {
  email: string
  name: string
  phone: string
  rut: string
  delivery: DeliveryMethod
  region: string
  commune: string
  address: string
  notes: string
}

export const emptyCustomer: CheckoutCustomer = {
  email: '', name: '', phone: '', rut: '',
  delivery: 'retiro', region: '', commune: '', address: '', notes: '',
}

/** Datos de retiro en tienda. Si cambian, se cambian aquí. */
export const PICKUP = {
  direccion: 'Av. Santa Rosa 8065, San Ramón, Región Metropolitana',
  horario: '9:00 a 17:00 hrs',
  mapsUrl: 'https://maps.google.com/?q=Av.+Sta.+Rosa+8065,+San+Ramón,+Santiago',
}

export const DELIVERY_LABELS: Record<DeliveryMethod, string> = {
  retiro: 'Retiro en tienda (gratis)',
  starken: 'Envío por Starken (por pagar)',
}

export const REGIONES = [
  'Arica y Parinacota', 'Tarapacá', 'Antofagasta', 'Atacama', 'Coquimbo', 'Valparaíso',
  'Metropolitana de Santiago', "Libertador Gral. Bernardo O'Higgins", 'Maule', 'Ñuble', 'Biobío',
  'La Araucanía', 'Los Ríos', 'Los Lagos', 'Aysén del Gral. Carlos Ibáñez del Campo',
  'Magallanes y de la Antártica Chilena',
]

/* ---------- RUT ---------- */

export function cleanRut(value: string) {
  return value.replace(/[^0-9kK]/g, '').toUpperCase()
}

export function formatRut(value: string) {
  const clean = cleanRut(value)
  if (clean.length < 2) return clean
  const body = clean.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${body}-${clean.slice(-1)}`
}

export function isValidRut(value: string) {
  const clean = cleanRut(value)
  if (!/^\d{7,8}[0-9K]$/.test(clean)) return false
  const body = clean.slice(0, -1)
  let sum = 0
  let factor = 2
  for (let i = body.length - 1; i >= 0; i--) {
    sum += Number(body[i]) * factor
    factor = factor === 7 ? 2 : factor + 1
  }
  const rest = 11 - (sum % 11)
  const dv = rest === 11 ? '0' : rest === 10 ? 'K' : String(rest)
  return dv === clean.slice(-1)
}

/* ---------- teléfono (Chile) ---------- */

export function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '')
  if (/^569\d{8}$/.test(digits)) return `+${digits}`
  if (/^9\d{8}$/.test(digits)) return `+56${digits}`
  if (/^56\d{9}$/.test(digits)) return `+${digits}`
  if (/^\d{9}$/.test(digits)) return `+56${digits}`
  return ''
}

/* ---------- validación (la usan el formulario y el servidor) ---------- */

export function validateCustomer(input: CheckoutCustomer): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) errors.email = 'Ingresa un correo válido.'
  if (input.name.trim().length < 3) errors.name = 'Ingresa tu nombre y apellido.'
  if (!normalizePhone(input.phone)) errors.phone = 'Ingresa un teléfono válido (ej. 9 1234 5678).'
  if (!isValidRut(input.rut)) errors.rut = 'Ingresa un RUT válido (ej. 12.345.678-9).'
  if (input.delivery === 'starken') {
    if (!REGIONES.includes(input.region)) errors.region = 'Selecciona tu región.'
    if (input.commune.trim().length < 2) errors.commune = 'Ingresa tu comuna.'
    if (input.address.trim().length < 5) errors.address = 'Ingresa calle, número y depto/casa.'
  }
  return errors
}

const text = (value: unknown, max = 200) => String(value ?? '').trim().slice(0, max)

/** Lee y valida los datos enviados desde el carrito. Lanza un error con el primer problema. */
export function parseCustomer(raw: unknown): CheckoutCustomer {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const customer: CheckoutCustomer = {
    email: text(r.email, 160).toLowerCase(),
    name: text(r.name, 120),
    phone: text(r.phone, 30),
    rut: text(r.rut, 15),
    delivery: r.delivery === 'starken' ? 'starken' : 'retiro',
    region: text(r.region, 80),
    commune: text(r.commune, 80),
    address: text(r.address, 200),
    notes: text(r.notes, 300),
  }
  const errors = validateCustomer(customer)
  const first = Object.values(errors)[0]
  if (first) throw new Error(first)

  customer.phone = normalizePhone(customer.phone)
  customer.rut = formatRut(customer.rut)
  if (customer.delivery === 'retiro') {
    customer.region = ''
    customer.commune = ''
    customer.address = ''
  }
  return customer
}

/** Texto de entrega para correos y panel. */
export function deliveryLines(o: {
  delivery_method?: string | null
  shipping_region?: string | null
  shipping_commune?: string | null
  shipping_address?: string | null
  shipping_notes?: string | null
}) {
  if (o.delivery_method === 'starken') {
    return [
      DELIVERY_LABELS.starken,
      [o.shipping_address, o.shipping_commune, o.shipping_region].filter(Boolean).join(', '),
      o.shipping_notes ? `Notas: ${o.shipping_notes}` : '',
      'El costo del envío se paga a Starken al recibir o retirar.',
    ].filter(Boolean)
  }
  if (o.delivery_method === 'retiro') {
    return [
      DELIVERY_LABELS.retiro,
      `${PICKUP.direccion} · Horario: ${PICKUP.horario}`,
      o.shipping_notes ? `Notas: ${o.shipping_notes}` : '',
    ].filter(Boolean)
  }
  return []
}

import 'server-only'
import { adminEmail as getAdminEmail, button, emailLayout, escapeHtml, formatCLP, mailerConfigured, sendMail } from '@/lib/mailer'
import { SITE } from '@/lib/site'
import { deliveryLines } from '@/lib/checkout'
import { createSupabaseAdmin } from '@/lib/supabaseAdmin'

type OrderItem = {
  name: string
  quantity: number
  unit_price: number
}

type PaidOrder = {
  id: string
  provider: string
  provider_reference: string | null
  provider_payment_id: string | null
  customer_email: string
  amount: number
  total_amount: number | null
  currency: string | null
  items: OrderItem[] | null
  customer_name?: string | null
  customer_phone?: string | null
  customer_rut?: string | null
  delivery_method?: string | null
  shipping_region?: string | null
  shipping_commune?: string | null
  shipping_address?: string | null
  shipping_notes?: string | null
}

const formatPrice = (value: number, currency: string) =>
  new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value)

export async function sendPaidOrderEmails(orderId: string) {
  const adminEmail = getAdminEmail()

  if (!mailerConfigured()) {
    console.error('No se envió el aviso de compra: configura SMTP_HOST, SMTP_USER y SMTP_PASS.')
    return
  }

  const supabase = createSupabaseAdmin()
  const now = new Date()
  const staleClaim = new Date(now.getTime() - 10 * 60 * 1000).toISOString()
  const { data, error } = await supabase
    .from('orders')
    .update({ notification_email_claimed_at: now.toISOString() })
    .eq('id', orderId)
    .eq('status', 'paid')
    .is('notification_email_sent_at', null)
    .or(`notification_email_claimed_at.is.null,notification_email_claimed_at.lt.${staleClaim}`)
    .select('*')
    .maybeSingle()

  if (error) {
    console.error('No se pudo reservar el aviso de compra:', error)
    return
  }
  if (!data) return

  const order = data as PaidOrder
  const currency = order.currency || 'CLP'
  const amount = Number(order.total_amount ?? order.amount)
  const reference = order.provider_payment_id || order.provider_reference || order.id
  const providerName = order.provider === 'mercadopago' ? 'Mercado Pago' : 'Webpay'
  const delivery = deliveryLines(order)
  const deliveryHtml = delivery.length
    ? `<div style="margin:16px 0;padding:14px 16px;background:#F6F8FB;border-radius:12px;font-size:14px"><strong style="color:#0B3A63">Entrega</strong><br>${delivery.map(escapeHtml).join('<br>')}</div>`
    : ''
  const itemLines = (order.items ?? []).map((item) =>
    `- ${item.quantity} x ${item.name}: ${formatPrice(item.unit_price * item.quantity, currency)}`
  )
  const details = [
    `Orden: ${order.id}`,
    `Comprobante: ${reference}`,
    `Fecha: ${now.toLocaleString('es-CL')}`,
    `Medio de pago: ${providerName}`,
    `Estado: PAGADO`,
    `Cliente: ${[order.customer_name, order.customer_rut].filter(Boolean).join(' · ') || order.customer_email}`,
    `Correo: ${order.customer_email}`,
    ...(order.customer_phone ? [`Teléfono: ${order.customer_phone}`] : []),
    ...(delivery.length ? ['', 'Entrega:', ...delivery.map((l) => `- ${l}`)] : []),
    '',
    'Productos:',
    ...(itemLines.length ? itemLines : ['- Sin detalle de productos']),
    '',
    `Total: ${formatPrice(amount, currency)}`,
  ].join('\n')

  const rows = (order.items ?? []).map((item) =>
    `<tr><td style="padding:6px 0">${item.quantity} × ${escapeHtml(item.name)}</td><td align="right" style="padding:6px 0;white-space:nowrap">${formatCLP(item.unit_price * item.quantity, currency)}</td></tr>`
  ).join('')
  const table = `<table role="presentation" width="100%" style="border-collapse:collapse;font-size:14px;margin:16px 0">${rows}
<tr><td style="padding:10px 0;border-top:1px solid #e2e8f0;font-weight:bold">Total</td><td align="right" style="padding:10px 0;border-top:1px solid #e2e8f0;font-weight:bold;color:#0B3A63">${formatCLP(amount, currency)}</td></tr></table>
<p style="font-size:13px;color:#64748b">Orden: ${escapeHtml(order.id)}<br>Comprobante: ${escapeHtml(String(reference))}<br>Medio de pago: ${providerName}</p>`
  const whatsapp = `https://wa.me/${SITE.whatsapp}`

  try {
    await Promise.all([
      sendMail({
        to: order.customer_email,
        replyTo: adminEmail,
        subject: 'Compra confirmada - R&S Soluciones Solares',
        text: `Hola, tu pago fue aprobado. Gracias por comprar en R&S Soluciones Solares.\n\n${details}\n\nDudas: ${SITE.telefonoVisible}`,
        html: emailLayout(`<h1 style="font-size:22px;color:#0B3A63;margin:0 0 8px">¡Gracias por tu compra!</h1>
<p>Tu pago fue <strong style="color:#16a34a">aprobado</strong>. ${order.delivery_method === 'retiro' ? 'Te avisaremos cuando tu pedido esté listo para retirar.' : order.delivery_method === 'starken' ? 'Te enviaremos el número de seguimiento de Starken cuando despachemos tu pedido.' : 'Pronto te contactaremos para coordinar la entrega o instalación.'}</p>${table}${deliveryHtml}
<p>${button(whatsapp, 'Escríbenos por WhatsApp', '#16a34a')}</p>`),
      }),
      sendMail({
        to: adminEmail,
        replyTo: order.customer_email,
        subject: `Nueva compra pagada - ${reference}`,
        text: `Se aprobó una compra en R&S Soluciones Solares.\n\n${details}`,
        html: emailLayout(`<h1 style="font-size:22px;color:#0B3A63;margin:0 0 8px">Nueva compra pagada 🎉</h1>
<p>Cliente: <strong>${escapeHtml(order.customer_name || order.customer_email)}</strong>${order.customer_rut ? ` · RUT ${escapeHtml(order.customer_rut)}` : ''}<br>
Correo: ${escapeHtml(order.customer_email)}${order.customer_phone ? `<br>Teléfono: <a href="tel:${escapeHtml(order.customer_phone)}">${escapeHtml(order.customer_phone)}</a>` : ''}</p>${table}${deliveryHtml}`),
      }),
    ])

    const { error: sentError } = await supabase
      .from('orders')
      .update({ notification_email_sent_at: new Date().toISOString() })
      .eq('id', order.id)

    if (sentError) console.error('Se enviaron los avisos, pero no se pudo registrar el envío:', sentError)
  } catch (error) {
    await supabase
      .from('orders')
      .update({ notification_email_claimed_at: null })
      .eq('id', order.id)
    console.error('Error al enviar notificación de compra:', error)
  }
}
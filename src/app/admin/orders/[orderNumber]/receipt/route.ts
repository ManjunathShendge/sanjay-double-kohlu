import { getAdminForAction } from '@/features/admin/server/auth'
import { getAdminOrder } from '@/features/admin/server/orders'
import { newOrderAlertEmail, type EmailOrder } from '@/features/notifications/templates'

// Shown on screen only, so the printed page is the receipt alone.
const TOOLBAR = `<div class="no-print" style="max-width:560px;margin:16px auto 0;padding:0 16px;display:flex;justify-content:flex-end;gap:8px;font-family:Helvetica,Arial,sans-serif">
<button type="button" onclick="window.print()" style="cursor:pointer;background:#13205a;color:#fff;border:0;border-radius:6px;font-size:14px;padding:10px 18px">Print receipt</button></div>
<style>@media print{.no-print{display:none!important}}</style>`

/** The order receipt, exactly as the new-order email shows it. Staff only. */
export async function GET(request: Request, { params }: { params: Promise<{ orderNumber: string }> }) {
  if (!await getAdminForAction('viewReceipt')) return new Response('Not found', { status: 404 })
  const order = await getAdminOrder((await params).orderNumber)
  if (!order) return new Response('Not found', { status: 404 })
  const receipt: EmailOrder = {
    ...order,
    placedAt: order.createdAt.toISOString(),
    cashDue: order.paymentMethod === 'cod' && order.status === 'paid' && !order.cashCollectedAt,
  }
  const { html } = newOrderAlertEmail(receipt, new URL(request.url).origin)
  return new Response(html.replace(/(<body[^>]*>)/, `$1${TOOLBAR}`), {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store' },
  })
}

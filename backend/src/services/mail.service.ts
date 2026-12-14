import nodemailer from 'nodemailer';
import { env } from '../config/env';

// Without SMTP the message is rendered to JSON and logged, so flows can be tested offline.
const transport = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    })
  : nodemailer.createTransport({ jsonTransport: true });

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const bdt = (n: number) => `৳${n.toLocaleString('en-IN')}`;

interface MailOrder {
  id: string;
  orderNo: string;
  accessKey: string;
  customerName: string;
  email: string | null;
  items: unknown;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
}

const orderLink = (o: MailOrder) => `${env.CLIENT_URL}/order/${o.id}?key=${o.accessKey}`;

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#f7f7fa;font-family:Inter,Arial,sans-serif;color:#2b2b35">
  <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 12px">
  <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:24px;overflow:hidden">
  <tr><td style="background:#6b0f1a;padding:24px 32px;color:#fff;font-size:22px;letter-spacing:4px;font-weight:700">RESHAM</td></tr>
  <tr><td style="padding:32px"><h1 style="margin:0 0 16px;font-size:22px">${esc(title)}</h1>${body}</td></tr>
  <tr><td style="padding:20px 32px;background:#faf6ef;font-size:12px;color:#777">House 12, Road 7, Dhanmondi, Dhaka · 01711-000000</td></tr>
  </table></td></tr></table></body></html>`;
}

function itemsTable(o: MailOrder) {
  const items = (o.items as { name: string; quantity: number; lineTotal: number }[]) ?? [];
  const rows = items
    .map((i) => `<tr><td style="padding:6px 0">${esc(i.name)} × ${i.quantity}</td><td align="right">${bdt(i.lineTotal)}</td></tr>`)
    .join('');
  const line = (k: string, v: string, bold = false) =>
    `<tr><td style="padding:4px 0;${bold ? 'font-weight:700' : 'color:#666'}">${k}</td><td align="right" style="${bold ? 'font-weight:700' : ''}">${v}</td></tr>`;
  return `<table width="100%" style="font-size:14px;border-collapse:collapse">${rows}
    <tr><td colspan="2"><hr style="border:0;border-top:1px solid #eee"></td></tr>
    ${line('Subtotal', bdt(o.subtotal))}${o.discount ? line('Weave discount', `−${bdt(o.discount)}`) : ''}
    ${line('Delivery', bdt(o.deliveryFee))}${line('Total', bdt(o.total), true)}</table>`;
}

async function send(to: string | null, subject: string, html: string) {
  if (!to) return;
  try {
    const info = await transport.sendMail({ from: env.SMTP_FROM, to, subject, html });
    if (!env.SMTP_HOST) console.log(`✉ [dev mail] to=${to} subject="${subject}" (${(info as { messageId?: string }).messageId ?? 'json'})`);
  } catch (err) {
    console.error('✗ mail failed', err); // never fail an order because an email bounced
  }
}

export function sendOrderConfirmation(o: MailOrder) {
  const pay = o.paymentMethod === 'COD' ? 'Cash on delivery — please keep the exact amount ready.' : 'Paid online. Thank you.';
  return send(
    o.email,
    `Your RESHAM order ${o.orderNo}`,
    layout(
      `Thank you, ${o.customerName.split(' ')[0]}`,
      `<p style="line-height:1.6">We have your order <b>${esc(o.orderNo)}</b>. Our team will call you to confirm before it leaves the atelier.</p>
       ${itemsTable(o)}<p style="color:#666;font-size:13px">${pay}</p>
       <p><a href="${orderLink(o)}" style="display:inline-block;background:#c8102e;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none">Track your order</a></p>`,
    ),
  );
}

const STATUS_COPY: Record<string, string> = {
  CONFIRMED: 'has been confirmed and is being prepared.',
  SHIPPED: 'is on its way to you.',
  DELIVERED: 'has been delivered. We hope you love it.',
  CANCELLED: 'has been cancelled. If you paid online, the refund will reach you within 7 working days.',
};

export function sendStatusUpdate(o: MailOrder) {
  const copy = STATUS_COPY[o.status];
  if (!copy) return Promise.resolve();
  return send(
    o.email,
    `Order ${o.orderNo}: ${o.status.toLowerCase()}`,
    layout('An update on your order', `<p style="line-height:1.6">Your order <b>${esc(o.orderNo)}</b> ${copy}</p>
      <p><a href="${orderLink(o)}" style="color:#c8102e">View your order</a></p>`),
  );
}

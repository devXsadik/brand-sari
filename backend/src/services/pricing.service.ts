import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '../config/db';
import { deliveryFeeFor } from '../utils/districts';
import type { LineInput } from '../validators/order.validator';

type Db = PrismaClient | Prisma.TransactionClient;

export interface PricedLine {
  productId: string;
  slug: string;
  name: string;
  image: string;
  type: string;
  fabric: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  bundleId: string;
}

export interface StockIssue {
  productId: string;
  name: string;
  requested: number;
  available: number;
}

export interface Quote {
  lines: PricedLine[];
  subtotal: number;
  discount: number;
  deliveryFee: number | null; // null until a district is known
  total: number;
  bundles: { bundleId: string; kind: 'weave' | 'look'; valid: boolean; discount: number; note?: string }[];
  unavailable: string[]; // product ids that no longer exist or are unpublished (dropped from the quote)
  stockIssues: StockIssue[];
}

/** Collapse duplicate (productId, bundleId) lines, capping quantity at 10. */
function normalise(items: LineInput[]) {
  const map = new Map<string, LineInput>();
  for (const it of items) {
    const key = `${it.productId}|${it.bundleId}`;
    const prev = map.get(key);
    map.set(key, prev ? { ...prev, quantity: Math.min(10, prev.quantity + it.quantity) } : { ...it });
  }
  return [...map.values()];
}

/**
 * The single source of truth for money. Every price comes from the database;
 * the client only says which products, how many, and how they were grouped.
 */
export async function priceLines(items: LineInput[], district?: string, db: Db = prisma): Promise<Quote> {
  const wanted = normalise(items);
  const ids = [...new Set(wanted.map((l) => l.productId))];
  const [products, offer] = await Promise.all([
    db.product.findMany({
      where: { id: { in: ids }, published: true },
      select: { id: true, slug: true, name: true, images: true, cutoutImage: true, type: true, fabric: true, price: true, stock: true },
    }),
    db.weaveOffer.findFirst({ where: { active: true } }),
  ]);
  const byId = new Map(products.map((p) => [p.id, p]));

  const unavailable = ids.filter((id) => !byId.has(id));
  const lines: PricedLine[] = wanted
    .filter((l) => byId.has(l.productId))
    .map((l) => {
      const p = byId.get(l.productId)!;
      return {
        productId: p.id,
        slug: p.slug,
        name: p.name,
        image: p.images[0] ?? p.cutoutImage ?? '',
        type: p.type,
        fabric: p.fabric,
        unitPrice: p.price,
        quantity: l.quantity,
        lineTotal: p.price * l.quantity,
        bundleId: l.bundleId,
      };
    });

  // stock: a product can appear in several bundles, so compare the total asked for
  const asked = new Map<string, number>();
  lines.forEach((l) => asked.set(l.productId, (asked.get(l.productId) ?? 0) + l.quantity));
  const stockIssues: StockIssue[] = [...asked.entries()]
    .filter(([id, q]) => q > byId.get(id)!.stock)
    .map(([id, q]) => ({ productId: id, name: byId.get(id)!.name, requested: q, available: Math.max(0, byId.get(id)!.stock) }));

  // bundles
  const groups = new Map<string, PricedLine[]>();
  lines.filter((l) => l.bundleId).forEach((l) => groups.set(l.bundleId, [...(groups.get(l.bundleId) ?? []), l]));

  const bundles: Quote['bundles'] = [];
  let discount = 0;
  for (const [bundleId, group] of groups) {
    if (bundleId.startsWith('look:')) {
      bundles.push({ bundleId, kind: 'look', valid: true, discount: 0 }); // looks are priced piece by piece
      continue;
    }
    // weave: exactly N distinct sarees, the same ones the bundle id names, bought as whole sets
    const named = bundleId.slice('weave:'.length).split('-').filter(Boolean);
    const groupIds = group.map((l) => l.productId);
    const n = offer?.requiredCount ?? 3;
    let note: string | undefined;
    if (!offer) note = 'The weave offer has ended';
    else if (new Set(named).size !== n || named.length !== n) note = `A weave needs ${n} different silks`;
    else if (groupIds.length !== n || !named.every((id) => groupIds.includes(id))) note = 'One of the silks in this weave is no longer available';
    else if (group.some((l) => l.type !== 'SAREE')) note = 'Only sarees can be woven together';

    if (note || !offer) {
      bundles.push({ bundleId, kind: 'weave', valid: false, discount: 0, note });
      continue;
    }
    const sets = Math.min(...group.map((l) => l.quantity));
    const setPrice = group.reduce((s, l) => s + l.unitPrice, 0);
    const d = Math.round((setPrice * offer.discountPercent) / 100) * sets;
    discount += d;
    bundles.push({ bundleId, kind: 'weave', valid: true, discount: d });
  }

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const deliveryFee = district ? deliveryFeeFor(district) : null;
  return {
    lines,
    subtotal,
    discount,
    deliveryFee,
    total: subtotal - discount + (deliveryFee ?? 0),
    bundles,
    unavailable,
    stockIssues,
  };
}

import { prisma } from '../config/db';
import { productSelect } from './product.service';

const lookInclude = {
  items: {
    orderBy: { position: 'asc' as const },
    where: { product: { published: true } },
    select: { position: true, product: { select: productSelect } },
  },
};

type LookWithItems = Awaited<ReturnType<typeof findLooks>>[number];

function findLooks() {
  return prisma.look.findMany({ orderBy: { sortOrder: 'asc' }, include: lookInclude });
}

function withTotal(look: LookWithItems) {
  const total = look.items.reduce((sum, i) => sum + i.product.price, 0);
  return { ...look, total };
}

export async function listLooks() {
  return (await findLooks()).map(withTotal);
}

export async function getLookBySlug(slug: string) {
  const look = await prisma.look.findUnique({ where: { slug }, include: lookInclude });
  return look ? withTotal(look) : null;
}

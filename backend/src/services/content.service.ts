import { prisma } from '../config/db';
import { productSelect } from './product.service';

export const listCategories = () =>
  prisma.category.findMany({
    orderBy: { sortOrder: 'asc' },
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { products: { where: { published: true } } } },
    },
  });

export const listStories = () =>
  prisma.story.findMany({
    where: { active: true },
    orderBy: { sortOrder: 'asc' },
    include: { product: { select: productSelect } },
  });

export async function getMuse() {
  const media = await prisma.museMedia.findMany({ orderBy: [{ column: 'asc' }, { sortOrder: 'asc' }] });
  return {
    film: media.find((m) => m.column === 0) ?? null,
    left: media.filter((m) => m.column === 1),
    right: media.filter((m) => m.column === 2),
  };
}

export const listTestimonials = () =>
  prisma.testimonial.findMany({ where: { active: true }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }], select: { id: true, quote: true, name: true, detail: true } });

export const listMarquee = () => prisma.marqueeItem.findMany({ orderBy: { sortOrder: 'asc' } });

export const getActiveWeaveOffer = () => prisma.weaveOffer.findFirst({ where: { active: true } });

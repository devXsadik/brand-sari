import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ok } from '../utils/response';
import { ApiError } from '../utils/ApiError';
import * as products from '../services/product.service';
import * as looks from '../services/look.service';
import * as content from '../services/content.service';
import type { ProductQuery } from '../validators/product.validator';

export const getCategories = asyncHandler(async (_req, res) => {
  ok(res, await content.listCategories());
});

export const getProducts = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await products.listProducts(req.query as unknown as ProductQuery);
  ok(res, items, 'OK', 200, meta);
});

export const getProductFacets = asyncHandler(async (_req, res) => {
  ok(res, await products.getProductFacets());
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await products.getProductBySlug(req.params.slug);
  if (!product) throw ApiError.notFound('Saree not found');
  ok(res, product);
});

export const getLooks = asyncHandler(async (_req, res) => {
  ok(res, await looks.listLooks());
});

export const getLook = asyncHandler(async (req, res) => {
  const look = await looks.getLookBySlug(req.params.slug);
  if (!look) throw ApiError.notFound('Look not found');
  ok(res, look);
});

export const getStories = asyncHandler(async (_req, res) => {
  ok(res, await content.listStories());
});

export const getMuse = asyncHandler(async (_req, res) => {
  ok(res, await content.getMuse());
});

export const getMarquee = asyncHandler(async (_req, res) => {
  ok(res, await content.listMarquee());
});

export const getWeaveOffer = asyncHandler(async (_req, res) => {
  ok(res, await content.getActiveWeaveOffer());
});

export const getRelated = asyncHandler(async (req, res) => {
  const related = await products.getRelatedProducts(req.params.slug);
  if (!related) throw ApiError.notFound('Saree not found');
  ok(res, related);
});

export const getShopFilters = asyncHandler(async (_req, res) => {
  ok(res, await products.getShopFilters());
});

export const getTestimonials = asyncHandler(async (_req, res) => {
  ok(res, await content.listTestimonials());
});

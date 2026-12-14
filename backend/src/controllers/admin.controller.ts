import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ok } from '../utils/response';
import * as admin from '../services/admin.service';
import { uploadFile } from '../services/upload.service';

const id = (req: Request) => String(req.params.id);

export const stats = asyncHandler(async (_req, res) => ok(res, await admin.getStats()));

export const upload = asyncHandler(async (req, res) => ok(res, await uploadFile(req.file), 'Uploaded', 201));

export const listOrders = asyncHandler(async (req, res) => {
  const { rows, meta } = await admin.listOrders(req.query as never);
  ok(res, rows, 'OK', 200, meta);
});
export const getOrder = asyncHandler(async (req, res) => ok(res, await admin.getOrder(id(req))));
export const setOrderStatus = asyncHandler(async (req, res) =>
  ok(res, await admin.setOrderStatus(id(req), req.body.status, req.body.notify), 'Status updated'),
);

export const listCustomers = asyncHandler(async (req, res) => ok(res, await admin.listCustomers((req.query as { q?: string }).q)));

export const listProducts = asyncHandler(async (req, res) => ok(res, await admin.listProducts((req.query as { q?: string }).q)));
export const getProduct = asyncHandler(async (req, res) => ok(res, await admin.getProduct(id(req))));
export const createProduct = asyncHandler(async (req, res) => ok(res, await admin.saveProduct(req.body), 'Product created', 201));
export const updateProduct = asyncHandler(async (req, res) => ok(res, await admin.saveProduct(req.body, id(req)), 'Product saved'));
export const deleteProduct = asyncHandler(async (req, res) => {
  await admin.deleteProduct(id(req));
  ok(res, null, 'Product deleted');
});

export const listLooks = asyncHandler(async (_req, res) => ok(res, await admin.listLooks()));
export const getLook = asyncHandler(async (req, res) => ok(res, await admin.getLook(id(req))));
export const createLook = asyncHandler(async (req, res) => ok(res, await admin.saveLook(req.body), 'Look created', 201));
export const updateLook = asyncHandler(async (req, res) => ok(res, await admin.saveLook(req.body, id(req)), 'Look saved'));
export const deleteLook = asyncHandler(async (req, res) => {
  await admin.deleteLook(id(req));
  ok(res, null, 'Look deleted');
});

/** list / create / update / delete handlers for one simple resource */
export function simpleHandlers(name: admin.SimpleResource) {
  const r = admin.simple[name];
  return {
    list: asyncHandler(async (_req, res) => ok(res, await r.list())),
    create: asyncHandler(async (req, res) => ok(res, await r.create(req.body as never), 'Created', 201)),
    update: asyncHandler(async (req, res) => ok(res, await r.update(id(req), req.body as never), 'Saved')),
    remove: asyncHandler(async (req, res) => {
      await r.remove(id(req));
      ok(res, null, 'Deleted');
    }),
  };
}

export const getWeave = asyncHandler(async (_req, res) => ok(res, await admin.getWeaveOffer()));
export const saveWeave = asyncHandler(async (req, res) => ok(res, await admin.saveWeaveOffer(req.body), 'Weave offer saved'));

export const listBridal = asyncHandler(async (_req, res) => ok(res, await admin.listBridal()));
export const setBridal = asyncHandler(async (req, res) => ok(res, await admin.setBridalHandled(id(req), req.body.handled), 'Saved'));
export const listSubscribers = asyncHandler(async (_req, res) => ok(res, await admin.listSubscribers()));

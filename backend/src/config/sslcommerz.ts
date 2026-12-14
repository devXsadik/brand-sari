import { env, sslMock } from './env';

export const sslcommerz = {
  mock: sslMock,
  storeId: env.SSLCOMMERZ_STORE_ID ?? '',
  storePassword: env.SSLCOMMERZ_STORE_PASSWORD ?? '',
  base: env.SSLCOMMERZ_IS_LIVE ? 'https://securepay.sslcommerz.com' : 'https://sandbox.sslcommerz.com',
  callbackBase: `${env.API_URL.replace(/\/$/, '')}/api/v1/payments/sslcommerz`,
};

if (sslMock) console.log('ℹ SSLCommerz credentials not set — using the local mock gateway (development only)');

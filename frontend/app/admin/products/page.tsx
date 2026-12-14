import { Suspense } from 'react';
import { ProductList } from '@/components/admin/Products';

export default function Page() {
  return (
    <Suspense>
      <ProductList />
    </Suspense>
  );
}

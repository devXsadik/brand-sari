import { Suspense } from 'react';
import { OrderList } from '@/components/admin/Orders';

export default function Page() {
  return (
    <Suspense>
      <OrderList />
    </Suspense>
  );
}

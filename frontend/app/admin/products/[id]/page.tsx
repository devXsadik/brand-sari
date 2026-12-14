import { ProductForm } from '@/components/admin/Products';

export default function Page({ params }: { params: { id: string } }) {
  return <ProductForm key={params.id} id={params.id} />;
}

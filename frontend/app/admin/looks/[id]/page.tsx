import { LookForm } from '@/components/admin/Looks';

export default function Page({ params }: { params: { id: string } }) {
  return <LookForm key={params.id} id={params.id} />;
}

import { LinkButton } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <section className="container-x grid min-h-[80svh] place-items-center pt-28 text-center">
      <div>
        <p className="overline mb-4">404</p>
        <h1 className="text-h2 font-semibold text-ink/85">
          This thread came <span className="text-accent-grad">loose.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-md text-muted">The page you are after is not on the loom yet. Product, shop and checkout pages arrive in the next phases.</p>
        <LinkButton href="/" arrow className="mt-8">Back to the boutique</LinkButton>
      </div>
    </section>
  );
}

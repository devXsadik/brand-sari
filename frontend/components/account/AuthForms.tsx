'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useState } from 'react';
import { apiErrorMessage, apiFieldErrors, mutations } from '@/lib/api';
import { useAuth } from '@/store/auth';
import { cn } from '@/lib/utils';
import { TextField } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';

const email = z.string().trim().toLowerCase().email('Enter a valid email');
const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password') });
const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80),
  email,
  password: z.string().min(8, 'Use at least 8 characters').max(72).regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number'),
});
type Login = z.infer<typeof loginSchema>;
type Register = z.infer<typeof registerSchema>;

const PasswordField = forwardRef<HTMLInputElement, React.ComponentPropsWithoutRef<typeof TextField>>(function PasswordField(props, ref) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <TextField ref={ref} {...props} type={show ? 'text' : 'password'} />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-ink/5" aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
});

export function AuthForms({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  return (
    <div className="mx-auto w-full max-w-md">
      <div role="tablist" aria-label="Account" className="relative grid grid-cols-2 rounded-full bg-ink/5 p-1">
        {(['login', 'register'] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={cn('relative z-10 h-11 rounded-full font-heading text-sm font-semibold transition-colors', mode === m ? 'text-white' : 'text-muted hover:text-ink')}
          >
            {mode === m && <motion.span layoutId="auth-tab" className="absolute inset-0 -z-10 rounded-full bg-maroon" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            {m === 'login' ? 'Sign in' : 'Create account'}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={mode} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }} className="mt-8">
          {mode === 'login' ? <LoginForm onDone={onDone} /> : <RegisterForm onDone={onDone} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function useSignedIn(onDone: () => void) {
  const setUser = useAuth((s) => s.setUser);
  const qc = useQueryClient();
  return (user: Awaited<ReturnType<typeof mutations.login>>) => {
    qc.removeQueries({ queryKey: ['account'] });
    setUser(user); // SessionSync merges the guest bag + wishlist into the account
    onDone();
  };
}

function LoginForm({ onDone }: { onDone: () => void }) {
  const done = useSignedIn(onDone);
  const [error, setErr] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Login>({ resolver: zodResolver(loginSchema) });
  const onSubmit = async (v: Login) => {
    setErr(null);
    try {
      done(await mutations.login(v));
    } catch (err) {
      setErr(apiErrorMessage(err));
    }
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {error && <p role="alert" className="rounded-2xl bg-crimson/10 p-3 text-sm font-medium text-crimson">{error}</p>}
      <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
      <PasswordField label="Password" autoComplete="current-password" error={errors.password?.message} {...register('password')} />
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  );
}

function RegisterForm({ onDone }: { onDone: () => void }) {
  const done = useSignedIn(onDone);
  const [error, setErr] = useState<string | null>(null);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Register>({ resolver: zodResolver(registerSchema) });
  const onSubmit = async (v: Register) => {
    setErr(null);
    try {
      done(await mutations.register(v));
    } catch (err) {
      const fields = apiFieldErrors(err);
      Object.entries(fields).forEach(([k, m]) => (k === 'name' || k === 'email' || k === 'password') && setError(k, { message: m }));
      if (!Object.keys(fields).length) setErr(apiErrorMessage(err));
    }
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {error && <p role="alert" className="rounded-2xl bg-crimson/10 p-3 text-sm font-medium text-crimson">{error}</p>}
      <TextField label="Full name" autoComplete="name" error={errors.name?.message} {...register('name')} />
      <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
      <PasswordField label="Password" autoComplete="new-password" error={errors.password?.message} hint="8+ characters with a letter and a number" {...register('password')} />
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? 'Creating your account…' : 'Create account'}
      </Button>
      <p className="text-center text-xs text-muted">Your saved bag and wishlist come with you.</p>
    </form>
  );
}

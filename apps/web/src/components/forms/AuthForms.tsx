'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Compass, Loader2, LogIn, Store, UserPlus } from 'lucide-react';
import { z } from 'zod';
import {
  forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema,
  type LoginInput, type MfaChallengeDto, type RegisterInput, type SessionUserDto,
} from '@travelcol/contracts';
import { api } from '@/lib/api-client';
import { Field, FormAlert } from './Field';
import { PasswordInput } from './PasswordInput';
import { cn } from '@/lib/cn';

/** Solo se permiten redirecciones internas (evita open redirect). */
function safeNext(next: string | null, fallback: string) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : fallback;
}

function homeFor(user: SessionUserDto) {
  if (user.role === 'ADMIN' || user.role === 'SUPPORT') return '/admin';
  if (user.role === 'PROVIDER') return '/proveedor';
  return '/cuenta';
}

export function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [mfa, setMfa] = useState(false);
  const { register, handleSubmit, formState } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });
  const done = (user: SessionUserDto) => {
    router.push(user.mfaEnrollmentRequired ? '/cuenta/seguridad?requerido=1' : safeNext(sp.get('next'), homeFor(user)));
    router.refresh();
  };
  if (mfa) return <MfaLoginStep onDone={done} onRestart={() => setMfa(false)} />;
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit(async (v) => {
        setError(null);
        try {
          const r = await api<SessionUserDto | MfaChallengeDto>('/auth/login', { body: v });
          if ('mfaRequired' in r) setMfa(true);
          else done(r);
        } catch (e) {
          setError((e as Error).message);
        }
      })}
    >
      <Field id="email" label="Correo electrónico" error={formState.errors.email?.message}>
        <input id="email" type="email" autoComplete="email" className="input" aria-invalid={!!formState.errors.email} {...register('email')} />
      </Field>
      <Field id="password" label="Contraseña" error={formState.errors.password?.message}>
        <PasswordInput id="password" autoComplete="current-password" aria-invalid={!!formState.errors.password} {...register('password')} />
      </Field>
      {error && <FormAlert>{error}</FormAlert>}
      <button type="submit" className="btn-primary w-full py-3" disabled={formState.isSubmitting}>
        {formState.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <LogIn className="h-4 w-4" aria-hidden />}Ingresar
      </button>
      <div className="flex justify-between text-sm">
        <Link href="/recuperar-contrasena" className="text-tierra-600 hover:underline">¿Olvidaste tu contraseña?</Link>
        <Link href={`/registro${sp.get('next') ? `?next=${encodeURIComponent(sp.get('next')!)}` : ''}`} className="font-medium text-selva-800 hover:underline">Crear cuenta</Link>
      </div>
      <p className="rounded-2xl bg-naranja-50 px-4 py-3 text-center text-xs text-pizarra">
        Si tu cuenta es de administración, después de la contraseña te pediremos el código de tu app autenticadora.
      </p>
    </form>
  );
}

/** Segundo paso del ingreso: código de la app autenticadora o de recuperación. */
function MfaLoginStep({ onDone, onRestart }: { onDone: (u: SessionUserDto) => void; onRestart: () => void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          onDone(await api<SessionUserDto>('/auth/mfa/verify', { body: { code } }));
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="text-sm text-pizarra">Tu cuenta tiene verificación en dos pasos. Escribe el código de tu app autenticadora o uno de tus códigos de recuperación.</p>
      <Field id="mfa-login-code" label="Código de verificación">
        <input id="mfa-login-code" autoFocus inputMode="text" autoComplete="one-time-code" className="input" value={code} onChange={(e) => setCode(e.target.value)} />
      </Field>
      {error && <FormAlert>{error}</FormAlert>}
      <button type="submit" className="btn-primary w-full py-3" disabled={busy}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Verificar
      </button>
      <button type="button" className="w-full text-sm text-tierra-600 hover:underline" onClick={onRestart}>Volver a ingresar con otra cuenta</button>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema), defaultValues: { marketingOptIn: false } });
  const e = formState.errors;
  // ¿Para qué se registra? Si tiene un negocio, al terminar lo llevamos a publicarlo.
  const [perfil, setPerfil] = useState<'viajero' | 'negocio'>(sp.get('perfil') === 'negocio' ? 'negocio' : 'viajero');
  const destinoFinal = safeNext(sp.get('next'), perfil === 'negocio' ? '/cuenta/negocios/nuevo?bienvenida=1' : '/cuenta?bienvenida=1');
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit(async (v) => {
        setError(null);
        try {
          await api<SessionUserDto>('/auth/register', { body: { ...v, phone: v.phone || undefined } });
          router.push(destinoFinal);
          router.refresh();
        } catch (err) {
          setError((err as Error).message);
        }
      })}
    >
      <fieldset>
        <legend className="label">¿Cómo usarás TravelCol?</legend>
        <div className="grid grid-cols-2 gap-2" role="radiogroup">
          {([
            { v: 'viajero', icon: Compass, titulo: 'Soy viajero', texto: 'Busco negocios y planes' },
            { v: 'negocio', icon: Store, titulo: 'Tengo un negocio', texto: 'Quiero publicarlo' },
          ] as const).map((o) => (
            <button
              key={o.v}
              type="button"
              role="radio"
              aria-checked={perfil === o.v}
              onClick={() => setPerfil(o.v)}
              className={cn(
                'flex flex-col items-start gap-1 rounded-2xl border-2 p-3 text-left transition duration-300',
                perfil === o.v ? 'border-naranja-500 bg-naranja-50 shadow-tarjeta' : 'border-selva-900/10 bg-white hover:border-naranja-300',
              )}
            >
              <o.icon className={cn('h-5 w-5', perfil === o.v ? 'text-naranja-700' : 'text-pizarra')} aria-hidden />
              <span className="text-sm font-semibold text-selva-900">{o.titulo}</span>
              <span className="text-xs text-pizarra">{o.texto}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <Field id="fullName" label="Nombre completo" error={e.fullName?.message}><input id="fullName" autoComplete="name" className="input" aria-invalid={!!e.fullName} {...register('fullName')} /></Field>
      <Field id="email" label="Correo electrónico" error={e.email?.message}><input id="email" type="email" autoComplete="email" className="input" aria-invalid={!!e.email} {...register('email')} /></Field>
      <Field id="phone" label="Celular (opcional)" error={e.phone?.message}><input id="phone" type="tel" autoComplete="tel" placeholder="300 123 4567" className="input" aria-invalid={!!e.phone} {...register('phone', { setValueAs: (v: string) => (v ? v : undefined) })} /></Field>
      <Field id="password" label="Contraseña" error={e.password?.message} hint="Mínimo 10 caracteres, con letras y números.">
        <PasswordInput id="password" autoComplete="new-password" medidor aria-invalid={!!e.password} {...register('password')} />
      </Field>
      <label className="flex gap-2 text-sm text-pizarra">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-naranja-600" {...register('acceptTerms')} />
        <span>Acepto los <Link className="underline" href="/legal/terminos" target="_blank">términos y condiciones</Link> y autorizo el tratamiento de mis datos según la <Link className="underline" href="/legal/privacidad" target="_blank">política de datos</Link>.</span>
      </label>
      {e.acceptTerms && <p className="field-error">{e.acceptTerms.message}</p>}
      <label className="flex gap-2 text-sm text-pizarra">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-naranja-600" {...register('marketingOptIn')} />
        <span>Quiero recibir novedades y ofertas (opcional).</span>
      </label>
      {error && <FormAlert>{error}</FormAlert>}
      <button type="submit" className="btn-miel w-full py-3" disabled={formState.isSubmitting}>{formState.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <UserPlus className="h-4 w-4" aria-hidden />}{perfil === 'negocio' ? 'Crear cuenta y publicar mi negocio' : 'Crear mi cuenta'}</button>
      <p className="text-center text-sm text-pizarra">¿Ya tienes cuenta? <Link className="font-medium text-selva-800 underline" href="/ingresar">Ingresa</Link></p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [done, setDone] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<{ email: string }>({ resolver: zodResolver(forgotPasswordSchema) });
  if (done) return <FormAlert kind="success">{done}</FormAlert>;
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => {
      const r = await api<{ message: string }>('/auth/forgot-password', { body: v }).catch((e: Error) => ({ message: e.message }));
      setDone(r.message);
    })}>
      <Field id="email" label="Correo electrónico" error={formState.errors.email?.message}><input id="email" type="email" autoComplete="email" className="input" {...register('email')} /></Field>
      <button className="btn-primary w-full py-3" disabled={formState.isSubmitting}>Enviar enlace</button>
    </form>
  );
}

const resetForm = resetPasswordSchema.pick({ password: true }).extend({ confirm: z.string() }).refine((v) => v.password === v.confirm, { message: 'Las contraseñas no coinciden', path: ['confirm'] });

export function ResetPasswordForm() {
  const sp = useSearchParams();
  const token = sp.get('token') ?? '';
  const [msg, setMsg] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const { register, handleSubmit, formState } = useForm<z.infer<typeof resetForm>>({ resolver: zodResolver(resetForm) });
  if (!token) return <FormAlert>El enlace no es válido. Solicita uno nuevo.</FormAlert>;
  if (msg?.kind === 'success') return <div className="space-y-4"><FormAlert kind="success">{msg.text}</FormAlert><Link href="/ingresar" className="btn-primary">Ingresar</Link></div>;
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => {
      try {
        const r = await api<{ message: string }>('/auth/reset-password', { body: { token, password: v.password } });
        setMsg({ kind: 'success', text: r.message });
      } catch (e) {
        setMsg({ kind: 'error', text: (e as Error).message });
      }
    })}>
      <Field id="password" label="Nueva contraseña" error={formState.errors.password?.message}><PasswordInput id="password" autoComplete="new-password" medidor {...register('password')} /></Field>
      <Field id="confirm" label="Confirmar contraseña" error={formState.errors.confirm?.message}><PasswordInput id="confirm" autoComplete="new-password" {...register('confirm')} /></Field>
      {msg && <FormAlert>{msg.text}</FormAlert>}
      <button className="btn-primary w-full py-3" disabled={formState.isSubmitting}>Guardar contraseña</button>
    </form>
  );
}

export function VerifyEmail() {
  const sp = useSearchParams();
  const token = sp.get('token');
  const [state, setState] = useState<{ kind: 'loading' | 'error' | 'success'; text: string }>(() =>
    token ? { kind: 'loading', text: 'Verificando…' } : { kind: 'error', text: 'El enlace no es válido.' },
  );
  const once = useRef(false);
  useEffect(() => {
    if (once.current || !token) return;
    once.current = true;
    api<{ message: string }>('/auth/verify-email', { body: { token } })
      .then((r) => setState({ kind: 'success', text: r.message }))
      .catch((e: Error) => setState({ kind: 'error', text: e.message }));
  }, [token]);
  if (state.kind === 'loading') return <p className="flex items-center gap-2 text-pizarra"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />{state.text}</p>;
  return <div className="space-y-4"><FormAlert kind={state.kind}>{state.text}</FormAlert><Link href="/cuenta" className="btn-primary">Ir a mi cuenta</Link></div>;
}

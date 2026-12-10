'use client';

import Link from 'next/link';
import { useT } from '@/components/preferencias/Preferencias';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowBigUp, Eye, EyeOff, Loader2, Lock, Mail, Phone, User } from 'lucide-react';
import { cn } from '@/lib/cn';
import { z } from 'zod';
import {
  forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema,
  type LoginInput, type MfaChallengeDto, type RegisterInput, type SessionUserDto,
} from '@travelcol/contracts';
import { api } from '@/lib/api-client';
import { Field, FormAlert } from './Field';

/** Solo se permiten redirecciones internas (evita open redirect). */
function safeNext(next: string | null, fallback: string) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : fallback;
}

function homeFor(user: SessionUserDto) {
  if (user.role === 'ADMIN' || user.role === 'SUPPORT') return '/admin';
  if (user.role === 'PROVIDER') return '/proveedor';
  return '/cuenta';
}

/** Campo con ícono a la izquierda (el ícono es decorativo; la etiqueta sigue en <Field>). */
function ConIcono({ icon: Icon, children }: { icon: typeof Mail; children: React.ReactNode }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-pizarra/70" aria-hidden />
      {children}
    </div>
  );
}

/** Contraseña con botón para ver u ocultar lo escrito. */
function ClaveInput({ id, autoComplete, invalid, ...rest }: React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  const t = useT();
  const [ver, setVer] = useState(false);
  const [mayus, setMayus] = useState(false);
  const revisarMayus = (e: React.KeyboardEvent<HTMLInputElement>) => setMayus(e.getModifierState?.('CapsLock') ?? false);
  return (
    <>
    <div className="relative">
      <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-pizarra/70" aria-hidden />
      <input
        id={id}
        type={ver ? 'text' : 'password'}
        autoComplete={autoComplete}
        className="input pr-11 pl-10"
        aria-invalid={invalid}
        aria-describedby={mayus ? `${id}-mayus` : undefined}
        {...rest}
        onKeyDown={revisarMayus}
        onKeyUp={revisarMayus}
        onBlur={(e) => { setMayus(false); rest.onBlur?.(e); }}
      />
      <button
        type="button"
        onClick={() => setVer((v) => !v)}
        aria-pressed={ver}
        title={ver ? t('Ocultar lo escrito') : t('Ver lo escrito')}
        className="absolute top-1/2 right-2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-pizarra transition hover:bg-naranja-50 hover:text-naranja-700"
      >
        {ver ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
        <span className="sr-only">{ver ? t('Ocultar lo escrito') : t('Ver lo escrito')}</span>
      </button>
    </div>
    {mayus && (
      <p id={`${id}-mayus`} role="status" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-tierra-600">
        <ArrowBigUp className="h-4 w-4" aria-hidden />{t('Bloq Mayús está activado')}
      </p>
    )}
    </>
  );
}

/** Indicador de seguridad: longitud ≥ 10, letras, números y un símbolo o mayúscula. */
function FuerzaClave({ valor }: { valor: string }) {
  const t = useT();
  const reglas = [valor.length >= 10, /[a-zA-Z]/.test(valor), /\d/.test(valor), /[^a-zA-Z0-9]|[A-Z]/.test(valor)];
  const puntos = reglas.filter(Boolean).length;
  const textos = ['Muy débil', 'Débil', 'Aceptable', 'Buena', 'Fuerte'];
  const colores = ['bg-coral-600', 'bg-coral-600', 'bg-miel-500', 'bg-selva-500', 'bg-selva-600'];
  if (!valor) return null;
  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex gap-1" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors duration-300', i < puntos ? colores[puntos] : 'bg-selva-900/10')} />
        ))}
      </div>
      <p className="mt-1 text-xs text-pizarra">{t('Seguridad:')} <strong className="text-selva-900">{t(textos[puntos]!)}</strong></p>
    </div>
  );
}

export function LoginForm() {
  const t = useT();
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
      <Field id="email" label={t('Correo electrónico')} error={formState.errors.email?.message}>
        <ConIcono icon={Mail}>
          <input id="email" type="email" autoComplete="email" placeholder={t('tucorreo@ejemplo.com')} className="input pl-10" aria-invalid={!!formState.errors.email} {...register('email')} />
        </ConIcono>
      </Field>
      <Field id="password" label={t('Contraseña')} error={formState.errors.password?.message}>
        <ClaveInput id="password" autoComplete="current-password" invalid={!!formState.errors.password} {...register('password')} />
      </Field>
      {error && <FormAlert>{error}</FormAlert>}
      <div className="flex justify-end text-sm">
        <Link href="/recuperar-contrasena" className="font-medium text-naranja-700 hover:underline">{t('¿Olvidaste tu contraseña?')}</Link>
      </div>
      <button type="submit" className="btn-primary w-full py-3 text-base" disabled={formState.isSubmitting}>
        {formState.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Ingresar
      </button>
      <p className="text-center text-sm text-pizarra">
        {t('¿Primera vez en TravelCol?')}{' '}
        <Link href={`/registro${sp.get('next') ? `?next=${encodeURIComponent(sp.get('next')!)}` : ''}`} className="font-semibold text-naranja-700 hover:underline">{t('Crear cuenta')}</Link>
      </p>
    </form>
  );
}

/** Segundo paso del ingreso: código de la app autenticadora o de recuperación. */
function MfaLoginStep({ onDone, onRestart }: { onDone: (u: SessionUserDto) => void; onRestart: () => void }) {
  const t = useT();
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
      <p className="text-sm text-pizarra">{t('Tu cuenta tiene verificación en dos pasos. Escribe el código de tu app autenticadora o uno de tus códigos de recuperación.')}</p>
      <Field id="mfa-login-code" label={t('Código de verificación')}>
        <input id="mfa-login-code" autoFocus inputMode="text" autoComplete="one-time-code" className="input" value={code} onChange={(e) => setCode(e.target.value)} />
      </Field>
      {error && <FormAlert>{error}</FormAlert>}
      <button type="submit" className="btn-primary w-full py-3" disabled={busy}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Verificar
      </button>
      <button type="button" className="w-full text-sm text-tierra-600 hover:underline" onClick={onRestart}>{t('Volver a ingresar con otra cuenta')}</button>
    </form>
  );
}

export function RegisterForm() {
  const t = useT();
  const router = useRouter();
  const sp = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState, control } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema), defaultValues: { marketingOptIn: false } });
  const e = formState.errors;
  const clave = useWatch({ control, name: 'password' }) ?? '';
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit(async (v) => {
        setError(null);
        try {
          await api<SessionUserDto>('/auth/register', { body: v });
          // Recién registrado, va al inicio (o a la página que lo mandó a registrarse).
          router.push(safeNext(sp.get('next'), '/'));
          router.refresh();
        } catch (err) {
          setError((err as Error).message);
        }
      })}
    >
      <Field id="fullName" label={t('Nombre completo')} error={e.fullName?.message}>
        <ConIcono icon={User}><input id="fullName" autoComplete="name" className="input pl-10" aria-invalid={!!e.fullName} {...register('fullName')} /></ConIcono>
      </Field>
      <Field id="email" label={t('Correo electrónico')} error={e.email?.message}>
        <ConIcono icon={Mail}><input id="email" type="email" autoComplete="email" placeholder={t('tucorreo@ejemplo.com')} className="input pl-10" aria-invalid={!!e.email} {...register('email')} /></ConIcono>
      </Field>
      <Field id="phone" label={t('Celular')} error={e.phone?.message} hint={t('Lo usamos para avisarte de tus reservas. Puedes cambiarlo luego en tu perfil.')}>
        <ConIcono icon={Phone}><input id="phone" type="tel" autoComplete="tel" placeholder="300 123 4567" className="input pl-10" aria-invalid={!!e.phone} required inputMode="tel" {...register('phone')} /></ConIcono>
      </Field>
      <Field id="password" label={t('Contraseña')} error={e.password?.message} hint={t('Mínimo 10 caracteres, con letras y números.')}>
        <ClaveInput id="password" autoComplete="new-password" invalid={!!e.password} {...register('password')} />
        <FuerzaClave valor={clave} />
      </Field>
      <label className="flex gap-2 text-sm text-pizarra">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-naranja-600" {...register('acceptTerms')} />
        <span>{t('Acepto los')} <Link className="underline" href="/legal/terminos" target="_blank">{t('términos y condiciones')}</Link> {t('y autorizo el tratamiento de mis datos según la')} <Link className="underline" href="/legal/privacidad" target="_blank">{t('política de datos')}</Link>.</span>
      </label>
      {e.acceptTerms && <p className="field-error">{e.acceptTerms.message}</p>}
      <label className="flex gap-2 text-sm text-pizarra">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-naranja-600" {...register('marketingOptIn')} />
        <span>{t('Quiero recibir novedades y ofertas (opcional).')}</span>
      </label>
      {error && <FormAlert>{error}</FormAlert>}
      <button type="submit" className="btn-primary w-full py-3 text-base" disabled={formState.isSubmitting}>{formState.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{t('Crear mi cuenta')}</button>
      <p className="text-center text-sm text-pizarra">{t('¿Ya tienes cuenta?')} <Link className="font-semibold text-naranja-700 hover:underline" href="/ingresar">{t('Ingresa')}</Link></p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const t = useT();
  const [done, setDone] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<{ email: string }>({ resolver: zodResolver(forgotPasswordSchema) });
  if (done) return <FormAlert kind="success">{done}</FormAlert>;
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => {
      const r = await api<{ message: string }>('/auth/forgot-password', { body: v }).catch((e: Error) => ({ message: e.message }));
      setDone(r.message);
    })}>
      <Field id="email" label={t('Correo electrónico')} error={formState.errors.email?.message}><input id="email" type="email" autoComplete="email" className="input" {...register('email')} /></Field>
      <button className="btn-primary w-full py-3" disabled={formState.isSubmitting}>{t('Enviar enlace')}</button>
    </form>
  );
}

const resetForm = resetPasswordSchema.pick({ password: true }).extend({ confirm: z.string() }).refine((v) => v.password === v.confirm, { message: 'Las contraseñas no coinciden', path: ['confirm'] });

export function ResetPasswordForm() {
  const t = useT();
  const sp = useSearchParams();
  const token = sp.get('token') ?? '';
  const [msg, setMsg] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const { register, handleSubmit, formState } = useForm<z.infer<typeof resetForm>>({ resolver: zodResolver(resetForm) });
  if (!token) return <FormAlert>{t('El enlace no es válido. Solicita uno nuevo.')}</FormAlert>;
  if (msg?.kind === 'success') return <div className="space-y-4"><FormAlert kind="success">{msg.text}</FormAlert><Link href="/ingresar" className="btn-primary">{t('Ingresar')}</Link></div>;
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => {
      try {
        const r = await api<{ message: string }>('/auth/reset-password', { body: { token, password: v.password } });
        setMsg({ kind: 'success', text: r.message });
      } catch (e) {
        setMsg({ kind: 'error', text: (e as Error).message });
      }
    })}>
      <Field id="password" label={t('Nueva contraseña')} error={formState.errors.password?.message}><ClaveInput id="password" autoComplete="new-password" invalid={!!formState.errors.password} {...register('password')} /></Field>
      <Field id="confirm" label={t('Confirmar contraseña')} error={formState.errors.confirm?.message}><ClaveInput id="confirm" autoComplete="new-password" invalid={!!formState.errors.confirm} {...register('confirm')} /></Field>
      {msg && <FormAlert>{msg.text}</FormAlert>}
      <button className="btn-primary w-full py-3" disabled={formState.isSubmitting}>{t('Guardar contraseña')}</button>
    </form>
  );
}

export function VerifyEmail() {
  const t = useT();
  const sp = useSearchParams();
  const token = sp.get('token');
  const [state, setState] = useState<{ kind: 'loading' | 'error' | 'success'; text: string }>(() =>
    token ? { kind: 'loading', text: 'Verificando…' } : { kind: 'error', text: t('El enlace no es válido.') },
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
  return <div className="space-y-4"><FormAlert kind={state.kind}>{state.text}</FormAlert><Link href="/cuenta" className="btn-primary">{t('Ir a mi cuenta')}</Link></div>;
}

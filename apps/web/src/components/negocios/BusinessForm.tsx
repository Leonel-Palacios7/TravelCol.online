'use client';
import { useIdioma, useT } from '@/components/preferencias/Preferencias';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Gift, Globe, Loader2, Store } from 'lucide-react';
import { bonoPrepago, BILLING_MONTH_OPTIONS, businessCreateSchema, businessUpdateSchema, MAX_BILLING_MONTHS, mesesTexto, WELCOME_BONUS_MONTHS, type BusinessCreateInput } from '@travelcol/contracts';
import { cn } from '@/lib/cn';
import { api } from '@/lib/api-client';
import { formatCOP } from '@/lib/format';
import type { BusinessCategoryRow, MyBusiness, PlanRow } from '@/lib/types';
import { Field, FormAlert } from '@/components/forms/Field';
import { EditorHorario } from './EditorHorario';
import { SelectorUbicacion } from './SelectorUbicacion';

interface Props {
  categories: BusinessCategoryRow[];
  destinations: Array<{ id: string; name: string; slug?: string }>;
  plans: PlanRow[];
  /** Si viene, el formulario edita ese negocio (PATCH) en lugar de crear uno nuevo. */
  business?: MyBusiness;
  initialPlanSlug?: string;
  /** Meses por cuota elegidos en /para-negocios. */
  initialMonths?: number;
  /** Llega desde /negocios/en-linea: el formulario empieza como negocio virtual. */
  initialOnline?: boolean;
}

const opcional = (v: string) => (v === '' ? undefined : v);

export function BusinessForm({ categories, destinations, plans, business, initialPlanSlug, initialMonths = 1, initialOnline = false }: Props) {
  const t = useT();
  const idioma = useIdioma();
  const mt = (n: number) => (idioma === 'en' ? `${n} ${n === 1 ? 'month' : 'months'}` : mesesTexto(n));
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const editing = !!business;
  const initialPlan = plans.find((p) => p.slug === initialPlanSlug) ?? plans.find((p) => p.isFeatured) ?? plans[0];
  const { register, handleSubmit, formState, control, setValue } = useForm<BusinessCreateInput>({
    // En edición no se pide aceptar condiciones (ya se aceptaron al registrar).
    resolver: zodResolver(editing ? businessUpdateSchema : businessCreateSchema) as never,
    defaultValues: business
      ? {
          name: business.name, categoryId: business.categoryId, destinationId: business.destinationId, planId: business.planId, billingMonths: business.billingMonths, rntNumber: business.rntNumber ?? '',
          description: business.description, address: business.address, neighborhood: business.neighborhood ?? '',
          phone: business.phone, whatsapp: business.whatsapp ?? '', openingHours: business.openingHours ?? '', website: business.website ?? '', isOnline: business.isOnline ?? false,
          weeklyHours: business.weeklyHours, location: business.location,
        }
      : { categoryId: categories[0]?.id, destinationId: destinations[0]?.id, planId: initialPlan?.id, billingMonths: initialMonths, isOnline: initialOnline, address: '' },
  });
  const e = formState.errors;
  const destinoId = useWatch({ control, name: 'destinationId' });
  const municipio = destinations.find((d) => d.id === destinoId)?.slug;
  const planId = useWatch({ control, name: 'planId' });
  const meses = Number(useWatch({ control, name: 'billingMonths' })) || 1;
  const planElegido = plans.find((p) => p.id === planId);
  const categoriaId = useWatch({ control, name: 'categoryId' });
  const esHospedaje = !!categories.find((c) => c.id === categoriaId)?.supportsLodging;
  const enLinea = !!useWatch({ control, name: 'isOnline' });
  return (
    <form
      noValidate
      className="card grid gap-4 p-6 sm:grid-cols-2"
      onSubmit={handleSubmit(async (v) => {
        setError(null);
        setOk(false);
        try {
          if (editing) {
            // El esquema de edición no incluye acceptTerms: el valor ya llega validado y sin ese campo.
            await api(`/me/businesses/${business.id}`, { method: 'PATCH', body: v });
            setOk(true);
            router.refresh();
          } else {
            await api('/me/businesses', { body: v });
            router.push('/cuenta/negocios?registrado=1');
            router.refresh();
          }
        } catch (err) {
          setError((err as Error).message);
        }
      })}
    >
      <fieldset className="sm:col-span-2">
        <legend className="label">{t('¿Cómo atiende tu negocio?')}</legend>
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup">
          {([
            [false, Store, 'Presencial', 'Tienes un local, oficina o punto de atención en el municipio.'],
            [true, Globe, 'En línea', 'Vendes o atiendes desde tu propio sitio web o tienda virtual.'],
          ] as const).map(([valor, Icono, titulo, texto]) => (
            <button
              key={titulo}
              type="button"
              role="radio"
              aria-checked={enLinea === valor}
              onClick={() => setValue('isOnline', valor, { shouldDirty: true, shouldValidate: formState.isSubmitted })}
              className={cn(
                'flex items-start gap-3 rounded-2xl p-4 text-left ring-1 transition',
                enLinea === valor ? 'bg-naranja-50 ring-2 ring-naranja-400' : 'bg-white ring-selva-900/10 hover:bg-crema',
              )}
            >
              <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', enLinea === valor ? 'bg-naranja-500 text-tinta' : 'bg-selva-50 text-selva-700')}>
                <Icono className="h-5 w-5" aria-hidden />
              </span>
              <span>
                <span className="block font-semibold text-selva-900">{t(titulo)}</span>
                <span className="text-sm text-pizarra">{t(texto)}</span>
              </span>
            </button>
          ))}
        </div>
      </fieldset>
      {enLinea && (
        <div className="sm:col-span-2">
          <Field id="website" label={t('Dominio de tu negocio en línea')} error={e.website?.message} hint={t('La dirección completa de tu sitio, por ejemplo https://mitienda.com.co. La revisamos antes de publicar.')}>
            <input id="website" className="input" inputMode="url" autoComplete="url" placeholder="https://mitienda.com.co" aria-invalid={!!e.website} {...register('website', { setValueAs: opcional })} />
          </Field>
        </div>
      )}
      <Field id="name" label={t('Nombre del negocio')} error={e.name?.message}>
        <input id="name" className="input" autoComplete="organization" {...register('name')} />
      </Field>
      <Field id="categoryId" label={t('Categoría')} error={e.categoryId?.message}>
        <select id="categoryId" className="input" {...register('categoryId')}>
          {categories.map((c) => <option key={c.id} value={c.id}>{t(c.name)}</option>)}
        </select>
      </Field>
      <Field id="destinationId" label={enLinea ? t('Municipio desde donde operas') : t('Municipio')} error={e.destinationId?.message}>
        <select id="destinationId" className="input" {...register('destinationId')}>
          {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </Field>
      <Field id="planId" label={t('Plan mensual')} error={e.planId?.message} hint={editing ? t('Si pasas de Gratis a un plan de pago, el cambio aplica al pagar la cuota. Entre planes de pago, desde la próxima cuota.') : undefined}>
        <select id="planId" className="input" {...register('planId')}>
          {plans.map((p) => <option key={p.id} value={p.id}>{t(p.name)} · {p.priceCop === 0 ? t('sin costo') : `${formatCOP(p.priceCop)} ${t('al mes')}`}</option>)}
        </select>
      </Field>
      {planElegido?.priceCop === 0 ? (
        <p className="flex items-start gap-2 rounded-xl bg-selva-50 px-3 py-2 text-sm text-selva-900 sm:col-span-2">
          <Gift className="mt-0.5 h-4 w-4 shrink-0 text-selva-700" aria-hidden />
          {t('Plan Gratis: tu negocio se publica apenas lo aprobemos, sin cuotas ni fecha de vencimiento. Puedes mejorar tu plan cuando quieras.')}
        </p>
      ) : (
      <fieldset className="sm:col-span-2">
        <legend className="label">{t('¿Cuántos meses quieres pagar por cuota?')}</legend>
        <div className="flex flex-wrap gap-2">
          {BILLING_MONTH_OPTIONS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setValue('billingMonths', n, { shouldValidate: true, shouldDirty: true })}
              className={cn('chip', meses === n && 'chip-activo')}
              aria-pressed={meses === n}
            >
              {mt(n)}
            </button>
          ))}
          <label className="inline-flex items-center gap-2 text-sm text-pizarra">
            {t('Otra cantidad')}
            <input
              id="billingMonths"
              type="number"
              min={1}
              max={MAX_BILLING_MONTHS}
              inputMode="numeric"
              className="input w-24"
              aria-invalid={!!e.billingMonths}
              {...register('billingMonths', { valueAsNumber: true })}
            />
          </label>
        </div>
        {e.billingMonths?.message && <p className="mt-1 text-sm text-coral-600" role="alert">{e.billingMonths.message}</p>}
        {planElegido && (
          <p className="mt-2 text-sm text-tinta">
            {t('Pagas')} <strong>{formatCOP(planElegido.priceCop * meses)}</strong> {t('cada')} {mt(meses)} ({formatCOP(planElegido.priceCop)} {t('al mes')}).
            {bonoPrepago(meses) > 0 && <strong className="text-naranja-700"> {t('+{n} meses de regalo por prepagar.', { n: bonoPrepago(meses) })}</strong>}
          </p>
        )}
        {!editing && (
          <p className="mt-2 flex items-start gap-2 rounded-xl bg-miel-100 px-3 py-2 text-sm text-tinta">
            <Gift className="mt-0.5 h-4 w-4 shrink-0 text-naranja-700" aria-hidden />
            {t('Si es tu primer negocio en TravelCol, te regalamos {meses} adicional en tu primera cuota, sea cual sea el plan que elijas.', { meses: mt(WELCOME_BONUS_MONTHS) })}
          </p>
        )}
      </fieldset>
      )}
      <Field id="address" label={enLinea ? t('Dirección física (opcional)') : t('Dirección')} error={e.address?.message} hint={enLinea ? 'Si tienes punto de entrega o bodega. Si no, déjala vacía.' : undefined}>
        <input id="address" className="input" autoComplete="street-address" placeholder={t('Calle 5 # 4-20')} {...register('address')} />
      </Field>
      <Field id="neighborhood" label={t('Barrio o vereda (opcional)')} error={e.neighborhood?.message}>
        <input id="neighborhood" className="input" {...register('neighborhood', { setValueAs: opcional })} />
      </Field>
      <Field
        id="rntNumber"
        label={esHospedaje ? t('Registro Nacional de Turismo (RNT)') : t('RNT (opcional)')}
        error={e.rntNumber?.message}
        hint={t(esHospedaje
          ? 'Obligatorio para hoteles y hospedajes (Ley 2068 de 2020, art. 38). Luego sube el certificado en «Verificar negocio»: con el RNT verificado se habilitan las reservas.'
          : 'Si tu negocio presta servicios turísticos, escribe tu número de RNT.')}
      >
        <input id="rntNumber" className="input" inputMode="numeric" placeholder={t('Ej. 123456')} required={esHospedaje} aria-invalid={!!e.rntNumber} {...register('rntNumber')} />
      </Field>
      <Field id="phone" label={t('Teléfono o celular')} error={e.phone?.message}>
        <input id="phone" className="input" inputMode="tel" autoComplete="tel" {...register('phone')} />
      </Field>
      <Field id="whatsapp" label={t('WhatsApp (opcional)')} error={e.whatsapp?.message}>
        <input id="whatsapp" className="input" inputMode="tel" {...register('whatsapp', { setValueAs: opcional })} />
      </Field>
      <Field id="openingHours" label={t('Horario en texto (opcional)')} error={e.openingHours?.message} hint={t('Resumen corto, ej.: Lunes a sábado 7 a. m. a 8 p. m. El detalle va abajo.')}>
        <input id="openingHours" className="input" {...register('openingHours', { setValueAs: opcional })} />
      </Field>
      {!enLinea && (
        <Field id="website" label={t('Sitio web o red social (opcional)')} error={e.website?.message} hint={t('Debe empezar por https://')}>
          <input id="website" className="input" inputMode="url" placeholder="https://" {...register('website', { setValueAs: opcional })} />
        </Field>
      )}
      <div className="sm:col-span-2">
        <Field id="description" label={t('Describe tu negocio')} error={e.description?.message} hint={t('Qué vendes o qué servicios ofreces, domicilios, medios de pago. Mínimo 30 caracteres.')}>
          <textarea id="description" rows={5} className="input" {...register('description')} />
        </Field>
      </div>
      <fieldset className="sm:col-span-2">
        <legend className="text-base font-semibold text-selva-900">{t('Horario por día')}</legend>
        <p className="mb-3 text-sm text-pizarra">{t('Con él mostramos «Abierto ahora» o «Cerrado · abre a las…» a los visitantes. Hora de Colombia.')}</p>
        <Controller control={control} name="weeklyHours" render={({ field }) => <EditorHorario value={field.value} onChange={field.onChange} />} />
        {e.weeklyHours && <p className="field-error mt-2">{t('Revisa el horario:')} {e.weeklyHours.message ?? 'hay una franja con apertura y cierre iguales o más de tres franjas en un día'}</p>}
      </fieldset>
      <fieldset className={cn('sm:col-span-2', enLinea && 'hidden')}>
        <legend className="text-base font-semibold text-selva-900">{t('Ubicación en el mapa (opcional)')}</legend>
        <p className="mb-3 text-sm text-pizarra">{t('Los viajeros verán tu negocio en el mapa del municipio y podrán pedir cómo llegar.')}</p>
        <Controller control={control} name="location" render={({ field }) => <SelectorUbicacion value={field.value} onChange={field.onChange} municipio={municipio} />} />
        {e.location && <p className="field-error mt-2">{t('La ubicación debe quedar dentro de Colombia.')}</p>}
      </fieldset>
      {!editing && (
        <>
          <label className="flex items-start gap-3 text-sm sm:col-span-2">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-naranja-600" {...register('acceptTerms')} />
            <span>
              {t('Acepto la suscripción mensual: el negocio se publica cuando se pague la primera cuota y se desactiva si una cuota queda sin pagar después de 5 días de gracia.')}{' '}
              <Link href="/para-negocios" target="_blank" className="font-medium text-naranja-700 underline">{t('Ver planes y reglas')}</Link>
            </span>
          </label>
          {e.acceptTerms && <p className="field-error sm:col-span-2">{e.acceptTerms.message}</p>}
        </>
      )}
      {error && <div className="sm:col-span-2"><FormAlert>{error}</FormAlert></div>}
      {ok && <div className="sm:col-span-2"><FormAlert kind="success">{t('Cambios guardados.')}</FormAlert></div>}
      <div className="sm:col-span-2">
        <button type="submit" className="btn-primary" disabled={formState.isSubmitting}>
          {formState.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {editing ? t('Guardar cambios') : t('Enviar a revisión')}
        </button>
      </div>
    </form>
  );
}

'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Globe, Loader2, Store } from 'lucide-react';
import { BILLING_TERMS, ONLINE_COVERAGE, ONLINE_COVERAGE_LABELS, businessCreateSchema, businessUpdateSchema, MAX_BILLING_MONTHS, WELCOME_BONUS_MONTHS, type BusinessCreateInput } from '@travelcol/contracts';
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
  initialMonths?: number;
  /** Registro desde la sección de negocios en línea: el formulario arranca en "Vendo por internet". */
  initialOnline?: boolean;
}

const opcional = (v: string) => (v === '' ? undefined : v);

export function BusinessForm({ categories, destinations, plans, business, initialPlanSlug, initialMonths = 1, initialOnline = false }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const editing = !!business;
  const initialPlan = plans.find((p) => p.slug === initialPlanSlug) ?? plans.find((p) => p.isFeatured) ?? plans[0];
  const { register, handleSubmit, formState, control } = useForm<BusinessCreateInput>({
    // En edición no se pide aceptar condiciones (ya se aceptaron al registrar).
    resolver: zodResolver(editing ? businessUpdateSchema : businessCreateSchema) as never,
    defaultValues: business
      ? {
          name: business.name, categoryId: business.categoryId, destinationId: business.destinationId, planId: business.planId,
          description: business.description, address: business.address, neighborhood: business.neighborhood ?? '',
          phone: business.phone, whatsapp: business.whatsapp ?? '', openingHours: business.openingHours ?? '', website: business.website ?? '',
          weeklyHours: business.weeklyHours, location: business.location,
          rntNumber: business.rntNumber ?? '', billingMonths: business.billingMonths ?? 1,
          isOnline: business.isOnline ?? false, onlineCoverage: business.onlineCoverage ?? undefined,
        }
      : { categoryId: categories[0]?.id, destinationId: destinations[0]?.id, planId: initialPlan?.id, billingMonths: initialMonths, isOnline: initialOnline, onlineCoverage: initialOnline ? 'NACIONAL' : undefined },
  });
  const e = formState.errors;
  const destinoId = useWatch({ control, name: 'destinationId' });
  const municipio = destinations.find((d) => d.id === destinoId)?.slug;
  const categoriaId = useWatch({ control, name: 'categoryId' });
  const esHospedaje = !!categories.find((c) => c.id === categoriaId)?.supportsLodging;
  const planId = useWatch({ control, name: 'planId' });
  const meses = Number(useWatch({ control, name: 'billingMonths' })) || 1;
  const plan = plans.find((p) => p.id === planId);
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
      <fieldset className="sm:col-span-2" data-testid="tipo-negocio">
        <legend className="mb-2 text-sm font-semibold text-selva-900">¿Cómo atiendes a tus clientes?</legend>
        <Controller
          control={control}
          name="isOnline"
          render={({ field }) => (
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { valor: false, Icono: Store, titulo: 'Tengo local o atiendo en el municipio', texto: 'Dirección, horario y ubicación en el mapa.' },
                { valor: true, Icono: Globe, titulo: 'Vendo por internet con mi dominio', texto: 'Tienda en línea propia (https://tudominio.com), con envíos o servicio a distancia.' },
              ].map((o) => (
                <button key={String(o.valor)} type="button" aria-pressed={!!field.value === o.valor} onClick={() => field.onChange(o.valor)}
                  className={`flex items-start gap-3 rounded-2xl p-4 text-left ring-1 transition ${!!field.value === o.valor ? 'bg-naranja-50 ring-2 ring-naranja-500' : 'bg-white ring-selva-900/10 hover:ring-naranja-300'}`}>
                  <o.Icono className="mt-0.5 h-5 w-5 shrink-0 text-naranja-700" aria-hidden />
                  <span><span className="block font-semibold text-selva-900">{o.titulo}</span><span className="text-sm text-pizarra">{o.texto}</span></span>
                </button>
              ))}
            </div>
          )}
        />
      </fieldset>
      <Field id="name" label="Nombre del negocio" error={e.name?.message}>
        <input id="name" className="input" autoComplete="organization" {...register('name')} />
      </Field>
      <Field id="categoryId" label="Categoría" error={e.categoryId?.message}>
        <select id="categoryId" className="input" {...register('categoryId')}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field id="destinationId" label={enLinea ? 'Municipio de origen' : 'Municipio'} error={e.destinationId?.message} hint={enLinea ? 'Donde está registrado o produce tu negocio.' : undefined}>
        <select id="destinationId" className="input" {...register('destinationId')}>
          {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </Field>
      <Field id="planId" label="Plan mensual" error={e.planId?.message} hint={editing ? 'Si cambias de plan, aplica desde la próxima cuota.' : undefined}>
        <select id="planId" className="input" {...register('planId')}>
          {plans.map((p) => <option key={p.id} value={p.id}>{p.name} · {formatCOP(p.priceCop)} al mes</option>)}
        </select>
      </Field>
      <fieldset className="rounded-2xl bg-naranja-50/60 p-4 ring-1 ring-naranja-200 sm:col-span-2" data-testid="plazo-plan">
        <legend className="px-1 text-sm font-semibold text-selva-900">¿Por cuántos meses quieres pagar cada vez?</legend>
        <Controller
          control={control}
          name="billingMonths"
          render={({ field }) => (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {BILLING_TERMS.map((m) => (
                <button key={m} type="button" onClick={() => field.onChange(m)} aria-pressed={Number(field.value) === m}
                  className={Number(field.value) === m ? 'chip chip-activo' : 'chip'}>
                  {m === 1 ? '1 mes' : `${m} meses`}
                </button>
              ))}
              <label className="flex items-center gap-2 text-sm text-pizarra">
                u otra cantidad:
                <input type="number" min={1} max={MAX_BILLING_MONTHS} className="input w-24" aria-label="Número de meses"
                  value={(field.value as number | string | undefined) ?? 1} onChange={(ev) => field.onChange(ev.target.value === '' ? '' : Number(ev.target.value))} />
              </label>
            </div>
          )}
        />
        {e.billingMonths && <p className="field-error">{e.billingMonths.message}</p>}
        {plan && (
          <p className="mt-3 text-sm text-tinta" aria-live="polite">
            Pagas <strong>{formatCOP(plan.priceCop * meses)}</strong> por {meses === 1 ? '1 mes' : `${meses} meses`} ({formatCOP(plan.priceCop)} × {meses}, sin descuentos ni cargos ocultos).
            {!editing && <> <span className="font-semibold text-naranja-800">Y por ser nuevo te regalamos {WELCOME_BONUS_MONTHS} mes adicional.</span></>}
            {editing && <span className="block text-xs text-pizarra">Si tienes una cuota pendiente sin pagar, se recalcula con el nuevo plazo.</span>}
          </p>
        )}
      </fieldset>
      {esHospedaje && (
        <div className="sm:col-span-2">
          <Field id="rntNumber" label="Número de RNT (Registro Nacional de Turismo)" error={e.rntNumber?.message}
            hint="Obligatorio para hoteles y hospedajes (Ley 2068 de 2020, art. 38). Lo verificamos en el RUES antes de publicar.">
            <input id="rntNumber" className="input" inputMode="numeric" placeholder="Ej.: 12345" required aria-required="true" {...register('rntNumber', { setValueAs: opcional })} />
          </Field>
        </div>
      )}
      {enLinea ? (
        <>
          <Field id="website" label="Dirección de tu tienda en línea" error={e.website?.message} hint="Con tu propio dominio, por ejemplo https://mitienda.com. Luego te pediremos demostrar que es tuyo.">
            <input id="website" className="input" inputMode="url" placeholder="https://mitienda.com" required aria-required="true" {...register('website', { setValueAs: opcional })} />
          </Field>
          <Field id="onlineCoverage" label="¿Hasta dónde vendes o atiendes?" error={e.onlineCoverage?.message}>
            <select id="onlineCoverage" className="input" {...register('onlineCoverage')}>
              {ONLINE_COVERAGE.map((c) => <option key={c} value={c}>{ONLINE_COVERAGE_LABELS[c]}</option>)}
            </select>
          </Field>
        </>
      ) : (
        <>
          <Field id="address" label="Dirección" error={e.address?.message}>
            <input id="address" className="input" autoComplete="street-address" placeholder="Calle 5 # 4-20" {...register('address', { setValueAs: opcional })} />
          </Field>
          <Field id="neighborhood" label="Barrio o vereda (opcional)" error={e.neighborhood?.message}>
            <input id="neighborhood" className="input" {...register('neighborhood', { setValueAs: opcional })} />
          </Field>
        </>
      )}
      <Field id="phone" label="Teléfono o celular" error={e.phone?.message}>
        <input id="phone" className="input" inputMode="tel" autoComplete="tel" {...register('phone')} />
      </Field>
      <Field id="whatsapp" label="WhatsApp (opcional)" error={e.whatsapp?.message}>
        <input id="whatsapp" className="input" inputMode="tel" {...register('whatsapp', { setValueAs: opcional })} />
      </Field>
      <Field id="openingHours" label="Horario en texto (opcional)" error={e.openingHours?.message} hint="Resumen corto, ej.: Lunes a sábado 7 a. m. a 8 p. m. El detalle va abajo.">
        <input id="openingHours" className="input" {...register('openingHours', { setValueAs: opcional })} />
      </Field>
      {!enLinea && (
        <Field id="website" label="Sitio web o red social (opcional)" error={e.website?.message} hint="Debe empezar por https://">
          <input id="website" className="input" inputMode="url" placeholder="https://" {...register('website', { setValueAs: opcional })} />
        </Field>
      )}
      <div className="sm:col-span-2">
        <Field id="description" label="Describe tu negocio" error={e.description?.message} hint="Qué vendes o qué servicios ofreces, domicilios, medios de pago. Mínimo 30 caracteres.">
          <textarea id="description" rows={5} className="input" {...register('description')} />
        </Field>
      </div>
      <fieldset className="sm:col-span-2">
        <legend className="text-base font-semibold text-selva-900">{enLinea ? 'Horario de atención (opcional)' : 'Horario por día'}</legend>
        <p className="mb-3 text-sm text-pizarra">{enLinea ? 'Cuándo respondes mensajes, pedidos o llamadas. Hora de Colombia.' : 'Con él mostramos "Abierto ahora" o "Cerrado · abre a las…" a los visitantes. Hora de Colombia.'}</p>
        <Controller control={control} name="weeklyHours" render={({ field }) => <EditorHorario value={field.value} onChange={field.onChange} />} />
        {e.weeklyHours && <p className="field-error mt-2">Revisa el horario: {e.weeklyHours.message ?? 'hay una franja con apertura y cierre iguales o más de tres franjas en un día'}</p>}
      </fieldset>
      {!enLinea && <fieldset className="sm:col-span-2">
        <legend className="text-base font-semibold text-selva-900">Ubicación en el mapa (opcional)</legend>
        <p className="mb-3 text-sm text-pizarra">Los viajeros verán tu negocio en el mapa del municipio y podrán pedir cómo llegar.</p>
        <Controller control={control} name="location" render={({ field }) => <SelectorUbicacion value={field.value} onChange={field.onChange} municipio={municipio} />} />
        {e.location && <p className="field-error mt-2">La ubicación debe quedar dentro de Colombia.</p>}
      </fieldset>}
      {!editing && (
        <>
          <label className="flex items-start gap-3 text-sm sm:col-span-2">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-naranja-600" {...register('acceptTerms')} />
            <span>
              Acepto la suscripción mensual: el negocio se publica cuando se pague la primera cuota y se desactiva si una cuota queda sin pagar después de 5 días de gracia.{' '}
              <Link href="/para-negocios" target="_blank" className="font-medium text-naranja-700 underline">Ver planes y reglas</Link>
            </span>
          </label>
          {e.acceptTerms && <p className="field-error sm:col-span-2">{e.acceptTerms.message}</p>}
        </>
      )}
      {error && <div className="sm:col-span-2"><FormAlert>{error}</FormAlert></div>}
      {ok && <div className="sm:col-span-2"><FormAlert kind="success">Cambios guardados.</FormAlert></div>}
      <div className="sm:col-span-2">
        <button type="submit" className="btn-primary" disabled={formState.isSubmitting}>
          {formState.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {editing ? 'Guardar cambios' : 'Enviar a revisión'}
        </button>
      </div>
    </form>
  );
}

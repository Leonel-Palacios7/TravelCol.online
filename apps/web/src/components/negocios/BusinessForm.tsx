'use client';

import Link from 'next/link';
import { useTr } from '@/lib/i18n/cliente';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Globe, Layers, Loader2, Store } from 'lucide-react';
import { BILLING_TERMS, ONLINE_COVERAGE, ONLINE_COVERAGE_LABELS, businessCreateSchema, businessUpdateSchema, MAX_BILLING_MONTHS, WELCOME_BONUS_MONTHS, annualBonusMonths, type BusinessCreateInput } from '@travelcol/contracts';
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
  /** Código de un negocio que lo invitó (viene del enlace ?ref=). */
  initialReferral?: string;
}

const opcional = (v: string) => (v === '' ? undefined : v);

export function BusinessForm({ categories, destinations, plans, business, initialPlanSlug, initialMonths = 1, initialOnline = false, initialReferral }: Props) {
  const tr = useTr();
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
          name: business.name, categoryId: business.categoryId, destinationId: business.destinationId, planId: business.planId,
          description: business.description, address: business.address, neighborhood: business.neighborhood ?? '',
          phone: business.phone, whatsapp: business.whatsapp ?? '', openingHours: business.openingHours ?? '', website: business.website ?? '',
          weeklyHours: business.weeklyHours, location: business.location,
          rntNumber: business.rntNumber ?? '', billingMonths: business.billingMonths ?? 1,
          isOnline: business.isOnline ?? false, isHybrid: business.isHybrid ?? false, onlineCoverage: business.onlineCoverage ?? undefined,
        }
      : { categoryId: categories[0]?.id, destinationId: destinations[0]?.id, planId: initialPlan?.id, billingMonths: initialMonths, isOnline: initialOnline, onlineCoverage: initialOnline ? 'NACIONAL' : undefined, referralCode: initialReferral },
  });
  const e = formState.errors;
  const destinoId = useWatch({ control, name: 'destinationId' });
  const municipio = destinations.find((d) => d.id === destinoId)?.slug;
  const categoriaId = useWatch({ control, name: 'categoryId' });
  const esHospedaje = !!categories.find((c) => c.id === categoriaId)?.supportsLodging;
  const planId = useWatch({ control, name: 'planId' });
  const meses = Number(useWatch({ control, name: 'billingMonths' })) || 1;
  const plan = plans.find((p) => p.id === planId);
  const isOnline = !!useWatch({ control, name: 'isOnline' });
  const isHybrid = !!useWatch({ control, name: 'isHybrid' });
  const hibrido = isOnline && isHybrid;
  /** Solo tienda en línea, sin local. Con «ambos» se piden los datos de los dos. */
  const enLinea = isOnline && !hibrido;
  const planHibrido = plans.find((p) => p.hybridEnabled);
  const modo = hibrido ? 'ambos' : isOnline ? 'linea' : 'local';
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
        <legend className="mb-2 text-sm font-semibold text-selva-900">{tr("¿Cómo atiendes a tus clientes?", "How do you serve your customers?")}</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { valor: 'local', Icono: Store, titulo: tr("Tengo local o atiendo en el municipio", "I have a shop or serve in the town"), texto: tr("Dirección, horario y ubicación en el mapa.", "Address, hours and location on the map.") },
            { valor: 'linea', Icono: Globe, titulo: tr("Vendo por internet con mi dominio", "I sell online with my own domain"), texto: tr("Tienda en línea propia (https://tudominio.com), con envíos o servicio a distancia.", "Your own online store (https://yourdomain.com), with shipping or remote service.") },
            ...(planHibrido ? [{ valor: 'ambos', Icono: Layers, titulo: tr("Las dos: local y tienda en línea", "Both: shop and online store"), texto: tr("Con el plan Premium tienes tu negocio físico y tu negocio digital en una sola ficha.", "With the Premium plan you get your physical and online business in one listing.") }] : []),
          ].map((o) => (
            <button key={o.valor} type="button" aria-pressed={modo === o.valor} data-testid={`modo-${o.valor}`}
              onClick={() => {
                setValue('isOnline', o.valor !== 'local', { shouldDirty: true });
                setValue('isHybrid', o.valor === 'ambos', { shouldDirty: true });
                if (o.valor === 'ambos' && planHibrido) setValue('planId', planHibrido.id, { shouldDirty: true });
              }}
              className={`flex items-start gap-3 rounded-2xl p-4 text-left ring-1 transition ${modo === o.valor ? 'bg-naranja-50 ring-2 ring-naranja-500' : 'bg-white ring-selva-900/10 hover:ring-naranja-300'}`}>
              <o.Icono className="mt-0.5 h-5 w-5 shrink-0 text-naranja-700" aria-hidden />
              <span className="min-w-0 [overflow-wrap:anywhere]"><span className="block font-semibold text-selva-900">{o.titulo}</span><span className="text-sm text-pizarra">{o.texto}</span></span>
            </button>
          ))}
        </div>
        {hibrido && planHibrido && planId !== planHibrido.id && (
          <p className="field-error" role="alert">{tr('Tener local y tienda en línea en la misma ficha es parte del plan Premium. Elige Premium o una sola opción.', 'Having a shop and an online store in one listing is part of the Premium plan. Choose Premium or a single option.')}</p>
        )}
      </fieldset>
      <Field id="name" label={tr("Nombre del negocio", "Business name")} error={e.name?.message}>
        <input id="name" className="input" autoComplete="organization" {...register('name')} />
      </Field>
      <Field id="categoryId" label={tr("Categoría", "Category")} error={e.categoryId?.message}>
        <select id="categoryId" className="input" {...register('categoryId')}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field id="destinationId" label={enLinea ? 'Municipio de origen' : 'Municipio'} error={e.destinationId?.message} hint={enLinea ? 'Donde está registrado o produce tu negocio.' : undefined}>
        <select id="destinationId" className="input" {...register('destinationId')}>
          {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </Field>
      <Field id="planId" label={tr("Plan", "Plan")} error={e.planId?.message} hint={editing ? tr('Si pasas de Gratis a un plan pago, te generamos la cuota y el plan nuevo se activa al pagarla. Entre planes pagos, aplica desde la cuota pendiente.', 'If you move from Free to a paid plan, we issue the invoice and the new plan starts once paid. Between paid plans, it applies from the pending invoice.') : undefined}>
        <select id="planId" className="input" {...register('planId')}>
          {plans.map((p) => <option key={p.id} value={p.id}>{p.priceCop === 0 ? tr(`${p.name} · sin costo`, `${p.nameEn ?? p.name} · no cost`) : `${tr(p.name, p.nameEn ?? p.name)} · ${formatCOP(p.priceCop)} ${tr("al mes", "per month")}`}</option>)}
        </select>
      </Field>
      {plan?.priceCop === 0 ? (
        <p className="rounded-2xl bg-selva-50 p-4 text-sm text-tinta ring-1 ring-selva-900/10 sm:col-span-2" data-testid="plan-gratis-aviso">
          {tr('Plan Gratis: sin cuotas ni tarjeta. Tu negocio se publica apenas lo aprobemos y puedes pasarte a Destacado o Premium cuando quieras.', 'Free plan: no invoices or card. Your business goes live as soon as we approve it, and you can move to Featured or Premium anytime.')}
        </p>
      ) : (
      <fieldset className="rounded-2xl bg-naranja-50/60 p-4 ring-1 ring-naranja-200 sm:col-span-2" data-testid="plazo-plan">
        <legend className="px-1 text-sm font-semibold text-selva-900">{tr("¿Por cuántos meses quieres pagar cada vez?", "How many months do you want to pay for each time?")}</legend>
        <Controller
          control={control}
          name="billingMonths"
          render={({ field }) => (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {BILLING_TERMS.map((m) => (
                <button key={m} type="button" onClick={() => field.onChange(m)} aria-pressed={Number(field.value) === m}
                  className={Number(field.value) === m ? 'chip chip-activo' : 'chip'}>
                  {m === 1 ? tr('1 mes', '1 month') : tr(`${m} meses`, `${m} months`)}
                </button>
              ))}
              <label className="flex items-center gap-2 text-sm text-pizarra">
                {tr("u otra cantidad:", "or another amount:")}
                <input type="number" min={1} max={MAX_BILLING_MONTHS} className="input w-24" aria-label={tr("Número de meses", "Number of months")}
                  value={(field.value as number | string | undefined) ?? 1} onChange={(ev) => field.onChange(ev.target.value === '' ? '' : Number(ev.target.value))} />
              </label>
            </div>
          )}
        />
        {e.billingMonths && <p className="field-error">{e.billingMonths.message}</p>}
        {plan && (
          <p className="mt-3 text-sm text-tinta" aria-live="polite">
            {tr("Pagas", "You pay")} <strong>{formatCOP(plan.priceCop * meses)}</strong> {tr('por', 'for')} {meses === 1 ? tr('1 mes', '1 month') : tr(`${meses} meses`, `${meses} months`)} ({formatCOP(plan.priceCop)} × {meses}{tr(", sin cargos ocultos).", ", with no hidden charges).")}
            {annualBonusMonths(meses) > 0 && <> <span className="font-semibold text-selva-800" data-testid="bono-anual-form">{tr(`Por pagar ${meses} meses te sumamos ${annualBonusMonths(meses)} mes más.`, `For paying ${meses} months we add ${annualBonusMonths(meses)} more month.`)}</span></>}
            {!editing && <> <span className="font-semibold text-naranja-800">{tr("Y por ser nuevo te regalamos", "And as a new business we give you")} {WELCOME_BONUS_MONTHS} {tr("mes adicional.", "extra month.")}</span></>}
            {editing && <span className="block text-xs text-pizarra">{tr("Si tienes una cuota pendiente sin pagar, se recalcula con el nuevo plazo.", "If you have an unpaid invoice, it is recalculated with the new term.")}</span>}
          </p>
        )}
      </fieldset>
      )}
      {esHospedaje && (
        <div className="sm:col-span-2">
          <Field id="rntNumber" label={tr("Número de RNT (Registro Nacional de Turismo)", "RNT number (National Tourism Registry)")} error={e.rntNumber?.message}
            hint={tr("Obligatorio para hoteles y hospedajes (Ley 2068 de 2020, art. 38). Lo verificamos en el RUES antes de publicar.", "Required for hotels and lodgings (Law 2068 of 2020, art. 38). We check it in RUES before publishing.")}>
            <input id="rntNumber" className="input" inputMode="numeric" placeholder={tr("Ej.: 12345", "E.g.: 12345")} required aria-required="true" {...register('rntNumber', { setValueAs: opcional })} />
          </Field>
        </div>
      )}
      {isOnline && (
        <>
          <Field id="website" label={tr("Dirección de tu tienda en línea", "Your online store address")} error={e.website?.message} hint={tr("Con tu propio dominio, por ejemplo https://mitienda.com. Luego te pediremos demostrar que es tuyo.", "With your own domain, for example https://mystore.com. We’ll then ask you to prove it is yours.")}>
            <input id="website" className="input" inputMode="url" placeholder="https://mitienda.com" required aria-required="true" {...register('website', { setValueAs: opcional })} />
          </Field>
          <Field id="onlineCoverage" label={tr("¿Hasta dónde vendes o atiendes?", "How far do you sell or serve?")} error={e.onlineCoverage?.message}>
            <select id="onlineCoverage" className="input" {...register('onlineCoverage')}>
              {ONLINE_COVERAGE.map((c) => <option key={c} value={c}>{ONLINE_COVERAGE_LABELS[c]}</option>)}
            </select>
          </Field>
        </>
      )}
      {!enLinea && (
        <>
          <Field id="address" label={tr("Dirección", "Address")} error={e.address?.message}>
            <input id="address" className="input" autoComplete="street-address" placeholder="Calle 5 # 4-20" {...register('address', { setValueAs: opcional })} />
          </Field>
          <Field id="neighborhood" label={tr("Barrio o vereda (opcional)", "Neighborhood or rural area (optional)")} error={e.neighborhood?.message}>
            <input id="neighborhood" className="input" {...register('neighborhood', { setValueAs: opcional })} />
          </Field>
        </>
      )}
      <Field id="phone" label={tr("Teléfono o celular", "Phone or mobile")} error={e.phone?.message}>
        <input id="phone" className="input" inputMode="tel" autoComplete="tel" {...register('phone')} />
      </Field>
      <Field id="whatsapp" label={tr("WhatsApp (opcional)", "WhatsApp (optional)")} error={e.whatsapp?.message}>
        <input id="whatsapp" className="input" inputMode="tel" {...register('whatsapp', { setValueAs: opcional })} />
      </Field>
      <Field id="openingHours" label={tr("Horario en texto (opcional)", "Hours as text (optional)")} error={e.openingHours?.message} hint={tr("Resumen corto, ej.: Lunes a sábado 7 a. m. a 8 p. m. El detalle va abajo.", "Short summary, e.g.: Monday to Saturday 7 a.m. to 8 p.m. Details go below.")}>
        <input id="openingHours" className="input" {...register('openingHours', { setValueAs: opcional })} />
      </Field>
      {!isOnline && (
        <Field id="website" label={tr("Sitio web o red social (opcional)", "Website or social media (optional)")} error={e.website?.message} hint={tr("Debe empezar por https://", "Must start with https://")}>
          <input id="website" className="input" inputMode="url" placeholder="https://" {...register('website', { setValueAs: opcional })} />
        </Field>
      )}
      <div className="sm:col-span-2">
        <Field id="description" label={tr("Describe tu negocio", "Describe your business")} error={e.description?.message} hint={tr("Qué vendes o qué servicios ofreces, domicilios, medios de pago. Mínimo 30 caracteres.", "What you sell or which services you offer, delivery, payment methods. At least 30 characters.")}>
          <textarea id="description" rows={5} className="input" {...register('description')} />
        </Field>
      </div>
      <fieldset className="sm:col-span-2">
        <legend className="text-base font-semibold text-selva-900">{enLinea ? 'Horario de atención (opcional)' : tr("Horario por día", "Hours by day")}</legend>
        <p className="mb-3 text-sm text-pizarra">{enLinea ? 'Cuándo respondes mensajes, pedidos o llamadas. Hora de Colombia.' : tr("Con él mostramos \"Abierto ahora\" o \"Cerrado · abre a las…\" a los visitantes. Hora de Colombia.", "We use it to show visitors \"Open now\" or \"Closed · opens at…\". Colombia time.")}</p>
        <Controller control={control} name="weeklyHours" render={({ field }) => <EditorHorario value={field.value} onChange={field.onChange} />} />
        {e.weeklyHours && <p className="field-error mt-2">{tr("Revisa el horario:", "Check the hours:")} {e.weeklyHours.message ?? 'hay una franja con apertura y cierre iguales o más de tres franjas en un día'}</p>}
      </fieldset>
      {!enLinea && <fieldset className="sm:col-span-2">
        <legend className="text-base font-semibold text-selva-900">{tr("Ubicación en el mapa (opcional)", "Location on the map (optional)")}</legend>
        <p className="mb-3 text-sm text-pizarra">{tr("Los viajeros verán tu negocio en el mapa del municipio y podrán pedir cómo llegar.", "Travelers will see your business on the town map and can get directions.")}</p>
        <Controller control={control} name="location" render={({ field }) => <SelectorUbicacion value={field.value} onChange={field.onChange} municipio={municipio} />} />
        {e.location && <p className="field-error mt-2">{tr("La ubicación debe quedar dentro de Colombia.", "The location must be inside Colombia.")}</p>}
      </fieldset>}
      {!editing && (
        <>
          <Field id="referralCode" label={tr("Código de referido (opcional)", "Referral code (optional)")} error={e.referralCode?.message}
            hint={tr("Si otro negocio de TravelCol te invitó, escribe su código: cuando pagues tu plan, él gana un mes de regalo.", "If another TravelCol business invited you, enter its code: when you pay for a plan, they earn a free month.")}>
            <input {...register('referralCode')} className="input uppercase" maxLength={10} autoComplete="off" placeholder="ABCD2345" />
          </Field>
          <label className="flex items-start gap-3 text-sm sm:col-span-2">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-naranja-600" {...register('acceptTerms')} />
            <span>
              {tr("Acepto la suscripción mensual: el negocio se publica cuando se pague la primera cuota y se desactiva si una cuota queda sin pagar después de 5 días de gracia.", "I accept the monthly subscription: the business is published once the first invoice is paid and is deactivated if an invoice remains unpaid after 5 grace days.")}{' '}
              <Link href="/para-negocios" target="_blank" className="font-medium text-naranja-700 underline">{tr("Ver planes y reglas", "See plans and rules")}</Link>
            </span>
          </label>
          {e.acceptTerms && <p className="field-error sm:col-span-2">{e.acceptTerms.message}</p>}
        </>
      )}
      {error && <div className="sm:col-span-2"><FormAlert>{error}</FormAlert></div>}
      {ok && <div className="sm:col-span-2"><FormAlert kind="success">{tr("Cambios guardados.", "Changes saved.")}</FormAlert></div>}
      <div className="sm:col-span-2">
        <button type="submit" className="btn-primary" disabled={formState.isSubmitting}>
          {formState.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {editing ? 'Guardar cambios' : tr("Enviar a revisión", "Send for review")}
        </button>
      </div>
    </form>
  );
}

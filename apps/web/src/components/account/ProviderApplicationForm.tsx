'use client';

import Link from 'next/link';
import { useTr } from '@/lib/i18n/cliente';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { providerApplicationSchema, type ProviderApplicationInput } from '@travelcol/contracts';
import { api } from '@/lib/api-client';
import { Field, FormAlert } from '@/components/forms/Field';

export function ProviderApplicationForm({ destinations }: { destinations: Array<{ slug: string; name: string }> }) {
  const tr = useTr();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<ProviderApplicationInput>({
    resolver: zodResolver(providerApplicationSchema),
    defaultValues: { destinationSlug: destinations[0]?.slug },
  });
  const e = formState.errors;
  return (
    <form
      noValidate
      className="card grid gap-4 p-6 sm:grid-cols-2"
      onSubmit={handleSubmit(async (v) => {
        setError(null);
        try {
          await api('/provider-applications', { body: { ...v, rntNumber: v.rntNumber || undefined } });
          router.refresh();
        } catch (err) {
          setError((err as Error).message);
        }
      })}
    >
      <Field id="businessName" label={tr("Nombre comercial", "Trade name")} error={e.businessName?.message}>
        <input id="businessName" className="input" {...register('businessName')} />
      </Field>
      <Field id="legalName" label={tr("Razón social o nombre del titular", "Legal name or owner’s name")} error={e.legalName?.message}>
        <input id="legalName" className="input" {...register('legalName')} />
      </Field>
      <Field id="taxId" label={tr("NIT o cédula", "Tax ID (NIT) or national ID")} error={e.taxId?.message} hint={tr("Sin puntos. Ej.: 900123456-7", "No dots. E.g.: 900123456-7")}>
        <input id="taxId" className="input" {...register('taxId')} />
      </Field>
      <Field id="rntNumber" label={tr("Número de RNT", "RNT number")} error={e.rntNumber?.message} hint={tr("Registro Nacional de Turismo. Lo verificaremos antes de publicar.", "National Tourism Registry. We’ll verify it before publishing.")}>
        <input id="rntNumber" className="input" inputMode="numeric" {...register('rntNumber', { setValueAs: (v: string) => v || undefined })} />
      </Field>
      <Field id="contactPhone" label={tr("Celular de contacto", "Contact mobile")} error={e.contactPhone?.message}>
        <input id="contactPhone" className="input" inputMode="tel" {...register('contactPhone')} />
      </Field>
      <Field id="destinationSlug" label={tr("Destino donde operas", "Destination where you operate")} error={e.destinationSlug?.message}>
        <select id="destinationSlug" className="input" {...register('destinationSlug')}>
          {destinations.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
        </select>
      </Field>
      <div className="sm:col-span-2">
        <Field id="description" label={tr("Cuéntanos sobre tu operación", "Tell us about your operation")} error={e.description?.message} hint={tr("Experiencias que ofreces, experiencia del equipo, seguros y permisos.", "Experiences you offer, team experience, insurance and permits.")}>
          <textarea id="description" rows={5} className="input" {...register('description')} />
        </Field>
      </div>
      <label className="flex items-start gap-3 text-sm sm:col-span-2">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-selva-700" {...register('acceptProviderTerms')} />
        <span>
          {tr("Acepto las", "I accept the")} <Link href="/legal/proveedores" target="_blank" className="font-medium text-tierra-600 underline">{tr("condiciones para proveedores", "provider terms")}</Link>{tr(", incluida la comisión de la plataforma y la obligación de mantener vigente el RNT.", ", including the platform commission and the obligation to keep the RNT valid.")}
        </span>
      </label>
      {e.acceptProviderTerms && <p className="field-error sm:col-span-2">{e.acceptProviderTerms.message}</p>}
      {error && <div className="sm:col-span-2"><FormAlert>{error}</FormAlert></div>}
      <div className="sm:col-span-2">
        <button type="submit" className="btn-primary" disabled={formState.isSubmitting}>
          {formState.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{tr("Enviar solicitud", "Send application")}
        </button>
      </div>
    </form>
  );
}

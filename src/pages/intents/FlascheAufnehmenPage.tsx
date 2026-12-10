/**
 * Flasche aufnehmen — 4-Schritt-Wizard.
 * Steps: 1) Brennerei wählen → 2) Bezeichnung & Eckdaten → 3) Kauf & Lagerort → 4) Prüfen & anlegen.
 * Reads: brennereien. Writes: flaschen (Füllstand fest auf „Ungeöffnet“).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText } from '@/lib/journey';
import { useFlascheAufnehmenFlow } from '@/lib/journey/flows/FlascheAufnehmen';
import { optionsOf } from '@/lib/journey';
import { tx } from '@/i18n';

export default function FlascheAufnehmenPage() {
  const [step, setStep] = useState(1);
  const flow = useFlascheAufnehmenFlow({
    steps: {
      brennerei: 1,
      bezeichnung: 2, whisky_typ: 2, alter_jahre: 2, jahrgang: 2, alkoholgehalt: 2, flaschengroesse: 2, fassart: 2, abfueller: 2,
      kaufdatum: 3, kaufpreis: 3, kaufort: 3, lagerort: 3, anzahl: 3, bemerkungen: 3,
    },
    items: {
      brennerei: r => ({
        id: r.id,
        title: fieldText(r, 'name'),
        subtitle: [fieldText(r, 'region'), fieldText(r, 'land')].filter(Boolean).join(', '),
      }),
    },
  });

  const ungeoeffnet = optionsOf('flaschen', 'fuellstand').find(o => o.key === 'ungeoeffnet')?.label ?? '';

  return (
    <IntentWizardShell
      title={tx('Flasche aufnehmen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Neue Flasche mit Brennerei, Kaufdaten und Lagerort in die Sammlung aufnehmen.'),
        needs: [tx('Name der Brennerei'), tx('Bezeichnung der Flasche'), tx('Kaufdaten (optional)')],
      }}
    >
      <WizardStep label={tx('Brennerei')} description={tx('Aus welcher Brennerei stammt die Flasche?')}>
        <EntitySelectStep
          {...flow.picks.brennerei.select}
          {...flow.pick('brennerei')}
          searchPlaceholder={tx('Name, Land oder Region …')}
        />
      </WizardStep>

      <WizardStep label={tx('Flasche')} description={tx('Wie heißt die Flasche und was macht sie aus?')}>
        <div className="space-y-4">
          <Bound form={flow.forms.flaschen} name="bezeichnung" />
          <Bound form={flow.forms.flaschen} name="whisky_typ" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Bound form={flow.forms.flaschen} name="alter_jahre" />
            <Bound form={flow.forms.flaschen} name="jahrgang" />
            <Bound form={flow.forms.flaschen} name="alkoholgehalt" />
            <Bound form={flow.forms.flaschen} name="flaschengroesse" />
            <Bound form={flow.forms.flaschen} name="fassart" />
            <Bound form={flow.forms.flaschen} name="abfueller" />
          </div>
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Kauf & Lagerort')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Kauf & Lager')} description={tx('Wann, wo und für wie viel gekauft — und wo steht die Flasche?')}>
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Bound form={flow.forms.flaschen} name="kaufdatum" />
            <Bound form={flow.forms.flaschen} name="kaufpreis" />
            <Bound form={flow.forms.flaschen} name="kaufort" />
            <Bound form={flow.forms.flaschen} name="lagerort" />
            <Bound form={flow.forms.flaschen} name="anzahl" />
          </div>
          <Bound form={flow.forms.flaschen} name="bemerkungen" rows={3} />
          <StepNav
            onBack={() => setStep(2)}
            onNext={() => flow.validateStep(3)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')} description={tx('Alles richtig? Dann nimm die Flasche auf.')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'fuellstand', label: tx('Füllstand'), value: ungeoeffnet }]}
            whatHappensNext={tx('Die Flasche erscheint sofort in deiner Sammlung und ist als ungeöffnet markiert.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Verkostung erfassen'), href: '#/intents/verkostung-erfassen' },
            { label: tx('Flasche öffnen oder leeren'), href: '#/intents/fuellstand-aendern' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
          whatHappensNext={tx('Du kannst die Flasche jetzt verkosten oder ihren Füllstand ändern.')}
        />
      )}
    </IntentWizardShell>
  );
}

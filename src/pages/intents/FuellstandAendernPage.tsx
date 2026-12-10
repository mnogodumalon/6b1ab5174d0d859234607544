/**
 * Füllstand ändern — 3-Schritt-Wizard: Flasche öffnen oder leeren.
 * Steps: 1) Flasche aus den nicht leeren Flaschen wählen → 2) Neuen Füllstand wählen → 3) Prüfen & bestätigen.
 * Reads: flaschen (bezeichnung, brennerei, fuellstand, lagerort). Writes: flaschen (fuellstand, update).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldLookup } from '@/lib/journey';
import { useFuellstandAendernFlow } from '@/lib/journey/flows/FuellstandAendern';
import { tx } from '@/i18n';

export default function FuellstandAendernPage() {
  const [step, setStep] = useState(1);
  const flow = useFuellstandAendernFlow({
    steps: { flaschen: 1, fuellstand: 2 },
    items: {
      flaschen: (r, ctx) => {
        const lagerort = fieldText(r, 'lagerort');
        const brennerei = ctx.ref('brennerei');
        return {
          id: r.id,
          title: fieldText(r, 'bezeichnung'),
          subtitle: [brennerei, lagerort].filter(Boolean).join(' · ') || undefined,
          status: fieldLookup(r, 'fuellstand') ?? undefined,
        };
      },
    },
  });

  return (
    <IntentWizardShell
      title={tx('Flasche öffnen oder leeren')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Setze den Füllstand einer Flasche auf angebrochen oder leer.'),
        needs: [tx('Die Flasche, die du geöffnet oder geleert hast')],
      }}
    >
      <WizardStep label={tx('Flasche')} description={tx('Welche Flasche hast du geöffnet oder geleert?')}>
        <EntitySelectStep
          {...flow.picks.flaschen.select}
          {...flow.pick('flaschen')}
          searchPlaceholder={tx('Bezeichnung oder Lagerort …')}
          emptyText={tx('Es gibt keine Flasche, die nicht schon leer ist.')}
        />
      </WizardStep>
      <WizardStep
        label={tx('Füllstand')}
        description={tx('Wie voll ist die Flasche jetzt?')}
        needs={['flaschen']}
      >
        <div className="space-y-4">
          <Bound form={flow.forms.flaschen} name="fuellstand" />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>
      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            variants={flow.actions}
            whatHappensNext={tx('Der neue Füllstand steht sofort in deiner Flaschenliste.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          next={[
            { label: tx('Verkostung erfassen'), href: '#/intents/verkostung-erfassen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}

/**
 * Verkostung erfassen — 4-Schritt-Wizard + Prüfen.
 * Steps: 1) Flasche wählen → 2) Farbe → 3) Nase, Gaumen, Abgang → 4) Bewertung & Notizen → Prüfen & anlegen.
 * Reads: flaschen. Writes: verkostungen (create), flaschen (fuellstand = angebrochen).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldLookup, todayIso } from '@/lib/journey';
import { useVerkostungErfassenFlow } from '@/lib/journey/flows/VerkostungErfassen';
import { tx } from '@/i18n';

export default function VerkostungErfassenPage() {
  const [step, setStep] = useState(1);
  const flow = useVerkostungErfassenFlow({
    steps: { flasche: 1, flaschen: 1, farbe: 2, nase: 3, gaumen: 3, abgang: 3, bewertung: 4, notizen: 4 },
    items: {
      flasche: r => ({ id: r.id, title: fieldText(r, 'bezeichnung'), subtitle: fieldLookup(r, 'fuellstand')?.label }),
      flaschen: r => ({ id: r.id, title: fieldText(r, 'bezeichnung'), subtitle: fieldLookup(r, 'fuellstand')?.label }),
    },
  });

  const verk = flow.forms.verkostungen;
  const flaschePick = flow.pick('flasche');
  const targetPick = flow.pick('flaschen');
  const today = todayIso();

  return (
    <IntentWizardShell
      title={tx('Verkostung erfassen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Halte Nase, Gaumen, Abgang und Bewertung zu einer Flasche fest.'),
        needs: [tx('Eine nicht leere Flasche'), tx('Deine Eindrücke')],
      }}
    >
      <WizardStep label={tx('Flasche')} description={tx('Welche Flasche verkostest du?')}>
        <EntitySelectStep
          {...flow.picks.flasche.select}
          {...flaschePick}
          onSelect={id => {
            flaschePick.onSelect(id);
            targetPick.onSelect(id);
          }}
          searchPlaceholder={tx('Bezeichnung suchen …')}
        />
      </WizardStep>

      <WizardStep label={tx('Farbe')} description={tx('Wie sieht der Whisky im Glas aus?')} needs={['flasche']}>
        <div className="space-y-4">
          <Bound form={verk} name="farbe" hint={tx('z. B. Bernstein, Goldgelb, Mahagoni')} />
          <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Nase & Gaumen')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Aromen')} description={tx('Beschreibe Nase, Gaumen und Abgang.')} needs={['flasche']}>
        <div className="space-y-4">
          <Bound form={verk} name="nase" rows={3} />
          <Bound form={verk} name="gaumen" rows={3} />
          <Bound form={verk} name="abgang" rows={3} />
          <StepNav onBack={() => setStep(2)} onNext={() => flow.validateStep(3)} nextStepLabel={tx('Bewertung')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Bewertung')} description={tx('Vergib Punkte von 0 bis 100 und halte Notizen fest.')} needs={['flasche']}>
        <div className="space-y-4">
          <Bound form={verk} name="bewertung" hint={tx('0 bis 100 Punkte')} />
          <Bound form={verk} name="notizen" rows={4} />
          <StepNav onBack={() => setStep(3)} onNext={() => flow.validateStep(4)} nextStepLabel={tx('Prüfen')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'verkostungsdatum', label: tx('Verkostungsdatum'), value: format(parseISO(today), 'dd.MM.yyyy') }]}
            whatHappensNext={tx('Die Verkostung wird gespeichert und die Flasche gilt danach als angebrochen.')}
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
            { label: tx('Flasche aufnehmen'), href: '#/intents/flasche-aufnehmen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}

import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { applyStoryDurations, savePublication, setStoryCommit, setStorySeconds, type CollabBundle } from '@/data/collaborations';
import { effectiveSeconds, storyStats } from '@/domain/collaboration';
import { formatDay, todayISO } from '@/domain/dates';
import { formatDuration, formatTime } from '@/domain/format';
import {
  commitFromInputs,
  complementAddedMessage,
  complementStory,
  parseSeconds,
  rebalance,
  sequences,
  storyAdvice,
  totalSequences,
} from '@/domain/stories';
import type { Publication } from '@/domain/types';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

import { Button } from './Button';
import { MoneyFigure } from './PayBar';
import { Pill } from './Pill';
import { Panel } from './Screen';
import { Text } from './Text';

/**
 * Bloc « Temps de story » et tableau « Détail de chaque story » de l'onglet Planning (§ 4.6).
 * Rien n'est affiché si la collaboration n'a pas de story.
 */
export function StoryPanels({ c, color }: { c: CollabBundle; color: string }) {
  const stories = c.publications.filter((p) => p.type === 'story');
  if (!stories.length) return null;
  return (
    <>
      <StoryTime c={c} color={color} stories={stories} />
      <StoryDetail c={c} stories={stories} />
    </>
  );
}

function PanelTitle({ title, sub }: { title: string; sub: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Text variant="h2">{title}</Text>
      <Text variant="small" tone="muted">
        {sub}
      </Text>
    </View>
  );
}

function StoryTime({ c, color, stories }: { c: CollabBundle; color: string; stories: Publication[] }) {
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const s = storyStats(c.storyCommitSeconds, c.publications);
  const advice = storyAdvice(s);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const saveCommit = (minutes: string, seconds: string) => {
    const v = commitFromInputs(minutes, seconds);
    if (v !== c.storyCommitSeconds) setStoryCommit(user!.uid, c.id, v);
  };

  const run = async (action: NonNullable<typeof advice.action>) => {
    setBusy(true);
    try {
      if (action.kind === 'rebalance') {
        await applyStoryDurations(user!.uid, c.id, rebalance(c.storyCommitSeconds, c.publications));
        setDone('Temps restant réparti entre les stories à publier');
      } else {
        const fields = complementStory(c, action.seconds, todayISO());
        await savePublication(user!.uid, c, null, fields);
        setDone(complementAddedMessage(action.seconds, fields.scheduledDate));
      }
    } catch {
      setDone("La modification n'a pas pu être enregistrée. Réessaie.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel>
      <PanelTitle title="Temps de story" sub={`Durée totale prévue dans le contrat avec ${c.brand}`} />
      <CommitInputs seconds={c.storyCommitSeconds} onSave={saveCommit} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <MoneyFigure label="Engagé" value={s.commit ? formatDuration(s.commit) : 'Non indiqué'} />
        <MoneyFigure label="Déjà publié" value={formatDuration(s.published)} tone="ok" />
        <MoneyFigure label="Reste à publier" value={s.commit ? formatDuration(s.remaining) : 'Non indiqué'} />
      </View>
      <View
        accessibilityRole="image"
        accessibilityLabel={`${formatDuration(s.published)} publiées sur ${formatDuration(s.commit)} engagées`}
        style={{ flexDirection: 'row', gap: 3, height: 12 }}>
        {stories.map((it) => (
          <View
            key={it.id}
            style={{
              flexGrow: Math.max(1, effectiveSeconds(it)),
              flexBasis: 0,
              minWidth: 4,
              borderRadius: 3,
              backgroundColor: it.done ? color : colors.lineStrong,
            }}
          />
        ))}
        {s.gap > 0 ? (
          <View
            style={{ flexGrow: s.gap, flexBasis: 0, minWidth: 4, borderRadius: 3, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.bad }}
          />
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <Text variant="small" tone="muted" style={{ flexShrink: 1, flexBasis: 240, flexGrow: 1 }}>
          {advice.message}
        </Text>
        {advice.action ? (
          <Button
            variant="quiet"
            label={advice.action.kind === 'rebalance' ? 'Répartir le temps restant' : `Ajouter une story de ${formatDuration(advice.action.seconds)}`}
            onPress={() => run(advice.action!)}
            loading={busy}
            style={{ minHeight: 38 }}
          />
        ) : null}
      </View>
      {done ? (
        <Text tone="ok" accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodySemiBold }}>
          {done}
        </Text>
      ) : null}
    </Panel>
  );
}

function CommitInputs({ seconds, onSave }: { seconds: number; onSave: (minutes: string, seconds: string) => void }) {
  const [min, setMin] = useState(String(Math.floor(seconds / 60)));
  const [sec, setSec] = useState(String(seconds % 60));
  // Remet les champs à jour si le temps engagé change ailleurs (fiche, autre appareil).
  const [seen, setSeen] = useState(seconds);
  if (seconds !== seen) {
    setSeen(seconds);
    if (commitFromInputs(min, sec) !== seconds) {
      setMin(String(Math.floor(seconds / 60)));
      setSec(String(seconds % 60));
    }
  }
  const save = () => onSave(min, sec);
  return (
    <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
      <NumberBox label="Minutes engagées" value={min} onChangeText={setMin} onDone={save} width={150} />
      <NumberBox label="Secondes" value={sec} onChangeText={setSec} onDone={save} width={150} />
    </View>
  );
}

/** Petit champ numérique enregistré à la sortie du champ (pas à chaque touche). */
function NumberBox({
  label,
  value,
  onChangeText,
  onDone,
  width,
  placeholder,
  disabled,
  hideLabel,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  onDone: () => void;
  width: number;
  placeholder?: string;
  disabled?: boolean;
  hideLabel?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 6, width }}>
      {hideLabel ? null : <Text variant="label">{label}</Text>}
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={(v) => onChangeText(v.replace(/\D/g, ''))}
        onBlur={onDone}
        onSubmitEditing={onDone}
        keyboardType="number-pad"
        returnKeyType="done"
        editable={!disabled}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        style={{
          minHeight: 42,
          borderWidth: 1,
          borderRadius: radius.md,
          borderColor: colors.lineStrong,
          backgroundColor: disabled ? colors.tint : colors.surface,
          color: disabled ? colors.muted : colors.ink,
          paddingHorizontal: 10,
          fontFamily: fonts.body,
          fontSize: 15,
          textAlign: 'right',
          fontVariant: ['tabular-nums'],
        }}
      />
    </View>
  );
}

function StoryDetail({ c, stories }: { c: CollabBundle; stories: Publication[] }) {
  const { colors } = useAppTheme();
  const s = storyStats(c.storyCommitSeconds, c.publications);
  return (
    <Panel>
      <PanelTitle title="Détail de chaque story" sub="Remplis la durée réelle après publication" />
      <View>
        {stories.map((it, i) => (
          <View
            key={it.id}
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 12,
              paddingVertical: 10,
              borderTopWidth: i ? 1 : 0,
              borderTopColor: colors.line,
            }}>
            <View style={{ flexBasis: 200, flexGrow: 1, gap: 2 }}>
              <Text>
                <Text style={{ fontFamily: fonts.bodyBold }}>N° {i + 1}</Text>
                {'  '}
                {formatDay(it.scheduledDate)}, {formatTime(it.scheduledTime)}
              </Text>
              <Text variant="small" tone="muted">
                {it.phase}
              </Text>
            </View>
            <StoryDurations c={c} it={it} n={i + 1} />
            <View style={{ width: 92 }}>
              <Pill label={it.done ? 'Publiée' : 'À publier'} tone={it.done ? 'paid' : 'unpaid'} />
            </View>
          </View>
        ))}
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 16,
          paddingTop: 10,
          borderTopWidth: 1,
          borderTopColor: colors.lineStrong,
        }}>
        <Text style={{ fontFamily: fonts.bodySemiBold }}>Total</Text>
        <Text>Prévu : {formatDuration(s.planned)}</Text>
        <Text>Publié : {formatDuration(s.published)}</Text>
        <Text>{totalSequences(c.publications)} séquences de 15 s</Text>
      </View>
      <Text variant="small" tone="muted">
        La durée réelle se saisit une fois la story cochée comme publiée. Si tu la laisses vide, la durée prévue est comptée.
      </Text>
    </Panel>
  );
}

function StoryDurations({ c, it, n }: { c: CollabBundle; it: Publication; n: number }) {
  const { user } = useAuth();
  const [planned, setPlanned] = useState(String(it.plannedSeconds ?? 0));
  const [actual, setActual] = useState(it.actualSeconds == null ? '' : String(it.actualSeconds));
  // Remet les champs à jour quand la valeur change ailleurs (répartition, autre appareil).
  const [seen, setSeen] = useState({ p: it.plannedSeconds, a: it.actualSeconds });
  if (seen.p !== it.plannedSeconds || seen.a !== it.actualSeconds) {
    setSeen({ p: it.plannedSeconds, a: it.actualSeconds });
    if ((parseSeconds(planned) ?? 0) !== it.plannedSeconds) setPlanned(String(it.plannedSeconds ?? 0));
    if (parseSeconds(actual) !== it.actualSeconds) setActual(it.actualSeconds == null ? '' : String(it.actualSeconds));
  }

  const savePlanned = () => {
    const v = parseSeconds(planned) ?? 0;
    setPlanned(String(v));
    if (v !== it.plannedSeconds) setStorySeconds(user!.uid, c.id, it.id, 'plannedSeconds', v);
  };
  const saveActual = () => {
    const v = parseSeconds(actual);
    setActual(v == null ? '' : String(v));
    if (v !== it.actualSeconds) setStorySeconds(user!.uid, c.id, it.id, 'actualSeconds', v);
  };

  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
      <View style={{ gap: 2 }}>
        <Text variant="small" tone="muted">
          Prévue (s)
        </Text>
        <NumberBox hideLabel label={`Durée prévue de la story ${n}, en secondes`} value={planned} onChangeText={setPlanned} onDone={savePlanned} width={80} />
      </View>
      <View style={{ gap: 2 }}>
        <Text variant="small" tone="muted">
          Réelle (s)
        </Text>
        <NumberBox
          hideLabel
          label={`Durée réelle de la story ${n}, en secondes`}
          value={actual}
          onChangeText={setActual}
          onDone={saveActual}
          width={80}
          disabled={!it.done}
          placeholder={it.done ? String(it.plannedSeconds ?? 0) : ''}
        />
      </View>
      <View style={{ gap: 2, width: 64 }}>
        <Text variant="small" tone="muted">
          Séq. 15 s
        </Text>
        <Text style={{ minHeight: 42, textAlignVertical: 'center', lineHeight: 42, textAlign: 'right', fontVariant: ['tabular-nums'] }}>
          {sequences({ ...it, plannedSeconds: parseSeconds(planned) ?? 0, actualSeconds: parseSeconds(actual) })}
        </Text>
      </View>
    </View>
  );
}

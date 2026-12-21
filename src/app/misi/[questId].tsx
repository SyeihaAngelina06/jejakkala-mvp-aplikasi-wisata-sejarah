import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { Fragment, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MissionComplete } from '@/components/mission-complete';
import { Button, Notice, Txt } from '@/components/ui';
import { Colors, Fonts, MaxContentWidth, Radius, Spacing, Type } from '@/constants/theme';
import { useQuest, useUserProfile } from '@/hooks/use-firebase-data';
import { useAuth } from '@/lib/auth-context';
import {
  askNpc,
  CORRECT_NOTE,
  isGeminiConfigured,
  OPENING_PROMPT,
  WRONG_NOTE,
  type ChatTurn,
} from '@/lib/gemini';
import { completeQuest } from '@/lib/progress';
import { isCorrectAnswer } from '@/lib/riddle';
import type { Quest } from '@/lib/types';

const CHAPTER_ID = 'kotagede';

export default function MisiScreen() {
  const { questId } = useLocalSearchParams<{ questId: string }>();
  const { data: quest, loading, error } = useQuest(CHAPTER_ID, questId);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.prada} />
      </View>
    );
  }
  if (error || !quest) {
    return (
      <View style={[styles.center, { padding: Spacing.four }]}>
        <Notice tone="error">{error ?? 'Misi tidak ditemukan. Kembali ke peta lalu pilih titik lain.'}</Notice>
      </View>
    );
  }
  return <MissionChat quest={quest} />;
}

function MissionChat({ quest }: { quest: Quest }) {
  const router = useRouter();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { user } = useAuth();
  const { data: profile } = useUserProfile(user?.uid);
  const playerName = profile?.displayName || user?.displayName || 'Penjelajah';
  const alreadyCompleted = !!profile?.progress?.[CHAPTER_ID]?.[quest.id];

  // Sapaan pembuka + teka-teki langsung dari database, tanpa menunggu Gemini.
  // Giliran pembuka tetap ada di riwayat agar Gemini tahu konteksnya di balasan berikutnya.
  const [turns, setTurns] = useState<ChatTurn[]>(() => [
    { role: 'user', text: '', prompt: OPENING_PROMPT(playerName, quest.name), hidden: true },
    { role: 'model', text: `${quest.intro}\n\nNah, jawab teka-tekiku: ${quest.riddle.question}` },
  ]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  /**
   * Mode offline: NPC memakai cerita tersimpan untuk sisa misi.
   * offlineAt = posisi pesan (di antara pesan yang tampil) tempat mode offline mulai,
   * agar pemberitahuannya muncul tepat di titik peralihan. 0 jika kunci Gemini kosong.
   */
  const [offlineAt, setOfflineAt] = useState<number | null>(isGeminiConfigured ? null : 0);
  const offlineRef = useRef(!isGeminiConfigured);
  /** Kegagalan Gemini beruntun; dua kali berturut-turut = mode offline */
  const failStreak = useRef(0);
  const [showHint, setShowHint] = useState(false);
  const [solved, setSolved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [result, setResult] = useState<{ alreadyDone: boolean } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const wrongCount = useRef(0);

  // Detail teknis mode offline hanya untuk pengembang, tidak ditampilkan ke pemain
  useEffect(() => {
    if (!isGeminiConfigured) {
      console.log('[JejakKala] EXPO_PUBLIC_GEMINI_API_KEY kosong: NPC memakai intro, riddle, dan hint dari database.');
    }
  }, []);

  /**
   * Kirim riwayat ke Gemini. Jika gagal (setelah model cadangan juga dicoba), balasan ini
   * memakai teks cadangan. Setelah dua kegagalan beruntun, sisa misi langsung pakai cerita tersimpan.
   */
  async function talk(history: ChatTurn[], fallback: string) {
    setTurns(history);
    setThinking(true);
    let reply = fallback;
    if (!offlineRef.current) {
      try {
        reply = await askNpc(quest, playerName, history);
        failStreak.current = 0;
      } catch {
        // Detail galat (kode HTTP, pesan) sudah dicatat askNpc di console.log
        failStreak.current += 1;
        if (failStreak.current >= 2) {
          offlineRef.current = true;
          setOfflineAt(history.filter((t) => !t.hidden).length);
          console.log('[JejakKala] Dua kegagalan Gemini beruntun: sisa misi memakai cerita tersimpan.');
        }
      }
    }
    setTurns([...history, { role: 'model', text: reply }]);
    setThinking(false);
  }

  async function save() {
    if (!user) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await completeQuest(user.uid, CHAPTER_ID, quest);
      setResult(res);
      setModalOpen(true);
    } catch (e) {
      setSaveError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || thinking || solved) return;
    setInput('');

    // Jawaban diperiksa di aplikasi dengan kata kunci
    if (isCorrectAnswer(text, quest.riddle.keywords)) {
      setSolved(true);
      await talk(
        [...turns, { role: 'user', text, prompt: `${text}\n\n${CORRECT_NOTE}` }],
        `Tepat sekali! Jawabannya memang ${quest.riddle.answer}. Kau layak membawa pulang lencana ini.`,
      );
      await save();
    } else {
      wrongCount.current += 1;
      await talk(
        [...turns, { role: 'user', text, prompt: `${text}\n\n${WRONG_NOTE}` }],
        wrongCount.current === 1
          ? `Hmm, belum tepat. Petunjuk dariku: ${quest.riddle.hint}`
          : `Masih belum tepat. Coba ingat lagi: ${quest.riddle.hint}`,
      );
    }
  }

  const visibleTurns = turns.filter((t) => !t.hidden);

  return (
    <>
      <Stack.Screen options={{ title: quest.name }} />
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={headerHeight}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scroll}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled">
          <NpcHeader quest={quest} />

          {visibleTurns.map((turn, i) => (
            <Fragment key={i}>
              {offlineAt === i ? <OfflineNotice /> : null}
              <Bubble turn={turn} npcName={quest.npc.name} />
            </Fragment>
          ))}
          {offlineAt !== null && offlineAt >= visibleTurns.length ? <OfflineNotice /> : null}

          {thinking ? (
            <View style={styles.typing} accessibilityLiveRegion="polite">
              <ActivityIndicator size="small" color={Colors.prada} />
              <Txt variant="small">{quest.npc.name} sedang bercerita...</Txt>
            </View>
          ) : null}

          {saveError ? (
            <View style={{ gap: Spacing.two }}>
              <Notice tone="error">Progres belum tersimpan: {saveError}</Notice>
              <Button title="Simpan ulang progres" icon="rotate-right" variant="ghost" onPress={save} loading={saving} />
            </View>
          ) : null}

          {solved && result && !modalOpen ? (
            <Button title="Kembali ke peta" icon="map" onPress={() => router.back()} />
          ) : null}
        </ScrollView>

        {/* Teka-teki tetap terlihat di atas kolom jawaban */}
        <View style={[styles.dock, { paddingBottom: Math.max(insets.bottom, Spacing.three) }]}>
          <View style={styles.riddle}>
            <View style={styles.riddleHead}>
              <Txt variant="tiny" color={solved ? Colors.daun : Colors.prada}>
                {solved ? 'Teka-teki terjawab' : alreadyCompleted ? 'Teka-teki (sudah pernah dijawab)' : 'Teka-teki'}
              </Txt>
              {!solved && !showHint ? (
                <Pressable onPress={() => setShowHint(true)} accessibilityRole="button" hitSlop={8}>
                  <Txt variant="tiny" color={Colors.prada} style={{ textDecorationLine: 'underline' }}>
                    Minta petunjuk
                  </Txt>
                </Pressable>
              ) : null}
            </View>
            <Txt variant="small" color={Colors.gading}>
              {solved ? quest.riddle.answer : quest.riddle.question}
            </Txt>
            {showHint && !solved ? (
              <Txt variant="small" color={Colors.prada}>
                Petunjuk: {quest.riddle.hint}
              </Txt>
            ) : null}
          </View>

          <View style={styles.inputRow}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder={solved ? 'Misi selesai' : 'Tulis jawaban atau tanya NPC'}
              placeholderTextColor={Colors.pradaRedup}
              selectionColor={Colors.prada}
              editable={!solved}
              onSubmitEditing={send}
              returnKeyType="send"
              style={styles.input}
              accessibilityLabel="Jawaban untuk NPC"
            />
            <Pressable
              onPress={send}
              disabled={!input.trim() || thinking || solved}
              accessibilityRole="button"
              accessibilityLabel="Kirim"
              style={({ pressed }) => [
                styles.send,
                (!input.trim() || thinking || solved) && { opacity: 0.4 },
                pressed && { opacity: 0.8 },
              ]}>
              <FontAwesome6 name="paper-plane" size={18} color={Colors.malam} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <MissionComplete
        visible={modalOpen}
        badge={quest.badge}
        points={quest.points || 100}
        alreadyDone={!!result?.alreadyDone}
        onClose={() => setModalOpen(false)}
        onBackToMap={() => {
          setModalOpen(false);
          router.back();
        }}
        onOpenProfile={() => {
          setModalOpen(false);
          router.navigate('/profil');
        }}
      />
    </>
  );
}

function initials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

function NpcHeader({ quest }: { quest: Quest }) {
  return (
    <View style={styles.npc}>
      <View style={styles.portrait}>
        <Txt style={styles.portraitText}>{initials(quest.npc.name)}</Txt>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="heading">{quest.npc.name}</Txt>
        <Txt variant="small">{quest.npc.role}</Txt>
      </View>
    </View>
  );
}

/** Pemberitahuan singkat saat NPC beralih ke cerita tersimpan */
function OfflineNotice() {
  return (
    <View accessibilityLiveRegion="polite">
      <Notice>NPC bercerita dengan mode offline.</Notice>
    </View>
  );
}

function Bubble({ turn, npcName }: { turn: ChatTurn; npcName: string }) {
  const isNpc = turn.role === 'model';
  return (
    <View
      style={[styles.bubble, isNpc ? styles.npcBubble : styles.userBubble]}
      accessibilityLabel={`${isNpc ? npcName : 'Kamu'}: ${turn.text}`}>
      {isNpc ? (
        <Txt variant="tiny" color={Colors.prada}>
          {npcName}
        </Txt>
      ) : null}
      <Txt variant="body" style={{ fontSize: 15, lineHeight: 23 }}>
        {turn.text}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.malam },
  screen: { flex: 1, backgroundColor: Colors.malam },
  scroll: {
    padding: Spacing.three,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  npc: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two },
  portrait: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: Colors.prada,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.jati,
  },
  portraitText: { fontFamily: Fonts.display, fontSize: 20, lineHeight: 24, color: Colors.prada },
  bubble: { maxWidth: '88%', padding: Spacing.three, gap: Spacing.one },
  npcBubble: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.jati,
    borderRadius: Radius.card,
    borderTopLeftRadius: 4,
    borderLeftWidth: 2,
    borderLeftColor: Colors.prada,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.jatiTerang,
    borderRadius: Radius.card,
    borderTopRightRadius: 4,
  },
  typing: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dock: {
    borderTopWidth: 1,
    borderTopColor: Colors.jatiTerang,
    backgroundColor: Colors.malam,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    gap: Spacing.two,
  },
  riddle: {
    gap: Spacing.one,
    padding: Spacing.three,
    borderRadius: Radius.control,
    borderWidth: 1,
    borderColor: Colors.pradaRedup,
    borderStyle: 'dashed',
  },
  riddleHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  inputRow: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  input: {
    flex: 1,
    minHeight: 48,
    borderRadius: Radius.chip,
    paddingHorizontal: Spacing.four,
    backgroundColor: Colors.jati,
    color: Colors.gading,
    fontFamily: Fonts.body,
    fontSize: Type.body,
  },
  send: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.prada,
  },
});

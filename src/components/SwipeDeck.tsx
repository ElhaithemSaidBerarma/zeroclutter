import { useCallback, useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, I18nManager, Pressable, useWindowDimensions, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { Icon, type IconName } from '@/components/Icon';
import { Text } from '@/components/Text';
import { decisionHaptic } from '@/services/haptics';
import { useTheme } from '@/theme/ThemeProvider';

export type SwipeDecision = 'keep' | 'delete' | 'unsure';

const SWIPE_DISTANCE = 120; // px past which a release flies the card off
const FLING_VELOCITY = 800; // px/s that counts as a fling even below SWIPE_DISTANCE
const MAX_ROTATION = 12; // degrees
const FLY_MS = 240;
const SPRING = { damping: 18, stiffness: 220 };
const VISIBLE = 3; // never render more than 3 cards (plus ones still flying off)

type Fly = (decision: SwipeDecision) => void;

export type SwipeDeckHandle = {
  /** Bring the last decided card back on top, flying in from where it left (task 1.4). */
  undo: (decision: SwipeDecision) => void;
};

type SwipeDeckProps<T> = {
  items: readonly T[];
  getKey: (item: T) => string | number;
  /** isTop: the front card (e.g. only it plays video). */
  renderCard: (item: T, isTop: boolean) => ReactNode;
  onDecision: (item: T, decision: SwipeDecision) => void;
  onTap?: (item: T) => void;
  /** Left-handed swaps keep/delete directions (D5). */
  leftHanded?: boolean;
  /** Shown when every card is decided. */
  empty?: ReactNode;
  ref?: Ref<SwipeDeckHandle>;
};

/**
 * Tinder-style card stack (task 1.2). Right = keep, left = delete, up = unsure (swapped left/right when
 * left-handed). All motion runs on the UI thread; React only learns about a decision once.
 */
export function SwipeDeck<T>({ items, getKey, renderCard, onDecision, onTap, leftHanded = false, empty, ref }: SwipeDeckProps<T>) {
  const [index, setIndex] = useState(0);
  // Mirrors `index` so quick swipes/undos in a row never read a stale value.
  const indexRef = useRef(0);
  const [returning, setReturning] = useState<{ key: string | number; decision: SwipeDecision; id: number } | null>(null);
  const [leaving, setLeaving] = useState<T[]>([]);
  const topFly = useRef<Fly | null>(null);

  const decide = useCallback(
    (item: T, decision: SwipeDecision) => {
      indexRef.current += 1;
      setIndex(indexRef.current);
      setLeaving((list) => [...list, item]);
      decisionHaptic();
      onDecision(item, decision);
    },
    [onDecision],
  );
  const gone = useCallback((item: T) => setLeaving((list) => list.filter((x) => x !== item)), []);

  useImperativeHandle(
    ref,
    () => ({
      undo: (decision) => {
        const i = indexRef.current;
        if (i === 0) return;
        const item = items[i - 1];
        indexRef.current = i - 1;
        setIndex(i - 1);
        // If it is still flying off, the same component turns around; otherwise it mounts off-screen.
        setLeaving((list) => list.filter((x) => x !== item));
        setReturning((r) => ({ key: getKey(item), decision, id: (r?.id ?? 0) + 1 }));
      },
    }),
    [items, getKey],
  );

  const visible = items.slice(index, index + VISIBLE);
  const done = index >= items.length;

  const cards = [
    ...visible
      .map((item, depth) => (
        <SwipeCard
          key={getKey(item)}
          depth={depth}
          leftHanded={leftHanded}
          onDecide={(d) => decide(item, d)}
          onGone={() => gone(item)}
          onTap={onTap ? () => onTap(item) : undefined}
          register={depth === 0 ? (fly) => (topFly.current = fly) : undefined}
          enter={depth === 0 && returning?.key === getKey(item) ? returning : undefined}>
          {renderCard(item, depth === 0)}
        </SwipeCard>
      ))
      .reverse(),
    // Cards already decided keep their component (same key) so their fly-off animation finishes.
    ...leaving.map((item) => (
      <SwipeCard key={getKey(item)} depth={-1} leftHanded={leftHanded} onDecide={noop} onGone={() => gone(item)}>
        {renderCard(item, false)}
      </SwipeCard>
    )),
  ];

  const press = (decision: SwipeDecision) => topFly.current?.(decision);
  const buttons: { decision: SwipeDecision; icon: IconName; size: 'lg' | 'md' }[] = [
    { decision: 'delete', icon: 'close', size: 'lg' },
    { decision: 'unsure', icon: 'question_mark', size: 'md' },
    { decision: 'keep', icon: 'favorite', size: 'lg' },
  ];
  if (leftHanded) buttons.reverse();

  return (
    <View className="flex-1 gap-4">
      <View className="relative flex-1">
        {done && <View className="absolute inset-0 items-center justify-center">{empty}</View>}
        {cards}
      </View>
      <View
        style={{ flexDirection: I18nManager.isRTL ? 'row-reverse' : 'row' }}
        className="items-center justify-center gap-6 py-2">
        {buttons.map((b) => (
          <DecisionButton key={b.decision} {...b} disabled={done} onPress={() => press(b.decision)} />
        ))}
      </View>
    </View>
  );
}

const noop = () => {};

/**
 * Same layout as the deck (card frame with a spinner + the three buttons, disabled), shown while the screen slides in
 * and the first items load, so nothing jumps when the real cards fade in.
 */
export function DeckSkeleton({ leftHanded = false }: { leftHanded?: boolean }) {
  const { colors } = useTheme();
  const buttons: { decision: SwipeDecision; icon: IconName; size: 'lg' | 'md' }[] = [
    { decision: 'delete', icon: 'close', size: 'lg' },
    { decision: 'unsure', icon: 'question_mark', size: 'md' },
    { decision: 'keep', icon: 'favorite', size: 'lg' },
  ];
  if (leftHanded) buttons.reverse();
  return (
    <View className="flex-1 gap-4">
      {/* Still frame + spinner (a pulsing frame looked like a glitch, owner 2026-12-23). */}
      <View className="flex-1 items-center justify-center rounded-xl border border-outline-variant/50 bg-surface-container">
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
      <View style={{ flexDirection: I18nManager.isRTL ? 'row-reverse' : 'row' }} className="items-center justify-center gap-6 py-2">
        {buttons.map((b) => (
          <DecisionButton key={b.decision} {...b} disabled onPress={noop} />
        ))}
      </View>
    </View>
  );
}

type SwipeCardProps = {
  /** 0 = top card, 1-2 = waiting behind, -1 = decided and flying off. */
  depth: number;
  leftHanded: boolean;
  onDecide: (decision: SwipeDecision) => void;
  onGone: () => void;
  onTap?: () => void;
  register?: (fly: Fly) => void;
  /** Set when this card comes back through undo: where it flies in from. */
  enter?: { decision: SwipeDecision; id: number };
  children: ReactNode;
};

function SwipeCard({ depth, leftHanded, onDecide, onGone, onTap, register, enter, children }: SwipeCardProps) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const isTop = depth === 0;

  // Off-screen spot for a decision: where a card flies to, and where an undone card comes back from.
  const offscreen = (decision: SwipeDecision) =>
    decision === 'unsure'
      ? { x: 0, y: -height * 1.2 }
      : { x: ((decision === 'keep') !== leftHanded ? 1 : -1) * width * 1.5, y: 0 };
  const start = enter ? offscreen(enter.decision) : { x: 0, y: 0 };
  const tx = useSharedValue(start.x);
  const ty = useSharedValue(start.y);
  // 0 = in front, 1 = peeking behind. Cards 2 and 3 sit in the same spot, so only one edge peeks.
  const pos = useSharedValue(Math.min(Math.max(depth, 0), 1));
  const decided = useSharedValue(false);

  // Callbacks change every render; the worklets call these stable wrappers.
  const latest = useRef({ onDecide, onGone, onTap });
  latest.current = { onDecide, onGone, onTap };
  const decideJS = useCallback((d: SwipeDecision) => latest.current.onDecide(d), []);
  const goneJS = useCallback(() => latest.current.onGone(), []);
  const tapJS = useCallback(() => latest.current.onTap?.(), []);

  useEffect(() => {
    if (depth >= 0) pos.value = withTiming(Math.min(depth, 1), { duration: 180 });
  }, [depth, pos]);

  const fly = useCallback(
    (decision: SwipeDecision, vx = 0, vy = 0) => {
      'worklet';
      if (decided.value) return;
      decided.value = true;
      scheduleOnRN(decideJS, decision);
      const finish = (finished?: boolean) => {
        'worklet';
        if (finished) scheduleOnRN(goneJS);
      };
      if (decision === 'unsure') {
        tx.value = withTiming(tx.value + vx * 0.1, { duration: FLY_MS });
        ty.value = withTiming(-height * 1.2, { duration: FLY_MS }, finish);
      } else {
        const toRight = (decision === 'keep') !== leftHanded;
        tx.value = withTiming((toRight ? 1 : -1) * width * 1.5, { duration: FLY_MS }, finish);
        ty.value = withTiming(ty.value + vy * 0.15, { duration: FLY_MS });
      }
    },
    [decided, decideJS, goneJS, height, leftHanded, tx, ty, width],
  );

  useEffect(() => {
    if (!enter) return;
    decided.value = false;
    tx.value = withSpring(0, SPRING);
    ty.value = withSpring(0, SPRING);
    // Run once per undo (enter.id), not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enter?.id]);

  useEffect(() => {
    if (register) register((decision) => scheduleOnUI(fly, decision, 0, 0));
  }, [register, fly]);

  const pan = usePanGesture({
    enabled: isTop,
    onUpdate: (e) => {
      'worklet';
      if (decided.value) return;
      tx.value = e.translationX;
      ty.value = e.translationY;
    },
    onDeactivate: (e) => {
      'worklet';
      if (decided.value) return;
      const { translationX: x, translationY: y, velocityX: vx, velocityY: vy } = e;
      const up = (y < -SWIPE_DISTANCE && -y > Math.abs(x)) || (vy < -FLING_VELOCITY && -vy > Math.abs(vx));
      const sideways = Math.abs(x) > SWIPE_DISTANCE || Math.abs(vx) > FLING_VELOCITY;
      if (!e.canceled && up) {
        fly('unsure', vx, vy);
      } else if (!e.canceled && sideways) {
        const right = (Math.abs(vx) > FLING_VELOCITY ? vx : x) > 0;
        fly(right !== leftHanded ? 'keep' : 'delete', vx, vy);
      } else {
        tx.value = withSpring(0, SPRING);
        ty.value = withSpring(0, SPRING);
      }
    },
  });
  const tap = useTapGesture({
    enabled: isTop && onTap !== undefined,
    onActivate: () => {
      'worklet';
      scheduleOnRN(tapJS);
    },
  });
  const gesture = useExclusiveGestures(pan, tap);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value + pos.value * 14 },
      { rotate: `${interpolate(tx.value, [-width / 2, width / 2], [-MAX_ROTATION, MAX_ROTATION], Extrapolation.CLAMP)}deg` },
      { scale: 1 - pos.value * 0.05 },
    ],
  }));

  // Stamp strength 0..1 with distance. "toward keep" is right, or left when left-handed.
  // Kept inline in each style: a shared helper worklet did not update on the phone.
  const keepSign = leftHanded ? -1 : 1;
  const keepStyle = useAnimatedStyle(() => ({
    opacity: interpolate(tx.value * keepSign, [20, SWIPE_DISTANCE], [0, 1], Extrapolation.CLAMP),
  }));
  const deleteStyle = useAnimatedStyle(() => ({
    opacity: interpolate(-tx.value * keepSign, [20, SWIPE_DISTANCE], [0, 1], Extrapolation.CLAMP),
  }));
  const unsureStyle = useAnimatedStyle(() => ({
    opacity:
      interpolate(-ty.value, [20, SWIPE_DISTANCE], [0, 1], Extrapolation.CLAMP) *
      interpolate(Math.abs(tx.value), [0, SWIPE_DISTANCE], [1, 0], Extrapolation.CLAMP),
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        pointerEvents={isTop ? 'auto' : 'none'}
        style={cardStyle}
        className="absolute inset-0 overflow-hidden rounded-xl border border-outline-variant/50 bg-surface shadow-xl">
        {children}
        <Animated.View pointerEvents="none" style={keepStyle} className="absolute inset-0 rounded-xl border-4 border-keep" />
        <Animated.View pointerEvents="none" style={deleteStyle} className="absolute inset-0 rounded-xl border-4 border-delete" />
        <Animated.View pointerEvents="none" style={unsureStyle} className="absolute inset-0 rounded-xl border-4 border-unsure" />
        <Stamp label={t('swipe.keep')} tone="keep" style={keepStyle} />
        <Stamp label={t('swipe.delete')} tone="delete" style={deleteStyle} />
        <Stamp label={t('swipe.unsure')} tone="unsure" style={unsureStyle} />
      </Animated.View>
    </GestureDetector>
  );
}

const STAMP_CLASS = {
  keep: 'bg-keep text-on-keep',
  delete: 'bg-delete text-on-delete',
  unsure: 'bg-unsure text-on-unsure',
} as const;

// All three stamps look alike (owner, 2026-12-23): coloured border + word, centred near the bottom.
function Stamp({
  label,
  tone,
  style,
}: {
  label: string;
  tone: SwipeDecision;
  style: React.ComponentProps<typeof Animated.View>['style'];
}) {
  const [bg, fg] = STAMP_CLASS[tone].split(' ');
  return (
    <Animated.View
      pointerEvents="none"
      style={style}
      className={`absolute bottom-16 self-center rounded-lg border-2 border-on-keep/20 px-5 py-2 shadow-lg ${bg}`}>
      <Text className={`font-display text-headline-lg tracking-wider ${fg}`}>{label}</Text>
    </Animated.View>
  );
}

const BUTTON_CLASS = {
  keep: 'bg-keep',
  delete: 'bg-delete',
  unsure: 'bg-unsure',
} as const;
const BUTTON_ICON_COLOR = { keep: 'on-keep', delete: 'on-delete', unsure: 'on-unsure' } as const;
const BUTTON_LABEL = { keep: 'swipe.keepAction', delete: 'swipe.deleteAction', unsure: 'swipe.unsureAction' } as const;

function DecisionButton({
  decision,
  icon,
  size,
  disabled,
  onPress,
}: {
  decision: SwipeDecision;
  icon: IconName;
  size: 'lg' | 'md';
  disabled: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(BUTTON_LABEL[decision])}
      disabled={disabled}
      onPress={onPress}
      className={`items-center justify-center rounded-full shadow-lg active:scale-95 active:opacity-90 ${
        size === 'lg' ? 'h-16 w-16' : 'h-14 w-14'
      } ${BUTTON_CLASS[decision]} ${disabled ? 'opacity-40' : ''}`}>
      <Icon name={icon} color={BUTTON_ICON_COLOR[decision]} size={size === 'lg' ? 32 : 26} />
    </Pressable>
  );
}

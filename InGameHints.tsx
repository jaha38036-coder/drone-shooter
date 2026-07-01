import React, { useEffect, useRef, useState, memo } from 'react';
import { Animated, View, Text, StyleSheet } from 'react-native';

interface HintItem {
  id:      number;
  text:    string;
  icon:    string;
  color:   string;
  delay:   number;
  duration:number;
}

// Wave 1~2에서 표시할 인게임 힌트 목록
const WAVE1_HINTS: Omit<HintItem,'id'>[] = [
  { text:'링을 통과하면 보너스!',     icon:'🔵', color:'#00CCFF', delay:3000,  duration:3000 },
  { text:'적을 연속 격추하면 콤보!',  icon:'🔥', color:'#FF8800', delay:8000,  duration:3000 },
  { text:'우하단 💣 폭탄으로 전멸!',  icon:'💣', color:'#FF4444', delay:14000, duration:3000 },
  { text:'격납고에서 기체를 강화!',   icon:'⚙️', color:'#FFDD00', delay:22000, duration:3000 },
];

const WAVE2_HINTS: Omit<HintItem,'id'>[] = [
  { text:'보스는 5웨이브마다 등장!',  icon:'👑', color:'#FF00AA', delay:2000,  duration:3000 },
  { text:'3콤보부터 점수 배율 상승!', icon:'⭐', color:'#FFD700', delay:10000, duration:3000 },
];

interface InGameHintsProps {
  wave:    number;
  gameRunning: boolean;
}

let _id = 0;

export default memo(function InGameHints({ wave, gameRunning }: InGameHintsProps) {
  const [activeHint, setActiveHint] = useState<HintItem | null>(null);
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const timers    = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (!gameRunning) return;
    timers.current.forEach(clearTimeout);
    timers.current = [];

    const hints = wave === 1 ? WAVE1_HINTS : wave === 2 ? WAVE2_HINTS : [];
    if (hints.length === 0) return;

    hints.forEach(h => {
      const showTimer = setTimeout(() => {
        const item: HintItem = { ...h, id: _id++ };
        setActiveHint(item);
        fadeAnim.setValue(0); slideAnim.setValue(20);
        Animated.parallel([
          Animated.timing(fadeAnim,  { toValue:1, duration:300, useNativeDriver:true }),
          Animated.timing(slideAnim, { toValue:0, duration:300, useNativeDriver:true }),
        ]).start();

        const hideTimer = setTimeout(() => {
          Animated.timing(fadeAnim, { toValue:0, duration:400, useNativeDriver:true }).start(() => {
            setActiveHint(null);
          });
        }, h.duration);
        timers.current.push(hideTimer);
      }, h.delay);
      timers.current.push(showTimer);
    });

    return () => timers.current.forEach(clearTimeout);
  }, [wave, gameRunning]);

  if (!activeHint) return null;

  return (
    <Animated.View style={[
      styles.container,
      { opacity: fadeAnim, borderColor: activeHint.color + '60',
        transform: [{ translateY: slideAnim }] },
    ]}>
      <View style={[styles.iconWrap, { backgroundColor: activeHint.color + '22' }]}>
        <Text style={styles.icon}>{activeHint.icon}</Text>
      </View>
      <Text style={[styles.text, { color: activeHint.color }]}>
        {activeHint.text}
      </Text>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 170,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,5,20,0.82)',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1.5,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 10,
    maxWidth: 300,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: { fontSize: 18 },
  text: {
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
});

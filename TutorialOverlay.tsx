import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, Dimensions,
} from 'react-native';

const { width: W } = Dimensions.get('window');

const STEPS = [
  {
    icon:  '👆',
    title: '기체 조종',
    desc:  '화면을 손가락으로\n드래그하세요.\n기체가 따라 움직입니다!',
    hint:  '아무 방향으로 드래그 해보세요',
    color: '#00CCFF',
    demo:  'drag',
  },
  {
    icon:  '🔫',
    title: '자동 발사',
    desc:  '미사일은 자동으로\n발사됩니다.\n적기를 향해 이동하세요!',
    hint:  '발사는 신경 쓰지 않아도 됩니다',
    color: '#FF8800',
    demo:  'shoot',
  },
  {
    icon:  '💣',
    title: '폭탄 사용',
    desc:  '오른쪽 하단 💣 버튼!\n화면의 모든 적을\n즉시 격파합니다.',
    hint:  '위기 상황에서 사용하세요',
    color: '#FF4444',
    demo:  'bomb',
  },
  {
    icon:  '🔵',
    title: '링 통과 보너스',
    desc:  '파란 링을 통과하면\n+30점 + 코인 5개!\n링을 노려보세요.',
    hint:  '링은 주기적으로 등장합니다',
    color: '#00FFCC',
    demo:  'ring',
  },
  {
    icon:  '👑',
    title: '보스 격파',
    desc:  '5웨이브마다 보스 등장!\n폭탄과 집중 공격으로\n처치하세요.',
    hint:  '보스는 HP가 높고 3방향 공격',
    color: '#FF00AA',
    demo:  'boss',
  },
];

interface TutorialProps {
  onFinish: () => void;
}

export default function TutorialOverlay({ onFinish }: TutorialProps) {
  const [step, setStep] = useState(0);
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // 등장 애니메이션
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue:1, duration:300, useNativeDriver:true }),
      Animated.timing(slideAnim, { toValue:0, duration:300, useNativeDriver:true }),
    ]).start();
    // 아이콘 펄스
    Animated.loop(Animated.sequence([
      Animated.timing(pulseAnim, { toValue:1.15, duration:700, useNativeDriver:true }),
      Animated.timing(pulseAnim, { toValue:1.0,  duration:700, useNativeDriver:true }),
    ])).start();
  }, [step]);

  const goNext = () => {
    if (step >= STEPS.length - 1) { onFinish(); return; }
    // 퇴장
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue:0, duration:180, useNativeDriver:true }),
      Animated.timing(slideAnim, { toValue:-20, duration:180, useNativeDriver:true }),
    ]).start(() => {
      slideAnim.setValue(30); fadeAnim.setValue(0);
      setStep(s => s + 1);
      // 재등장
      Animated.parallel([
        Animated.timing(fadeAnim,  { toValue:1, duration:280, useNativeDriver:true }),
        Animated.timing(slideAnim, { toValue:0, duration:280, useNativeDriver:true }),
      ]).start();
    });
  };

  const cur = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <View style={styles.root}>
      {/* 반투명 배경 */}
      <View style={styles.bg} />

      {/* 도트 인디케이터 */}
      <View style={styles.dots}>
        {STEPS.map((_,i) => (
          <View key={i} style={[styles.dot, {
            backgroundColor: i === step ? cur.color : 'rgba(255,255,255,0.25)',
            width: i === step ? 20 : 8,
          }]} />
        ))}
      </View>

      {/* 카드 */}
      <Animated.View style={[styles.card, {
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
        borderColor: cur.color + '60',
      }]}>
        {/* 아이콘 */}
        <Animated.View style={[styles.iconWrap, {
          backgroundColor: cur.color + '20',
          borderColor: cur.color + '50',
          transform: [{ scale: pulseAnim }],
        }]}>
          <Text style={styles.iconTxt}>{cur.icon}</Text>
        </Animated.View>

        {/* 색상 강조 바 */}
        <View style={[styles.accentBar, { backgroundColor: cur.color }]} />

        <Text style={[styles.title, { color: cur.color }]}>{cur.title}</Text>
        <Text style={styles.desc}>{cur.desc}</Text>

        {/* 힌트 박스 */}
        <View style={[styles.hintBox, { borderColor: cur.color + '40' }]}>
          <Text style={[styles.hintTxt, { color: cur.color }]}>💡 {cur.hint}</Text>
        </View>

        {/* 버튼 */}
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: cur.color }]}
          onPress={goNext}
        >
          <Text style={styles.btnTxt}>
            {isLast ? '🚀 출격!' : `다음 (${step+1}/${STEPS.length})`}
          </Text>
        </TouchableOpacity>

        {/* 건너뛰기 */}
        {!isLast && (
          <TouchableOpacity style={styles.skip} onPress={onFinish}>
            <Text style={styles.skipTxt}>건너뛰기</Text>
          </TouchableOpacity>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  bg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,5,20,0.85)',
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 24,
    alignItems: 'center',
  },
  dot: {
    height: 8,
    borderRadius: 4,
    transition: 'width 0.3s',
  },
  card: {
    width: W * 0.84,
    backgroundColor: '#091830',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1.5,
    shadowColor: '#00CCFF',
    shadowOffset: { width:0, height:8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 16,
    gap: 12,
  },
  iconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    marginBottom: 4,
  },
  iconTxt: { fontSize: 44 },
  accentBar: {
    width: 40,
    height: 3,
    borderRadius: 2,
    marginBottom: 2,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  desc: {
    color: 'rgba(200,225,255,0.85)',
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
  },
  hintBox: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  hintTxt: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  btn: {
    paddingHorizontal: 48,
    paddingVertical: 14,
    borderRadius: 30,
    marginTop: 4,
    elevation: 6,
    shadowOffset: { width:0, height:4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },
  btnTxt: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  skip: { paddingVertical: 6, paddingHorizontal: 20 },
  skipTxt: { color: 'rgba(160,200,255,0.45)', fontSize: 13 },
});

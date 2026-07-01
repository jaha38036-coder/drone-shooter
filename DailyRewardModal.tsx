import React, { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, Modal, Dimensions,
} from 'react-native';
import { DailyRewardInfo, DayReward } from '../utils/dailyReward';

const { width: W } = Dimensions.get('window');

interface DailyRewardModalProps {
  visible:  boolean;
  info:     DailyRewardInfo | null;
  onClaim:  () => void;
  onClose:  () => void;
}

export default function DailyRewardModal({ visible, info, onClaim, onClose }: DailyRewardModalProps) {
  const scaleAnim  = useRef(new Animated.Value(0.7)).current;
  const opacAnim   = useRef(new Animated.Value(0)).current;
  const bounceAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!visible) return;
    scaleAnim.setValue(0.7); opacAnim.setValue(0);
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue:1, friction:5, tension:120, useNativeDriver:true }),
      Animated.timing(opacAnim,  { toValue:1, duration:250, useNativeDriver:true }),
    ]).start();
    // 수령 버튼 펄스
    Animated.loop(Animated.sequence([
      Animated.timing(bounceAnim, { toValue:1.06, duration:700, useNativeDriver:true }),
      Animated.timing(bounceAnim, { toValue:1.0,  duration:700, useNativeDriver:true }),
    ])).start();
  }, [visible]);

  if (!info) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={st.backdrop}>
        <Animated.View style={[st.card, { transform:[{scale:scaleAnim}], opacity:opacAnim }]}>
          {/* 헤더 */}
          <View style={st.header}>
            <Text style={st.headerTitle}>🎁 일일 출석 보상</Text>
            <Text style={st.streak}>🔥 {info.streak}일 연속 출석!</Text>
          </View>

          {/* 7일 보상 바 */}
          <View style={st.weekRow}>
            {info.weekRewards.map((r, i) => {
              const isPast    = i < info.streak % 7;
              const isToday   = i === info.streak % 7;
              const isFuture  = i > info.streak % 7;
              return (
                <View key={r.day} style={[
                  st.dayBox,
                  isPast   && st.dayPast,
                  isToday  && st.dayToday,
                  r.isBonus && st.dayBonus,
                ]}>
                  <Text style={st.dayIcon}>{isPast ? '✅' : r.icon}</Text>
                  <Text style={[st.dayLabel, isToday && { color:'#FFD700' }]}>
                    D{r.day}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* 오늘 보상 */}
          <View style={st.todayBox}>
            <Text style={st.todayLabel}>오늘의 보상</Text>
            <Text style={st.todayIcon}>{info.todayReward.icon}</Text>
            <Text style={st.todayRewardTxt}>{info.todayReward.label}</Text>
            {info.todayReward.isBonus && (
              <View style={st.bonusBadge}><Text style={st.bonusTxt}>🎉 주간 보너스!</Text></View>
            )}
          </View>

          {/* 버튼 */}
          {info.canClaim ? (
            <Animated.View style={{ transform:[{scale:bounceAnim}] }}>
              <TouchableOpacity style={st.claimBtn} onPress={onClaim}>
                <Text style={st.claimTxt}>🎁 보상 받기!</Text>
              </TouchableOpacity>
            </Animated.View>
          ) : (
            <View style={st.waitBox}>
              <Text style={st.waitTxt}>⏰ {info.hoursLeft}시간 후 다시 방문하세요</Text>
            </View>
          )}

          <TouchableOpacity style={st.closeBtn} onPress={onClose}>
            <Text style={st.closeTxt}>닫기</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  backdrop: { flex:1, backgroundColor:'rgba(0,0,0,0.75)', justifyContent:'center', alignItems:'center' },
  card: {
    width: W*0.88, backgroundColor:'#091830',
    borderRadius:24, padding:22,
    borderWidth:1.5, borderColor:'rgba(255,215,0,0.35)',
    shadowColor:'#FFD700', shadowOffset:{width:0,height:0}, shadowOpacity:0.4, shadowRadius:20,
    gap: 14,
  },
  header: { alignItems:'center', gap:4 },
  headerTitle: { color:'#FFD700', fontSize:20, fontWeight:'900', letterSpacing:1 },
  streak: { color:'#FF8800', fontSize:14, fontWeight:'700' },

  weekRow: { flexDirection:'row', justifyContent:'space-between', gap:4 },
  dayBox: {
    flex:1, alignItems:'center', paddingVertical:8,
    backgroundColor:'rgba(255,255,255,0.05)', borderRadius:10,
    borderWidth:1, borderColor:'rgba(255,255,255,0.08)', gap:2,
  },
  dayPast:  { backgroundColor:'rgba(0,200,100,0.12)', borderColor:'rgba(0,200,100,0.3)' },
  dayToday: { backgroundColor:'rgba(255,215,0,0.15)', borderColor:'rgba(255,215,0,0.5)', borderWidth:2 },
  dayBonus: { backgroundColor:'rgba(255,100,200,0.1)', borderColor:'rgba(255,100,200,0.3)' },
  dayIcon:  { fontSize:16 },
  dayLabel: { color:'rgba(160,200,255,0.6)', fontSize:9, fontWeight:'700' },

  todayBox: {
    alignItems:'center', backgroundColor:'rgba(255,215,0,0.08)',
    borderRadius:16, padding:16, gap:6,
    borderWidth:1, borderColor:'rgba(255,215,0,0.25)',
  },
  todayLabel:     { color:'rgba(200,220,255,0.6)', fontSize:12, letterSpacing:1 },
  todayIcon:      { fontSize:40 },
  todayRewardTxt: { color:'#FFD700', fontSize:16, fontWeight:'800' },
  bonusBadge: {
    backgroundColor:'rgba(255,100,200,0.2)', borderRadius:12,
    paddingHorizontal:12, paddingVertical:4,
    borderWidth:1, borderColor:'rgba(255,100,200,0.4)',
  },
  bonusTxt: { color:'#FF88CC', fontSize:12, fontWeight:'700' },

  claimBtn: {
    backgroundColor:'#FFD700', paddingVertical:14, borderRadius:28,
    alignItems:'center', elevation:8,
    shadowColor:'#FFD700', shadowOffset:{width:0,height:4}, shadowOpacity:0.6, shadowRadius:10,
  },
  claimTxt: { color:'#000', fontSize:18, fontWeight:'900' },

  waitBox: {
    backgroundColor:'rgba(255,255,255,0.05)', borderRadius:14,
    padding:12, alignItems:'center',
  },
  waitTxt: { color:'rgba(160,200,255,0.6)', fontSize:13 },

  closeBtn: { alignItems:'center', paddingVertical:6 },
  closeTxt: { color:'rgba(140,180,220,0.5)', fontSize:13 },
});

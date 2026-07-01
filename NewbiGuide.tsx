// 첫 판 종료 후 "초보자 가이드" 모달
import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Modal, Dimensions } from 'react-native';

const { width: W } = Dimensions.get('window');

const TIPS = [
  { icon:'🎨', title:'스킨으로 내 기체 꾸미기', desc:'격납고 → 스킨에서 색상/불꽃/궤적을 변경하세요!', color:'#AA88FF' },
  { icon:'💣', title:'폭탄은 위기 탈출용', desc:'적이 몰렸을 때 우하단 💣 버튼으로 즉시 전멸! 격납고에서 추가 구매 가능.', color:'#FF8800' },
  { icon:'🔵', title:'링 통과로 보너스', desc:'파란 링을 통과하면 +30점 +5코인! 적보다 링을 먼저 노리세요.', color:'#00CCFF' },
  { icon:'🔥', title:'콤보로 점수 폭발', desc:'연속 격추하면 콤보! 8콤보부터 화면 이펙트와 함께 보너스 시작.', color:'#FF4444' },
  { icon:'⬆️', title:'기체 업그레이드 필수', desc:'격납고 → 강화에서 HP/공격력/속도를 업그레이드하면 훨씬 쉬워져요!', color:'#00FF88' },
  { icon:'🎁', title:'매일 출석하면 코인 쌓여요', desc:'7일 연속 출석 시 💣 폭탄 3개 + 🪙 300 코인 대보상!', color:'#FFD700' },
];

interface Props { visible: boolean; onClose: () => void; }

export default function NewbieGuide({ visible, onClose }: Props) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) return;
    Animated.spring(anim, { toValue:1, friction:6, tension:100, useNativeDriver:true }).start();
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={st.backdrop}>
        <Animated.View style={[st.card, { transform:[{scale:anim}], opacity:anim }]}>
          <Text style={st.title}>🛩️ 초보자 가이드</Text>
          <Text style={st.sub}>이것만 알면 10배 재밌어집니다!</Text>
          <View style={st.tips}>
            {TIPS.map(t => (
              <View key={t.icon} style={[st.tip, { borderLeftColor:t.color }]}>
                <Text style={st.tipIcon}>{t.icon}</Text>
                <View style={st.tipText}>
                  <Text style={[st.tipTitle,{color:t.color}]}>{t.title}</Text>
                  <Text style={st.tipDesc}>{t.desc}</Text>
                </View>
              </View>
            ))}
          </View>
          <TouchableOpacity style={st.btn} onPress={onClose}>
            <Text style={st.btnTxt}>🚀 알겠어요! 다시 출격!</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  backdrop:{ flex:1, backgroundColor:'rgba(0,0,0,0.8)', justifyContent:'center', alignItems:'center', padding:16 },
  card:    { width:'100%', backgroundColor:'#0A1828', borderRadius:22, padding:20, borderWidth:1.5, borderColor:'rgba(0,200,255,0.3)', maxHeight:'90%' },
  title:   { color:'#FFF', fontSize:20, fontWeight:'900', textAlign:'center', marginBottom:4 },
  sub:     { color:'rgba(160,200,255,0.65)', fontSize:13, textAlign:'center', marginBottom:16 },
  tips:    { gap:10, marginBottom:18 },
  tip:     { flexDirection:'row', backgroundColor:'rgba(255,255,255,0.04)', borderRadius:12, padding:12, gap:10, borderLeftWidth:3 },
  tipIcon: { fontSize:22, width:28 },
  tipText: { flex:1, gap:2 },
  tipTitle:{ fontSize:13, fontWeight:'800' },
  tipDesc: { color:'rgba(180,210,240,0.7)', fontSize:12, lineHeight:18 },
  btn:     { backgroundColor:'#00AAFF', paddingVertical:14, borderRadius:28, alignItems:'center', elevation:6 },
  btnTxt:  { color:'#FFF', fontSize:16, fontWeight:'900' },
});

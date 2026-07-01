import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';

const { width: W } = Dimensions.get('window');

interface ShareCardProps {
  score:   number;
  kills:   number;
  wave:    number;
  combo:   number;
  planeId: string;
  mapId:   string;
  isNewRecord?: boolean;
}

const PLANE_LABELS: Record<string, string> = {
  fighter:'🛩️ 파이터', heavy:'✈️ 헤비',
  speeder:'🚀 스피더', bomber:'💣 봄버', stealth:'👻 스텔스',
};
const MAP_LABELS: Record<string, string> = {
  ocean:'🌊 태평양', desert:'🏜️ 사막', arctic:'❄️ 북극',
  jungle:'🌿 정글', city:'🏙️ 야간도시', space:'🚀 우주',
};

export default function ShareCard({ score, kills, wave, combo, planeId, mapId, isNewRecord }: ShareCardProps) {
  return (
    <View style={st.card}>
      {/* 배경 그리드 */}
      {Array.from({length:8}).map((_,i) => (
        <View key={`h${i}`} style={[st.grid, st.gridH, { top:(i+1)*30 }]} />
      ))}
      {Array.from({length:5}).map((_,i) => (
        <View key={`v${i}`} style={[st.grid, st.gridV, { left:(i+1)*70 }]} />
      ))}

      {/* 앱 로고 */}
      <View style={st.logoRow}>
        <Text style={st.logoIcon}>🛩️</Text>
        <View>
          <Text style={st.logoName}>드론 슈터</Text>
          <Text style={st.logoSub}>DRONE SHOOTER</Text>
        </View>
      </View>

      {/* NEW RECORD 뱃지 */}
      {isNewRecord && (
        <View style={st.newRecordBadge}>
          <Text style={st.newRecordTxt}>🏆 NEW RECORD!</Text>
        </View>
      )}

      {/* 큰 점수 */}
      <View style={st.scoreArea}>
        <Text style={st.scoreLabel}>SCORE</Text>
        <Text style={st.scoreNum}>{score.toLocaleString()}</Text>
      </View>

      {/* 스탯 그리드 */}
      <View style={st.statsGrid}>
        <StatBox icon="✈️" val={`${kills}기`}  label="격추"   color="#FF8888" />
        <StatBox icon="🌊" val={`W${wave}`}     label="웨이브"  color="#FF8800" />
        <StatBox icon="🔥" val={`${combo}콤보`} label="최대콤보" color="#FF88FF" />
      </View>

      {/* 기체 / 맵 */}
      <View style={st.infoRow}>
        <Text style={st.infoTxt}>{PLANE_LABELS[planeId] ?? planeId}</Text>
        <View style={st.infoDivider} />
        <Text style={st.infoTxt}>{MAP_LABELS[mapId] ?? mapId}</Text>
      </View>

      {/* 해시태그 */}
      <Text style={st.hashtags}>#드론슈터 #DroneShoother #드론게임 #슈팅게임</Text>
      <Text style={st.cta}>📲 Google Play에서 무료 다운로드!</Text>
    </View>
  );
}

function StatBox({ icon, val, label, color }: { icon:string; val:string; label:string; color:string }) {
  return (
    <View style={st.statBox}>
      <Text style={st.statIcon}>{icon}</Text>
      <Text style={[st.statVal, { color }]}>{val}</Text>
      <Text style={st.statLabel}>{label}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  card: {
    width: W * 0.88, backgroundColor:'#001122',
    borderRadius:20, padding:22, alignItems:'center',
    borderWidth:1.5, borderColor:'rgba(0,200,255,0.35)',
    gap:12, overflow:'hidden', position:'relative',
  },
  grid: { position:'absolute', backgroundColor:'rgba(0,200,255,0.06)' },
  gridH: { left:0, right:0, height:1 },
  gridV: { top:0, bottom:0, width:1 },

  logoRow: { flexDirection:'row', alignItems:'center', gap:10, alignSelf:'flex-start' },
  logoIcon: { fontSize:28 },
  logoName: { color:'#FFF', fontSize:16, fontWeight:'900', letterSpacing:1,
    textShadowColor:'#00CCFF', textShadowOffset:{width:0,height:0}, textShadowRadius:8 },
  logoSub:  { color:'rgba(0,200,255,0.5)', fontSize:9, letterSpacing:4, fontWeight:'700' },

  newRecordBadge: {
    backgroundColor:'rgba(255,215,0,0.2)', borderRadius:16,
    paddingHorizontal:16, paddingVertical:5,
    borderWidth:1.5, borderColor:'rgba(255,215,0,0.5)',
  },
  newRecordTxt: { color:'#FFD700', fontSize:14, fontWeight:'900' },

  scoreArea: { alignItems:'center', gap:2 },
  scoreLabel: { color:'rgba(160,200,255,0.55)', fontSize:11, letterSpacing:4 },
  scoreNum: {
    color:'#FFF', fontSize:64, fontWeight:'900', letterSpacing:2,
    textShadowColor:'#00CCFF', textShadowOffset:{width:0,height:0}, textShadowRadius:18,
  },

  statsGrid: { flexDirection:'row', gap:10, width:'100%' },
  statBox: {
    flex:1, alignItems:'center', backgroundColor:'rgba(255,255,255,0.05)',
    borderRadius:12, padding:10, gap:2,
    borderWidth:1, borderColor:'rgba(0,200,255,0.15)',
  },
  statIcon:  { fontSize:18 },
  statVal:   { fontSize:16, fontWeight:'900' },
  statLabel: { color:'rgba(160,200,255,0.5)', fontSize:9, letterSpacing:1 },

  infoRow: {
    flexDirection:'row', alignItems:'center', gap:10,
    backgroundColor:'rgba(255,255,255,0.04)',
    borderRadius:10, paddingHorizontal:14, paddingVertical:8,
  },
  infoTxt:     { color:'rgba(200,230,255,0.8)', fontSize:12, fontWeight:'700' },
  infoDivider: { width:1, height:14, backgroundColor:'rgba(0,200,255,0.3)' },

  hashtags: { color:'rgba(0,200,255,0.45)', fontSize:10, textAlign:'center' },
  cta:      { color:'rgba(200,230,255,0.7)', fontSize:11, fontWeight:'700' },
});

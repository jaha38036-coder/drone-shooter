import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

interface HUDProps {
  score: number; highScore: number; hp: number; maxHp: number;
  coins: number; bombs: number; wave: number; kills: number; time: number;
  onBomb: () => void; onPause: () => void;
}

export default function HUD({ score,highScore,hp,maxHp,coins,bombs,wave,kills,time,onBomb,onPause }: HUDProps) {
  const hpPct = Math.max(0, hp/maxHp);
  const hpColor = hpPct>0.6?'#00FF88':hpPct>0.3?'#FFCC00':'#FF4444';
  const mm = Math.floor(time/60).toString().padStart(2,'0');
  const ss = (time%60).toString().padStart(2,'0');

  return (
    <View pointerEvents="box-none" style={st.root}>
      {/* 상단 */}
      <View style={st.top}>
        <View style={st.topLeft}>
          <Text style={st.scoreVal}>{score.toLocaleString()}</Text>
          <Text style={st.scoreSub}>🏆 {highScore.toLocaleString()}</Text>
        </View>
        <View style={st.topCenter}>
          <Text style={st.waveLabel}>WAVE</Text>
          <Text style={st.waveVal}>{wave}</Text>
        </View>
        <View style={st.topRight}>
          <TouchableOpacity onPress={onPause} style={st.pauseBtn}>
            <Text style={st.pauseTxt}>⏸</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* HP 바 */}
      <View style={st.hpRow}>
        <Text style={st.hpIcon}>❤️</Text>
        <View style={st.hpBg}>
          <View style={[st.hpFill, { width:`${hpPct*100}%`, backgroundColor:hpColor }]}/>
        </View>
        <Text style={[st.hpTxt,{color:hpColor}]}>{hp}/{maxHp}</Text>
      </View>

      {/* 하단 */}
      <View style={st.bottom}>
        <View style={st.bottomLeft}>
          <Text style={st.statTxt}>✈️ {kills}</Text>
          <Text style={st.statTxt}>🪙 {coins}</Text>
          <Text style={st.statTxt}>⏱ {mm}:{ss}</Text>
        </View>
        <TouchableOpacity style={[st.bombBtn, bombs===0&&{opacity:0.4}]} onPress={onBomb}>
          <Text style={st.bombIcon}>💣</Text>
          <Text style={st.bombCount}>{bombs}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  root: { position:'absolute', top:0, left:0, right:0, bottom:0 },
  top:  { flexDirection:'row', alignItems:'center', paddingHorizontal:12, paddingTop:44, paddingBottom:6, backgroundColor:'rgba(0,0,0,0.35)' },
  topLeft: { flex:1 },
  scoreVal: { color:'#FFF', fontSize:22, fontWeight:'900', letterSpacing:1 },
  scoreSub: { color:'rgba(200,220,255,0.55)', fontSize:11 },
  topCenter: { alignItems:'center' },
  waveLabel: { color:'rgba(255,180,0,0.7)', fontSize:9, letterSpacing:3, fontWeight:'700' },
  waveVal:   { color:'#FF8800', fontSize:24, fontWeight:'900' },
  topRight: { flex:1, alignItems:'flex-end' },
  pauseBtn: { width:38, height:38, borderRadius:19, backgroundColor:'rgba(255,255,255,0.12)', justifyContent:'center', alignItems:'center', borderWidth:1, borderColor:'rgba(255,255,255,0.2)' },
  pauseTxt: { fontSize:16 },
  hpRow:  { flexDirection:'row', alignItems:'center', paddingHorizontal:12, paddingVertical:5, gap:6, backgroundColor:'rgba(0,0,0,0.25)' },
  hpIcon: { fontSize:13 },
  hpBg:   { flex:1, height:8, backgroundColor:'rgba(255,255,255,0.1)', borderRadius:4, overflow:'hidden', borderWidth:1, borderColor:'rgba(255,255,255,0.08)' },
  hpFill: { height:8, borderRadius:4, shadowOffset:{width:0,height:0}, shadowOpacity:0.8, shadowRadius:4 },
  hpTxt:  { fontSize:11, fontWeight:'700', minWidth:55, textAlign:'right' },
  bottom: { position:'absolute', bottom:60, left:0, right:0, flexDirection:'row', justifyContent:'space-between', alignItems:'flex-end', paddingHorizontal:14 },
  bottomLeft: { gap:4 },
  statTxt: { color:'rgba(200,230,255,0.75)', fontSize:13, fontWeight:'700', backgroundColor:'rgba(0,0,0,0.4)', paddingHorizontal:8, paddingVertical:3, borderRadius:10 },
  bombBtn: { width:64, height:64, borderRadius:32, backgroundColor:'rgba(255,80,0,0.25)', justifyContent:'center', alignItems:'center', borderWidth:2, borderColor:'rgba(255,120,0,0.55)', shadowColor:'#FF4400', shadowOffset:{width:0,height:0}, shadowOpacity:0.8, shadowRadius:10 },
  bombIcon: { fontSize:28 },
  bombCount:{ color:'#FF8800', fontSize:14, fontWeight:'900', marginTop:-2 },
});

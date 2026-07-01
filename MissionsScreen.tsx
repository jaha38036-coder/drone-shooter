import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

import { AD_IDS } from '../constants/ads';
import { DAILY_MISSIONS, ACHIEVEMENTS } from '../constants/game';
import {
  getDailyProgress, getAchievements,
  getKillsTotal, getBossKills, getCoinsTotal,
  getRingsTotal, getSurviveMax, getPlaysTotal,
} from '../utils/storage';
import { soundManager } from '../utils/soundManager';

export default function MissionsScreen() {
  const router = useRouter();
  const [missions, setMissions] = useState<Record<string,number>>({});
  const [achievements, setAchievements] = useState<string[]>([]);
  const [stats, setStats] = useState({ kills:0, bossKills:0, coinsTotal:0, rings:0, surviveMax:0, plays:0 });
  const [tab, setTab] = useState<'mission'|'achievement'>('mission');

  useEffect(() => {
    (async () => {
      const [mp, ach, kills, bossKills, coinsTotal, rings, surviveMax, plays] = await Promise.all([
        getDailyProgress(), getAchievements(),
        getKillsTotal(), getBossKills(), getCoinsTotal(),
        getRingsTotal(), getSurviveMax(), getPlaysTotal(),
      ]);
      setMissions(mp);
      setAchievements(ach);
      setStats({ kills, bossKills, coinsTotal, rings, surviveMax, plays });
    })();
  }, []);

  const getStatValue = (type: string): number => {
    switch (type) {
      case 'kills':      return stats.kills;
      case 'score':      return 0; // 세션별
      case 'rings':      return stats.rings;
      case 'plays':      return stats.plays;
      case 'bombs':      return 0; // 세션별
      case 'survive':    return stats.surviveMax;
      case 'kills_total':return stats.kills;
      case 'boss_kills': return stats.bossKills;
      case 'coins_total':return stats.coinsTotal;
      case 'survive_max':return stats.surviveMax;
      case 'rings_total':return stats.rings;
      default: return 0;
    }
  };

  return (
    <SafeAreaView style={st.root}>
      <View style={st.header}>
        <TouchableOpacity onPress={() => { soundManager.play('button'); router.back(); }} style={st.backBtn}>
          <Text style={st.backTxt}>← 뒤로</Text>
        </TouchableOpacity>
        <Text style={st.title}>🎯 미션 & 업적</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* 탭 */}
      <View style={st.tabs}>
        <TouchableOpacity style={[st.tab, tab==='mission'&&st.tabActive]} onPress={()=>setTab('mission')}>
          <Text style={[st.tabTxt,tab==='mission'&&st.tabTxtActive]}>📅 일일 미션</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[st.tab, tab==='achievement'&&st.tabActive]} onPress={()=>setTab('achievement')}>
          <Text style={[st.tabTxt,tab==='achievement'&&st.tabTxtActive]}>🏆 업적</Text>
        </TouchableOpacity>
      </View>

      {/* 통계 요약 */}
      <View style={st.statsRow}>
        <StatPill icon="✈️" val={stats.kills}      label="총 격추"   />
        <StatPill icon="👑" val={stats.bossKills}  label="보스 처치" />
        <StatPill icon="🔵" val={stats.rings}       label="링 통과"  />
        <StatPill icon="🪙" val={stats.coinsTotal}  label="총 코인"  />
      </View>

      <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
        {tab === 'mission' && (
          <>
            <Text style={st.secSub}>매일 자정에 초기화됩니다</Text>
            {DAILY_MISSIONS.map(m => {
              const progress = missions[m.id] ?? 0;
              const done = progress >= m.target;
              const pct  = Math.min(1, progress / m.target);
              return (
                <View key={m.id} style={[st.card, done && st.cardDone]}>
                  <View style={st.cardRow}>
                    <View style={st.missionIcon}>
                      <Text style={{ fontSize: 20 }}>{done ? '✅' : '🎯'}</Text>
                    </View>
                    <View style={st.cardInfo}>
                      <Text style={[st.cardLabel, done && { color:'#88FFAA' }]}>{m.label}</Text>
                      <Text style={st.cardProg}>{done ? '완료!' : `${progress} / ${m.target}`}</Text>
                    </View>
                    <View style={st.rewardBox}>
                      <Text style={st.rewardTxt}>🪙</Text>
                      <Text style={st.rewardVal}>{m.reward}</Text>
                    </View>
                  </View>
                  <View style={st.barBg}>
                    <View style={[st.barFill, { width:`${pct*100}%` }, done && { backgroundColor:'#00CC66' }]} />
                  </View>
                </View>
              );
            })}
          </>
        )}

        {tab === 'achievement' && (
          <>
            <Text style={st.secSub}>달성 시 영구 기록됩니다</Text>
            {ACHIEVEMENTS.map(a => {
              const val  = getStatValue(a.type);
              const done = achievements.includes(a.id) || val >= a.target;
              const pct  = Math.min(1, val / a.target);
              return (
                <View key={a.id} style={[st.card, done && st.cardDone]}>
                  <View style={st.cardRow}>
                    <View style={[st.achIcon, done && st.achIconDone]}>
                      <Text style={{ fontSize: 22 }}>{done ? '🏆' : '🔒'}</Text>
                    </View>
                    <View style={st.cardInfo}>
                      <Text style={[st.cardLabel, done && { color:'#FFD700' }]}>{a.label}</Text>
                      <Text style={st.cardDesc}>{a.desc}</Text>
                      <Text style={st.cardProg}>{val.toLocaleString()} / {a.target.toLocaleString()}</Text>
                    </View>
                  </View>
                  <View style={st.barBg}>
                    <View style={[st.barFill, { width:`${pct*100}%` }, done && { backgroundColor:'#FFD700' }]} />
                  </View>
                </View>
              );
            })}
          </>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      <View style={st.banner}>
        <BannerAd unitId={AD_IDS.BANNER} size={BannerAdSize.BANNER} />
      </View>
    </SafeAreaView>
  );
}

function StatPill({ icon, val, label }: { icon:string; val:number; label:string }) {
  return (
    <View style={st.pill}>
      <Text style={st.pillIcon}>{icon}</Text>
      <Text style={st.pillVal}>{val.toLocaleString()}</Text>
      <Text style={st.pillLabel}>{label}</Text>
    </View>
  );
}

const ACCENT = '#00CCFF';
const st = StyleSheet.create({
  root: { flex:1, backgroundColor:'#020C18' },
  header: { flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal:16, paddingTop:8, paddingBottom:12, borderBottomWidth:1, borderBottomColor:'rgba(0,200,255,0.15)' },
  backBtn:{ padding:8 }, backTxt:{ color:'rgba(100,200,255,0.8)', fontSize:15 },
  title: { color:'#FFF', fontSize:20, fontWeight:'900' },
  tabs:  { flexDirection:'row', paddingHorizontal:14, paddingVertical:8, gap:8 },
  tab:   { flex:1, paddingVertical:9, borderRadius:22, alignItems:'center', backgroundColor:'rgba(255,255,255,0.04)', borderWidth:1, borderColor:'rgba(255,255,255,0.08)' },
  tabActive:{ backgroundColor:ACCENT+'25', borderColor:ACCENT },
  tabTxt:{ color:'rgba(160,200,255,0.6)', fontSize:13, fontWeight:'700' },
  tabTxtActive:{ color:ACCENT, fontWeight:'900' },
  statsRow:{ flexDirection:'row', paddingHorizontal:12, paddingBottom:8, gap:6 },
  pill:  { flex:1, backgroundColor:'rgba(255,255,255,0.05)', borderRadius:12, padding:8, alignItems:'center', gap:2, borderWidth:1, borderColor:'rgba(0,200,255,0.12)' },
  pillIcon:{ fontSize:16 },
  pillVal: { color:'#FFF', fontSize:14, fontWeight:'900' },
  pillLabel:{ color:'rgba(160,200,255,0.5)', fontSize:9, letterSpacing:0.5 },
  secSub:{ color:'rgba(160,200,255,0.45)', fontSize:12, textAlign:'center', marginBottom:10 },
  scroll:{ padding:14, gap:10 },
  card:  { backgroundColor:'rgba(255,255,255,0.04)', borderRadius:14, padding:14, gap:10, borderWidth:1, borderColor:'rgba(0,200,255,0.12)' },
  cardDone:{ backgroundColor:'rgba(0,180,80,0.07)', borderColor:'rgba(0,200,80,0.25)' },
  cardRow:{ flexDirection:'row', alignItems:'center', gap:10 },
  missionIcon:{ width:40, height:40, borderRadius:20, backgroundColor:'rgba(0,200,255,0.1)', justifyContent:'center', alignItems:'center' },
  achIcon:{ width:44, height:44, borderRadius:22, backgroundColor:'rgba(80,80,120,0.4)', justifyContent:'center', alignItems:'center' },
  achIconDone:{ backgroundColor:'rgba(255,215,0,0.18)' },
  cardInfo:{ flex:1, gap:2 },
  cardLabel:{ color:'#FFF', fontSize:14, fontWeight:'700' },
  cardDesc: { color:'rgba(160,200,255,0.5)', fontSize:11 },
  cardProg: { color:'rgba(160,200,255,0.65)', fontSize:12 },
  rewardBox:{ alignItems:'center' },
  rewardTxt:{ fontSize:16 },
  rewardVal:{ color:'#FFD700', fontSize:13, fontWeight:'800' },
  barBg: { height:5, backgroundColor:'rgba(255,255,255,0.07)', borderRadius:3, overflow:'hidden' },
  barFill:{ height:5, backgroundColor:ACCENT, borderRadius:3 },
  banner:{ alignItems:'center', paddingBottom:4 },
});

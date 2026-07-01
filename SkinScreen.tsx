import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

import { AD_IDS } from '../constants/ads';
import { PLAYER_PLANES } from '../constants/game';
import {
  SKINS, getOwnedSkins, getSelectedSkin, setSelectedSkin,
  buySkin, getAvailableSkins, getSkinById,
} from '../utils/skinSystem';
import { getCoins, getSelectedPlane } from '../utils/storage';
import { soundManager } from '../utils/soundManager';
import { hapticButton, hapticSuccess } from '../utils/haptics';
import PlayerPlane from '../components/PlayerPlane';

export default function SkinScreen() {
  const router = useRouter();
  const [coins,      setCoins]      = useState(0);
  const [owned,      setOwned]      = useState<string[]>(['default']);
  const [selected,   setSelected]   = useState('default');
  const [curPlane,   setCurPlane]   = useState('fighter');
  const [filterPlane,setFilterPlane]= useState<string|null>(null);
  const [loading,    setLoading]    = useState(true);

  useEffect(() => {
    (async () => {
      const [c, o, sel, plane] = await Promise.all([
        getCoins(), getOwnedSkins(), getSelectedSkin(), getSelectedPlane(),
      ]);
      setCoins(c); setOwned(o); setSelected(sel); setCurPlane(plane);
      setLoading(false);
    })();
  }, []);

  const handleBuy = async (skinId: string) => {
    hapticButton();
    const skin = SKINS.find(s => s.id === skinId);
    if (!skin) return;
    if (coins < skin.cost) {
      Alert.alert('코인 부족', `필요: 🪙${skin.cost}\n현재: 🪙${coins}\n\n격납고에서 광고를 보고 코인을 획득하세요!`);
      return;
    }
    Alert.alert('스킨 구매', `"${skin.label}" 스킨을 🪙${skin.cost}에 구매할까요?`, [
      { text:'취소', style:'cancel' },
      { text:'구매', onPress: async () => {
        const ok = await buySkin(skinId);
        if (!ok) { Alert.alert('구매 실패', '코인이 부족합니다.'); return; }
        setOwned(p => [...p, skinId]);
        setCoins(c => c - skin.cost);
        hapticSuccess();
        soundManager.play('levelup');
        await handleSelect(skinId);
      }},
    ]);
  };

  const handleSelect = async (skinId: string) => {
    hapticButton();
    await setSelectedSkin(skinId);
    setSelected(skinId);
    soundManager.play('button');
  };

  const displaySkins = filterPlane
    ? getAvailableSkins(filterPlane)
    : SKINS;

  if (loading) return (
    <View style={[st.root, { justifyContent:'center', alignItems:'center' }]}>
      <ActivityIndicator color="#00CCFF" size="large" />
    </View>
  );

  return (
    <SafeAreaView style={st.root}>
      <View style={st.header}>
        <TouchableOpacity onPress={() => { hapticButton(); router.back(); }} style={st.backBtn}>
          <Text style={st.backTxt}>← 뒤로</Text>
        </TouchableOpacity>
        <Text style={st.title}>🎨 스킨 상점</Text>
        <View style={st.coinBadge}><Text style={st.coinTxt}>🪙 {coins}</Text></View>
      </View>

      {/* 현재 적용 미리보기 */}
      <View style={st.preview}>
        <View style={st.previewPlane}>
          <PlayerPlane
            planeId={curPlane} size={70}
            color={getSkinById(selected).color}
            trailColor={getSkinById(selected).trailColor}
            flameColor={getSkinById(selected).flameColor}
            hp={100} maxHp={100}
          />
        </View>
        <View style={st.previewInfo}>
          <Text style={st.previewLabel}>현재 적용 스킨</Text>
          <Text style={st.previewName}>{getSkinById(selected).icon} {getSkinById(selected).label}</Text>
          <Text style={st.previewDesc}>{getSkinById(selected).desc}</Text>
          <View style={[st.colorDot, { backgroundColor: getSkinById(selected).color }]} />
        </View>
      </View>

      {/* 필터 */}
      <View style={st.filterRow}>
        <TouchableOpacity
          style={[st.filterBtn, !filterPlane && st.filterActive]}
          onPress={() => setFilterPlane(null)}>
          <Text style={[st.filterTxt, !filterPlane && { color:'#00CCFF' }]}>전체</Text>
        </TouchableOpacity>
        {PLAYER_PLANES.map(p => (
          <TouchableOpacity
            key={p.id}
            style={[st.filterBtn, filterPlane===p.id && st.filterActive]}
            onPress={() => setFilterPlane(filterPlane===p.id ? null : p.id)}>
            <Text style={[st.filterTxt, filterPlane===p.id && { color:'#00CCFF' }]}>
              {p.label.split(' ')[0]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={st.grid} showsVerticalScrollIndicator={false}>
        {displaySkins.map(skin => {
          const isOwned    = owned.includes(skin.id);
          const isSelected = selected === skin.id;
          const isFree     = skin.cost === 0;

          return (
            <View key={skin.id} style={[st.card, isSelected && st.cardSelected]}>
              {/* 색상 프리뷰 */}
              <View style={[st.colorPreview, { backgroundColor: skin.color + '22', borderColor: skin.color + '44' }]}>
                <View style={[st.colorCircle, { backgroundColor: skin.color }]} />
                <View style={[st.trailDot, { backgroundColor: skin.trailColor }]} />
                <View style={[st.flameDot,  { backgroundColor: skin.flameColor }]} />
                <Text style={st.skinIcon}>{skin.icon}</Text>
              </View>

              <View style={st.cardInfo}>
                <Text style={[st.skinName, isSelected && { color: skin.color }]}>{skin.label}</Text>
                <Text style={st.skinDesc}>{skin.desc}</Text>
                {skin.forPlane !== 'all' && (
                  <Text style={st.exclusive}>
                    {PLAYER_PLANES.find(p=>p.id===skin.forPlane)?.label ?? skin.forPlane} 전용
                  </Text>
                )}
              </View>

              {isSelected ? (
                <View style={[st.actionBtn, st.btnActive, { borderColor: skin.color }]}>
                  <Text style={[st.actionTxt, { color: skin.color }]}>✓ 적용 중</Text>
                </View>
              ) : isOwned ? (
                <TouchableOpacity style={[st.actionBtn, st.btnOwned]} onPress={() => handleSelect(skin.id)}>
                  <Text style={st.actionTxt}>선택</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[st.actionBtn, st.btnBuy, coins < skin.cost && st.btnPoor]}
                  onPress={() => handleBuy(skin.id)}>
                  <Text style={st.actionTxt}>
                    {isFree ? '무료' : `🪙 ${skin.cost}`}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}
        <View style={{ height: 80 }} />
      </ScrollView>

      <View style={st.banner}>
        <BannerAd unitId={AD_IDS.BANNER} size={BannerAdSize.BANNER} />
      </View>
    </SafeAreaView>
  );
}

const ACCENT = '#00CCFF';
const st = StyleSheet.create({
  root:   { flex:1, backgroundColor:'#020C18' },
  header: { flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal:16, paddingTop:8, paddingBottom:12, borderBottomWidth:1, borderBottomColor:'rgba(0,200,255,0.15)' },
  backBtn:{ padding:8 }, backTxt:{ color:'rgba(100,200,255,0.8)', fontSize:15 },
  title:  { color:'#FFF', fontSize:20, fontWeight:'900' },
  coinBadge:{ backgroundColor:'rgba(255,215,0,0.12)', paddingHorizontal:14, paddingVertical:6, borderRadius:20, borderWidth:1, borderColor:'rgba(255,215,0,0.3)' },
  coinTxt:{ color:'#FFD700', fontSize:14, fontWeight:'800' },

  preview:{ flexDirection:'row', margin:14, backgroundColor:'rgba(0,200,255,0.06)', borderRadius:16, padding:14, borderWidth:1, borderColor:'rgba(0,200,255,0.2)', gap:14, alignItems:'center' },
  previewPlane:{ width:80, alignItems:'center' },
  previewInfo: { flex:1, gap:3 },
  previewLabel:{ color:'rgba(160,200,255,0.55)', fontSize:11 },
  previewName: { color:'#FFF', fontSize:16, fontWeight:'900' },
  previewDesc: { color:'rgba(160,200,255,0.6)', fontSize:12 },
  colorDot:    { width:18, height:18, borderRadius:9, marginTop:4 },

  filterRow:{ flexDirection:'row', paddingHorizontal:14, gap:6, marginBottom:8, flexWrap:'wrap' },
  filterBtn:{ paddingHorizontal:12, paddingVertical:5, borderRadius:14, backgroundColor:'rgba(255,255,255,0.05)', borderWidth:1, borderColor:'rgba(255,255,255,0.08)' },
  filterActive:{ backgroundColor:'rgba(0,200,255,0.12)', borderColor:ACCENT },
  filterTxt:{ color:'rgba(160,200,255,0.6)', fontSize:11, fontWeight:'700' },

  grid:   { paddingHorizontal:14, gap:10 },
  card:   { flexDirection:'row', alignItems:'center', backgroundColor:'rgba(255,255,255,0.04)', borderRadius:14, padding:12, borderWidth:1, borderColor:'rgba(0,200,255,0.12)', gap:10 },
  cardSelected:{ borderColor:ACCENT, backgroundColor:'rgba(0,200,255,0.08)' },

  colorPreview:{ width:56, height:56, borderRadius:14, borderWidth:1, justifyContent:'center', alignItems:'center', gap:0, position:'relative' },
  colorCircle: { width:22, height:22, borderRadius:11 },
  trailDot:    { position:'absolute', top:6,  right:6,  width:8, height:8, borderRadius:4, opacity:0.8 },
  flameDot:    { position:'absolute', bottom:6,right:6, width:8, height:8, borderRadius:4, opacity:0.8 },
  skinIcon:    { position:'absolute', bottom:4, left:6, fontSize:14 },

  cardInfo: { flex:1, gap:2 },
  skinName: { color:'#FFF', fontSize:14, fontWeight:'800' },
  skinDesc: { color:'rgba(160,200,255,0.55)', fontSize:11 },
  exclusive:{ color:'rgba(255,180,0,0.7)', fontSize:10, fontWeight:'600' },

  actionBtn:{ paddingHorizontal:14, paddingVertical:9, borderRadius:16, alignItems:'center', minWidth:68 },
  btnBuy:   { backgroundColor:ACCENT, elevation:4 },
  btnOwned: { backgroundColor:'rgba(0,200,255,0.15)', borderWidth:1, borderColor:ACCENT },
  btnActive:{ backgroundColor:'transparent', borderWidth:1.5 },
  btnPoor:  { backgroundColor:'rgba(80,80,120,0.4)', elevation:0 },
  actionTxt:{ color:'#FFF', fontSize:12, fontWeight:'800' },
  banner:   { alignItems:'center', paddingBottom:4 },
});

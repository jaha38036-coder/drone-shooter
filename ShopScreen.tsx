import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

import { AD_IDS } from '../constants/ads';
import { PLAYER_PLANES, MAPS, UPGRADES, UPGRADE_COST, BOMB_COST } from '../constants/game';
import {
  getCoins, spendCoins, addCoins,
  getOwnedPlanes, buyPlane, getSelectedPlane, setSelectedPlane,
  getOwnedMaps, buyMap, getSelectedMap, setSelectedMap,
  getBombs, addBombs,
  getUpgrades, saveUpgrade, UpgradeMap,
} from '../utils/storage';
import { useRewardedAd } from '../utils/useAds';
import { soundManager } from '../utils/soundManager';
import { trackPurchase } from '../utils/analytics';
import PlayerPlane from '../components/PlayerPlane';

type Tab = 'plane' | 'map' | 'upgrade' | 'bomb';

export default function ShopScreen() {
  const router = useRouter();
  const [tab,       setTab]       = useState<Tab>('plane');
  const [coins,     setCoins]     = useState(0);
  const [bombs,     setBombs]     = useState(0);
  const [ownedPlanes, setOwnedPlanes] = useState<string[]>(['fighter']);
  const [selPlane,  setSelPlane]  = useState('fighter');
  const [ownedMaps, setOwnedMaps] = useState<string[]>(['ocean']);
  const [selMap,    setSelMap]    = useState('ocean');
  const [upgrades,  setUpgrades]  = useState<UpgradeMap>({ damage:0,firerate:0,hp:0,speed:0,missile:0,bomb:0 });
  const [loading,   setLoading]   = useState(true);

  // 광고 보고 코인 획득
  const { loaded: adLoaded, loading: adLoading, show: showCoinAd } = useRewardedAd(
    AD_IDS.REWARDED_COINS,
    async () => {
      await addCoins(80);
      setCoins(c => c + 80);
      soundManager.play('levelup');
      Alert.alert('🪙 획득!', '코인 80개를 받았습니다!');
    }
  );

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    const [c, b, op, sp, om, sm, ups] = await Promise.all([
      getCoins(), getBombs(), getOwnedPlanes(), getSelectedPlane(),
      getOwnedMaps(), getSelectedMap(), getUpgrades(),
    ]);
    setCoins(c); setBombs(b);
    setOwnedPlanes(op); setSelPlane(sp);
    setOwnedMaps(om); setSelMap(sm);
    setUpgrades(ups); setLoading(false);
  };

  // ── 기체 구매/선택 ─────────────────────────────────────────────
  const handlePlane = async (planeId: string, cost: number) => {
    soundManager.play('button');
    if (ownedPlanes.includes(planeId)) {
      await setSelectedPlane(planeId as any);
      setSelPlane(planeId);
      return;
    }
    if (coins < cost) { Alert.alert('코인 부족', `필요: 🪙${cost}\n현재: 🪙${coins}`); return; }
    Alert.alert('기체 구매', `🪙${cost} 코인으로 구매할까요?`, [
      { text: '취소', style: 'cancel' },
      { text: '구매', onPress: async () => {
        const ok = await spendCoins(cost);
        if (!ok) return;
        await buyPlane(planeId as any);
        await setSelectedPlane(planeId as any);
        setOwnedPlanes(p => [...p, planeId]);
        setSelPlane(planeId);
        setCoins(c => c - cost);
        soundManager.play('levelup');
      }},
    ]);
  };

  // ── 맵 구매/선택 ───────────────────────────────────────────────
  const handleMap = async (mapId: string, cost: number) => {
    soundManager.play('button');
    if (ownedMaps.includes(mapId)) {
      await setSelectedMap(mapId as any);
      setSelMap(mapId);
      return;
    }
    if (coins < cost) { Alert.alert('코인 부족', `필요: 🪙${cost}\n현재: 🪙${coins}`); return; }
    Alert.alert('맵 해금', `🪙${cost} 코인으로 해금할까요?`, [
      { text: '취소', style: 'cancel' },
      { text: '해금', onPress: async () => {
        const ok = await spendCoins(cost);
        if (!ok) return;
        await buyMap(mapId as any);
        await setSelectedMap(mapId as any);
        setOwnedMaps(m => [...m, mapId]);
        setSelMap(mapId);
        setCoins(c => c - cost);
        soundManager.play('levelup');
      }},
    ]);
  };

  // ── 업그레이드 ─────────────────────────────────────────────────
  const handleUpgrade = async (id: string, maxLevel: number, baseCost: number) => {
    soundManager.play('button');
    const cur = upgrades[id as keyof UpgradeMap];
    if (cur >= maxLevel) { Alert.alert('✅ 최대 레벨', '이미 최고 수준입니다!'); return; }
    const cost = UPGRADE_COST(baseCost, cur);
    if (coins < cost) { Alert.alert('코인 부족', `필요: 🪙${cost}\n현재: 🪙${coins}`); return; }
    const ok = await spendCoins(cost);
    if (!ok) return;
    const newLv = cur + 1;
    await saveUpgrade(id as any, newLv);
    setUpgrades(u => ({ ...u, [id]: newLv }));
    setCoins(c => c - cost);
    soundManager.play('levelup');
    Alert.alert('✅ 강화 완료!', `Lv.${newLv}로 업그레이드!`);
  };

  // ── 폭탄 구매 ──────────────────────────────────────────────────
  const handleBuyBomb = async (qty: number) => {
    soundManager.play('button');
    const cost = BOMB_COST * qty;
    if (coins < cost) { Alert.alert('코인 부족', `필요: 🪙${cost}`); return; }
    const ok = await spendCoins(cost);
    if (!ok) return;
    await addBombs(qty);
    setBombs(b => b + qty);
    setCoins(c => c - cost);
    soundManager.play('coin');
    Alert.alert('💣 구매 완료', `폭탄 ${qty}개 추가!`);
  };

  if (loading) return (
    <View style={[st.root, { justifyContent:'center', alignItems:'center' }]}>
      <ActivityIndicator color="#00CCFF" size="large" />
    </View>
  );

  return (
    <SafeAreaView style={st.root}>
      {/* 헤더 */}
      <View style={st.header}>
        <TouchableOpacity onPress={() => { soundManager.play('button'); router.back(); }} style={st.backBtn}>
          <Text style={st.backTxt}>← 뒤로</Text>
        </TouchableOpacity>
        <Text style={st.title}>🛒 격납고</Text>
        <View style={st.coinBadge}><Text style={st.coinTxt}>🪙 {coins}</Text></View>
      </View>

      {/* 탭 */}
      <View style={st.tabs}>
        {(['plane','map','upgrade','bomb'] as Tab[]).map(t => (
          <TouchableOpacity key={t} style={[st.tab, tab===t && st.tabActive]}
            onPress={() => { soundManager.play('button'); setTab(t); }}>
            <Text style={[st.tabTxt, tab===t && st.tabTxtActive]}>
              {t==='plane'?'✈️ 기체':t==='map'?'🗺️ 맵':t==='upgrade'?'⚙️ 강화':'💣 폭탄'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>

        {/* ── 광고 코인 획득 ──────────────────────────────────── */}
        <View style={st.adCard}>
          <Text style={st.adTitle}>📺 광고 보고 코인 획득</Text>
          <Text style={st.adSub}>광고 1회 시청 = 🪙 80 코인</Text>
          <TouchableOpacity style={[st.adBtn, !adLoaded && { opacity:0.5 }]}
            onPress={() => adLoaded ? showCoinAd() : Alert.alert('광고 로딩 중','잠시 후 다시 시도해주세요.')}>
            {adLoading ? <ActivityIndicator color="#fff"/> : <Text style={st.adBtnTxt}>▶ 광고 시청</Text>}
          </TouchableOpacity>
        </View>

        {/* ── 기체 탭 ───────────────────────────────────────── */}
        {tab === 'plane' && PLAYER_PLANES.map(p => {
          const owned = ownedPlanes.includes(p.id);
          const selected = selPlane === p.id;
          return (
            <View key={p.id} style={[st.card, selected && st.cardSelected]}>
              <View style={st.cardRow}>
                <View style={st.planePreview}>
                  <PlayerPlane planeId={p.id} size={44} color={p.color} hp={p.hp} maxHp={p.hp} />
                </View>
                <View style={st.cardInfo}>
                  <Text style={st.cardTitle}>{p.label}</Text>
                  <Text style={st.cardDesc}>{p.desc}</Text>
                  <View style={st.statsGrid}>
                    <StatChip icon="❤️" val={p.hp}       label="HP"   />
                    <StatChip icon="💨" val={p.speed}    label="속도" />
                    <StatChip icon="⚡" val={p.fireRate} label="ms"   />
                    <StatChip icon="🚀" val={p.missileCount} label="연발" />
                  </View>
                </View>
              </View>
              <TouchableOpacity
                style={[st.actionBtn, owned ? (selected ? st.btnSelected : st.btnOwned) : st.btnBuy]}
                onPress={() => handlePlane(p.id, p.cost)}
              >
                <Text style={st.actionBtnTxt}>
                  {owned ? (selected ? '✅ 출격 중' : '선택하기') : `🪙 ${p.cost} 구매`}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })}

        {/* ── 맵 탭 ─────────────────────────────────────────── */}
        {tab === 'map' && MAPS.map(m => {
          const owned   = ownedMaps.includes(m.id);
          const selected = selMap === m.id;
          return (
            <View key={m.id} style={[st.card, selected && st.cardSelected]}>
              <View style={[st.mapPreview, { backgroundColor: m.bgTop }]}>
                <View style={[st.mapMidLine, { backgroundColor: m.bgMid }]} />
                <Text style={st.mapEmoji}>{m.label.split(' ')[0]}</Text>
              </View>
              <View style={st.mapInfo}>
                <Text style={st.cardTitle}>{m.label}</Text>
                {m.wave && <Text style={st.cardDesc}>🌊 파도 효과</Text>}
              </View>
              <TouchableOpacity
                style={[st.actionBtn, owned ? (selected ? st.btnSelected : st.btnOwned) : st.btnBuy]}
                onPress={() => handleMap(m.id, m.cost)}
              >
                <Text style={st.actionBtnTxt}>
                  {owned ? (selected ? '✅ 현재 맵' : '선택하기') : `🪙 ${m.cost} 해금`}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })}

        {/* ── 강화 탭 ───────────────────────────────────────── */}
        {tab === 'upgrade' && UPGRADES.map(up => {
          const cur  = upgrades[up.id as keyof UpgradeMap];
          const full = cur >= up.maxLevel;
          const cost = UPGRADE_COST(up.baseCost, cur);
          const pct  = cur / up.maxLevel;
          return (
            <View key={up.id} style={st.card}>
              <View style={st.cardRow}>
                <View style={st.cardInfo}>
                  <Text style={st.cardTitle}>{up.label}</Text>
                  <Text style={st.cardDesc}>{up.desc}</Text>
                  <View style={st.barBg}>
                    <View style={[st.barFill, { width:`${pct*100}%` }]} />
                  </View>
                  <View style={st.levelDots}>
                    {Array.from({length: up.maxLevel}).map((_,i) => (
                      <View key={i} style={[st.dot, i<cur && st.dotFilled]} />
                    ))}
                  </View>
                </View>
                <Text style={[st.levelBadge, full && { color:'#00FF88' }]}>
                  {full ? 'MAX' : `${cur}/${up.maxLevel}`}
                </Text>
              </View>
              <TouchableOpacity
                style={[st.actionBtn, full ? st.btnSelected : coins<cost ? st.btnPoor : st.btnBuy]}
                onPress={() => handleUpgrade(up.id, up.maxLevel, up.baseCost)}
                disabled={full}
              >
                <Text style={st.actionBtnTxt}>
                  {full ? '✅ 최대 레벨' : `🪙 ${cost} 강화`}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })}

        {/* ── 폭탄 탭 ───────────────────────────────────────── */}
        {tab === 'bomb' && (
          <>
            <View style={st.bombInfoCard}>
              <Text style={st.bombBig}>💣</Text>
              <Text style={st.bombTitle}>화면 폭탄</Text>
              <Text style={st.bombDesc}>
                사용 시 화면의 모든 적을 즉시 격파!{'\n'}
                HUD 우측 하단의 💣 버튼으로 사용
              </Text>
              <Text style={st.bombStock}>보유 폭탄: <Text style={{color:'#FF8800',fontWeight:'900'}}>{bombs}개</Text></Text>
            </View>

            {[
              { qty:1, discount:0   },
              { qty:3, discount:10  },
              { qty:5, discount:20  },
            ].map(({ qty, discount }) => {
              const baseCost = BOMB_COST * qty;
              const finalCost = Math.round(baseCost * (1-discount/100));
              return (
                <TouchableOpacity key={qty} style={st.bombCard} onPress={() => handleBuyBomb(qty)}>
                  <View style={st.bombLeft}>
                    <Text style={st.bombQty}>💣 × {qty}</Text>
                    {discount > 0 && <View style={st.discountBadge}><Text style={st.discountTxt}>{discount}% 할인</Text></View>}
                  </View>
                  <View style={st.bombRight}>
                    {discount > 0 && <Text style={st.origPrice}>🪙 {baseCost}</Text>}
                    <Text style={st.finalPrice}>🪙 {finalCost}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </>
        )}

        <View style={{ height: 80 }} />
      </ScrollView>

      <View style={st.banner}>
        <BannerAd unitId={AD_IDS.BANNER} size={BannerAdSize.BANNER} />
      </View>
    </SafeAreaView>
  );
}

function StatChip({ icon, val, label }: { icon:string; val:number; label:string }) {
  return (
    <View style={{ alignItems:'center', marginRight:10 }}>
      <Text style={{ color:'#FFF', fontSize:12, fontWeight:'700' }}>{icon} {val}</Text>
      <Text style={{ color:'rgba(160,200,255,0.5)', fontSize:9 }}>{label}</Text>
    </View>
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
  tabs:   { flexDirection:'row', paddingHorizontal:12, paddingVertical:8, gap:6 },
  tab:    { flex:1, paddingVertical:8, borderRadius:20, alignItems:'center', backgroundColor:'rgba(255,255,255,0.05)', borderWidth:1, borderColor:'rgba(255,255,255,0.1)' },
  tabActive:{ backgroundColor:ACCENT+'30', borderColor:ACCENT },
  tabTxt: { color:'rgba(160,200,255,0.6)', fontSize:11, fontWeight:'700' },
  tabTxtActive:{ color:ACCENT, fontWeight:'900' },
  scroll: { padding:14, gap:12 },
  adCard: { backgroundColor:'rgba(98,0,234,0.18)', borderRadius:16, padding:16, borderWidth:1, borderColor:'rgba(150,50,255,0.3)', alignItems:'center', gap:8 },
  adTitle:{ color:'#CC88FF', fontSize:15, fontWeight:'800' },
  adSub:  { color:'rgba(200,180,255,0.65)', fontSize:13 },
  adBtn:  { backgroundColor:'#6200EA', paddingHorizontal:36, paddingVertical:10, borderRadius:22, minWidth:150, alignItems:'center' },
  adBtnTxt:{ color:'#FFF', fontSize:15, fontWeight:'800' },
  card:   { backgroundColor:'rgba(255,255,255,0.04)', borderRadius:16, padding:14, borderWidth:1, borderColor:'rgba(0,200,255,0.15)', gap:10 },
  cardSelected:{ borderColor:ACCENT, borderWidth:2, backgroundColor:'rgba(0,200,255,0.06)' },
  cardRow:{ flexDirection:'row', gap:12, alignItems:'flex-start' },
  planePreview:{ width:56, alignItems:'center', paddingTop:4 },
  cardInfo:{ flex:1, gap:4 },
  cardTitle:{ color:'#FFF', fontSize:16, fontWeight:'800' },
  cardDesc: { color:'rgba(160,210,255,0.6)', fontSize:12 },
  statsGrid:{ flexDirection:'row', flexWrap:'wrap', marginTop:4 },
  barBg:  { height:6, backgroundColor:'rgba(255,255,255,0.08)', borderRadius:3, overflow:'hidden', marginTop:6 },
  barFill:{ height:6, backgroundColor:ACCENT, borderRadius:3 },
  levelDots:{ flexDirection:'row', gap:5, marginTop:6 },
  dot:    { width:10, height:10, borderRadius:5, backgroundColor:'rgba(255,255,255,0.1)', borderWidth:1, borderColor:'rgba(0,200,255,0.2)' },
  dotFilled:{ backgroundColor:ACCENT },
  levelBadge:{ color:ACCENT, fontSize:13, fontWeight:'700', minWidth:36, textAlign:'right' },
  actionBtn:{ paddingVertical:11, borderRadius:22, alignItems:'center', elevation:4 },
  btnBuy:   { backgroundColor:ACCENT },
  btnOwned: { backgroundColor:'rgba(0,200,255,0.15)', borderWidth:1, borderColor:ACCENT },
  btnSelected:{ backgroundColor:'rgba(0,255,100,0.15)', borderWidth:1, borderColor:'#00FF88' },
  btnPoor:  { backgroundColor:'rgba(80,80,120,0.4)', elevation:0 },
  actionBtnTxt:{ color:'#FFF', fontSize:14, fontWeight:'800' },
  mapPreview:{ height:70, borderRadius:10, overflow:'hidden', justifyContent:'center', alignItems:'center', marginBottom:8 },
  mapMidLine:{ position:'absolute', bottom:'30%', left:0, right:0, height:15, opacity:0.6 },
  mapEmoji:{ fontSize:28 },
  mapInfo:{ marginBottom:4 },
  bombInfoCard:{ backgroundColor:'rgba(255,80,0,0.1)', borderRadius:16, padding:20, borderWidth:1, borderColor:'rgba(255,120,0,0.3)', alignItems:'center', gap:6 },
  bombBig:  { fontSize:48 },
  bombTitle:{ color:'#FF8800', fontSize:18, fontWeight:'900' },
  bombDesc: { color:'rgba(200,180,160,0.75)', fontSize:13, textAlign:'center', lineHeight:20 },
  bombStock:{ color:'rgba(200,200,200,0.8)', fontSize:14, marginTop:4 },
  bombCard: { backgroundColor:'rgba(255,255,255,0.05)', borderRadius:14, padding:16, borderWidth:1, borderColor:'rgba(255,120,0,0.25)', flexDirection:'row', justifyContent:'space-between', alignItems:'center' },
  bombLeft: { gap:4 },
  bombRight:{ alignItems:'flex-end' },
  bombQty:  { color:'#FFF', fontSize:18, fontWeight:'800' },
  discountBadge:{ backgroundColor:'#FF4400', paddingHorizontal:8, paddingVertical:2, borderRadius:10 },
  discountTxt:  { color:'#FFF', fontSize:11, fontWeight:'800' },
  origPrice:{ color:'rgba(200,200,200,0.4)', fontSize:12, textDecorationLine:'line-through' },
  finalPrice:{ color:'#FFD700', fontSize:16, fontWeight:'900' },
  banner:{ alignItems:'center', paddingBottom:4 },
});

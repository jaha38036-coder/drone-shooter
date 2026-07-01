import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

import { AD_IDS } from '../constants/ads';
import {
  fetchTopLeaderboard, LeaderboardEntry,
  getNickname, setNickname, getUID,
} from '../utils/leaderboard';
import { getHighScore, getKillsTotal } from '../utils/storage';
import { soundManager } from '../utils/soundManager';

export default function LeaderboardScreen() {
  const router = useRouter();
  const [entries,    setEntries]    = useState<LeaderboardEntry[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [myScore,    setMyScore]    = useState(0);
  const [myNickname, setMyNickname] = useState('');
  const [myUID,      setMyUID]      = useState('');
  const [showEdit,   setShowEdit]   = useState(false);
  const [editName,   setEditName]   = useState('');
  const [tab,        setTab]        = useState<'global'|'mine'>('global');

  useEffect(() => {
    init();
  }, []);

  const init = async () => {
    const [top, hs, nick, uid] = await Promise.all([
      fetchTopLeaderboard(),
      getHighScore(),
      getNickname(),
      getUID(),
    ]);
    setEntries(top);
    setMyScore(hs);
    setMyNickname(nick);
    setMyUID(uid);
    setLoading(false);
  };

  const handleSaveName = async () => {
    const clean = editName.trim().slice(0, 12);
    if (!clean) { Alert.alert('오류', '닉네임을 입력해주세요.'); return; }
    await setNickname(clean);
    setMyNickname(clean);
    setShowEdit(false);
    soundManager.play('levelup');
  };

  const myEntry = entries.find(e => e.uid === myUID);
  const myRank  = myEntry ? myEntry.rank : entries.length + 1;

  const renderItem = ({ item }: { item: LeaderboardEntry }) => {
    const isMe = item.uid === myUID;
    const rankColor =
      item.rank === 1 ? '#FFD700' :
      item.rank === 2 ? '#C0C0C0' :
      item.rank === 3 ? '#CD7F32' : '#FFFFFF';
    const rankEmoji = item.rank === 1 ? '🥇' : item.rank === 2 ? '🥈' : item.rank === 3 ? '🥉' : `#${item.rank}`;

    return (
      <View style={[styles.row, isMe && styles.myRow]}>
        <Text style={[styles.rank, { color: rankColor }]}>{rankEmoji}</Text>
        <View style={styles.rowInfo}>
          <Text style={[styles.nickname, isMe && { color: '#00FFAA' }]}>
            {item.nickname} {isMe ? '👈 나' : ''}
          </Text>
          <Text style={styles.rowSub}>✈️{item.kills}격추  🌊W{item.wave}  {item.planeId}</Text>
        </View>
        <Text style={[styles.scoreVal, { color: rankColor }]}>{item.score.toLocaleString()}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.root}>
      {/* 헤더 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => { soundManager.play('button'); router.back(); }} style={styles.backBtn}>
          <Text style={styles.backTxt}>← 뒤로</Text>
        </TouchableOpacity>
        <Text style={styles.title}>🏆 글로벌 랭킹</Text>
        <TouchableOpacity style={styles.editBtn} onPress={() => { setEditName(myNickname); setShowEdit(true); }}>
          <Text style={styles.editTxt}>✏️</Text>
        </TouchableOpacity>
      </View>

      {/* 내 순위 요약 */}
      <View style={styles.myCard}>
        <View style={styles.myLeft}>
          <Text style={styles.myNick}>{myNickname}</Text>
          <Text style={styles.mySub}>내 최고 점수</Text>
        </View>
        <View style={styles.myRight}>
          <Text style={styles.myScore}>{myScore.toLocaleString()}</Text>
          <Text style={styles.myRank}>전체 #{myRank}</Text>
        </View>
      </View>

      {/* 탭 */}
      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, tab==='global'&&styles.tabActive]}
          onPress={() => setTab('global')}>
          <Text style={[styles.tabTxt, tab==='global'&&styles.tabTxtActive]}>🌍 전체 순위</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab==='mine'&&styles.tabActive]}
          onPress={() => setTab('mine')}>
          <Text style={[styles.tabTxt, tab==='mine'&&styles.tabTxtActive]}>📊 내 기록</Text>
        </TouchableOpacity>
      </View>

      {/* 랭킹 목록 */}
      {tab === 'global' ? (
        loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color="#00CCFF" size="large" />
            <Text style={styles.loadingTxt}>순위 불러오는 중...</Text>
          </View>
        ) : (
          <FlatList
            data={entries}
            keyExtractor={e => e.uid}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <Text style={styles.emptyTxt}>아직 기록이 없습니다.\n게임을 플레이해서 순위에 올라보세요!</Text>
            }
          />
        )
      ) : (
        <MyStats myScore={myScore} myNickname={myNickname} myRank={myRank} />
      )}

      {/* 닉네임 편집 모달 */}
      <Modal visible={showEdit} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>✏️ 닉네임 변경</Text>
            <Text style={styles.modalSub}>최대 12자, 한글/영문/숫자</Text>
            <TextInput
              style={styles.nameInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="닉네임 입력..."
              placeholderTextColor="rgba(100,160,255,0.4)"
              maxLength={12}
              autoFocus
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancel}
                onPress={() => setShowEdit(false)}>
                <Text style={styles.modalCancelTxt}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSave} onPress={handleSaveName}>
                <Text style={styles.modalSaveTxt}>저장</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <View style={styles.banner}>
        <BannerAd unitId={AD_IDS.BANNER} size={BannerAdSize.BANNER} />
      </View>
    </SafeAreaView>
  );
}

function MyStats({ myScore, myNickname, myRank }: { myScore:number; myNickname:string; myRank:number }) {
  const [stats, setStats] = useState({ kills:0, wave:0 });
  useEffect(() => {
    getKillsTotal().then(k => setStats(s => ({ ...s, kills:k })));
  }, []);

  return (
    <View style={styles.myStats}>
      {[
        { label:'파일럿',   val:myNickname,              color:'#00FFAA' },
        { label:'글로벌 순위', val:`#${myRank}`,          color:'#FFD700' },
        { label:'최고 점수', val:myScore.toLocaleString(), color:'#FFFFFF' },
        { label:'총 격추',  val:`${stats.kills}기`,       color:'#FF8888' },
      ].map(s => (
        <View key={s.label} style={styles.statRow}>
          <Text style={styles.statLabel}>{s.label}</Text>
          <Text style={[styles.statVal, { color: s.color }]}>{s.val}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root:    { flex:1, backgroundColor:'#020C18' },
  header:  { flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal:16, paddingTop:8, paddingBottom:12, borderBottomWidth:1, borderBottomColor:'rgba(0,200,255,0.15)' },
  backBtn: { padding:8 }, backTxt:{ color:'rgba(100,200,255,0.8)', fontSize:15 },
  title:   { color:'#FFF', fontSize:20, fontWeight:'900' },
  editBtn: { padding:8 }, editTxt:{ fontSize:18 },
  myCard:  { flexDirection:'row', justifyContent:'space-between', alignItems:'center', margin:12, padding:14, backgroundColor:'rgba(0,200,255,0.1)', borderRadius:14, borderWidth:1, borderColor:'rgba(0,200,255,0.3)' },
  myLeft:  { gap:2 },
  myNick:  { color:'#00FFAA', fontSize:16, fontWeight:'900' },
  mySub:   { color:'rgba(160,210,255,0.6)', fontSize:11 },
  myRight: { alignItems:'flex-end' },
  myScore: { color:'#FFD700', fontSize:22, fontWeight:'900' },
  myRank:  { color:'rgba(160,210,255,0.7)', fontSize:12 },
  tabs:    { flexDirection:'row', paddingHorizontal:12, gap:8, marginBottom:6 },
  tab:     { flex:1, paddingVertical:8, borderRadius:20, alignItems:'center', backgroundColor:'rgba(255,255,255,0.04)', borderWidth:1, borderColor:'rgba(255,255,255,0.08)' },
  tabActive:{ backgroundColor:'rgba(0,200,255,0.2)', borderColor:'#00CCFF' },
  tabTxt:  { color:'rgba(160,200,255,0.6)', fontSize:13, fontWeight:'700' },
  tabTxtActive:{ color:'#00CCFF', fontWeight:'900' },
  list:    { paddingHorizontal:12, paddingBottom:20, gap:6 },
  row:     { flexDirection:'row', alignItems:'center', backgroundColor:'rgba(255,255,255,0.04)', borderRadius:12, padding:12, borderWidth:1, borderColor:'rgba(0,200,255,0.1)', gap:10 },
  myRow:   { backgroundColor:'rgba(0,255,170,0.07)', borderColor:'rgba(0,255,170,0.3)' },
  rank:    { fontSize:16, fontWeight:'900', minWidth:36, textAlign:'center' },
  rowInfo: { flex:1, gap:2 },
  nickname:{ color:'#FFF', fontSize:14, fontWeight:'700' },
  rowSub:  { color:'rgba(160,200,255,0.5)', fontSize:10 },
  scoreVal:{ fontSize:16, fontWeight:'900', textAlign:'right' },
  loadingWrap:{ flex:1, justifyContent:'center', alignItems:'center', gap:12 },
  loadingTxt: { color:'rgba(160,200,255,0.6)', fontSize:14 },
  emptyTxt:   { color:'rgba(160,200,255,0.5)', textAlign:'center', marginTop:60, fontSize:14, lineHeight:22 },
  myStats:    { padding:20, gap:14 },
  statRow:    { flexDirection:'row', justifyContent:'space-between', paddingVertical:8, borderBottomWidth:1, borderBottomColor:'rgba(0,200,255,0.1)' },
  statLabel:  { color:'rgba(160,200,255,0.6)', fontSize:14 },
  statVal:    { fontSize:15, fontWeight:'800' },
  modalBg:    { flex:1, backgroundColor:'rgba(0,0,0,0.75)', justifyContent:'center', alignItems:'center' },
  modalBox:   { backgroundColor:'#0D1E35', borderRadius:20, padding:24, width:'82%', alignItems:'center', borderWidth:1, borderColor:'rgba(0,200,255,0.25)', gap:10 },
  modalTitle: { color:'#FFF', fontSize:18, fontWeight:'900' },
  modalSub:   { color:'rgba(160,200,255,0.5)', fontSize:12 },
  nameInput:  { width:'100%', backgroundColor:'rgba(0,200,255,0.08)', borderRadius:12, borderWidth:1, borderColor:'rgba(0,200,255,0.3)', padding:12, color:'#FFF', fontSize:16, textAlign:'center', marginVertical:6 },
  modalBtns:  { flexDirection:'row', gap:12, marginTop:4 },
  modalCancel:{ paddingHorizontal:24, paddingVertical:11, borderRadius:20, borderWidth:1, borderColor:'rgba(160,200,255,0.3)' },
  modalCancelTxt:{ color:'rgba(160,200,255,0.7)', fontSize:14 },
  modalSave:  { backgroundColor:'#00AAFF', paddingHorizontal:32, paddingVertical:11, borderRadius:20 },
  modalSaveTxt:{ color:'#FFF', fontSize:14, fontWeight:'800' },
  banner:     { alignItems:'center', paddingBottom:4 },
});

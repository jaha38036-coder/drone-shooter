import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { AD_IDS } from './constants/ads';
import { SW, SH, PLAYER_PLANES } from './constants/game';
import { getHighScore, getCoins, getKillsTotal, getSelectedPlane, getSelectedMap, getBombs } from './utils/storage';
import { soundManager } from './utils/soundManager';
import { trackFirstOpen } from './utils/analytics';
import { getDailyRewardInfo, claimDailyReward, DailyRewardInfo } from './utils/dailyReward';
import { getDailyProgress } from './utils/storage';
import { getDifficulty, setDifficulty, DifficultyLevel, DIFFICULTIES } from './utils/difficulty';
import { getSelectedSkin, getSkinById } from './utils/skinSystem';
import { hapticButton, hapticSuccess } from './utils/haptics';
import PlayerPlane from './components/PlayerPlane';
import EnemyPlane  from './components/EnemyPlane';
import DailyRewardModal from './components/DailyRewardModal';
import DifficultySelector from './components/DifficultySelector';

const FIRST_KEY = 'first_launch_v5';

export default function HomeScreen() {
  const router = useRouter();
  const [highScore, setHighScore] = useState(0);
  const [coins,     setCoins]     = useState(0);
  const [kills,     setKills]     = useState(0);
  const [bombs,     setBombs]     = useState(3);
  const [selPlane,  setSelPlane]  = useState('fighter');
  const [selMap,    setSelMap]    = useState('ocean');
  const [selSkin,   setSelSkin]   = useState('default');
  const [muted,     setMuted]     = useState(false);
  const [ready,     setReady]     = useState(false);
  const [difficulty,setDifficulty2] = useState<DifficultyLevel>('normal');
  const [showDiff,  setShowDiff]  = useState(false);
  // 일일 보상
  const [dailyInfo,    setDailyInfo]    = useState<DailyRewardInfo|null>(null);
  const [showDaily,    setShowDaily]    = useState(false);
  // 미션 오늘 진행률
  const [missionDone,  setMissionDone]  = useState(0);
  const [missionTotal, setMissionTotal] = useState(8);

  const floatAnim = useRef(new Animated.Value(0)).current;
  const glowAnim  = useRef(new Animated.Value(0)).current;
  const scanAnim  = useRef(new Animated.Value(0)).current;
  const enemy1X   = useRef(new Animated.Value(-80)).current;
  const enemy2X   = useRef(new Animated.Value(SW+80)).current;
  const dailyPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => { init(); startAnims(); }, []);

  const init = async () => {
    await soundManager.init();
    setMuted(soundManager.getMuted());
    const [hs,c,k,sp,sm,b,info,diff,skin,missionProg] = await Promise.all([
      getHighScore(), getCoins(), getKillsTotal(),
      getSelectedPlane(), getSelectedMap(), getBombs(),
      getDailyRewardInfo(), getDifficulty(), getSelectedSkin(),
      getDailyProgress(),
    ]);
    setHighScore(hs); setCoins(c); setKills(k);
    setSelPlane(sp); setSelMap(sm); setBombs(b);
    setDailyInfo(info); setDifficulty2(diff); setSelSkin(skin);
    const done = Object.keys(missionProg).length;
    setMissionDone(done);
    setReady(true);
    soundManager.playBGM();
    const isFirst = !(await AsyncStorage.getItem(FIRST_KEY));
    if (isFirst) { await AsyncStorage.setItem(FIRST_KEY,'1'); trackFirstOpen(); }
    if (info.canClaim) setTimeout(() => setShowDaily(true), 700);
  };

  const startAnims = () => {
    Animated.loop(Animated.sequence([
      Animated.timing(floatAnim,{toValue:-18,duration:1700,easing:Easing.inOut(Easing.sin),useNativeDriver:true}),
      Animated.timing(floatAnim,{toValue:0,  duration:1700,easing:Easing.inOut(Easing.sin),useNativeDriver:true}),
    ])).start();
    Animated.loop(Animated.sequence([
      Animated.timing(glowAnim,{toValue:1,duration:1200,useNativeDriver:true}),
      Animated.timing(glowAnim,{toValue:0,duration:1200,useNativeDriver:true}),
    ])).start();
    Animated.loop(Animated.timing(scanAnim,{toValue:SH,duration:3500,easing:Easing.linear,useNativeDriver:true})).start();
    Animated.loop(Animated.sequence([
      Animated.timing(enemy1X,{toValue:SW+80,duration:4200,easing:Easing.linear,useNativeDriver:true}),
      Animated.timing(enemy1X,{toValue:-80,duration:0,useNativeDriver:true}),
    ])).start();
    Animated.loop(Animated.sequence([
      Animated.timing(enemy2X,{toValue:-80,duration:5500,easing:Easing.linear,useNativeDriver:true}),
      Animated.timing(enemy2X,{toValue:SW+80,duration:0,useNativeDriver:true}),
    ])).start();
    Animated.loop(Animated.sequence([
      Animated.timing(dailyPulse,{toValue:1.25,duration:600,useNativeDriver:true}),
      Animated.timing(dailyPulse,{toValue:1.0, duration:600,useNativeDriver:true}),
    ])).start();
  };

  const handleClaim = useCallback(async () => {
    const reward = await claimDailyReward();
    if (!reward) return;
    hapticSuccess(); soundManager.play('levelup'); setShowDaily(false);
    const [c,info] = await Promise.all([getCoins(), getDailyRewardInfo()]);
    setCoins(c); setDailyInfo(info);
    Alert.alert(`🎁 ${reward.icon} 보상 지급!`, `${reward.label}!\n내일도 접속하면 더 큰 보상을 받아요!`);
  }, []);

  const handleDiffChange = async (d: DifficultyLevel) => {
    await setDifficulty(d); setDifficulty2(d); hapticButton();
  };

  const goPlay = () => {
    hapticButton(); soundManager.play('button');
    router.push({ pathname:'/screens/GameScreen', params:{ mapId:selMap, planeId:selPlane, skinId:selSkin, difficulty } });
  };

  const glowOp = glowAnim.interpolate({ inputRange:[0,1], outputRange:[0.5,1.0] });
  const planeDef = PLAYER_PLANES.find(p=>p.id===selPlane) ?? PLAYER_PLANES[0];
  const skinDef  = getSkinById(selSkin);
  const diffCfg  = DIFFICULTIES[difficulty];
  const missionPct = missionDone/missionTotal;

  if (!ready) return <View style={st.root}/>;

  return (
    <View style={st.root}>
      {Array.from({length:10}).map((_,i)=><View key={`h${i}`} style={[st.grid,st.gridH,{top:(i+1)*(SH/11)}]}/>)}
      {Array.from({length:6}).map((_,i)=><View key={`v${i}`} style={[st.grid,st.gridV,{left:(i+1)*(SW/7)}]}/>)}
      <Animated.View style={[st.scan,{transform:[{translateY:scanAnim}]}]}/>
      <Animated.View style={[st.bgEnemy,{top:150,transform:[{translateX:enemy1X}]}]}><EnemyPlane type="fighter" size={26} hp={60} maxHp={60}/></Animated.View>
      <Animated.View style={[st.bgEnemy,{top:220,transform:[{translateX:enemy2X}]}]}><EnemyPlane type="drone" size={22} hp={30} maxHp={30}/></Animated.View>

      <SafeAreaView style={st.safe}>
        {/* 상단 바 */}
        <View style={st.topBar}>
          <View style={st.chip}><Text style={st.chipTxt}>🏆 {highScore.toLocaleString()}</Text></View>
          <View style={st.chip}><Text style={st.chipTxt}>✈️ {kills.toLocaleString()}</Text></View>
          <View style={[st.chip,{borderColor:'rgba(255,215,0,0.3)'}]}><Text style={[st.chipTxt,{color:'#FFD700'}]}>🪙 {coins}</Text></View>
          {/* 일일 보상 버튼 */}
          <TouchableOpacity style={st.dailyBtn} onPress={()=>{hapticButton();setShowDaily(true);}}>
            <Text style={{fontSize:18}}>🎁</Text>
            {dailyInfo?.canClaim && (
              <Animated.View style={[st.dot,{transform:[{scale:dailyPulse}]}]}/>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={st.soundBtn} onPress={async()=>{const n=!muted;await soundManager.setMuted(n);setMuted(n);}}>
            <Text style={{fontSize:16}}>{muted?'🔇':'🔊'}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={{flex:1}} contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
          {/* 타이틀 */}
          <View style={st.titleWrap}>
            <Text style={st.titleSub}>— AERIAL COMBAT GAME —</Text>
            <Animated.Text style={[st.title,{opacity:glowOp}]}>드론 슈터</Animated.Text>
            <Text style={st.titleEn}>DRONE SHOOTER</Text>
          </View>

          {/* 비행기 */}
          <Animated.View style={[st.planeWrap,{transform:[{translateY:floatAnim}]}]}>
            <Animated.View style={{opacity:glowOp}}>
              <PlayerPlane planeId={selPlane} size={88} color={skinDef.color} trailColor={skinDef.trailColor} flameColor={skinDef.flameColor} hp={planeDef.hp} maxHp={planeDef.hp}/>
            </Animated.View>
            <View style={st.thrusters}>
              <View style={[st.thruster,{backgroundColor:skinDef.flameColor}]}/>
              <View style={[st.thruster,{width:8,backgroundColor:skinDef.flameColor}]}/>
              <View style={[st.thruster,{backgroundColor:skinDef.flameColor}]}/>
            </View>
          </Animated.View>

          {/* 현재 선택 정보 */}
          <View style={st.selBar}>
            <Text style={st.selLbl}>기체</Text><Text style={st.selVal}>{planeDef.label}</Text>
            <View style={st.selDiv}/>
            <Text style={st.selLbl}>스킨</Text><Text style={[st.selVal,{color:skinDef.color}]}>{skinDef.icon}</Text>
            <View style={st.selDiv}/>
            <Text style={st.selLbl}>폭탄</Text><Text style={[st.selVal,{color:'#FF8800'}]}>💣×{bombs}</Text>
            <View style={st.selDiv}/>
            <Text style={st.selLbl}>난이도</Text><Text style={st.selVal}>{diffCfg.icon}</Text>
          </View>

          {/* 일일 미션 진행 바 (강하게 노출) */}
          <TouchableOpacity style={st.missionCard} onPress={()=>router.push('/screens/MissionsScreen')}>
            <View style={st.missionHeader}>
              <Text style={st.missionTitle}>📅 오늘의 미션</Text>
              <Text style={st.missionCount}>{missionDone}/{missionTotal} 완료</Text>
            </View>
            <View style={st.missionBarBg}>
              <View style={[st.missionBarFill,{width:`${missionPct*100}%`}]}/>
            </View>
            <Text style={st.missionCta}>미션 완료 → 코인 보상! →</Text>
          </TouchableOpacity>

          {/* 출석 스트릭 */}
          {dailyInfo && dailyInfo.streak>0 && (
            <View style={st.streakBar}>
              <Text style={st.streakTxt}>🔥 {dailyInfo.streak}일 연속 출석!</Text>
              <Text style={st.streakSub}>{dailyInfo.canClaim?'오늘 보상 대기 중!':` ${dailyInfo.hoursLeft}h 후`}</Text>
            </View>
          )}

          {/* 난이도 선택 */}
          <View style={st.sectionCard}>
            <TouchableOpacity style={st.sectionHeader} onPress={()=>setShowDiff(v=>!v)}>
              <Text style={st.sectionTitle}>⚔️ 난이도: {diffCfg.label} {diffCfg.icon}</Text>
              <Text style={st.sectionArrow}>{showDiff?'▲':'▼'}</Text>
            </TouchableOpacity>
            {showDiff && <DifficultySelector selected={difficulty} onChange={handleDiffChange}/>}
          </View>

          {/* 메인 버튼 */}
          <TouchableOpacity style={st.btnPlay} onPress={goPlay}>
            <Text style={st.btnPlayTxt}>🛩️  출격!</Text>
          </TouchableOpacity>

          <View style={st.btnRow}>
            <TouchableOpacity style={st.btnSub} onPress={()=>{hapticButton();router.push('/screens/ShopScreen');}}>
              <Text style={st.btnSubIcon}>🛒</Text><Text style={st.btnSubTxt}>격납고</Text>
            </TouchableOpacity>
            <TouchableOpacity style={st.btnSub} onPress={()=>{hapticButton();router.push('/screens/SkinScreen');}}>
              <Text style={st.btnSubIcon}>🎨</Text><Text style={st.btnSubTxt}>스킨</Text>
            </TouchableOpacity>
            <TouchableOpacity style={st.btnSub} onPress={()=>{hapticButton();router.push('/screens/LeaderboardScreen');}}>
              <Text style={st.btnSubIcon}>🏆</Text><Text style={st.btnSubTxt}>랭킹</Text>
            </TouchableOpacity>
            <TouchableOpacity style={st.btnSub} onPress={()=>{hapticButton();router.push('/screens/MissionsScreen');}}>
              <Text style={st.btnSubIcon}>🎯</Text><Text style={st.btnSubTxt}>미션</Text>
            </TouchableOpacity>
          </View>

          {/* 힌트 */}
          <View style={st.hint}>
            <Text style={st.hintTitle}>✈️ HOW TO PLAY</Text>
            <Text style={st.hintLine}>👆 드래그 → 기체 이동  ·  🔫 자동 발사</Text>
            <Text style={st.hintLine}>💣 우하단 버튼 → 전체 폭격 (카타르시스!)</Text>
            <Text style={st.hintLine}>📺 광고 → 부활 / 점수 2배 / 코인 획득</Text>
          </View>

          <View style={{height:80}}/>
        </ScrollView>

        <View style={st.banner}><BannerAd unitId={AD_IDS.BANNER} size={BannerAdSize.BANNER}/></View>
      </SafeAreaView>

      <DailyRewardModal visible={showDaily} info={dailyInfo} onClaim={handleClaim} onClose={()=>setShowDaily(false)}/>
    </View>
  );
}

const st = StyleSheet.create({
  root:{flex:1,backgroundColor:'#001122'},
  grid:{position:'absolute',backgroundColor:'rgba(0,200,255,0.055)'},
  gridH:{left:0,right:0,height:1},gridV:{top:0,bottom:0,width:1},
  scan:{position:'absolute',left:0,right:0,height:2,backgroundColor:'rgba(0,200,255,0.1)'},
  bgEnemy:{position:'absolute',opacity:0.22},
  safe:{flex:1},
  scroll:{padding:16,gap:12,alignItems:'center'},
  topBar:{flexDirection:'row',alignItems:'center',paddingHorizontal:12,paddingTop:6,gap:6,width:'100%'},
  chip:{backgroundColor:'rgba(0,200,255,0.1)',borderRadius:14,paddingHorizontal:9,paddingVertical:5,borderWidth:1,borderColor:'rgba(0,200,255,0.22)'},
  chipTxt:{color:'rgba(200,240,255,0.9)',fontSize:11,fontWeight:'800'},
  dailyBtn:{width:36,height:36,borderRadius:18,backgroundColor:'rgba(255,215,0,0.15)',justifyContent:'center',alignItems:'center',borderWidth:1,borderColor:'rgba(255,215,0,0.3)',position:'relative'},
  dot:{position:'absolute',top:1,right:1,width:11,height:11,borderRadius:5.5,backgroundColor:'#FF3333',borderWidth:1.5,borderColor:'#FFF'},
  soundBtn:{width:36,height:36,borderRadius:18,backgroundColor:'rgba(0,200,255,0.1)',justifyContent:'center',alignItems:'center',borderWidth:1,borderColor:'rgba(0,200,255,0.25)',marginLeft:'auto'},
  titleWrap:{alignItems:'center'},
  titleSub:{color:'rgba(0,200,255,0.55)',fontSize:10,letterSpacing:4,fontWeight:'700',marginBottom:3},
  title:{color:'#FFF',fontSize:42,fontWeight:'900',letterSpacing:3,textShadowColor:'#00CCFF',textShadowOffset:{width:0,height:0},textShadowRadius:22},
  titleEn:{color:'rgba(0,200,255,0.45)',fontSize:12,letterSpacing:6,fontWeight:'700',marginTop:2},
  planeWrap:{alignItems:'center'},
  thrusters:{flexDirection:'row',gap:11,justifyContent:'center',marginTop:2},
  thruster:{width:5,height:13,borderRadius:3,opacity:0.88,shadowOffset:{width:0,height:0},shadowOpacity:1,shadowRadius:5},
  selBar:{flexDirection:'row',alignItems:'center',backgroundColor:'rgba(0,200,255,0.07)',borderRadius:14,paddingHorizontal:14,paddingVertical:7,borderWidth:1,borderColor:'rgba(0,200,255,0.18)',gap:5,width:'100%'},
  selLbl:{color:'rgba(100,180,255,0.5)',fontSize:10},
  selVal:{color:'rgba(200,240,255,0.9)',fontSize:12,fontWeight:'700'},
  selDiv:{width:1,height:14,backgroundColor:'rgba(0,200,255,0.2)',marginHorizontal:3},
  // 미션 카드 (강조)
  missionCard:{width:'100%',backgroundColor:'rgba(0,200,255,0.08)',borderRadius:16,padding:14,borderWidth:1.5,borderColor:'rgba(0,200,255,0.3)',gap:8},
  missionHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  missionTitle:{color:'#00CCFF',fontSize:14,fontWeight:'900'},
  missionCount:{color:'rgba(0,200,255,0.8)',fontSize:13,fontWeight:'700'},
  missionBarBg:{height:7,backgroundColor:'rgba(255,255,255,0.08)',borderRadius:4,overflow:'hidden'},
  missionBarFill:{height:7,backgroundColor:'#00CCFF',borderRadius:4,shadowColor:'#00CCFF',shadowOffset:{width:0,height:0},shadowOpacity:0.8,shadowRadius:4},
  missionCta:{color:'rgba(0,200,255,0.6)',fontSize:12,textAlign:'right'},
  streakBar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',width:'100%',backgroundColor:'rgba(255,136,0,0.1)',borderRadius:12,paddingHorizontal:14,paddingVertical:7,borderWidth:1,borderColor:'rgba(255,136,0,0.25)'},
  streakTxt:{color:'#FF8800',fontSize:13,fontWeight:'800'},
  streakSub:{color:'rgba(255,180,100,0.6)',fontSize:11},
  // 난이도 섹션
  sectionCard:{width:'100%',backgroundColor:'rgba(255,255,255,0.04)',borderRadius:16,padding:14,borderWidth:1,borderColor:'rgba(0,200,255,0.15)',gap:10},
  sectionHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  sectionTitle:{color:'rgba(200,230,255,0.85)',fontSize:14,fontWeight:'800'},
  sectionArrow:{color:'rgba(160,200,255,0.5)',fontSize:14},
  btnPlay:{backgroundColor:'#00AAFF',paddingVertical:16,borderRadius:32,alignItems:'center',elevation:8,shadowColor:'#00AAFF',shadowOffset:{width:0,height:5},shadowOpacity:0.7,shadowRadius:14,borderWidth:1,borderColor:'rgba(100,220,255,0.4)',width:'100%'},
  btnPlayTxt:{color:'#FFF',fontSize:23,fontWeight:'900',letterSpacing:2},
  btnRow:{flexDirection:'row',gap:8,width:'100%'},
  btnSub:{flex:1,backgroundColor:'rgba(0,200,255,0.1)',paddingVertical:12,borderRadius:22,alignItems:'center',borderWidth:1.5,borderColor:'rgba(0,200,255,0.28)',gap:2},
  btnSubIcon:{fontSize:20},btnSubTxt:{color:'rgba(100,200,255,0.85)',fontSize:11,fontWeight:'700'},
  hint:{backgroundColor:'rgba(0,0,0,0.28)',borderRadius:14,padding:12,width:'100%',borderWidth:1,borderColor:'rgba(0,200,255,0.1)',gap:3},
  hintTitle:{color:'rgba(0,200,255,0.65)',fontSize:10,fontWeight:'700',letterSpacing:2,marginBottom:4},
  hintLine:{color:'rgba(160,210,255,0.58)',fontSize:12,lineHeight:20},
  banner:{alignItems:'center',paddingBottom:4},
});

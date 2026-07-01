import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, StyleSheet, Animated, Text,
  TouchableOpacity, PanResponder, Alert, Modal,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import ViewShot from 'react-native-view-shot';

import ScrollBG from '../components/ScrollBG';
import PlayerPlane from '../components/PlayerPlane';
import EnemyPlane  from '../components/EnemyPlane';
import HUD         from '../components/HUD';
import ShareCard   from '../components/ShareCard';
import {
  BigExplosion, DamageSparks, MissileTrail,
  EngineFlame, ComboText, BossWarning, MegaBossDeath,
} from '../components/Particles';

import { SW, SH, GAME, ENEMY_TYPES, PLAYER_PLANES, getWavePattern, EnemyTypeId } from '../constants/game';
import { AD_IDS } from '../constants/ads';
import {
  saveHighScore, getHighScore, addCoins, getCoins,
  useBomb, getBombs, addKills, addBossKill, addRings,
  saveSurvive, incPlays, incGameOverCount, saveWaveMax,
  getUpgrades, UpgradeMap, getNickname, getUID,
} from '../utils/storage';
import { useInterstitialAd, useRewardedAd } from '../utils/useAds';
import { soundManager } from '../utils/soundManager';
import {
  hapticShoot, hapticKill, hapticBossKill, hapticHit, hapticCriticalHit,
  hapticBomb, hapticRing, hapticCombo, hapticGameOver,
  hapticBossWarning, hapticWaveUp, hapticButton, shakeIntensity,
} from '../utils/haptics';
import { trackGameStart, trackGameOver, trackWaveReached, trackAdWatched } from '../utils/analytics';
import { submitScore } from '../utils/leaderboard';
import {
  createMissilePool, createEnemyPool, createFloatTextPool, createRingPool,
  PooledMissile, PooledEnemy, PooledFloatText, PooledRing,
} from '../utils/objectPool';
import { shareScoreText, shareScreenshot } from '../utils/shareUtil';
import InGameHints from '../components/InGameHints';
import { getDifficultyConfig, DifficultyLevel } from '../utils/difficulty';
import { getSkinById } from '../utils/skinSystem';

const TUTORIAL_KEY = 'tutorial_done_v4';

type Phase = 'countdown'|'playing'|'over'|'pause';

interface ExplEnt  { id:number; x:number; y:number; r:number; boss:boolean }
interface SparkEnt { id:number; x:number; y:number; color:string }
interface ComboEnt { id:number; x:number; y:number; count:number }

// ── 슬로우모션 타이머 관리 ────────────────────────────────────────
let slowMoActive = false;

export default function GameScreen() {
  const router    = useRouter();
  const params    = useLocalSearchParams<{ mapId?:string; planeId?:string; difficulty?:string; skinId?:string }>();
  const mapId     = (params.mapId   ?? 'ocean') as any;
  const difficulty = (params.difficulty ?? 'normal') as DifficultyLevel;
  const skinId    = params.skinId ?? 'default';
  const diffCfg   = getDifficultyConfig(difficulty);
  const skinDef   = getSkinById(skinId);
  const planeId   = (params.planeId ?? 'fighter') as any;
  const planeDef  = PLAYER_PLANES.find(p=>p.id===planeId) ?? PLAYER_PLANES[0];

  // ── UI 상태 ────────────────────────────────────────────────────
  const [phase,      setPhase]      = useState<Phase>('countdown');
  const [countdown,  setCd]         = useState(3);
  const [score,      setScore]      = useState(0);
  const [highScore,  setHS]         = useState(0);
  const [hp,         setHp]         = useState(planeDef.hp);
  const [maxHp,      setMaxHp]      = useState(planeDef.hp);
  const [coins,      setCoinsState] = useState(0);
  const [bombs,      setBombs]      = useState(3);
  const [wave,       setWave]       = useState(1);
  const [kills,      setKills]      = useState(0);
  const [time,       setTime]       = useState(0);
  const [canRevive,  setCanRevive]  = useState(true);
  const [doubleScore,setDoubleScore]= useState(false);
  const [combo,      setCombo]      = useState(0);
  const [showBossWarn,setShowBossWarn]=useState(false);
  const [bossDeathFx,setBossDeathFx]=useState<{id:number;x:number;y:number}|null>(null);
  const [isNewRecord,setIsNewRecord]=useState(false);
  const [showShareModal,setShowShareModal]=useState(false);

  // 렌더 스냅샷
  const [missileSnap,setMissileSnap]=useState<PooledMissile[]>([]);
  const [enemySnap,  setEnemySnap]  =useState<PooledEnemy[]>([]);
  const [floatSnap,  setFloatSnap]  =useState<PooledFloatText[]>([]);
  const [ringSnap,   setRingSnap]   =useState<PooledRing[]>([]);
  const [explosions, setExplosions] =useState<ExplEnt[]>([]);
  const [sparks,     setSparks]     =useState<SparkEnt[]>([]);
  const [combos,     setCombos]     =useState<ComboEnt[]>([]);

  // 오브젝트 풀
  const missilePool=useRef(createMissilePool());
  const enemyPool  =useRef(createEnemyPool());
  const floatPool  =useRef(createFloatTextPool());
  const ringPool   =useRef(createRingPool());

  // refs
  const phaseRef      =useRef<Phase>('countdown');
  const hpRef         =useRef(planeDef.hp);
  const scoreRef      =useRef(0);
  const killsRef      =useRef(0);
  const waveRef       =useRef(1);
  const timeRef       =useRef(0);
  const comboRef      =useRef(0);
  const comboTimerRef =useRef<ReturnType<typeof setTimeout>|null>(null);
  const doubleRef     =useRef(false);
  const doubleTimerRef=useRef<ReturnType<typeof setTimeout>|null>(null);
  const upgradesRef   =useRef<UpgradeMap>({damage:0,firerate:0,hp:0,speed:0,missile:0,bomb:0});
  const playerX       =useRef(GAME.PLAYER_START_X);
  const playerY       =useRef(GAME.PLAYER_START_Y);
  const playerAnimX   =useRef(new Animated.Value(GAME.PLAYER_START_X)).current;
  const playerAnimY   =useRef(new Animated.Value(GAME.PLAYER_START_Y)).current;
  const shakeAnim     =useRef(new Animated.Value(0)).current;
  // 슬로우모 & 플래시
  const flashAnim     =useRef(new Animated.Value(0)).current;
  const slowMoRef     =useRef(false);
  const gameOverRef   =useRef(false);
  const explIdRef     =useRef(0);
  const sparkIdRef    =useRef(0);
  const comboEntIdRef =useRef(0);

  // 루프 refs
  const loopRef      =useRef<ReturnType<typeof setInterval>|null>(null);
  const fireRef      =useRef<ReturnType<typeof setInterval>|null>(null);
  const timerRef2    =useRef<ReturnType<typeof setInterval>|null>(null);
  const spawnRef     =useRef<ReturnType<typeof setInterval>|null>(null);
  const ringTimerRef =useRef<ReturnType<typeof setInterval>|null>(null);
  const renderRef    =useRef<ReturnType<typeof setInterval>|null>(null);
  const dragRef      =useRef({active:false,startX:0,startY:0,baseX:0,baseY:0});
  const shotRef      =useRef<ViewShot>(null);

  // ── 광고 ───────────────────────────────────────────────────────
  const {show:showGOAd}=useInterstitialAd(AD_IDS.INTERSTITIAL);
  const {loaded:reviveLoaded,show:showRevive}=useRewardedAd(AD_IDS.REWARDED_REVIVE,
    useCallback(async()=>{
      hpRef.current=Math.floor(maxHp*0.5); setHp(hpRef.current);
      gameOverRef.current=false; setCanRevive(false);
      setPhase('playing'); phaseRef.current='playing';
      startLoops(); soundManager.playBGM();
      trackAdWatched('rewarded','revive');
    },[maxHp])
  );
  const {loaded:doubleLoaded,show:showDoubleAd}=useRewardedAd(AD_IDS.REWARDED_DOUBLE,
    useCallback(()=>{
      doubleRef.current=true; setDoubleScore(true);
      trackAdWatched('rewarded','double_score');
      if(doubleTimerRef.current) clearTimeout(doubleTimerRef.current);
      doubleTimerRef.current=setTimeout(()=>{doubleRef.current=false;setDoubleScore(false);},GAME.DOUBLE_SCORE_DURATION);
    },[])
  );

  // ── 화면 흔들기 & 플래시 ───────────────────────────────────────
  const shake=useCallback((intensity=10)=>{
    Animated.sequence([
      Animated.timing(shakeAnim,{toValue:intensity,  duration:40,useNativeDriver:true}),
      Animated.timing(shakeAnim,{toValue:-intensity, duration:40,useNativeDriver:true}),
      Animated.timing(shakeAnim,{toValue:intensity*.5,duration:35,useNativeDriver:true}),
      Animated.timing(shakeAnim,{toValue:0,           duration:35,useNativeDriver:true}),
    ]).start();
  },[]);

  // 흰 플래시 (폭탄/보스 격파 시)
  const flashScreen=useCallback((color='rgba(255,255,255,0.85)',dur=300)=>{
    flashAnim.setValue(1);
    Animated.timing(flashAnim,{toValue:0,duration:dur,useNativeDriver:true}).start();
  },[]);

  // 슬로우모션 (보스 격파 시 0.6초)
  const triggerSlowMo=useCallback(()=>{
    if(slowMoRef.current) return;
    slowMoRef.current=true;
    // 루프 속도를 일시적으로 늦춤 (setInterval 재설정)
    if(loopRef.current) { clearInterval(loopRef.current); loopRef.current=setInterval(physicsLoop,40); }
    setTimeout(()=>{
      slowMoRef.current=false;
      if(loopRef.current) { clearInterval(loopRef.current); loopRef.current=setInterval(physicsLoop,16); }
    },600);
  },[]);

  // ── 이펙트 헬퍼 ───────────────────────────────────────────────
  const addExplosion=useCallback((x:number,y:number,r:number,boss:boolean)=>{
    const id=explIdRef.current++;
    setExplosions(p=>[...p,{id,x,y,r,boss}]);
    setTimeout(()=>setExplosions(p=>p.filter(e=>e.id!==id)),boss?800:420);
  },[]);

  const addSparks=useCallback((x:number,y:number,color:string)=>{
    const id=sparkIdRef.current++;
    setSparks(p=>[...p,{id,x,y,color}]);
    setTimeout(()=>setSparks(p=>p.filter(s=>s.id!==id)),520);
  },[]);

  const addComboText=useCallback((x:number,y:number,count:number)=>{
    const id=comboEntIdRef.current++;
    setCombos(p=>[...p,{id,x,y,count}]);
    setTimeout(()=>setCombos(p=>p.filter(c=>c.id!==id)),950);
  },[]);

  const addFloat=useCallback((x:number,y:number,text:string,color:string)=>{
    const obj=floatPool.current.acquire(); if(!obj) return;
    obj.x=x; obj.y=y; obj.text=text; obj.color=color; obj.startTime=Date.now();
    setTimeout(()=>floatPool.current.release(obj.id),920);
  },[]);

  // ── 링 / 적 스폰 ───────────────────────────────────────────────
  const spawnRing=useCallback(()=>{
    if(ringPool.current.activeCount>=GAME.RING_MAX) return;
    const obj=ringPool.current.acquire(); if(!obj) return;
    obj.x=GAME.RING_RADIUS+Math.random()*(SW-GAME.RING_RADIUS*2);
    obj.y=SH*.1+Math.random()*SH*.44; obj.passed=false; obj.pulsePhase=Math.random()*Math.PI*2;
  },[]);

  const spawnEnemy=useCallback(()=>{
    if(phaseRef.current!=='playing') return;
    const pattern=getWavePattern(waveRef.current);
    if(enemyPool.current.activeCount>=pattern.max) return;
    const typeName=pattern.pool[Math.floor(Math.random()*pattern.pool.length)] as EnemyTypeId;
    const def=ENEMY_TYPES[typeName];
    const obj=enemyPool.current.acquire(); if(!obj) return;
    // 난이도 적용
    const adjHp=Math.round(def.hp*diffCfg.enemyHpMult);
    const adjSpeed=def.speed*diffCfg.enemySpeedMult;
    const adjFireRate=Math.round(def.fireRate*diffCfg.enemyFireMult);
    obj.x=Math.random()*(SW-def.size); obj.y=-(def.size+Math.random()*60);
    obj.hp=adjHp; obj.maxHp=adjHp; obj.type=typeName;
    obj.vx=(Math.random()-.5)*1.6; obj.speed=adjSpeed;
    obj.fireTimer=0; obj.fireRate=adjFireRate;
    obj.size=def.size; obj.score=Math.round(def.score*diffCfg.scoreMult); obj.coins=Math.round(def.coins*diffCfg.coinMult);
    obj.sinOffset=Math.random()*Math.PI*2;
  },[]);

  // ── 발사 ───────────────────────────────────────────────────────
  const fireMissile=useCallback(()=>{
    if(phaseRef.current!=='playing') return;
    const ups=upgradesRef.current;
    const count=(PLAYER_PLANES.find(p=>p.id===planeId)?.missileCount??1)+ups.missile;
    const dmg=20+ups.damage*4;
    const spread=count>1?(count-1)*9:0;
    for(let i=0;i<count;i++){
      const m=missilePool.current.acquire(); if(!m) continue;
      const off=count>1?-spread/2+i*(spread/(count-1)):0;
      m.x=playerX.current+GAME.PLAYER_W/2-3+off; m.y=playerY.current-10;
      m.vx=off*.09; m.vy=-GAME.MISSILE_SPEED; m.friendly=true; m.dmg=dmg;
    }
    soundManager.play('shoot',.5); hapticShoot();
  },[planeId]);

  // ── 폭탄 (강화 이펙트) ────────────────────────────────────────
  const handleBomb=useCallback(async()=>{
    if(phaseRef.current!=='playing') return;
    const ok=await useBomb(); if(!ok){Alert.alert('폭탄 없음','격납고에서 구매하세요!');return;}
    setBombs(await getBombs());
    soundManager.play('bomb'); hapticBomb(); shake(shakeIntensity('bomb'));
    // 화면 전체 플래시 (주황)
    flashAnim.setValue(1);
    Animated.timing(flashAnim,{toValue:0,duration:450,useNativeDriver:true}).start();
    // 중앙 + 사방 BigExplosion
    addExplosion(SW/2,SH/2,SW*1.3,true);
    [[SW*.25,SH*.3],[SW*.75,SH*.3],[SW*.25,SH*.65],[SW*.75,SH*.65]].forEach(([x,y])=>{
      setTimeout(()=>addExplosion(x,y,90,false),80+Math.random()*150);
    });
    const actEnemies=enemyPool.current.getActive();
    let totalScore=0,totalCoins=0,killed=0;
    actEnemies.forEach(e=>{
      addSparks(e.x+e.size/2,e.y+e.size/2,e.type==='boss'?'#FF4466':'#FF8800');
      const mul=doubleRef.current?2:1;
      totalScore+=e.score*mul; totalCoins+=e.coins; killed++;
      if(e.type==='boss'){addBossKill();soundManager.play('boss_explosion',.9);}
      enemyPool.current.release(e.id);
    });
    if(killed>0){
      scoreRef.current+=totalScore; setScore(scoreRef.current);
      await addCoins(totalCoins); setCoinsState(c=>c+totalCoins);
      killsRef.current+=killed; setKills(killsRef.current); addKills(killed);
      addFloat(SW/2,SH*.35,`💥 ×${killed} 전멸! +${totalScore}`,'#FF8800');
    }
  },[shake,addExplosion,addSparks,addFloat]);

  // ── 게임오버 ──────────────────────────────────────────────────
  const handleGameOver=useCallback(async()=>{
    if(gameOverRef.current) return;
    gameOverRef.current=true; phaseRef.current='over';
    stopAll(); soundManager.stopBGM();
    shake(shakeIntensity('gameover')); hapticGameOver();
    await saveHighScore(scoreRef.current); await saveSurvive(timeRef.current); await saveWaveMax(waveRef.current);
    const hs=await getHighScore(); setHS(hs);
    const newRec=scoreRef.current>0&&scoreRef.current>=hs;
    setIsNewRecord(newRec);
    const cnt=await incGameOverCount(); if(cnt%GAME.GAME_OVER_AD_FREQ===0) showGOAd();
    trackGameOver({score:scoreRef.current,wave:waveRef.current,kills:killsRef.current,surviveTime:timeRef.current,planeId,mapId,cause:'hp_zero'});
    const [nick,uid]=await Promise.all([getNickname(),getUID()]);
    submitScore({uid,nickname:nick,score:scoreRef.current,kills:killsRef.current,wave:waveRef.current,planeId});
    setPhase('over');
    // 게임오버 후 2초 뒤 2배 광고 자동 제안
    if(doubleLoaded) setTimeout(()=>{ if(phaseRef.current==='over') setShowShareModal(false); },2000);
  },[planeId,mapId,showGOAd,shake,doubleLoaded]);

  // ── 물리 루프 ─────────────────────────────────────────────────
  const physicsLoop=useCallback(()=>{
    if(phaseRef.current!=='playing') return;
    const px=playerX.current,py=playerY.current,pw=GAME.PLAYER_W,ph=GAME.PLAYER_H;

    // 미사일 이동
    missilePool.current.getActive().forEach(m=>{
      m.x+=m.vx; m.y+=m.vy;
      if(m.y<-20||m.y>SH+20||m.x<-20||m.x>SW+20) missilePool.current.release(m.id);
    });

    // 적 이동+발사
    enemyPool.current.getActive().forEach(e=>{
      e.x+=e.vx+Math.sin(e.y/55+e.sinOffset)*1.4; e.y+=e.speed;
      if(e.x<0||e.x>SW-e.size){e.vx=-e.vx;e.x=Math.max(0,Math.min(SW-e.size,e.x));}
      if(e.y>SH+60){enemyPool.current.release(e.id);return;}
      e.fireTimer+=16;
      if(e.fireTimer>=e.fireRate&&e.y>0){
        e.fireTimer=0;
        const shots=e.type==='boss'?3:e.type==='elite'?2:1;
        for(let i=0;i<shots;i++){
          const em=missilePool.current.acquire(); if(!em) continue;
          const angle=shots>1?-0.28+i*0.28:0;
          em.x=e.x+e.size/2-3; em.y=e.y+e.size;
          em.vx=Math.sin(angle)*GAME.ENEMY_MISSILE_SPEED; em.vy=GAME.ENEMY_MISSILE_SPEED;
          em.friendly=false; em.dmg=Math.round((e.type==='boss'?22:e.type==='elite'?15:10)*diffCfg.playerDmgMult);
        }
      }
    });

    // 아군 미사일 vs 적
    missilePool.current.getActive().filter(m=>m.friendly).forEach(m=>{
      enemyPool.current.getActive().forEach(e=>{
        if(m.x>e.x-5&&m.x<e.x+e.size+5&&m.y>e.y-5&&m.y<e.y+e.size+5){
          missilePool.current.release(m.id); e.hp-=m.dmg;
          if(e.hp<=0){
            const mul=doubleRef.current?2:1; const sc=e.score*mul; const cn=e.coins;
            scoreRef.current+=sc; killsRef.current++;
            const isBoss=e.type==='boss';
            // 첫 격추 시 강화 이펙트
            const isFirstKill=killsRef.current===1;
            addExplosion(e.x+e.size/2,e.y+e.size/2,e.size*(isFirstKill?2.2:1.6),isBoss);
            addSparks(e.x+e.size/2,e.y+e.size/2,isBoss?'#FF4466':'#FFB800');
            addFloat(e.x+e.size/2,e.y,`+${sc}${mul>1?' ×2':''}`,isBoss?'#FF88FF':'#FFD700');
            // 콤보
            comboRef.current++;
            setCombo(comboRef.current);
            if(comboRef.current>=3) addComboText(e.x+e.size/2,e.y-20,comboRef.current);
            // 8콤보 이상 화면 플래시
            if(comboRef.current===8||comboRef.current===15||comboRef.current===25){
              flashAnim.setValue(0.6); Animated.timing(flashAnim,{toValue:0,duration:300,useNativeDriver:true}).start();
              shake(10); soundManager.play('combo_milestone',0.8);
            }
            if(comboTimerRef.current) clearTimeout(comboTimerRef.current);
            comboTimerRef.current=setTimeout(()=>{comboRef.current=0;setCombo(0);},2500);
            if(isBoss){
              soundManager.play('mega_boss_death',1.0); hapticBossKill();
              addBossKill(); shake(shakeIntensity('boss'));
              // 보스 격파 슬로우모
              triggerSlowMo();
              // 메가 보스 격파 이펙트 (화면 플래시+충격파+파편+텍스트)
              setBossDeathFx({id:Date.now(),x:e.x+e.size/2,y:e.y+e.size/2});
              setTimeout(()=>setBossDeathFx(null),1100);
            } else {
              soundManager.play('explosion',.6);
              if(isFirstKill){ shake(14); hapticBossKill(); } else hapticKill();
              if(comboRef.current>=5) hapticCombo(comboRef.current);
            }
            addCoins(cn); setCoinsState(c=>c+cn);
            setScore(scoreRef.current); setKills(killsRef.current); addKills(1);
            enemyPool.current.release(e.id);
          }
        }
      });
    });

    // 적 미사일 vs 플레이어
    missilePool.current.getActive().filter(m=>!m.friendly).forEach(m=>{
      if(m.x>px&&m.x<px+pw&&m.y>py&&m.y<py+ph){
        missilePool.current.release(m.id);
        const dmgPct=m.dmg/maxHp;
        hpRef.current=Math.max(0,hpRef.current-m.dmg); setHp(hpRef.current);
        addSparks(px+pw/2,py+ph/2,'#FF4444');
        shake(shakeIntensity('hit'));
        if(dmgPct>.15) hapticCriticalHit(); else hapticHit();
        soundManager.play('hit',.8);
        if(hpRef.current<=0) handleGameOver();
      }
    });

    // 적 직접 충돌
    enemyPool.current.getActive().forEach(e=>{
      if(e.x+e.size>px+8&&e.x<px+pw-8&&e.y+e.size>py+8&&e.y<py+ph-8){
        hpRef.current=Math.max(0,hpRef.current-Math.round(35*diffCfg.playerDmgMult)); setHp(hpRef.current);
        addExplosion(e.x+e.size/2,e.y+e.size/2,e.size,false);
        shake(shakeIntensity('hit')); hapticCriticalHit(); soundManager.play('hit');
        enemyPool.current.release(e.id);
        if(hpRef.current<=0) handleGameOver();
      }
    });

    // 링 충돌
    ringPool.current.getActive().filter(r=>!r.passed).forEach(r=>{
      const cx=px+pw/2,cy=py+ph/2;
      if(Math.sqrt((cx-r.x)**2+(cy-r.y)**2)<GAME.RING_RADIUS+10){
        r.passed=true;
        const mul=doubleRef.current?2:1; const sc=30*mul;
        scoreRef.current+=sc; setScore(scoreRef.current);
        addCoins(5); setCoinsState(c=>c+5); addRings(1);
        addFloat(r.x,r.y,`+${sc} 🔵`,'#00CCFF');
        soundManager.play('ring',.7); hapticRing();
        ringPool.current.release(r.id); setTimeout(spawnRing,800);
      }
    });
  },[maxHp,handleGameOver,shake,addExplosion,addSparks,addFloat,addComboText,spawnRing,triggerSlowMo]);

  // ── 루프 시작/정지 ────────────────────────────────────────────
  const startLoops=useCallback(()=>{
    gameOverRef.current=false;
    const ups=upgradesRef.current;
    const planeFR=PLAYER_PLANES.find(p=>p.id===planeId)?.fireRate??380;
    const actualFR=Math.round(planeFR*(1-ups.firerate*.15));
    fireRef.current=setInterval(fireMissile,actualFR);
    timerRef2.current=setInterval(()=>{
      if(phaseRef.current!=='playing') return;
      timeRef.current++; setTime(timeRef.current);
      if(timeRef.current%GAME.WAVE_DURATION===0){
        waveRef.current++; setWave(waveRef.current);
        addFloat(SW/2,SH*.38,`🌊 WAVE ${waveRef.current}!`,'#FF8800');
        soundManager.play('wave_start',.8); hapticWaveUp();
        trackWaveReached(waveRef.current,planeId);
        const pat=getWavePattern(waveRef.current);
        if(pat.pool.includes('boss')){
          setShowBossWarn(true); soundManager.play('boss_appear',.9); hapticBossWarning();
          setTimeout(()=>setShowBossWarn(false),2500);
        }
        if(spawnRef.current) clearInterval(spawnRef.current);
        spawnRef.current=setInterval(spawnEnemy,pat.interval);
      }
    },1000);
    // Wave1: 즉시 4기 빠르게 스폰 (첫 15초 몰입)
    for(let i=0;i<4;i++) setTimeout(spawnEnemy,i*300);
    const initPat=getWavePattern(1);
    spawnRef.current=setInterval(spawnEnemy,initPat.interval);
    ringTimerRef.current=setInterval(spawnRing,GAME.RING_INTERVAL);
    loopRef.current=setInterval(physicsLoop,16);
    renderRef.current=setInterval(()=>{
      if(phaseRef.current!=='playing') return;
      setMissileSnap([...missilePool.current.getActive()]);
      setEnemySnap([...enemyPool.current.getActive()]);
      setFloatSnap([...floatPool.current.getActive()]);
      setRingSnap([...ringPool.current.getActive()]);
    },33);
  },[planeId,fireMissile,spawnEnemy,spawnRing,physicsLoop,addFloat]);

  const stopAll=()=>{
    [fireRef,timerRef2,spawnRef,ringTimerRef,loopRef,renderRef].forEach(r=>{ if(r.current){clearInterval(r.current);r.current=null;} });
  };

  // ── 초기화 ────────────────────────────────────────────────────
  useEffect(()=>{
    soundManager.init();
    (async()=>{
      const [hs,c,b,ups]=await Promise.all([getHighScore(),getCoins(),getBombs(),getUpgrades()]);
      setHS(hs); setCoinsState(c); setBombs(b);
      upgradesRef.current=ups;
      const total=Math.round((planeDef.hp+ups.hp*30));
      hpRef.current=total; setHp(total); setMaxHp(total);
      // 난이도별 시작 폭탄
      if(diffCfg.bombStart !== 3) { /* 시작 폭탄은 격납고 보유분 우선 */ }
    })();
    incPlays(); trackGameStart(planeId,mapId);
    spawnRing(); spawnRing();
    return()=>{stopAll();soundManager.stopBGM();[doubleTimerRef,comboTimerRef].forEach(r=>{if(r.current)clearTimeout(r.current);});};
  },[]);

  // ── 카운트다운 ────────────────────────────────────────────────
  useEffect(()=>{
    if(phase!=='countdown') return;
    if(countdown===0){setPhase('playing');phaseRef.current='playing';startLoops();soundManager.playBGM();return;}
    const t=setTimeout(()=>setCd(c=>c-1),1000);
    return()=>clearTimeout(t);
  },[countdown,phase]);

  // ── 드래그 ────────────────────────────────────────────────────
  const panResponder=useRef(PanResponder.create({
    onStartShouldSetPanResponder:()=>true,
    onMoveShouldSetPanResponder:()=>true,
    onPanResponderGrant:(e)=>{dragRef.current={active:true,startX:e.nativeEvent.pageX,startY:e.nativeEvent.pageY,baseX:playerX.current,baseY:playerY.current};},
    onPanResponderMove:(_,gs)=>{
      if(!dragRef.current.active) return;
      const sm=(1+upgradesRef.current.speed*.12)*(PLAYER_PLANES.find(p=>p.id===planeId)?.speed??5)/5;
      const nx=Math.max(0,Math.min(SW-GAME.PLAYER_W,dragRef.current.baseX+gs.dx*sm));
      const ny=Math.max(SH*.3,Math.min(SH*.88,dragRef.current.baseY+gs.dy*sm));
      playerX.current=nx; playerY.current=ny; playerAnimX.setValue(nx); playerAnimY.setValue(ny);
    },
    onPanResponderRelease:()=>{dragRef.current.active=false;},
  })).current;

  // ── 재시작 ────────────────────────────────────────────────────
  const restart=async()=>{
    stopAll();
    [missilePool,enemyPool,floatPool,ringPool].forEach(p=>p.current.releaseAll());
    setMissileSnap([]); setEnemySnap([]); setFloatSnap([]); setRingSnap([]);
    setExplosions([]); setSparks([]); setCombos([]);
    const ups=await getUpgrades(); upgradesRef.current=ups;
    const total=planeDef.hp+ups.hp*30;
    hpRef.current=total; scoreRef.current=0; killsRef.current=0;
    waveRef.current=1; timeRef.current=0; comboRef.current=0;
    doubleRef.current=false; gameOverRef.current=false; slowMoRef.current=false;
    playerX.current=GAME.PLAYER_START_X; playerY.current=GAME.PLAYER_START_Y;
    playerAnimX.setValue(GAME.PLAYER_START_X); playerAnimY.setValue(GAME.PLAYER_START_Y);
    setHp(total); setMaxHp(total); setScore(0); setKills(0); setWave(1);
    setTime(0); setCombo(0); setDoubleScore(false); setCanRevive(true);
    setIsNewRecord(false); setShowShareModal(false);
    setBombs(await getBombs()); setCoinsState(await getCoins());
    setPhase('countdown'); phaseRef.current='countdown'; setCd(3);
    spawnRing(); spawnRing();
  };

  // ── 공유 ─────────────────────────────────────────────────────
  const handleShare=async()=>{
    const data={score:scoreRef.current,kills:killsRef.current,wave:waveRef.current,combo:comboRef.current,planeId,mapId};
    if(shotRef.current){
      try{
        const uri:string=await (shotRef.current as any).capture();
        await shareScreenshot(uri,data);
      } catch{ await shareScoreText(data); }
    } else {
      await shareScoreText(data);
    }
  };

  const mm=Math.floor(time/60).toString().padStart(2,'0');
  const ss=(time%60).toString().padStart(2,'0');

  return (
    <Animated.View style={[st.root,{transform:[{translateX:shakeAnim}]}]} {...panResponder.panHandlers}>
      {/* 파랄락스 배경 */}
      <ScrollBG mapId={mapId} speed={GAME.SCROLL_SPEED}/>

      {/* 링 */}
      {ringSnap.map(r=>(
        <View key={r.id} style={[st.ring,{left:r.x-GAME.RING_RADIUS,top:r.y-GAME.RING_RADIUS,width:GAME.RING_RADIUS*2,height:GAME.RING_RADIUS*2,borderRadius:GAME.RING_RADIUS}]}/>
      ))}

      {/* 미사일 + 궤적 */}
      {missileSnap.filter(m=>!m.friendly).map(m=>(
        <View key={m.id}>
          <View style={[st.eMissile,{left:m.x,top:m.y}]}/>
          <MissileTrail x={m.x+2.5} y={m.y+16} color="#FF4444" length={12}/>
        </View>
      ))}
      {missileSnap.filter(m=>m.friendly).map(m=>(
        <View key={m.id}>
          <View style={[st.fMissile,{left:m.x,top:m.y}]}/>
          <MissileTrail x={m.x+2.5} y={m.y+18} color="#00FFFF" length={14}/>
        </View>
      ))}

      {/* 적 */}
      {enemySnap.map(e=>(
        <View key={e.id} style={{position:'absolute',left:e.x,top:e.y}}>
          <EnemyPlane type={e.type} size={e.size} hp={e.hp} maxHp={e.maxHp}/>
          <EngineFlame x={e.size/2} y={-8} width={e.type==='boss'?10:6} intensity={0.7}/>
        </View>
      ))}

      {/* 폭발 / 스파크 / 콤보 텍스트 */}
      {explosions.map(ex=><BigExplosion key={ex.id} x={ex.x} y={ex.y} radius={ex.r} isBoss={ex.boss}/>)}
      {bossDeathFx && <MegaBossDeath key={bossDeathFx.id} x={bossDeathFx.x} y={bossDeathFx.y}/>}
      {sparks.map(s=><DamageSparks key={s.id} x={s.x} y={s.y} color={s.color}/>)}
      {combos.map(c=><ComboText key={c.id} x={c.x} y={c.y} combo={c.count}/>)}
      {floatSnap.map(f=><FloatTxt key={f.id} x={f.x} y={f.y} text={f.text} color={f.color}/>)}

      {/* 플레이어 */}
      <Animated.View style={[st.player,{left:playerAnimX,top:playerAnimY}]}>
        <EngineFlame x={GAME.PLAYER_W*.3} y={GAME.PLAYER_H-2} width={5}/>
        <EngineFlame x={GAME.PLAYER_W/2}  y={GAME.PLAYER_H}   width={7}/>
        <EngineFlame x={GAME.PLAYER_W*.7} y={GAME.PLAYER_H-2} width={5}/>
        <PlayerPlane planeId={planeId} size={GAME.PLAYER_W} color={skinDef.color} trailColor={skinDef.trailColor} flameColor={skinDef.flameColor} hp={hpRef.current} maxHp={maxHp}/>
      </Animated.View>

      {/* 화면 플래시 */}
      <Animated.View pointerEvents="none" style={[st.flash,{opacity:flashAnim,backgroundColor:'rgba(255,200,0,0.5)'}]}/>

      {/* 보스 경고 */}
      <BossWarning visible={showBossWarn}/>
      <InGameHints wave={wave} gameRunning={phase==='playing'}/>

      {/* 2배 배너 */}
      {doubleScore&&<View style={st.doubleBanner}><Text style={st.doubleTxt}>⚡ 점수 2배 진행중!</Text></View>}

      <HUD score={score} highScore={highScore} hp={hpRef.current} maxHp={maxHp}
        coins={coins} bombs={bombs} wave={wave} kills={kills} time={time}
        onBomb={handleBomb}
        onPause={()=>{setPhase('pause');phaseRef.current='pause';stopAll();soundManager.stopBGM();}}/>

      {/* 카운트다운 */}
      {phase==='countdown'&&(
        <View style={st.overlay}>
          <Text style={st.countNum}>{countdown===0?'GO!':countdown}</Text>
          <Text style={st.countSub}>화면을 드래그해서 기체 조종!</Text>
        </View>
      )}

      {/* 일시정지 */}
      {phase==='pause'&&(
        <View style={st.overlay}>
          <Text style={st.pauseTitle}>⏸ 일시정지</Text>
          {doubleLoaded&&(
            <TouchableOpacity style={st.doubleBtn} onPress={()=>{hapticButton();showDoubleAd();}}>
              <Text style={st.doubleBtnTxt}>📺 광고 시청 → 점수 2배 10초!</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={st.resumeBtn} onPress={()=>{hapticButton();setPhase('playing');phaseRef.current='playing';startLoops();soundManager.playBGM();}}>
            <Text style={st.resumeTxt}>▶ 계속하기</Text>
          </TouchableOpacity>
          <TouchableOpacity style={st.menuSmall} onPress={()=>{hapticButton();router.replace('/');}}>
            <Text style={st.menuSmallTxt}>← 격납고</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 게임오버 */}
      {phase==='over'&&(
        <View style={st.overlay}>
          {/* 공유용 카드 (ViewShot으로 캡처) */}
          <ViewShot ref={shotRef as any} options={{format:'png',quality:0.92}} style={st.shareCardWrap}>
            <ShareCard score={scoreRef.current} kills={killsRef.current} wave={waveRef.current}
              combo={comboRef.current} planeId={planeId} mapId={mapId} isNewRecord={isNewRecord}/>
          </ViewShot>

          <View style={st.goStats}>
            {[['최고기록',String(highScore),'#FFCC44'],['격추',`${kills}기`,'#FF8888'],['WAVE',String(wave),'#FF8800'],['생존',`${mm}:${ss}`,'#88CCFF'],['최대콤보',`${comboRef.current}콤보`,'#FF88FF']].map(([l,v,c])=>(
              <View key={l} style={st.goRow}><Text style={st.goLbl}>{l}</Text><Text style={[st.goVal,{color:c}]}>{v}</Text></View>
            ))}
          </View>

          {/* 공유 버튼 */}
          <TouchableOpacity style={st.shareBtn} onPress={()=>{hapticButton();handleShare();}}>
            <Text style={st.shareTxt}>📤 내 점수 공유하기</Text>
          </TouchableOpacity>

          {canRevive&&(
            <TouchableOpacity style={[st.reviveBtn,!reviveLoaded&&{opacity:.5}]}
              onPress={()=>{hapticButton();reviveLoaded?showRevive():Alert.alert('로딩 중','잠시 후 다시 시도하세요.');}}>
              <Text style={st.reviveTxt}>📺 광고 보고 부활 (HP 50%)</Text>
            </TouchableOpacity>
          )}
          {doubleLoaded&&(
            <TouchableOpacity style={st.doubleBtn} onPress={()=>{hapticButton();showDoubleAd();}}>
              <Text style={st.doubleBtnTxt}>📺 광고 → 다음 판 점수 2배!</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={st.retryBtn} onPress={()=>{hapticButton();restart();}}>
            <Text style={st.retryTxt}>🔄 다시 하기</Text>
          </TouchableOpacity>
          <TouchableOpacity style={st.rankBtn} onPress={()=>{hapticButton();router.push('/screens/LeaderboardScreen');}}>
            <Text style={st.rankTxt}>🏆 내 순위 확인</Text>
          </TouchableOpacity>
          <TouchableOpacity style={st.menuSmall} onPress={()=>{hapticButton();router.replace('/');}}>
            <Text style={st.menuSmallTxt}>← 격납고</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={st.banner}>
        <BannerAd unitId={AD_IDS.BANNER} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}/>
      </View>
    </Animated.View>
  );
}

function FloatTxt({x,y,text,color}:{x:number;y:number;text:string;color:string}){
  const ay=useRef(new Animated.Value(0)).current;
  const op=useRef(new Animated.Value(1)).current;
  useEffect(()=>{
    Animated.parallel([
      Animated.timing(ay,{toValue:-55,duration:850,useNativeDriver:true}),
      Animated.sequence([Animated.delay(420),Animated.timing(op,{toValue:0,duration:430,useNativeDriver:true})]),
    ]).start();
  },[]);
  return(
    <Animated.Text style={{position:'absolute',left:x-28,top:y,color,fontWeight:'900',fontSize:14,transform:[{translateY:ay}],opacity:op,textShadowColor:'rgba(0,0,0,0.8)',textShadowOffset:{width:1,height:1},textShadowRadius:3,width:56,textAlign:'center'}}>
      {text}
    </Animated.Text>
  );
}

const st=StyleSheet.create({
  root:{flex:1,backgroundColor:'#001122'},
  ring:{position:'absolute',borderWidth:5,borderColor:'#00FFCC',backgroundColor:'rgba(0,255,200,0.08)',shadowColor:'#00FFCC',shadowOffset:{width:0,height:0},shadowOpacity:1,shadowRadius:14,elevation:8},
  fMissile:{position:'absolute',width:5,height:18,backgroundColor:'#00FFFF',borderRadius:3,shadowColor:'#00FFFF',shadowOffset:{width:0,height:0},shadowOpacity:1,shadowRadius:6,elevation:6},
  eMissile:{position:'absolute',width:5,height:16,backgroundColor:'#FF4444',borderRadius:3,shadowColor:'#FF0000',shadowOffset:{width:0,height:0},shadowOpacity:1,shadowRadius:5,elevation:5},
  player:{position:'absolute'},
  flash:{...StyleSheet.absoluteFillObject,zIndex:50},
  doubleBanner:{position:'absolute',top:122,alignSelf:'center',backgroundColor:'rgba(255,200,0,0.22)',borderRadius:20,paddingHorizontal:18,paddingVertical:7,borderWidth:1.5,borderColor:'rgba(255,200,0,0.55)'},
  doubleTxt:{color:'#FFD700',fontWeight:'900',fontSize:14},
  banner:{position:'absolute',bottom:0,left:0,right:0,alignItems:'center'},
  overlay:{...StyleSheet.absoluteFillObject,backgroundColor:'rgba(0,5,15,0.88)',justifyContent:'center',alignItems:'center',paddingHorizontal:16},
  countNum:{fontSize:96,fontWeight:'900',color:'#FFF',textShadowColor:'#00CCFF',textShadowOffset:{width:0,height:0},textShadowRadius:24},
  countSub:{color:'rgba(160,220,255,0.7)',fontSize:14,marginTop:14,textAlign:'center'},
  pauseTitle:{color:'#FFF',fontSize:34,fontWeight:'900',marginBottom:22,letterSpacing:2},
  shareCardWrap:{marginBottom:10},
  goStats:{width:'92%',backgroundColor:'rgba(255,255,255,0.06)',borderRadius:14,padding:14,marginBottom:10,borderWidth:1,borderColor:'rgba(0,200,255,0.18)',gap:4},
  goRow:{flexDirection:'row',justifyContent:'space-between',paddingVertical:2},
  goLbl:{color:'rgba(160,200,255,0.65)',fontSize:12},goVal:{fontSize:12,fontWeight:'800'},
  shareBtn:{backgroundColor:'#25D366',paddingHorizontal:28,paddingVertical:11,borderRadius:26,marginBottom:8,elevation:6,width:'92%',alignItems:'center'},
  shareTxt:{color:'#FFF',fontSize:14,fontWeight:'900'},
  reviveBtn:{backgroundColor:'#6200EA',paddingHorizontal:28,paddingVertical:11,borderRadius:26,marginBottom:7,elevation:6,width:'92%',alignItems:'center'},
  reviveTxt:{color:'#FFF',fontSize:13,fontWeight:'800'},
  doubleBtn:{backgroundColor:'rgba(255,200,0,0.18)',paddingHorizontal:28,paddingVertical:10,borderRadius:24,marginBottom:7,borderWidth:1,borderColor:'rgba(255,200,0,0.45)',width:'92%',alignItems:'center'},
  doubleBtnTxt:{color:'#FFD700',fontSize:13,fontWeight:'800'},
  retryBtn:{backgroundColor:'#00AAFF',paddingHorizontal:44,paddingVertical:13,borderRadius:28,marginBottom:8,elevation:6,shadowColor:'#00AAFF',shadowOffset:{width:0,height:4},shadowOpacity:0.6,shadowRadius:10},
  retryTxt:{color:'#FFF',fontSize:17,fontWeight:'900'},
  rankBtn:{backgroundColor:'rgba(255,215,0,0.18)',paddingHorizontal:28,paddingVertical:10,borderRadius:24,marginBottom:7,borderWidth:1,borderColor:'rgba(255,215,0,0.4)'},
  rankTxt:{color:'#FFD700',fontSize:13,fontWeight:'800'},
  menuSmall:{paddingHorizontal:28,paddingVertical:8},menuSmallTxt:{color:'rgba(150,200,240,0.5)',fontSize:13},
  resumeBtn:{backgroundColor:'#00AAFF',paddingHorizontal:44,paddingVertical:13,borderRadius:28,marginBottom:12,elevation:6},resumeTxt:{color:'#FFF',fontSize:17,fontWeight:'900'},
});

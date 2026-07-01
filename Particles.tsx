import React, { useEffect, useRef, memo } from 'react';
import { Animated, View, StyleSheet, Dimensions, Text } from 'react-native';
const { width: SW, height: SH } = Dimensions.get('window');

// ── 미사일 궤적 파티클 ────────────────────────────────────────────
interface TrailProps {
  x: number; y: number; color?: string; length?: number;
}
export const MissileTrail = memo(function MissileTrail({ x, y, color='#00FFFF', length=14 }: TrailProps) {
  return (
    <View style={{ position:'absolute', left:x-1.5, top:y, width:3, height:length, alignItems:'center' }}>
      {Array.from({length:5},(_,i)=>(
        <View key={i} style={{
          width:3-i*0.4, height:length/5,
          backgroundColor:color,
          opacity:1-i*0.18,
          borderRadius:2,
          shadowColor:color,
          shadowOffset:{width:0,height:0},
          shadowOpacity:0.9,
          shadowRadius:3,
        }}/>
      ))}
    </View>
  );
});

// ── 엔진 불꽃 ────────────────────────────────────────────────────
interface FlameProps {
  x: number; y: number; width?: number; intensity?: number;
}
export function EngineFlame({ x, y, width=6, intensity=1 }: FlameProps) {
  const flicker = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(flicker, { toValue:0.7+Math.random()*0.3, duration:50+Math.random()*50, useNativeDriver:true }),
      Animated.timing(flicker, { toValue:0.9+Math.random()*0.1, duration:50+Math.random()*50, useNativeDriver:true }),
    ])).start();
  }, []);

  const h = (12 + Math.random()*6) * intensity;
  return (
    <Animated.View style={{ position:'absolute', left:x-width/2, top:y, opacity:flicker, alignItems:'center' }}>
      {/* 외부 불꽃 (오렌지) */}
      <View style={{
        width, height:h*0.7,
        backgroundColor:'#FF6600',
        borderRadius:width/2,
        shadowColor:'#FF4400',
        shadowOffset:{width:0,height:0},
        shadowOpacity:0.9,
        shadowRadius:6,
      }}/>
      {/* 내부 코어 (밝은 노랑) */}
      <View style={{
        position:'absolute', top:2,
        width:width*0.5, height:h*0.45,
        backgroundColor:'#FFDD00',
        borderRadius:width/4,
        opacity:0.9,
      }}/>
      {/* 외부 글로우 */}
      <View style={{
        position:'absolute', top:-2,
        width:width*1.6, height:h*0.8,
        backgroundColor:'rgba(255,80,0,0.15)',
        borderRadius:width,
      }}/>
    </Animated.View>
  );
}

// ── 데미지 스파크 ─────────────────────────────────────────────────
interface SparkProps {
  x: number; y: number; count?: number; color?: string; onDone?: () => void;
}
export function DamageSparks({ x, y, count=8, color='#FF8800', onDone }: SparkProps) {
  const sparks = useRef(
    Array.from({length:count},(_,i)=>{
      const angle = (i/count)*Math.PI*2;
      const dist  = 20+Math.random()*25;
      return {
        tx: Math.cos(angle)*dist, ty: Math.sin(angle)*dist,
        anim: new Animated.ValueXY({x:0,y:0}),
        opacity: new Animated.Value(1),
        scale: new Animated.Value(1),
      };
    })
  ).current;

  useEffect(() => {
    const anims = sparks.map(s => Animated.parallel([
      Animated.timing(s.anim, { toValue:{x:s.tx,y:s.ty}, duration:280+Math.random()*150, useNativeDriver:true }),
      Animated.timing(s.opacity, { toValue:0, duration:350, useNativeDriver:true }),
      Animated.timing(s.scale, { toValue:0.2, duration:350, useNativeDriver:true }),
    ]));
    Animated.parallel(anims).start(() => onDone?.());
  }, []);

  return (
    <>
      {sparks.map((s,i)=>(
        <Animated.View key={i} style={{
          position:'absolute',
          left:x-3, top:y-3,
          width:6, height:6, borderRadius:3,
          backgroundColor: i%3===0 ? '#FFFFFF' : color,
          transform:[{translateX:s.anim.x},{translateY:s.anim.y},{scale:s.scale}],
          opacity:s.opacity,
          shadowColor:color,
          shadowOffset:{width:0,height:0},
          shadowOpacity:1,
          shadowRadius:4,
        }}/>
      ))}
    </>
  );
}

// ── 고품질 폭발 (다단계) ─────────────────────────────────────────
interface BigExplosionProps {
  x: number; y: number; radius?: number; isBoss?: boolean; onDone?: () => void;
}
export function BigExplosion({ x, y, radius=40, isBoss=false, onDone }: BigExplosionProps) {
  const scale1  = useRef(new Animated.Value(0.1)).current;
  const scale2  = useRef(new Animated.Value(0.1)).current;
  const scale3  = useRef(new Animated.Value(0.1)).current;
  const opacity1= useRef(new Animated.Value(1)).current;
  const opacity2= useRef(new Animated.Value(0.8)).current;
  const opacity3= useRef(new Animated.Value(0.6)).current;

  const dur = isBoss ? 700 : 380;

  useEffect(()=>{
    Animated.parallel([
      // 외부 링 (제일 빠름)
      Animated.timing(scale1,  {toValue:isBoss?2.8:1.8, duration:dur,     useNativeDriver:true}),
      Animated.timing(opacity1,{toValue:0,               duration:dur,     useNativeDriver:true}),
      // 중간 불꽃
      Animated.timing(scale2,  {toValue:isBoss?2.0:1.3, duration:dur*0.8, useNativeDriver:true}),
      Animated.timing(opacity2,{toValue:0,               duration:dur*0.8, useNativeDriver:true}),
      // 코어 (제일 느림)
      Animated.timing(scale3,  {toValue:isBoss?1.2:0.8, duration:dur*0.5, useNativeDriver:true}),
      Animated.timing(opacity3,{toValue:0,               duration:dur*0.5, useNativeDriver:true}),
    ]).start(()=>onDone?.());
  },[]);

  const r = radius;
  return (
    <>
      {/* 외부 링 (주황/빨강) */}
      <Animated.View style={{
        position:'absolute', left:x-r, top:y-r,
        width:r*2, height:r*2, borderRadius:r,
        backgroundColor: isBoss ? 'rgba(255,0,60,0.5)' : 'rgba(255,100,0,0.5)',
        transform:[{scale:scale1}], opacity:opacity1,
        shadowColor:isBoss?'#FF0044':'#FF6600',
        shadowOffset:{width:0,height:0}, shadowOpacity:1, shadowRadius:20,
      }}/>
      {/* 중간 불꽃 (오렌지/노랑) */}
      <Animated.View style={{
        position:'absolute', left:x-r*0.65, top:y-r*0.65,
        width:r*1.3, height:r*1.3, borderRadius:r*0.65,
        backgroundColor: isBoss ? 'rgba(255,50,100,0.7)' : 'rgba(255,180,0,0.7)',
        transform:[{scale:scale2}], opacity:opacity2,
      }}/>
      {/* 코어 (흰색) */}
      <Animated.View style={{
        position:'absolute', left:x-r*0.25, top:y-r*0.25,
        width:r*0.5, height:r*0.5, borderRadius:r*0.25,
        backgroundColor:'rgba(255,255,255,0.95)',
        transform:[{scale:scale3}], opacity:opacity3,
      }}/>
    </>
  );
}

// ── 콤보 텍스트 이펙트 ───────────────────────────────────────────
interface ComboTextProps {
  x: number; y: number; combo: number; onDone?: () => void;
}
export function ComboText({ x, y, combo, onDone }: ComboTextProps) {
  const translateY = useRef(new Animated.Value(0)).current;
  const scale      = useRef(new Animated.Value(0.3)).current;
  const opacity    = useRef(new Animated.Value(1)).current;

  useEffect(()=>{
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scale, { toValue:1.3, friction:4, tension:200, useNativeDriver:true }),
        Animated.timing(translateY,{toValue:-20,duration:200,useNativeDriver:true}),
      ]),
      Animated.parallel([
        Animated.spring(scale, { toValue:1.0, friction:6, tension:100, useNativeDriver:true }),
        Animated.timing(translateY,{toValue:-50,duration:500,useNativeDriver:true}),
        Animated.sequence([Animated.delay(250), Animated.timing(opacity,{toValue:0,duration:350,useNativeDriver:true})]),
      ]),
    ]).start(()=>onDone?.());
  },[]);

  const color = combo>=10?'#FF00FF':combo>=5?'#FF8800':'#FFD700';
  const size  = combo>=10?22:combo>=5?20:16;

  return (
    <Animated.Text style={{
      position:'absolute', left:x-40, top:y,
      color, fontSize:size, fontWeight:'900',
      transform:[{translateY},{scale}], opacity,
      textShadowColor:color, textShadowOffset:{width:0,height:0}, textShadowRadius:8,
      width:80, textAlign:'center',
    }}>
      {combo >= 10 ? `🔥${combo}콤보!!` : combo >= 5 ? `${combo}콤보!` : `${combo}콤보`}
    </Animated.Text>
  );
}

// ── 보스 경고 배너 ────────────────────────────────────────────────
interface BossWarningProps { visible: boolean }
export function BossWarning({ visible }: BossWarningProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale   = useRef(new Animated.Value(0.8)).current;

  useEffect(()=>{
    if (!visible) return;
    Animated.sequence([
      Animated.parallel([
        Animated.timing(opacity,{toValue:1,duration:200,useNativeDriver:true}),
        Animated.spring(scale,{toValue:1,friction:5,tension:120,useNativeDriver:true}),
      ]),
      Animated.delay(1500),
      Animated.timing(opacity,{toValue:0,duration:400,useNativeDriver:true}),
    ]).start();
  },[visible]);

  if (!visible) return null;
  return (
    <Animated.View style={{
      position:'absolute',top:'35%',left:20,right:20,
      backgroundColor:'rgba(255,0,50,0.2)',
      borderRadius:16,padding:16,alignItems:'center',
      borderWidth:2,borderColor:'rgba(255,0,50,0.6)',
      opacity,transform:[{scale}],
      shadowColor:'#FF0044',shadowOffset:{width:0,height:0},shadowOpacity:1,shadowRadius:20,
    }}>
      <Text style={{color:'#FF4466',fontSize:26,fontWeight:'900',letterSpacing:3}}>⚠️ BOSS ⚠️</Text>
      <Text style={{color:'rgba(255,180,180,0.9)',fontSize:14,marginTop:4}}>보스 등장! 폭탄을 사용하세요!</Text>
    </Animated.View>
  );
}

// ── 보스 격파 전용 메가 임팩트 (TikTok용 화려함 극대화) ─────────
import { SW, SH } from '../constants/game';

interface MegaBossDeathProps {
  x: number; y: number; onDone?: () => void;
}
export function MegaBossDeath({ x, y, onDone }: MegaBossDeathProps) {
  const ringScale  = useRef(new Animated.Value(0.1)).current;
  const ringOpacity= useRef(new Animated.Value(1)).current;
  const flashOpacity = useRef(new Animated.Value(1)).current;
  const debris = useRef(
    Array.from({ length: 16 }, (_, i) => {
      const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
      const dist  = 80 + Math.random() * 120;
      return {
        tx: Math.cos(angle) * dist,
        ty: Math.sin(angle) * dist,
        anim: new Animated.ValueXY({ x: 0, y: 0 }),
        opacity: new Animated.Value(1),
        rotate: new Animated.Value(0),
        size: 4 + Math.random() * 8,
      };
    })
  ).current;

  useEffect(() => {
    // 충격파 링 (화면을 가득 채울 정도로 크게)
    Animated.parallel([
      Animated.timing(ringScale,   { toValue: 8,   duration: 900, useNativeDriver: true }),
      Animated.timing(ringOpacity, { toValue: 0,   duration: 900, useNativeDriver: true }),
      Animated.timing(flashOpacity,{ toValue: 0,   duration: 350, useNativeDriver: true }),
    ]).start();

    // 파편 비산
    const debrisAnims = debris.map(d => Animated.parallel([
      Animated.timing(d.anim, { toValue: { x: d.tx, y: d.ty }, duration: 700 + Math.random()*300, useNativeDriver: true }),
      Animated.timing(d.opacity, { toValue: 0, duration: 900, useNativeDriver: true }),
      Animated.timing(d.rotate, { toValue: Math.random() > 0.5 ? 8 : -8, duration: 900, useNativeDriver: true }),
    ]));
    Animated.stagger(15, debrisAnims).start(() => onDone?.());
  }, []);

  const rotateInterp = (anim: Animated.Value) => anim.interpolate({
    inputRange: [-8, 8], outputRange: ['-2880deg', '2880deg'],
  });

  return (
    <>
      {/* 전체 화면 플래시 */}
      <Animated.View style={{
        position: 'absolute', left: 0, top: 0, width: SW, height: SH,
        backgroundColor: 'rgba(255,255,255,0.95)', opacity: flashOpacity,
      }} />

      {/* 거대 충격파 링 */}
      <Animated.View style={{
        position: 'absolute', left: x - 50, top: y - 50,
        width: 100, height: 100, borderRadius: 50,
        borderWidth: 6, borderColor: '#FF0044',
        transform: [{ scale: ringScale }], opacity: ringOpacity,
        shadowColor: '#FF0044', shadowOffset: { width:0, height:0 }, shadowOpacity: 1, shadowRadius: 30,
      }} />

      {/* 다중 코어 폭발 */}
      <BigExplosion x={x} y={y} radius={70} isBoss />
      <BigExplosion x={x-20} y={y-15} radius={45} isBoss />
      <BigExplosion x={x+25} y={y+10} radius={50} isBoss />

      {/* 파편 비산 */}
      {debris.map((d, i) => (
        <Animated.View key={i} style={{
          position: 'absolute', left: x - d.size/2, top: y - d.size/2,
          width: d.size, height: d.size,
          backgroundColor: i % 3 === 0 ? '#FFD700' : i % 3 === 1 ? '#FF4444' : '#FF8800',
          opacity: d.opacity,
          transform: [
            { translateX: d.anim.x }, { translateY: d.anim.y },
            { rotate: rotateInterp(d.rotate) },
          ],
          shadowColor: '#FF4400', shadowOffset:{width:0,height:0}, shadowOpacity: 0.9, shadowRadius: 4,
        }} />
      ))}

      {/* 보스 격파 텍스트 */}
      <Animated.Text style={{
        position: 'absolute', left: x - 100, top: y - 80, width: 200, textAlign: 'center',
        color: '#FFD700', fontSize: 28, fontWeight: '900',
        textShadowColor: '#FF0044', textShadowOffset: { width:0, height:0 }, textShadowRadius: 16,
        opacity: ringOpacity,
        transform: [{ scale: ringScale.interpolate({ inputRange:[0.1,1.5,8], outputRange:[0.5,1.3,1.3] }) }],
      }}>
        👑 BOSS DOWN!
      </Animated.Text>
    </>
  );
}

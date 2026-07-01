import React, { useEffect, useRef, memo } from 'react';
import { Animated, View, StyleSheet, Easing, Text } from 'react-native';
import { SW, SH, MapId, MAPS } from '../constants/game';

interface ParallaxBGProps {
  mapId: MapId;
  speed?: number;
}

// 각 맵별 레이어 설정
const MAP_LAYERS = {
  ocean: {
    sky: ['#001840','#002860','#001040'],
    stars: true,
    clouds: true,
    terrain: 'islands',
    particles: 'none',
  },
  desert: {
    sky: ['#B8620A','#E8820A','#8B4513'],
    stars: false,
    clouds: false,
    terrain: 'dunes',
    particles: 'sand',
  },
  arctic: {
    sky: ['#80A8C8','#B0D0E8','#607898'],
    stars: false,
    clouds: true,
    terrain: 'ice',
    particles: 'snow',
  },
  jungle: {
    sky: ['#0A3010','#144020','#062008'],
    stars: false,
    clouds: true,
    terrain: 'trees',
    particles: 'none',
  },
  city: {
    sky: ['#080818','#101030','#050510'],
    stars: true,
    clouds: false,
    terrain: 'buildings',
    particles: 'sparks',
  },
  space: {
    sky: ['#000008','#000518','#000005'],
    stars: true,
    clouds: false,
    terrain: 'asteroids',
    particles: 'nebula',
  },
};

// 별 위치 (고정)
const STARS = Array.from({ length: 40 }, (_, i) => ({
  x: (i * 137.5) % SW,
  y: (i * 97.3 * 2) % (SH * 2),
  size: i % 5 === 0 ? 3 : i % 3 === 0 ? 2 : 1.5,
  opacity: 0.25 + (i % 6) * 0.1,
  twinkle: i % 4 === 0,
}));

// 구름 위치
const CLOUDS = Array.from({ length: 6 }, (_, i) => ({
  x: (i * 89.3) % (SW - 100),
  y: (i * 67.1 * 1.5) % (SH * 2),
  w: 60 + (i % 3) * 40,
  h: 20 + (i % 2) * 12,
  opacity: 0.12 + (i % 4) * 0.05,
  speed: 0.4 + (i % 3) * 0.2,
}));

// 섬/지형 위치
const TERRAINS = Array.from({ length: 5 }, (_, i) => ({
  x: (i * 113.7) % (SW - 80),
  y: (i * 157.3 * 2) % (SH * 2),
  w: 50 + (i % 3) * 50,
  h: 30 + (i % 2) * 25,
}));

const ParallaxBG = memo(function ParallaxBG({ mapId, speed = 2 }: ParallaxBGProps) {
  const layer1Y = useRef(new Animated.Value(0)).current; // 느림 (배경)
  const layer2Y = useRef(new Animated.Value(0)).current; // 보통 (중간)
  const layer3Y = useRef(new Animated.Value(0)).current; // 빠름 (전경)
  const twinkle = useRef(new Animated.Value(0)).current;

  const map = MAP_LAYERS[mapId] ?? MAP_LAYERS.ocean;
  const mapDef = MAPS.find(m => m.id === mapId) ?? MAPS[0];

  useEffect(() => {
    // 파랄락스 레이어별 다른 속도
    const makeLoop = (anim: Animated.Value, dur: number) =>
      Animated.loop(
        Animated.timing(anim, { toValue: SH, duration: dur, easing: Easing.linear, useNativeDriver: true })
      );

    const a1 = makeLoop(layer1Y, (SH / (speed * 0.4)) * 16);
    const a2 = makeLoop(layer2Y, (SH / (speed * 0.7)) * 16);
    const a3 = makeLoop(layer3Y, (SH / speed) * 16);

    // 별 반짝임
    const tw = Animated.loop(Animated.sequence([
      Animated.timing(twinkle, { toValue:1, duration:1500, useNativeDriver:true }),
      Animated.timing(twinkle, { toValue:0, duration:1500, useNativeDriver:true }),
    ]));

    a1.start(); a2.start(); a3.start();
    if (map.stars) tw.start();

    return () => { a1.stop(); a2.stop(); a3.stop(); tw.stop(); };
  }, [mapId, speed]);

  const twinkleOp = twinkle.interpolate({ inputRange:[0,1], outputRange:[0.3, 1.0] });

  return (
    <View style={[styles.root, { backgroundColor: mapDef.bgTop }]}>

      {/* ── 레이어 1: 가장 먼 배경 (별/성운) ─────────────────── */}
      <Animated.View style={[styles.layer, { transform:[{ translateY: layer1Y }] }]}>
        {map.stars && STARS.map((s, i) => (
          <Animated.View key={i} style={[styles.star, {
            left: s.x, top: s.y - SH,
            width: s.size, height: s.size,
            opacity: s.twinkle ? twinkleOp : s.opacity,
            backgroundColor: mapId === 'space' ? '#FFFFFF'
              : mapId === 'city' ? '#FFEECC' : '#CCDDFF',
          }]} />
        ))}
        {map.stars && STARS.map((s, i) => (
          <Animated.View key={`s2_${i}`} style={[styles.star, {
            left: s.x, top: s.y,
            width: s.size, height: s.size,
            opacity: s.twinkle ? twinkleOp : s.opacity,
            backgroundColor: mapId === 'space' ? '#FFFFFF'
              : mapId === 'city' ? '#FFEECC' : '#CCDDFF',
          }]} />
        ))}

        {/* 성운 (우주 맵) */}
        {mapId === 'space' && (
          <>
            <View style={[styles.nebula,{left:20,top:SH*0.1-SH,width:120,height:80,backgroundColor:'rgba(100,0,200,0.12)'}]}/>
            <View style={[styles.nebula,{left:SW-140,top:SH*0.5-SH,width:100,height:60,backgroundColor:'rgba(0,100,200,0.10)'}]}/>
            <View style={[styles.nebula,{left:60,top:SH*0.8-SH,width:150,height:100,backgroundColor:'rgba(200,0,100,0.08)'}]}/>
            <View style={[styles.nebula,{left:20,top:SH*0.1,width:120,height:80,backgroundColor:'rgba(100,0,200,0.12)'}]}/>
            <View style={[styles.nebula,{left:SW-140,top:SH*0.5,width:100,height:60,backgroundColor:'rgba(0,100,200,0.10)'}]}/>
          </>
        )}
      </Animated.View>

      {/* ── 레이어 2: 중간 (구름/지형) ────────────────────────── */}
      <Animated.View style={[styles.layer, { transform:[{ translateY: layer2Y }] }]}>
        {/* 구름 */}
        {map.clouds && CLOUDS.map((c, i) => (
          <React.Fragment key={i}>
            <View style={[styles.cloud, { left:c.x, top:c.y-SH, width:c.w, height:c.h, opacity:c.opacity }]}/>
            <View style={[styles.cloud, { left:c.x, top:c.y,    width:c.w, height:c.h, opacity:c.opacity }]}/>
          </React.Fragment>
        ))}

        {/* 건물 (도시 맵) */}
        {mapId === 'city' && Array.from({length:12},(_,i)=>(
          <React.Fragment key={i}>
            {[0,1].map(rep=>(
              <View key={rep} style={[styles.building, {
                left:i*(SW/12),
                top:(rep===0?SH*1.1:SH*0.1)+((i%3)*30),
                width:SW/12-2,
                height:60+(i%4)*50,
                backgroundColor:`rgba(${15+i*4},${15+i*2},${40+i*8},0.9)`,
              }]}>
                {/* 건물 창문 */}
                {Array.from({length:4},(_,j)=>(
                  <View key={j} style={[styles.window,{
                    top:10+j*14, opacity: Math.random()>0.4?1:0.1,
                  }]}/>
                ))}
              </View>
            ))}
          </React.Fragment>
        ))}

        {/* 소행성 (우주 맵) */}
        {mapId === 'space' && Array.from({length:8},(_,i)=>(
          <React.Fragment key={i}>
            <View style={[styles.asteroid,{
              left:(i*131)%SW, top:(i*173*2)%(SH*2)-SH,
              width:14+i*4, height:14+i*4, borderRadius:8+i*2,
              backgroundColor:`rgba(${60+i*8},${50+i*5},${40+i*5},0.65)`,
            }]}/>
            <View style={[styles.asteroid,{
              left:(i*131)%SW, top:(i*173*2)%(SH*2),
              width:14+i*4, height:14+i*4, borderRadius:8+i*2,
              backgroundColor:`rgba(${60+i*8},${50+i*5},${40+i*5},0.65)`,
            }]}/>
          </React.Fragment>
        ))}
      </Animated.View>

      {/* ── 레이어 3: 가장 가까운 전경 (섬/언덕) ──────────────── */}
      <Animated.View style={[styles.layer, { transform:[{ translateY: layer3Y }] }]}>
        {/* 섬 (바다 맵) */}
        {mapId === 'ocean' && TERRAINS.map((t, i) => (
          <React.Fragment key={i}>
            <View style={[styles.island,{left:t.x,top:t.y-SH,width:t.w,height:t.h}]}>
              <View style={[styles.islandTop,{width:t.w*0.6,height:t.h*0.4}]}/>
            </View>
            <View style={[styles.island,{left:t.x,top:t.y,width:t.w,height:t.h}]}>
              <View style={[styles.islandTop,{width:t.w*0.6,height:t.h*0.4}]}/>
            </View>
          </React.Fragment>
        ))}

        {/* 모래언덕 (사막) */}
        {mapId === 'desert' && Array.from({length:6},(_,i)=>(
          <React.Fragment key={i}>
            {[0,1].map(rep=>(
              <View key={rep} style={[styles.dune,{
                left:(i*73)%(SW-120), top:SH*(0.4+rep)+((i%3)*60),
                width:120+(i%3)*60, height:30+(i%2)*20,
              }]}/>
            ))}
          </React.Fragment>
        ))}

        {/* 빙산 (북극) */}
        {mapId === 'arctic' && Array.from({length:6},(_,i)=>(
          <React.Fragment key={i}>
            {[0,1].map(rep=>(
              <View key={rep} style={[styles.iceberg,{
                left:(i*89)%(SW-60), top:SH*(0.4+rep)+((i%3)*50),
                width:40+(i%3)*30, height:40+(i%2)*30,
                borderRadius:8+(i%3)*4,
              }]}/>
            ))}
          </React.Fragment>
        ))}

        {/* 나무 (정글) */}
        {mapId === 'jungle' && Array.from({length:8},(_,i)=>(
          <React.Fragment key={i}>
            {[0,1].map(rep=>(
              <View key={rep} style={{position:'absolute', left:(i*47)%(SW-30), top:SH*(0.3+rep)+((i%4)*45)}}>
                <View style={[styles.treeTrunk,{width:8+(i%2)*4}]}/>
                <View style={[styles.treeTop,{width:30+(i%3)*20,height:35+(i%2)*20,left:-(12+(i%3)*10-4+(i%2)*2)}]}/>
              </View>
            ))}
          </React.Fragment>
        ))}
      </Animated.View>

      {/* 상단 그라데이션 오버레이 */}
      <View style={styles.topFade} />
    </View>
  );
});

export default ParallaxBG;

const styles = StyleSheet.create({
  root:    { ...StyleSheet.absoluteFillObject, overflow:'hidden' },
  layer:   { position:'absolute', width:'100%', height:SH*2 },
  star:    { position:'absolute', borderRadius:2 },
  nebula:  { position:'absolute', borderRadius:60 },
  cloud:   { position:'absolute', backgroundColor:'rgba(255,255,255,0.75)', borderRadius:16 },
  building:{ position:'absolute', overflow:'hidden' },
  window:  { position:'absolute', left:4, right:4, height:6, backgroundColor:'rgba(255,220,100,0.6)', borderRadius:1 },
  island:  { position:'absolute', backgroundColor:'#1a4a1a', borderRadius:16, overflow:'hidden', justifyContent:'flex-start', alignItems:'center' },
  islandTop:{ backgroundColor:'#0a3010', borderRadius:8, marginTop:2 },
  dune:    { position:'absolute', backgroundColor:'#C8820A', borderRadius:40 },
  iceberg: { position:'absolute', backgroundColor:'#C8E8F8', opacity:0.7 },
  treeTrunk:{ backgroundColor:'#5D3A1A', height:20, borderRadius:3, alignSelf:'center' },
  treeTop: { backgroundColor:'#1a5c1a', borderRadius:30, position:'absolute', top:-25 },
  asteroid:{ position:'absolute' },
  topFade: { position:'absolute', top:0, left:0, right:0, height:60, backgroundColor:'rgba(0,0,0,0)' },
});

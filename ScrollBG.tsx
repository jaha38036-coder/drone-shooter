import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';
import { SW, SH } from '../constants/game';

const MAP_COLORS: Record<string,{bg:string;mid:string;top:string}> = {
  ocean:  { bg:'#001840', mid:'#002860', top:'#001040' },
  desert: { bg:'#6B3A0A', mid:'#8B4A0A', top:'#4A2508' },
  arctic: { bg:'#6080A0', mid:'#80A8C8', top:'#405870' },
  jungle: { bg:'#0A2810', mid:'#0F3818', top:'#071C0A' },
  city:   { bg:'#080818', mid:'#0A0A22', top:'#050510' },
  space:  { bg:'#000008', mid:'#000510', top:'#000005' },
};

const STARS = Array.from({length:30},(_,i)=>({ x:(i*137.5)%SW, y:(i*97.3*2)%(SH*2), s:i%4===0?3:i%3===0?2:1.5, op:0.2+(i%6)*0.08 }));
const CLOUDS = Array.from({length:5},(_,i)=>({ x:(i*89)%(SW-100), y:(i*67*2)%(SH*2), w:60+(i%3)*40, h:18+(i%2)*12, op:0.1+(i%4)*0.04 }));

interface Props { mapId: string; speed?: number; }

export default function ScrollBG({ mapId, speed=2.2 }: Props) {
  const scrollY = useRef(new Animated.Value(0)).current;
  const colors = MAP_COLORS[mapId] ?? MAP_COLORS.ocean;
  const showStars = ['space','city','ocean'].includes(mapId);
  const showClouds = ['ocean','arctic','jungle'].includes(mapId);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(scrollY, { toValue:SH, duration:(SH/speed)*16, easing:Easing.linear, useNativeDriver:true })
    );
    loop.start();
    return () => loop.stop();
  }, [mapId, speed]);

  return (
    <View style={[st.root, { backgroundColor:colors.bg }]}>
      {/* 그리드 */}
      {Array.from({length:8}).map((_,i)=>(
        <View key={`h${i}`} style={[st.gridH,{top:(i+1)*(SH/9),opacity:0.06}]}/>
      ))}
      {Array.from({length:5}).map((_,i)=>(
        <View key={`v${i}`} style={[st.gridV,{left:(i+1)*(SW/6),opacity:0.06}]}/>
      ))}
      {/* 스크롤 레이어 */}
      <Animated.View style={[st.layer,{transform:[{translateY:scrollY}]}]}>
        {/* 별 */}
        {showStars && STARS.map((s,i)=>(
          <React.Fragment key={i}>
            <View style={{position:'absolute',left:s.x,top:s.y-SH,width:s.s,height:s.s,borderRadius:s.s/2,backgroundColor:'#CCDDFF',opacity:s.op}}/>
            <View style={{position:'absolute',left:s.x,top:s.y,     width:s.s,height:s.s,borderRadius:s.s/2,backgroundColor:'#CCDDFF',opacity:s.op}}/>
          </React.Fragment>
        ))}
        {/* 구름 */}
        {showClouds && CLOUDS.map((c,i)=>(
          <React.Fragment key={i}>
            <View style={{position:'absolute',left:c.x,top:c.y-SH,width:c.w,height:c.h,borderRadius:c.h/2,backgroundColor:'#FFFFFF',opacity:c.op}}/>
            <View style={{position:'absolute',left:c.x,top:c.y,    width:c.w,height:c.h,borderRadius:c.h/2,backgroundColor:'#FFFFFF',opacity:c.op}}/>
          </React.Fragment>
        ))}
        {/* 우주 성운 */}
        {mapId==='space' && (
          <>
            <View style={{position:'absolute',left:20,top:SH*0.2-SH,width:130,height:80,borderRadius:60,backgroundColor:'rgba(100,0,200,0.1)'}}/>
            <View style={{position:'absolute',left:SW-140,top:SH*0.6-SH,width:100,height:70,borderRadius:50,backgroundColor:'rgba(0,100,200,0.09)'}}/>
            <View style={{position:'absolute',left:20,top:SH*0.2,width:130,height:80,borderRadius:60,backgroundColor:'rgba(100,0,200,0.1)'}}/>
            <View style={{position:'absolute',left:SW-140,top:SH*0.6,width:100,height:70,borderRadius:50,backgroundColor:'rgba(0,100,200,0.09)'}}/>
          </>
        )}
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  root:  { ...StyleSheet.absoluteFillObject, overflow:'hidden' },
  layer: { position:'absolute', width:'100%', height:SH*2 },
  gridH: { position:'absolute', left:0, right:0, height:1, backgroundColor:'#00CCFF' },
  gridV: { position:'absolute', top:0, bottom:0, width:1, backgroundColor:'#00CCFF' },
});

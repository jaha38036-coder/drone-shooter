import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';

interface Props { x:number; y:number; size?:number; color?:string; isBoss?:boolean; onDone?:()=>void; }

export default function Explosion({ x,y,size=40,color='#FF8800',isBoss=false,onDone }: Props) {
  const s1=useRef(new Animated.Value(0.1)).current;
  const o1=useRef(new Animated.Value(1)).current;
  const s2=useRef(new Animated.Value(0.1)).current;
  const o2=useRef(new Animated.Value(0.8)).current;
  const dur=isBoss?700:380;

  useEffect(()=>{
    Animated.parallel([
      Animated.timing(s1,{toValue:isBoss?2.8:1.8,duration:dur,    useNativeDriver:true}),
      Animated.timing(o1,{toValue:0,             duration:dur,    useNativeDriver:true}),
      Animated.timing(s2,{toValue:isBoss?1.8:1.2,duration:dur*.7, useNativeDriver:true}),
      Animated.timing(o2,{toValue:0,             duration:dur*.7, useNativeDriver:true}),
    ]).start(()=>onDone?.());
  },[]);

  const r=size/2;
  return (
    <>
      <Animated.View style={{position:'absolute',left:x-r,top:y-r,width:size,height:size,borderRadius:r,backgroundColor:isBoss?'rgba(255,0,60,0.55)':'rgba(255,120,0,0.55)',transform:[{scale:s1}],opacity:o1}}/>
      <Animated.View style={{position:'absolute',left:x-r*.6,top:y-r*.6,width:size*.7,height:size*.7,borderRadius:r*.6,backgroundColor:isBoss?'rgba(255,50,100,0.75)':'rgba(255,220,0,0.75)',transform:[{scale:s2}],opacity:o2}}/>
    </>
  );
}

import React from 'react';
import Svg, { Polygon, Path, Circle, Rect, Defs, LinearGradient, Stop, G } from 'react-native-svg';

interface Props {
  color?: string; trailColor?: string; flameColor?: string;
  size?: number; planeId?: string; hp?: number; maxHp?: number;
}

export default function PlayerPlane({
  color='#00CCFF', trailColor='#00FFFF', flameColor='#FF5500',
  size=44, planeId='fighter', hp=100, maxHp=100,
}: Props) {
  const w=size; const h=Math.round(size*1.35);
  const hpPct=Math.max(0,hp/maxHp);
  const hpColor=hpPct>0.6?'#00FF88':hpPct>0.3?'#FFCC00':'#FF4444';
  const gid=`pg_${planeId}`;
  const fid=`fg_${planeId}`;

  return (
    <Svg width={w} height={h+6} viewBox="0 0 44 65">
      <Defs>
        <LinearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%"  stopColor={color} stopOpacity="0.55"/>
          <Stop offset="50%" stopColor={color} stopOpacity="1"/>
          <Stop offset="100%" stopColor={color} stopOpacity="0.55"/>
        </LinearGradient>
        <LinearGradient id={fid} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%"  stopColor={flameColor} stopOpacity="1"/>
          <Stop offset="100%" stopColor={flameColor} stopOpacity="0"/>
        </LinearGradient>
      </Defs>

      {/* HP 바 */}
      <Rect x="2" y="60" width="40" height="3" rx="1.5" fill="rgba(0,0,0,0.45)"/>
      <Rect x="2" y="60" width={40*hpPct} height="3" rx="1.5" fill={hpColor}/>

      {planeId==='fighter' && (
        <G>
          <Polygon points="22,2 15,30 29,30" fill={`url(#${gid})`} opacity="0.95"/>
          <Polygon points="22,10 3,36 15,31"  fill={color} opacity="0.72"/>
          <Polygon points="22,10 41,36 29,31" fill={color} opacity="0.72"/>
          <Rect x="19.5" y="28" width="5" height="18" rx="2" fill={`url(#${gid})`}/>
          <Circle cx="22" cy="5"  r="2.5" fill="#FFF" opacity="0.5"/>
          <Rect x="20" y="44" width="4" height="12" rx="2" fill={`url(#${fid})`} opacity="0.85"/>
        </G>
      )}
      {planeId==='heavy' && (
        <G>
          <Polygon points="22,2 13,26 31,26" fill={`url(#${gid})`} opacity="0.95"/>
          <Polygon points="22,8 1,38 14,30"  fill={color} opacity="0.68"/>
          <Polygon points="22,8 43,38 30,30" fill={color} opacity="0.68"/>
          <Rect x="17" y="24" width="10" height="22" rx="3" fill={`url(#${gid})`} opacity="0.9"/>
          <Circle cx="22" cy="5" r="3.5" fill="#FFF" opacity="0.42"/>
          <Rect x="12" y="34" width="5" height="8" rx="1.5" fill={color} opacity="0.6"/>
          <Rect x="27" y="34" width="5" height="8" rx="1.5" fill={color} opacity="0.6"/>
          <Rect x="19" y="44" width="6" height="14" rx="3" fill={`url(#${fid})`} opacity="0.85"/>
        </G>
      )}
      {planeId==='speeder' && (
        <G>
          <Polygon points="22,0 19,28 25,28" fill={`url(#${gid})`} opacity="0.95"/>
          <Polygon points="22,12 7,32 19,26"  fill={color} opacity="0.72"/>
          <Polygon points="22,12 37,32 25,26" fill={color} opacity="0.72"/>
          <Rect x="20.5" y="26" width="3" height="22" rx="1.5" fill={`url(#${gid})`}/>
          <Circle cx="22" cy="4" r="2" fill="#FFF" opacity="0.55"/>
          <Rect x="20.5" y="46" width="3" height="12" rx="1.5" fill={`url(#${fid})`} opacity="0.9"/>
        </G>
      )}
      {planeId==='bomber' && (
        <G>
          <Polygon points="22,4 16,24 28,24" fill={`url(#${gid})`} opacity="0.95"/>
          <Polygon points="22,8 0,36 16,28"  fill={color} opacity="0.68"/>
          <Polygon points="22,8 44,36 28,28" fill={color} opacity="0.68"/>
          <Rect x="16" y="22" width="12" height="24" rx="4" fill={`url(#${gid})`} opacity="0.85"/>
          <Circle cx="22" cy="8"  r="4"   fill={flameColor} opacity="0.72"/>
          <Circle cx="15" cy="32" r="3"   fill={flameColor} opacity="0.6"/>
          <Circle cx="29" cy="32" r="3"   fill={flameColor} opacity="0.6"/>
          <Rect x="19" y="44" width="6" height="14" rx="3" fill={`url(#${fid})`} opacity="0.85"/>
        </G>
      )}
      {planeId==='stealth' && (
        <G>
          <Polygon points="22,2 10,32 34,32" fill={color} opacity="0.62"/>
          <Polygon points="22,16 1,42 18,34"  fill={color} opacity="0.52"/>
          <Polygon points="22,16 43,42 26,34" fill={color} opacity="0.52"/>
          <Rect x="20.5" y="30" width="3" height="20" rx="1.5" fill={`url(#${gid})`} opacity="0.78"/>
          <Circle cx="22" cy="10" r="2.5" fill="#FFF" opacity="0.32"/>
          <Rect x="20.5" y="48" width="3" height="10" rx="1.5" fill={`url(#${fid})`} opacity="0.8"/>
        </G>
      )}
    </Svg>
  );
}

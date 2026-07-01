import React from 'react';
import Svg, { Polygon, Circle, Rect, G, Defs, LinearGradient, Stop } from 'react-native-svg';

interface Props { type?: string; size?: number; hp?: number; maxHp?: number; }

export default function EnemyPlane({ type='drone', size=28, hp=30, maxHp=30 }: Props) {
  const hpPct = Math.max(0, hp/maxHp);
  const hpColor = hpPct>0.6?'#00FF88':hpPct>0.3?'#FFCC00':'#FF4444';

  return (
    <Svg width={size} height={size+6} viewBox="0 0 40 46">
      <Defs>
        <LinearGradient id={`eg_${type}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%"  stopColor={type==='boss'?'#FF0044':type==='elite'?'#FF00AA':type==='heavy'?'#FF6600':'#FF3333'} stopOpacity="1"/>
          <Stop offset="100%" stopColor={type==='boss'?'#880022':type==='elite'?'#880055':type==='heavy'?'#882200':'#881111'} stopOpacity="1"/>
        </LinearGradient>
      </Defs>

      {/* HP 바 */}
      <Rect x="2" y="42" width="36" height="2.5" rx="1.2" fill="rgba(0,0,0,0.4)"/>
      <Rect x="2" y="42" width={36*hpPct} height="2.5" rx="1.2" fill={hpColor}/>

      {type==='drone' && (
        <G>
          <Circle cx="20" cy="20" r="9" fill={`url(#eg_${type})`} opacity="0.92"/>
          <Circle cx="20" cy="20" r="4" fill="#FF0000"/>
          <Rect x="2"  y="18" width="12" height="4" rx="2" fill="#CC2222" opacity="0.8"/>
          <Rect x="26" y="18" width="12" height="4" rx="2" fill="#CC2222" opacity="0.8"/>
          <Ellipse cx="6"  cy="14" rx="5" ry="2.5" fill="#AA2222" opacity="0.7"/>
          <Ellipse cx="34" cy="14" rx="5" ry="2.5" fill="#AA2222" opacity="0.7"/>
          <Ellipse cx="6"  cy="26" rx="5" ry="2.5" fill="#AA2222" opacity="0.7"/>
          <Ellipse cx="34" cy="26" rx="5" ry="2.5" fill="#AA2222" opacity="0.7"/>
        </G>
      )}
      {type==='fighter' && (
        <G>
          <Polygon points="20,2 13,22 27,22" fill={`url(#eg_${type})`} opacity="0.92"/>
          <Polygon points="20,10 4,30 13,24"  fill="#FF4444" opacity="0.72"/>
          <Polygon points="20,10 36,30 27,24" fill="#FF4444" opacity="0.72"/>
          <Rect x="18" y="20" width="4" height="16" rx="2" fill="#FF2222"/>
          <Circle cx="20" cy="5" r="2.5" fill="#FF8888" opacity="0.7"/>
        </G>
      )}
      {type==='heavy' && (
        <G>
          <Polygon points="20,2 11,22 29,22" fill={`url(#eg_${type})`} opacity="0.95"/>
          <Polygon points="20,8 2,34 13,26"  fill="#FF6600" opacity="0.7"/>
          <Polygon points="20,8 38,34 27,26" fill="#FF6600" opacity="0.7"/>
          <Rect x="16" y="20" width="8" height="20" rx="3" fill="#CC4400" opacity="0.9"/>
          <Rect x="9"  y="28" width="5" height="8" rx="1.5" fill="#FF6600" opacity="0.6"/>
          <Rect x="26" y="28" width="5" height="8" rx="1.5" fill="#FF6600" opacity="0.6"/>
        </G>
      )}
      {type==='elite' && (
        <G>
          <Polygon points="20,2 13,20 27,20" fill={`url(#eg_${type})`} opacity="0.95"/>
          <Polygon points="20,8 2,34 13,24"  fill="#FF00AA" opacity="0.72"/>
          <Polygon points="20,8 38,34 27,24" fill="#FF00AA" opacity="0.72"/>
          <Rect x="18" y="18" width="4" height="20" rx="2" fill="#CC0088"/>
          <Circle cx="20" cy="5"  r="3"   fill="#FF88FF" opacity="0.8"/>
          <Circle cx="12" cy="20" r="2.5" fill="#FF44AA" opacity="0.6"/>
          <Circle cx="28" cy="20" r="2.5" fill="#FF44AA" opacity="0.6"/>
        </G>
      )}
      {type==='boss' && (
        <G>
          <Polygon points="20,1 10,28 30,28" fill={`url(#eg_${type})`} opacity="0.95"/>
          <Polygon points="20,8 0,36 12,28"  fill="#CC0033" opacity="0.72"/>
          <Polygon points="20,8 40,36 28,28" fill="#CC0033" opacity="0.72"/>
          <Rect x="17" y="26" width="6" height="14" rx="2.5" fill="#FF0044" opacity="0.9"/>
          <Circle cx="20" cy="14" r="5" fill="#FF4466" opacity="0.85"/>
          <Circle cx="20" cy="14" r="2.5" fill="#FFF" opacity="0.6"/>
          <Rect x="8"  y="30" width="5" height="6" rx="1.5" fill="#880022" opacity="0.75"/>
          <Rect x="27" y="30" width="5" height="6" rx="1.5" fill="#880022" opacity="0.75"/>
        </G>
      )}
    </Svg>
  );
}

// SVG Ellipse import 빠진 것 보정용
function Ellipse({cx,cy,rx,ry,fill,opacity}: any) {
  return <Circle cx={cx} cy={cy} r={(rx+ry)/2} fill={fill} opacity={opacity}/>;
}

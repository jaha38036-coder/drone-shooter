import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { DifficultyLevel, DIFFICULTIES } from '../utils/difficulty';

interface DifficultySelectorProps {
  selected: DifficultyLevel;
  onChange: (d: DifficultyLevel) => void;
}

export default function DifficultySelector({ selected, onChange }: DifficultySelectorProps) {
  return (
    <View style={styles.root}>
      <Text style={styles.label}>난이도 선택</Text>
      <View style={styles.row}>
        {(Object.keys(DIFFICULTIES) as DifficultyLevel[]).map(d => {
          const cfg = DIFFICULTIES[d];
          const isSelected = d === selected;
          return (
            <TouchableOpacity
              key={d}
              style={[
                styles.btn,
                isSelected && styles.btnSelected,
                d === 'easy'   && isSelected && { borderColor:'#00CC66' },
                d === 'normal' && isSelected && { borderColor:'#00AAFF' },
                d === 'hard'   && isSelected && { borderColor:'#FF4444' },
              ]}
              onPress={() => onChange(d)}
            >
              <Text style={styles.icon}>{cfg.icon}</Text>
              <Text style={[
                styles.diffLabel,
                isSelected && { color: d==='easy'?'#00CC66':d==='hard'?'#FF4444':'#00AAFF' },
              ]}>
                {cfg.label}
              </Text>
              {d === 'hard' && (
                <View style={styles.badge}>
                  <Text style={styles.badgeTxt}>×1.4점</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={styles.desc}>{DIFFICULTIES[selected].desc}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root:  { gap: 8 },
  label: { color:'rgba(160,200,255,0.65)', fontSize:11, fontWeight:'700', letterSpacing:1.5 },
  row:   { flexDirection:'row', gap:8 },
  btn: {
    flex:1, alignItems:'center', paddingVertical:10, borderRadius:16,
    backgroundColor:'rgba(255,255,255,0.04)',
    borderWidth:1.5, borderColor:'rgba(255,255,255,0.1)', gap:3,
  },
  btnSelected: { backgroundColor:'rgba(0,200,255,0.08)' },
  icon:      { fontSize:22 },
  diffLabel: { color:'rgba(200,230,255,0.7)', fontSize:13, fontWeight:'800' },
  badge: {
    backgroundColor:'rgba(255,68,68,0.2)', borderRadius:8,
    paddingHorizontal:5, paddingVertical:1,
    borderWidth:1, borderColor:'rgba(255,68,68,0.4)',
  },
  badgeTxt: { color:'#FF8888', fontSize:9, fontWeight:'700' },
  desc:   { color:'rgba(160,200,255,0.5)', fontSize:11, textAlign:'center' },
});

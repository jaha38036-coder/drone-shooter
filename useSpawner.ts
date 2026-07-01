// ── useSpawner: 적 / 링 스폰 로직 분리 ──────────────────────────
import { useRef, useCallback } from 'react';
import { SW, SH, GAME, ENEMY_TYPES, EnemyTypeId, getWavePattern } from '../constants/game';
import { ObjectPool } from '../utils/objectPool';
import type { PooledEnemy, PooledRing } from '../utils/objectPool';
import { soundManager } from '../utils/soundManager';
import { hapticWaveUp, hapticBossWarning } from '../utils/haptics';
import { trackWaveReached } from '../utils/analytics';

interface SpawnerCallbacks {
  onWaveUp:    (wave: number) => void;
  onBossWarn:  () => void;
  onFloatText: (x: number, y: number, text: string, color: string) => void;
}

export function useSpawner(
  enemyPool: React.MutableRefObject<ObjectPool<PooledEnemy>>,
  ringPool:  React.MutableRefObject<ObjectPool<PooledRing>>,
  getPhase:  () => string,
  getWave:   () => number,
  planeId:   string,
  callbacks: SpawnerCallbacks,
) {
  const waveRef      = useRef(1);
  const timeRef      = useRef(0);
  const spawnRef     = useRef<ReturnType<typeof setInterval>|null>(null);
  const ringTimerRef = useRef<ReturnType<typeof setInterval>|null>(null);
  const timerRef     = useRef<ReturnType<typeof setInterval>|null>(null);

  // ── 적 스폰 ──────────────────────────────────────────────────
  const spawnEnemy = useCallback(() => {
    if (getPhase() !== 'playing') return;
    const pattern = getWavePattern(waveRef.current);
    if (enemyPool.current.activeCount >= pattern.max) return;
    const typeName = pattern.pool[Math.floor(Math.random() * pattern.pool.length)] as EnemyTypeId;
    const def = ENEMY_TYPES[typeName];
    const obj = enemyPool.current.acquire(); if (!obj) return;
    obj.x = Math.random() * (SW - def.size);
    obj.y = -(def.size + Math.random() * 60);
    obj.hp = def.hp; obj.maxHp = def.hp; obj.type = typeName;
    obj.vx = (Math.random() - 0.5) * 1.6; obj.speed = def.speed;
    obj.fireTimer = 0; obj.fireRate = def.fireRate;
    obj.size = def.size; obj.score = def.score; obj.coins = def.coins;
    obj.sinOffset = Math.random() * Math.PI * 2;
  }, [enemyPool, getPhase]);

  // ── 링 스폰 ──────────────────────────────────────────────────
  const spawnRing = useCallback(() => {
    if (ringPool.current.activeCount >= GAME.RING_MAX) return;
    const obj = ringPool.current.acquire(); if (!obj) return;
    obj.x = GAME.RING_RADIUS + Math.random() * (SW - GAME.RING_RADIUS * 2);
    obj.y = SH * 0.1 + Math.random() * SH * 0.44;
    obj.passed = false; obj.pulsePhase = Math.random() * Math.PI * 2;
  }, [ringPool]);

  // ── 타이머 (웨이브 업) ────────────────────────────────────────
  const startTimer = useCallback(() => {
    timerRef.current = setInterval(() => {
      if (getPhase() !== 'playing') return;
      timeRef.current++;

      if (timeRef.current % GAME.WAVE_DURATION === 0) {
        waveRef.current++;
        callbacks.onWaveUp(waveRef.current);
        callbacks.onFloatText(SW / 2, SH * 0.38, `🌊 WAVE ${waveRef.current}!`, '#FF8800');
        soundManager.play('wave_start', 0.8); hapticWaveUp();
        trackWaveReached(waveRef.current, planeId);

        const pat = getWavePattern(waveRef.current);
        if (pat.pool.includes('boss')) {
          callbacks.onBossWarn();
          soundManager.play('boss_appear', 0.9); hapticBossWarning();
        }
        if (spawnRef.current) clearInterval(spawnRef.current);
        spawnRef.current = setInterval(spawnEnemy, pat.interval);
      }
    }, 1000);
  }, [getPhase, spawnEnemy, planeId, callbacks]);

  // ── 루프 시작 ────────────────────────────────────────────────
  const startSpawning = useCallback(() => {
    waveRef.current = 1; timeRef.current = 0;
    // Wave1: 4기 빠르게 스폰 (첫 15초 몰입)
    for (let i = 0; i < 4; i++) setTimeout(spawnEnemy, i * 300);
    const initPat = getWavePattern(1);
    spawnRef.current = setInterval(spawnEnemy, initPat.interval);
    // 링 초기 스폰
    spawnRing(); spawnRing();
    ringTimerRef.current = setInterval(spawnRing, GAME.RING_INTERVAL);
    startTimer();
  }, [spawnEnemy, spawnRing, startTimer]);

  // ── 루프 중지 ────────────────────────────────────────────────
  const stopSpawning = useCallback(() => {
    if (spawnRef.current)     clearInterval(spawnRef.current);
    if (ringTimerRef.current) clearInterval(ringTimerRef.current);
    if (timerRef.current)     clearInterval(timerRef.current);
  }, []);

  const getTime = () => timeRef.current;
  const getWaveInternal = () => waveRef.current;

  // 링 추가 스폰 (외부 접근)
  const spawnRingDelayed = useCallback((delay = 800) => {
    setTimeout(spawnRing, delay);
  }, [spawnRing]);

  return { startSpawning, stopSpawning, spawnEnemy, spawnRing: spawnRingDelayed, getTime, getWave: getWaveInternal };
}

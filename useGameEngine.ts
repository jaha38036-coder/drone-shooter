// ── useGameEngine: 물리 루프 / 게임 상태 핵심 로직 ─────────────────
import { useRef, useCallback } from 'react';
import { Animated } from 'react-native';
import {
  SW, SH, GAME, ENEMY_TYPES, PLAYER_PLANES,
} from '../constants/game';
import {
  createMissilePool, createEnemyPool,
  createFloatTextPool, createRingPool,
  PooledMissile, PooledEnemy,
} from '../utils/objectPool';
import { soundManager } from '../utils/soundManager';
import {
  hapticShoot, hapticKill, hapticBossKill, hapticHit,
  hapticCriticalHit, hapticRing,
} from '../utils/haptics';
import { addKills, addBossKill, addRings, addCoins } from '../utils/storage';

export interface GameEngineCallbacks {
  onScoreAdd:     (n: number) => void;
  onKillsAdd:     (n: number) => void;
  onCoinsAdd:     (n: number) => void;
  onHpChange:     (hp: number) => void;
  onCombo:        (c: number) => void;
  onRing:         () => void;
  onGameOver:     () => void;
  onExplosion:    (x: number, y: number, r: number, boss: boolean) => void;
  onSparks:       (x: number, y: number, color: string) => void;
  onFloat:        (x: number, y: number, text: string, color: string) => void;
  onComboText:    (x: number, y: number, count: number) => void;
  onBossKill:     () => void;
  shake:          (intensity: number) => void;
  flash:          () => void;
  triggerSlowMo:  () => void;
}

export function useGameEngine(
  planeId: string,
  getPlayerPos: () => { x: number; y: number },
  getUpgrades: () => any,
  getDouble: () => boolean,
  getMaxHp: () => number,
  callbacks: GameEngineCallbacks,
) {
  const missilePool = useRef(createMissilePool());
  const enemyPool   = useRef(createEnemyPool());
  const floatPool   = useRef(createFloatTextPool());
  const ringPool    = useRef(createRingPool());

  const hpRef      = useRef(100);
  const scoreRef   = useRef(0);
  const killsRef   = useRef(0);
  const comboRef   = useRef(0);
  const comboTimer = useRef<ReturnType<typeof setTimeout>|null>(null);
  const gameOver   = useRef(false);

  const planeDef = PLAYER_PLANES.find(p => p.id === planeId) ?? PLAYER_PLANES[0];

  // ── 미사일 발사 ──────────────────────────────────────────────
  const fireMissile = useCallback(() => {
    const ups   = getUpgrades();
    const count = (planeDef.missileCount ?? 1) + ups.missile;
    const dmg   = 20 + ups.damage * 4;
    const spread = count > 1 ? (count - 1) * 9 : 0;
    const pos   = getPlayerPos();
    for (let i = 0; i < count; i++) {
      const m = missilePool.current.acquire();
      if (!m) continue;
      const off = count > 1 ? -spread / 2 + i * (spread / (count - 1)) : 0;
      m.x = pos.x + GAME.PLAYER_W / 2 - 3 + off;
      m.y = pos.y - 10;
      m.vx = off * 0.09; m.vy = -GAME.MISSILE_SPEED;
      m.friendly = true; m.dmg = dmg;
    }
    soundManager.play('shoot', 0.5);
    hapticShoot();
  }, [planeId]);

  // ── 물리 업데이트 (16ms) ─────────────────────────────────────
  const physicsStep = useCallback(() => {
    if (gameOver.current) return;
    const pos = getPlayerPos();
    const px = pos.x, py = pos.y;
    const pw = GAME.PLAYER_W, ph = GAME.PLAYER_H;
    const maxHp = getMaxHp();
    const double = getDouble();

    // 미사일 이동
    missilePool.current.getActive().forEach(m => {
      m.x += m.vx; m.y += m.vy;
      if (m.y < -20 || m.y > SH + 20 || m.x < -20 || m.x > SW + 20)
        missilePool.current.release(m.id);
    });

    // 적 이동 + 발사
    enemyPool.current.getActive().forEach(e => {
      e.x += e.vx + Math.sin(e.y / 55 + e.sinOffset) * 1.4;
      e.y += e.speed;
      if (e.x < 0 || e.x > SW - e.size) {
        e.vx = -e.vx;
        e.x = Math.max(0, Math.min(SW - e.size, e.x));
      }
      if (e.y > SH + 60) { enemyPool.current.release(e.id); return; }

      e.fireTimer += 16;
      if (e.fireTimer >= e.fireRate && e.y > 0) {
        e.fireTimer = 0;
        const shots = e.type === 'boss' ? 3 : e.type === 'elite' ? 2 : 1;
        for (let i = 0; i < shots; i++) {
          const em = missilePool.current.acquire(); if (!em) continue;
          const angle = shots > 1 ? -0.28 + i * 0.28 : 0;
          em.x = e.x + e.size / 2 - 3; em.y = e.y + e.size;
          em.vx = Math.sin(angle) * GAME.ENEMY_MISSILE_SPEED;
          em.vy = GAME.ENEMY_MISSILE_SPEED;
          em.friendly = false;
          em.dmg = e.type === 'boss' ? 22 : e.type === 'elite' ? 15 : 10;
        }
      }
    });

    // 아군 미사일 vs 적
    missilePool.current.getActive().filter(m => m.friendly).forEach(m => {
      enemyPool.current.getActive().forEach(e => {
        if (m.x > e.x - 5 && m.x < e.x + e.size + 5 &&
            m.y > e.y - 5 && m.y < e.y + e.size + 5) {
          missilePool.current.release(m.id);
          e.hp -= m.dmg;
          if (e.hp <= 0) {
            const mul = double ? 2 : 1;
            const sc  = e.score * mul; const cn = e.coins;
            scoreRef.current += sc; killsRef.current++;
            const isBoss = e.type === 'boss';
            const isFirst = killsRef.current === 1;

            callbacks.onExplosion(e.x + e.size/2, e.y + e.size/2, e.size * (isFirst ? 2.2 : 1.6), isBoss);
            callbacks.onSparks(e.x + e.size/2, e.y + e.size/2, isBoss ? '#FF4466' : '#FFB800');
            callbacks.onFloat(e.x + e.size/2, e.y, `+${sc}${mul > 1 ? ' ×2' : ''}`, isBoss ? '#FF88FF' : '#FFD700');
            callbacks.onScoreAdd(sc); callbacks.onKillsAdd(1); callbacks.onCoinsAdd(cn);

            comboRef.current++;
            callbacks.onCombo(comboRef.current);
            if (comboRef.current >= 3) callbacks.onComboText(e.x + e.size/2, e.y - 20, comboRef.current);
            // 8/15/25 콤보 플래시
            if ([8, 15, 25].includes(comboRef.current)) { callbacks.flash(); callbacks.shake(10); }
            if (comboTimer.current) clearTimeout(comboTimer.current);
            comboTimer.current = setTimeout(() => { comboRef.current = 0; callbacks.onCombo(0); }, 2500);

            if (isBoss) {
              soundManager.play('boss_explosion', 0.9);
              hapticBossKill();
              callbacks.onBossKill();
              callbacks.shake(14); callbacks.flash(); callbacks.triggerSlowMo();
              for (let b = 0; b < 6; b++) {
                setTimeout(() => callbacks.onExplosion(
                  e.x + Math.random() * e.size, e.y + Math.random() * e.size, 50 + Math.random() * 40, false
                ), b * 80);
              }
              addBossKill();
            } else {
              soundManager.play('explosion', 0.6);
              if (isFirst) { callbacks.shake(14); hapticBossKill(); } else hapticKill();
            }
            addKills(1); addCoins(cn);
            enemyPool.current.release(e.id);
          }
        }
      });
    });

    // 적 미사일 vs 플레이어
    missilePool.current.getActive().filter(m => !m.friendly).forEach(m => {
      if (m.x > px && m.x < px + pw && m.y > py && m.y < py + ph) {
        missilePool.current.release(m.id);
        const dmgPct = m.dmg / maxHp;
        hpRef.current = Math.max(0, hpRef.current - m.dmg);
        callbacks.onHpChange(hpRef.current);
        callbacks.onSparks(px + pw/2, py + ph/2, '#FF4444');
        callbacks.shake(8);
        if (dmgPct > 0.15) hapticCriticalHit(); else hapticHit();
        soundManager.play('hit', 0.8);
        if (hpRef.current <= 0 && !gameOver.current) { gameOver.current = true; callbacks.onGameOver(); }
      }
    });

    // 적 직접 충돌
    enemyPool.current.getActive().forEach(e => {
      if (e.x + e.size > px + 8 && e.x < px + pw - 8 &&
          e.y + e.size > py + 8 && e.y < py + ph - 8) {
        hpRef.current = Math.max(0, hpRef.current - 35);
        callbacks.onHpChange(hpRef.current);
        callbacks.onExplosion(e.x + e.size/2, e.y + e.size/2, e.size, false);
        callbacks.shake(10); hapticCriticalHit(); soundManager.play('hit');
        enemyPool.current.release(e.id);
        if (hpRef.current <= 0 && !gameOver.current) { gameOver.current = true; callbacks.onGameOver(); }
      }
    });

    // 링 충돌
    ringPool.current.getActive().filter(r => !r.passed).forEach(r => {
      const cx = px + pw/2, cy = py + ph/2;
      if (Math.sqrt((cx - r.x)**2 + (cy - r.y)**2) < GAME.RING_RADIUS + 10) {
        r.passed = true;
        const mul = double ? 2 : 1; const sc = 30 * mul;
        scoreRef.current += sc; callbacks.onScoreAdd(sc); callbacks.onCoinsAdd(5);
        callbacks.onFloat(r.x, r.y, `+${sc} 🔵`, '#00CCFF');
        soundManager.play('ring', 0.7); hapticRing(); callbacks.onRing();
        addRings(1); addCoins(5);
        ringPool.current.release(r.id);
      }
    });
  }, [planeId, callbacks]);

  // ── 렌더 스냅샷 가져오기 ─────────────────────────────────────
  const getSnapshot = useCallback(() => ({
    missiles: [...missilePool.current.getActive()],
    enemies:  [...enemyPool.current.getActive()],
    floats:   [...floatPool.current.getActive()],
    rings:    [...ringPool.current.getActive()],
  }), []);

  const releaseAll = useCallback(() => {
    missilePool.current.releaseAll();
    enemyPool.current.releaseAll();
    floatPool.current.releaseAll();
    ringPool.current.releaseAll();
  }, []);

  const reset = useCallback((initHp: number) => {
    hpRef.current = initHp;
    scoreRef.current = 0; killsRef.current = 0; comboRef.current = 0;
    gameOver.current = false;
    if (comboTimer.current) clearTimeout(comboTimer.current);
    releaseAll();
  }, [releaseAll]);

  // 외부 접근용 getter
  const getScore  = () => scoreRef.current;
  const getKills  = () => killsRef.current;
  const getCombo  = () => comboRef.current;
  const getHp     = () => hpRef.current;
  const setHp     = (v: number) => { hpRef.current = v; };
  const setGameOver = (v: boolean) => { gameOver.current = v; };

  return {
    missilePool, enemyPool, floatPool, ringPool,
    fireMissile, physicsStep, getSnapshot, releaseAll, reset,
    getScore, getKills, getCombo, getHp, setHp, setGameOver,
  };
}

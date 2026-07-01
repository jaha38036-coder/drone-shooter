// ── 오브젝트 풀링 (Object Pooling) ───────────────────────────────
// 매번 new/delete 대신 미리 할당된 객체를 재사용 → GC 부하 최소화

export interface PooledMissile {
  id: number; active: boolean;
  x: number; y: number; vx: number; vy: number;
  friendly: boolean; dmg: number;
}

export interface PooledEnemy {
  id: number; active: boolean;
  x: number; y: number; hp: number; maxHp: number;
  type: string; vx: number; speed: number;
  fireTimer: number; fireRate: number;
  size: number; score: number; coins: number;
  sinOffset: number;
}

export interface PooledExplosion {
  id: number; active: boolean;
  x: number; y: number; size: number;
  color: string; isBoss: boolean;
  startTime: number; duration: number;
}

export interface PooledFloatText {
  id: number; active: boolean;
  x: number; y: number; text: string;
  color: string; startTime: number;
}

export interface PooledRing {
  id: number; active: boolean;
  x: number; y: number; passed: boolean;
  pulsePhase: number;
}

// ── 제네릭 풀 클래스 ──────────────────────────────────────────────
export class ObjectPool<T extends { active: boolean; id: number }> {
  private pool: T[] = [];
  private nextId  = 0;
  private factory: (id: number) => T;
  private maxSize: number;

  constructor(factory: (id: number) => T, initialSize: number, maxSize: number) {
    this.factory = factory;
    this.maxSize = maxSize;
    for (let i = 0; i < initialSize; i++) {
      this.pool.push(factory(this.nextId++));
    }
  }

  /** 비활성 객체 하나를 꺼내 반환 */
  acquire(): T | null {
    for (const obj of this.pool) {
      if (!obj.active) {
        obj.active = true;
        return obj;
      }
    }
    // 풀이 꽉 찬 경우 새 객체 생성 (최대 크기 제한)
    if (this.pool.length < this.maxSize) {
      const obj = this.factory(this.nextId++);
      obj.active = true;
      this.pool.push(obj);
      return obj;
    }
    return null; // 최대 크기 초과 시 null
  }

  /** 객체 반환 (비활성화) */
  release(id: number): void {
    const obj = this.pool.find(o => o.id === id);
    if (obj) obj.active = false;
  }

  /** 활성 객체 배열 반환 */
  getActive(): T[] {
    return this.pool.filter(o => o.active);
  }

  /** 모든 객체 비활성화 */
  releaseAll(): void {
    this.pool.forEach(o => { o.active = false; });
  }

  /** 현재 활성 수 */
  get activeCount(): number {
    return this.pool.filter(o => o.active).length;
  }
}

// ── 풀 팩토리 함수들 ─────────────────────────────────────────────
export const createMissilePool = () => new ObjectPool<PooledMissile>(
  (id) => ({ id, active:false, x:0, y:0, vx:0, vy:0, friendly:true, dmg:20 }),
  40, 80
);

export const createEnemyPool = () => new ObjectPool<PooledEnemy>(
  (id) => ({ id, active:false, x:0, y:0, hp:30, maxHp:30, type:'drone',
             vx:0, speed:2, fireTimer:0, fireRate:2500,
             size:28, score:10, coins:5, sinOffset:0 }),
  10, 20
);

export const createExplosionPool = () => new ObjectPool<PooledExplosion>(
  (id) => ({ id, active:false, x:0, y:0, size:40, color:'#FF8800', isBoss:false, startTime:0, duration:400 }),
  15, 30
);

export const createFloatTextPool = () => new ObjectPool<PooledFloatText>(
  (id) => ({ id, active:false, x:0, y:0, text:'', color:'#FFD700', startTime:0 }),
  20, 40
);

export const createRingPool = () => new ObjectPool<PooledRing>(
  (id) => ({ id, active:false, x:0, y:0, passed:false, pulsePhase:0 }),
  5, 5
);

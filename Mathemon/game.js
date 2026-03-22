/* ═══════════════════════════════════════════
   MATHEMON – Game Engine
   Turn-based Mathematician Battle Game
   ═══════════════════════════════════════════ */

// ── Audio System ──
const AudioSystem = {
  ctx: null,
  volume: 0.5,
  init() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
  },
  play(type) {
    this.init();
    if (this.volume === 0) return;
    const now = this.ctx.currentTime;
    const g = this.ctx.createGain();
    g.connect(this.ctx.destination);
    g.gain.value = this.volume * 0.3;

    const osc = this.ctx.createOscillator();
    osc.connect(g);

    switch (type) {
      case 'hit':
        osc.type = 'sawtooth'; osc.frequency.value = 200;
        osc.frequency.linearRampToValueAtTime(80, now + 0.15);
        g.gain.linearRampToValueAtTime(0, now + 0.2);
        osc.start(now); osc.stop(now + 0.2);
        break;
      case 'heal':
        osc.type = 'sine'; osc.frequency.value = 400;
        osc.frequency.linearRampToValueAtTime(800, now + 0.3);
        g.gain.linearRampToValueAtTime(0, now + 0.4);
        osc.start(now); osc.stop(now + 0.4);
        break;
      case 'miss':
        osc.type = 'sine'; osc.frequency.value = 300;
        osc.frequency.linearRampToValueAtTime(150, now + 0.2);
        g.gain.linearRampToValueAtTime(0, now + 0.25);
        osc.start(now); osc.stop(now + 0.25);
        break;
      case 'select':
        osc.type = 'square'; osc.frequency.value = 600;
        g.gain.value = this.volume * 0.15;
        g.gain.linearRampToValueAtTime(0, now + 0.08);
        osc.start(now); osc.stop(now + 0.1);
        break;
      case 'win': {
        const notes = [523, 659, 784, 1047];
        notes.forEach((f, i) => {
          const o = this.ctx.createOscillator();
          const gn = this.ctx.createGain();
          o.connect(gn); gn.connect(this.ctx.destination);
          o.type = 'square';
          o.frequency.value = f;
          gn.gain.value = this.volume * 0.15;
          gn.gain.linearRampToValueAtTime(0, now + 0.15 * (i + 1) + 0.15);
          o.start(now + 0.15 * i);
          o.stop(now + 0.15 * (i + 1) + 0.15);
        });
        break;
      }
      case 'lose': {
        const notes = [400, 350, 300, 200];
        notes.forEach((f, i) => {
          const o = this.ctx.createOscillator();
          const gn = this.ctx.createGain();
          o.connect(gn); gn.connect(this.ctx.destination);
          o.type = 'sawtooth';
          o.frequency.value = f;
          gn.gain.value = this.volume * 0.12;
          gn.gain.linearRampToValueAtTime(0, now + 0.2 * (i + 1) + 0.2);
          o.start(now + 0.2 * i);
          o.stop(now + 0.2 * (i + 1) + 0.2);
        });
        break;
      }
      case 'reflect':
        osc.type = 'triangle'; osc.frequency.value = 800;
        osc.frequency.linearRampToValueAtTime(1200, now + 0.1);
        osc.frequency.linearRampToValueAtTime(600, now + 0.25);
        g.gain.linearRampToValueAtTime(0, now + 0.3);
        osc.start(now); osc.stop(now + 0.3);
        break;
    }
  }
};

// ── Fighter Definitions ──
const FIGHTERS = {
  euler: {
    id: 'euler',
    name: 'Leonhard Euler',
    symbol: 'e^iπ',
    color: '#ffcf48',
    era: '1707–1783',
    attacks: [
      {
        name: 'Euler-Formel',
        desc: '20 HP Schaden (75% Treffer). 30 bei 2× Treffer.',
        type: 'damage',
        execute(attacker, defender, state) {
          if (Math.random() > 0.75) {
            state.atkState.eulerConsecutive = 0;
            return { miss: true, msg: 'Euler-Formel verfehlt!' };
          }
          state.atkState.eulerConsecutive = (state.atkState.eulerConsecutive || 0) + 1;
          const dmg = state.atkState.eulerConsecutive >= 2 ? 30 : 20;
          return { damage: dmg, msg: `Euler-Formel trifft für ${dmg} HP!` };
        }
      },
      {
        name: 'Graphenwanderung',
        desc: '25% Chance: nächste Attacke wird reflektiert.',
        type: 'status',
        execute(attacker, defender, state) {
          state.effects.reflectChance = 0.25;
          return { msg: 'Graphenwanderung aktiv! 25% Chance auf Reflexion.' };
        }
      },
      {
        name: 'Summationszeichen',
        desc: 'Halbiert den nächsten Schaden des Gegners.',
        type: 'defense',
        execute(attacker, defender, state) {
          state.effects.halfDamage = true;
          return { msg: 'Summationszeichen! Nächster Gegnerschaden halbiert.' };
        }
      },
      {
        name: 'Zeta-Resonanz',
        desc: 'Heilt 15 HP.',
        type: 'heal',
        execute(attacker, defender, state) {
          return { heal: 15, msg: 'Zeta-Resonanz heilt 15 HP!' };
        }
      }
    ]
  },

  gauss: {
    id: 'gauss',
    name: 'Carl Friedrich Gauß',
    symbol: 'Φ',
    color: '#6bcfff',
    era: '1777–1855',
    attacks: [
      {
        name: 'Normalverteilung',
        desc: '30 HP Schaden, aber 10 HP Selbstschaden.',
        type: 'damage',
        execute() {
          return { damage: 30, selfDamage: 10, msg: 'Normalverteilung! 30 HP Schaden, 10 HP Selbstschaden.' };
        }
      },
      {
        name: 'Kleiner Gauß',
        desc: '15 HP Schaden.',
        type: 'damage',
        execute() {
          return { damage: 15, msg: 'Kleiner Gauß trifft für 15 HP!' };
        }
      },
      {
        name: 'Eliminationsfeld',
        desc: 'Gegner kann nächsten Turn nicht angreifen.',
        type: 'status',
        execute(attacker, defender, state, defState) {
          defState.effects.cantUseDamaging = true;
          return { msg: 'Eliminationsfeld! Gegner kann nächsten Turn nicht angreifen.' };
        }
      },
      {
        name: 'Magnetfeld',
        desc: '75% Chance: 30 HP heilen. 25% Chance: 15 HP Selbstschaden.',
        type: 'heal',
        execute() {
          if (Math.random() < 0.75) {
            return { heal: 30, msg: 'Magnetfeld heilt 30 HP!' };
          }
          return { selfDamage: 15, msg: 'Magnetfeld schlägt fehl! 15 HP Selbstschaden.' };
        }
      }
    ]
  },

  archimedes: {
    id: 'archimedes',
    name: 'Archimedes',
    symbol: 'π',
    color: '#ff8c42',
    era: '287–212 v. Chr.',
    attacks: [
      {
        name: 'Heureka',
        desc: '45 HP Schaden. Nur einmal nutzbar.',
        type: 'damage',
        canUse(state) { return !state.atkState.heurekaUsed; },
        execute(attacker, defender, state) {
          state.atkState.heurekaUsed = true;
          return { damage: 45, msg: 'HEUREKA! Massiver Schaden: 45 HP!' };
        }
      },
      {
        name: 'Todesstrahl',
        desc: '10 HP Schaden + 10 HP Heilung. Nur nach Heureka.',
        type: 'damage',
        canUse(state) { return !!state.atkState.heurekaUsed; },
        execute() {
          return { damage: 10, heal: 10, msg: 'Todesstrahl! 10 HP Schaden und 10 HP geheilt.' };
        }
      },
      {
        name: 'Pi-Näherung',
        desc: '15 HP Schaden. 33% Chance auf 25 HP.',
        type: 'damage',
        execute() {
          const dmg = Math.random() < 0.33 ? 25 : 15;
          return { damage: dmg, msg: `Pi-Näherung trifft für ${dmg} HP!` };
        }
      },
      {
        name: 'Hebelgesetz',
        desc: 'Reflektiert 50% des nächsten Schadens. Max 10×.',
        type: 'defense',
        canUse(state) { return (state.atkState.hebelPP || 10) > 0; },
        execute(attacker, defender, state) {
          state.atkState.hebelPP = (state.atkState.hebelPP ?? 10) - 1;
          state.effects.reflectDamage50 = true;
          return { msg: `Hebelgesetz aktiv! (${state.atkState.hebelPP} übrig)` };
        }
      }
    ]
  },

  newton: {
    id: 'newton',
    name: 'Isaac Newton',
    symbol: 'F=ma',
    color: '#7bff6b',
    era: '1643–1727',
    attacks: [
      {
        name: 'Gravitationssturz',
        desc: '15 HP. Gegner kann 1 Turn nicht angreifen. Alle 3 Turns.',
        type: 'damage',
        canUse(state) { return (state.atkState.gravCooldown || 0) <= 0; },
        execute(attacker, defender, state, defState) {
          state.atkState.gravCooldown = 3;
          defState.effects.cantAttackTarget = true;
          return { damage: 15, msg: 'Gravitationssturz! 15 HP + Gegner ist 1 Turn blockiert.' };
        }
      },
      {
        name: 'Infinitesimal-Hieb',
        desc: '5 HP. +5 HP pro Einsatz.',
        type: 'damage',
        execute(attacker, defender, state) {
          state.atkState.infinitesimalUses = (state.atkState.infinitesimalUses || 0) + 1;
          const dmg = state.atkState.infinitesimalUses * 5;
          return { damage: dmg, msg: `Infinitesimal-Hieb #${state.atkState.infinitesimalUses}: ${dmg} HP!` };
        }
      },
      {
        name: 'Prismenspaltung',
        desc: '10 HP Schaden. 50% Chance auf 10 HP Heilung.',
        type: 'damage',
        execute() {
          const heals = Math.random() < 0.5;
          return {
            damage: 10,
            heal: heals ? 10 : 0,
            msg: heals ? 'Prismenspaltung! 10 HP Schaden + 10 HP geheilt!' : 'Prismenspaltung! 10 HP Schaden.'
          };
        }
      },
      {
        name: 'Drei-Gesetze-Schild',
        desc: 'Reflektiert nächsten Angriff vollständig.',
        type: 'defense',
        execute(attacker, defender, state) {
          state.effects.shieldReflect = true;
          return { msg: 'Drei-Gesetze-Schild aktiviert! Nächster Angriff wird zurückgeworfen.' };
        }
      }
    ]
  },

  riemann: {
    id: 'riemann',
    name: 'Bernhard Riemann',
    symbol: 'ζ(s)',
    color: '#ff6b6b',
    era: '1826–1866',
    attacks: [
      {
        name: 'Zeta-Hypothese',
        desc: '5–40 HP zufällig (5er). Kein Wert doppelt.',
        type: 'damage',
        canUse(state) {
          const used = state.atkState.zetaUsed || [];
          return used.length < 8;
        },
        execute(attacker, defender, state) {
          const all = [5, 10, 15, 20, 25, 30, 35, 40];
          const used = state.atkState.zetaUsed || [];
          const available = all.filter(v => !used.includes(v));
          const dmg = available[Math.floor(Math.random() * available.length)];
          state.atkState.zetaUsed = [...used, dmg];
          return { damage: dmg, msg: `Zeta-Hypothese: ${dmg} HP! (${available.length - 1} Werte übrig)` };
        }
      },
      {
        name: 'Mannigfaltigkeit',
        desc: '20 HP (75% Treffer). Ignoriert Verteidigung.',
        type: 'damage',
        execute() {
          if (Math.random() > 0.75) {
            return { miss: true, msg: 'Mannigfaltigkeit verfehlt!' };
          }
          return { damage: 20, ignoreDefense: true, msg: 'Mannigfaltigkeit durchbricht Verteidigung: 20 HP!' };
        }
      },
      {
        name: 'Riemannfläche',
        desc: '10 HP + Gegner verwirrt (50% Selbstangriff).',
        type: 'damage',
        execute(attacker, defender, state, defState) {
          defState.effects.confused = true;
          return { damage: 10, msg: 'Riemannfläche! 10 HP + Gegner ist verwirrt!' };
        }
      },
      {
        name: 'Integralbarriere',
        desc: 'Tauscht HP mit dem Gegner.',
        type: 'special',
        execute(attacker, defender) {
          const temp = attacker.hp;
          attacker.hp = defender.hp;
          defender.hp = temp;
          return { swapped: true, msg: `Integralbarriere! HP getauscht! (${attacker.hp} ↔ ${defender.hp})` };
        }
      }
    ]
  },

  turing: {
    id: 'turing',
    name: 'Alan Turing',
    symbol: '{0,1}',
    color: '#c97bff',
    era: '1912–1954',
    attacks: [
      {
        name: 'Turing-Test',
        desc: 'Kopiert letzte Gegnerattacke. 10 HP Selbstschaden.',
        type: 'special',
        canUse(state, defState) { return defState.lastAttackIndex >= 0; },
        execute(attacker, defender, state, defState) {
          const copiedAtk = FIGHTERS[defender.fighterId].attacks[defState.lastAttackIndex];
          const result = copiedAtk.execute(attacker, defender, state, defState);
          result.selfDamage = (result.selfDamage || 0) + 10;
          result.msg = `Turing-Test kopiert "${copiedAtk.name}"! ${result.msg} (+10 Selbstschaden)`;
          return result;
        }
      },
      {
        name: 'Universalmaschine',
        desc: '10 HP. 25% Chance: zufällige Gegnerattacke.',
        type: 'damage',
        execute(attacker, defender, state, defState) {
          const results = [{ damage: 10, msg: 'Universalmaschine: 10 HP!' }];
          if (Math.random() < 0.25) {
            const enemyAtks = FIGHTERS[defender.fighterId].attacks;
            const rndAtk = enemyAtks[Math.floor(Math.random() * enemyAtks.length)];
            const bonusResult = rndAtk.execute(attacker, defender, state, defState);
            results.push({ msg: `Bonus: "${rndAtk.name}" wird ausgeführt! ${bonusResult.msg}` });
            return {
              damage: 10 + (bonusResult.damage || 0),
              heal: bonusResult.heal || 0,
              selfDamage: bonusResult.selfDamage || 0,
              msg: `Universalmaschine: 10 HP + kopiert "${rndAtk.name}"!`
            };
          }
          return results[0];
        }
      },
      {
        name: 'Enigma-Brecher',
        desc: '15 HP Schaden.',
        type: 'damage',
        execute() {
          return { damage: 15, msg: 'Enigma-Brecher trifft für 15 HP!' };
        }
      },
      {
        name: 'Halteproblem',
        desc: 'Heilt 15 HP.',
        type: 'heal',
        execute() {
          return { heal: 15, msg: 'Halteproblem heilt 15 HP!' };
        }
      }
    ]
  },

  noether: {
    id: 'noether',
    name: 'Emmy Noether',
    symbol: '≅',
    color: '#ff6bac',
    era: '1882–1935',
    attacks: [
      {
        name: 'Symmetriebruch',
        desc: '20 HP. Nächste Gegnerattacke -10 HP Schaden.',
        type: 'damage',
        execute(attacker, defender, state, defState) {
          defState.effects.damageReduction = (defState.effects.damageReduction || 0) + 10;
          return { damage: 20, msg: 'Symmetriebruch! 20 HP + Gegnerschaden reduziert.' };
        }
      },
      {
        name: 'Ringtheorie-Schlag',
        desc: '30 HP Schaden, 10 HP Selbstschaden.',
        type: 'damage',
        execute() {
          return { damage: 30, selfDamage: 10, msg: 'Ringtheorie-Schlag! 30 HP Schaden, 10 Selbstschaden.' };
        }
      },
      {
        name: 'Noether-Theorem',
        desc: 'Heilt 25 HP. Alle 3 Turns.',
        type: 'heal',
        canUse(state) { return (state.atkState.noetherCooldown || 0) <= 0; },
        execute(attacker, defender, state) {
          state.atkState.noetherCooldown = 3;
          return { heal: 25, msg: 'Noether-Theorem heilt 25 HP!' };
        }
      },
      {
        name: 'Invarianten-Schild',
        desc: 'Reduziert nächsten Schaden um 50%. Nur 1×.',
        type: 'defense',
        canUse(state) { return !state.atkState.invariantenUsed; },
        execute(attacker, defender, state) {
          state.atkState.invariantenUsed = true;
          state.effects.halfDamage = true;
          return { msg: 'Invarianten-Schild! Nächster Schaden halbiert.' };
        }
      }
    ]
  },

  ramanujan: {
    id: 'ramanujan',
    name: 'Srinivasa Ramanujan',
    symbol: '∞',
    color: '#6bffd3',
    era: '1887–1920',
    attacks: [
      {
        name: 'Taxicab-Zahl',
        desc: '20 HP. +5 HP wenn Gegner unter 50% HP.',
        type: 'damage',
        execute(attacker, defender) {
          const bonus = defender.hp < 60 ? 5 : 0;
          const dmg = 20 + bonus;
          return { damage: dmg, msg: `Taxicab-Zahl: ${dmg} HP!${bonus ? ' (Bonus!)' : ''}` };
        }
      },
      {
        name: 'Unendliche Reihe',
        desc: '10 HP. +5 HP pro Einsatz.',
        type: 'damage',
        execute(attacker, defender, state) {
          state.atkState.reiheUses = (state.atkState.reiheUses || 0) + 1;
          const dmg = 5 + state.atkState.reiheUses * 5;
          return { damage: dmg, msg: `Unendliche Reihe #${state.atkState.reiheUses}: ${dmg} HP!` };
        }
      },
      {
        name: 'Traumformel',
        desc: '35 HP Schaden. 50% Treffer.',
        type: 'damage',
        execute() {
          if (Math.random() < 0.5) {
            return { miss: true, msg: 'Traumformel verfehlt!' };
          }
          return { damage: 35, msg: 'Traumformel trifft! 35 HP Schaden!' };
        }
      },
      {
        name: 'Modulare Form',
        desc: 'Sperrt die letzte Gegnerattacke für 2 Turns.',
        type: 'status',
        canUse(state, defState) { return defState.lastAttackIndex >= 0; },
        execute(attacker, defender, state, defState) {
          defState.effects.lockedAttack = defState.lastAttackIndex;
          defState.effects.lockedTurns = 2;
          const atkName = FIGHTERS[defender.fighterId].attacks[defState.lastAttackIndex].name;
          return { msg: `Modulare Form! "${atkName}" ist für 2 Turns gesperrt.` };
        }
      }
    ]
  }
};

// ── Game State ──
let game = createFreshState();

function createFreshState() {
  return {
    mode: 'ai', // 'ai' or 'pvp'
    selectPhase: 1, // 1 = player 1 picks, 2 = player 2 picks (pvp only)
    player: null,
    opponent: null,
    currentTurn: 'player',
    turnNumber: 0,
    isAnimating: false,
    gameOver: false
  };
}

function createPlayerState(fighterId) {
  return {
    fighterId,
    hp: 120,
    maxHp: 120,
    effects: {},
    atkState: {},
    lastAttackIndex: -1,
    turnsSinceLastUse: {}
  };
}

// ── Screen Management ──
function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(`${screenId}-screen`).classList.add('active');

  if (screenId === 'select') buildFighterGrid();
  if (screenId === 'menu') {
    game = createFreshState();
    closePause();
  }
}

function startMode(mode) {
  game = createFreshState();
  game.mode = mode;
  game.selectPhase = 1;
  showScreen('select');
}

function goBackFromSelect() {
  if (game.mode === 'pvp' && game.selectPhase === 2) {
    // Go back to player 1 selection
    game.selectPhase = 1;
    game.player = null;
    buildFighterGrid();
  } else {
    showScreen('menu');
  }
}

// ── Fighter Selection ──
function buildFighterGrid() {
  const grid = document.getElementById('fighter-grid');
  const title = document.getElementById('select-title');
  grid.innerHTML = '';

  if (game.mode === 'pvp' && game.selectPhase === 2) {
    title.textContent = 'Spieler 2: Wähle deinen Mathematiker';
  } else if (game.mode === 'pvp') {
    title.textContent = 'Spieler 1: Wähle deinen Mathematiker';
  } else {
    title.textContent = 'Wähle deinen Mathematiker';
  }

  Object.values(FIGHTERS).forEach(f => {
    const card = document.createElement('div');
    card.className = 'fighter-card';
    card.style.setProperty('--accent-color', f.color);

    // In PvP phase 2, disable the fighter already picked by player 1
    const isPickedByP1 = game.mode === 'pvp' && game.selectPhase === 2 && game.player && game.player.fighterId === f.id;

    const typeIcon = { damage: '⚔', heal: '💚', defense: '🛡', status: '💫', special: '✨' };
    const attacksHtml = f.attacks.map(a =>
      `<div class="card-attack-item">
        <span class="card-attack-icon">${typeIcon[a.type] || '⚔'}</span>
        <span class="card-attack-name">${a.name}</span>
        <span class="card-attack-desc">${a.desc}</span>
      </div>`
    ).join('');

    card.innerHTML = `
      <span class="card-symbol" style="color:${f.color}">${f.symbol}</span>
      <span class="card-name">${f.name}</span>
      <span class="card-era">${f.era}</span>
      <div class="card-attacks">
        <div class="card-attacks-label">Attacken</div>
        ${attacksHtml}
      </div>
    `;

    if (isPickedByP1) {
      card.classList.add('fighter-card-disabled');
    } else {
      card.onclick = () => selectFighter(f.id);
    }

    grid.appendChild(card);
  });
}

function selectFighter(playerId) {
  AudioSystem.play('select');

  if (game.mode === 'pvp') {
    if (game.selectPhase === 1) {
      // Player 1 picks
      game.player = createPlayerState(playerId);
      game.selectPhase = 2;
      buildFighterGrid();
      return;
    } else {
      // Player 2 picks
      game.opponent = createPlayerState(playerId);
    }
  } else {
    // AI mode
    game.player = createPlayerState(playerId);
    const ids = Object.keys(FIGHTERS).filter(id => id !== playerId);
    const opponentId = ids[Math.floor(Math.random() * ids.length)];
    game.opponent = createPlayerState(opponentId);
  }

  // Random first turn
  game.currentTurn = Math.random() < 0.5 ? 'player' : 'opponent';
  game.turnNumber = 1;
  game.gameOver = false;

  showScreen('battle');
  initBattle();
}

// ── Battle Init ──
function initBattle() {
  const pf = FIGHTERS[game.player.fighterId];
  const of_ = FIGHTERS[game.opponent.fighterId];

  const p1Label = game.mode === 'pvp' ? 'S1: ' : '';
  const p2Label = game.mode === 'pvp' ? 'S2: ' : '';

  document.getElementById('player-name').textContent = p1Label + pf.name;
  document.getElementById('player-name').style.color = pf.color;
  document.getElementById('player-avatar').innerHTML = `<span style="color:${pf.color}">${pf.symbol}</span>`;
  document.getElementById('player-avatar').style.borderColor = pf.color;

  document.getElementById('opponent-name').textContent = p2Label + of_.name;
  document.getElementById('opponent-name').style.color = of_.color;
  document.getElementById('opponent-avatar').innerHTML = `<span style="color:${of_.color}">${of_.symbol}</span>`;
  document.getElementById('opponent-avatar').style.borderColor = of_.color;

  updateHP();
  clearLog();

  addLog(`⚔ Kampf: ${pf.name} vs ${of_.name}!`, 'system');
  addLog(`Runde ${game.turnNumber} beginnt.`, 'system');

  if (game.currentTurn === 'player') {
    const startMsg = game.mode === 'pvp' ? `Spieler 1 (${pf.name}) ist zuerst dran!` : `${pf.name} ist zuerst dran!`;
    addLog(startMsg, 'system');
    showCurrentTurnActions();
  } else {
    const startMsg = game.mode === 'pvp' ? `Spieler 2 (${of_.name}) beginnt!` : `${of_.name} beginnt!`;
    addLog(startMsg, 'system');
    if (game.mode === 'pvp') {
      showCurrentTurnActions();
    } else {
      showWaiting();
      setTimeout(() => aiTurn(), 1200);
    }
  }
}

// ── UI Updates ──
function updateHP() {
  const pPct = Math.max(0, game.player.hp / game.player.maxHp * 100);
  const oPct = Math.max(0, game.opponent.hp / game.opponent.maxHp * 100);

  const pBar = document.getElementById('player-hp-bar');
  const oBar = document.getElementById('opponent-hp-bar');

  pBar.style.width = pPct + '%';
  oBar.style.width = oPct + '%';

  pBar.style.backgroundColor = pPct > 50 ? 'var(--hp-green)' : pPct > 25 ? 'var(--hp-yellow)' : 'var(--hp-red)';
  oBar.style.backgroundColor = oPct > 50 ? 'var(--hp-green)' : oPct > 25 ? 'var(--hp-yellow)' : 'var(--hp-red)';

  document.getElementById('player-hp-text').textContent = `${Math.max(0, game.player.hp)} / ${game.player.maxHp}`;
  document.getElementById('opponent-hp-text').textContent = `${Math.max(0, game.opponent.hp)} / ${game.opponent.maxHp}`;

  updateStatusIcons();
}

function updateStatusIcons() {
  ['player', 'opponent'].forEach(who => {
    const el = document.getElementById(`${who}-status`);
    const state = game[who];
    const icons = [];

    if (state.effects.halfDamage) icons.push('🛡½');
    if (state.effects.reflectChance) icons.push('↩25%');
    if (state.effects.shieldReflect) icons.push('🪞');
    if (state.effects.reflectDamage50) icons.push('⚖50%');
    if (state.effects.cantUseDamaging) icons.push('🚫ATK');
    if (state.effects.cantAttackTarget) icons.push('🚫TGT');
    if (state.effects.confused) icons.push('💫');
    if (state.effects.damageReduction) icons.push(`🛡-${state.effects.damageReduction}`);
    if (state.effects.lockedTurns > 0) icons.push('🔒');

    el.innerHTML = icons.map(i => `<span class="status-icon">${i}</span>`).join('');
  });
}

function addLog(msg, type = '') {
  const log = document.getElementById('battle-log');
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}-log`;
  entry.textContent = msg;
  log.appendChild(entry);
  log.scrollTop = log.scrollHeight;
}

function clearLog() {
  document.getElementById('battle-log').innerHTML = '';
}

// ── Show damage/heal numbers ──
function showDamageNumber(value, type, side) {
  const overlay = document.getElementById('effect-overlay');
  const el = document.createElement('div');
  el.className = `damage-number ${type}`;

  if (type === 'miss') {
    el.textContent = 'VERFEHLT!';
  } else if (type === 'heal') {
    el.textContent = `+${value}`;
  } else {
    el.textContent = `-${value}`;
  }

  const avatar = document.getElementById(`${side}-avatar`);
  const rect = avatar.getBoundingClientRect();
  el.style.left = (rect.left + rect.width / 2 - 30) + 'px';
  el.style.top = (rect.top - 10) + 'px';

  overlay.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

// ── Action Panel ──
function showCurrentTurnActions() {
  const indicator = document.getElementById('turn-indicator');
  const grid = document.getElementById('attack-grid');
  grid.innerHTML = '';

  const who = game.currentTurn; // 'player' or 'opponent'
  const attackerState = game[who];
  const defenderState = game[who === 'player' ? 'opponent' : 'player'];
  const fighter = FIGHTERS[attackerState.fighterId];

  if (game.mode === 'pvp') {
    const label = who === 'player' ? 'Spieler 1' : 'Spieler 2';
    indicator.textContent = `⚔ ${label} ist dran!`;
    indicator.className = who === 'player' ? 'turn-indicator player-turn' : 'turn-indicator opponent-turn';
  } else {
    indicator.textContent = '⚔ Dein Zug!';
    indicator.className = 'turn-indicator player-turn';
  }

  fighter.attacks.forEach((atk, i) => {
    const btn = document.createElement('button');
    btn.className = 'attack-btn';
    const canUse = checkCanUse(atk, i, attackerState, defenderState);
    btn.innerHTML = `
      <span class="atk-name">${atk.name}</span>
      <span class="atk-desc">${atk.desc}</span>
    `;
    btn.disabled = !canUse;
    btn.onclick = () => humanAttack(who, i);
    grid.appendChild(btn);
  });
}

function showPlayerActions() {
  showCurrentTurnActions();
}

function showWaiting() {
  const indicator = document.getElementById('turn-indicator');
  indicator.textContent = '⏳ Gegner ist dran...';
  indicator.className = 'turn-indicator opponent-turn';

  document.getElementById('attack-grid').innerHTML = '';
}

function checkCanUse(atk, index, attackerState, defenderState) {
  // Check built-in canUse
  if (atk.canUse && !atk.canUse(attackerState, defenderState)) return false;

  // Eliminationsfeld: can't use damaging attacks
  if (attackerState.effects.cantUseDamaging && atk.type === 'damage') return false;

  // Locked attack (Modulare Form)
  if (attackerState.effects.lockedTurns > 0 && attackerState.effects.lockedAttack === index) return false;

  // Gravitationssturz: can't attack target
  if (attackerState.effects.cantAttackTarget && atk.type === 'damage') return false;

  return true;
}

// ── Player Turn ──
function humanAttack(who, attackIndex) {
  if (game.isAnimating || game.gameOver) return;
  if (game.currentTurn !== who) return;
  game.isAnimating = true;

  AudioSystem.play('select');
  executeTurn(who, attackIndex);
}

function playerAttack(attackIndex) {
  humanAttack('player', attackIndex);
}

// ── AI Turn ──
function aiTurn() {
  if (game.gameOver) return;
  game.isAnimating = true;

  const fighter = FIGHTERS[game.opponent.fighterId];
  const available = [];

  fighter.attacks.forEach((atk, i) => {
    if (checkCanUse(atk, i, game.opponent, game.player)) {
      available.push(i);
    }
  });

  if (available.length === 0) {
    addLog('Gegner kann keine Attacke benutzen!', 'system');
    game.isAnimating = false;
    endTurn('opponent');
    return;
  }

  // Simple AI: weighted random
  let chosen;
  const oppHpPct = game.opponent.hp / game.opponent.maxHp;
  const plrHpPct = game.player.hp / game.player.maxHp;

  // Prefer healing when low HP
  if (oppHpPct < 0.3) {
    const healMoves = available.filter(i => fighter.attacks[i].type === 'heal');
    if (healMoves.length > 0 && Math.random() < 0.6) {
      chosen = healMoves[Math.floor(Math.random() * healMoves.length)];
    }
  }

  // Prefer strong attacks when opponent is low
  if (chosen === undefined && plrHpPct < 0.3) {
    const dmgMoves = available.filter(i => fighter.attacks[i].type === 'damage');
    if (dmgMoves.length > 0 && Math.random() < 0.7) {
      chosen = dmgMoves[Math.floor(Math.random() * dmgMoves.length)];
    }
  }

  // Default: random
  if (chosen === undefined) {
    chosen = available[Math.floor(Math.random() * available.length)];
  }

  executeTurn('opponent', chosen);
}

// ── Execute Turn ──
function executeTurn(who, attackIndex) {
  const attacker = game[who];
  const defender = game[who === 'player' ? 'opponent' : 'player'];
  const attackerFighter = FIGHTERS[attacker.fighterId];
  const defenderFighter = FIGHTERS[defender.fighterId];
  const atk = attackerFighter.attacks[attackIndex];
  const side = who === 'player' ? 'opponent' : 'player';
  const attackerSide = who;

  attacker.lastAttackIndex = attackIndex;

  const whoName = attackerFighter.name;
  addLog(`${whoName} setzt "${atk.name}" ein!`, who === 'player' ? 'player' : 'opponent');

  // Check confusion: 50% chance to self-attack
  if (attacker.effects.confused) {
    attacker.effects.confused = false;
    if (Math.random() < 0.5) {
      addLog(`${whoName} ist verwirrt und greift sich selbst an!`, 'system');
      VFX.confusion(attackerSide);
      const confusionDmg = 15;
      attacker.hp = Math.max(0, attacker.hp - confusionDmg);
      showDamageNumber(confusionDmg, 'damage', attackerSide);
      animateAvatar(attackerSide, 'hit');
      AudioSystem.play('hit');
      updateHP();

      setTimeout(() => {
        game.isAnimating = false;
        if (checkGameOver()) return;
        endTurn(who);
      }, 1000);
      return;
    } else {
      addLog(`${whoName} überwindet die Verwirrung!`, 'system');
    }
  }

  // Execute attack
  const result = atk.execute(attacker, defender, attacker, defender);

  // Play VFX
  VFX.playAttack(atk.name, attackerSide, side, attackerFighter, result);

  // Process result with delays for animation
  let totalDelay = 200;

  // Check reflect (Graphenwanderung)
  if (result.damage && !result.ignoreDefense && defender.effects.reflectChance > 0) {
    if (Math.random() < defender.effects.reflectChance) {
      addLog(`Graphenwanderung reflektiert den Angriff!`, 'system');
      result.reflectedDamage = result.damage;
      result.damage = 0;
      defender.effects.reflectChance = 0;
    } else {
      defender.effects.reflectChance = 0;
    }
  }

  // Check full shield reflect (Drei-Gesetze-Schild)
  if (result.damage && !result.ignoreDefense && defender.effects.shieldReflect) {
    addLog('Drei-Gesetze-Schild wirft den Angriff zurück!', 'system');
    result.reflectedDamage = (result.reflectedDamage || 0) + result.damage;
    result.damage = 0;
    defender.effects.shieldReflect = false;
  }

  // Check half damage (Summationszeichen / Invarianten-Schild)
  if (result.damage && !result.ignoreDefense && defender.effects.halfDamage) {
    result.damage = Math.floor(result.damage / 2);
    addLog(`Schaden halbiert auf ${result.damage} HP!`, 'system');
    defender.effects.halfDamage = false;
  }

  // Check reflect 50% (Hebelgesetz)
  if (result.damage && !result.ignoreDefense && defender.effects.reflectDamage50) {
    const reflected = Math.floor(result.damage * 0.5);
    result.reflectedDamage = (result.reflectedDamage || 0) + reflected;
    addLog(`Hebelgesetz reflektiert ${reflected} HP!`, 'system');
    defender.effects.reflectDamage50 = false;
  }

  // Damage reduction (Symmetriebruch)
  if (result.damage && attacker.effects.damageReduction > 0) {
    result.damage = Math.max(0, result.damage - attacker.effects.damageReduction);
    addLog(`Schaden um ${attacker.effects.damageReduction} reduziert!`, 'system');
    attacker.effects.damageReduction = 0;
  }

  // Apply miss
  if (result.miss) {
    showDamageNumber(0, 'miss', side);
    animateAvatar(side, 'miss');
    AudioSystem.play('miss');
    totalDelay = 800;
  }

  // Apply damage
  if (result.damage > 0) {
    defender.hp = Math.max(0, defender.hp - result.damage);
    showDamageNumber(result.damage, 'damage', side);
    animateAvatar(side, 'hit');
    AudioSystem.play('hit');
    shakeScreen();
    totalDelay = 800;
  }

  // Apply reflected damage
  if (result.reflectedDamage > 0) {
    attacker.hp = Math.max(0, attacker.hp - result.reflectedDamage);
    AudioSystem.play('reflect');
    setTimeout(() => {
      VFX.projectile(side, attackerSide, '↩', '#c97bff', 0.4);
      showDamageNumber(result.reflectedDamage, 'damage', attackerSide);
      animateAvatar(attackerSide, 'hit');
      setTimeout(() => VFX.particles(attackerSide, '#c97bff', 6), 350);
    }, 400);
    totalDelay = 1200;
  }

  // Apply self damage
  if (result.selfDamage > 0) {
    attacker.hp = Math.max(0, attacker.hp - result.selfDamage);
    setTimeout(() => {
      showDamageNumber(result.selfDamage, 'damage', attackerSide);
      animateAvatar(attackerSide, 'hit');
    }, 400);
    totalDelay = Math.max(totalDelay, 1200);
  }

  // Apply healing
  if (result.heal > 0) {
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + result.heal);
    setTimeout(() => {
      showDamageNumber(result.heal, 'heal', attackerSide);
      animateAvatar(attackerSide, 'heal');
      AudioSystem.play('heal');
    }, result.damage > 0 ? 500 : 0);
    totalDelay = Math.max(totalDelay, 1000);
  }

  // Log result
  addLog(result.msg, result.damage > 0 ? 'damage' : result.heal > 0 ? 'heal' : '');

  // Update HP with animation
  setTimeout(() => updateHP(), 100);

  // Continue after animations
  setTimeout(() => {
    game.isAnimating = false;
    if (checkGameOver()) return;
    endTurn(who);
  }, totalDelay + 400);
}

function endTurn(who) {
  // Decrement cooldowns for the player who just went
  const state = game[who];

  // Gravitation cooldown
  if (state.atkState.gravCooldown > 0) state.atkState.gravCooldown--;
  // Noether cooldown
  if (state.atkState.noetherCooldown > 0) state.atkState.noetherCooldown--;

  // Clear one-turn effects on the defender's side that expire
  const other = who === 'player' ? 'opponent' : 'player';
  const otherState = game[other];

  // cantAttackTarget expires after the blocked turn passes
  if (otherState.effects.cantAttackTarget) {
    otherState.effects.cantAttackTarget = false;
  }

  // cantUseDamaging expires
  if (otherState.effects.cantUseDamaging) {
    otherState.effects.cantUseDamaging = false;
  }

  // Locked attack countdown
  if (otherState.effects.lockedTurns > 0) {
    otherState.effects.lockedTurns--;
    if (otherState.effects.lockedTurns <= 0) {
      otherState.effects.lockedAttack = null;
    }
  }

  // Switch turns
  game.currentTurn = game.currentTurn === 'player' ? 'opponent' : 'player';
  if (game.currentTurn === 'player') {
    game.turnNumber++;
    addLog(`── Runde ${game.turnNumber} ──`, 'system');
  }

  updateStatusIcons();

  if (game.mode === 'pvp') {
    // Both sides are human
    showCurrentTurnActions();
  } else {
    if (game.currentTurn === 'player') {
      showPlayerActions();
    } else {
      showWaiting();
      setTimeout(() => aiTurn(), 1000 + Math.random() * 800);
    }
  }
}

// ── VFX System ──
const VFX = {
  overlay() { return document.getElementById('effect-overlay'); },

  getAvatarCenter(side) {
    const el = document.getElementById(`${side}-avatar`);
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, rect: r };
  },

  // Projectile flying from attacker to defender
  projectile(fromSide, toSide, symbol, color, duration = 0.6) {
    const from = this.getAvatarCenter(fromSide);
    const to = this.getAvatarCenter(toSide);
    const el = document.createElement('div');
    el.className = 'vfx-projectile';
    el.textContent = symbol;
    el.style.color = color;
    el.style.setProperty('--start-x', from.x - 15 + 'px');
    el.style.setProperty('--start-y', from.y - 15 + 'px');
    el.style.setProperty('--end-x', to.x - 15 + 'px');
    el.style.setProperty('--end-y', to.y - 15 + 'px');
    el.style.setProperty('--fly-duration', duration + 's');
    this.overlay().appendChild(el);
    setTimeout(() => el.remove(), duration * 1000 + 50);
  },

  // Impact burst at target
  impact(side, color) {
    const pos = this.getAvatarCenter(side);
    const el = document.createElement('div');
    el.className = 'vfx-impact';
    el.style.left = pos.x - 60 + 'px';
    el.style.top = pos.y - 60 + 'px';
    el.style.background = `radial-gradient(circle, ${color}88 0%, ${color}33 40%, transparent 70%)`;
    el.style.boxShadow = `0 0 40px ${color}66`;
    this.overlay().appendChild(el);
    setTimeout(() => el.remove(), 550);
  },

  // Particle burst from target
  particles(side, color, count = 8) {
    const pos = this.getAvatarCenter(side);
    for (let i = 0; i < count; i++) {
      const el = document.createElement('div');
      el.className = 'vfx-particle';
      el.style.backgroundColor = color;
      el.style.boxShadow = `0 0 6px ${color}`;
      const angle = (Math.PI * 2 / count) * i + Math.random() * 0.5;
      const dist = 40 + Math.random() * 60;
      el.style.setProperty('--p-x', pos.x - 3 + 'px');
      el.style.setProperty('--p-y', pos.y - 3 + 'px');
      el.style.setProperty('--p-dx', Math.cos(angle) * dist + 'px');
      el.style.setProperty('--p-dy', Math.sin(angle) * dist + 'px');
      el.style.setProperty('--p-duration', (0.5 + Math.random() * 0.5) + 's');
      el.style.width = (4 + Math.random() * 5) + 'px';
      el.style.height = el.style.width;
      this.overlay().appendChild(el);
      setTimeout(() => el.remove(), 1100);
    }
  },

  // Slash marks at target
  slash(side, color, count = 2) {
    const pos = this.getAvatarCenter(side);
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const el = document.createElement('div');
        el.className = 'vfx-slash';
        el.style.setProperty('--slash-color', color);
        el.style.setProperty('--slash-angle', (-45 + i * 40 + Math.random() * 20) + 'deg');
        el.style.left = pos.x - 50 + 'px';
        el.style.top = pos.y - 2 + (i - count/2) * 15 + 'px';
        this.overlay().appendChild(el);
        setTimeout(() => el.remove(), 400);
      }, i * 100);
    }
  },

  // Shield dome on defender
  shield(side, color) {
    const pos = this.getAvatarCenter(side);
    const el = document.createElement('div');
    el.className = 'vfx-shield';
    el.style.setProperty('--shield-color', color);
    el.style.left = pos.x - 70 + 'px';
    el.style.top = pos.y - 70 + 'px';
    this.overlay().appendChild(el);
    setTimeout(() => el.remove(), 850);
  },

  // Heal sparkles rising from fighter
  healSparkles(side, count = 6) {
    const pos = this.getAvatarCenter(side);
    const symbols = ['✦', '✧', '+', '❊', '✶'];
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const el = document.createElement('div');
        el.className = 'vfx-heal-sparkle';
        el.textContent = symbols[Math.floor(Math.random() * symbols.length)];
        el.style.color = '#7bff6b';
        el.style.filter = 'drop-shadow(0 0 4px #7bff6b)';
        const xOff = (Math.random() - 0.5) * 80;
        el.style.setProperty('--sp-x', pos.x - 8 + xOff + 'px');
        el.style.setProperty('--sp-y', pos.y + 20 + 'px');
        el.style.setProperty('--sp-dx', (Math.random() - 0.5) * 30 + 'px');
        el.style.setProperty('--sparkle-duration', (0.7 + Math.random() * 0.5) + 's');
        this.overlay().appendChild(el);
        setTimeout(() => el.remove(), 1300);
      }, i * 80);
    }
  },

  // Screen flash (big attacks)
  screenFlash(color) {
    const el = document.createElement('div');
    el.className = 'vfx-screen-flash';
    el.style.background = color;
    this.overlay().appendChild(el);
    setTimeout(() => el.remove(), 350);
  },

  // Swap flash effect
  swapFlash() {
    const el = document.createElement('div');
    el.className = 'vfx-swap-flash';
    this.overlay().appendChild(el);
    setTimeout(() => el.remove(), 650);
  },

  // Confusion spirals
  confusion(side) {
    const pos = this.getAvatarCenter(side);
    const symbols = ['💫', '❓', '❗', '🌀'];
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        const el = document.createElement('div');
        el.className = 'vfx-confusion';
        el.textContent = symbols[Math.floor(Math.random() * symbols.length)];
        el.style.left = pos.x - 12 + 'px';
        el.style.top = pos.y - 12 + 'px';
        this.overlay().appendChild(el);
        setTimeout(() => el.remove(), 1300);
      }, i * 200);
    }
  },

  // Get a themed projectile for an attack
  getAttackVFX(attackName, attackerFighter) {
    const color = attackerFighter.color;
    const vfxMap = {
      'Euler-Formel':       { symbol: 'e', color: '#ffcf48' },
      'Graphenwanderung':   { symbol: '↩', color: '#ffcf48', type: 'shield' },
      'Summationszeichen':  { symbol: 'Σ', color: '#ffcf48', type: 'shield' },
      'Zeta-Resonanz':      { type: 'heal' },
      'Normalverteilung':   { symbol: 'φ', color: '#6bcfff' },
      'Kleiner Gauß':       { symbol: 'Σn', color: '#6bcfff' },
      'Eliminationsfeld':   { symbol: '⊘', color: '#6bcfff', type: 'shield' },
      'Magnetfeld':         { symbol: '⊕', color: '#6bcfff' },
      'Heureka':            { symbol: '⚡', color: '#ff8c42', type: 'big' },
      'Todesstrahl':        { symbol: '☀', color: '#ff4444' },
      'Pi-Näherung':        { symbol: 'π', color: '#ff8c42' },
      'Hebelgesetz':        { symbol: '⚖', color: '#ff8c42', type: 'shield' },
      'Gravitationssturz':  { symbol: '🍎', color: '#7bff6b' },
      'Infinitesimal-Hieb': { symbol: 'dx', color: '#7bff6b' },
      'Prismenspaltung':    { symbol: '◇', color: '#ff7bff' },
      'Drei-Gesetze-Schild':{ symbol: '🛡', color: '#7bff6b', type: 'shield' },
      'Zeta-Hypothese':     { symbol: 'ζ', color: '#ff6b6b' },
      'Mannigfaltigkeit':   { symbol: '∞', color: '#ff6b6b' },
      'Riemannfläche':      { symbol: '∮', color: '#ff6b6b' },
      'Integralbarriere':   { symbol: '∫', color: '#c97bff', type: 'swap' },
      'Turing-Test':        { symbol: '?', color: '#c97bff' },
      'Universalmaschine':  { symbol: '⚙', color: '#c97bff' },
      'Enigma-Brecher':     { symbol: '🔓', color: '#c97bff' },
      'Halteproblem':       { type: 'heal' },
      'Symmetriebruch':     { symbol: '⊿', color: '#ff6bac' },
      'Ringtheorie-Schlag': { symbol: '⊕', color: '#ff6bac' },
      'Noether-Theorem':    { type: 'heal' },
      'Invarianten-Schild': { symbol: '≅', color: '#ff6bac', type: 'shield' },
      'Taxicab-Zahl':       { symbol: '🚕', color: '#6bffd3' },
      'Unendliche Reihe':   { symbol: '∑', color: '#6bffd3' },
      'Traumformel':        { symbol: '💭', color: '#6bffd3', type: 'big' },
      'Modulare Form':      { symbol: '🔒', color: '#6bffd3', type: 'shield' },
    };
    return vfxMap[attackName] || { symbol: '✦', color };
  },

  // Play attack animation sequence
  playAttack(attackName, attackerSide, defenderSide, attackerFighter, result) {
    const vfx = this.getAttackVFX(attackName, attackerFighter);

    if (vfx.type === 'heal') {
      this.healSparkles(attackerSide);
      return;
    }

    if (vfx.type === 'shield') {
      this.shield(attackerSide, vfx.color || '#6bcfff');
      if (vfx.symbol) {
        this.projectile(attackerSide, attackerSide, vfx.symbol, vfx.color, 0.4);
      }
      return;
    }

    if (vfx.type === 'swap') {
      this.swapFlash();
      this.projectile(attackerSide, defenderSide, vfx.symbol, vfx.color, 0.5);
      setTimeout(() => {
        this.projectile(defenderSide, attackerSide, vfx.symbol, vfx.color, 0.5);
      }, 250);
      return;
    }

    // Damage attacks: projectile → impact → particles
    if (result.miss) {
      this.projectile(attackerSide, defenderSide, vfx.symbol, vfx.color, 0.5);
      return;
    }

    this.projectile(attackerSide, defenderSide, vfx.symbol, vfx.color, 0.5);

    setTimeout(() => {
      if (vfx.type === 'big') {
        this.screenFlash(vfx.color + '44');
        this.impact(defenderSide, vfx.color);
        this.particles(defenderSide, vfx.color, 14);
        this.slash(defenderSide, vfx.color, 3);
      } else {
        this.impact(defenderSide, vfx.color);
        this.particles(defenderSide, vfx.color, 8);
        this.slash(defenderSide, vfx.color, 2);
      }
    }, 450);

    // Self-damage particles
    if (result.selfDamage > 0) {
      setTimeout(() => {
        this.particles(attackerSide, '#ff6b6b', 5);
      }, 600);
    }

    // Also heal sparkles if attack heals
    if (result.heal > 0) {
      setTimeout(() => {
        this.healSparkles(attackerSide);
      }, 500);
    }
  }
};

// ── Avatar Animation ──
function animateAvatar(side, type) {
  const avatar = document.getElementById(`${side}-avatar`);
  avatar.classList.remove('hit', 'heal', 'miss', 'reflect');
  void avatar.offsetWidth; // force reflow
  avatar.classList.add(type);
  setTimeout(() => avatar.classList.remove(type), 600);
}

function shakeScreen() {
  const app = document.getElementById('app');
  app.classList.add('screen-shake');
  setTimeout(() => app.classList.remove('screen-shake'), 400);
}

// ── Game Over ──
function checkGameOver() {
  if (game.player.hp <= 0 || game.opponent.hp <= 0) {
    game.gameOver = true;
    const playerWon = game.player.hp > 0;

    setTimeout(() => {
      const title = document.getElementById('result-title');
      const sub = document.getElementById('result-subtitle');

      if (game.mode === 'pvp') {
        const winnerLabel = playerWon ? 'Spieler 1' : 'Spieler 2';
        const winnerFighter = playerWon ? FIGHTERS[game.player.fighterId] : FIGHTERS[game.opponent.fighterId];
        title.textContent = `${winnerLabel} GEWINNT!`;
        title.className = 'result-title win';
        sub.textContent = `${winnerFighter.name} hat gesiegt!`;
        AudioSystem.play('win');
      } else if (playerWon) {
        title.textContent = 'SIEG!';
        title.className = 'result-title win';
        sub.textContent = `${FIGHTERS[game.player.fighterId].name} hat gewonnen!`;
        AudioSystem.play('win');
      } else {
        title.textContent = 'NIEDERLAGE';
        title.className = 'result-title lose';
        sub.textContent = `${FIGHTERS[game.opponent.fighterId].name} hat dich besiegt.`;
        AudioSystem.play('lose');
      }

      showScreen('result');
    }, 1200);

    return true;
  }
  return false;
}

// ── Pause / Menu ──
function togglePause() {
  const overlay = document.getElementById('pause-overlay');
  overlay.classList.toggle('active');
}

function closePause() {
  document.getElementById('pause-overlay').classList.remove('active');
}

function setVolume(val) {
  AudioSystem.volume = val / 100;
  document.getElementById('volume-value').textContent = val + '%';
}

function restartGame() {
  closePause();
  const mode = game.mode;
  game = createFreshState();
  game.mode = mode;
  showScreen('select');
}

// ── Keyboard Shortcuts ──
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const battleScreen = document.getElementById('battle-screen');
    if (battleScreen.classList.contains('active')) {
      togglePause();
    }
  }
  // Attack shortcuts 1-4 (works for current turn in both modes)
  if (['1', '2', '3', '4'].includes(e.key) && !game.isAnimating && !game.gameOver) {
    const isHumanTurn = game.mode === 'pvp' || game.currentTurn === 'player';
    if (isHumanTurn) {
      const idx = parseInt(e.key) - 1;
      const allBtns = document.querySelectorAll('.attack-btn');
      if (allBtns[idx] && !allBtns[idx].disabled) {
        allBtns[idx].click();
      }
    }
  }
});

// Initialize
showScreen('menu');

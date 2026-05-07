// Combat Phase - Fights enemies

class CombatPhase {
  constructor(bot, brain, memory) {
    this.bot = bot;
    this.brain = brain;
    this.memory = memory;
    this.target = null;
    this.combatStyle = 'aggressive'; // aggressive, defensive, flee
    this.weapon = null;
  }

  enter(data) {
    console.log('[CombatPhase] Entering combat');
    this.combatStyle = data.style || 'aggressive';
    if (data.target) {
      this.target = data.target;
    }
  }

  exit() {
    console.log('[CombatPhase] Exiting combat');
    this.target = null;
  }

  tick(data) {
    // Find target if none
    if (!this.target) {
      this.findTarget();
    }

    if (!this.target) {
      // No combat needed
      this.brain?.trigger('combat_complete', {});
      return;
    }

    // Check if target is still valid
    if (this.target && this.target.isDead) {
      console.log('[CombatPhase] Target dead');
      this.target = null;
      return;
    }

    // Execute combat based on style
    switch (this.combatStyle) {
      case 'aggressive':
        this.aggressiveCombat();
        break;
      case 'defensive':
        this.defensiveCombat();
        break;
      case 'flee':
        this.fleeCombat();
        break;
    }
  }

  findTarget() {
    const entities = Object.values(this.bot.entities);
    const dangerous = ['zombie', 'skeleton', 'spider', 'creeper', 'enderman', 'witch', 'phantom'];

    let closest = null;
    let closestDist = Infinity;

    for (const entity of entities) {
      if (!entity || entity === this.bot.entity || entity.type !== 'mob') continue;

      const dist = this.bot.entity.position.distanceTo(entity.position);
      if (dist < 30 && dangerous.some(d => entity.name?.includes(d)) && dist < closestDist) {
        closest = entity;
        closestDist = dist;
      }
    }

    if (closest) {
      console.log(`[CombatPhase] New target: ${closest.name} at ${closestDist.toFixed(1)} blocks`);
      this.target = closest;
      this.equipWeapon();
    }
  }

  equipWeapon() {
    if (!this.target) return;

    // Find best weapon
    const weapons = this.bot.inventory.items().filter(i =>
      i.name.includes('sword') || i.name.includes('axe')
    );

    if (weapons.length > 0) {
      // Prefer sword, then axe
      const weapon = weapons.find(w => w.name.includes('sword')) || weapons[0];
      this.bot.equip(weapon, 'hand');
      this.weapon = weapon;
      console.log(`[CombatPhase] Equipped ${weapon.name}`);
    }
  }

  aggressiveCombat() {
    if (!this.target) return;

    const dist = this.bot.entity.position.distanceTo(this.target.position);

    if (dist > 3) {
      // Get closer
      this.bot.pathfinder.setGoal(this.target.position, false);
    } else if (dist <= 3) {
      // In range - attack
      this.bot.pathfinder.setGoal(null);
      this.bot.attack(this.target);
    }
  }

  defensiveCombat() {
    if (!this.target) return;

    const dist = this.bot.entity.position.distanceTo(this.target.position);
    const health = this.bot.health;

    if (health < 6) {
      // Low health, retreat
      this.retreatFrom(this.target.position);
    } else if (dist > 4) {
      // Keep distance
      const away = this.bot.entity.position.offset(-this.target.position.x, 0, -this.target.position.z).normalize().scale(4);
      this.bot.pathfinder.setGoal(away, false);
    } else {
      // Attack then retreat
      this.bot.attack(this.target);
      this.retreatFrom(this.target.position);
    }
  }

  fleeCombat() {
    if (!this.target) return;

    // Just run away
    this.retreatFrom(this.target.position);
  }

  retreatFrom(position) {
    // Move in opposite direction
    const away = this.bot.entity.position.offset(-position.x, 0, -position.z).normalize().scale(8);
    const goal = {
      x: this.bot.entity.position.x + away.x,
      y: this.bot.entity.position.y,
      z: this.bot.entity.position.z + away.z
    };

    const { GoalNear } = require('mineflayer-pathfinder').goals;
    this.bot.pathfinder.setGoal(new GoalNear(goal.x, goal.y, goal.z, 2));
  }
}

module.exports = { CombatPhase };
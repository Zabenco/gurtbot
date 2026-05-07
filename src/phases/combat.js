const { GoalNear } = require('mineflayer-pathfinder').goals;

class CombatPhase {
  constructor(bot, brain, memory, learning, phaseManager) {
    this.bot = bot;
    this.brain = brain;
    this.memory = memory;
    this.learning = learning;
    this.pm = phaseManager;
    this.target = null;
    this.style = 'aggressive';
  }

  enter(data) {
    console.log('[Combat] Entering combat, style: ' + (data.style || 'aggressive'));
    this.style = data.style || 'aggressive';
    if (data.target) this.target = data.target;
  }

  exit() {
    this.target = null;
    console.log('[Combat] Exiting combat');
  }

  tick() {
    // If fleeing style, just run
    if (this.style === 'flee') {
      this.flee();
      return;
    }
    
    // Find target if none
    if (!this.target) {
      this.findTarget();
    }
    
    if (!this.target) {
      this.pm.setPhase('idle');
      return;
    }
    
    // Dead target = done
    if (this.target.isValid === false) {
      console.log('[Combat] Target dead');
      this.target = null;
      this.pm.setPhase('idle');
      return;
    }
    
    const dist = this.bot.entity.position.distanceTo(this.target.position);
    
    if (dist > 5) {
      // Move closer
      try {
        this.bot.pathfinder.setGoal(new GoalNear(this.target.position.x, this.target.position.y, this.target.position.z, 2));
      } catch(e) {}
    } else if (dist <= 3) {
      // In range - attack
      this.bot.pathfinder.setGoal(null);
      
      // Equip best weapon
      const weapon = this.learning?.getBestWeapon?.();
      if (weapon) this.bot.equip(weapon, 'hand');
      
      try {
        this.bot.attack(this.target);
      } catch(e) {}
    }
  }

  findTarget() {
    const hostiles = Object.values(this.bot.entities).filter(e => 
      e && e.type === 'mob' && this.learning?.isHostile?.(e.name) && e.isValid !== false
    );
    
    if (hostiles.length === 0) {
      this.target = null;
      return;
    }
    
    // Pick closest
    let closest = null;
    let closestDist = Infinity;
    
    for (const h of hostiles) {
      const d = this.bot.entity.position.distanceTo(h.position);
      if (d < closestDist && d < 30) {
        closest = h;
        closestDist = d;
      }
    }
    
    this.target = closest;
    if (this.target) {
      console.log('[Combat] Target: ' + this.target.name + ' at ' + closestDist.toFixed(1) + ' blocks');
    }
  }

  flee() {
    const pos = this.bot.entity.position;
    const safe = this.learning?.findSafeDirection?.(pos);
    
    if (safe) {
      console.log('[Combat] Fleeing to safety');
      try {
        this.bot.pathfinder.setGoal(new GoalNear(safe.x, safe.y, safe.z, 2));
      } catch(e) {}
    } else {
      // Just run randomly
      const dir = Math.random() > 0.5 ? 1 : -1;
      const runPos = {
        x: pos.x + dir * 10,
        y: pos.y,
        z: pos.z + dir * 10
      };
      try {
        this.bot.pathfinder.setGoal(new GoalNear(runPos.x, runPos.y, runPos.z, 2));
      } catch(e) {}
    }
    
    // Check if safe now
    if (this.learning?.getDangerLevel?.(pos) < 1) {
      console.log('[Combat] Reached safety');
      this.pm.setPhase('idle');
    }
  }
}

module.exports = { CombatPhase };

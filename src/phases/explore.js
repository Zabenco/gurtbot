const { GoalNear } = require('mineflayer-pathfinder').goals;

class ExplorePhase {
  constructor(bot, brain, memory, learning, pm) {
    this.bot = bot;
    this.brain = brain;
    this.memory = memory;
    this.learning = learning;
    this.pm = pm;
    this.goal = null;
  }

  enter() {
    console.log('[Explore] Starting exploration');
    this.setRandomGoal();
  }

  tick() {
    // Check danger
    if (this.learning?.shouldFlee?.()) {
      this.pm.setPhase('combat', { style: 'flee' });
      return;
    }
    
    // Arrived at goal
    if (this.goal) {
      const dist = this.bot.entity.position.distanceTo(this.goal);
      if (dist < 3) {
        this.setRandomGoal();
      }
    }
  }

  setRandomGoal() {
    const pos = this.bot.entity.position;
    
    // Avoid dangerous areas
    let attempts = 0;
    let goodSpot = null;
    
    while (attempts < 10 && !goodSpot) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 20 + Math.random() * 30;
      const testPos = {
        x: Math.floor(pos.x + Math.cos(angle) * dist),
        y: pos.y,
        z: Math.floor(pos.z + Math.sin(angle) * dist)
      };
      
      if ((this.learning?.getDangerLevel?.(testPos) || 0) < 2) {
        goodSpot = testPos;
      }
      attempts++;
    }
    
    if (!goodSpot) goodSpot = { x: pos.x + 20, y: pos.y, z: pos.z };
    
    this.goal = goodSpot;
    console.log('[Explore] Going to', goodSpot.x.toFixed(0), goodSpot.z.toFixed(0));
    
    try {
      this.bot.pathfinder.setGoal(new GoalNear(goodSpot.x, goodSpot.y, goodSpot.z, 2));
    } catch(e) {
      console.log('[Explore] Pathfind error:', e.message);
    }
  }
}

module.exports = { ExplorePhase };

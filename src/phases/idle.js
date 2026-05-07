class IdlePhase {
  constructor(bot, brain, memory, learning, pm) {
    this.bot = bot;
    this.brain = brain;
    this.memory = memory;
    this.learning = learning;
    this.pm = pm;
    this.idleTicks = 0;
  }

  enter() {
    console.log('[Idle] Entering idle');
    this.idleTicks = 0;
  }

  tick() {
    this.idleTicks += 500;
    
    // After 15 seconds idle, explore
    if (this.idleTicks > 15000) {
      console.log('[Idle] Idle too long, exploring');
      this.pm.setPhase('explore');
    }
    
    // Occasional look around
    if (Math.random() < 0.05) {
      const yaw = Math.random() * Math.PI * 2;
      const pitch = (Math.random() - 0.5) * Math.PI * 0.5;
      try { this.bot.look(yaw, pitch, false); } catch(e) {}
    }
  }
}

module.exports = { IdlePhase };

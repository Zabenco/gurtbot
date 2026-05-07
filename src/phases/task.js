class TaskPhase {
  constructor(bot, brain, memory, learning, pm) {
    this.bot = bot;
    this.brain = brain;
    this.memory = memory;
    this.learning = learning;
    this.pm = pm;
  }

  enter(data) {
    console.log('[Task] Task phase - use commands to assign tasks');
    this.pm.setPhase('idle');
  }
}

module.exports = { TaskPhase };

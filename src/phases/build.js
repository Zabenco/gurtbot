class BuildPhase {
  constructor(bot, brain, memory, learning, pm) {
    this.bot = bot;
    this.brain = brain;
    this.memory = memory;
    this.learning = learning;
    this.pm = pm;
  }

  enter(data) {
    console.log('[Build] Building phase - use commands to assign builds');
    this.bot.chat('Use !build <house/tower/bridge> to assign a build task');
    this.pm.setPhase('idle');
  }
}

module.exports = { BuildPhase };

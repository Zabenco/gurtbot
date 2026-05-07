// Task Manager - Queues and executes tasks

class TaskManager {
  constructor(bot, phaseManager) {
    this.bot = bot;
    this.phaseManager = phaseManager;
    this.taskQueue = [];
    this.activeTasks = [];
    this.maxConcurrent = 2;
  }

  addTask(task) {
    console.log(`[TaskManager] New task: ${task.type}`);
    this.taskQueue.push({
      ...task,
      id: Date.now(),
      status: 'pending',
      createdAt: Date.now()
    });
    this.processQueue();
  }

  processQueue() {
    while (this.activeTasks.length < this.maxConcurrent && this.taskQueue.length > 0) {
      const task = this.taskQueue.shift();
      this.startTask(task);
    }
  }

  startTask(task) {
    console.log(`[TaskManager] Starting task: ${task.type}`);
    task.status = 'active';
    task.startedAt = Date.now();
    this.activeTasks.push(task);

    // Execute task based on type
    switch (task.type) {
      case 'gather':
        this.phaseManager.setPhase('gather', { resource: task.resource });
        break;
      case 'build':
        this.phaseManager.setPhase('build', { structure: task.structure, position: task.position });
        break;
      case 'explore':
        this.phaseManager.setPhase('explore');
        break;
      case 'combat':
        this.phaseManager.setPhase('combat', { target: task.target });
        break;
      default:
        console.log(`[TaskManager] Unknown task type: ${task.type}`);
        task.status = 'failed';
    }
  }

  tick() {
    // Check task completion
    const completed = this.activeTasks.filter(t => this.isTaskComplete(t));
    completed.forEach(t => this.completeTask(t));

    // Process remaining queue
    this.processQueue();
  }

  isTaskComplete(task) {
    switch (task.type) {
      case 'gather':
        // Check if gathered enough
        const items = this.bot.inventory.items();
        const targetCount = task.amount || 64;
        const currentCount = items.filter(i => i.name.includes(task.resource)).reduce((sum, i) => sum + i.count, 0);
        return currentCount >= targetCount;

      case 'build':
        // Check if build complete (handled by build phase)
        return this.phaseManager.getCurrentPhase() !== 'build';

      case 'explore':
        // Check if area explored
        return false; // Let explore handle completion

      default:
        return false;
    }
  }

  completeTask(task) {
    console.log(`[TaskManager] Task complete: ${task.type}`);
    task.status = 'completed';
    task.completedAt = Date.now();
    this.activeTasks = this.activeTasks.filter(t => t.id !== task.id);

    // Notify brain
    this.phaseManager.brain?.trigger('task_complete', { task });
  }

  failTask(task, reason) {
    console.log(`[TaskManager] Task failed: ${task.type} - ${reason}`);
    task.status = 'failed';
    task.failedAt = Date.now();
    task.reason = reason;
    this.activeTasks = this.activeTasks.filter(t => t.id !== task.id);
  }

  getActiveTasks() {
    return this.activeTasks;
  }

  cancelTask(taskId) {
    const task = this.activeTasks.find(t => t.id === taskId);
    if (task) {
      this.failTask(task, 'Cancelled by user');
    }
  }

  clearQueue() {
    this.taskQueue = [];
    console.log('[TaskManager] Queue cleared');
  }
}

module.exports = { TaskManager };
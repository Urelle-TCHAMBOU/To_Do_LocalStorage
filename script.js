class TodoPro {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('urelleTodoPro')) || [];
        this.currentFilter = 'all';
        this.progressChart = null;
        this.statusChart = null;
        this.currentTab = 'dashboard';
        this.init();
    }

    init() {
        this.bindEvents();
        this.switchTab('dashboard');
        this.updateStats();
        this.renderCharts();
    }

    bindEvents() {
        // Sidebar toggle
        document.getElementById('toggleSidebar').addEventListener('click', () => this.toggleSidebar());

        // Navigation tabs
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const tab = item.dataset.tab;
                this.switchTab(tab);
            });
        });

        // Tasks tab
        document.getElementById('addTaskBtn').addEventListener('click', () => this.addTask());
        document.getElementById('taskTitle').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTask();
        });
        
        document.getElementById('taskFilter').addEventListener('change', (e) => {
            this.currentFilter = e.target.value;
            this.renderTasks();
        });

        // Settings
        document.getElementById('themeSelect').addEventListener('change', (e) => this.changeTheme(e.target.value));
        document.getElementById('exportBtn').addEventListener('click', () => this.exportData());
        document.getElementById('clearBtn').addEventListener('click', () => this.clearData());
    }

    toggleSidebar() {
        document.getElementById('sidebar').classList.toggle('active');
    }

    switchTab(tabName) {
        this.currentTab = tabName;
        
        // Hide all tabs
        document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
        document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));

        // Show selected tab
        document.getElementById(tabName).classList.add('active');
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        if (tabName === 'tasks') {
            this.renderTasks();
        } else if (tabName === 'dashboard') {
            this.updateStats();
            this.updateCharts();
        }
    }

    addTask() {
        const title = document.getElementById('taskTitle').value.trim();
        const dueDate = document.getElementById('taskDueDate').value;
        const priority = document.getElementById('taskPriority').value;

        if (!title) {
            alert('Veuillez saisir un titre pour la tâche !');
            return;
        }

        const task = {
            id: Date.now(),
            title,
            dueDate: dueDate || null,
            priority,
            status: 'todo',
            createdAt: new Date().toISOString()
        };

        this.tasks.unshift(task);
        this.saveData();
        
        document.getElementById('taskTitle').value = '';
        document.getElementById('taskDueDate').value = '';
        
        this.renderTasks();
        this.updateStats();
    }

    editTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;
        
        const newTitle = prompt('✏️ Nouveau titre :', task.title);
        if (newTitle !== null && newTitle.trim()) {
            task.title = newTitle.trim();
            this.saveData();
            this.renderTasks();
            this.updateStats();
        }
    }

    changeStatus(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const statuses = ['todo', 'progress', 'done'];
        const currentIndex = statuses.indexOf(task.status);
        const nextStatus = statuses[(currentIndex + 1) % statuses.length];
        
        task.status = nextStatus;
        this.saveData();
        this.renderTasks();
        this.updateStats();
    }

    deleteTask(taskId) {
        if (confirm('Supprimer cette tâche ?')) {
            this.tasks = this.tasks.filter(task => task.id !== taskId);
            this.saveData();
            this.renderTasks();
            this.updateStats();
        }
    }

    renderTasks() {
        const tasksList = document.getElementById('tasksList');
        const filteredTasks = this.tasks.filter(task => 
            this.currentFilter === 'all' || task.status === this.currentFilter
        );

        if (filteredTasks.length === 0) {
            tasksList.innerHTML = `
                <div style="text-align:center; padding:60px; color:rgba(255,255,255,0.6)">
                    <i class="fas fa-inbox" style="font-size:64px; margin-bottom:20px; display:block"></i>
                    <h3 style="font-size:24px; margin-bottom:10px">Aucune tâche</h3>
                    <p>${this.currentFilter === 'all' ? '➕ Ajoutez votre première tâche !' : 
                        `Aucune tâche "${this.getStatusLabel(this.currentFilter)}"`}</p>
                </div>
            `;
            return;
        }

        // ✅ FIX : Utilise dataset pour récupérer l'ID
        tasksList.innerHTML = filteredTasks.map(task => `
            <div class="task-item" data-task-id="${task.id}">
                <div class="task-content">
                    <h3 class="task-title">${this.escapeHtml(task.title)}</h3>
                    <div class="task-meta">
                        ${task.dueDate ? 
                            `<span class="task-date">
                                <i class="fas fa-calendar-alt"></i> 
                                ${new Date(task.dueDate).toLocaleDateString('fr-FR')}
                            </span>` : ''}
                        <span class="task-status">${this.getStatusLabel(task.status)}</span>
                        <span class="task-priority priority-${task.priority}">
                            ${task.priority === 'urgent' ? '🚨 URGENT' : 'Normal'}
                        </span>
                    </div>
                </div>
                <!-- ✅ BOUTONS avec event listeners modernes -->
                <button class="status-btn" title="Changer état">
                    <i class="fas fa-forward"></i>
                </button>
                <button class="edit-btn" title="Modifier">
                    <i class="fas fa-pen"></i>
                </button>
                <button class="delete-btn" title="Supprimer">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `).join('');

        // ✅ Ajoute les event listeners APRÈS création HTML
        document.querySelectorAll('.status-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const taskId = parseInt(btn.closest('.task-item').dataset.taskId);
                this.changeStatus(taskId);
            });
        });

        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const taskId = parseInt(btn.closest('.task-item').dataset.taskId);
                this.editTask(taskId);
            });
        });

        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const taskId = parseInt(btn.closest('.task-item').dataset.taskId);
                this.deleteTask(taskId);
            });
        });
    }

    getStatusLabel(status) {
        const labels = {
            todo: 'À faire',
            progress: 'En cours',
            done: 'Terminée'
        };
        return labels[status] || status;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    getStats() {
        const total = this.tasks.length;
        const todo = this.tasks.filter(t => t.status === 'todo').length;
        const progress = this.tasks.filter(t => t.status === 'progress').length;
        const done = this.tasks.filter(t => t.status === 'done').length;
        const urgent = this.tasks.filter(t => t.priority === 'urgent').length;

        return { total, todo, progress, done, urgent };
    }

    updateStats() {
        const stats = this.getStats();
        document.getElementById('totalTasks').textContent = stats.total;
        document.getElementById('progressTasks').textContent = stats.progress;
        document.getElementById('doneTasks').textContent = stats.done;
        document.getElementById('urgentTasks').textContent = stats.urgent;
    }

    renderCharts() {
    // 1. GRAPHIQUE BARRES : Tâches par jour
    const ctx1 = document.getElementById('progressChart').getContext('2d');
    if (this.progressChart) this.progressChart.destroy();
    
    this.progressChart = new Chart(ctx1, {
        type: 'bar',  // ← BARRES !
        data: {
            labels: ['Aujourd\'hui', 'Hier', 'Semaine', 'Mois'],
            datasets: [{
                label: 'Tâches terminées',
                data: [this.getStats().done, 8, 25, 60],
                backgroundColor: ['#ff4eb8', '#a100f2', '#667eea', '#ff9f43'],
                borderRadius: 8,
                borderSkipped: false
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: '#fff', padding: 20 } } },
            scales: {
                y: { 
                    ticks: { color: '#fff', beginAtZero: true },
                    grid: { color: 'rgba(255,255,255,0.1)' }
                },
                x: { ticks: { color: '#fff' }, grid: { color: 'rgba(255,255,255,0.1)' } }
            }
        }
    });

    // 2. GRAPHIQUE DONUT : États actuels (LIVE)
    const ctx2 = document.getElementById('statusChart').getContext('2d');
    if (this.statusChart) this.statusChart.destroy();
    
    const stats = this.getStats();
    this.statusChart = new Chart(ctx2, {
        type: 'doughnut',
        data: {
            labels: ['À faire', 'En cours', 'Terminées'],
            datasets: [{
                data: [stats.todo, stats.progress, stats.done],
                backgroundColor: ['#ff4eb8', '#a100f2', '#667eea'],
                borderWidth: 3,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { 
                    labels: { color: '#fff', padding: 30, font: { size: 14 } }
                }
            }
        }
    });
}

    updateCharts() {
        const stats = this.getStats();
        if (this.statusChart) {
            this.statusChart.data.datasets[0].data = [stats.todo, stats.progress, stats.done];
            this.statusChart.update();
        }
    }

    saveData() {
        localStorage.setItem('urelleTodoPro', JSON.stringify(this.tasks));
    }

    changeTheme(theme) {
        document.body.setAttribute('data-theme', theme);
        localStorage.setItem('todoTheme', theme);
    }

    exportData() {
        const dataStr = JSON.stringify(this.tasks, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `todo-urelle-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
    }

    clearData() {
        if (confirm('⚠️ Effacer TOUTES les tâches ? Cette action est irréversible !')) {
            this.tasks = [];
            this.saveData();
            this.renderTasks();
            this.updateStats();
            this.updateCharts();
        }
    }
}

// Initialisation globale
const todoPro = new TodoPro();


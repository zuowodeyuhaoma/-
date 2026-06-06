/**
 * 植物大战僵尸 - HTML5 游戏引擎
 * =============================
 */

// ===== 游戏配置 =====
const CONFIG = {
    CANVAS_WIDTH: 1000,
    CANVAS_HEIGHT: 600,
    ROWS: 5,
    COLS: 9,
    CELL_WIDTH: 100,
    CELL_HEIGHT: 100,
    LAWN_X: 50,
    LAWN_Y: 100,
    INITIAL_SUN: 150,
    SUN_DROP_INTERVAL: 5000,
    SUN_VALUE: 25,
    ZOMBIE_SPAWN_INTERVAL_BASE: 8000,
};

// ===== 植物定义 =====
const PLANTS = {
    sunflower: {
        name: '向日葵',
        emoji: '🌻',
        cost: 50,
        hp: 300,
        cooldown: 5000,
        produceInterval: 8000,
        color: '#FFD700',
    },
    peashooter: {
        name: '豌豆射手',
        emoji: '🫛',
        cost: 100,
        hp: 300,
        cooldown: 5000,
        shootInterval: 1500,
        color: '#4CAF50',
    },
    snowpea: {
        name: '寒冰射手',
        emoji: '🧊',
        cost: 150,
        hp: 300,
        cooldown: 5000,
        shootInterval: 1500,
        color: '#87CEEB',
        slow: true,
    },
    wallnut: {
        name: '坚果墙',
        emoji: '🥜',
        cost: 50,
        hp: 4000,
        cooldown: 15000,
        color: '#8B4513',
    },
    cherrybomb: {
        name: '樱桃炸弹',
        emoji: '🍒',
        cost: 150,
        hp: 100,
        cooldown: 30000,
        color: '#DC143C',
        explosive: true,
    },
};

// ===== 僵尸定义 =====
const ZOMBIES = {
    normal: {
        name: '普通僵尸',
        emoji: '🧟',
        hp: 200,
        speed: 0.3,
        damage: 10,
        eatSpeed: 500,
        color: '#4a7c59',
        score: 10,
    },
    cone: {
        name: '路障僵尸',
        emoji: '🧟‍♂️',
        hp: 400,
        speed: 0.3,
        damage: 10,
        eatSpeed: 500,
        color: '#ff8c00',
        score: 20,
    },
    bucket: {
        name: '铁桶僵尸',
        emoji: '🧟‍♀️',
        hp: 800,
        speed: 0.25,
        damage: 10,
        eatSpeed: 500,
        color: '#708090',
        score: 30,
    },
    fast: {
        name: '快跑僵尸',
        emoji: '🏃',
        hp: 150,
        speed: 0.6,
        damage: 15,
        eatSpeed: 400,
        color: '#e74c3c',
        score: 25,
    },
};

// ===== 游戏状态 =====
class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.sun = CONFIG.INITIAL_SUN;
        this.score = 0;
        this.level = 1;
        this.state = 'menu'; // menu, playing, paused, gameover, levelComplete
        this.selectedPlant = null;
        this.plants = [];
        this.zombies = [];
        this.projectiles = [];
        this.suns = [];
        this.particles = [];
        this.lastTime = 0;
        this.sunTimer = 0;
        this.zombieTimer = 0;
        this.zombiesSpawned = 0;
        this.zombiesToSpawn = 5;
        this.levelStartTime = 0;
        this.cooldowns = {};
        this.shakeTimer = 0;
        this.shakeIntensity = 0;

        this.setupEventListeners();
        this.gameLoop = this.gameLoop.bind(this);
        requestAnimationFrame(this.gameLoop);
    }

    setupEventListeners() {
        // 菜单按钮
        document.getElementById('btn-start').addEventListener('click', () => this.startGame());
        document.getElementById('btn-help').addEventListener('click', () => this.showScreen('help-screen'));
        document.getElementById('btn-back').addEventListener('click', () => this.showScreen('start-menu'));
        document.getElementById('btn-pause').addEventListener('click', () => this.pauseGame());
        document.getElementById('btn-resume').addEventListener('click', () => this.resumeGame());
        document.getElementById('btn-restart').addEventListener('click', () => this.restartGame());
        document.getElementById('btn-quit').addEventListener('click', () => this.quitToMenu());
        document.getElementById('btn-retry').addEventListener('click', () => this.restartGame());
        document.getElementById('btn-menu').addEventListener('click', () => this.quitToMenu());
        document.getElementById('btn-next-level').addEventListener('click', () => this.nextLevel());

        // 植物选择
        document.querySelectorAll('.plant-card').forEach(card => {
            card.addEventListener('click', (e) => this.selectPlant(e.currentTarget));
        });

        // 画布点击
        this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleCanvasMove(e));

        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (this.state === 'playing') this.pauseGame();
                else if (this.state === 'paused') this.resumeGame();
            }
            if (e.key >= '1' && e.key <= '5') {
                const cards = document.querySelectorAll('.plant-card');
                const index = parseInt(e.key) - 1;
                if (cards[index]) this.selectPlant(cards[index]);
            }
        });
    }

    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById(screenId).classList.add('active');
    }

    startGame() {
        this.level = 1;
        this.score = 0;
        this.startLevel();
    }

    startLevel() {
        this.state = 'playing';
        this.sun = CONFIG.INITIAL_SUN + (this.level - 1) * 25;
        this.plants = [];
        this.zombies = [];
        this.projectiles = [];
        this.suns = [];
        this.particles = [];
        this.zombieTimer = 0;
        this.zombiesSpawned = 0;
        this.zombiesToSpawn = 5 + this.level * 3;
        this.cooldowns = {};
        this.levelStartTime = Date.now();
        this.shakeTimer = 0;

        this.showScreen('game-screen');
        this.updateUI();
        this.updatePlantCards();
    }

    pauseGame() {
        if (this.state === 'playing') {
            this.state = 'paused';
            document.getElementById('pause-menu').classList.remove('hidden');
        }
    }

    resumeGame() {
        if (this.state === 'paused') {
            this.state = 'playing';
            document.getElementById('pause-menu').classList.add('hidden');
            this.lastTime = performance.now();
        }
    }

    restartGame() {
        this.startLevel();
    }

    nextLevel() {
        this.level++;
        this.startLevel();
    }

    quitToMenu() {
        this.state = 'menu';
        document.getElementById('pause-menu').classList.add('hidden');
        this.showScreen('start-menu');
    }

    selectPlant(card) {
        if (this.state !== 'playing') return;

        const plantType = card.dataset.plant;
        const cost = parseInt(card.dataset.cost);

        if (this.cooldowns[plantType] && this.cooldowns[plantType] > Date.now()) return;
        if (this.sun < cost) return;

        document.querySelectorAll('.plant-card').forEach(c => c.classList.remove('selected'));

        if (this.selectedPlant === plantType) {
            this.selectedPlant = null;
        } else {
            this.selectedPlant = plantType;
            card.classList.add('selected');
        }
    }

    handleCanvasClick(e) {
        if (this.state !== 'playing' || !this.selectedPlant) return;

        const rect = this.canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left) * (CONFIG.CANVAS_WIDTH / rect.width);
        const y = (e.clientY - rect.top) * (CONFIG.CANVAS_HEIGHT / rect.height);

        // 检查是否在草坪区域内
        if (x < CONFIG.LAWN_X || x >= CONFIG.LAWN_X + CONFIG.COLS * CONFIG.CELL_WIDTH ||
            y < CONFIG.LAWN_Y || y >= CONFIG.LAWN_Y + CONFIG.ROWS * CONFIG.CELL_HEIGHT) {
            return;
        }

        const col = Math.floor((x - CONFIG.LAWN_X) / CONFIG.CELL_WIDTH);
        const row = Math.floor((y - CONFIG.LAWN_Y) / CONFIG.CELL_HEIGHT);

        // 检查该位置是否已有植物
        const existingPlant = this.plants.find(p => p.row === row && p.col === col);
        if (existingPlant) return;

        const plantDef = PLANTS[this.selectedPlant];
        if (this.sun < plantDef.cost) return;

        // 种植植物
        this.plant(this.selectedPlant, row, col);

        // 消耗阳光
        this.sun -= plantDef.cost;

        // 设置冷却
        this.cooldowns[this.selectedPlant] = Date.now() + plantDef.cooldown;

        // 取消选择（樱桃炸弹和一次性植物）
        if (plantDef.explosive) {
            this.selectedPlant = null;
            document.querySelectorAll('.plant-card').forEach(c => c.classList.remove('selected'));
        }

        this.updateUI();
        this.updatePlantCards();
    }

    handleCanvasMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        this.mouseX = (e.clientX - rect.left) * (CONFIG.CANVAS_WIDTH / rect.width);
        this.mouseY = (e.clientY - rect.top) * (CONFIG.CANVAS_HEIGHT / rect.height);
    }

    plant(type, row, col) {
        const def = PLANTS[type];
        const plant = {
            type,
            row,
            col,
            x: CONFIG.LAWN_X + col * CONFIG.CELL_WIDTH + CONFIG.CELL_WIDTH / 2,
            y: CONFIG.LAWN_Y + row * CONFIG.CELL_HEIGHT + CONFIG.CELL_HEIGHT / 2,
            hp: def.hp,
            maxHp: def.hp,
            emoji: def.emoji,
            color: def.color,
            plantedAt: Date.now(),
            lastAction: Date.now(),
            animFrame: 0,
        };

        // 樱桃炸弹立即爆炸
        if (def.explosive) {
            setTimeout(() => this.explode(plant), 500);
        }

        this.plants.push(plant);

        // 种植粒子效果
        this.spawnParticles(plant.x, plant.y, '#4CAF50', 10);
    }

    explode(plant) {
        // 爆炸范围：3x3
        for (let r = plant.row - 1; r <= plant.row + 1; r++) {
            for (let c = plant.col - 1; c <= plant.col + 1; c++) {
                this.zombies.forEach(zombie => {
                    if (zombie.row === r && Math.abs(zombie.x - (CONFIG.LAWN_X + c * CONFIG.CELL_WIDTH + CONFIG.CELL_WIDTH / 2)) < CONFIG.CELL_WIDTH) {
                        zombie.hp = 0;
                        this.score += zombie.def.score;
                        this.spawnParticles(zombie.x, zombie.y, '#ff0000', 20);
                    }
                });
            }
        }

        // 大粒子爆炸效果
        this.spawnParticles(plant.x, plant.y, '#ff4500', 50);
        this.spawnParticles(plant.x, plant.y, '#ffff00', 30);

        // 屏幕震动
        this.shakeTimer = 300;
        this.shakeIntensity = 10;

        // 移除植物
        plant.hp = 0;
    }

    spawnZombie() {
        const types = ['normal'];
        if (this.level >= 2) types.push('cone');
        if (this.level >= 3) types.push('bucket');
        if (this.level >= 4) types.push('fast');

        const type = types[Math.floor(Math.random() * types.length)];
        const def = ZOMBIES[type];
        const row = Math.floor(Math.random() * CONFIG.ROWS);

        const zombie = {
            type,
            row,
            x: CONFIG.CANVAS_WIDTH + 30,
            y: CONFIG.LAWN_Y + row * CONFIG.CELL_HEIGHT + CONFIG.CELL_HEIGHT / 2,
            hp: def.hp,
            maxHp: def.hp,
            speed: def.speed,
            damage: def.damage,
            eatSpeed: def.eatSpeed,
            emoji: def.emoji,
            color: def.color,
            def,
            lastEat: 0,
            animFrame: 0,
            slowTimer: 0,
            frozen: false,
        };

        this.zombies.push(zombie);
        this.zombiesSpawned++;
    }

    spawnSun(x, y, fromSky = false) {
        const sun = {
            x: x || Math.random() * (CONFIG.COLS * CONFIG.CELL_WIDTH) + CONFIG.LAWN_X,
            y: y || (fromSky ? -30 : CONFIG.LAWN_Y + Math.random() * (CONFIG.ROWS * CONFIG.CELL_HEIGHT)),
            targetY: fromSky ? CONFIG.LAWN_Y + Math.random() * (CONFIG.ROWS * CONFIG.CELL_HEIGHT) : null,
            value: CONFIG.SUN_VALUE,
            speed: fromSky ? 1 + Math.random() * 0.5 : 0,
            collected: false,
            animOffset: Math.random() * Math.PI * 2,
        };
        this.suns.push(sun);
    }

    spawnParticles(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 / count) * i + Math.random() * 0.5;
            const speed = 2 + Math.random() * 4;
            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color,
                life: 1,
                decay: 0.02 + Math.random() * 0.03,
                size: 3 + Math.random() * 5,
            });
        }
    }

    gameLoop(timestamp) {
        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;

        if (this.state === 'playing') {
            this.update(deltaTime);
        }

        this.render();
        requestAnimationFrame(this.gameLoop);
    }

    update(deltaTime) {
        const now = Date.now();

        // 阳光掉落
        this.sunTimer += deltaTime;
        if (this.sunTimer >= CONFIG.SUN_DROP_INTERVAL) {
            this.spawnSun(null, null, true);
            this.sunTimer = 0;
        }

        // 僵尸生成
        const spawnInterval = Math.max(2000, CONFIG.ZOMBIE_SPAWN_INTERVAL_BASE - this.level * 500);
        this.zombieTimer += deltaTime;
        if (this.zombieTimer >= spawnInterval && this.zombiesSpawned < this.zombiesToSpawn) {
            this.spawnZombie();
            this.zombieTimer = 0;
        }

        // 更新植物
        this.plants.forEach(plant => {
            const def = PLANTS[plant.type];

            // 向日葵产生阳光
            if (def.produceInterval && now - plant.lastAction >= def.produceInterval) {
                this.spawnSun(plant.x + (Math.random() - 0.5) * 40, plant.y - 20);
                plant.lastAction = now;
            }

            // 豌豆射手射击
            if (def.shootInterval && now - plant.lastAction >= def.shootInterval) {
                // 检查前方是否有僵尸
                const hasZombie = this.zombies.some(z =>
                    z.row === plant.row && z.x > plant.x
                );
                if (hasZombie) {
                    this.projectiles.push({
                        x: plant.x + 20,
                        y: plant.y - 10,
                        row: plant.row,
                        speed: 5,
                        damage: 20,
                        slow: def.slow || false,
                        color: def.slow ? '#87CEEB' : '#4CAF50',
                        emoji: def.slow ? '❄️' : '🫛',
                    });
                    plant.lastAction = now;
                }
            }

            plant.animFrame += deltaTime * 0.005;
        });

        // 更新僵尸
        this.zombies.forEach(zombie => {
            // 减速效果
            let speed = zombie.speed;
            if (zombie.slowTimer > 0) {
                speed *= 0.5;
                zombie.slowTimer -= deltaTime;
            }

            // 检查前方是否有植物
            let blocked = false;
            for (const plant of this.plants) {
                if (plant.row === zombie.row && plant.hp > 0) {
                    const plantX = CONFIG.LAWN_X + plant.col * CONFIG.CELL_WIDTH + CONFIG.CELL_WIDTH / 2;
                    if (Math.abs(zombie.x - plantX) < 30) {
                        blocked = true;
                        // 吃植物
                        if (now - zombie.lastEat >= zombie.eatSpeed) {
                            plant.hp -= zombie.damage;
                            zombie.lastEat = now;
                            this.spawnParticles(plant.x, plant.y, '#4CAF50', 3);
                        }
                        break;
                    }
                }
            }

            if (!blocked) {
                zombie.x -= speed * (deltaTime / 16);
            }

            zombie.animFrame += deltaTime * 0.003;
        });

        // 更新子弹
        this.projectiles.forEach(proj => {
            proj.x += proj.speed * (deltaTime / 16);
        });

        // 更新阳光
        this.suns.forEach(sun => {
            if (sun.targetY !== null && sun.y < sun.targetY) {
                sun.y += sun.speed * (deltaTime / 16);
            }
        });

        // 更新粒子
        this.particles.forEach(p => {
            p.x += p.vx * (deltaTime / 16);
            p.y += p.vy * (deltaTime / 16);
            p.vy += 0.1 * (deltaTime / 16); // 重力
            p.life -= p.decay * (deltaTime / 16);
        });

        // 碰撞检测：子弹 vs 僵尸
        this.projectiles.forEach(proj => {
            this.zombies.forEach(zombie => {
                if (zombie.row === proj.row &&
                    Math.abs(zombie.x - proj.x) < 30 &&
                    Math.abs(zombie.y - proj.y) < 40) {
                    zombie.hp -= proj.damage;
                    if (proj.slow) {
                        zombie.slowTimer = 3000;
                    }
                    proj.hit = true;
                    this.spawnParticles(proj.x, proj.y, proj.color, 5);
                }
            });
        });

        // 移除死亡/越界的实体
        this.plants = this.plants.filter(p => p.hp > 0);
        this.zombies = this.zombies.filter(z => {
            if (z.hp <= 0) {
                this.score += z.def.score;
                this.spawnParticles(z.x, z.y, '#4a7c59', 15);
                return false;
            }
            // 僵尸到达房子
            if (z.x < CONFIG.LAWN_X - 30) {
                this.gameOver();
                return false;
            }
            return true;
        });
        this.projectiles = this.projectiles.filter(p => !p.hit && p.x < CONFIG.CANVAS_WIDTH + 50);
        this.suns = this.suns.filter(s => !s.collected);
        this.particles = this.particles.filter(p => p.life > 0);

        // 检查关卡完成
        if (this.zombiesSpawned >= this.zombiesToSpawn && this.zombies.length === 0) {
            this.levelComplete();
        }

        // 更新UI
        this.updateUI();
        this.updatePlantCards();

        // 屏幕震动衰减
        if (this.shakeTimer > 0) {
            this.shakeTimer -= deltaTime;
            this.shakeIntensity *= 0.9;
        }
    }

    handleSunClick(x, y) {
        for (const sun of this.suns) {
            const dx = x - sun.x;
            const dy = y - sun.y;
            if (dx * dx + dy * dy < 900) { // 30px radius
                sun.collected = true;
                this.sun += sun.value;
                this.spawnParticles(sun.x, sun.y, '#FFD700', 8);
                this.updateUI();
                return;
            }
        }
    }

    gameOver() {
        this.state = 'gameover';
        document.getElementById('final-score').textContent = this.score;
        document.getElementById('final-level').textContent = this.level;

        // 如果分数很高显示胜利消息
        if (this.level >= 5) {
            document.getElementById('game-over-title').textContent = '🏆 恭喜通关！';
            document.getElementById('game-over-message').textContent = '你成功抵御了所有僵尸的进攻！';
        }

        this.showScreen('game-over-screen');
    }

    levelComplete() {
        this.state = 'levelComplete';
        document.getElementById('level-score').textContent = this.score;
        this.showScreen('level-complete-screen');
    }

    updateUI() {
        document.getElementById('sun-amount').textContent = this.sun;
        document.getElementById('level-num').textContent = this.level;
        document.getElementById('score').textContent = this.score;
    }

    updatePlantCards() {
        const now = Date.now();
        document.querySelectorAll('.plant-card').forEach(card => {
            const type = card.dataset.plant;
            const cost = parseInt(card.dataset.cost);

            card.classList.remove('disabled', 'cooldown');

            if (this.sun < cost) {
                card.classList.add('disabled');
            }

            if (this.cooldowns[type] && this.cooldowns[type] > now) {
                card.classList.add('cooldown');
            }
        });
    }

    render() {
        const ctx = this.ctx;
        const now = Date.now();

        // 屏幕震动
        let shakeX = 0, shakeY = 0;
        if (this.shakeTimer > 0) {
            shakeX = (Math.random() - 0.5) * this.shakeIntensity;
            shakeY = (Math.random() - 0.5) * this.shakeIntensity;
        }

        ctx.save();
        ctx.translate(shakeX, shakeY);

        // 清空画布
        ctx.fillStyle = '#87CEEB';
        ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

        // 绘制天空渐变
        const skyGrad = ctx.createLinearGradient(0, 0, 0, CONFIG.LAWN_Y);
        skyGrad.addColorStop(0, '#87CEEB');
        skyGrad.addColorStop(1, '#B0E0E6');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.LAWN_Y);

        // 绘制太阳
        ctx.save();
        ctx.translate(CONFIG.CANVAS_WIDTH - 80, 50);
        const sunPulse = 1 + Math.sin(now * 0.002) * 0.1;
        ctx.scale(sunPulse, sunPulse);
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(0, 0, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFA500';
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        // 光芒
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2 + now * 0.001;
            ctx.strokeStyle = '#FFD700';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(Math.cos(angle) * 35, Math.sin(angle) * 35);
            ctx.lineTo(Math.cos(angle) * 45, Math.sin(angle) * 45);
            ctx.stroke();
        }
        ctx.restore();

        // 绘制房子（左侧）
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(0, CONFIG.LAWN_Y, CONFIG.LAWN_X, CONFIG.ROWS * CONFIG.CELL_HEIGHT);
        ctx.fillStyle = '#654321';
        for (let i = 0; i < CONFIG.ROWS; i++) {
            ctx.fillRect(5, CONFIG.LAWN_Y + i * CONFIG.CELL_HEIGHT + 10, 35, 80);
        }
        ctx.fillStyle = '#4a3728';
        ctx.fillRect(0, CONFIG.LAWN_Y - 10, CONFIG.LAWN_X, 10);

        // 绘制草坪
        for (let row = 0; row < CONFIG.ROWS; row++) {
            for (let col = 0; col < CONFIG.COLS; col++) {
                const x = CONFIG.LAWN_X + col * CONFIG.CELL_WIDTH;
                const y = CONFIG.LAWN_Y + row * CONFIG.CELL_HEIGHT;

                // 交替颜色
                const isDark = (row + col) % 2 === 0;
                ctx.fillStyle = isDark ? '#4a8c3f' : '#5a9c4f';
                ctx.fillRect(x, y, CONFIG.CELL_WIDTH, CONFIG.CELL_HEIGHT);

                // 草地纹理
                ctx.fillStyle = isDark ? '#3d7a35' : '#4d8a45';
                for (let i = 0; i < 5; i++) {
                    const gx = x + 10 + Math.random() * 80;
                    const gy = y + 10 + Math.random() * 80;
                    ctx.fillRect(gx, gy, 3, 6);
                }

                // 边框
                ctx.strokeStyle = '#3d6b30';
                ctx.lineWidth = 1;
                ctx.strokeRect(x, y, CONFIG.CELL_WIDTH, CONFIG.CELL_HEIGHT);
            }
        }

        // 高亮鼠标悬停的格子
        if (this.selectedPlant && this.mouseX && this.mouseY) {
            const mx = this.mouseX;
            const my = this.mouseY;
            if (mx >= CONFIG.LAWN_X && mx < CONFIG.LAWN_X + CONFIG.COLS * CONFIG.CELL_WIDTH &&
                my >= CONFIG.LAWN_Y && my < CONFIG.LAWN_Y + CONFIG.ROWS * CONFIG.CELL_HEIGHT) {
                const col = Math.floor((mx - CONFIG.LAWN_X) / CONFIG.CELL_WIDTH);
                const row = Math.floor((my - CONFIG.LAWN_Y) / CONFIG.CELL_HEIGHT);
                const x = CONFIG.LAWN_X + col * CONFIG.CELL_WIDTH;
                const y = CONFIG.LAWN_Y + row * CONFIG.CELL_HEIGHT;

                const existingPlant = this.plants.find(p => p.row === row && p.col === col);
                ctx.fillStyle = existingPlant ? 'rgba(255, 0, 0, 0.3)' : 'rgba(255, 255, 0, 0.3)';
                ctx.fillRect(x, y, CONFIG.CELL_WIDTH, CONFIG.CELL_HEIGHT);
            }
        }

        // 绘制植物
        this.plants.forEach(plant => {
            const sway = Math.sin(plant.animFrame) * 3;

            // 影子
            ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            ctx.beginPath();
            ctx.ellipse(plant.x, plant.y + 35, 25, 8, 0, 0, Math.PI * 2);
            ctx.fill();

            // 绘制植物表情
            ctx.save();
            ctx.translate(plant.x + sway, plant.y);
            ctx.font = '40px serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(plant.emoji, 0, 0);
            ctx.restore();

            // 血条（受损时）
            if (plant.hp < plant.maxHp * 0.5) {
                const hpPercent = plant.hp / plant.maxHp;
                ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
                ctx.fillRect(plant.x - 20, plant.y - 40, 40, 6);
                ctx.fillStyle = hpPercent > 0.3 ? '#4CAF50' : '#f44336';
                ctx.fillRect(plant.x - 20, plant.y - 40, 40 * hpPercent, 6);
            }
        });

        // 绘制僵尸
        this.zombies.forEach(zombie => {
            const bob = Math.sin(zombie.animFrame * 2) * 3;
            const frozen = zombie.slowTimer > 0;

            // 影子
            ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            ctx.beginPath();
            ctx.ellipse(zombie.x, zombie.y + 35, 25, 8, 0, 0, Math.PI * 2);
            ctx.fill();

            // 冰冻效果
            if (frozen) {
                ctx.shadowColor = '#87CEEB';
                ctx.shadowBlur = 10;
            }

            // 绘制僵尸表情
            ctx.save();
            ctx.translate(zombie.x, zombie.y + bob);

            // 摇晃效果
            const wobble = Math.sin(zombie.animFrame * 3) * 0.1;
            ctx.rotate(wobble);

            ctx.font = '44px serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            if (frozen) {
                ctx.globalAlpha = 0.7;
            }

            ctx.fillText(zombie.emoji, 0, 0);
            ctx.restore();

            ctx.shadowBlur = 0;
            ctx.globalAlpha = 1;

            // 血条
            const hpPercent = zombie.hp / zombie.maxHp;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            ctx.fillRect(zombie.x - 20, zombie.y - 45, 40, 5);
            ctx.fillStyle = hpPercent > 0.6 ? '#4CAF50' : hpPercent > 0.3 ? '#FF9800' : '#f44336';
            ctx.fillRect(zombie.x - 20, zombie.y - 45, 40 * hpPercent, 5);
        });

        // 绘制子弹
        this.projectiles.forEach(proj => {
            ctx.save();
            ctx.translate(proj.x, proj.y);

            if (proj.slow) {
                // 冰豌豆 - 蓝色光晕
                ctx.shadowColor = '#87CEEB';
                ctx.shadowBlur = 8;
                ctx.fillStyle = '#87CEEB';
            } else {
                // 普通豌豆 - 绿色
                ctx.shadowColor = '#4CAF50';
                ctx.shadowBlur = 5;
                ctx.fillStyle = '#4CAF50';
            }

            ctx.beginPath();
            ctx.arc(0, 0, 8, 0, Math.PI * 2);
            ctx.fill();

            // 尾部效果
            ctx.globalAlpha = 0.5;
            ctx.beginPath();
            ctx.arc(-8, 0, 5, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        });

        // 绘制阳光
        this.suns.forEach(sun => {
            const pulse = 1 + Math.sin(now * 0.005 + sun.animOffset) * 0.15;

            ctx.save();
            ctx.translate(sun.x, sun.y);
            ctx.scale(pulse, pulse);

            // 光晕
            ctx.fillStyle = 'rgba(255, 215, 0, 0.3)';
            ctx.beginPath();
            ctx.arc(0, 0, 25, 0, Math.PI * 2);
            ctx.fill();

            // 阳光
            ctx.fillStyle = '#FFD700';
            ctx.beginPath();
            ctx.arc(0, 0, 15, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#FFA500';
            ctx.beginPath();
            ctx.arc(0, 0, 10, 0, Math.PI * 2);
            ctx.fill();

            // 光芒
            for (let i = 0; i < 6; i++) {
                const angle = (i / 6) * Math.PI * 2;
                ctx.strokeStyle = '#FFD700';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(Math.cos(angle) * 18, Math.sin(angle) * 18);
                ctx.lineTo(Math.cos(angle) * 22, Math.sin(angle) * 22);
                ctx.stroke();
            }

            ctx.restore();
        });

        // 绘制粒子
        this.particles.forEach(p => {
            ctx.save();
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });

        // 绘制"下一波"提示
        if (this.zombiesSpawned < this.zombiesToSpawn) {
            const progress = this.zombiesSpawned / this.zombiesToSpawn;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
            ctx.fillRect(CONFIG.CANVAS_WIDTH - 150, 80, 130, 20);
            ctx.fillStyle = '#4CAF50';
            ctx.fillRect(CONFIG.CANVAS_WIDTH - 148, 82, 126 * progress, 16);
            ctx.fillStyle = 'white';
            ctx.font = '12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`僵尸波次: ${this.zombiesSpawned}/${this.zombiesToSpawn}`, CONFIG.CANVAS_WIDTH - 85, 95);
        }

        ctx.restore();
    }
}

// ===== 画布点击处理（收集阳光）=====
document.getElementById('game-canvas').addEventListener('click', function(e) {
    if (!window.game || window.game.state !== 'playing') return;

    const rect = this.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (CONFIG.CANVAS_WIDTH / rect.width);
    const y = (e.clientY - rect.top) * (CONFIG.CANVAS_HEIGHT / rect.height);

    window.game.handleSunClick(x, y);
});

// ===== 初始化游戏 =====
window.addEventListener('DOMContentLoaded', () => {
    window.game = new Game();
});

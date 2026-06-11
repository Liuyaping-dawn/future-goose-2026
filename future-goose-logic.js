/* 未来鹅 2.0 - 前端逻辑（所有语法错误已修复） */

// ==================== 全局状态 ===================
let userContext = {
    grade: '', major: '', city: '', concerns: [],
    chatCount: 0, jobViewedCount: 0, achievements: [], diagnosed: false
};
let conversationHistory = [];
let isAIMode = false;
let isWaitingForAI = false;
let jobViewsSet = new Set();

// ==================== 成就定义 ===================
const ACHIEVEMENTS = [
    { id: 'first_chat', name: '初识未来鹅', desc: '完成第一次对话', icon: '🦢' },
    { id: 'grade_selected', name: '年级确认', desc: '选择你的当前年级', icon: '🎓' },
    { id: 'job_explored', name: '岗位探险家', desc: '浏览5个不同岗位详情', icon: '🔍' },
    { id: 'resume_diagnosed', name: '简历小白', desc: '完成简历诊断', icon: '📝' },
    { id: 'interview_practiced', name: '面试勇士', desc: '完成模拟面试', icon: '🎯' },
    { id: 'culture_learned', name: '鹅厂文化通', desc: '了解腾讯文化', icon: '🏢' },
    { id: 'path_viewed', name: '成长规划师', desc: '查看成长路径', icon: '🗺️' },
    { id: 'chat_10', name: '聊得来的朋友', desc: '与未来鹅对话10次', icon: '💬' },
    { id: 'all_job_viewed', name: '岗位全通', desc: '浏览所有岗位详情', icon: '🌟' },
    { id: 'graduate_ready', name: '鹅厂预备役', desc: '完成所有准备步骤', icon: '🎉' }
];

// ==================== 初始化 ===================
document.addEventListener('DOMContentLoaded', async () => {
    loadUserContext();
    renderJobCards();
    renderQuickActions();
    updateProfileCard();
    updateAchievementsUI();
    await checkAIMode();

    if (userContext.grade) {
        document.getElementById('grade-modal').style.display = 'none';
        addAIMessage(getWelcomeBackMessage());
    }
});

// ==================== AI模式检测 ===================
async function checkAIMode() {
    try {
        const res = await fetch('/api/health').catch(() => null);
        if (res && res.ok) {
            const data = await res.json();
            isAIMode = data.ai === 'connected';
            updateAIModeUI(data.ai === 'connected', data.ai || 'demo-mode');
        } else {
            isAIMode = false;
            updateAIModeUI(false, 'demo-mode');
        }
    } catch {
        isAIMode = false;
        updateAIModeUI(false, 'demo-mode');
    }
}

function updateAIModeUI(connected, modeText) {
    const dot = document.getElementById('ai-mode-dot');
    const label = document.getElementById('ai-mode-label');
    const text = document.getElementById('ai-mode-text');
    if (dot) dot.className = 'ai-mode-dot ' + (connected ? 'connected' : 'demo');
    if (label) label.textContent = connected ? '真实AI已连接' : '演示模式';
    if (text) text.textContent = modeText;
}

// ==================== 年级选择 ===================
function selectGrade(grade) {
    const modal = document.getElementById('grade-modal');
    modal.style.animation = 'modalFadeOut 0.4s ease-in forwards';
    setTimeout(() => { modal.style.display = 'none'; }, 400);

    userContext.grade = grade;
    saveUserContext();
    unlockAchievement('grade_selected');
    updateProfileCard();
    renderQuickActions();
    renderJobCards();

    const growthCard = document.getElementById('growth-card');
    if (growthCard) growthCard.style.display = 'block';

    setTimeout(() => { addAIMessage(getWelcomeMessage(grade)); }, 600);
}

function getWelcomeMessage(grade) {
    const msgs = {
        '大一': `🌱 **欢迎大一萌新！**\n\n我知道你现在对互联网行业和腾讯充满好奇，但可能不知道从哪里开始了解。\n\n这正是未来鹅存在的意义 —— 我会在你还没确定求职方向的时候，就陪你一起探索、一起成长。\n\n**建议从现在开始：**\n• 多参加社团/学生会，锻炼沟通能力\n• 了解互联网行业，看看有哪些岗位\n• 尝试做一些小项目（比如运营一个公众号）\n\n有什么想知道的，随时问学姐！我会一直陪着你~ 😊`,
        '大二': `🌿 **大二探索期，很有活力呢！**\n\n这个阶段，你开始思考专业和职业的关联，但可能缺少有经验的人指导。\n\n**学姐建议你开始积累实践经验：**\n• 找一份实习或兼职（哪怕无薪也要去）\n• 开始建立你的作品集/项目经验\n• 多和已经工作的学长学姐聊聊\n\n不用担心走得慢，重要的是已经开始走了！💪`,
        '大三': `🌳 **大三了，实习探索期！**\n\n你现在一定很想了解鹅厂的岗位、文化、培养体系吧？\n\n**学姐紧急建议：**\n• 🔥 这个暑假一定要去实习！\n• 开始准备简历和作品集\n• 关注秋招信息，提前准备笔试面试\n\n我会一直陪着你，从实习到秋招，我们一起冲！🔥`,
        '大四': `🎓 **大四了！正式求职窗口期！**\n\n我知道你现在可能面临焦虑和信息差，不知道该怎么准备。\n\n**学姐陪你一起面对：**\n• 把简历和作品集打磨到最好\n• 多投多面，积累经验\n• 保持好心态，好offer会来的！\n\n你不是一个人，未来鹅全程陪跑！🎉`,
        '研究生': `🎓 **研究生呀，学历含金量很高！**\n\n学姐建议你：\n• 利用好学校的招聘资源\n• 准备好研究计划的PPT，面试时可能会问\n• 多关注国企、科研院所、大厂等单位的招聘\n\n有什么想知道的，随时问学姐！😊`
    };
    return msgs[grade] || msgs['大一'];
}

function getWelcomeBackMessage() {
    return `嗨！又回来啦~ 😊\n\n上次你选的是**${userContext.grade}**，我们已经聊了**${userContext.chatCount}**次了。\n\n继续有什么想问的，随时说！学姐一直都在~ 🦢`;
}

// ==================== 渲染函数 ===================
function renderJobCards() {
    const container = document.getElementById('job-cards');
    if (!container) return;
    container.innerHTML = TENCENT_JOBS.map(job => `
        <div class="scroll-card" onclick="showJobDetail('${job.name}')">
            <span class="card-icon">${job.icon}</span>
            <div class="card-title">${job.name}</div>
            <div class="card-desc">${job.category} · ${job.salary}</div>
        </div>
    `).join('');
}

function renderQuickActions() {
    const container = document.getElementById('quick-actions');
    if (!container) return;
    container.innerHTML = `
        <button class="quick-btn primary" onclick="quickChat('产品经理是做什么的？')">📱 产品经理</button>
        <button class="quick-btn" onclick="quickChat('内容运营岗位需要什么技能？')">📝 内容运营</button>
        <button class="quick-btn" onclick="quickChat('腾讯的企业文化是什么样的？')">🏢 鹅厂文化</button>
        <button class="quick-btn primary" onclick="startCareerDiagnosis()">🔍 职业诊断</button>
        <button class="quick-btn" onclick="showGrowthPath()">🗺️ 成长路径</button>
        <button class="quick-btn" onclick="quickChat('简历怎么写才能通过筛选？')">📝 简历指导</button>
    `;
}

// ==================== 快捷对话 ===================
function quickChat(message) {
    const input = document.getElementById('user-input');
    if (input) input.value = message;
    sendMessage();
}

// ==================== 职业诊断 ===================
function startCareerDiagnosis() {
    unlockAchievement('resume_diagnosed');
    addAIMessage('好的，学姐来帮你做职业诊断！📋\n\n请依次回答我几个问题：\n\n**1️⃣ 你的专业是什么？**\n**2️⃣ 你喜欢做什么类型的事情？**\n**3️⃣ 你未来想在哪个城市工作？**\n\n你可以一次性告诉我，也可以一个一个回答~ 😊');
}

// ==================== 成长路径 ===================
function showGrowthPath() {
    if (!userContext.grade) {
        addAIMessage('你想看成长路径呀？先告诉我你的年级吧~ 可以输入「大一」「大二」「大三」「大四」或「研究生」。😊');
        return;
    }

    unlockAchievement('path_viewed');
    const card = document.getElementById('growth-card');
    if (card) card.style.display = 'block';

    let timelineHTML = '';
    const phases = getGrowthPhases(userContext.grade);
    phases.forEach(p => {
        const dotClass = p.status === 'active' ? 'active' : p.status === 'completed' ? 'completed' : '';
        timelineHTML += `
            <div class="timeline-item ${dotClass}">
                <div class="timeline-dot"></div>
                <div class="timeline-content">
                    <strong>${p.phase}</strong><br>
                    ${p.tasks.map(t => `• ${t}`).join('<br>')}
                </div>
            </div>
        `;
    });

    const el = document.getElementById('timeline-content');
    if (el) el.innerHTML = timelineHTML;

    addAIMessage(`好的，学姐给你规划了**${userContext.grade}**的成长路径！🗺️\n\n往下看时间线，清楚知道每个阶段该做什么~\n\n有任何疑问随时问我！💪`);
}

function getGrowthPhases(grade) {
    const all = {
        '大一': [
            { phase: '大一（探索期）', status: 'active', tasks: ['参加社团，了解行业', '找到兴趣方向', '学习基础技能'] },
            { phase: '大二（积累期）', status: 'locked', tasks: ['找实习', '建作品集', '学岗位技能'] },
            { phase: '大三（冲刺期）', status: 'locked', tasks: ['暑假实习', '准备简历', '备战秋招'] },
            { phase: '大四（收获期）', status: 'locked', tasks: ['投递简历', '面试', '拿offer'] }
        ],
        '大二': [
            { phase: '大一（探索期）', status: 'completed', tasks: ['✅ 已完成'] },
            { phase: '大二（积累期）', status: 'active', tasks: ['找实习', '建作品集', '学岗位技能'] },
            { phase: '大三（冲刺期）', status: 'locked', tasks: ['暑假实习', '准备简历', '备战秋招'] },
            { phase: '大四（收获期）', status: 'locked', tasks: ['投递简历', '面试', '拿offer'] }
        ],
        '大三': [
            { phase: '大一/大二', status: 'completed', tasks: ['✅ 已完成'] },
            { phase: '大三（冲刺期）', status: 'active', tasks: ['🔥 立即申请暑假实习！', '准备简历和作品集', '关注秋招信息'] },
            { phase: '大四（收获期）', status: 'locked', tasks: ['投递简历', '面试', '拿offer'] }
        ],
        '大四': [
            { phase: '之前阶段', status: 'completed', tasks: ['✅ 已完成'] },
            { phase: '现在（求职冲刺）', status: 'active', tasks: ['打磨简历', '多投多面', '保持心态'] },
            { phase: '入职后', status: 'locked', tasks: ['快速融入', '展现价值', '持续成长'] }
        ]
    };
    return all[grade] || all['大一'];
}

// ==================== 岗位详情弹窗 ===================
function showJobDetail(jobName) {
    const job = TENCENT_JOBS.find(j => j.name === jobName);
    if (!job) return;

    jobViewsSet.add(jobName);
    userContext.jobViewedCount = jobViewsSet.size;
    saveUserContext();

    if (userContext.jobViewedCount >= 5) unlockAchievement('job_explored');
    if (userContext.jobViewedCount >= TENCENT_JOBS.length) unlockAchievement('all_job_viewed');

    const iconEl = document.getElementById('job-detail-icon');
    const titleEl = document.getElementById('job-detail-title');
    const catEl = document.getElementById('job-detail-category');
    const descEl = document.getElementById('job-detail-desc');
    const reqEl = document.getElementById('job-detail-requirements');
    const growthEl = document.getElementById('job-detail-growth');
    const salaryEl = document.getElementById('job-detail-salary');

    if (iconEl) iconEl.textContent = job.icon;
    if (titleEl) titleEl.textContent = job.name;
    if (catEl) catEl.textContent = `${job.category} · ${job.salary}`;
    if (descEl) descEl.textContent = job.desc;
    if (reqEl) reqEl.innerHTML = job.requirements.map(r => `<span class="job-detail-tag">${r}</span>`).join('');
    if (growthEl) {
        growthEl.innerHTML = job.growth.map((g, i) =>
            `<span>${g}</span>${i < job.growth.length - 1 ? '<span class="arrow"> → </span>' : ''}`
        ).join('');
    }
    if (salaryEl) salaryEl.textContent = job.salary;

    const overlay = document.getElementById('job-detail-overlay');
    if (overlay) {
        overlay.style.display = 'flex';
        setTimeout(() => overlay.classList.add('show'), 10);
    }
}

function closeJobDetail() {
    const overlay = document.getElementById('job-detail-overlay');
    if (!overlay) return;
    overlay.classList.remove('show');
    setTimeout(() => { overlay.style.display = 'none'; }, 300);
}

// ==================== 鹅厂文化 ===================
function showTencentCulture() {
    unlockAchievement('culture_learned');
    addAIMessage(`**🏢 鹅厂文化速览**\n\n**核心价值观：**\n• 用户为本，科技向善\n• 一切以用户价值为依归\n\n**培养体系：**\n• 新人入职培训（鹅厂第一课）\n• 导师制（一对一mentor）\n• 内部课程平台（腾讯学院）\n• 轮岗机会（跨部门体验）\n\n**工作氛围：**\n• 扁平化管理，沟通高效\n• 弹性工作制\n• 食堂超好吃（各大菜系）\n• 各种俱乐部（运动、兴趣）\n\n**校招特色：**\n• 全球校招，统一培养\n• 不限专业，看重潜力\n• 提供户口（部分城市）\n\n想了解更多，可以随时问我哦~ 😊`);
}

// ==================== 发送消息 ===================
function sendMessage() {
    const input = document.getElementById('user-input');
    if (!input || !input.value.trim() || isWaitingForAI) return;

    addUserMessage(input.value);
    const message = input.value;
    input.value = '';
    input.style.height = 'auto';
    updateUserContext(message);
    saveUserContext();
    updateProfileCard();

    showTypingIndicator();
    isWaitingForAI = true;

    callAIAPI(message);
}

async function callAIAPI(userMessage) {
    const userMsgObj = { role: 'user', content: userMessage };
    conversationHistory.push(userMsgObj);

    try {
        const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: conversationHistory.slice(-10),
                userContext: userContext
            })
        });

        const data = await res.json();
        hideTypingIndicator();
        isWaitingForAI = false;

        const reply = data.reply || '学姐好像网络有点问题，稍后再试试？';
        addAIMessage(reply);

        conversationHistory.push({ role: 'assistant', content: reply });

        userContext.chatCount++;
        if (userContext.chatCount >= 10) unlockAchievement('chat_10');
        saveUserContext();
        updateProfileCard();

        if (data.demo) {
            const mood = document.getElementById('ai-mood');
            if (mood) mood.textContent = '🤔 演示模式';
        }

    } catch (error) {
        console.error('API调用失败：', error);
        hideTypingIndicator();
        isWaitingForAI = false;

        const fallbackReply = generateFallbackReply(userMessage);
        addAIMessage(fallbackReply);

        userContext.chatCount++;
        if (userContext.chatCount >= 10) unlockAchievement('chat_10');
        saveUserContext();
        updateProfileCard();
    }
}

// ==================== 前端降级回复 ===================
function generateFallbackReply(message) {
    const msg = message.toLowerCase();

    if (msg.includes('简历')) {
        return `**简历诊断建议** 📝\n\n嗯嗯，简历问题问得好！\n\n**STAR法则写经历：**\n• **S**ituation：在哪里实习/做了什么项目\n• **T**ask：你的职责是什么\n• **A**ction：你具体做了什么\n• **R**esult：用数据说话！\n\n**小贴士：**\n- 一页A4纸最好\n- 重点内容**加粗**\n- 导出PDF格式\n- 针对不同岗位定制\n\n你现在是**${userContext.grade || '大学生'}**，${userContext.grade === '大一' || userContext.grade === '大二' ? '现在就开始积累经历吧！参加社团、做项目，这些都是简历素材~' : '赶紧把简历打磨起来！'}\n\n还有什么想知道的，随时问学姐哦~ 😊`;
    }

    if (msg.includes('面试')) {
        return `**面试准备指南** 🎯\n\n哈哈，面试问题问对人了！\n\n**群面（无领导小组讨论）**\n- 不用抢leader，但一定要发言\n- 可以当计时员、总结员\n- 观点要有逻辑，"第一、第二、第三"\n\n**专业面**\n- 一定要了解公司产品！\n- 准备3个项目经历，用STAR法则讲\n- 不懂的别瞎编\n\n**HR面**\n- 为什么选择腾讯？→ 结合腾讯价值观\n- 你的优缺点？→ 缺点要说"正在改进的"\n\n学姐相信你可以的！加油！💪`;
    }

    return `嗯嗯，这个问题很有意思！🤔\n\n${userContext.grade ? `你现在是**${userContext.grade}**，` : ''}学姐建议你：\n\n1. **不用和别人比**，每个人节奏不一样\n2. **先行动起来**，比停留在焦虑里有用\n3. **多和学姐聊**，我会一直陪着你的~\n\n有什么具体想知道的，尽管问！😊\n\n---\n💡 *（提示：启动后端服务可获得真实AI回复，详见 server/ 目录）*`;
}

// ==================== 消息渲染 ===================
function addUserMessage(text) {
    const container = document.getElementById('messages-container');
    if (!container) return;
    const time = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    const html = `
        <div class="message user">
            <div class="msg-avatar">😊</div>
            <div>
                <div class="msg-bubble">${escapeHtml(text)}</div>
                <div class="msg-time">${time}</div>
            </div>
        </div>`;
    container.insertAdjacentHTML('beforeend', html);
    scrollToBottom();
}

function addAIMessage(text) {
    const container = document.getElementById('messages-container');
    if (!container) return;
    const time = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    const formatted = formatMarkdown(text);
    const html = `
        <div class="message ai">
            <div class="msg-avatar">🦢</div>
            <div>
                <div class="msg-bubble">${formatted}</div>
                <div class="msg-time">${time}</div>
            </div>
        </div>`;
    container.insertAdjacentHTML('beforeend', html);
    scrollToBottom();
}

function formatMarkdown(text) {
    let html = escapeHtml(text);
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong style="color:#FF8FA8;">$1</strong>');
    html = html.replace(/\*(.+?)\*/g, '<em style="color:rgba(255,255,255,0.9);">$1</em>');
    html = html.replace(/`(.+?)`/g, '<code>$1</code>');
    html = html.split('\n').map(line => {
        if (!line.trim()) return '';
        return `<p style="margin:4px 0;">${line}</p>`;
    }).join('');
    return html;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showTypingIndicator() {
    const container = document.getElementById('messages-container');
    if (!container) return;
    const html = `
        <div class="message ai" id="typing-message">
            <div class="msg-avatar">🦢</div>
            <div class="typing-indicator">
                <span></span><span></span><span></span>
            </div>
        </div>`;
    container.insertAdjacentHTML('beforeend', html);
    scrollToBottom();
}

function hideTypingIndicator() {
    const el = document.getElementById('typing-message');
    if (el) el.remove();
}

function scrollToBottom() {
    const container = document.getElementById('messages-container');
    if (container) {
        setTimeout(() => { container.scrollTop = container.scrollHeight; }, 100);
    }
}

// ==================== 用户上下文更新 ===================
function updateUserContext(message) {
    if (message.includes('大一') || message.includes('一年级')) userContext.grade = '大一';
    else if (message.includes('大二') || message.includes('二年级')) userContext.grade = '大二';
    else if (message.includes('大三') || message.includes('三年级')) userContext.grade = '大三';
    else if (message.includes('大四') || message.includes('毕业')) userContext.grade = '大四';

    if (message.includes('播音') || message.includes('主持')) userContext.major = '播音主持';
    else if (message.includes('艺术') || message.includes('设计')) userContext.major = '艺术';
    else if (message.includes('文科') || message.includes('新闻')) userContext.major = '文科';

    const cities = ['北京', '上海', '广州', '深圳', '杭州', '成都', '武汉', '南京', '西安'];
    for (let c of cities) {
        if (message.includes(c)) { userContext.city = c; break; }
    }
}

// ==================== 成就系统 ===================
function unlockAchievement(id) {
    if (userContext.achievements.includes(id)) return;

    userContext.achievements.push(id);
    saveUserContext();
    updateAchievementsUI();

    const ach = ACHIEVEMENTS.find(a => a.id === id);
    if (ach) showAchievementToast(ach);
}

function showAchievementToast(ach) {
    const toast = document.getElementById('achievement-toast');
    const iconEl = document.getElementById('toast-icon');
    const nameEl = document.getElementById('toast-name');
    const descEl = document.getElementById('toast-desc');

    if (iconEl) iconEl.textContent = ach.icon;
    if (nameEl) nameEl.textContent = `🏆 ${ach.name}`;
    if (descEl) descEl.textContent = ach.desc;

    if (toast) {
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }
}

function toggleAchievementsPanel() {
    const panel = document.getElementById('achievements-panel');
    if (!panel) return;
    if (panel.classList.contains('show')) {
        panel.classList.remove('show');
        setTimeout(() => { panel.style.display = 'none'; }, 300);
    } else {
        renderAchievementsPanel();
        panel.style.display = 'flex';
        setTimeout(() => panel.classList.add('show'), 10);
    }
}

function renderAchievementsPanel() {
    const list = document.getElementById('achievements-list');
    if (!list) return;

    list.innerHTML = ACHIEVEMENTS.map(a => {
        const unlocked = userContext.achievements.includes(a.id);
        return `
            <div class="achievement-item ${unlocked ? 'unlocked' : 'locked'}">
                <div class="a-item-icon">${a.icon}</div>
                <div class="a-item-info">
                    <div class="a-item-name">${a.name}</div>
                    <div class="a-item-desc">${a.desc}</div>
                </div>
                ${unlocked ? '<span style="color:#34C759;font-size:20px;">✓</span>' : ''}
            </div>`;
    }).join('');
}

function updateAchievementsUI() {
    const count = userContext.achievements.length;
    const el = document.getElementById('achievement-count');
    if (el) el.textContent = count;

    const progress = document.getElementById('progress-bar');
    if (progress) progress.style.width = `${(count / ACHIEVEMENTS.length) * 100}%`;

    const text = document.getElementById('progress-text');
    if (text) text.textContent = `完成 ${count}/${ACHIEVEMENTS.length} 成就，继续加油！`;
}

// ==================== 用户档案卡 ===================
function updateProfileCard() {
    const gradeEl = document.getElementById('profile-grade');
    const infoEl = document.getElementById('profile-info');
    const countEl = document.getElementById('chat-count');

    if (gradeEl) gradeEl.textContent = userContext.grade ? `${userContext.grade} · ${userContext.major || '未设置专业'}` : '未选择年级';
    if (infoEl) infoEl.textContent = userContext.city ? `意向城市：${userContext.city}` : '请先选择你的年级';
    if (countEl) countEl.textContent = userContext.chatCount;
}

// ==================== 本地存储 ===================
function saveUserContext() {
    try {
        localStorage.setItem('future_goose_context', JSON.stringify(userContext));
        localStorage.setItem('future_goose_history', JSON.stringify(conversationHistory.slice(-20)));
        localStorage.setItem('future_goose_jobs', JSON.stringify([...jobViewsSet]));
    } catch (e) { console.warn('存储失败', e); }
}

function loadUserContext() {
    try {
        const saved = localStorage.getItem('future_goose_context');
        if (saved) {
            const parsed = JSON.parse(saved);
            userContext = { ...userContext, ...parsed };
        }
        const savedHistory = localStorage.getItem('future_goose_history');
        if (savedHistory) conversationHistory = JSON.parse(savedHistory);

        const savedJobs = localStorage.getItem('future_goose_jobs');
        if (savedJobs) jobViewsSet = new Set(JSON.parse(savedJobs));
    } catch (e) { console.warn('读取存储失败', e); }
}

// ==================== 语音演示 ===================
function voiceDemo() {
    const btn = event.target;
    btn.style.transform = 'translateY(-50%) scale(1.3)';
    btn.style.filter = 'drop-shadow(0 0 8px rgba(255,180,0,0.6))';
    setTimeout(() => { btn.style.transform = 'translateY(-50%) scale(1)'; btn.style.filter = 'none'; }, 300);
    alert('🎤 语音输入功能演示\n\n在实际产品中，这里可以调用语音识别API。\n目前为Demo，请使用键盘输入哦~ 😊');
}

// ==================== 鹅厂彩蛋 ===================
let eggClickCount = 0;
function gooseEasterEgg() {
    eggClickCount++;
    if (eggClickCount >= 5) {
        eggClickCount = 0;
        addAIMessage(`🥚 **彩蛋触发！**\n\n哈哈，你发现了未来鹅的隐藏彩蛋！\n\n学姐偷偷告诉你几个**鹅厂黑话**：\n• HC = Headcount（招聘名额）\n• OC = Offer Call（口头offer）\n• SP/SSP = Special Offer（特殊offer，薪资更高）\n• 池子 = 简历池/候选人池\n• 养鱼 = 拖延入职时间（不要被养鱼哦）\n\n祝你早日收到OC！🎉`);
    }
}

// ==================== 回车发送 ===================
document.getElementById('user-input')?.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

document.getElementById('user-input')?.addEventListener('input', function () {
    this.style.height = 'auto';
    this.style.height = Math.min(this.scrollHeight, 120) + 'px';
});

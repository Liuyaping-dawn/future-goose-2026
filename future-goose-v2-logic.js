/* 未来鹅 2.0 - UI V2 逻辑脚本（修正版）
 * 修复所有拼写错误：keydown、animation、formatMarkdown、classList、JSON.stringify
 */

// ==================== 全局状态 ====================
let userContext = {
  grade: '', major: '', city: '', concerns: [],
  chatCount: 0, jobViewedCount: 0, achievements: [], diagnosed: false
};
let conversationHistory = [];
let isAIMode = false;
let isWaitingForAI = false;
let jobViewsSet = new Set();
let currentPage = 'chat';

// ==================== 成就定义 ====================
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

// ==================== 工具函数 ====================
function formatMarkdown(text) {
  if (!text) return '';
  let html = escapeHtml(text);
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  html = html.replace(/`(.+?)`/g, '<code>$1</code>');
  html = html.replace(/\n/g, '<br>');
  return html;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function getCurrentTime() {
  const d = new Date();
  return d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0');
}

function saveUserContext() {
  try {
    localStorage.setItem('future_goose_context', JSON.stringify(userContext));
    localStorage.setItem('future_goose_history', JSON.stringify(conversationHistory.slice(-20)));
    localStorage.setItem('future_goose_jobs', JSON.stringify([...jobViewsSet]));
  } catch(e) {}
}

function loadUserContext() {
  try {
    const ctx = localStorage.getItem('future_goose_context');
    if (ctx) userContext = JSON.parse(ctx);
    const history = localStorage.getItem('future_goose_history');
    if (history) conversationHistory = JSON.parse(history);
    const jobs = localStorage.getItem('future_goose_jobs');
    if (jobs) jobViewsSet = new Set(JSON.parse(jobs));
  } catch(e) {}
  updateSidebarUser();
}

// ==================== 页面切换 ====================
function switchPage(page) {
  currentPage = page;
  document.querySelectorAll('.page').forEach(p => p.style.display = 'none');

  const target = document.getElementById('page-' + page);
  if (target) {
    target.style.display = 'block';
    target.classList.add('fade-in');
    setTimeout(() => target.classList.remove('fade-in'), 700);
  }

  document.querySelectorAll('.sb-item').forEach(item => {
    item.classList.toggle('active', item.dataset.page === page);
  });

  const titleMap = { chat:'未来鹅', jobs:'岗位探索', growth:'成长路径', culture:'鹅厂文化', profile:'我的档案' };
  const subTitleMap = {
    chat:'腾讯校招陪跑计划 · 以陪伴代替招聘',
    jobs:'发现适合你的腾讯校招岗位',
    growth:'为你定制的校招准备时间线',
    culture:'了解腾讯的价值观与工作氛围',
    profile:'查看你的陪跑进度与成就'
  };
  const topTitle = document.getElementById('tb-title');
  const topSub = document.getElementById('tb-sub');
  if (topTitle) topTitle.textContent = titleMap[page] || '未来鹅';
  if (topSub) topSub.textContent = subTitleMap[page] || '';

  if (page === 'jobs') renderJobsGrid();
  if (page === 'growth') showGrowthPath();
  if (page === 'culture') renderCultureContent();
  if (page === 'profile') renderProfileDetail();
}

// ==================== 悬浮按钮 ====================
function toggleFab() {
  const group = document.getElementById('fab-group');
  if (group) group.classList.toggle('open');
}

// ==================== 年级选择 ====================
function selectGrade(grade) {
  userContext.grade = grade;
  saveUserContext();

  const modal = document.getElementById('grade-modal');
  if (modal) {
    modal.style.animation = 'modalOut 0.4s ease-in forwards';
    setTimeout(() => { modal.style.display = 'none'; }, 400);
  }

  updateProfileCard();
  updateSidebarUser();
  showGrowthPath();
  unlockAchievement('grade_selected');
  setTimeout(() => addAIMessage(getWelcomeMessage(grade)), 500);
}

function restartToInitialPage() {
  if (!confirm('确定要重新选择年级吗？\n\n这将清除所有对话记录和成就进度，但你可以重新开启未来鹅的陪伴~ 🦢')) return;

  localStorage.removeItem('future_goose_context');
  localStorage.removeItem('future_goose_history');
  localStorage.removeItem('future_goose_jobs');

  userContext = { grade:'', major:'', city:'', concerns:[],
    chatCount:0, jobViewedCount:0, achievements:[], diagnosed:false };
  conversationHistory = [];
  jobViewsSet = new Set();

  const modal = document.getElementById('grade-modal');
  if (modal) { modal.style.display = 'flex'; modal.style.animation = 'modalIn 0.6s ease-out forwards'; }

  const msgs = document.getElementById('messages-container');
  if (msgs) msgs.innerHTML = '';

  updateProfileCard();
  updateSidebarUser();
  updateAchievementsUI();
  switchPage('chat');

  setTimeout(() => addAIMessage('欢迎回来！🦢\n\n我是你的offer学姐「未来鹅」，请重新选择你的年级，我会为你提供个性化的校招陪跑建议~ 😊'), 800);
}

// ==================== 档案卡更新 ====================
function updateProfileCard() {
  const gradeEl = document.getElementById('pc-grade');
  const infoEl = document.getElementById('pc-info');
  const progressBar = document.getElementById('pc-bar');
  const progressText = document.getElementById('pc-progress-text');
  const tbAch = document.getElementById('tb-ach-count');
  const stChats = document.getElementById('st-chats');
  const stJobs = document.getElementById('st-jobs');
  const stAch = document.getElementById('st-ach');

  if (gradeEl) gradeEl.textContent = userContext.grade ? userContext.grade + ' · 未来鹅陪跑中' : '未选择年级';
  if (infoEl) infoEl.textContent = userContext.grade ? '对话' + userContext.chatCount + '次 · 浏览' + jobViewsSet.size + '个岗位' : '请先选择你的年级';
  if (stChats) stChats.textContent = userContext.chatCount;
  if (stJobs) stJobs.textContent = jobViewsSet.size;
  if (stAch) stAch.textContent = userContext.achievements.length;

  const total = ACHIEVEMENTS.length;
  const done = userContext.achievements.length;
  const pct = Math.round((done / total) * 100);
  if (progressBar) progressBar.style.width = pct + '%';
  if (progressText) progressText.textContent = '完成 ' + done + '/' + total + ' 成就（' + pct + '%）';
  if (tbAch) tbAch.textContent = done;

  const navBadge = document.getElementById('sb-job-badge');
  if (navBadge) navBadge.textContent = jobViewsSet.size;
}

function updateSidebarUser() {
  const name = document.getElementById('sb-user-name');
  const grade = document.getElementById('sb-user-grade');
  if (name) name.textContent = userContext.grade ? '未来鹅陪跑中' : '未选择';
  if (grade) grade.textContent = userContext.grade || '请选择年级';
}

// ==================== 岗位卡片 ====================
function renderJobCards() {
  const container = document.getElementById('job-cards');
  if (!container || typeof TENCENT_JOBS === 'undefined') return;
  container.innerHTML = '';
  TENCENT_JOBS.forEach((job, i) => {
    const card = document.createElement('div');
    card.className = 'job-card';
    card.innerHTML = '<span class="jc-icon">' + job.icon + '</span><div class="jc-title">' + job.name + '</div><div class="jc-cat">' + job.category + '</div><div class="jc-salary">' + job.salary + '</div>';
    card.onclick = () => openJobDetail(i);
    container.appendChild(card);
  });
}

function renderJobsGrid() {
  const container = document.getElementById('jobs-grid');
  if (!container || typeof TENCENT_JOBS === 'undefined') return;
  if (container.children.length > 0) return;
  container.innerHTML = '';
  TENCENT_JOBS.forEach((job, i) => {
    const card = document.createElement('div');
    card.className = 'gcard';
    card.style.cursor = 'pointer';
    card.style.marginBottom = '0';
    card.innerHTML = '<div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;"><span style="font-size:30px;">' + job.icon + '</span><div><div style="font-size:15px;font-weight:700;">' + job.name + '</div><div style="font-size:11.5px;color:var(--text-secondary);">' + job.category + '</div></div></div><p style="font-size:12.5px;color:var(--text-secondary);line-height:1.7;margin-bottom:8px;">' + job.desc + '</p><div style="font-size:11.5px;color:var(--secondary);font-weight:600;">💰 ' + job.salary + '</div>';
    card.onclick = () => openJobDetail(i);
    container.appendChild(card);
  });
}

function openJobDetail(index) {
  if (typeof TENCENT_JOBS === 'undefined') return;
  const job = TENCENT_JOBS[index];
  if (!job) return;

  document.getElementById('jd-icon').textContent = job.icon;
  document.getElementById('jd-title').textContent = job.name;
  document.getElementById('jd-cat').textContent = job.category;
  document.getElementById('jd-desc').textContent = job.desc;
  document.getElementById('jd-salary').textContent = job.salary;

  const reqEl = document.getElementById('jd-req');
  if (reqEl) reqEl.innerHTML = job.requirements.map(r => '<span class="jd-tag">' + r + '</span>').join('');

  const growthEl = document.getElementById('jd-growth');
  if (growthEl) growthEl.innerHTML = job.growth.map((g, i) => '<span>' + g + '</span>' + (i < job.growth.length - 1 ? '<span class="arrow">→</span>' : '')).join('');

  document.getElementById('jd-overlay').classList.add('show');

  jobViewsSet.add(job.name);
  userContext.jobViewedCount = jobViewsSet.size;
  saveUserContext();
  updateProfileCard();

  if (jobViewsSet.size >= 5) unlockAchievement('job_explored');
  if (jobViewsSet.size >= TENCENT_JOBS.length) unlockAchievement('all_job_viewed');
}

function closeJobDetail() {
  document.getElementById('jd-overlay').classList.remove('show');
}

// ==================== 快捷操作 ====================
function renderQuickActions() {
  const container = document.getElementById('quick-actions');
  if (!container) return;
  const actions = [
    { label:'📱 产品经理', action:() => { const i=document.getElementById('user-input'); if(i)i.value='产品经理是做什么的？'; sendMessage(); switchPage('chat'); } },
    { label:'📝 内容运营', action:() => { const i=document.getElementById('user-input'); if(i)i.value='内容运营需要什么能力？'; sendMessage(); switchPage('chat'); } },
    { label:'🏢 鹅厂文化', action:() => { switchPage('culture'); renderCultureContent(); unlockAchievement('culture_learned'); } },
    { label:'🗺️ 成长路径', action:() => { switchPage('growth'); showGrowthPath(); unlockAchievement('path_viewed'); } },
    { label:'📋 简历诊断', action:() => startResumeDiagnosis() },
    { label:'💬 自由提问', action:() => { const i=document.getElementById('user-input'); if(i)i.focus(); } }
  ];
  container.innerHTML = '';
  actions.forEach(a => {
    const btn = document.createElement('button');
    btn.className = 'quick-chip';
    btn.innerHTML = a.label;
    btn.onclick = a.action;
    container.appendChild(btn);
  });
}

// ==================== 成长路径 ====================
function showGrowthPath() {
  const container = document.getElementById('timeline-content');
  const subTitle = document.getElementById('growth-sub');
  if (!container) return;

  if (!userContext.grade) {
    container.innerHTML = '<p style="color:var(--text-secondary);padding:18px 0;">请先在页面中选择你的年级，我会为你生成专属成长路径~ 🦢</p>';
    return;
  }

  if (subTitle) subTitle.textContent = userContext.grade + ' · 专属校招准备时间线';

  const paths = {
    '大一': [
      { text:'<strong>现在</strong>：探索兴趣，加入相关社团/实验室', status:'active' },
      { text:'大一下学期：尝试产品/运营/技术入门课程', status:'' },
      { text:'大二：确定方向，开始做项目/实习', status:'' },
      { text:'大三：暑期实习申请（腾讯实习生招聘）', status:'' },
      { text:'大四：正式校招，拿下offer！', status:'' }
    ],
    '大二': [
      { text:'大一：探索兴趣（已过去）', status:'completed' },
      { text:'<strong>现在</strong>：确定方向，做1-2个实战项目', status:'active' },
      { text:'大二暑假：尝试小企业实习积累经验', status:'' },
      { text:'大三：申请腾讯暑期实习', status:'' },
      { text:'大四：正式校招', status:'' }
    ],
    '大三': [
      { text:'大一~大二：基础积累（已过去）', status:'completed' },
      { text:'大三上：准备简历，关注腾讯校招动态', status:'completed' },
      { text:'<strong>现在</strong>：申请暑期实习，是拿到return offer的最佳时机！', status:'active' },
      { text:'大四上：正式校招提前批', status:'' },
      { text:'大四下：收获offer，准备入职', status:'' }
    ],
    '大四': [
      { text:'前期准备（已过去）', status:'completed' },
      { text:'暑期实习（已完成/进行中）', status:'completed' },
      { text:'<strong>现在</strong>：正式校招提前批+秋招，冲刺！', status:'active' },
      { text:'10-11月：面试+offer谈判', status:'' },
      { text:'毕业季：准备入职腾讯！', status:'' }
    ],
    '研究生': [
      { text:'本科阶段（已过去）', status:'completed' },
      { text:'研究生前期：深耕专业方向', status:'completed' },
      { text:'<strong>现在</strong>：关注腾讯校招，准备简历+项目经历', status:'active' },
      { text:'秋招/春招：冲刺offer', status:'' },
      { text:'入职腾讯，开启职业生涯', status:'' }
    ]
  };

  const timeline = paths[userContext.grade] || paths['大一'];
  container.innerHTML = '';
  timeline.forEach((item) => {
    const div = document.createElement('div');
    div.className = 'tl-item' + (item.status==='active'?' active':'') + (item.status==='completed'?' done':'');
    div.innerHTML = '<div class="tl-content">' + item.text + '</div>';
    container.appendChild(div);
  });

  unlockAchievement('path_viewed');
}

// ==================== 鹅厂文化 ====================
function renderCultureContent() {
  const container = document.getElementById('culture-content');
  if (!container) return;
  if (container.innerHTML) return;
  container.innerHTML = '<div style="margin-bottom:18px;"><div style="font-size:14.5px;font-weight:700;color:#FF8FA8;margin-bottom:9px;">💡 腾讯核心价值观</div><div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:14px;"><span class="quick-chip primary">正直</span><span class="quick-chip primary">进取</span><span class="quick-chip primary">合作</span><span class="quick-chip primary">创新</span></div></div><div style="margin-bottom:18px;"><div style="font-size:14.5px;font-weight:700;color:#FF8FA8;margin-bottom:9px;">🏢 工作氛围</div><p>腾讯倡导<strong>「瑞雪文化」</strong>——平等、开放、务实。没有森严的等级，穿着随意，称呼同事直接叫名字。</p></div><div style="margin-bottom:18px;"><div style="font-size:14.5px;font-weight:700;color:#FF8FA8;margin-bottom:9px;">📚 培养体系</div><p>新人入职后有<strong>「导师制」</strong>一对一带教，以及<strong>「腾讯学院」</strong>提供的丰富课程资源。</p></div><button class="quick-chip primary" style="width:100%;justify-content:center;display:flex;" onclick="switchPage(\'chat\');setTimeout(()=>{document.getElementById(\'user-input\').value=\'我想了解更多关于腾讯文化的内容\';sendMessage();},300);">💬 和未来鹅聊聊腾讯文化</button>';
}

// ==================== 档案详情 ====================
function renderProfileDetail() {
  const container = document.getElementById('profile-detail');
  if (!container) return;
  if (container.innerHTML) return;

  const doneList = userContext.achievements.map(id => {
    const a = ACHIEVEMENTS.find(x => x.id === id);
    return a ? '✅ ' + a.icon + ' ' + a.name : '';
  }).filter(Boolean);

  container.innerHTML = '<div style="margin-bottom:18px;"><div style="font-size:14.5px;font-weight:700;color:#FF8FA8;margin-bottom:11px;">📊 基本信息</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:9px;"><div class="gcard" style="margin-bottom:0;padding:14px;"><div style="font-size:11.5px;color:var(--text-secondary);">年级</div><div style="font-size:15px;font-weight:700;">' + (userContext.grade||'未选择') + '</div></div><div class="gcard" style="margin-bottom:0;padding:14px;"><div style="font-size:11.5px;color:var(--text-secondary);">对话次数</div><div style="font-size:15px;font-weight:700;">' + userContext.chatCount + '</div></div><div class="gcard" style="margin-bottom:0;padding:14px;"><div style="font-size:11.5px;color:var(--text-secondary);">浏览岗位</div><div style="font-size:15px;font-weight:700;">' + jobViewsSet.size + '</div></div><div class="gcard" style="margin-bottom:0;padding:14px;"><div style="font-size:11.5px;color:var(--text-secondary);">成就解锁</div><div style="font-size:15px;font-weight:700;">' + userContext.achievements.length + '/' + ACHIEVEMENTS.length + '</div></div></div></div><div><div style="font-size:14.5px;font-weight:700;color:#FF8FA8;margin-bottom:11px;">🏆 已解锁成就</div>' + (doneList.length ? doneList.map(d=>'<div style="padding:7px 0;border-bottom:1px solid rgba(255,255,255,0.04);">' + d + '</div>').join('') : '<p style="color:var(--text-tertiary);">还没有解锁任何成就，快去和未来鹅互动吧~ 🦢</p>') + '</div>';
}

// ==================== 成就系统 ====================
function unlockAchievement(id) {
  if (userContext.achievements.includes(id)) return;
  userContext.achievements.push(id);
  saveUserContext();
  updateProfileCard();
  updateAchievementsUI();
  showAchievementToast(id);
}

function showAchievementToast(id) {
  const ach = ACHIEVEMENTS.find(a => a.id === id);
  if (!ach) return;
  const toast = document.getElementById('ach-toast');
  if (!toast) return;
  document.getElementById('toast-icon').textContent = ach.icon;
  document.getElementById('toast-name').textContent = '成就解锁：' + ach.name;
  document.getElementById('toast-desc').textContent = ach.desc;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
}

function updateAchievementsUI() {
  const list = document.getElementById('ach-list');
  if (!list) return;
  list.innerHTML = '';
  ACHIEVEMENTS.forEach(a => {
    const unlocked = userContext.achievements.includes(a.id);
    const div = document.createElement('div');
    div.className = 'ach-item' + (unlocked ? ' ok' : ' lk');
    div.innerHTML = '<div class="ai-icon">' + (unlocked ? a.icon : '🔒') + '</div><div><div class="ai-name">' + a.name + '</div><div class="ai-desc">' + a.desc + '</div></div>';
    list.appendChild(div);
  });
}

function toggleAchPanel() {
  const panel = document.getElementById('ach-panel');
  if (!panel) return;
  panel.classList.toggle('show');
  if (panel.classList.contains('show')) updateAchievementsUI();
}

// ==================== AI对话 ====================
function addAIMessage(text) {
  const container = document.getElementById('messages-container');
  if (!container) return;
  const msg = document.createElement('div');
  msg.className = 'msg-row ai';
  msg.innerHTML = '<div class="msg-av">🦢</div><div><div class="msg-bubble">' + formatMarkdown(text) + '</div><div class="msg-time">' + getCurrentTime() + '</div></div>';
  container.appendChild(msg);
  container.scrollTop = container.scrollHeight;
}

function addUserMessage(text) {
  const container = document.getElementById('messages-container');
  if (!container) return;
  const msg = document.createElement('div');
  msg.className = 'msg-row user';
  msg.innerHTML = '<div class="msg-av">😊</div><div><div class="msg-bubble">' + escapeHtml(text) + '</div><div class="msg-time">' + getCurrentTime() + '</div></div>';
  container.appendChild(msg);
  container.scrollTop = container.scrollHeight;
}

function showTyping() {
  const container = document.getElementById('messages-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'typing';
  el.id = 'typing-indicator';
  el.innerHTML = '<span></span><span></span><span></span>';
  container.appendChild(el);
  container.scrollTop = container.scrollHeight;
}

function hideTyping() {
  const el = document.getElementById('typing-indicator');
  if (el) el.remove();
}

async function sendMessage() {
  const input = document.getElementById('user-input');
  if (!input) return;
  const text = input.value.trim();
  if (!text || isWaitingForAI) return;

  input.value = '';
  input.style.height = 'auto';
  addUserMessage(text);

  userContext.chatCount++;
  saveUserContext();
  updateProfileCard();

  if (userContext.chatCount === 1) unlockAchievement('first_chat');
  if (userContext.chatCount >= 10) unlockAchievement('chat_10');

  showTyping();

  setTimeout(() => {
    hideTyping();
    const reply = getDemoReply(text);
    addAIMessage(reply);
  }, 800 + Math.random() * 800);
}

function getDemoReply(text) {
  const lower = text.toLowerCase();
  if (lower.indexOf('产品经理') >= 0) return '产品经理是腾讯非常核心的岗位之一！📱\n\n主要负责：\n• 用户需求调研与痛点分析\n• 产品功能规划与原型设计\n• 协调设计、开发、运营团队推动落地\n\n适合喜欢「从0到1创造东西」的同学。要准备的话，建议多做几个产品分析报告哦~ 💪';
  if (lower.indexOf('简历') >= 0) return '好的，我来帮你做简历诊断！📝\n\n请告诉我：\n1️⃣ 你的专业是什么？\n2️⃣ 有没有相关实习/项目经历？\n3️⃣ 你想申请什么方向的岗位？\n\n我会根据你的背景给出针对性的优化建议~ ✨';
  if (lower.indexOf('薪资') >= 0 || lower.indexOf('工资') >= 0) return '腾讯校招薪资在行业内非常有竞争力！💰\n\n技术类：24-55W/年（算法最高）\n产品类：20-40W/年\n设计类：20-38W/年\n运营类：18-35W/年\n\n此外还有股票、年终奖、住房补贴等福利哦~ 🎁';
  return '这个问题很有意思！🦢\n\n关于「' + text.slice(0,20) + (text.length>20?'...':'') + '」，我来帮你分析一下：\n\n腾讯校招非常看重「软实力」和「实习经历」。建议趁还在校，多积累相关项目经验，同时关注腾讯校招公众号获取最新动态！\n\n还有其他想了解的吗？😊';
}

function getWelcomeMessage(grade) {
  const msgs = {
    '大一': '欢迎大一萌新！🌱\n\n你还有充足的时间探索兴趣，我建议你：\n1️⃣ 多尝试不同方向的课程和社团\n2️⃣ 关注腾讯各大产品，培养「产品感」\n3️⃣ 大一下可以尝试产品/运营体验营\n\n有什么想了解的，随时问我哦~ 😊',
    '大二': '欢迎大二探索者！🌿\n\n现在是关键的方向确定期：\n1️⃣ 确定你是偏技术还是偏产品/运营\n2️⃣ 做1-2个能写进简历的项目\n3️⃣ 关注明年暑期的日常实习机会\n\n需要我帮你规划吗？🗺️',
    '大三': '欢迎大三同学！🌳\n\n这是申请实习的黄金时期！！\n1️⃣ 马上准备简历（我可以帮你诊断）\n2️⃣ 关注腾讯「暑期实习生」招聘\n3️⃣ 刷题+准备面试，我可以帮你模拟~\n\n冲刺吧，return offer在向你招手！🚀',
    '大四': '欢迎大四同学！🎓\n\n正式校招季，我们一起冲刺：\n1️⃣ 关注腾讯校招提前批（通常6-7月）\n2️⃣ 准备好简历+项目经历\n3️⃣ 面试加油，我在背后支持你！\n\n你一定可以的！💪',
    '研究生': '欢迎研究生同学！🎓\n\n你的专业深度是最大优势：\n1️⃣ 将研究成果与岗位需求对标\n2️⃣ 关注腾讯「博士/硕士专场」\n3️⃣ 提前联系意向部门，增加匹配度\n\n有任何问题随时问我~ 🦢'
  };
  return msgs[grade] || msgs['大一'];
}

function getWelcomeBackMessage() {
  return '欢迎回来！🦢\n\n你之前选择了「' + userContext.grade + '」，我继续为你提供个性化的校招陪跑建议~\n\n有什么想聊的吗？😊';
}

function startResumeDiagnosis() {
  unlockAchievement('resume_diagnosed');
  userContext.diagnosed = true;
  saveUserContext();
  addAIMessage('好的，我来帮你做简历诊断！📝\n\n请依次告诉我：\n1️⃣ 你的专业是什么？\n2️⃣ 有哪些实习/项目经历？\n3️⃣ 你想申请什么岗位？\n\n我会给出针对性的优化建议~ ✨');
}

// ==================== 其他交互 ====================
function voiceDemo() {
  addAIMessage('🎤 语音输入功能演示中...\n\n（实际接入时可使用腾讯云语音识别API实现真实语音输入）');
}

function gooseEasterEgg() {
  const count = (window.__easterCount = (window.__easterCount || 0) + 1);
  if (count >= 5) {
    window.__easterCount = 0;
    addAIMessage('🦢 彩蛋解锁！\n\n来学几句鹅厂黑话：\n• 「瑞雪」= 腾讯礼仪文化\n• 「活水」= 内部转岗机制\n• 「伯乐」= 内部推荐\n• 「毕业生」= 校招新员工\n\n学会这些，入职后秒变老员工！😂');
  }
}

async function checkAIMode() {
  const dot = document.getElementById('ai-mode-dot');
  const label = document.getElementById('ai-mode-label');
  const text = document.getElementById('ai-mode-text');
  if (dot) { dot.className = 'ai-mode-dot demo'; }
  if (label) label.textContent = '演示模式';
  if (text) text.textContent = '演示模式（前端演示）';
}

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', async () => {
  loadUserContext();
  renderJobCards();
  renderQuickActions();
  updateProfileCard();
  updateSidebarUser();
  await checkAIMode();

  const input = document.getElementById('user-input');
  if (input) {
    input.addEventListener('input', () => {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 120) + 'px';
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
    });
  }

  if (userContext.grade) {
    const modal = document.getElementById('grade-modal');
    if (modal) modal.style.display = 'none';
    setTimeout(() => addAIMessage(getWelcomeBackMessage()), 500);
  }

  // 添加 modalOut 动画
  if (!document.querySelector('#modal-out-style')) {
    const s = document.createElement('style');
    s.id = 'modal-out-style';
    s.textContent = '@keyframes modalOut{from{opacity:1;}to{opacity:0;pointer-events:none;}}';
    document.head.appendChild(s);
  }
});

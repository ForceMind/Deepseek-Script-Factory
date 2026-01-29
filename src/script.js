(function() {
    // Prevent duplicate injection
    if (document.getElementById('sf-panel')) {
        document.getElementById('sf-panel').remove();
    }

    // --- Core Configuration ---
    const CONFIG = {
        selectors: {
            textarea: 'textarea',
            buttons: 'button, div[role="button"]',
            markdown: '.ds-markdown, .markdown-body',
            // DeepThink Toggle Class
            toggle: '.ds-toggle-button',
            // Send Button Fingerprint (from user's HTML)
            sendIconFingerprint: '8.3125' 
        },
        exclusions: ['深度思考', 'Thinking', '联网搜索', 'Search', 'DeepThink', 'New Chat'],
        
        // --- Prompts Configuration ---
        prompts: {
            system: '你是一个专业编剧。接下来请根据我提供的大纲进行分场创作。每一场戏请包含：【场次】、【场景】、【人物】、【对白】和【动作描写】。请确保格式标准。如果你明白了，请回复：“准备就绪”。'
        }
    };

    // --- State Management ---
    const State = {
        running: false,
        outline: '',
        scenes: [],
        step: 'IDLE' 
    };

    // --- Utilities ---
    const Utils = {
        log: (msg) => {
            console.log(`[ScriptFactory] ${msg}`);
            const el = document.getElementById('sf-status-text');
            if (el) el.innerText = msg;
        },

        delay: (ms) => new Promise(resolve => setTimeout(resolve, ms)),

        // React Input Hack
        setReactInput: (el, value) => {
            if (!el) return false;
            const lastValue = el.value;
            el.focus();
            el.value = value;
            const tracker = el._valueTracker;
            if (tracker) tracker.setValue(lastValue);
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
        },

        isBtnDisabled: (btn) => {
            return btn.disabled || btn.getAttribute('aria-disabled') === 'true' || btn.classList.contains('ds-icon-button--disabled');
        },

        // New feature: Control DeepThink
        setDeepThink: async (enable) => {
            const toggles = Array.from(document.querySelectorAll(CONFIG.selectors.toggle));
            // Find the button containing "深度思考"
            const dtBtn = toggles.find(btn => btn.innerText.includes('深度思考') || btn.innerText.includes('DeepThink'));
            
            if (!dtBtn) {
                Utils.log('⚠️ 未找到深度思考按钮，跳过');
                return;
            }

            // Check current state (ds-toggle-button--selected indicates ON)
            const isActive = dtBtn.classList.contains('ds-toggle-button--selected');
            
            if (enable && !isActive) {
                Utils.log('🧠 正在开启深度思考...');
                dtBtn.click();
                await Utils.delay(500);
            } else if (!enable && isActive) {
                Utils.log('🧠 正在关闭深度思考...');
                dtBtn.click();
                await Utils.delay(500);
            } else {
                Utils.log(`ℹ️ 深度思考已保持${enable ? '开启' : '关闭'}`);
            }
        },

        detectButtons: () => {
            const textarea = document.querySelector(CONFIG.selectors.textarea);
            if (!textarea) return { sendBtn: null, stopBtn: null };

            let sendBtn = null;
            let stopBtn = null;

            // Strategy 1: Look for buttons in the common "Send" slot (last element of input footer)
            // Strategy 2: Scan all buttons but Exclude Sidebars
            
            // Collect all potential buttons in the lower half of screen (approx)
            // or just all buttons to be safe, but filter heavily
            const allBtns = Array.from(document.querySelectorAll('button, div[role="button"]'));
            
            // Strict Fingerprints
            const SIDEBAR_PATH = 'M17.2027'; // Known sidebar icon
            const SEND_PATH_PART = CONFIG.selectors.sendIconFingerprint;

            for (const btn of allBtns) {
                // Must be visible
                if (!btn.offsetParent) continue;
                
                const html = btn.innerHTML || '';
                const text = (btn.innerText || '').trim();
                const aria = (btn.getAttribute('aria-label') || '').toLowerCase();

                // 1. Absolute Exclusion: Sidebar
                if (html.includes(SIDEBAR_PATH)) continue;
                
                // 2. Exclusion: Top bar items / DeepThink toggles
                if (html.includes('M12 2C6.48 2 2 6.48') || // Profile/Help?
                    text.includes('DeepThink') || text.includes('搜索') || 
                    aria.includes('toggle') || btn.classList.contains('ds-toggle-button')) {
                    continue;
                }

                // 3. Identification
                // STOP Button: "Stop", square icon
                const isStopText = text === 'stop' || text === '停止' || aria.includes('stop');
                const isStopIcon = html.includes('<rect') && html.includes('width="10"'); // Typical stop square
                
                if (isStopText || (isStopIcon && !html.includes(SEND_PATH_PART))) {
                    // Prioritize Stop button if multiple found? usually only one active.
                    stopBtn = btn;
                }
                
                // SEND Button: "Send", arrow icon (checking fingerprint)
                const isSendIcon = html.includes(SEND_PATH_PART);
                const isSendText = text === 'send' || text === '发送';

                if (isSendIcon || (isSendText && !isStopText)) {
                    // It's a Strong Candidate for Send
                    // Ensure it's not the sidebar by checking hierarchy?
                    // Send button is usually near textarea.
                    if (textarea.closest('div').contains(btn) || 
                        (btn.compareDocumentPosition(textarea) & Node.DOCUMENT_POSITION_PRECEDING)) {
                        // Textarea is before Button (or contains it? no)
                        // Button is AFTER textarea in DOM order -> Good indicator
                         sendBtn = btn;
                    }
                }
            }

            // Fallback: If we have a Stop button, we are definitely Busy -> sendBtn is irrelevant (or hidden)
            // If we don't have Stop, we look for Send.
            
            return { sendBtn, stopBtn };
        }
    };

    // --- Business Logic ---
    const Actions = {
        sendMessage: async (text) => {
            Utils.log('📤 准备发送...');
            const textarea = document.querySelector(CONFIG.selectors.textarea);
            if (!textarea) return false;

            // 1. Sync DeepThink State
            const useDeepThink = document.getElementById('sf-chk-deepthink').checked;
            await Utils.setDeepThink(useDeepThink);

            // 2. Input
            Utils.setReactInput(textarea, text);
            await Utils.delay(800);

            // 3. Click Send
            let { sendBtn } = Utils.detectButtons();
            
            if (sendBtn && !Utils.isBtnDisabled(sendBtn)) {
                sendBtn.click();
            } else {
                // Fallback: Enter
                textarea.dispatchEvent(new KeyboardEvent('keydown', { 
                    key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true 
                }));
            }

            // 4. Validate
            await Utils.delay(1000);
            if (textarea.value.length > 5 && State.running) {
                Utils.log('⚠️ 点击无效，重试...');
                const retry = Utils.detectButtons();
                if (retry.sendBtn) retry.sendBtn.click();
            }

            return true;
        },

        wait: async () => {
            Utils.log('⏳ 等待响应...');
            
            // Wait for Busy (Stop button appears OR Send becomes disabled)
            let busyDetected = false;
            for (let i = 0; i < 20; i++) { // 10s wait for DeepThink to start
                if (!State.running) return;
                
                const { stopBtn, sendBtn } = Utils.detectButtons();
                if (stopBtn || (sendBtn && Utils.isBtnDisabled(sendBtn))) {
                    busyDetected = true;
                    Utils.log('🚀 生成中...');
                    break;
                }
                await Utils.delay(500);
            }

            // Wait for Done
            let idleCount = 0;
            while (State.running) {
                await Utils.delay(1000);

                // Auto-Confirm "Continue"
                const continueBtn = Array.from(document.querySelectorAll('button'))
                    .find(el => el.innerText.includes('继续生成'));
                if (continueBtn) {
                    continueBtn.click();
                    idleCount = 0;
                    continue;
                }

                const { sendBtn, stopBtn } = Utils.detectButtons();
                
                // Done condition: Stop represents "Busy", Send represents "UI Ready"
                // FIX: Do not check !isBtnDisabled(sendBtn). 
                // When input is empty (after sending), Send IS disabled, but that means Idle.
                if (stopBtn) {
                    // Still generating
                    idleCount = 0;
                    Utils.log('📝 输出中...');
                } else if (sendBtn) {
                    // Send button is visible (active or disabled) -> Idle
                    idleCount++;
                    Utils.log(`✅ 判定完成 ${idleCount}/3`);
                    if (idleCount >= 3) break;
                } else {
                    // Neither Stop nor Send? Weird state, reset
                     idleCount = 0;
                }
            }
        },

        capture: () => {
            const msgs = document.querySelectorAll(CONFIG.selectors.markdown);
            if (!msgs.length) return;
            const text = msgs[msgs.length - 1].innerText;
            if (State.scenes[State.scenes.length - 1] !== text) {
                State.scenes.push(text);
                Utils.log(`📄 已捕获 (${text.length} chars)`);
            }
        },

        download: () => {
            if (!State.scenes.length) return alert('空的内容');
            const blob = new Blob([State.scenes.join('\n\n==========\n\n')], { type: 'text/plain' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `剧本_${new Date().toISOString().slice(0,10)}.txt`;
            a.click();
        }
    };

    // --- Main Flow ---
    async function startFlow() {
        State.outline = document.getElementById('sf-input-outline').value.trim();
        if (!State.outline) return alert('请输入大纲');

        State.running = true;
        const btnStart = document.getElementById('sf-btn-start');
        btnStart.disabled = true;
        btnStart.style.opacity = '0.5';

        try {
            Utils.log('🤖 启动...');
            // 使用配置中的 System Prompt
            await Actions.sendMessage(CONFIG.prompts.system);
            
            await Actions.wait();
            if (!State.running) return;

            await Actions.sendMessage(`故事大纲：\n${State.outline}\n\n请规划总场次，并直接开始写【第1场】。`);
            await Actions.wait();
            
            let max = 50;
            while (State.running && max-- > 0) {
                Actions.capture();
                const last = State.scenes[State.scenes.length - 1] || '';
                if (last.includes('剧本已完成') || last.includes('全剧终')) {
                    Utils.log('🎉 完成');
                    break;
                }
                Utils.log('🔄 下一场...');
                await Actions.sendMessage('继续写下一场。如果全部剧本已经完成，请回复“剧本已完成”。');
                await Actions.wait();
            }

        } catch (e) {
            Utils.log(`❌ 异常: ${e.message}`);
            console.error(e);
        } finally {
            State.running = false;
            btnStart.disabled = false;
            btnStart.style.opacity = '1';
            Utils.log('🏁 停止');
        }
    }

    // --- UI Init ---
    function initUI() {
        // Style
        const panel = document.createElement('div');
        panel.id = 'sf-panel';
        panel.style.cssText = `
            position: fixed; top: 20px; right: 20px; width: 320px;
            background: #1e1e1e; color: #fff; border-radius: 12px;
            box-shadow: 0 8px 30px rgba(0,0,0,0.5); z-index: 999999;
            font-family: system-ui; border: 1px solid #333;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            overflow: hidden;
            display: flex;
            flex-direction: column;
        `;

        // CSS for minimized state
        const style = document.createElement('style');
        style.innerHTML = `
            #sf-panel.minimized { height: 48px !important; width: 140px !important; }
            #sf-panel .sf-content { transition: opacity 0.2s; opacity: 1; }
            #sf-panel.minimized .sf-content { opacity: 0; pointer-events: none; }
            #sf-panel .sf-header { 
                padding: 15px; 
                display: flex; 
                justify-content: space-between; 
                align-items: center; 
                cursor: pointer; 
                background: #252526; 
                border-bottom: 1px solid #333;
                height: 48px;
                box-sizing: border-box;
            }
            #sf-panel.minimized .sf-header { border-bottom: none; }
            #sf-btn-mini:hover, #sf-btn-close:hover { color: #fff !important; }
        `;
        document.head.appendChild(style);

        panel.innerHTML = `
            <div class="sf-header" title="双击标题栏也可以折叠">
                <h3 style="margin:0; font-size:16px; color:#4d96ff; font-weight:600;">🎬 剧本工场</h3>
                <div style="display:flex; gap:8px;">
                    <button id="sf-btn-mini" style="background:none; border:none; color:#999; cursor:pointer; font-size:16px; line-height:1;">−</button>
                    <button id="sf-btn-close" style="background:none; border:none; color:#999; cursor:pointer; font-size:16px; line-height:1;">✕</button>
                </div>
            </div>
            
            <div class="sf-content" style="padding: 15px;">
                <textarea id="sf-input-outline" placeholder="在此粘贴故事大纲..." style="
                    width:100%; height:100px; background:#2d2d2d; color:#eee; 
                    border:1px solid #444; border-radius:6px; padding:10px; 
                    margin-bottom:12px; resize:vertical; box-sizing: border-box; font-family:inherit;
                "></textarea>

                <div style="margin-bottom:15px;">
                    <label style="display:flex; align-items:center; gap:8px; cursor:pointer; user-select:none;">
                        <input type="checkbox" id="sf-chk-deepthink" checked style="accent-color:#4d96ff; width:16px; height:16px;">
                        <span style="font-size:13px; color:#ccc;">开启深度思考 (DeepThink)</span>
                    </label>
                </div>

                <div style="display:flex; gap:10px; margin-bottom:12px;">
                    <button id="sf-btn-start" style="flex:1; padding:10px; background:#238636; border-radius:6px; border:none; color:white; font-weight:bold; cursor:pointer;">▶ 开始</button>
                    <button id="sf-btn-stop" style="flex:1; padding:10px; background:#da3633; border-radius:6px; border:none; color:white; font-weight:bold; cursor:pointer;">⏹ 停止</button>
                </div>
                
                <button id="sf-btn-export" style="width:100%; padding:8px; background:#1f6feb; border-radius:6px; border:none; color:white; cursor:pointer; margin-bottom:12px; font-weight:500;">📥 导出剧本</button>

                <div id="sf-status-text" style="font-size:12px; color:#888; background:#111; padding:8px; border-radius:4px; text-align:center;">就绪</div>
            </div>
        `;

        document.body.appendChild(panel);
        
        // Logic
        const header = panel.querySelector('.sf-header');
        const btnMini = document.getElementById('sf-btn-mini');
        
        function toggleMini(e) {
            if(e) e.stopPropagation();
            const isMini = panel.classList.toggle('minimized');
            btnMini.innerHTML = isMini ? '□' : '&minus;';
        }

        header.addEventListener('dblclick', toggleMini);
        btnMini.addEventListener('click', toggleMini);

        // Listeners
        document.getElementById('sf-btn-start').onclick = startFlow;
        document.getElementById('sf-btn-stop').onclick = () => { State.running = false; Utils.log('⛔ 用户停止'); };
        document.getElementById('sf-btn-export').onclick = Actions.download;
        document.getElementById('sf-btn-close').onclick = (e) => { e.stopPropagation(); panel.remove(); };
        
        Utils.log('UI Loaded - Ready');
    }

    initUI();
})();


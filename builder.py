import urllib.parse
import os

def build():
    # Define paths
    src_dir = 'src'
    dist_dir = 'dist'
    
    script_path = os.path.join(src_dir, 'script.js')
    output_path = os.path.join(dist_dir, 'index.html')

    # Ensure dist directory exists
    if not os.path.exists(dist_dir):
        os.makedirs(dist_dir)

    # 1. Read the source script
    if not os.path.exists(script_path):
        # Fallback for flat structure during migration
        if os.path.exists('script.js'):
            script_path = 'script.js'
        else:
            print(f"Error: {script_path} not found")
            return

    with open(script_path, 'r', encoding='utf-8') as f:
        script_content = f.read()

    # 2. Simple minification (strip comments and excess whitespace is tricky in python without a lib, 
    #    so we will rely on the fact that the code is well-formed and just URL encode it.
    #    Modern browsers handle large bookmarklets well.)
    
    # However, for 'javascript:' protocol, we usually want to at least strip // comments 
    # because newlines might break things if not careful, 
    # but URL encoding preserves newlines as %0A which is fine in specific contexts, 
    # but usually it's safer to have a one-liner.
    
    # A safer approach for this quick fix is to wrapping it in an IIFE closure is already done in the code via `(function(){...})();`
    # We will just URL quote the whole thing.
    
    bookmarklet_code = "javascript:" + urllib.parse.quote(script_content)

    # 3. Generate HTML
    html_template = """
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Deepseek 剧本工场 - 安装页</title>
    <style>
        :root {
            --bg-color: #f7f9fb;
            --card-bg: #ffffff;
            --text-main: #2c3e50;
            --text-sub: #7f8c8d;
            --accent: #2da44e;
            --accent-hover: #218838;
            --border: #e9ecef;
            --step-bg: #edf2f7;
            --step-text: #4a5568;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            background-color: var(--bg-color);
            color: var(--text-main);
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            padding: 20px;
        }
        .container {
            max-width: 540px;
            width: 100%;
            text-align: center;
        }
        h1 {
            font-size: 26px;
            font-weight: 700;
            margin: 0 0 8px 0;
            color: #24292e;
        }
        .subtitle {
            color: var(--text-sub);
            margin-bottom: 32px;
            font-size: 15px;
        }
        .card {
            background: var(--card-bg);
            border-radius: 16px;
            padding: 40px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.06);
            border: 1px solid white;
        }
        .bookmarklet-wrapper {
            background: #f8fafc;
            border-radius: 12px;
            padding: 30px;
            border: 2px dashed #cbd5e0;
            margin-bottom: 30px;
            transition: border-color 0.2s;
        }
        .bookmarklet-wrapper:hover {
            border-color: var(--accent);
        }
        .bookmarklet-btn {
            background: var(--accent);
            color: white;
            text-decoration: none;
            padding: 14px 32px;
            border-radius: 8px;
            font-weight: 600;
            display: inline-flex;
            align-items: center;
            gap: 10px;
            font-size: 16px;
            /* 锯齿/邮票效果：主要靠虚线边框实现 */
            border: 2px dashed rgba(255, 255, 255, 0.7);
            box-shadow: 0 4px 6px rgba(45, 164, 78, 0.2);
            cursor: grab;
            transition: all 0.2s cubic-bezier(0.165, 0.84, 0.44, 1);
        }
        .bookmarklet-btn:hover {
            background: var(--accent-hover);
            border-color: rgba(255, 255, 255, 1);
            transform: translateY(-2px);
            box-shadow: 0 8px 15px rgba(45, 164, 78, 0.3);
        }
        .drag-hint {
            display: block;
            margin-top: 16px;
            font-size: 13px;
            color: var(--text-sub);
        }
        .instructions {
            text-align: left;
            margin-top: 10px;
        }
        .step {
            display: flex;
            gap: 16px;
            margin-bottom: 20px;
            font-size: 14px;
            line-height: 1.6;
            color: var(--text-main);
            align-items: flex-start;
        }
        .step-num {
            background: var(--step-bg);
            color: var(--step-text);
            width: 24px;
            height: 24px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
            font-weight: bold;
            flex-shrink: 0;
            margin-top: 1px;
        }
        a.link { color: #0969da; text-decoration: none; font-weight: 500;}
        a.link:hover { text-decoration: underline; }
    </style>
</head>
<body>

<div class="container">
    <div style="font-size: 40px; margin-bottom: 20px;">🎬</div>
    <h1>Deepseek 剧本工场</h1>
    <div class="subtitle">专为编剧打造的 AI 辅助工具，自动分场、一键导出。</div>

    <div class="card">
        <div class="bookmarklet-wrapper">
            <a href="{code}" class="bookmarklet-btn" onclick="return false;">
                <span>🎬 剧本工厂</span>
            </a>
            <span class="drag-hint">请将绿色按钮拖拽至书签栏</span>
        </div>

        <div class="instructions">
            <div class="step">
                <span class="step-num">1</span>
                <span>确保浏览器的 <strong>书签栏</strong> 是显示的 <br><span style="color:#a0aec0; font-size:12px">快捷键: Ctrl+Shift+B (Windows) / Cmd+Shift+B (Mac)</span></span>
            </div>
            <div class="step">
                <span class="step-num">2</span>
                <span>把上方的 <strong style="color:var(--accent)">绿色按钮</strong> 拖拽并松手放置在书签栏中。</span>
            </div>
            <div class="step">
                <span class="step-num">3</span>
                <span>前往 <a href="https://chat.deepseek.com/" target="_blank" class="link">Deepseek 官网</a>，登录后点击书签栏的书签即可唤醒。</span>
            </div>
        </div>
    </div>
</div>

</body>
</html>
    """

    final_html = html_template.replace("{code}", bookmarklet_code)

    with open(output_path, 'w', encoding='utf-8') as f:
        f.write(final_html)
    
    print(f"Build successful! {output_path} updated.")

if __name__ == "__main__":
    build()

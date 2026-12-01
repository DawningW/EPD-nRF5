function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export class MemoManager {
  constructor({ canvas, ctx, paintManager, cropManager, sendImage, addLog }) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.paintManager = paintManager;
    this.cropManager = cropManager;
    this.sendImage = sendImage;
    this.addLog = addLog;
    this.active = false;
  }

  init() {
    this.cacheElements();
    this.bindEvents();
    this.loadSavedMemo();
    this.updateCharCount();
  }

  cacheElements() {
    this.fontSize = document.getElementById('memofontsize');
    this.font = document.getElementById('memofont');
    this.template = document.getElementById('memotemplate');
    this.theme = document.getElementById('memotheme');
    this.title = document.getElementById('memotitle');
    this.titleposition = document.getElementById('titleposition');
    this.textarea = document.getElementById('memotext');
    this.charcount = document.getElementById('charcount');
    this.clearButton = document.getElementById('clearmemobutton');
    this.previewButton = document.getElementById('previewmemobutton');
    this.sendButton = document.getElementById('sendmemobutton');
    this.preview = document.getElementById('memo-preview');
    this.previewContent = document.getElementById('memo-preview-content');
  }

  bindEvents() {
    this.textarea.addEventListener('input', () => this.updateCharCount());
    this.template.addEventListener('change', () => this.applyTemplate());
    this.theme.addEventListener('change', () => this.previewMemo());
    this.clearButton.addEventListener('click', () => this.clearMemo());
    this.previewButton.addEventListener('click', () => this.previewMemo());
    this.sendButton.addEventListener('click', () => this.sendMemo());

    document.querySelectorAll('[data-memo-format]').forEach((button) => {
      button.addEventListener('click', () => this.applyFormat(button.dataset.memoFormat));
    });
  }

  isActive() {
    return this.active;
  }

  deactivate() {
    this.active = false;
  }

  hasContent() {
    return Boolean(this.textarea.value || this.title.value);
  }

  handleCanvasSizeChange(force = false) {
    if ((force || this.active) && this.hasContent()) {
      this.renderToCanvas();
    }
  }

  updateCharCount() {
    const memotext = this.textarea.value;
    const charcount = memotext.length;
    this.charcount.textContent = `${charcount}/1024`;

    if (charcount > 1024) {
      this.charcount.classList.add('warning');
    } else {
      this.charcount.classList.remove('warning');
    }
  }

  applyFormat(format) {
    const textarea = this.textarea;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    let replacement = '';

    switch (format) {
      case 'bold':
        replacement = `**${selectedText}**`;
        break;
      case 'italic':
        replacement = `*${selectedText}*`;
        break;
      case 'underline':
        replacement = `_${selectedText}_`;
        break;
      case 'red':
        replacement = `{${selectedText}}`;
        break;
      case 'bullet':
        if (selectedText.includes('\n')) {
          replacement = selectedText.split('\n').map(line => `• ${line}`).join('\n');
        } else {
          replacement = `• ${selectedText}`;
        }
        break;
      case 'number':
        if (selectedText.includes('\n')) {
          replacement = selectedText.split('\n').map((line, i) => `${i + 1}. ${line}`).join('\n');
        } else {
          replacement = `1. ${selectedText}`;
        }
        break;
      case 'checkbox':
        if (selectedText.includes('\n')) {
          replacement = selectedText.split('\n').map(line => `[ ] ${line}`).join('\n');
        } else {
          replacement = `[ ] ${selectedText}`;
        }
        break;
      case 'redcheckbox':
        if (selectedText.includes('\n')) {
          replacement = selectedText.split('\n').map(line => `[r] ${line}`).join('\n');
        } else {
          replacement = `[r] ${selectedText}`;
        }
        break;
      case 'today': {
        const today = new Date();
        replacement = today.toLocaleDateString();
        break;
      }
      case 'line':
        replacement = '\n---\n';
        break;
      default:
        break;
    }

    textarea.value =
      textarea.value.substring(0, start) +
      replacement +
      textarea.value.substring(end);

    textarea.selectionStart = start + replacement.length;
    textarea.selectionEnd = start + replacement.length;
    textarea.focus();
    this.updateCharCount();
  }

  applyTemplate() {
    const template = this.template.value;
    const memotext = this.textarea;
    const memotitle = this.title;
    const memotheme = this.theme;

    if (!template) return;

    if ((memotext.value || memotitle.value) && !confirm('将覆盖当前内容，是否继续？')) {
      this.template.value = '';
      return;
    }

    const today = new Date().toLocaleDateString();
    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    const weekday = weekdays[new Date().getDay()];

    switch (template) {
      case 'todo':
        memotitle.value = '今日待办';
        memotext.value = `[ ] 1. \n[ ] 2. \n[ ] 3. \n[ ] 4. \n[ ] 5. \n\n日期：${today}`;
        break;
      case 'notes':
        memotitle.value = '会议笔记';
        memotext.value = `日期：${today}\n\n主题：\n\n要点：\n• \n• \n• \n\n后续行动：\n• `;
        break;
      case 'shopping':
        memotitle.value = '购物清单';
        memotext.value = '[ ] 1. \n[ ] 2. \n[ ] 3. \n[ ] 4. \n[ ] 5. \n\n备注：';
        break;
      case 'xiaohongshu':
        memotheme.value = 'xiaohongshu';
        memotitle.value = '✨ 今日记录 ✨';
        memotext.value =
          '---\n\n' +
          `{📅 ${today} ${weekday}}\n\n` +
          '• 今日心情\n\n' +
          '[r] 记录美好生活瞬间\n\n' +
          '• 今日计划\n\n' +
          '[ ] 早起晨练\n' +
          '[ ] 阅读30分钟\n' +
          '[ ] 准时吃饭\n\n' +
          '• 今日感悟\n\n' +
          '{心情不好的时候喝杯奶茶会好很多～}\n\n' +
          '---\n\n' +
          '**关键词**：#生活记录 #每日计划 #心情日记';
        break;
      default:
        break;
    }

    this.template.value = '';
    this.updateCharCount();
    this.previewMemo();
  }

  clearMemo() {
    if (confirm('确定要清空备忘录内容吗？')) {
      this.textarea.value = '';
      this.updateCharCount();
    }
  }

  previewMemo() {
    const memotext = this.textarea.value;
    const memotitle = this.title.value;
    const previewDiv = this.preview;
    const previewContent = this.previewContent;
    const theme = this.theme.value;

    if (!memotext && !memotitle) {
      alert('请先输入备忘录内容或标题');
      return;
    }

    let processedText = escapeHtml(memotext);
    if (theme === 'xiaohongshu') {
      processedText = processedText.replace(/#(\S+)/g, '<span class="xiaohongshu-tag">#$1</span>');
    }

    let htmlContent = processedText
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/_(.*?)_/g, '<u>$1</u>')
      .replace(/\{(.*?)\}/g, '<span style="color: red;">$1</span>')
      .replace(/\[ \] (.*?)(?:\n|$)/g, theme === 'xiaohongshu' ?
        '<div><input type="checkbox" class="xiaohongshu-checkbox" disabled> <span>$1</span></div>' :
        '<div><input type="checkbox" disabled> $1</div>')
      .replace(/\[x\] (.*?)(?:\n|$)/g, theme === 'xiaohongshu' ?
        '<div><input type="checkbox" class="xiaohongshu-checkbox" checked disabled> <span>$1</span></div>' :
        '<div><input type="checkbox" checked disabled> $1</div>')
      .replace(/\[r\] (.*?)(?:\n|$)/g, '<div><input type="checkbox" disabled style="accent-color: red;"> <span style="color: red;">$1</span></div>')
      .replace(/^• (.*?)(?:\n|$)/gm, theme === 'xiaohongshu' ?
        '<li><span class="xiaohongshu-bullet">•</span> $1</li>' :
        '<li>$1</li>')
      .replace(/^(\d+)\. (.*?)(?:\n|$)/gm, theme === 'xiaohongshu' ?
        '<li><span style="color: red;">$1.</span> $2</li>' :
        '<li>$1. $2</li>')
      .replace(/---/g, theme === 'xiaohongshu' ?
        '<hr class="xiaohongshu-hr">' :
        '<hr>')
      .replace(/\n/g, '<br>');

    htmlContent = htmlContent.replace(/<li>.*?<\/li>/g, match => {
      if (match.includes('•')) {
        return `<ul>${match}</ul>`;
      } else if (/\d+\./.test(match)) {
        return `<ol>${match}</ol>`;
      }
      return match;
    });

    let themeClass = '';
    let titleClass = '';

    switch (theme) {
      case 'xiaohongshu':
        themeClass = 'xiaohongshu-theme';
        titleClass = 'xiaohongshu-title';
        break;
      case 'elegant':
        themeClass = 'elegant-theme';
        titleClass = 'elegant-title';
        break;
      case 'highlight':
        themeClass = 'highlight-theme';
        titleClass = 'highlight-title';
        break;
      default:
        break;
    }

    let finalHtml = `<div class="${themeClass}">`;

    if (memotitle) {
      finalHtml += `<h3 class="${titleClass}">${escapeHtml(memotitle)}</h3>`;
    }

    finalHtml += htmlContent;

    if (theme === 'xiaohongshu') {
      finalHtml += '<div style="text-align: center; margin-top: 15px; color: #ff2442; font-size: 0.9em;">✨ 记录生活 ✨</div>';
    }

    finalHtml += '</div>';

    previewContent.innerHTML = finalHtml;
    previewDiv.style.display = 'block';

    const fontSize = parseInt(this.fontSize.value);
    if (!this.renderToCanvas(memotext, fontSize)) return;
    this.addLog('备忘录已预览并渲染到画布！');
  }

  async sendMemo() {
    const memotext = this.textarea.value.trim();
    if (!memotext) {
      this.addLog('备忘录内容不能为空');
      return;
    }

    const fontSize = parseInt(this.fontSize.value);
    const memotitle = this.title.value;
    const titleposition = this.titleposition.value;
    const memofont = this.font.value;

    this.saveMemo(memotext, fontSize, memotitle, titleposition, memofont);
    if (!this.renderToCanvas(memotext, fontSize)) return;
    await this.sendImage();
  }

  saveMemo(memotext, fontSize, memotitle, titleposition, memofont) {
    try {
      localStorage.setItem('memotext', memotext);
      localStorage.setItem('memofontsize', fontSize.toString());
      localStorage.setItem('memotitle', memotitle);
      localStorage.setItem('titleposition', titleposition);
      localStorage.setItem('memofont', memofont);
    } catch (error) {
      console.error(error);
      this.addLog('无法保存备忘录到浏览器存储，但仍可继续发送。');
    }
  }

  loadSavedMemo() {
    try {
      const savedText = localStorage.getItem('memotext');
      const savedFontSize = localStorage.getItem('memofontsize');
      const savedTitle = localStorage.getItem('memotitle');
      const savedTitlePosition = localStorage.getItem('titleposition');
      const savedFont = localStorage.getItem('memofont');

      if (savedText) {
        this.textarea.value = savedText;
        this.updateCharCount();
      }
      if (savedFontSize) this.fontSize.value = savedFontSize;
      if (savedTitle) this.title.value = savedTitle;
      if (savedTitlePosition) this.titleposition.value = savedTitlePosition;
      if (savedFont) this.font.value = savedFont;
    } catch (error) {
      console.error(error);
    }
  }

  renderToCanvas(text = this.textarea.value, fontSize = parseInt(this.fontSize.value)) {
    if (this.cropManager.isCropMode()) {
      alert('请先完成图片裁剪！备忘录预览已取消。');
      return false;
    }

    this.paintManager.setActiveTool(null, '');
    this.paintManager.clearElements();
    this.paintManager.clearHistory();

    this.ctx.save();
    this.renderMemoToCanvas(text, fontSize);
    this.ctx.restore();

    this.paintManager.saveToHistory();
    this.active = true;
    return true;
  }

  renderMemoToCanvas(text, fontSize) {
    const canvas = this.canvas;
    const ctx = this.ctx;
    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;

    const fontSizeFactor = Math.min(canvasWidth / 400, canvasHeight / 300);
    const adjustedFontSize = Math.max(12, Math.round(fontSize * fontSizeFactor));
    const marginFactor = Math.min(canvasWidth / 400, canvasHeight / 300);
    let margin = Math.max(10, Math.round(20 * marginFactor));

    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    ctx.fillStyle = 'black';
    const fontFamily = this.font.value;
    ctx.font = `${adjustedFontSize}px ${fontFamily}`;
    ctx.textBaseline = 'top';

    const lineHeight = adjustedFontSize * 1.2;
    const theme = this.theme.value;

    if (theme === 'xiaohongshu') {
      ctx.strokeStyle = 'red';
      ctx.lineWidth = Math.max(2, Math.round(3 * marginFactor));
      ctx.strokeRect(margin / 2, margin / 2, canvasWidth - margin, canvasHeight - margin);

      ctx.font = `${adjustedFontSize * 0.8}px ${fontFamily}`;
      ctx.fillStyle = 'red';
      ctx.textAlign = 'center';
      ctx.fillText('✨ 记录生活 ✨', canvasWidth / 2, canvasHeight - margin - adjustedFontSize);
      ctx.textAlign = 'start';

      const cornerSize = Math.max(4, Math.round(8 * marginFactor));
      ctx.fillRect(margin / 2 - cornerSize / 2, margin / 2 - cornerSize / 2, cornerSize, cornerSize);
      ctx.fillRect(canvasWidth - margin / 2 - cornerSize / 2, margin / 2 - cornerSize / 2, cornerSize, cornerSize);
      ctx.fillRect(margin / 2 - cornerSize / 2, canvasHeight - margin / 2 - cornerSize / 2, cornerSize, cornerSize);
      ctx.fillRect(canvasWidth - margin / 2 - cornerSize / 2, canvasHeight - margin / 2 - cornerSize / 2, cornerSize, cornerSize);
    } else if (theme === 'elegant') {
      ctx.strokeStyle = 'black';
      ctx.lineWidth = 1;
      ctx.strokeRect(margin, margin, canvasWidth - margin * 2, canvasHeight - margin * 2);

      const cornerSize = Math.max(5, Math.round(10 * marginFactor));
      ctx.beginPath();
      ctx.moveTo(margin - cornerSize / 2, margin);
      ctx.lineTo(margin + cornerSize, margin);
      ctx.moveTo(margin, margin - cornerSize / 2);
      ctx.lineTo(margin, margin + cornerSize);
      ctx.moveTo(canvasWidth - margin + cornerSize / 2, margin);
      ctx.lineTo(canvasWidth - margin - cornerSize, margin);
      ctx.moveTo(canvasWidth - margin, margin - cornerSize / 2);
      ctx.lineTo(canvasWidth - margin, margin + cornerSize);
      ctx.moveTo(margin - cornerSize / 2, canvasHeight - margin);
      ctx.lineTo(margin + cornerSize, canvasHeight - margin);
      ctx.moveTo(margin, canvasHeight - margin + cornerSize / 2);
      ctx.lineTo(margin, canvasHeight - margin - cornerSize);
      ctx.moveTo(canvasWidth - margin + cornerSize / 2, canvasHeight - margin);
      ctx.lineTo(canvasWidth - margin - cornerSize, canvasHeight - margin);
      ctx.moveTo(canvasWidth - margin, canvasHeight - margin + cornerSize / 2);
      ctx.lineTo(canvasWidth - margin, canvasHeight - margin - cornerSize);
      ctx.stroke();
    } else if (theme === 'highlight') {
      ctx.fillStyle = 'red';
      const sidebarWidth = Math.max(3, Math.round(5 * marginFactor));
      ctx.fillRect(margin, margin, sidebarWidth, canvasHeight - margin * 2);
      margin += Math.max(8, Math.round(15 * marginFactor));
    }

    let y = margin;

    const title = this.title.value;
    if (title) {
      const titleposition = this.titleposition.value;
      const titleFontSize = adjustedFontSize * 1.5;

      if (theme === 'xiaohongshu') {
        ctx.font = `bold ${titleFontSize}px ${fontFamily}`;
        ctx.fillStyle = 'red';
      } else {
        ctx.font = `bold ${titleFontSize}px ${fontFamily}`;
        ctx.fillStyle = 'black';
      }

      const titleWidth = ctx.measureText(title).width;
      let titleX = margin;

      switch (titleposition) {
        case 'top':
          titleX = (canvasWidth - titleWidth) / 2;
          break;
        case 'top-right':
          titleX = canvasWidth - margin - titleWidth;
          break;
        case 'top-left':
        default:
          titleX = margin;
          break;
      }

      if (theme === 'xiaohongshu') {
        const star = '✨';
        const starWidth = ctx.measureText(star).width;
        if (titleposition === 'top') {
          ctx.fillText(star, titleX - starWidth - 10, y);
          ctx.fillText(star, titleX + titleWidth + 10, y);
        }
      }

      ctx.fillText(title, titleX, y);

      if (theme === 'xiaohongshu') {
        ctx.strokeStyle = 'red';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(margin, y + titleFontSize + 5);
        ctx.lineTo(canvasWidth - margin, y + titleFontSize + 5);
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(margin, y + titleFontSize + 5);
        ctx.lineTo(canvasWidth - margin, y + titleFontSize + 5);
        ctx.stroke();
      }

      y += titleFontSize + 15;
    }

    ctx.font = `${adjustedFontSize}px ${fontFamily}`;
    ctx.fillStyle = 'black';
    ctx.strokeStyle = 'black';

    const lines = text.split('\n');
    const normalFont = `${adjustedFontSize}px ${fontFamily}`;
    const boldFont = `bold ${adjustedFontSize}px ${fontFamily}`;
    const italicFont = `italic ${adjustedFontSize}px ${fontFamily}`;
    const boldItalicFont = `bold italic ${adjustedFontSize}px ${fontFamily}`;

    const remainingHeight = canvasHeight - y - margin;
    const totalLines = lines.length;
    const adjustedLineHeight = remainingHeight / totalLines < lineHeight ?
      Math.max(adjustedFontSize * 1.0, remainingHeight / totalLines * 0.95) :
      lineHeight;

    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];
      let x = margin;

      if (line.trim() === '---') {
        ctx.strokeStyle = theme === 'xiaohongshu' ? 'red' : 'black';
        ctx.lineWidth = theme === 'xiaohongshu' ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(margin, y + adjustedLineHeight / 2);
        ctx.lineTo(canvasWidth - margin, y + adjustedLineHeight / 2);
        ctx.stroke();
        y += adjustedLineHeight;
        continue;
      }

      if (line.startsWith('• ')) {
        ctx.font = normalFont;
        ctx.fillStyle = theme === 'xiaohongshu' ? 'red' : 'black';
        ctx.fillText('•', x, y);
        ctx.fillStyle = 'black';
        x += adjustedFontSize;
        line = line.substring(2);
      } else if (/^\d+\./.test(line)) {
        const match = line.match(/^(\d+)\./);
        if (match) {
          ctx.font = normalFont;
          if (theme === 'xiaohongshu') ctx.fillStyle = 'red';
          ctx.fillText(match[0], x, y);
          ctx.fillStyle = 'black';
          x += ctx.measureText(match[0]).width + 5;
          line = line.substring(match[0].length + 1);
        }
      } else if (line.startsWith('[ ] ') || line.startsWith('[x] ')) {
        ctx.strokeStyle = theme === 'xiaohongshu' ? 'red' : 'black';
        ctx.lineWidth = 1;
        const boxSize = adjustedFontSize * 0.8;
        ctx.strokeRect(x, y + (adjustedLineHeight - boxSize) / 2, boxSize, boxSize);

        if (line.startsWith('[x] ')) {
          ctx.beginPath();
          ctx.moveTo(x + boxSize * 0.2, y + adjustedLineHeight / 2);
          ctx.lineTo(x + boxSize * 0.4, y + adjustedLineHeight / 2 + boxSize * 0.2);
          ctx.lineTo(x + boxSize * 0.8, y + adjustedLineHeight / 2 - boxSize * 0.3);
          ctx.stroke();
        }

        x += boxSize + 5;
        line = line.substring(4);
      } else if (line.startsWith('[r] ')) {
        ctx.strokeStyle = 'red';
        ctx.lineWidth = 1;
        const boxSize = adjustedFontSize * 0.8;
        ctx.strokeRect(x, y + (adjustedLineHeight - boxSize) / 2, boxSize, boxSize);
        x += boxSize + 5;
        line = line.substring(4);
        ctx.fillStyle = 'red';
      }

      const tagRegex = /#(\S+)/g;
      let tagMatch;
      let lastIndex = 0;
      let segments = [];

      while ((tagMatch = tagRegex.exec(line)) !== null) {
        if (tagMatch.index > lastIndex) {
          segments.push({
            text: line.substring(lastIndex, tagMatch.index),
            format: 'normal'
          });
        }
        segments.push({
          text: tagMatch[0],
          format: 'tag'
        });
        lastIndex = tagMatch.index + tagMatch[0].length;
      }

      if (lastIndex < line.length) {
        segments.push({
          text: line.substring(lastIndex),
          format: 'normal'
        });
      }

      if (segments.length === 0) {
        let currentIndex = 0;
        const regex = /(\*\*(.*?)\*\*)|(\*(.*?)\*)|(_(.+?)_)|(\{(.+?)\})/g;
        let match;

        while ((match = regex.exec(line)) !== null) {
          if (match.index > currentIndex) {
            segments.push({
              text: line.substring(currentIndex, match.index),
              format: 'normal'
            });
          }

          if (match[1]) {
            segments.push({ text: match[2], format: 'bold' });
          } else if (match[3]) {
            segments.push({ text: match[4], format: 'italic' });
          } else if (match[5]) {
            segments.push({ text: match[6], format: 'underline' });
          } else if (match[7]) {
            segments.push({ text: match[8], format: 'red' });
          }

          currentIndex = match.index + match[0].length;
        }

        if (currentIndex < line.length) {
          segments.push({
            text: line.substring(currentIndex),
            format: 'normal'
          });
        }
      }

      if (segments.length === 0) {
        segments.push({ text: line, format: 'normal' });
      }

      for (const segment of segments) {
        switch (segment.format) {
          case 'bold':
            ctx.font = boldFont;
            break;
          case 'italic':
            ctx.font = italicFont;
            break;
          case 'underline':
            ctx.font = normalFont;
            break;
          case 'red':
            ctx.font = normalFont;
            ctx.fillStyle = 'red';
            break;
          case 'tag':
            if (theme === 'xiaohongshu') {
              ctx.font = normalFont;
              ctx.fillStyle = 'red';
              const tagWidth = ctx.measureText(segment.text).width;
              const tagHeight = adjustedFontSize * 0.8;
              const tagY = y + (adjustedLineHeight - tagHeight) / 2;
              ctx.strokeStyle = 'red';
              ctx.lineWidth = 1;
              ctx.strokeRect(x, tagY, tagWidth + 6, tagHeight);
              ctx.fillStyle = 'red';
              x += 3;
            } else {
              ctx.font = normalFont;
            }
            break;
          default:
            ctx.font = normalFont;
            break;
        }

        const textWidth = ctx.measureText(segment.text).width;

        if (x + textWidth > canvasWidth - margin) {
          y += adjustedLineHeight;
          x = margin;
        }

        ctx.fillText(segment.text, x, y);

        if (segment.format === 'underline') {
          const metrics = ctx.measureText(segment.text);
          const underlineY = y + adjustedFontSize - adjustedFontSize / 8;
          ctx.beginPath();
          ctx.moveTo(x, underlineY);
          ctx.lineTo(x + metrics.width, underlineY);
          ctx.stroke();
        }

        if (segment.format === 'tag' && theme === 'xiaohongshu') {
          x += textWidth + 6;
        } else {
          x += textWidth;
        }

        if (segment.format === 'red') {
          ctx.fillStyle = 'black';
        }
      }

      if (lines[i].startsWith('[r] ')) {
        ctx.fillStyle = 'black';
      }

      y += adjustedLineHeight;

      if (y > canvasHeight - margin && i < lines.length - 1) {
        this.addLog('警告：文本太长，部分内容可能无法显示');
        ctx.fillStyle = 'red';
        ctx.textAlign = 'center';
        ctx.fillText('••• 内容过多，部分省略 •••', canvasWidth / 2, canvasHeight - margin / 2);
        ctx.textAlign = 'start';
        ctx.fillStyle = 'black';
        return;
      }
    }
  }
}

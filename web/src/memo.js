const sans = '"Noto Sans SC", "Microsoft YaHei", "PingFang SC", sans-serif';
const handwriting = 'STKaiti, KaiTi, "Kaiti SC", "Songti SC", serif';

function today(period) {
  const date = new Date();
  const weekday = '周' + '日一二三四五六'[date.getDay()];
  return period ? weekday + period : `${date.getMonth() + 1} 月 ${date.getDate()} 日  ${weekday}`;
}

const templates = {
  todo: {
    title: '今日待办',
    text: '[x] 09:00 整理昨晚的测试记录\n[x] 10:30 和小林确认外壳尺寸\n[ ] 11:30 寄出两台墨水屏样机\n[ ] 15:00 去花店取向日葵\n[ ] 16:30 取{生日蛋糕}和蜡烛\n[ ] 19:00 陪家人吃晚饭',
  },
  notes: {
    title: '会议笔记',
    text: '**主题**：\n**要点**：\n• \n• \n---\n**后续行动**\n[ ] \n[ ] ',
  },
  shopping: {
    title: '周末采购',
    text: '{菜市场} | {超市}\n[ ] 番茄  4 个 | [ ] 鸡蛋  1 盒\n[ ] 里脊肉  1 斤 | [ ] 鲜牛奶  2 瓶\n[ ] 土豆  3 个 | [ ] 抽纸  1 提\n[ ] 小葱  1 把 | [ ] 洗洁精  1 瓶\n\n出门记得带上购物袋。',
  },
  message: {
    title: '给小满的留言',
    period: '早上',
    text: '早餐在蒸锅里，热一下再吃。\n钥匙放在玄关的木盘里，\n蓝色雨伞挂在门后。\n\n{晚上七点}，我在地铁站 B 口\n等你，一起去吃火锅！',
  },
};

const shortExample = '[x] 整理会议笔记\n[ ] 取{生日蛋糕}\n[ ] 买一束鲜花';

export class MemoManager {
  constructor({ canvas, ctx, paintManager, cropManager, sendImage, addLog }) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.paintManager = paintManager;
    this.cropManager = cropManager;
    this.sendImage = sendImage;
    this.addLog = addLog;
    this.applied = null;
  }

  init() {
    this.fontSize = document.getElementById('memofontsize');
    this.font = document.getElementById('memofont');
    this.template = document.getElementById('memotemplate');
    this.themes = document.querySelectorAll('#memotheme input');
    this.title = document.getElementById('memotitle');
    this.date = document.getElementById('memodate');
    this.titleposition = document.getElementById('titleposition');
    this.textarea = document.getElementById('memotext');
    this.charcount = document.getElementById('charcount');
    this.preview = document.getElementById('memo-preview-content');
    this.status = document.getElementById('memo-status');
    const previewFields = [this.fontSize, this.font, this.title, this.date, this.titleposition, this.textarea];
    this.fields = [...previewFields, this.template];
    this.loadSavedMemo();

    for (const radio of this.themes) {
      renderMemo(radio.nextElementSibling, {
        theme: radio.value, title: templates.todo.title, fontSize: 40, text: shortExample,
      });
    }
    for (const field of [...previewFields, ...this.themes]) {
      field.addEventListener('input', () => this.updatePreview());
    }
    this.template.addEventListener('change', () => this.applyTemplate());
    document.getElementById('clearmemobutton').addEventListener('click', () => this.clearMemo());
    document.getElementById('previewmemobutton').addEventListener('click', () => this.renderToCanvas());
    document.getElementById('sendmemobutton').addEventListener('click', () => this.sendMemo());
    document.querySelectorAll('[data-memo-format]').forEach((button) => {
      button.addEventListener('click', () => this.applyFormat(button.dataset.memoFormat));
    });
    this.handleCanvasSizeChange();
  }

  isActive() {
    return Boolean(this.applied);
  }

  deactivate() {
    this.applied = null;
  }

  hasContent() {
    return Boolean(this.textarea.value.trim() || this.title.value.trim());
  }

  handleCanvasSizeChange() {
    this.preview.width = this.canvas.width;
    this.preview.height = this.canvas.height;
    if (this.applied) {
      this.paintManager.clearHistory();
      this.paintManager.clearElements();
      if (renderMemo(this.preview, this.applied)) {
        this.ctx.drawImage(this.preview, 0, 0);
      } else {
        this.ctx.fillStyle = 'white';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.addLog('已应用的备忘录超出新画布，请调整内容后重新应用');
      }
      this.paintManager.saveToHistory();
    }
    this.updatePreview();
  }

  applyFormat(format) {
    const textarea = this.textarea;
    let start = textarea.selectionStart;
    let end = textarea.selectionEnd;
    const styles = { bold: '**', italic: '*', underline: '_', red: '{' };
    const markers = { bullet: '•', checkbox: '[ ]', checked: '[x]', redcheckbox: '[r]' };
    const wrap = styles[format];
    if (markers[format] || format === 'number') {
      const before = textarea.value.slice(0, start);
      const line = before.lastIndexOf('\n') + 1;
      const column = before.lastIndexOf(' | ');
      start = column < line ? line : column + 3;
      if (end > start && textarea.value[end - 1] === '\n') end--;
      const next = textarea.value.slice(end).search(/\n| \| /);
      end = next < 0 ? textarea.value.length : end + next;
    }
    const selectedText = textarea.value.slice(start, end);
    let replacement;
    if (format === 'today') {
      replacement = new Date().toLocaleDateString();
    } else if (format === 'line') {
      replacement = '\n---\n';
    } else {
      replacement = selectedText.split('\n').map((line, i) => {
        if (wrap) return wrap + line + (format === 'red' ? '}' : wrap);
        const marker = format === 'number' ? `${i + 1}.` : markers[format];
        return marker + ' ' + line.replace(/^(?:\[[ xXr]\]|•|\d+\.)(?:\s+|$)/, '');
      }).join('\n');
    }
    textarea.setRangeText(replacement, start, end, 'end');
    if (wrap && !selectedText) textarea.setSelectionRange(start + wrap.length, start + wrap.length);
    textarea.focus();
    this.updatePreview();
  }

  applyTemplate() {
    const current = templates[this.draft.template];
    const edited = current
      ? this.title.value !== current.title || this.textarea.value !== current.text || this.date.value !== today(current.period)
      : this.hasContent() || this.date.value.trim();
    if (edited && !confirm('将覆盖当前内容，是否继续？')) {
      this.template.value = this.draft.template;
      return;
    }

    const template = templates[this.template.value];
    this.title.value = template.title;
    this.textarea.value = template.text;
    this.date.value = today(template.period);
    this.updatePreview();
  }

  clearMemo() {
    if (!confirm('确定要清空备忘录内容吗？')) return;
    this.template.value = '';
    this.textarea.value = '';
    this.title.value = '';
    this.date.value = '';
    this.deactivate();
    this.updatePreview();
    this.saveMemo();
  }

  updatePreview() {
    const count = this.textarea.value.length;
    this.charcount.textContent = `${count}/1024`;
    this.charcount.classList.toggle('warning', count > 1024);
    const sample = !this.hasContent() && !this.date.value.trim();
    const example = this.preview.width < 200 || this.preview.height < 160 ? shortExample : templates.todo.text;
    this.draft = {
      template: this.template.value,
      theme: document.querySelector('#memotheme input:checked').value,
      title: sample ? templates.todo.title : this.title.value,
      text: sample ? example : this.textarea.value,
      date: sample ? today() : this.date.value,
      font: this.font.value,
      fontSize: Number(this.fontSize.value),
      titlePosition: this.titleposition.value,
    };
    this.fits = renderMemo(this.preview, this.draft);
    this.status.classList.toggle('warning', !this.fits);
    this.status.textContent = this.fits ? (sample ? '示例预览' : '') : '内容超出屏幕，请精简后再发送';
  }

  renderToCanvas() {
    if (!this.hasContent()) {
      alert('请先输入备忘录内容或标题');
      return false;
    }
    if (this.cropManager.isCropMode()) {
      alert('请先完成图片裁剪！');
      return false;
    }
    if (!this.fits) {
      this.addLog(this.status.textContent);
      return false;
    }
    this.paintManager.setActiveTool(null, '');
    this.paintManager.clearElements();
    this.ctx.drawImage(this.preview, 0, 0);
    this.paintManager.saveToHistory();
    this.applied = this.draft;
    this.addLog('备忘录已应用到画布');
    return true;
  }

  async sendMemo() {
    if (!this.renderToCanvas()) return;
    this.saveMemo();
    await this.sendImage();
  }

  saveMemo() {
    try {
      for (const field of this.fields) localStorage.setItem(field.id, field.value);
      localStorage.setItem('memotheme', this.draft.theme);
    } catch (error) {
      console.error(error);
      this.addLog('无法保存备忘录到浏览器存储。');
    }
  }

  loadSavedMemo() {
    try {
      for (const field of this.fields) {
        const value = localStorage.getItem(field.id);
        if (value !== null) field.value = value;
      }
      const saved = localStorage.getItem('memotheme');
      for (const radio of this.themes) {
        if (radio.value === saved) radio.checked = true;
      }
    } catch (error) {
      console.error(error);
    }
  }
}

function parseLine(text, column) {
  if (text.trim() === '---') return { divider: true };

  const prefix = text.match(/^(\[[ xrX]\]|•|\d+\.)(?:\s+|$)/)?.[0] || '';
  const marker = prefix.trim().toLowerCase();
  const body = text.slice(prefix.length);
  const time = body.match(/^\d{1,2}:\d{2}(?=\s)/)?.[0];
  const content = time ? body.slice(time.length).trimStart() : body;
  const [label, amount] = column ? content.split(/\s{2,}(\d+(?:\.\d+)?\s*\S{0,3})\s*$/) : [content];
  const parts = label.split(/(\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_|\{[^}]+\}|#[^\s#]+)/g);
  const runs = [];
  for (const [i, part] of parts.entries()) {
    if (!part) continue;
    const tag = i % 2 ? part[0] : '';
    const bold = tag === '*' && part.startsWith('**');
    const trim = bold ? 2 : tag && tag !== '#' ? 1 : 0;
    runs.push({
      text: trim ? part.slice(trim, -trim) : part,
      bold,
      italic: tag === '*' && !bold,
      underline: tag === '_',
      highlight: tag === '{' || tag === '#' || marker === '[r]',
    });
  }
  return { marker, time, runs, amount };
}

function wrapText(ctx, text, width, offset = 0) {
  let line = { text: '', width: 0 };
  const lines = [line];
  for (const [token] of text.matchAll(/(?:[a-zA-Z0-9]+(?:[.:'-][a-zA-Z0-9]+)*|.)[，。？！、；：）】」”]*/gsu)) {
    const tokenWidth = ctx.measureText(token).width;
    for (const part of tokenWidth > width ? token : [token]) {
      const advance = part === token ? tokenWidth : ctx.measureText(part).width;
      if (offset + line.width + advance > width + .1) {
        line = { text: '', width: 0 };
        lines.push(line);
        offset = 0;
        if (part === ' ') continue;
      }
      line.text += part;
      line.width += advance;
    }
  }
  return lines;
}

function layoutHeader(ctx, options, page) {
  const { title, date = '', titlePosition } = options;
  const { margin, width, size, font, grid, hand } = page;
  const titleSize = Math.round(size * (grid ? 1.5 : hand ? 1.45 : 1.3));
  const dateSize = Math.max(11, Math.round(size * .77));
  const titleFont = `${grid ? 900 : 760} ${titleSize}px ${font}`;
  const dateFont = `500 ${dateSize}px ${font}`;
  const alignRight = titlePosition === 'top-right';
  const centered = titlePosition === 'top';
  const right = margin + width;
  const header = [];
  let top = margin;

  ctx.font = titleFont;
  const titleWidth = ctx.measureText(title).width;
  const titleLines = title ? wrapText(ctx, title, width) : [];
  for (const line of titleLines) {
    const x = centered ? margin + (width - line.width) / 2 : alignRight ? right - line.width : margin;
    header.push({ font: titleFont, text: line.text, x, y: top + titleSize * .36 });
    top += titleSize * 1.18;
  }

  if (date) {
    ctx.font = dateFont;
    const gap = size * .36;
    const space = (width - titleWidth) / (centered ? 2 : 1);
    const sameLine = title && ctx.measureText(date).width + gap <= space;
    for (const line of wrapText(ctx, date, width)) {
      const x = alignRight ? margin : right - line.width;
      const y = sameLine ? header[0].y : top + dateSize * .35;
      header.push({ font: dateFont, text: line.text, x, y });
      if (!sameLine) top += dateSize * 1.5;
    }
  }
  return { header, top: Math.round(top) };
}

function layout(ctx, options, lines, size, scale) {
  const { theme } = options;
  const grid = theme === 'xiaohongshu';
  const hand = theme === 'handwritten';
  const font = options.font || (hand ? handwriting : sans);
  const weight = hand ? 500 : grid ? 550 : 460;
  const margin = Math.round(21 * scale);
  const width = ctx.canvas.width - 2 * margin;
  const lineHeight = Math.round(size * 1.54);
  const page = { theme, grid, hand, font, size, margin, width };
  const { header, top } = layoutHeader(ctx, options, page);
  const rows = [];
  const rules = [top];
  let y = top;
  const gutter = Math.round(size * 1.1);

  for (const cells of lines) {
    if (y > ctx.canvas.height) break;
    const columnWidth = (width - gutter * (cells.length - 1)) / cells.length;
    let bottom = y;
    for (const [index, cell] of cells.entries()) {
      const left = margin + index * (columnWidth + gutter);
      const right = left + columnWidth;
      let center = y + lineHeight / 2;
      const row = { marker: cell.marker, time: cell.time, divider: cell.divider, left, right, center, pieces: [] };
      rows.push(row);
      if (cell.divider) {
        bottom = Math.max(bottom, center);
        row.center = y + lineHeight / 4;
        continue;
      }

      ctx.font = weight + ' ' + size + 'px ' + font;
      let start = left;
      if (cell.marker) {
        start += cell.marker.startsWith('[') ? size * 1.3 : ctx.measureText(cell.marker).width + size * .5;
      }
      if (cell.time) {
        row.timeX = start + (cell.marker ? size * .26 : 0);
        start += size * 3.65;
      }
      if (start + size * 2 > right && cell.runs.length) {
        center += lineHeight;
        start = left;
      }

      let x = start;
      for (const run of cell.runs) {
        const bold = run.bold || (run.highlight && !hand);
        const style = `${run.italic ? 'italic ' : ''}${bold ? 700 : weight} ${size}px ${font}`;
        ctx.font = style;
        const wrapped = wrapText(ctx, run.text, right - start, x - start);
        for (const [i, line] of wrapped.entries()) {
          if (i) {
            x = start;
            center += lineHeight;
          }
          if (line.text) row.pieces.push({ ...run, ...line, style, x, center });
          x += line.width;
        }
      }
      if (cell.amount) {
        const style = `${weight} ${size}px ${font}`;
        ctx.font = style;
        const amountWidth = Math.min(columnWidth, ctx.measureText(cell.amount).width);
        if (x + size * .3 + amountWidth > right) center += lineHeight;
        row.pieces.push({ style, text: cell.amount, x: right - amountWidth, center, width: amountWidth });
      }
      bottom = Math.max(bottom, center + lineHeight / 2);
    }
    if (hand && !cells[0].divider) {
      for (let rule = y + lineHeight; rule <= bottom; rule += lineHeight) rules.push(Math.round(rule));
    }
    y = bottom;
  }
  return { ...page, header, top, rows, rules, fits: y <= ctx.canvas.height - margin / 2 };
}

function drawMarker(ctx, row, page) {
  const { left, right, center, marker, time, timeX } = row;
  const { size, font, theme } = page;
  ctx.font = `600 ${size * .94}px ${font}`;
  ctx.fillStyle = 'black';
  if (time) ctx.fillText(time, timeX, center, Math.min(size * 3.2, right - timeX));
  if (!marker) return;
  if (!marker.startsWith('[')) {
    ctx.fillText(marker, left, center, right - left);
    return;
  }

  const checked = marker === '[x]';
  const circle = theme === 'simple';
  const side = Math.round(size * .81);
  const x = left + side / 2;
  ctx.beginPath();
  ctx.lineWidth = Math.max(1, size * .08);
  ctx.strokeStyle = marker === '[r]' ? 'red' : 'black';
  if (circle) {
    ctx.arc(x, center, side / 2, 0, Math.PI * 2);
  } else {
    ctx.roundRect(left, center - side / 2, side, side, side * .12);
  }
  ctx.fillStyle = checked && circle ? 'black' : 'white';
  ctx.fill();
  ctx.stroke();
  if (checked) {
    ctx.beginPath();
    ctx.lineWidth = Math.max(1, size * .12);
    ctx.strokeStyle = circle ? 'white' : 'red';
    ctx.moveTo(x - side * .3, center);
    ctx.lineTo(x - side * .06, center + side * .22);
    ctx.lineTo(x + side * (circle ? .3 : .62), center - side * (circle ? .21 : .6));
    ctx.stroke();
  }
}

function drawPiece(ctx, piece, page) {
  const { style, x, center, text, width, highlight, underline } = piece;
  const { theme, size, hand, grid } = page;
  ctx.font = style;
  ctx.fillStyle = highlight && theme === 'simple' ? 'red' : 'black';
  ctx.fillText(text, x, center, width);
  if (hand) {
    ctx.strokeStyle = 'black';
    ctx.lineWidth = size * .038;
    ctx.strokeText(text, x, center, width);
  }

  if (underline || (highlight && hand)) {
    const y = center + size * .56;
    ctx.beginPath();
    ctx.lineWidth = Math.max(1, size * (highlight ? .1 : .06));
    ctx.strokeStyle = highlight ? 'red' : 'black';
    ctx.moveTo(x, y);
    if (hand) {
      ctx.quadraticCurveTo(x + width * .45, y - size * .13, x + width, y - size * .04);
    } else {
      ctx.lineTo(x + width, y);
    }
    ctx.stroke();
  }
  if (grid) {
    const y = center - size * .61;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.strokeStyle = 'white';
    ctx.lineWidth = highlight ? 2 : 4;
    ctx.strokeText(text, x, center, width);
    if (highlight) {
      ctx.fillStyle = page.markerInk;
      ctx.beginPath();
      ctx.moveTo(x - 2, y + 3);
      ctx.lineTo(x + 3, y);
      ctx.lineTo(x + width + 2, y + 1);
      ctx.lineTo(x + width, y + size * 1.24);
      ctx.lineTo(x - 2, y + size * 1.19);
      ctx.fill();
    }
    ctx.restore();
  }
}

function pattern(ctx, size, draw) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = size;
  draw(tile.getContext('2d'));
  return ctx.createPattern(tile, 'repeat');
}

function drawPage(ctx, page, scale) {
  const { width, height } = ctx.canvas;
  const { grid, hand, margin, top } = page;
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.lineCap = 'round';
  ctx.fillStyle = 'black';
  for (const line of page.header) {
    ctx.font = line.font;
    ctx.fillText(line.text, line.x, line.y);
  }
  if (page.header.length && !grid && !hand) ctx.fillRect(margin, top - 4, page.width, 1);

  if (grid) {
    page.markerInk = pattern(ctx, 2, tile => {
      tile.fillStyle = 'red';
      tile.fillRect(0, 0, 1, 1);
      tile.fillRect(1, 1, 1, 1);
    });
  }
  for (const row of page.rows) {
    if (row.divider) {
      ctx.fillStyle = 'black';
      ctx.fillRect(row.left, Math.round(row.center), row.right - row.left, 1);
      continue;
    }
    drawMarker(ctx, row, page);
    for (const piece of row.pieces) drawPiece(ctx, piece, page);
  }

  ctx.globalCompositeOperation = 'destination-over';
  if (grid) {
    const step = Math.max(3, Math.round(6 * scale));
    ctx.fillStyle = pattern(ctx, step * 3, tile => {
      for (let i = 0; i < 3; i++) {
        tile.fillRect(i * step, 0, 1, 1);
        tile.fillRect(0, i * step, 1, 1);
      }
    });
    ctx.fillRect(0, 0, width, height);
  } else if (hand) {
    ctx.fillStyle = pattern(ctx, Math.max(3, Math.round(4 * scale)), tile => tile.fillRect(0, 0, 1, tile.canvas.height));
    for (const y of page.rules) ctx.fillRect(margin, y, page.width, 1);
  }
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  const pixels = ctx.getImageData(0, 0, width, height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i] < 144 ? 0 : 255;
    data[i + 1] = data[i + 2] = data[i + 1] < 144 ? 0 : 255;
  }
  ctx.putImageData(pixels, 0, 0);
}

function renderMemo(canvas, options) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const scale = Math.min(canvas.width / 400, canvas.height / 300);
  const lines = options.text.trimEnd().split('\n').map(line => {
    const cells = line.split(/\s+\|\s+/);
    return cells.length === 2 ? cells.map(cell => parseLine(cell, true)) : [parseLine(line)];
  });
  const minSize = Math.max(12, Math.round(14 * scale));
  let size = Math.max(minSize, Math.round(options.fontSize * scale));
  let page = layout(ctx, options, lines, size, scale);
  while (!page.fits && size > minSize) {
    size--;
    page = layout(ctx, options, lines, size, scale);
  }
  drawPage(ctx, page, scale);
  return page.fits;
}

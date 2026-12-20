/**
 * Interactive HP Server Simulator & Mobile Practice Helper
 * Memungkinkan siswa SMK praktik perintah Server langsung dari Browser HP
 * tanpa memerlukan PC Lab atau koneksi internet.
 */
(function (window) {
  'use strict';

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function addCopyButtons() {
    const blocks = document.querySelectorAll('.cb');
    blocks.forEach((box) => {
      if (box.querySelector('.hp-copy-btn')) return;
      const pre = box.querySelector('pre');
      if (!pre) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hp-copy-btn';
      btn.textContent = '📋 Salin';
      btn.addEventListener('click', () => {
        const text = pre.innerText || pre.textContent || '';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => {
            btn.textContent = '✅ Tersalin!';
            setTimeout(() => (btn.textContent = '📋 Salin'), 1600);
          });
        } else {
          const ta = document.createElement('textarea');
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          btn.textContent = '✅ Tersalin!';
          setTimeout(() => (btn.textContent = '📋 Salin'), 1600);
        }
      });
      box.insertBefore(btn, pre);
    });
  }

  function initServerHPLab(config) {
    const container = document.getElementById(config.containerId || 'hpLabContainer');
    if (!container) return;

    const promptText = config.prompt || 'siswa@server-smk:~$';
    const missions = config.missions || [];
    const commands = config.commands || {};
    const quickCommands = config.quickCommands || Object.keys(commands);
    const completed = new Set();

    const baseCommands = {
      help: 'Perintah tersedia: ' + [...quickCommands, 'clear', 'whoami', 'date'].join(' | '),
      whoami: 'siswa (Akun Praktik TKJ)',
      date: new Date().toLocaleString('id-ID'),
      pwd: '/home/siswa',
      clear: '__CLEAR__'
    };

    container.innerHTML = `
      <div class="hp-lab-wrap">
        <div class="hp-lab-header">
          <div class="hp-lab-title">📱 ${escapeHtml(config.title || 'Simulator Terminal Server (Praktik Langsung di HP)')}</div>
          <div class="hp-lab-badge" id="hpLabProgress">Misi: 0/${missions.length}</div>
        </div>
        ${missions.length ? `
        <div class="hp-mission-bar">
          <div class="hp-mission-label">🎯 Misi Praktik Siswa (Tap tombol perintah di bawah atau ketik manual):</div>
          <div class="hp-mission-list" id="hpMissionList">
            ${missions.map((m, idx) => `
              <div class="hp-mission-item" data-mid="${idx}">
                <span class="hp-mission-check"></span>
                <span>${escapeHtml(m.label)}</span>
              </div>
            `).join('')}
          </div>
        </div>` : ''}
        <div class="hp-chips-wrap">
          <div class="hp-chip-hint">⚡ Tombol Cepat (Tap untuk menjalankan perintah tanpa ribet mengetik di HP):</div>
          ${quickCommands.map((cmd) => `<button type="button" class="hp-cmd-chip" data-cmd="${escapeHtml(cmd)}">${escapeHtml(cmd)}</button>`).join('')}
        </div>
        <div class="hp-term-screen" id="hpTermScreen">
          <div class="hp-term-line hp-term-ok">${escapeHtml(config.welcome || 'Ubuntu 22.04 LTS (Simulator Praktik HP SMK) — Siap digunakan!')}</div>
          <div class="hp-term-line hp-term-out">Ketik perintah atau tap tombol cepat di atas untuk mulai praktik.</div>
        </div>
        <form class="hp-term-input-row" id="hpTermForm">
          <span class="hp-term-prompt">${escapeHtml(promptText)}</span>
          <input type="text" class="hp-term-input" id="hpTermInput" placeholder="Ketik perintah..." autocomplete="off" autocapitalize="none" spellcheck="false">
          <button type="submit" class="hp-term-run">Jalankan</button>
        </form>
      </div>
    `;

    const screen = container.querySelector('#hpTermScreen');
    const input = container.querySelector('#hpTermInput');
    const form = container.querySelector('#hpTermForm');
    const progressEl = container.querySelector('#hpLabProgress');

    function updateMissions(cmd) {
      missions.forEach((m, idx) => {
        const match = Array.isArray(m.match)
          ? m.match.some((k) => cmd.toLowerCase().includes(k.toLowerCase()))
          : cmd.toLowerCase().includes(String(m.match).toLowerCase());
        if (match && !completed.has(idx)) {
          completed.add(idx);
          const item = container.querySelector(`.hp-mission-item[data-mid="${idx}"]`);
          if (item) {
            item.classList.add('done');
            item.querySelector('.hp-mission-check').textContent = '✓';
          }
        }
      });
      progressEl.textContent = completed.size === missions.length && missions.length > 0
        ? `🏆 Lulus Praktik (${completed.size}/${missions.length})`
        : `Misi: ${completed.size}/${missions.length}`;
    }

    function appendLine(text, cls) {
      const div = document.createElement('div');
      div.className = 'hp-term-line ' + (cls || 'hp-term-out');
      div.textContent = text;
      screen.appendChild(div);
      screen.scrollTop = screen.scrollHeight;
    }

    function runCommand(raw) {
      const cmd = raw.trim();
      if (!cmd) return;
      appendLine(`${promptText} ${cmd}`, 'hp-term-cmd');

      if (cmd === 'clear') {
        screen.innerHTML = '';
        return;
      }

      let out = commands[cmd];
      if (!out) {
        const foundKey = Object.keys(commands).find((k) => k.toLowerCase() === cmd.toLowerCase());
        if (foundKey) out = commands[foundKey];
      }
      if (!out && baseCommands[cmd]) out = baseCommands[cmd];

      if (out) {
        appendLine(out, 'hp-term-out');
      } else {
        appendLine(`bash: ${cmd}: perintah tidak ditemukan di simulator ini. Coba tap tombol cepat di atas atau ketik 'help'.`, 'hp-term-err');
      }

      updateMissions(cmd);
    }

    container.querySelectorAll('.hp-cmd-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cmd = btn.getAttribute('data-cmd');
        input.value = '';
        runCommand(cmd);
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = input.value;
      input.value = '';
      runCommand(val);
    });
  }

  function initEssayLab(config) {
    const container = document.getElementById(config.containerId || 'essayLabContainer');
    if (!container) return;

    const soft = config.softSkills || [];
    const hard = config.hardSkills || [];
    const expectedPass = String(config.password || '230587');

    const renderList = (items, prefix) =>
      items
        .map(
          (item, i) => `
        <div class="essay-card">
          <div class="essay-q">${i + 1}. ${escapeHtml(item.q)}</div>
          <textarea class="essay-input" placeholder="Tulis jawabanmu di sini (opsional untuk latihan)..."></textarea>
          <div class="essay-answer" data-ans="${prefix}-${i}">
            <strong>✅ Kunci Jawaban:</strong> ${escapeHtml(item.a)}
          </div>
        </div>`
        )
        .join('');

    container.innerHTML = `
      <div class="essay-wrap">
        <div class="essay-group-title">🤝 Bagian A: 5 Soal Essay Soft Skill (Sikap Kerja, Komunikasi &amp; Etika TKJ)</div>
        ${renderList(soft, 'soft')}
        <div class="essay-group-title hard">🛠️ Bagian B: 5 Soal Essay Hard Skill (Teknis &amp; Praktik Server)</div>
        ${renderList(hard, 'hard')}
        <div class="essay-lock-bar">
          <span style="font-size:13px;color:#fcd34d;font-weight:700;">🔒 Kunci Jawaban (Khusus Guru):</span>
          <input type="password" class="essay-pass-input" id="essayPassInput" placeholder="Masukkan password..." autocomplete="off">
          <button type="button" class="essay-unlock-btn" id="essayUnlockBtn">🔓 Buka Jawaban</button>
          <span class="essay-lock-msg" id="essayLockMsg"></span>
        </div>
      </div>
    `;

    const passInput = container.querySelector('#essayPassInput');
    const unlockBtn = container.querySelector('#essayUnlockBtn');
    const msgEl = container.querySelector('#essayLockMsg');

    function tryUnlock() {
      if (passInput.value.trim() === expectedPass) {
        container.querySelectorAll('.essay-answer').forEach((el) => el.classList.add('unlocked'));
        msgEl.style.color = '#34d399';
        msgEl.textContent = '✅ Password benar! Semua kunci jawaban terbuka.';
        passInput.value = '';
      } else {
        msgEl.style.color = '#f87171';
        msgEl.textContent = '❌ Password salah!';
      }
    }

    unlockBtn.addEventListener('click', tryUnlock);
    passInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        tryUnlock();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', addCopyButtons);
  window.ServerHPLab = { init: initServerHPLab };
  window.ServerEssayLab = { init: initEssayLab };
})(window);

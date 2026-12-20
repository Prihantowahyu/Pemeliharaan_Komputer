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

  // Compact pure-JS SHA-256 (works on file://, http://, and https://)
  function sha256Bytes(bytes) {
    const K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const l = bytes.length;
    const msg = new Uint8Array(((l + 9 + 63) >> 6) << 6);
    msg.set(bytes);
    msg[l] = 0x80;
    const bitLen = l * 8;
    const dv = new DataView(msg.buffer);
    dv.setUint32(msg.length - 4, bitLen >>> 0, false);
    dv.setUint32(msg.length - 8, Math.floor(bitLen / 4294967296), false);

    const w = new Uint32Array(64);
    for (let i = 0; i < msg.length; i += 64) {
      for (let t = 0; t < 16; t++) w[t] = dv.getUint32(i + t * 4, false);
      for (let t = 16; t < 64; t++) {
        const s0 = ((w[t-15]>>>7)|(w[t-15]<<25)) ^ ((w[t-15]>>>18)|(w[t-15]<<14)) ^ (w[t-15]>>>3);
        const s1 = ((w[t-2]>>>17)|(w[t-2]<<15)) ^ ((w[t-2]>>>19)|(w[t-2]<<13)) ^ (w[t-2]>>>10);
        w[t] = (w[t-16] + s0 + w[t-7] + s1) >>> 0;
      }
      let [a,b,c,d,e,f,g,h] = H;
      for (let t = 0; t < 64; t++) {
        const S1 = ((e>>>6)|(e<<26)) ^ ((e>>>11)|(e<<21)) ^ ((e>>>25)|(e<<7));
        const ch = (e & f) ^ ((~e) & g);
        const t1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
        const S0 = ((a>>>2)|(a<<30)) ^ ((a>>>13)|(a<<19)) ^ ((a>>>22)|(a<<10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0]=(H[0]+a)>>>0; H[1]=(H[1]+b)>>>0; H[2]=(H[2]+c)>>>0; H[3]=(H[3]+d)>>>0;
      H[4]=(H[4]+e)>>>0; H[5]=(H[5]+f)>>>0; H[6]=(H[6]+g)>>>0; H[7]=(H[7]+h)>>>0;
    }
    const out = new Uint8Array(32);
    const odv = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) odv.setUint32(i * 4, H[i], false);
    return out;
  }

  function decryptAnswers(password, salt, b64) {
    const enc = new TextEncoder();
    const passBytes = enc.encode(password + ':' + salt);
    let key = sha256Bytes(passBytes);
    for (let r = 0; r < 500; r++) {
      const buf = new Uint8Array(key.length + passBytes.length);
      buf.set(key);
      buf.set(passBytes, key.length);
      key = sha256Bytes(buf);
    }
    const bin = atob(b64);
    const cipher = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) cipher[i] = bin.charCodeAt(i);
    const plain = new Uint8Array(cipher.length);
    for (let off = 0, blk = 0; off < cipher.length; off += 32, blk++) {
      const blkTag = enc.encode(':' + blk);
      const inBuf = new Uint8Array(key.length + blkTag.length);
      inBuf.set(key);
      inBuf.set(blkTag, key.length);
      const ks = sha256Bytes(inBuf);
      for (let j = 0; j < 32 && off + j < cipher.length; j++) {
        plain[off + j] = cipher[off + j] ^ ks[j];
      }
    }
    const text = new TextDecoder().decode(plain);
    if (!text.startsWith('TKJ_OK|')) return null;
    return JSON.parse(text.slice(7));
  }

  function initEssayLab(config) {
    const container = document.getElementById(config.containerId || 'essayLabContainer');
    if (!container) return;

    const soft = config.softSkills || [];
    const hard = config.hardSkills || [];

    const renderList = (items, prefix) =>
      items
        .map(
          (item, i) => `
        <div class="essay-card">
          <div class="essay-q">${i + 1}. ${escapeHtml(typeof item === 'string' ? item : item.q)}</div>
          <textarea class="essay-input" placeholder="Tulis jawabanmu di sini (opsional untuk latihan)..."></textarea>
          <div class="essay-answer" data-ans="${prefix}-${i}"></div>
        </div>`
        )
        .join('');

    container.innerHTML = `
      <div class="essay-wrap">
        <div class="essay-group-title">🤝 Bagian A: 5 Soal Essay Soft Skill (Sikap Kerja, Komunikasi &amp; Etika TKJ)</div>
        ${renderList(soft, 'soft')}
        <div class="essay-group-title hard">🛠️ Bagian B: 5 Soal Essay Hard Skill (Teknis &amp; Praktik)</div>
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
      const entered = passInput.value.trim();
      if (config.enc && config.salt) {
        try {
          const decoded = decryptAnswers(entered, config.salt, config.enc);
          if (!decoded) throw new Error('bad');
          (decoded.soft || []).forEach((ans, i) => {
            const el = container.querySelector(`[data-ans="soft-${i}"]`);
            if (el) {
              el.innerHTML = '<strong>✅ Kunci Jawaban:</strong> ' + escapeHtml(ans);
              el.classList.add('unlocked');
            }
          });
          (decoded.hard || []).forEach((ans, i) => {
            const el = container.querySelector(`[data-ans="hard-${i}"]`);
            if (el) {
              el.innerHTML = '<strong>✅ Kunci Jawaban:</strong> ' + escapeHtml(ans);
              el.classList.add('unlocked');
            }
          });
          msgEl.style.color = '#34d399';
          msgEl.textContent = '✅ Password benar! Semua kunci jawaban terbuka.';
          passInput.value = '';
          return;
        } catch (err) {
          msgEl.style.color = '#f87171';
          msgEl.textContent = '❌ Password salah!';
          return;
        }
      }
      msgEl.style.color = '#f87171';
      msgEl.textContent = '❌ Password salah!';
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

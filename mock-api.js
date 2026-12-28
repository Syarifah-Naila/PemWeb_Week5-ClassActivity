(function () {
  const STORAGE_KEY = 'task_tracker_v2_mock_db';
  const DELAYS = {
    normal: 250,
    lambat: 2200,
    offline: 300
  };

  const DEFAULT_MATKUL = [
    'Pemrograman Web',
    'Basis Data',
    'Struktur Data',
    'Jaringan Komputer',
    'Kecerdasan Buatan'
  ];

  const DEFAULT_TUGAS = [
    {
      id: '1728345600000',
      judul: 'Lab 10 event delegation',
      matkul: 'Pemrograman Web',
      deadline: '2026-10-08',
      selesai: false
    },
    {
      id: '1728518400000',
      judul: 'Ringkasan materi async/await',
      matkul: 'Pemrograman Web',
      deadline: '2026-10-10',
      selesai: false
    }
  ];

  let mode = 'normal';

  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function loadDb() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.tugas) && Array.isArray(parsed.matkul)) {
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Mock DB tidak bisa dibaca, memakai data default:', err);
    }

    const initial = {
      tugas: DEFAULT_TUGAS.map(t => ({ ...t })),
      matkul: [...DEFAULT_MATKUL]
    };
    saveDb(initial);
    return initial;
  }

  function saveDb(db) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (err) {
      console.warn('Gagal menyimpan Mock DB ke localStorage:', err);
    }
  }

  function jsonResponse(status, body) {
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const originalFetch = window.fetch.bind(window);

  window.fetch = async function (input, init = {}) {
    const urlStr = typeof input === 'string' ? input : input.url;
    const parsedUrl = new URL(urlStr, window.location.origin);

    if (!parsedUrl.pathname.startsWith('/api/')) {
      return originalFetch(input, init);
    }

    const method = (
      init.method ||
      (typeof input !== 'string' && input.method) ||
      'GET'
    ).toUpperCase();

    await delay(DELAYS[mode] ?? 250);

    if (mode === 'offline') {
      throw new TypeError('Jaringan offline: tidak dapat terhubung ke server.');
    }

    const path = parsedUrl.pathname;
    const db = loadDb();

    if (path === '/api/matkul' && method === 'GET') {
      return jsonResponse(200, db.matkul);
    }

    if (path === '/api/tugas' && method === 'GET') {
      return jsonResponse(200, db.tugas);
    }

    if (path === '/api/tugas' && method === 'POST') {
      let body = {};
      if (init.body) {
        try {
          body = JSON.parse(init.body);
        } catch {
          return jsonResponse(400, { message: 'Format JSON pada request tidak valid.' });
        }
      }

      const judul = String(body.judul || '').trim();
      const matkul = String(body.matkul || '').trim();
      const deadline = String(body.deadline || '').trim();

      const errors = [];
      if (judul.length < 3) errors.push('Judul tugas minimal 3 karakter.');
      if (!matkul) errors.push('Mata kuliah wajib dipilih.');
      if (!deadline) errors.push('Tanggal deadline wajib diisi.');

      if (errors.length > 0) {
        return jsonResponse(400, { message: errors.join(' ') });
      }

      const newTask = {
        id: `${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        judul,
        matkul,
        deadline,
        selesai: false
      };

      db.tugas.push(newTask);
      saveDb(db);
      return jsonResponse(201, newTask);
    }

    const match = path.match(/^\/api\/tugas\/([^/]+)$/);
    if (match) {
      const taskId = decodeURIComponent(match[1]);
      const index = db.tugas.findIndex(t => String(t.id) === String(taskId));

      if (index === -1) {
        return jsonResponse(404, { message: 'Tugas tidak ditemukan di server.' });
      }

      if (method === 'PATCH') {
        let body = {};
        if (init.body) {
          try {
            body = JSON.parse(init.body);
          } catch {
            return jsonResponse(400, { message: 'Format JSON pada request tidak valid.' });
          }
        }

        const current = db.tugas[index];
        const updated = {
          ...current,
          ...(typeof body.selesai === 'boolean' ? { selesai: body.selesai } : {}),
          ...(typeof body.judul === 'string' ? { judul: body.judul.trim() } : {}),
          ...(typeof body.matkul === 'string' ? { matkul: body.matkul.trim() } : {}),
          ...(typeof body.deadline === 'string' ? { deadline: body.deadline.trim() } : {})
        };

        db.tugas[index] = updated;
        saveDb(db);
        return jsonResponse(200, updated);
      }

      if (method === 'DELETE') {
        db.tugas.splice(index, 1);
        saveDb(db);
        return new Response(null, { status: 204 });
      }
    }

    return jsonResponse(404, { message: `Endpoint ${method} ${path} tidak ditemukan.` });
  };

  window.__API = {
    setMode(newMode) {
      const normalized = String(newMode || '').toLowerCase();
      if (!Object.prototype.hasOwnProperty.call(DELAYS, normalized)) {
        console.warn('Mode tidak valid. Gunakan: "normal", "lambat", atau "offline".');
        return mode;
      }
      mode = normalized;
      console.info(`[Mock API] Mode jaringan diubah ke: ${mode}`);
      return mode;
    },
    getMode() {
      return mode;
    },
    reset() {
      const initial = {
        tugas: DEFAULT_TUGAS.map(t => ({ ...t })),
        matkul: [...DEFAULT_MATKUL]
      };
      saveDb(initial);
      console.info('[Mock API] Data server berhasil di-reset ke kondisi awal.');
      return initial;
    }
  };
})();
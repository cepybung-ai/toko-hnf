/* ============================================================
   TokoCetak — Kasir, Stok, Fotocopy & ATK
   Logika aplikasi (Alpine.js) + Chart.js
   ============================================================ */

const HNF = {
    barang: 'toko_hnf_barang',
    trx: 'toko_hnf_trx',
    exp: 'toko_hnf_exp',
    tarifs: 'toko_hnf_tarifs',
    foto: 'toko_hnf_fototarif',
    settings: 'toko_hnf_settings',
    users: 'toko_hnf_users',
    seeded: 'toko_hnf_seeded',
    theme: 'toko_hnf_theme',
    accent: 'toko_hnf_accent',
    session: 'toko_hnf_session',
    outbox: 'toko_hnf_outbox',
    tombstones: 'toko_hnf_tombstones',
    printer: 'toko_hnf_printer',
    device: 'toko_hnf_device',
    konflik: 'toko_hnf_konflik_stok'
};

/* Versi aplikasi ini. Harus sama dengan version.json dan SW_VERSION di sw.js */
const APP_VERSION = '1.4.3';

const KATEGORI_EXP = ['Operasional', 'Belanja Stok', 'Gaji', 'Listrik & Air', 'Lainnya'];

function hnfUuid() {
    try {
        if (window.crypto && typeof window.crypto.randomUUID === 'function') {
            return window.crypto.randomUUID();
        }
    } catch (e) { /* lanjut fallback */ }
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + '-' + Math.random().toString(36).slice(2);
}

/* Instance kamera scanner (di luar state reaktif Alpine) */
let hnfScanInstance = null;
let hnfScanStarting = false;
let hnfScanCleanup = Promise.resolve();

/* Pendaftaran service worker & status muat ulang (di luar state reaktif Alpine) */
let hnfSwReg = null;
let hnfReloading = false;

/* Bandingkan versi "x.y.z": true bila remote lebih baru dari local */
function hnfIsNewerVersion(remote, local) {
    const a = String(remote || '').split('.').map(n => parseInt(n, 10) || 0);
    const b = String(local || '').split('.').map(n => parseInt(n, 10) || 0);
    const len = Math.max(a.length, b.length);
    for (let i = 0; i < len; i++) {
        const x = a[i] || 0;
        const y = b[i] || 0;
        if (x > y) return true;
        if (x < y) return false;
    }
    return false;
}

function tokoApp() {
    const defaultBarang = [
        { id: 1, kode: 'ATK001', nama: 'Buku Tulis Sidu 38L', rak: 'Rak A1', stok: 50, minStok: 5, hargaBeliPcs: 3500, hargaJualPcs: 4500, hargaJualPack: 43000, isiPack: 10 },
        { id: 2, kode: 'ATK002', nama: 'Pulpen Standard AE7', rak: 'Rak B1', stok: 60, minStok: 10, hargaBeliPcs: 2000, hargaJualPcs: 3000, hargaJualPack: 32000, isiPack: 12 },
        { id: 3, kode: 'KRT001', nama: 'Kertas HVS A4 70gsm Sidu', rak: 'Gudang', stok: 8, minStok: 2, hargaBeliPcs: 42000, hargaJualPcs: 48000, hargaJualPack: 0, isiPack: 1 }
    ];

    const defaultUsers = [
        { id: 'user-admin', nama: 'Administrator', role: 'admin', pin: '123', aktif: true, createdAt: Date.now() },
        { id: 'user-kasir', nama: 'Kasir Toko', role: 'kasir', pin: '123', aktif: true, createdAt: Date.now() }
    ];

    return {
        /* ---------- Sesi & UI ---------- */
        isLoggedIn: false,
        loginRole: 'admin',
        loginPin: '',
        loginError: '',
        currentUser: null,
        activeTab: 'dashboard',
        sidebarOpen: false,
        theme: 'light',
        accent: 'indigo',

        /* ---------- Pengguna & profil ---------- */
        users: [],
        profileMenu: false,
        mobileProfileOpen: false,
        mobileNavOpen: false,
        mobileMenu: false,
        showProfileModal: false,
        profileForm: { nama: '', pin: '', pin2: '' },
        showUserModal: false,
        isEditUser: false,
        userForm: { id: null, nama: '', role: 'kasir', pin: '', aktif: true },
        visiblePin: null,

        /* ---------- Profil toko ---------- */
        storeName: 'TokoCetak',
        storeAddress: 'Jl. Raya Pendidikan No. 12',
        storePhone: '0812-3456-7890',
        storeFooter: 'Terima Kasih, Selamat Belanja Kembali!',
        settingsUpdatedAt: 0,

        /* ---------- Master data ---------- */
        tarifs: { fc1: 250, fc2: 400, bw: 500, warna: 1500 },
        fotoTarifList: { '2x3': 1000, '3x4': 1500, '4x6': 2000, '2r': 3000, '3r': 5000, '4r': 7000, '5r': 10000, '10r': 25000 },
        barangList: JSON.parse(JSON.stringify(defaultBarang)),
        transaksiList: [],
        pengeluaranList: [],

        /* ---------- POS ---------- */
        cart: [],
        bayar: 0,
        fiturDiskon: true,
        diskonTipe: 'persen',
        diskonNilai: 0,
        posTab: 'barang',
        posKategori: 'favorit',
        posView: 'grid',
        posLimit: 8,
        searchQuery: '',
        barangQuery: '',
        stockFilter: 'all',

        /* ---------- Laporan ---------- */
        laporanPeriode: '7',

        /* ---------- Modal ---------- */
        showFotoModal: false,
        fotoUkuran: '4r',
        fotoQty: 1,
        showJasaModal: false,
        jasaForm: { jenis: 'fc1', nama: '', harga: 0, qty: 1 },
        showScanModal: false,
        scanCode: '',
        scanError: '',
        scanFeedback: '',
        scanKameraStatus: 'off',
        scanKameraMsg: '',
        scanLastCode: '',
        scanLastSeenAt: 0,
        showBarangModal: false,
        isEditBarang: false,
        barangForm: { id: null, kode: '', nama: '', rak: '', stok: 0, minStok: 5, isiPack: 12, isiDus: '', hargaBeli: 0, hargaJualPack: 0, hargaJualPcs: 0 },
        stokUnit: 'pack',
        modalUnit: 'pack',
        jualPcs: true,
        showRestokModal: false,
        restokQuery: '',
        restokBarangId: null,
        restokSuggestOpen: false,
        restokQty: 0,
        restokQtyUnit: 'pack',
        restokHarga: 0,
        restokHargaUnit: 'pack',
        restokCatatan: '',
        showSuccess: false,
        confirmDialog: { open: false, title: '', message: '' },
        toast: { show: false, message: '', type: 'success' },
        updateInfo: { show: false, version: '', catatan: '' },
        updateBusy: false,
        updateDismissed: false,
        isOnline: (typeof navigator === 'undefined' || navigator.onLine !== false),

        /* ---------- Outbox, tombstone & printer ---------- */
        outbox: [],
        tombstones: { products: {}, transactions: {}, expenses: {}, users: {} },
        printer: { mode: 'system', paperWidth: 58, autoPrint: false, bluetoothAddress: '', bluetoothName: '', usbDeviceId: '', usbName: '' },
        printerDevices: { bluetooth: [], usb: [] },
        printerBusy: false,
        printerStatus: '',
        printerAlert: { open: false, title: '', message: '', showSettings: false },
        _printing: false,
        konflikStok: [],
        printTrx: { waktu: '', kasir: '', items: [], subtotal: 0, diskon: 0, diskonTipe: null, diskonNilai: 0, total: 0, bayar: 0, kembalian: 0 },

        /* ---------- Mode Cloud (TokoCetak Cloud) ---------- */
        cloudApiUrl: 'https://apps.co-id.id/cloud/api',
        cloudAccountToken: '',
        cloudAccountEmail: '',
        cloudAccountName: '',
        cloudDeviceToken: '',
        cloudDeviceId: '',
        cloudStore: null,
        cloudBusy: false,
        cloudError: '',
        cloudMessage: '',
        showCloudModal: false,
        cloudTab: 'akun',
        cloudLastSync: 0,
        cloudCursor: 0,
        cloudLastPushAt: 0,
        cloudSettingsDirty: true,
        cloudClockOffset: 0,
        cloudAppliedMoves: [],
        cloudReplaceOnPull: false,
        _cloudReplaceActive: false,
        _cloudProductsCleared: false,
        _cloudTrxCleared: false,
        _cloudExpCleared: false,
        _cloudPullFull: false,
        _cloudSyncing: false,
        _cloudSyncAgain: false,
        _cloudPushTimer: null,
        _cloudPullSeen: null,
        cloudSyncStatus: '',
        cloudReadOnly: false,
        cloudShowPassword: false,
        cloudShowPin: false,
        cloudAuthMode: 'masuk',
        cloudRegStep: 1,
        cloudLanggananView: 'plans',
        cloudPaymentSent: false,
        cloudShowTransferSteps: false,
        cloudPayCode: '',
        cloudCopied: '',
        cloudSelectedPlan: 'yearly',
        cloudForm: {
            email: '', password: '', nama: '', storeName: '', address: '', phone: '',
            adminPin: '', kasirPin: '', kasirName: 'Kasir Toko',
            storeKey: '', userId: 'user-admin', pin: ''
        },
        expForm: { ket: '', nominal: '', kategori: 'Operasional' },
        lastTrx: { waktu: '', kasir: '', items: [], subtotal: 0, diskon: 0, diskonTipe: null, diskonNilai: 0, total: 0, bayar: 0, kembalian: 0 },

        /* =====================================================
           INISIALISASI
           ===================================================== */
        init() {
            this.bootstrapData();
            document.documentElement.setAttribute('data-theme', this.theme);
            document.documentElement.setAttribute('data-accent', this.accent);

            try {
                const sess = JSON.parse(sessionStorage.getItem(HNF.session) || 'null');
                if (sess) {
                    const user = this.users.find(u => u.id === sess.userId && u.aktif)
                        || this.users.find(u => u.role === sess.role && u.aktif);
                    if (user) {
                        this.currentUser = this.toSessionUser(user);
                        this.isLoggedIn = true;
                    } else {
                        sessionStorage.removeItem(HNF.session);
                    }
                }
            } catch (e) { /* abaikan */ }

            window.addEventListener('beforeprint', () => { this._printing = true; });
            window.addEventListener('afterprint', () => this.finishPrinting());

            const hashTab = (location.hash || '').replace('#', '');
            if (hashTab && this.navItems.some(item => item.id === hashTab)) {
                this.activeTab = hashTab;
            }

            this.$watch('activeTab', () => {
                this.sidebarOpen = false;
                this.$nextTick(() => this.renderCharts());
            });
            this.$watch('laporanPeriode', () => this.$nextTick(() => this.renderCharts()));

            this.$nextTick(() => setTimeout(() => this.renderCharts(), 150));

            this.initUpdater();

            this.cloudInitDevice();
            if (this.cloudToken()) {
                this.cloudRefreshMe();
                if (navigator.onLine) this.cloudSync();
            }
            this.cloudStartAutoSync();
            this.isOnline = navigator.onLine !== false;
            window.addEventListener('online', () => {
                this.isOnline = true;
                if (this.cloudToken() && navigator.onLine) this.cloudSync();
            });
            window.addEventListener('offline', () => {
                this.isOnline = false;
                if (this.cloudIsConnected()) this.cloudSetWaitingStatus();
            });
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible' && this.cloudToken() && navigator.onLine) {
                    this.cloudSync(true);
                }
            });
            window.addEventListener('pagehide', () => {
                try { this.persistCloudState(); this.outboxPersist(); } catch (e) { /* abaikan */ }
            });
        },

        /* =====================================================
           SERVICE WORKER & PEMBERITAHUAN VERSI BARU
           ===================================================== */
        initUpdater() {
            // Daftarkan service worker (hanya jalan di HTTPS atau localhost)
            if ('serviceWorker' in navigator) {
                const register = () => {
                    navigator.serviceWorker.register('./sw.js', { scope: './' })
                        .then((reg) => { hnfSwReg = reg; })
                        .catch(() => { /* mode file:// atau browser lama: abaikan */ });
                };
                if (document.readyState === 'complete') register();
                else window.addEventListener('load', register, { once: true });
            }

            const runCheck = () => {
                if (navigator.onLine === false) return;
                this.checkForUpdate();
            };

            // Cek saat aplikasi dibuka, saat tab aktif lagi, saat internet kembali, dan tiap 30 menit
            setTimeout(runCheck, 800);
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible') runCheck();
            });
            window.addEventListener('online', runCheck);
            setInterval(runCheck, 30 * 60 * 1000);
        },

        async checkForUpdate() {
            if (navigator.onLine === false || this.updateDismissed) return;
            try {
                // Pakai penanda waktu supaya tidak tertahan cache browser/CDN
                const res = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
                if (!res.ok) return;
                const info = await res.json();
                if (!info || !info.version) return;
                if (!hnfIsNewerVersion(info.version, APP_VERSION)) return;
                this.updateInfo = {
                    show: true,
                    version: String(info.version),
                    catatan: info.catatan ? String(info.catatan) : ''
                };
            } catch (e) { /* offline atau jaringan gagal: coba lagi nanti */ }
        },

        dismissUpdate() {
            // Sembunyikan sampai aplikasi dibuka ulang
            this.updateDismissed = true;
            this.updateInfo.show = false;
        },

        async applyUpdate() {
            if (this.updateBusy) return;

            // Jangan muat ulang saat ada transaksi/formulir yang belum selesai
            const busyModal = this.showSuccess || this.showBarangModal || this.showRestokModal || this.showProfileModal
                || this.showUserModal || this.showScanModal || this.showJasaModal || this.showFotoModal || this.confirmDialog.open
                || this.printerAlert.open;
            if (busyModal) {
                this.notify('Selesaikan transaksi atau tutup formulir dulu sebelum memperbarui', 'info');
                return;
            }

            this.updateBusy = true;
            this.updateInfo.show = false;

            // Pastikan semua data sudah tersimpan di perangkat sebelum muat ulang
            try {
                this.persistBarang();
                this.persistTrx();
                this.persistExp();
                this.persistUsers();
                this.persistSettings();
            } catch (e) { /* abaikan */ }

            const targetVersion = this.updateInfo.version || '';
            const reload = () => {
                if (hnfReloading) return;
                hnfReloading = true;
                try {
                    const url = new URL(location.href);
                    url.searchParams.set('v', targetVersion || String(Date.now()));
                    location.replace(url.toString());
                } catch (e) {
                    location.reload();
                }
            };

            try {
                if ('serviceWorker' in navigator) {
                    let reg = hnfSwReg || await navigator.serviceWorker.getRegistration();
                    if (reg) {
                        // Cari service worker baru (sw.js berubah karena SW_VERSION naik)
                        try { await reg.update(); } catch (e) { /* abaikan */ }
                        let worker = reg.waiting || reg.installing || null;

                        if (!worker) {
                            // Belum ada service worker baru (mis. SW_VERSION lupa dinaikkan).
                            // Daftarkan ulang dengan penanda versi agar browser memasang service worker baru.
                            try {
                                reg = await navigator.serviceWorker.register(
                                    './sw.js?v=' + encodeURIComponent(targetVersion || String(Date.now())),
                                    { scope: './', updateViaCache: 'none' }
                                );
                                worker = reg.installing || reg.waiting || null;
                            } catch (e) { /* abaikan */ }
                        }

                        if (worker) {
                            if (worker.state === 'installing') {
                                await new Promise((resolve) => {
                                    const timer = setTimeout(resolve, 6000);
                                    const done = () => {
                                        if (worker.state !== 'installing') {
                                            clearTimeout(timer);
                                            worker.removeEventListener('statechange', done);
                                            resolve();
                                        }
                                    };
                                    worker.addEventListener('statechange', done);
                                });
                                worker = reg.waiting || worker;
                            }
                            if (worker && worker.state === 'installed') {
                                // Service worker baru siap: minta aktif, lalu muat ulang setelah mengambil alih
                                navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true });
                                worker.postMessage({ type: 'SKIP_WAITING' });
                                setTimeout(reload, 3000);
                                return;
                            }
                        }
                    }
                }
            } catch (e) { /* abaikan, tetap muat ulang */ }

            // Tidak ada service worker baru: muat ulang langsung
            setTimeout(reload, 30);
        },

        bootstrapData() {
            const barang = this.loadJSON(HNF.barang, null);
            if (Array.isArray(barang)) this.barangList = barang;

            const trx = this.loadJSON(HNF.trx, null);
            if (Array.isArray(trx)) this.transaksiList = trx.map(t => this.migrateTrx(t));

            const exp = this.loadJSON(HNF.exp, null);
            if (Array.isArray(exp)) this.pengeluaranList = exp.map(e => this.migrateExp(e));

            const tarifs = this.loadJSON(HNF.tarifs, null);
            if (tarifs) this.tarifs = { ...this.tarifs, ...tarifs };

            const foto = this.loadJSON(HNF.foto, null);
            if (foto) this.fotoTarifList = { ...this.fotoTarifList, ...foto };

            const settings = this.loadJSON(HNF.settings, null);
            if (settings) {
                this.storeName = settings.storeName ?? this.storeName;
                this.storeAddress = settings.storeAddress ?? this.storeAddress;
                this.storePhone = settings.storePhone ?? this.storePhone;
                this.storeFooter = settings.storeFooter ?? this.storeFooter;
                this.fiturDiskon = settings.fiturDiskon !== false;
                this.settingsUpdatedAt = Number(settings.updatedAt) || 0;
            }

            this.tombstonesLoad();
            this.outboxLoad();
            this.printerLoad();
            this.konflikLoad();
            this.cloudLoadState();

            const users = this.loadJSON(HNF.users, null);
            if (Array.isArray(users) && users.length) {
                this.users = users.map(u => ({
                    id: u.id || 'user-' + Date.now() + Math.random().toString(16).slice(2),
                    nama: String(u.nama || '').trim() || 'Pengguna',
                    role: u.role === 'admin' ? 'admin' : 'kasir',
                    pin: String(u.pin || '123'),
                    aktif: u.aktif !== false,
                    createdAt: u.createdAt || Date.now()
                }));
            } else {
                this.users = JSON.parse(JSON.stringify(defaultUsers));
                this.persistUsers();
            }

            this.theme = localStorage.getItem(HNF.theme) || 'light';
            this.accent = localStorage.getItem(HNF.accent) || 'indigo';

            this.seedDemoData();
        },

        loadJSON(key, fallback) {
            try {
                const raw = localStorage.getItem(key);
                return raw ? JSON.parse(raw) : fallback;
            } catch (e) {
                return fallback;
            }
        },

        newId(prefix) {
            return (prefix ? prefix + '-' : '') + hnfUuid();
        },

        /* ---------- Identitas perangkat & antrean sinkronisasi ---------- */
        cloudInitDevice() {
            try {
                let id = localStorage.getItem(HNF.device) || '';
                if (!id) {
                    id = 'dev-' + hnfUuid();
                    localStorage.setItem(HNF.device, id);
                }
                this._localDeviceId = id;
                if (!this.cloudDeviceId) this.cloudDeviceId = '';
            } catch (e) {
                if (!this._localDeviceId) this._localDeviceId = 'dev-' + hnfUuid();
            }
        },

        localDeviceId() {
            if (!this._localDeviceId) this.cloudInitDevice();
            return this._localDeviceId || 'dev-lokal';
        },

        cloudEffectiveTs(clientTs) {
            const base = Number(clientTs) || Date.now();
            return base + (Number(this.cloudClockOffset) || 0);
        },

        outboxLoad() {
            const arr = this.loadJSON(HNF.outbox, []);
            this.outbox = Array.isArray(arr) ? arr.filter(x => x && x.opId && x.entity) : [];
        },

        outboxPersist() {
            try {
                localStorage.setItem(HNF.outbox, JSON.stringify(this.outbox || []));
            } catch (e) { /* penyimpanan penuh: outbox tetap di memori */ }
        },

        get outboxCount() {
            return Array.isArray(this.outbox) ? this.outbox.length : 0;
        },

        outboxEnqueue(entity, op, id, payload) {
            if (!this.cloudIsConnected()) return;
            if (!Array.isArray(this.outbox)) this.outbox = [];
            const storeKey = (this.cloudStore && this.cloudStore.store_key) || '';
            const item = {
                opId: hnfUuid(),
                entity: entity,
                op: op || 'upsert',
                id: id == null ? '' : String(id),
                payload: payload || {},
                ts: Date.now(),
                storeKey: storeKey
            };
            if (entity === 'settings') {
                this.outbox = this.outbox.filter(x => x.entity !== 'settings');
            } else if (entity !== 'stock_move') {
                // Upsert/delete untuk record yang sama cukup menyimpan kondisi terbaru.
                this.outbox = this.outbox.filter(x => !(x.entity === entity && String(x.id) === String(id)));
            }
            this.outbox.push(item);
            this.outboxPersist();
            this.cloudSchedulePush();
        },

        outboxHasPending(entity, id) {
            return (this.outbox || []).some(x => x.entity === entity && String(x.id) === String(id));
        },

        outboxHasPendingProduct(productId) {
            return (this.outbox || []).some(x =>
                (x.entity === 'product' && String(x.id) === String(productId)) ||
                (x.entity === 'stock_move' && String(x.payload && x.payload.product_id) === String(productId))
            );
        },

        outboxAdoptStore(storeKey) {
            let changed = false;
            (this.outbox || []).forEach(x => {
                if (!x.storeKey) { x.storeKey = storeKey; changed = true; }
            });
            if (changed) this.outboxPersist();
        },

        /* ---------- Tombstone (penanda hapus) ---------- */
        tombstonesLoad() {
            const t = this.loadJSON(HNF.tombstones, null);
            const base = { products: {}, transactions: {}, expenses: {}, users: {} };
            if (t && typeof t === 'object') {
                ['products', 'transactions', 'expenses', 'users'].forEach(k => {
                    if (t[k] && typeof t[k] === 'object') base[k] = t[k];
                });
            }
            this.tombstones = base;
        },

        tombstonesPersist() {
            try {
                localStorage.setItem(HNF.tombstones, JSON.stringify(this.tombstones || {}));
            } catch (e) { /* abaikan */ }
        },

        tombstoneSet(entity, id, ts) {
            if (!this.tombstones) this.tombstones = { products: {}, transactions: {}, expenses: {}, users: {} };
            const bucket = this.tombstones[entity] || (this.tombstones[entity] = {});
            const key = String(id);
            bucket[key] = Math.max(Number(bucket[key]) || 0, Number(ts) || Date.now());
            this.tombstonesPersist();
        },

        tombstoneGet(entity, id) {
            const bucket = this.tombstones && this.tombstones[entity];
            return bucket ? (Number(bucket[String(id)]) || 0) : 0;
        },

        tombstoneRemove(entity, id) {
            const bucket = this.tombstones && this.tombstones[entity];
            if (bucket && Object.prototype.hasOwnProperty.call(bucket, String(id))) {
                delete bucket[String(id)];
                this.tombstonesPersist();
            }
        },

        konflikLoad() {
            const arr = this.loadJSON(HNF.konflik, []);
            this.konflikStok = Array.isArray(arr) ? arr.filter(x => x && x.trxId) : [];
        },

        konflikPersist() {
            try {
                localStorage.setItem(HNF.konflik, JSON.stringify(this.konflikStok || []));
            } catch (e) { /* abaikan */ }
        },

        konflikAdd(entry) {
            if (!entry || !entry.trxId) return;
            if (!Array.isArray(this.konflikStok)) this.konflikStok = [];
            const key = String(entry.trxId) + '|' + String(entry.productId || '') + '|' + String(entry.reason || '');
            const exists = this.konflikStok.some(x =>
                (String(x.trxId) + '|' + String(x.productId || '') + '|' + String(x.reason || '')) === key
            );
            if (exists) return;
            this.konflikStok.unshift({
                id: this.newId('KNF'),
                trxId: String(entry.trxId),
                productId: entry.productId != null ? String(entry.productId) : '',
                productName: entry.productName || '',
                qty: Number(entry.qty) || 0,
                reason: entry.reason || 'stok_minus',
                winnerTrxId: entry.winnerTrxId ? String(entry.winnerTrxId) : '',
                effectiveTs: Number(entry.effectiveTs) || Date.now(),
                deviceId: entry.deviceId || '',
                status: 'open',
                createdAt: Date.now()
            });
            this.konflikPersist();
        },

        get openKonflikCount() {
            return (this.konflikStok || []).filter(x => x.status !== 'resolved').length;
        },

        get openKonflikList() {
            return (this.konflikStok || []).filter(x => x.status !== 'resolved');
        },

        konflikResolveFor(trxId, status = 'resolved') {
            let changed = false;
            (this.konflikStok || []).forEach(x => {
                if (String(x.trxId) === String(trxId) && x.status !== 'resolved') {
                    x.status = status;
                    x.resolvedAt = Date.now();
                    changed = true;
                }
            });
            if (changed) this.konflikPersist();
        },

        transaksiVoided(t) {
            return !!(t && (t.voided === true || t.void === true || t.status === 'void'));
        },

        voidTransaksi(id) {
            const trx = (this.transaksiList || []).find(t => String(t.id) === String(id));
            if (!trx) { this.notify('Transaksi tidak ditemukan', 'error'); return; }
            if (this.transaksiVoided(trx)) { this.notify('Transaksi sudah di-void', 'info'); return; }
            if (this.cloudIsConnected() && this.cloudReadOnly) { this.notify('Langganan cloud habis. Aplikasi baca-saja.', 'error'); return; }
            this.askConfirm('Void transaksi?', 'Transaksi ' + trx.id + ' akan ditandai void dan stok barang dikembalikan (stok kompensasi).', () => {
                const nowMs = Date.now();
                trx.voided = true;
                trx.voidedAt = nowMs;
                trx.voidedBy = this.currentUserName || 'Admin';
                trx.updatedAt = nowMs;
                const affected = [];
                (trx.items || []).forEach(it => {
                    if (!(Number(it.qtyPcsPotong) > 0)) return;
                    const qtyPcs = (Number(it.qty) || 0) * (Number(it.qtyPcsPotong) || 1);
                    if (!qtyPcs) return;
                    const b = this.barangList.find(x => String(x.id) === String(it.id));
                    if (!b) return;
                    b.stok = (Number(b.stok) || 0) + qtyPcs;
                    b.updatedAt = nowMs;
                    affected.push({ b, qtyPcs });
                });
                this.persistTrx();
                if (affected.length) this.persistBarang();
                affected.forEach(({ b, qtyPcs }) => {
                    this.cloudQueueProduct(b);
                    const move = this.cloudStockMovePayload(b.id, qtyPcs, 'void', trx.id, nowMs);
                    this.outboxEnqueue('stock_move', 'upsert', move.id, move);
                });
                this.cloudQueueTransaction(trx);
                this.konflikResolveFor(trx.id);
                this.notify('Transaksi di-void dan stok dikembalikan', 'info');
                this.$nextTick(() => this.renderCharts());
            });
        },

        kompensasiKonflik(konflikId) {
            const k = (this.konflikStok || []).find(x => String(x.id) === String(konflikId));
            if (!k) return;
            if (this.cloudIsConnected() && this.cloudReadOnly) { this.notify('Langganan cloud habis. Aplikasi baca-saja.', 'error'); return; }
            const b = this.barangList.find(x => String(x.id) === String(k.productId));
            if (!b) { this.konflikResolveFor(k.trxId); this.notify('Barang sudah tidak ada; konflik ditandai selesai', 'info'); return; }
            const qty = Math.max(1, Number(k.qty) || 1);
            this.askConfirm('Stok kompensasi?', 'Tambah stok ' + (k.productName || b.nama) + ' sebanyak ' + qty + ' pcs sebagai stok kompensasi?', () => {
                const nowMs = Date.now();
                b.stok = (Number(b.stok) || 0) + qty;
                b.updatedAt = nowMs;
                this.persistBarang();
                this.cloudQueueProduct(b);
                const move = this.cloudStockMovePayload(b.id, qty, 'adjust', k.trxId, nowMs);
                this.outboxEnqueue('stock_move', 'upsert', move.id, move);
                this.konflikResolveFor(k.trxId);
                this.notify('Stok kompensasi ditambahkan', 'info');
            });
        },

        cloudProductPayload(b) {
            return {
                id: String(b.id),
                kode: b.kode || '',
                nama: b.nama || '',
                rak: b.rak || '-',
                stok: Number(b.stok) || 0,
                minStok: Number(b.minStok) || 0,
                isiPack: Number(b.isiPack) || 1,
                isiDus: Number(b.isiDus) || 0,
                hargaBeliPcs: Number(b.hargaBeliPcs) || 0,
                hargaJualPcs: Number(b.hargaJualPcs) || 0,
                hargaJualPack: Number(b.hargaJualPack) || 0,
                updatedAt: Number(b.updatedAt) || Date.now()
            };
        },

        cloudTransactionPayload(t) {
            return {
                id: String(t.id),
                ts: Number(t.ts) || Date.now(),
                clientTs: Number(t.clientTs) || Number(t.ts) || Date.now(),
                effectiveTs: Number(t.effectiveTs) || this.cloudEffectiveTs(Number(t.clientTs) || Number(t.ts) || Date.now()),
                deviceId: t.deviceId || this.localDeviceId(),
                waktu: t.waktu || '',
                kasir: t.kasir || '',
                items: t.items || [],
                subtotal: Number(t.subtotal) || 0,
                diskon: Number(t.diskon) || 0,
                diskonTipe: t.diskonTipe || null,
                diskonNilai: Number(t.diskonNilai) || 0,
                total: Number(t.total) || 0,
                bayar: Number(t.bayar) || 0,
                kembalian: Number(t.kembalian) || 0,
                laba: Number(t.laba) || 0,
                ringkasan: t.ringkasan || '',
                storeSnapshot: t.storeSnapshot || null,
                demo: !!t.demo
            };
        },

        cloudExpensePayload(e) {
            return {
                id: String(e.id),
                ts: Number(e.ts) || Date.now(),
                clientTs: Number(e.clientTs) || Number(e.ts) || Date.now(),
                effectiveTs: Number(e.effectiveTs) || this.cloudEffectiveTs(Number(e.clientTs) || Number(e.ts) || Date.now()),
                deviceId: e.deviceId || this.localDeviceId(),
                waktu: e.waktu || '',
                ket: e.ket || '',
                nominal: Number(e.nominal) || 0,
                kategori: e.kategori || 'Operasional',
                demo: !!e.demo
            };
        },

        cloudUserPayload(u) {
            return {
                id: String(u.id),
                nama: u.nama || '',
                role: u.role === 'admin' ? 'admin' : 'kasir',
                aktif: u.aktif !== false,
                createdAt: Number(u.createdAt) || Date.now(),
                updatedAt: Number(u.updatedAt) || Date.now(),
                pin: String(u.pin || '')
            };
        },

        cloudStockMovePayload(productId, qty, type, refId, ts) {
            const stamp = Number(ts) || Date.now();
            return {
                id: this.newId('SM'),
                product_id: String(productId),
                qty: Number(qty) || 0,
                type: type || 'adjust',
                ref_id: refId ? String(refId) : '',
                ts: stamp,
                client_ts: stamp,
                effective_ts: this.cloudEffectiveTs(stamp),
                device_id: this.localDeviceId()
            };
        },

        cloudQueueTransaction(t) {
            if (!t) return;
            this.outboxEnqueue('transaction', 'upsert', t.id, this.cloudTransactionPayload(t));
        },

        cloudQueueExpense(e) {
            if (!e) return;
            this.outboxEnqueue('expense', 'upsert', e.id, this.cloudExpensePayload(e));
        },

        cloudQueueUser(u) {
            if (!u) return;
            this.outboxEnqueue('user', 'upsert', u.id, this.cloudUserPayload(u));
        },

        cloudQueueProduct(b) {
            if (!b) return;
            this.tombstoneRemove('products', b.id);
            this.outboxEnqueue('product', 'upsert', b.id, this.cloudProductPayload(b));
        },

        cloudQueueSettings() {
            if (!this.cloudIsConnected()) return;
            const payload = {
                storeName: this.storeName,
                storeAddress: this.storeAddress,
                storePhone: this.storePhone,
                storeFooter: this.storeFooter,
                fiturDiskon: this.fiturDiskon !== false,
                tarifs: this.tarifs,
                fotoTarifList: this.fotoTarifList,
                updatedAt: Number(this.settingsUpdatedAt) || Date.now()
            };
            this.cloudSettingsDirty = true;
            this.outboxEnqueue('settings', 'upsert', 'settings', payload);
        },

        cloudQueueDelete(entity, id, ts) {
            const stamp = Number(ts) || Date.now();
            const tombKey = entity === 'product' ? 'products'
                : entity === 'transaction' ? 'transactions'
                : entity === 'expense' ? 'expenses'
                : entity === 'user' ? 'users' : '';
            if (tombKey) this.tombstoneSet(tombKey, id, stamp);
            if (!this.cloudIsConnected()) return;
            this.outboxEnqueue(entity, 'delete', id, { id: String(id), deleted: true, updatedAt: stamp });
        },

        /* =====================================================
           DEMO DATA (sekali saja, bisa dihapus di Pengaturan)
           ===================================================== */
        seedDemoData() {
            if (localStorage.getItem(HNF.seeded)) return;
            if (this.transaksiList.length || this.pengeluaranList.length) {
                localStorage.setItem(HNF.seeded, '1');
                return;
            }

            const demoTrx = [];
            const jasaList = [
                { nama: 'Fotocopy 1 Muka', harga: this.tarifs.fc1, kategori: 'Layanan' },
                { nama: 'Fotocopy 2 Muka', harga: this.tarifs.fc2, kategori: 'Layanan' },
                { nama: 'Cetak Dokumen B/W', harga: this.tarifs.bw, kategori: 'Layanan' },
                { nama: 'Cetak Dokumen Warna', harga: this.tarifs.warna, kategori: 'Layanan' },
                { nama: 'Cetak Foto 4R', harga: this.fotoTarifList['4r'], kategori: 'Foto' }
            ];

            for (let d = 6; d >= 0; d--) {
                const jumlah = d === 0 ? 3 : 2 + Math.floor(Math.random() * 3);
                for (let i = 0; i < jumlah; i++) {
                    const dt = new Date();
                    dt.setDate(dt.getDate() - d);
                    dt.setHours(9 + Math.floor(Math.random() * 9), Math.floor(Math.random() * 59), Math.floor(Math.random() * 59), 0);

                    const items = [];
                    const n = 1 + Math.floor(Math.random() * 3);
                    for (let j = 0; j < n; j++) {
                        const b = this.barangList[Math.floor(Math.random() * this.barangList.length)];
                        if (!b) continue;
                        const qty = 1 + Math.floor(Math.random() * 4);
                        items.push({
                            lineId: 'demo-' + d + '-' + i + '-' + j,
                            id: b.id, nama: b.nama, harga: b.hargaJualPcs, qty: qty, satuan: 'pcs',
                            modal: b.hargaBeliPcs, kategori: 'Produk', qtyPcsPotong: 1
                        });
                    }
                    if (Math.random() > 0.35) {
                        const j = jasaList[Math.floor(Math.random() * jasaList.length)];
                        items.push({
                            lineId: 'demo-jasa-' + d + '-' + i, id: 'jasa_demo_' + Date.now() + '_' + i,
                            nama: j.nama, harga: j.harga, qty: 2 + Math.floor(Math.random() * 18),
                            satuan: 'lbr', modal: 0, kategori: j.kategori, qtyPcsPotong: 0
                        });
                    }
                    if (!items.length) continue;

                    const total = items.reduce((s, it) => s + it.harga * it.qty, 0);
                    const laba = items.reduce((s, it) => s + (it.harga - it.modal) * it.qty, 0);
                    const bayar = Math.ceil(total / 5000) * 5000;
                    demoTrx.push({
                        id: 'DEMO-' + dt.getTime(),
                        ts: dt.getTime(),
                        waktu: dt.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
                        kasir: i % 2 === 0 ? 'admin' : 'kasir',
                        items: items,
                        total: total,
                        bayar: bayar,
                        kembalian: bayar - total,
                        laba: laba,
                        ringkasan: items.map(it => it.qty + 'x ' + it.nama).join(', '),
                        demo: true
                    });
                }
            }

            demoTrx.sort((a, b) => b.ts - a.ts);
            this.transaksiList = demoTrx;

            const expItems = [
                { ket: 'Pembelian tinta printer Epson', nominal: 85000, kategori: 'Belanja Stok', d: 5 },
                { ket: 'Token listrik toko', nominal: 150000, kategori: 'Listrik & Air', d: 4 },
                { ket: 'Plastik kemasan & kantong', nominal: 45000, kategori: 'Operasional', d: 2 },
                { ket: 'Gaji karyawan mingguan', nominal: 300000, kategori: 'Gaji', d: 1 }
            ];
            this.pengeluaranList = expItems.map((e, i) => {
                const dt = new Date();
                dt.setDate(dt.getDate() - e.d);
                dt.setHours(10 + i, 15, 0, 0);
                return {
                    id: 'EXP-DEMO-' + i, ts: dt.getTime(),
                    waktu: dt.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
                    ket: e.ket, nominal: e.nominal, kategori: e.kategori, demo: true
                };
            });

            this.persistTrx();
            this.persistExp();
            localStorage.setItem(HNF.seeded, '1');
        },

        migrateTrx(t) {
            const items = (t.items || []).map(it => ({
                ...it,
                kategori: it.kategori || this.inferKategori(it)
            }));
            const total = typeof t.total === 'number' ? t.total : 0;
            const diskon = typeof t.diskon === 'number' ? t.diskon : 0;
            return {
                ...t,
                ts: t.ts || this.parseWaktu(t.waktu),
                items: items,
                subtotal: typeof t.subtotal === 'number' ? t.subtotal : total + diskon,
                diskon: diskon,
                diskonTipe: t.diskonTipe || null,
                diskonNilai: typeof t.diskonNilai === 'number' ? t.diskonNilai : diskon,
                total: total,
                laba: typeof t.laba === 'number' ? t.laba : 0
            };
        },

        migrateExp(e) {
            return {
                ...e,
                ts: e.ts || this.parseWaktu(e.waktu),
                kategori: e.kategori || 'Operasional'
            };
        },

        parseWaktu(str) {
            if (!str) return Date.now();
            const m = String(str).match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})[, ]+(\d{1,2})[.:](\d{2})(?:[.:](\d{2}))?/);
            if (m) return new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +(m[6] || 0)).getTime();
            const d = new Date(str);
            return isNaN(d.getTime()) ? Date.now() : d.getTime();
        },

        /* =====================================================
           UTILITAS
           ===================================================== */
        formatRupiah(angka) {
            const n = Number(angka);
            return new Intl.NumberFormat('id-ID').format(Number.isFinite(n) ? n : 0);
        },

        formatRupiahInput(e, obj, key) {
            const target = obj || this;
            const el = e.target;
            const raw = el.value;
            const caret = typeof el.selectionStart === 'number' ? el.selectionStart : raw.length;
            const digitsBefore = raw.slice(0, caret).replace(/\D/g, '').length;
            let digits = raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 12);
            const num = digits ? parseInt(digits, 10) : 0;

            target[key] = num;
            const formatted = digits ? this.formatRupiah(num) : '';
            el.value = formatted;

            let pos = 0;
            let seen = 0;
            while (pos < formatted.length && seen < digitsBefore) {
                if (/\d/.test(formatted[pos])) seen++;
                pos++;
            }
            try { el.setSelectionRange(pos, pos); } catch (err) { /* abaikan */ }
        },

        formatCompact(angka) {
            const n = Number(angka) || 0;
            const a = Math.abs(n);
            if (a >= 1e9) return (n / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' M';
            if (a >= 1e6) return (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt';
            if (a >= 1e3) return (n / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 0 }) + ' rb';
            return String(n);
        },

        dayKey(date) {
            const d = date instanceof Date ? date : new Date(date);
            return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        },

        startOfDay(date) {
            const d = new Date(date);
            d.setHours(0, 0, 0, 0);
            return d.getTime();
        },

        trxDate(t) {
            return new Date(t.ts || this.parseWaktu(t.waktu));
        },

        expDate(e) {
            return new Date(e.ts || this.parseWaktu(e.waktu));
        },

        inferKategori(item) {
            const id = String(item.id || '');
            const nama = String(item.nama || '').toLowerCase();
            if (id.startsWith('foto') || nama.includes('foto')) return 'Foto';
            if (id.startsWith('jasa') || nama.includes('fotocopy') || nama.includes('cetak dokumen')) return 'Layanan';
            return 'Produk';
        },

        itemKategori(item) {
            return item.kategori || this.inferKategori(item);
        },

        notify(message, type = 'success') {
            this.toast = { show: true, message: message, type: type };
            if (this._toastTimer) clearTimeout(this._toastTimer);
            this._toastTimer = setTimeout(() => { this.toast.show = false; }, 3200);
        },

        askConfirm(title, message, action) {
            this._confirmAction = action;
            this.confirmDialog = { open: true, title: title, message: message };
            this.showFotoModal = false;
            this.showJasaModal = false;
            this.showBarangModal = false;
        },

        confirmOk() {
            const action = this._confirmAction;
            this._confirmAction = null;
            this.confirmDialog.open = false;
            if (typeof action === 'function') action();
        },

        confirmCancel() {
            this._confirmAction = null;
            this.confirmDialog.open = false;
        },

        /* =====================================================
           SESI
           ===================================================== */
        login() {
            const pin = String(this.loginPin || '').trim();
            const user = this.users.find(u =>
                u.aktif && u.role === this.loginRole && String(u.pin) === pin
            );

            if (!user) {
                const anyUser = this.users.some(u => u.aktif && u.role === this.loginRole);
                this.loginError = anyUser
                    ? 'PIN salah untuk role ' + (this.loginRole === 'admin' ? 'Admin' : 'Kasir') + '.'
                    : 'Belum ada akun aktif untuk role ini. Hubungi admin.';
                return;
            }

            this.currentUser = this.toSessionUser(user);
            this.isLoggedIn = true;
            this.loginError = '';
            this.loginPin = '';
            this.activeTab = 'dashboard';
            this.profileMenu = false;
            this.mobileProfileOpen = false;
            this.mobileNavOpen = false;
            this.mobileMenu = false;
            sessionStorage.setItem(HNF.session, JSON.stringify({ userId: user.id, role: user.role }));
            this.$nextTick(() => setTimeout(() => this.renderCharts(), 120));
        },

        logout() {
            this.isLoggedIn = false;
            this.loginPin = '';
            this.currentUser = null;
            this.loginRole = 'admin';
            this.activeTab = 'dashboard';
            this.sidebarOpen = false;
            this.profileMenu = false;
            this.mobileProfileOpen = false;
            this.showProfileModal = false;
            this.showUserModal = false;
            this.visiblePin = null;
            sessionStorage.removeItem(HNF.session);
        },

        toSessionUser(user) {
            return { id: user.id, nama: user.nama, role: user.role };
        },

        get currentUserRole() {
            return this.currentUser ? this.currentUser.role : 'admin';
        },

        get currentUserId() {
            return this.currentUser ? this.currentUser.id : null;
        },

        get currentUserName() {
            return this.currentUser ? this.currentUser.nama : 'Administrator';
        },

        get roleName() {
            return this.currentUserRole === 'admin' ? 'Admin' : 'Kasir';
        },

        get roleLabel() {
            return this.currentUserName;
        },

        get todayLabel() {
            return new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        },

        get greeting() {
            const h = new Date().getHours();
            if (h < 11) return 'Selamat pagi';
            if (h < 15) return 'Selamat siang';
            if (h < 18) return 'Selamat sore';
            return 'Selamat malam';
        },

        /* =====================================================
           TEMA & WARNA
           ===================================================== */
        applyTheme(persist = true) {
            document.documentElement.setAttribute('data-theme', this.theme);
            if (persist) localStorage.setItem(HNF.theme, this.theme);
            this.$nextTick(() => this.renderCharts());
        },

        toggleTheme() {
            this.theme = this.theme === 'light' ? 'dark' : 'light';
            this.applyTheme();
        },

        applyAccent(persist = true) {
            document.documentElement.setAttribute('data-accent', this.accent);
            if (persist) localStorage.setItem(HNF.accent, this.accent);
            this.$nextTick(() => this.renderCharts());
        },

        setAccent(accent) {
            this.accent = accent;
            this.applyAccent();
            this.notify('Warna tema diperbarui');
        },

        /* =====================================================
           NAVIGASI
           ===================================================== */
        go(tab) {
            if (tab === 'users' && this.currentUserRole !== 'admin') return;
            this.activeTab = tab;
            this.sidebarOpen = false;
            this.profileMenu = false;
            this.mobileProfileOpen = false;
            try {
                history.replaceState(null, '', location.pathname + location.search + '#' + tab);
            } catch (e) { /* abaikan */ }
        },

        get navItems() {
            const all = [
                { id: 'dashboard', label: 'Dashboard', short: 'Dashboard', icon: 'fa-chart-pie', sub: 'Ringkasan performa toko' },
                { id: 'pos', label: 'Kasir (POS)', short: 'Kasir', icon: 'fa-cash-register', sub: 'Transaksi penjualan & layanan' },
                { id: 'barang', label: 'Stok Barang', short: 'Barang', icon: 'fa-boxes-stacked', sub: 'Kelola stok, rak & harga' },
                { id: 'jasa', label: 'Tarif Jasa', short: 'Jasa', icon: 'fa-print', sub: 'Fotocopy, cetak & foto' },
                { id: 'pengeluaran', label: 'Pengeluaran', short: 'Biaya', icon: 'fa-wallet', sub: 'Biaya operasional toko', admin: true },
                { id: 'laporan', label: 'Laporan', short: 'Laporan', icon: 'fa-chart-line', sub: 'Keuangan & laba rugi', admin: true },
                { id: 'users', label: 'Kelola Pengguna', short: 'Pengguna', icon: 'fa-users-gear', sub: 'Akun admin & kasir', admin: true },
                { id: 'settings', label: 'Pengaturan', short: 'Setelan', icon: 'fa-gear', sub: 'Profil toko & preferensi', admin: true }
            ];
            return all.filter(item => !item.admin || this.currentUserRole === 'admin');
        },

        get bottomNav() {
            const ids = this.currentUserRole === 'admin'
                ? ['dashboard', 'pos', 'barang', 'laporan']
                : ['dashboard', 'pos', 'barang', 'jasa'];
            return this.navItems.filter(item => ids.includes(item.id));
        },

        get activeNav() {
            return this.navItems.find(item => item.id === this.activeTab) || this.navItems[0];
        },

        get adminCount() {
            return this.users.filter(u => u.role === 'admin' && u.aktif).length;
        },

        get kasirCount() {
            return this.users.filter(u => u.role === 'kasir' && u.aktif).length;
        },

        get inactiveUserCount() {
            return this.users.filter(u => !u.aktif).length;
        },

        /* =====================================================
           STATISTIK
           ===================================================== */
        get todayTrx() {
            const key = this.dayKey(new Date());
            return this.transaksiList.filter(t => this.dayKey(this.trxDate(t)) === key);
        },

        get stats() {
            const today = this.todayTrx;
            const omzet = today.reduce((s, t) => s + (t.total || 0), 0);
            const labaKotor = today.reduce((s, t) => s + (t.laba || 0), 0);
            const key = this.dayKey(new Date());

            const pengeluaran = this.pengeluaranList
                .filter(e => this.dayKey(this.expDate(e)) === key)
                .reduce((s, e) => s + (e.nominal || 0), 0);

            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const yKey = this.dayKey(yesterday);
            const yesterdayOmzet = this.transaksiList
                .filter(t => this.dayKey(this.trxDate(t)) === yKey)
                .reduce((s, t) => s + (t.total || 0), 0);

            const delta = yesterdayOmzet > 0
                ? ((omzet - yesterdayOmzet) / yesterdayOmzet) * 100
                : (omzet > 0 ? 100 : 0);

            return {
                omzet: omzet,
                labaKotor: labaKotor,
                pengeluaran: pengeluaran,
                laba: labaKotor - pengeluaran,
                trxCount: today.length,
                avg: today.length ? omzet / today.length : 0,
                delta: delta,
                yesterdayOmzet: yesterdayOmzet
            };
        },

        get lowStockItems() {
            return this.barangList
                .filter(b => b.stok <= b.minStok)
                .sort((a, b) => (a.stok - a.minStok) - (b.stok - b.minStok));
        },

        get totalUnitStok() {
            return this.barangList.reduce((s, b) => s + (b.stok || 0), 0);
        },

        get totalNilaiStok() {
            return this.barangList.reduce((s, b) => s + (b.stok || 0) * (b.hargaBeliPcs || 0), 0);
        },

        get totalPengeluaran() {
            return this.pengeluaranList.reduce((s, e) => s + (e.nominal || 0), 0);
        },

        get filteredBarang() {
            const q = this.searchQuery.trim().toLowerCase();
            if (!q) return this.barangList;
            return this.barangList.filter(b =>
                String(b.nama).toLowerCase().includes(q) ||
                String(b.kode).toLowerCase().includes(q) ||
                String(b.rak).toLowerCase().includes(q)
            );
        },

        /* ---------- POS: kategori & tampilan barang ---------- */
        get posKategoriList() {
            return [
                { id: 'favorit', label: 'Favorit' },
                { id: 'semua', label: 'Semua' },
                { id: 'buku', label: 'Buku' },
                { id: 'alat', label: 'Alat Tulis' },
                { id: 'kertas', label: 'Kertas' },
                { id: 'perekat', label: 'Lakban & Perekat' },
                { id: 'lainnya', label: 'Lainnya' }
            ];
        },

        kategoriBarang(b) {
            const nama = String((b && b.nama) || '').toLowerCase();
            if (/buku|notebook|agenda/.test(nama)) return 'buku';
            if (/pulpen|bolpoin|pensil|penghapus|penggaris|spidol|gunting|tip.?ex|koreksi/.test(nama)) return 'alat';
            if (/kertas|hvs|folio|amplop/.test(nama)) return 'kertas';
            if (/lakban|isolasi|lem|perekat|staples|binder|klip/.test(nama)) return 'perekat';
            return 'lainnya';
        },

        kategoriIcon(b) {
            const k = this.kategoriBarang(b);
            if (k === 'buku') return 'fa-book';
            if (k === 'alat') return 'fa-pen';
            if (k === 'kertas') return 'fa-file-lines';
            if (k === 'perekat') return 'fa-tape';
            return 'fa-box';
        },

        get posFavoritUrutan() {
            const map = {};
            this.transaksiList.forEach(t => {
                (t.items || []).forEach(it => {
                    if (Number(it.qtyPcsPotong) > 0) {
                        const key = String(it.id);
                        map[key] = (map[key] || 0) + (Number(it.qty) || 0);
                    }
                });
            });
            return Object.keys(map).sort((a, b) => map[b] - map[a]);
        },

        get filteredBarangPos() {
            let arr = this.filteredBarang;
            if (this.posKategori === 'favorit') {
                const urut = this.posFavoritUrutan;
                if (urut.length) {
                    arr = [...arr].sort((a, b) => {
                        const ia = urut.indexOf(String(a.id));
                        const ib = urut.indexOf(String(b.id));
                        return (ia === -1 ? 9999 : ia) - (ib === -1 ? 9999 : ib);
                    });
                }
            } else if (this.posKategori !== 'semua') {
                arr = arr.filter(b => this.kategoriBarang(b) === this.posKategori);
            }
            return arr;
        },

        get posBarangTampil() {
            return this.filteredBarangPos.slice(0, this.posLimit);
        },

        get posBarangSisa() {
            return Math.max(0, this.filteredBarangPos.length - this.posLimit);
        },

        setPosKategori(id) {
            this.posKategori = id;
            this.posLimit = 8;
        },

        muatLebihBanyak() {
            this.posLimit += 8;
        },

        get filteredBarangStok() {
            let arr = this.barangList;
            const q = this.barangQuery.trim().toLowerCase();
            if (q) {
                arr = arr.filter(b =>
                    String(b.nama).toLowerCase().includes(q) ||
                    String(b.kode).toLowerCase().includes(q) ||
                    String(b.rak).toLowerCase().includes(q)
                );
            }
            if (this.stockFilter === 'low') arr = arr.filter(b => b.stok <= b.minStok);
            return arr;
        },

        get recentTrx() {
            return [...this.transaksiList]
                .sort((a, b) => this.trxDate(b) - this.trxDate(a))
                .slice(0, 5);
        },

        get hasDemoData() {
            return this.transaksiList.some(t => t.demo) || this.pengeluaranList.some(e => e.demo);
        },

        /* =====================================================
           GRAFIK — DATA
           ===================================================== */
        get weeklySeries() {
            const arr = [];
            for (let i = 6; i >= 0; i--) {
                const d = new Date();
                d.setHours(0, 0, 0, 0);
                d.setDate(d.getDate() - i);
                arr.push(d);
            }
            return arr.map(d => {
                const key = this.dayKey(d);
                const trx = this.transaksiList.filter(t => this.dayKey(this.trxDate(t)) === key);
                return {
                    key: key,
                    label: d.toLocaleDateString('id-ID', { weekday: 'short' }),
                    omzet: trx.reduce((s, t) => s + (t.total || 0), 0),
                    laba: trx.reduce((s, t) => s + (t.laba || 0), 0)
                };
            });
        },

        get weeklyTotal() {
            return this.weeklySeries.reduce((s, d) => s + d.omzet, 0);
        },

        get kategoriBreakdown() {
            const map = { 'Produk ATK': 0, 'Layanan Cetak': 0, 'Cetak Foto': 0 };
            const labels = { Produk: 'Produk ATK', Layanan: 'Layanan Cetak', Foto: 'Cetak Foto' };
            this.transaksiList.forEach(t => {
                (t.items || []).forEach(it => {
                    const key = labels[this.itemKategori(it)] || 'Produk ATK';
                    map[key] += (it.harga || 0) * (it.qty || 0);
                });
            });
            const total = Object.values(map).reduce((s, v) => s + v, 0);
            const colors = { 'Produk ATK': '#6366f1', 'Layanan Cetak': '#10b981', 'Cetak Foto': '#f59e0b' };
            return Object.keys(map).map(label => ({
                label: label,
                value: map[label],
                color: colors[label],
                pct: total ? Math.round((map[label] / total) * 100) : 0
            }));
        },

        get laporanStart() {
            if (this.laporanPeriode === 'all') return 0;
            const d = new Date();
            d.setHours(0, 0, 0, 0);
            d.setDate(d.getDate() - (parseInt(this.laporanPeriode, 10) - 1));
            return d.getTime();
        },

        get laporanRangeLabel() {
            if (this.laporanPeriode === 'all') return 'Semua transaksi';
            return this.laporanPeriode + ' hari terakhir';
        },

        get laporanTrx() {
            const start = this.laporanStart;
            return this.transaksiList
                .filter(t => this.trxDate(t).getTime() >= start)
                .sort((a, b) => this.trxDate(b) - this.trxDate(a));
        },

        get laporanExp() {
            const start = this.laporanStart;
            return this.pengeluaranList
                .filter(e => this.expDate(e).getTime() >= start)
                .sort((a, b) => this.expDate(b) - this.expDate(a));
        },

        get laporanTotals() {
            const trx = this.laporanTrx;
            const omzet = trx.reduce((s, t) => s + (t.total || 0), 0);
            const diskon = trx.reduce((s, t) => s + (t.diskon || 0), 0);
            const labaKotor = trx.reduce((s, t) => s + (t.laba || 0), 0);
            const pengeluaran = this.laporanExp.reduce((s, e) => s + (e.nominal || 0), 0);
            const labaBersih = labaKotor - pengeluaran;
            return {
                omzet: omzet,
                diskon: diskon,
                labaKotor: labaKotor,
                pengeluaran: pengeluaran,
                labaBersih: labaBersih,
                trxCount: trx.length,
                margin: omzet ? (labaBersih / omzet) * 100 : 0
            };
        },

        get laporanSeries() {
            const days = this.laporanPeriode === '7' ? 7 : 30;
            const arr = [];
            for (let i = days - 1; i >= 0; i--) {
                const d = new Date();
                d.setHours(0, 0, 0, 0);
                d.setDate(d.getDate() - i);
                arr.push(d);
            }
            const start = arr[0].getTime();
            const trx = this.transaksiList.filter(t => this.trxDate(t).getTime() >= start);
            const exp = this.pengeluaranList.filter(e => this.expDate(e).getTime() >= start);
            return arr.map(d => {
                const key = this.dayKey(d);
                const dayTrx = trx.filter(t => this.dayKey(this.trxDate(t)) === key);
                const omzet = dayTrx.reduce((s, t) => s + (t.total || 0), 0);
                const laba = dayTrx.reduce((s, t) => s + (t.laba || 0), 0);
                const pengeluaran = exp.filter(e => this.dayKey(this.expDate(e)) === key)
                    .reduce((s, e) => s + (e.nominal || 0), 0);
                return {
                    label: days <= 7
                        ? d.toLocaleDateString('id-ID', { weekday: 'short' })
                        : d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
                    omzet: omzet,
                    laba: laba - pengeluaran,
                    pengeluaran: pengeluaran
                };
            });
        },

        get expenseBreakdown() {
            const colors = {
                'Belanja Stok': '#6366f1',
                'Operasional': '#f59e0b',
                'Gaji': '#f43f5e',
                'Listrik & Air': '#0ea5e9',
                'Lainnya': '#8b5cf6'
            };
            const map = {};
            this.laporanExp.forEach(e => {
                const k = e.kategori || 'Operasional';
                map[k] = (map[k] || 0) + (e.nominal || 0);
            });
            const total = Object.values(map).reduce((s, v) => s + v, 0);
            return Object.keys(map)
                .map(label => ({
                    label: label,
                    value: map[label],
                    color: colors[label] || '#94a3b8',
                    pct: total ? Math.round((map[label] / total) * 100) : 0
                }))
                .sort((a, b) => b.value - a.value);
        },

        /* =====================================================
           GRAFIK — CHART.JS
           ===================================================== */
        cssVar(name) {
            return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
        },

        hexA(hex, alpha) {
            const h = String(hex).replace('#', '');
            if (h.length !== 6) return 'rgba(99,102,241,' + alpha + ')';
            const r = parseInt(h.substring(0, 2), 16);
            const g = parseInt(h.substring(2, 4), 16);
            const b = parseInt(h.substring(4, 6), 16);
            return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
        },

        mountChart(id, config) {
            const el = document.getElementById(id);
            if (!el) return;
            window.__hnfCharts = window.__hnfCharts || {};
            if (window.__hnfCharts[id]) {
                try { window.__hnfCharts[id].destroy(); } catch (e) { /* abaikan */ }
            }
            window.__hnfCharts[id] = new Chart(el, config);
        },

        chartTooltip(textColor, surface, gridColor) {
            return {
                backgroundColor: surface,
                titleColor: textColor,
                bodyColor: textColor,
                borderColor: gridColor,
                borderWidth: 1,
                padding: 12,
                cornerRadius: 10,
                boxPadding: 4,
                titleFont: { family: "'Plus Jakarta Sans', sans-serif", size: 12, weight: '700' },
                bodyFont: { family: "'Plus Jakarta Sans', sans-serif", size: 12 }
            };
        },

        renderCharts() {
            if (typeof Chart === 'undefined' || !this.isLoggedIn) return;

            const accent = this.cssVar('--primary') || '#6366f1';
            const textColor = this.cssVar('--text-2') || '#475569';
            const gridColor = this.cssVar('--chart-grid') || 'rgba(148,163,184,.2)';
            const surface = this.cssVar('--surface') || '#ffffff';

            Chart.defaults.font.family = "'Plus Jakarta Sans', sans-serif";
            Chart.defaults.font.size = 11;
            Chart.defaults.color = textColor;

            if (this.activeTab === 'dashboard') {
                this.drawOmzetChart(accent, textColor, gridColor, surface);
                this.drawKategoriChart(accent, textColor, gridColor, surface);
            } else if (this.activeTab === 'laporan') {
                this.drawCashflowChart(accent, textColor, gridColor, surface);
                this.drawExpenseChart(accent, textColor, gridColor, surface);
            }
        },

        drawOmzetChart(accent, textColor, gridColor, surface) {
            const series = this.weeklySeries;
            this.mountChart('omzetChart', {
                type: 'line',
                data: {
                    labels: series.map(d => d.label),
                    datasets: [
                        {
                            label: 'Omzet',
                            data: series.map(d => d.omzet),
                            borderColor: accent,
                            backgroundColor: (context) => {
                                const chart = context.chart;
                                const area = chart.chartArea;
                                if (!area) return this.hexA(accent, 0.12);
                                const g = chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
                                g.addColorStop(0, this.hexA(accent, 0.32));
                                g.addColorStop(1, this.hexA(accent, 0.01));
                                return g;
                            },
                            fill: true,
                            tension: 0.42,
                            borderWidth: 2.6,
                            pointRadius: 0,
                            pointHoverRadius: 5,
                            pointHoverBackgroundColor: accent,
                            pointHoverBorderColor: surface,
                            pointHoverBorderWidth: 2
                        },
                        {
                            label: 'Laba Kotor',
                            data: series.map(d => d.laba),
                            borderColor: '#10b981',
                            borderDash: [5, 4],
                            fill: false,
                            tension: 0.42,
                            borderWidth: 2,
                            pointRadius: 0,
                            pointHoverRadius: 4
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: { mode: 'index', intersect: false },
                    plugins: {
                        legend: {
                            display: true,
                            position: 'top',
                            align: 'end',
                            labels: {
                                color: textColor,
                                usePointStyle: true,
                                pointStyle: 'circle',
                                boxWidth: 7,
                                boxHeight: 7,
                                padding: 16,
                                font: { size: 11, weight: '600' }
                            }
                        },
                        tooltip: {
                            ...this.chartTooltip(textColor, surface, gridColor),
                            callbacks: {
                                label: (ctx) => ' ' + ctx.dataset.label + ': Rp ' + this.formatRupiah(ctx.parsed.y)
                            }
                        }
                    },
                    scales: {
                        x: {
                            grid: { display: false },
                            border: { display: false },
                            ticks: { color: textColor, font: { size: 11, weight: '600' } }
                        },
                        y: {
                            beginAtZero: true,
                            grid: { color: gridColor },
                            border: { display: false },
                            ticks: {
                                color: textColor,
                                maxTicksLimit: 5,
                                callback: (v) => this.formatCompact(v)
                            }
                        }
                    }
                }
            });
        },

        drawKategoriChart(accent, textColor, gridColor, surface) {
            const data = this.kategoriBreakdown;
            const total = data.reduce((s, d) => s + d.value, 0);

            this.mountChart('kategoriChart', {
                type: 'doughnut',
                data: {
                    labels: data.map(d => d.label),
                    datasets: [{
                        data: data.map(d => d.value),
                        backgroundColor: data.map(d => d.color),
                        borderWidth: 0,
                        hoverOffset: 6,
                        spacing: 2,
                        borderRadius: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '70%',
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            ...this.chartTooltip(textColor, surface, gridColor),
                            callbacks: {
                                label: (ctx) => {
                                    const val = ctx.parsed;
                                    const pct = total ? Math.round((val / total) * 100) : 0;
                                    return ' Rp ' + this.formatRupiah(val) + ' (' + pct + '%)';
                                }
                            }
                        }
                    }
                },
                plugins: [{
                    id: 'hnfKategoriCenter',
                    afterDraw: (chart) => {
                        const area = chart.chartArea;
                        if (!area) return;
                        const x = (area.left + area.right) / 2;
                        const y = (area.top + area.bottom) / 2;
                        const ctx = chart.ctx;
                        ctx.save();
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillStyle = textColor;
                        ctx.font = "600 10px 'Plus Jakarta Sans', sans-serif";
                        ctx.fillText('TOTAL OMZET', x, y - 12);
                        ctx.fillStyle = accent;
                        ctx.font = "800 17px 'Plus Jakarta Sans', sans-serif";
                        ctx.fillText('Rp ' + this.formatCompact(total), x, y + 8);
                        ctx.restore();
                    }
                }]
            });
        },

        drawCashflowChart(accent, textColor, gridColor, surface) {
            const series = this.laporanSeries;
            this.mountChart('cashflowChart', {
                type: 'bar',
                data: {
                    labels: series.map(d => d.label),
                    datasets: [
                        {
                            type: 'bar',
                            label: 'Omzet',
                            data: series.map(d => d.omzet),
                            backgroundColor: this.hexA(accent, 0.85),
                            hoverBackgroundColor: accent,
                            borderRadius: 6,
                            maxBarThickness: 18
                        },
                        {
                            type: 'bar',
                            label: 'Pengeluaran',
                            data: series.map(d => d.pengeluaran),
                            backgroundColor: 'rgba(244,63,94,.75)',
                            hoverBackgroundColor: '#f43f5e',
                            borderRadius: 6,
                            maxBarThickness: 18
                        },
                        {
                            type: 'line',
                            label: 'Laba Bersih',
                            data: series.map(d => d.laba),
                            borderColor: '#10b981',
                            backgroundColor: '#10b981',
                            tension: 0.4,
                            borderWidth: 2.4,
                            pointRadius: 0,
                            pointHoverRadius: 4,
                            fill: false
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: { mode: 'index', intersect: false },
                    plugins: {
                        legend: {
                            position: 'top',
                            align: 'end',
                            labels: {
                                color: textColor,
                                usePointStyle: true,
                                pointStyle: 'circle',
                                boxWidth: 7,
                                boxHeight: 7,
                                padding: 14,
                                font: { size: 11, weight: '600' }
                            }
                        },
                        tooltip: {
                            ...this.chartTooltip(textColor, surface, gridColor),
                            callbacks: {
                                label: (ctx) => ' ' + ctx.dataset.label + ': Rp ' + this.formatRupiah(ctx.parsed.y)
                            }
                        }
                    },
                    scales: {
                        x: {
                            grid: { display: false },
                            border: { display: false },
                            ticks: {
                                color: textColor,
                                maxTicksLimit: 8,
                                maxRotation: 0,
                                font: { size: 10, weight: '600' }
                            }
                        },
                        y: {
                            beginAtZero: true,
                            grid: { color: gridColor },
                            border: { display: false },
                            ticks: {
                                color: textColor,
                                maxTicksLimit: 5,
                                callback: (v) => this.formatCompact(v)
                            }
                        }
                    }
                }
            });
        },

        drawExpenseChart(accent, textColor, gridColor, surface) {
            const data = this.expenseBreakdown;
            const total = data.reduce((s, d) => s + d.value, 0);

            this.mountChart('expenseChart', {
                type: 'doughnut',
                data: {
                    labels: data.length ? data.map(d => d.label) : ['Belum ada'],
                    datasets: [{
                        data: data.length ? data.map(d => d.value) : [1],
                        backgroundColor: data.length ? data.map(d => d.color) : ['#e2e8f0'],
                        borderWidth: 0,
                        hoverOffset: 6,
                        spacing: 2,
                        borderRadius: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '70%',
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            ...this.chartTooltip(textColor, surface, gridColor),
                            callbacks: {
                                label: (ctx) => {
                                    if (!data.length) return ' Belum ada pengeluaran';
                                    const val = ctx.parsed;
                                    const pct = total ? Math.round((val / total) * 100) : 0;
                                    return ' Rp ' + this.formatRupiah(val) + ' (' + pct + '%)';
                                }
                            }
                        }
                    }
                },
                plugins: [{
                    id: 'hnfExpenseCenter',
                    afterDraw: (chart) => {
                        const area = chart.chartArea;
                        if (!area) return;
                        const x = (area.left + area.right) / 2;
                        const y = (area.top + area.bottom) / 2;
                        const ctx = chart.ctx;
                        ctx.save();
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillStyle = textColor;
                        ctx.font = "600 10px 'Plus Jakarta Sans', sans-serif";
                        ctx.fillText('TOTAL BIAYA', x, y - 12);
                        ctx.fillStyle = '#f43f5e';
                        ctx.font = "800 16px 'Plus Jakarta Sans', sans-serif";
                        ctx.fillText('Rp ' + this.formatCompact(total), x, y + 8);
                        ctx.restore();
                    }
                }]
            });
        },

        /* =====================================================
           PERSISTENSI
           ===================================================== */
        persistBarang() {
            // Jangan menandai semua produk diperbarui; updatedAt diubah hanya saat produk benar-benar berubah.
            this.barangList = (this.barangList || []).map(b => ({
                ...b,
                updatedAt: (typeof b.updatedAt === 'number' && b.updatedAt > 0) ? b.updatedAt : 0
            }));
            localStorage.setItem(HNF.barang, JSON.stringify(this.barangList));
        },
        persistTrx() { localStorage.setItem(HNF.trx, JSON.stringify(this.transaksiList)); },
        persistExp() { localStorage.setItem(HNF.exp, JSON.stringify(this.pengeluaranList)); },

        /* =====================================================
           KASIR / POS
           ===================================================== */
        get cartSubtotal() {
            return this.cart.reduce((s, c) => s + (c.harga * c.qty), 0);
        },

        get diskonNominal() {
            if (!this.fiturDiskon) return 0;
            const subtotal = this.cartSubtotal;
            if (subtotal <= 0) return 0;
            const nilai = Number(this.diskonNilai) || 0;
            if (this.diskonTipe === 'persen') {
                const pct = Math.min(100, Math.max(0, nilai));
                return Math.round((subtotal * pct) / 100);
            }
            return Math.min(subtotal, Math.max(0, Math.round(nilai)));
        },

        get cartTotal() {
            return Math.max(0, this.cartSubtotal - this.diskonNominal);
        },

        get cartCount() {
            return this.cart.reduce((s, c) => s + c.qty, 0);
        },

        get kembalian() {
            return (Number(this.bayar) || 0) - this.cartTotal;
        },

        diskonTrxLabel(t) {
            if (!t || !t.diskon) return '';
            if (t.diskonTipe === 'persen') return ' (' + (Number(t.diskonNilai) || 0) + '%)';
            return '';
        },

        setDiskonTipe(tipe) {
            const next = tipe === 'nominal' ? 'nominal' : 'persen';
            if (this.diskonTipe === next) return;
            this.diskonTipe = next;
            this.diskonNilai = 0;
        },

        aturDiskonPersen(e) {
            const raw = String(e.target.value || '').replace(/\D/g, '').slice(0, 3);
            const num = raw ? Math.min(100, parseInt(raw, 10)) : 0;
            this.diskonNilai = num;
            e.target.value = raw === '' ? '' : String(num);
        },

        addToCart(item, satuan) {
            const isPack = satuan === 'pack';
            const harga = isPack ? item.hargaJualPack : item.hargaJualPcs;
            if (!harga || harga <= 0) {
                this.notify('Harga jual belum diatur untuk barang ini', 'error');
                return false;
            }
            const per = isPack ? (item.isiPack || 1) : 1;
            const reserved = this.cart
                .filter(c => c.id === item.id)
                .reduce((s, c) => s + (c.qtyPcsPotong || 0) * c.qty, 0);

            if (reserved + per > item.stok) {
                this.notify('Stok tidak mencukupi', 'error');
                return false;
            }

            const lineId = item.id + '-' + satuan;
            const existing = this.cart.find(c => c.lineId === lineId);
            if (existing) {
                existing.qty += 1;
            } else {
                this.cart.push({
                    lineId: lineId,
                    id: item.id,
                    nama: item.nama + (isPack ? ' (Pack)' : ''),
                    harga: harga,
                    qty: 1,
                    satuan: isPack ? 'pack' : 'pcs',
                    modal: (item.hargaBeliPcs || 0) * per,
                    kategori: 'Produk',
                    qtyPcsPotong: per
                });
            }
            return true;
        },

        /* =====================================================
           SCAN BARCODE (KAMERA + INPUT MANUAL / USB SCANNER)
           ===================================================== */
        openScanModal() {
            this.showScanModal = true;
            this.scanCode = '';
            this.scanError = '';
            this.scanFeedback = '';
            this.scanKameraStatus = 'off';
            this.scanKameraMsg = '';
            this.scanLastCode = '';
            this.scanLastSeenAt = 0;
            this.$nextTick(() => {
                setTimeout(() => {
                    if (!this.showScanModal) return;
                    if (this.$refs.scanInput) this.$refs.scanInput.focus();
                    this.mulaiScanKamera();
                }, 280);
            });
        },

        closeScanModal() {
            this.showScanModal = false;
            this.stopScanKamera();
            if (document.activeElement && typeof document.activeElement.blur === 'function') {
                document.activeElement.blur();
            }
        },

        async mulaiScanKamera() {
            if (!this.showScanModal || hnfScanInstance || hnfScanStarting) return;
            await hnfScanCleanup.catch(() => {});
            if (!this.showScanModal || hnfScanInstance || hnfScanStarting) return;

            if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
                this.scanKameraStatus = 'error';
                this.scanKameraMsg = 'Kamera tidak didukung browser ini. Gunakan input kode manual.';
                return;
            }
            if (typeof window.Html5Qrcode === 'undefined') {
                this.scanKameraStatus = 'error';
                this.scanKameraMsg = 'Fitur kamera belum termuat. Periksa koneksi atau gunakan input kode manual.';
                return;
            }

            let instance = null;
            try {
                hnfScanStarting = true;
                this.scanKameraStatus = 'starting';
                this.scanKameraMsg = 'Menyalakan kamera...';

                const F = window.Html5QrcodeSupportedFormats || {};
                const formats = [
                    F.QR_CODE, F.CODE_128, F.CODE_39, F.CODE_93, F.CODABAR,
                    F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.ITF, F.DATA_MATRIX
                ].filter(v => v !== undefined);

                instance = new window.Html5Qrcode('scanReader', {
                    verbose: false,
                    formatsToSupport: formats.length ? formats : undefined,
                    experimentalFeatures: { useBarCodeDetectorIfSupported: true }
                });
                hnfScanInstance = instance;

                await instance.start(
                    { facingMode: 'environment' },
                    {
                        fps: 10,
                        qrbox: (vw, vh) => {
                            const w = Math.max(140, Math.floor(vw * 0.78));
                            const h = Math.max(80, Math.min(Math.floor(vh * 0.42), 160));
                            return {
                                width: Math.min(w, Math.max(120, vw - 24)),
                                height: Math.min(h, Math.max(70, vh - 24))
                            };
                        },
                        aspectRatio: 1.5
                    },
                    (text) => this.handleScanCamera(text),
                    () => this.handleScanMiss()
                );

                hnfScanStarting = false;
                if (!this.showScanModal || hnfScanInstance !== instance) {
                    try { await instance.stop(); } catch (e) { /* abaikan */ }
                    try { instance.clear(); } catch (e) { /* abaikan */ }
                    return;
                }
                this.scanKameraStatus = 'on';
                this.scanKameraMsg = 'Kamera aktif — arahkan barcode ke dalam kotak.';
            } catch (err) {
                hnfScanStarting = false;
                if (hnfScanInstance === instance) hnfScanInstance = null;
                if (instance) {
                    try { await instance.stop(); } catch (e) { /* abaikan */ }
                    try { instance.clear(); } catch (e) { /* abaikan */ }
                }
                this.scanKameraStatus = 'error';
                this.scanKameraMsg = 'Kamera tidak dapat diakses. Izinkan akses kamera atau gunakan input kode manual.';
            }
        },

        stopScanKamera() {
            const instance = hnfScanInstance;
            hnfScanInstance = null;
            hnfScanStarting = false;
            this.scanKameraStatus = 'off';
            if (!instance) return;
            hnfScanCleanup = (async () => {
                try { await instance.stop(); } catch (e) { /* abaikan */ }
                try { instance.clear(); } catch (e) { /* abaikan */ }
            })();
        },

        handleScanCamera(text) {
            const code = String(text || '').trim();
            if (!code) return;
            const now = Date.now();
            this.scanLastSeenAt = now;
            const low = code.toLowerCase();
            if (low === this.scanLastCode) return;
            this.scanLastCode = low;
            this.prosesScanCode(code, true);
        },

        handleScanMiss() {
            if (this.scanLastCode && Date.now() - this.scanLastSeenAt > 1400) {
                this.scanLastCode = '';
            }
        },

        submitScanCode() {
            this.prosesScanCode(this.scanCode, false);
        },

        prosesScanCode(raw, fromCamera) {
            const code = String(raw || '').trim();
            if (!code) {
                this.scanError = 'Masukkan kode barang terlebih dahulu.';
                this.scanFeedback = '';
                return;
            }
            const barang = this.barangList.find(
                b => String(b.kode || '').trim().toLowerCase() === code.toLowerCase()
            );
            if (!barang) {
                this.scanError = 'Kode "' + code + '" tidak ditemukan.';
                this.scanFeedback = '';
                return;
            }
            if (barang.stok <= 0) {
                this.scanError = barang.nama + ' sedang habis (stok 0).';
                this.scanFeedback = '';
                return;
            }
            const ok = this.addToCart(barang, 'pcs');
            if (!ok) {
                this.scanError = 'Gagal menambahkan ' + barang.nama + ' ke keranjang.';
                this.scanFeedback = '';
                return;
            }
            this.scanError = '';
            this.scanFeedback = barang.nama + ' masuk keranjang (+1 pcs)';
            if (!fromCamera) {
                this.scanCode = '';
                this.$nextTick(() => {
                    if (this.$refs.scanInput) this.$refs.scanInput.focus();
                });
            }
        },

        ubahQty(index, delta) {
            const item = this.cart[index];
            if (!item) return;
            if (delta > 0) {
                const barang = this.barangList.find(b => b.id === item.id);
                if (barang) {
                    const reserved = this.cart.reduce((s, c) =>
                        s + (c.id === item.id ? (c.qtyPcsPotong || 0) * c.qty : 0), 0);
                    if (reserved + (item.qtyPcsPotong || 0) > barang.stok) {
                        this.notify('Melebihi stok tersedia', 'error');
                        return;
                    }
                }
            }
            item.qty += delta;
            if (item.qty <= 0) this.cart.splice(index, 1);
        },

        removeFromCart(index) {
            this.cart.splice(index, 1);
        },

        openJasaModal(jenis) {
            const map = {
                fc1: ['Fotocopy 1 Muka', this.tarifs.fc1],
                fc2: ['Fotocopy 2 Muka', this.tarifs.fc2],
                bw: ['Cetak Dokumen B/W', this.tarifs.bw],
                warna: ['Cetak Dokumen Warna', this.tarifs.warna]
            };
            const data = map[jenis] || map.fc1;
            this.jasaForm = { jenis: jenis, nama: data[0], harga: data[1], qty: 1 };
            this.showJasaModal = true;
        },

        confirmJasa() {
            const qty = Math.max(1, parseInt(this.jasaForm.qty, 10) || 1);
            this.cart.push({
                lineId: 'jasa-' + Date.now(),
                id: 'jasa_' + Date.now(),
                nama: this.jasaForm.nama,
                harga: this.jasaForm.harga,
                qty: qty,
                satuan: 'lbr',
                modal: 0,
                kategori: 'Layanan',
                qtyPcsPotong: 0
            });
            this.showJasaModal = false;
        },

        openFotoModal() {
            this.fotoQty = 1;
            this.showFotoModal = true;
        },

        addFotoToCart() {
            const qty = Math.max(1, parseInt(this.fotoQty, 10) || 1);
            const harga = this.fotoTarifList[this.fotoUkuran] || 0;
            if (harga <= 0) {
                this.notify('Tarif foto belum diatur', 'error');
                return;
            }
            this.cart.push({
                lineId: 'foto-' + Date.now(),
                id: 'foto_' + Date.now(),
                nama: 'Cetak Foto ' + String(this.fotoUkuran).toUpperCase(),
                harga: harga,
                qty: qty,
                satuan: 'lbr',
                modal: 0,
                kategori: 'Foto',
                qtyPcsPotong: 0
            });
            this.showFotoModal = false;
        },

        prosesTransaksi() {
            if (!this.cart.length) return;
            if (this.cloudIsConnected() && this.cloudReadOnly) {
                this.notify('Langganan cloud habis. Aplikasi baca-saja.', 'error');
                return;
            }
            const subtotal = this.cartSubtotal;
            const diskon = this.diskonNominal;
            const total = this.cartTotal;
            const dibayar = Number(this.bayar) || 0;
            if (dibayar < total) {
                this.notify('Uang diterima belum mencukupi', 'error');
                return;
            }

            const now = new Date();
            const nowMs = now.getTime();
            const trxId = this.newId('TRX');
            const affectedProducts = [];
            const stockMoves = [];
            const oversold = [];
            const itemMeta = {};
            this.cart.forEach((c, idx) => {
                if (c.qtyPcsPotong > 0) {
                    const barang = this.barangList.find(b => b.id === c.id);
                    if (barang) {
                        const qtyPcs = c.qty * c.qtyPcsPotong;
                        const before = Number(barang.stok) || 0;
                        // Jangan potong ke 0: oversell offline harus terlihat minus/oversold.
                        barang.stok = before - qtyPcs;
                        barang.updatedAt = nowMs;
                        itemMeta[idx] = { stokSebelum: before, stokSesudah: barang.stok };
                        if (barang.stok < 0) oversold.push({ productId: barang.id, productName: barang.nama, qty: qtyPcs });
                        affectedProducts.push(barang);
                        const move = this.cloudStockMovePayload(barang.id, -qtyPcs, 'sale', trxId, nowMs);
                        stockMoves.push(move);
                    }
                }
            });

            const items = this.cart.map((c, idx) => ({ ...c, ...(itemMeta[idx] || {}) }));
            const laba = items.reduce((s, c) => s + ((c.harga - c.modal) * c.qty), 0) - diskon;

            const trx = {
                id: trxId,
                ts: nowMs,
                clientTs: nowMs,
                effectiveTs: this.cloudEffectiveTs(nowMs),
                deviceId: this.localDeviceId(),
                waktu: now.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
                kasir: this.currentUserName,
                items: items,
                subtotal: subtotal,
                diskon: diskon,
                diskonTipe: diskon > 0 ? this.diskonTipe : null,
                diskonNilai: diskon > 0
                    ? (this.diskonTipe === 'nominal' ? diskon : (Number(this.diskonNilai) || 0))
                    : 0,
                total: total,
                bayar: dibayar,
                kembalian: dibayar - total,
                laba: laba,
                ringkasan: items.map(c => c.qty + 'x ' + c.nama).join(', '),
                storeSnapshot: {
                    storeName: this.storeName,
                    storeAddress: this.storeAddress,
                    storePhone: this.storePhone,
                    storeFooter: this.storeFooter
                }
            };

            this.lastTrx = trx;
            this.transaksiList.unshift(trx);
            this.persistBarang();
            this.persistTrx();

            // Masukkan perubahan ke outbox lokal; tidak menunggu timer cloud.
            affectedProducts.forEach(b => this.cloudQueueProduct(b));
            stockMoves.forEach(m => this.outboxEnqueue('stock_move', 'upsert', m.id, m));
            this.cloudQueueTransaction(trx);

            if (oversold.length) {
                trx.oversold = true;
                oversold.forEach(o => this.konflikAdd({
                    trxId: trx.id,
                    productId: o.productId,
                    productName: o.productName,
                    qty: o.qty,
                    reason: 'stok_minus',
                    effectiveTs: trx.effectiveTs,
                    deviceId: trx.deviceId
                }));
                this.persistTrx();
            }

            this.cart = [];
            this.bayar = 0;
            this.diskonTipe = 'persen';
            this.diskonNilai = 0;
            this.showSuccess = true;
            this.notify(oversold.length ? 'Transaksi disimpan — stok minus, cek Konflik Stok' : 'Transaksi berhasil disimpan', oversold.length ? 'info' : 'success');
            this.$nextTick(() => {
                this.renderCharts();
                if (this.printer && this.printer.autoPrint) {
                    setTimeout(() => this.cetakStruk(trx.id), 220);
                }
            });
        },

        /* =====================================================
           BARANG
           ===================================================== */
        isKodeGanda(kode, id) {
            const key = String(kode || '').trim().toLowerCase();
            if (!key) return false;
            return (this.barangList || []).some(b =>
                String(b.id) !== String(id) && String(b.kode || '').trim().toLowerCase() === key
            );
        },

        formatAngkaQty(n) {
            return (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('id-ID', { maximumFractionDigits: 2 });
        },

        /* =====================================================
           FORM BARANG (TAMBAH / EDIT)
           ===================================================== */
        get barangIsiPack() {
            return Math.max(1, Number(this.barangForm.isiPack) || 1);
        },

        get barangStokPcs() {
            const n = Math.max(0, Number(this.barangForm.stok) || 0);
            return this.stokUnit === 'pack' ? n * this.barangIsiPack : n;
        },

        get barangModalPcs() {
            const v = Math.max(0, Number(this.barangForm.hargaBeli) || 0);
            return this.modalUnit === 'pack' ? v / this.barangIsiPack : v;
        },

        get barangModalPack() {
            const v = Math.max(0, Number(this.barangForm.hargaBeli) || 0);
            return this.modalUnit === 'pack' ? v : v * this.barangIsiPack;
        },

        get barangUntungPack() {
            return (Number(this.barangForm.hargaJualPack) || 0) - this.barangModalPack;
        },

        get barangMarginPackPersen() {
            const modal = this.barangModalPack;
            if (modal <= 0) return 0;
            return (this.barangUntungPack / modal) * 100;
        },

        get barangRingkasanPack() {
            const modal = this.barangModalPack;
            const jual = Number(this.barangForm.hargaJualPack) || 0;
            if (modal <= 0 || jual <= 0) return 'Isi harga modal dan harga jual / pack untuk melihat estimasi untung';
            const untung = this.barangUntungPack;
            const label = untung >= 0 ? 'untung' : 'rugi';
            const mStr = Math.round(Math.abs(this.barangMarginPackPersen)).toLocaleString('id-ID');
            return 'Per pack: ' + label + ' Rp ' + this.formatRupiah(Math.abs(Math.round(untung))) + ' · margin ' + mStr + '% dari modal';
        },

        get barangMarginPackClass() {
            const modal = this.barangModalPack;
            const jual = Number(this.barangForm.hargaJualPack) || 0;
            if (modal <= 0 || jual <= 0) return 'neutral';
            return this.barangUntungPack >= 0 ? 'profit' : 'loss';
        },

        get barangInfoHematPack() {
            if (!this.jualPcs) return '';
            const pack = Number(this.barangForm.hargaJualPack) || 0;
            const isi = this.barangIsiPack;
            const eceran = (Number(this.barangForm.hargaJualPcs) || 0) * isi;
            if (pack <= 0 || eceran <= 0 || isi <= 1) return '';
            const selisih = ((eceran - pack) / eceran) * 100;
            if (Math.abs(selisih) < 0.5) return 'Harga pack sama dengan beli eceran ' + isi + ' pcs';
            const pct = Math.round(Math.abs(selisih));
            return selisih > 0
                ? pct + '% lebih murah dari beli eceran ' + isi + ' pcs'
                : pct + '% lebih mahal dari beli eceran ' + isi + ' pcs';
        },

        get barangUntungPcs() {
            return (Number(this.barangForm.hargaJualPcs) || 0) - this.barangModalPcs;
        },

        get barangMarginPcsPersen() {
            const modal = this.barangModalPcs;
            if (modal <= 0) return 0;
            return (this.barangUntungPcs / modal) * 100;
        },

        get barangPillPcs() {
            if (this.barangModalPcs <= 0) return '';
            const untung = this.barangUntungPcs;
            const label = untung >= 0 ? 'Untung' : 'Rugi';
            return label + ' Rp ' + this.formatRupiah(Math.abs(Math.round(untung))) + ' · ' + Math.round(Math.abs(this.barangMarginPcsPersen)) + '%';
        },

        get barangPillPcsClass() {
            return this.barangUntungPcs >= 0 ? 'profit' : 'loss';
        },

        get barangSaranPcs() {
            const pack = Number(this.barangForm.hargaJualPack) || 0;
            const isi = this.barangIsiPack;
            if (pack <= 0 || isi <= 0) return 'Isi harga jual / pack untuk melihat saran harga eceran per pcs.';
            const raw = pack / isi;
            const s1 = Math.ceil(raw / 500) * 500;
            const s2 = Math.ceil(raw / 1000) * 1000;
            const rawFmt = Math.round(raw).toLocaleString('id-ID');
            const packFmt = this.formatRupiah(pack);
            if (s1 === s2) return 'Saran: ' + packFmt + ' ÷ ' + isi + ' ≈ ' + rawFmt + ', bulatkan ke ' + this.formatRupiah(s1);
            return 'Saran: ' + packFmt + ' ÷ ' + isi + ' ≈ ' + rawFmt + ', bulatkan ke ' + this.formatRupiah(s1) + ' atau ' + this.formatRupiah(s2);
        },

        openBarangModal() {
            this.isEditBarang = false;
            this.barangForm = {
                id: null, kode: '', nama: '', rak: '', stok: 0, minStok: 5,
                isiPack: 12, isiDus: '', hargaBeli: 0, hargaJualPack: 0, hargaJualPcs: 0
            };
            this.stokUnit = 'pack';
            this.modalUnit = 'pack';
            this.jualPcs = true;
            this.showBarangModal = true;
        },

        editBarang(item) {
            const isi = Math.max(1, Number(item.isiPack) || 1);
            const hargaBeliPcs = Number(item.hargaBeliPcs) || 0;
            const jualPcs = Number(item.hargaJualPcs) || 0;
            const jualPack = Number(item.hargaJualPack) || 0;
            this.isEditBarang = true;
            this.barangForm = {
                id: item.id,
                kode: item.kode || '',
                nama: item.nama || '',
                rak: item.rak === '-' ? '' : (item.rak || ''),
                stok: Math.max(0, Number(item.stok) || 0),
                minStok: Number(item.minStok) || 0,
                isiPack: isi,
                isiDus: item.isiDus || '',
                hargaBeli: hargaBeliPcs * isi,
                hargaJualPack: jualPack > 0 ? jualPack : (isi === 1 ? jualPcs : 0),
                hargaJualPcs: jualPcs
            };
            this.stokUnit = 'pcs';
            this.modalUnit = 'pack';
            this.jualPcs = jualPcs > 0 ? true : (jualPack > 0 ? false : true);
            this.showBarangModal = true;
        },

        setStokUnit(unit) {
            if (this.stokUnit === unit) return;
            const pcs = this.barangStokPcs;
            this.stokUnit = unit;
            this.barangForm.stok = unit === 'pack'
                ? Math.round((pcs / this.barangIsiPack) * 100) / 100
                : Math.round(pcs * 100) / 100;
        },

        setModalUnit(unit) {
            if (this.modalUnit === unit) return;
            const pcs = this.barangModalPcs;
            this.modalUnit = unit;
            this.barangForm.hargaBeli = unit === 'pack'
                ? Math.round(pcs * this.barangIsiPack)
                : Math.round(pcs);
        },

        inputIsiPack(e) {
            const raw = String(e.target.value || '').replace(/\D/g, '').slice(0, 4);
            e.target.value = raw;
            const num = parseInt(raw, 10);
            this.barangForm.isiPack = Number.isFinite(num) && num > 0 ? num : 1;
        },

        inputIsiDus(e) {
            const raw = String(e.target.value || '').replace(/\D/g, '').slice(0, 3);
            e.target.value = raw;
            this.barangForm.isiDus = raw === '' ? '' : parseInt(raw, 10);
        },

        inputHargaBeli(e) {
            this.formatRupiahInput(e, this.barangForm, 'hargaBeli');
        },

        inputHargaJualPack(e) {
            this.formatRupiahInput(e, this.barangForm, 'hargaJualPack');
        },

        inputHargaJualPcs(e) {
            this.formatRupiahInput(e, this.barangForm, 'hargaJualPcs');
        },

        toggleJualPcs() {
            this.jualPcs = !this.jualPcs;
            if (this.jualPcs && !(Number(this.barangForm.hargaJualPcs) > 0)) {
                const pack = Number(this.barangForm.hargaJualPack) || 0;
                if (pack > 0) {
                    const raw = pack / this.barangIsiPack;
                    this.barangForm.hargaJualPcs = Math.ceil(raw / 500) * 500;
                }
            }
        },

        saveBarang() {
            if (this.cloudIsConnected() && this.cloudReadOnly) { this.notify('Langganan cloud habis. Aplikasi baca-saja.', 'error'); return; }
            const f = this.barangForm;
            if (!String(f.nama || '').trim()) {
                this.notify('Nama barang wajib diisi', 'error');
                return;
            }
            const isiPack = Math.max(1, Number(f.isiPack) || 1);
            const stokPcs = Math.max(0, Math.round(this.stokUnit === 'pack'
                ? (Number(f.stok) || 0) * isiPack
                : (Number(f.stok) || 0)));
            const isiDus = f.isiDus === '' || f.isiDus == null
                ? 0
                : Math.max(0, parseInt(f.isiDus, 10) || 0);
            const nowMs = Date.now();
            const data = {
                id: f.id != null ? f.id : this.newId('BRG'),
                kode: String(f.kode || '').trim() || 'BRG' + String(nowMs).slice(-6),
                nama: String(f.nama).trim(),
                rak: String(f.rak || '-').trim(),
                stok: stokPcs,
                minStok: Math.max(0, Number(f.minStok) || 0),
                hargaBeliPcs: Math.max(0, Math.round(this.barangModalPcs)),
                hargaJualPcs: this.jualPcs ? Math.max(0, Number(f.hargaJualPcs) || 0) : 0,
                hargaJualPack: Math.max(0, Number(f.hargaJualPack) || 0),
                isiPack: isiPack,
                isiDus: isiDus,
                updatedAt: nowMs
            };

            if (this.isEditBarang) {
                const index = this.barangList.findIndex(b => b.id === data.id);
                if (index > -1) this.barangList[index] = data;
            } else {
                data.id = data.id || this.newId('BRG');
                this.barangList.push(data);
            }

            this.persistBarang();
            const saved = this.barangList.find(b => String(b.id) === String(data.id)) || data;
            this.cloudQueueProduct(saved);
            this.showBarangModal = false;
            this.notify(this.isEditBarang ? 'Barang berhasil diperbarui' : 'Barang baru ditambahkan');
        },

        /* =====================================================
           BARANG MASUK (RESTOK)
           ===================================================== */
        get restokBarang() {
            if (this.restokBarangId == null) return null;
            return this.barangList.find(b => b.id === this.restokBarangId) || null;
        },

        get restokSaran() {
            const selected = this.restokBarang;
            const q = String(this.restokQuery || '').trim().toLowerCase();
            if (selected && q === String(selected.nama || '').trim().toLowerCase()) return [];
            return this.barangList.filter(b => {
                if (!q) return true;
                return String(b.nama || '').toLowerCase().includes(q) || String(b.kode || '').toLowerCase().includes(q);
            }).slice(0, 6);
        },

        get restokIsiPack() {
            const b = this.restokBarang;
            return Math.max(1, Number(b && b.isiPack) || 1);
        },

        get restokQtyPcs() {
            const n = Math.max(0, Number(this.restokQty) || 0);
            return this.restokQtyUnit === 'pack' ? n * this.restokIsiPack : n;
        },

        get restokHargaPcs() {
            const v = Math.max(0, Number(this.restokHarga) || 0);
            return this.restokHargaUnit === 'pack' ? v / this.restokIsiPack : v;
        },

        get restokHargaSatuanQty() {
            const perPcs = Math.max(0, this.restokHargaPcs);
            return this.restokQtyUnit === 'pack'
                ? Math.round(perPcs * this.restokIsiPack)
                : Math.round(perPcs);
        },

        get restokTotal() {
            return Math.max(0, Number(this.restokQty) || 0) * this.restokHargaSatuanQty;
        },

        get restokTotalJudul() {
            return 'Total belanja (' + this.formatAngkaQty(this.restokQty) + ' × Rp ' + this.formatRupiah(this.restokHargaSatuanQty) + ')';
        },

        get restokTerimaLabel() {
            return '= ' + this.formatAngkaQty(this.restokQtyPcs) + ' pcs masuk ke stok';
        },

        get restokHargaPcsLabel() {
            return '= Rp ' + this.formatRupiah(Math.round(this.restokHargaPcs)) + ' / pcs';
        },

        get restokStokSekarangLabel() {
            const b = this.restokBarang;
            if (!b) return '';
            const stok = Math.max(0, Number(b.stok) || 0);
            const isi = Math.max(1, Number(b.isiPack) || 1);
            return isi > 1
                ? 'Stok sekarang ' + this.formatAngkaQty(stok) + ' pcs (' + this.formatAngkaQty(stok / isi) + ' pack)'
                : 'Stok sekarang ' + this.formatAngkaQty(stok) + ' pcs';
        },

        get restokModalTerakhirLabel() {
            const b = this.restokBarang;
            if (!b) return '';
            const isi = Math.max(1, Number(b.isiPack) || 1);
            return 'Modal terakhir Rp ' + this.formatRupiah(Math.round((Number(b.hargaBeliPcs) || 0) * isi)) + ' / pack';
        },

        get restokStokSetelah() {
            const b = this.restokBarang;
            return (b ? Math.max(0, Number(b.stok) || 0) : 0) + this.restokQtyPcs;
        },

        get restokStokAkhirLabel() {
            const b = this.restokBarang;
            const lama = b ? Math.max(0, Number(b.stok) || 0) : 0;
            const masuk = this.restokQtyPcs;
            const total = lama + masuk;
            const isi = this.restokIsiPack;
            const pack = isi > 1 ? ' (' + this.formatAngkaQty(total / isi) + ' pack)' : '';
            return this.formatAngkaQty(lama) + ' + ' + this.formatAngkaQty(masuk) + ' = ' + this.formatAngkaQty(total) + ' pcs' + pack;
        },

        get restokModalLamaPcs() {
            const b = this.restokBarang;
            return b ? Math.max(0, Number(b.hargaBeliPcs) || 0) : 0;
        },

        get restokModalBaruPcs() {
            return Math.max(0, Math.round(this.restokHargaPcs));
        },

        get restokModalBerubah() {
            const b = this.restokBarang;
            if (!b || this.restokHarga <= 0) return false;
            return this.restokModalBaruPcs !== Math.round(this.restokModalLamaPcs);
        },

        get restokInfoModal() {
            const b = this.restokBarang;
            if (!b || this.restokHarga <= 0) return '';
            const lama = Math.round(this.restokModalLamaPcs);
            const baru = this.restokModalBaruPcs;
            if (lama <= 0) return 'Modal tercatat: Rp ' + this.formatRupiah(baru) + ' / pcs';
            if (baru === lama) return '';
            return (baru > lama ? 'Modal naik: Rp ' : 'Modal turun: Rp ') + this.formatRupiah(lama) + ' menjadi Rp ' + this.formatRupiah(baru) + ' / pcs';
        },

        get restokInfoJual() {
            const b = this.restokBarang;
            if (!b || this.restokHarga <= 0) return '';
            const modal = this.restokHargaPcs;
            const isi = this.restokIsiPack;
            const parts = [];
            const jualPcs = Number(b.hargaJualPcs) || 0;
            if (jualPcs > 0) {
                const u = jualPcs - modal;
                const pct = modal > 0 ? Math.round(Math.abs(u / modal) * 100) : 0;
                parts.push('Harga jual eceran Rp ' + this.formatRupiah(jualPcs) + ' ' + (u >= 0 ? 'masih untung' : 'rugi') + ' Rp ' + this.formatRupiah(Math.abs(Math.round(u))) + ' (' + pct + '%).');
            }
            const jualPack = Number(b.hargaJualPack) || 0;
            if (jualPack > 0) {
                const u = jualPack - modal * isi;
                parts.push('Harga pack Rp ' + this.formatRupiah(jualPack) + ' ' + (u >= 0 ? 'untung' : 'rugi') + ' Rp ' + this.formatRupiah(Math.abs(Math.round(u))) + '.');
            }
            return parts.join(' ');
        },

        get restokAdaRugi() {
            const b = this.restokBarang;
            if (!b || this.restokHarga <= 0) return false;
            const modal = this.restokHargaPcs;
            const isi = this.restokIsiPack;
            const jualPcs = Number(b.hargaJualPcs) || 0;
            const jualPack = Number(b.hargaJualPack) || 0;
            return (jualPcs > 0 && jualPcs < modal) || (jualPack > 0 && jualPack < modal * isi);
        },

        get restokTampilInfo() {
            return !!this.restokBarang && this.restokHarga > 0 && (!!this.restokInfoModal || (!!this.restokInfoJual && this.restokAdaRugi));
        },

        openRestokModal(item) {
            this.restokBarangId = null;
            this.restokQuery = '';
            this.restokSuggestOpen = false;
            this.restokQty = 0;
            this.restokQtyUnit = 'pack';
            this.restokHarga = 0;
            this.restokHargaUnit = 'pack';
            this.restokCatatan = '';
            if (item) this.pilihBarangRestok(item.id);
            this.showRestokModal = true;
            this.$nextTick(() => {
                if (!item && this.$refs.restokSearch) setTimeout(() => this.$refs.restokSearch && this.$refs.restokSearch.focus(), 180);
            });
        },

        closeRestokModal() {
            this.showRestokModal = false;
            this.restokSuggestOpen = false;
        },

        restokOnInput() {
            this.restokSuggestOpen = true;
            const b = this.restokBarang;
            if (b) {
                const q = String(this.restokQuery || '').trim().toLowerCase();
                if (q !== String(b.nama || '').toLowerCase() && q !== String(b.kode || '').toLowerCase()) {
                    this.restokBarangId = null;
                    this.restokHarga = 0;
                    this.restokQty = 0;
                }
            }
        },

        pilihBarangRestok(id) {
            const b = this.barangList.find(x => x.id === id);
            if (!b) return;
            const isi = Math.max(1, Number(b.isiPack) || 1);
            this.restokBarangId = b.id;
            this.restokQuery = b.nama;
            this.restokSuggestOpen = false;
            this.restokQty = 0;
            this.restokHarga = 0;
            this.restokQtyUnit = isi > 1 ? 'pack' : 'pcs';
            this.restokHargaUnit = isi > 1 ? 'pack' : 'pcs';
        },

        pilihSaranRestokPertama() {
            if (!this.restokBarang && this.restokSaran.length) this.pilihBarangRestok(this.restokSaran[0].id);
            else this.restokSuggestOpen = false;
        },

        setRestokQtyUnit(unit) {
            if (this.restokQtyUnit === unit) return;
            const pcs = this.restokQtyPcs;
            this.restokQtyUnit = unit;
            this.restokQty = unit === 'pack'
                ? Math.round((pcs / this.restokIsiPack) * 100) / 100
                : Math.round(pcs * 100) / 100;
        },

        setRestokHargaUnit(unit) {
            if (this.restokHargaUnit === unit) return;
            const pcs = this.restokHargaPcs;
            this.restokHargaUnit = unit;
            this.restokHarga = unit === 'pack'
                ? Math.round(pcs * this.restokIsiPack)
                : Math.round(pcs);
        },

        inputRestokHarga(e) {
            this.formatRupiahInput(e, this, 'restokHarga');
        },

        saveRestok() {
            if (this.cloudIsConnected() && this.cloudReadOnly) { this.notify('Langganan cloud habis. Aplikasi baca-saja.', 'error'); return; }
            const b = this.restokBarang;
            if (!b) {
                this.notify('Pilih barang terlebih dahulu', 'error');
                return;
            }
            const qtyPcs = this.restokQtyPcs;
            if (!(qtyPcs > 0)) {
                this.notify('Jumlah beli harus lebih dari 0', 'error');
                return;
            }
            if (!(this.restokHarga > 0) || !(this.restokHargaPcs > 0)) {
                this.notify('Harga beli harus lebih dari 0', 'error');
                return;
            }
            const modalBaruPcs = Math.max(0, Math.round(this.restokHargaPcs));
            const totalBelanja = Math.round(this.restokTotal);
            const nowMs = Date.now();
            const updated = {
                ...b,
                stok: Math.max(0, Number(b.stok) || 0) + qtyPcs,
                hargaBeliPcs: modalBaruPcs,
                updatedAt: nowMs
            };
            const index = this.barangList.findIndex(x => x.id === b.id);
            if (index > -1) this.barangList[index] = updated;
            this.persistBarang();

            const now = new Date();
            const catatan = String(this.restokCatatan || '').trim();
            const expId = this.newId('EXP');
            const exp = {
                id: expId,
                ts: nowMs,
                clientTs: nowMs,
                effectiveTs: this.cloudEffectiveTs(nowMs),
                deviceId: this.localDeviceId(),
                waktu: now.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
                ket: 'Restok ' + b.nama + ' (' + this.formatAngkaQty(this.restokQty) + ' ' + this.restokQtyUnit + ')' + (catatan ? ' — ' + catatan : ''),
                nominal: totalBelanja,
                kategori: 'Belanja Stok'
            };
            this.pengeluaranList.unshift(exp);
            this.persistExp();

            this.cloudQueueProduct(updated);
            const move = this.cloudStockMovePayload(b.id, qtyPcs, 'restock', expId, nowMs);
            this.outboxEnqueue('stock_move', 'upsert', move.id, move);
            this.cloudQueueExpense(exp);
            this.showRestokModal = false;
            this.notify('Stok ' + b.nama + ' bertambah ' + this.formatAngkaQty(qtyPcs) + ' pcs');
        },

        hapusBarang(id) {
            const barang = this.barangList.find(b => b.id === id);
            this.askConfirm('Hapus barang?', '"' + (barang ? barang.nama : '') + '" akan dihapus dari daftar stok. Riwayat transaksi tetap tersimpan.', () => {
                this.barangList = this.barangList.filter(b => b.id !== id);
                this.cart = this.cart.filter(c => c.id !== id);
                this.persistBarang();
                this.cloudQueueDelete('product', id, Date.now());
                this.notify('Barang dihapus', 'info');
            });
        },

        /* =====================================================
           TARIF JASA
           ===================================================== */
        saveTarif() {
            localStorage.setItem(HNF.tarifs, JSON.stringify(this.tarifs));
            localStorage.setItem(HNF.foto, JSON.stringify(this.fotoTarifList));
            this.settingsUpdatedAt = Date.now();
            this.persistSettings();
            this.cloudQueueSettings();
            this.notify('Tarif jasa berhasil diperbarui');
        },

        /* =====================================================
           PENGELUARAN
           ===================================================== */
        tambahPengeluaran() {
            const ket = String(this.expForm.ket || '').trim();
            const nominal = Math.max(0, Number(this.expForm.nominal) || 0);
            if (!ket || nominal <= 0) {
                this.notify('Isi keterangan dan nominal dengan benar', 'error');
                return;
            }
            const now = new Date();
            const nowMs = now.getTime();
            const exp = {
                id: this.newId('EXP'),
                ts: nowMs,
                clientTs: nowMs,
                effectiveTs: this.cloudEffectiveTs(nowMs),
                deviceId: this.localDeviceId(),
                waktu: now.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
                ket: ket,
                nominal: nominal,
                kategori: this.expForm.kategori || 'Operasional'
            };
            this.pengeluaranList.unshift(exp);
            this.persistExp();
            this.cloudQueueExpense(exp);
            this.expForm.ket = '';
            this.expForm.nominal = '';
            this.notify('Pengeluaran dicatat');
        },

        hapusPengeluaran(id) {
            this.askConfirm('Hapus pengeluaran?', 'Catatan pengeluaran ini akan dihapus permanen.', () => {
                this.pengeluaranList = this.pengeluaranList.filter(e => e.id !== id);
                this.persistExp();
                this.cloudQueueDelete('expense', id, Date.now());
                this.notify('Pengeluaran dihapus', 'info');
            });
        },

        /* =====================================================
           LAPORAN & CETAK
           ===================================================== */
        exportCSV() {
            const rows = [['ID', 'Waktu', 'Kasir', 'Ringkasan', 'Subtotal', 'Potongan', 'Total', 'Laba']];
            this.laporanTrx.forEach(t => {
                rows.push([t.id, t.waktu, t.kasir, t.ringkasan || '', t.subtotal ?? t.total, t.diskon || 0, t.total, t.laba || 0]);
            });
            const csv = rows.map(row => row.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
            const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'laporan-tokocetak-' + this.dayKey(new Date()) + '.csv';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            this.notify('Laporan CSV diunduh');
        },

        /* ---------- Printer thermal (Bluetooth / USB / dialog sistem) ---------- */
        printerLoad() {
            const p = this.loadJSON(HNF.printer, null);
            if (!p || typeof p !== 'object') return;
            const mode = ['system', 'bluetooth', 'usb'].includes(p.mode) ? p.mode : 'system';
            const width = Number(p.paperWidth) === 80 ? 80 : 58;
            this.printer = {
                mode: mode,
                paperWidth: width,
                autoPrint: p.autoPrint === true,
                bluetoothAddress: String(p.bluetoothAddress || ''),
                bluetoothName: String(p.bluetoothName || ''),
                usbDeviceId: String(p.usbDeviceId || ''),
                usbName: String(p.usbName || '')
            };
        },

        printerPersist() {
            try {
                localStorage.setItem(HNF.printer, JSON.stringify(this.printer));
            } catch (e) { /* abaikan */ }
        },

        printerPlugin() {
            try {
                const cap = window.Capacitor;
                if (!cap) return null;
                if (cap.Plugins && cap.Plugins.ThermalPrinter) return cap.Plugins.ThermalPrinter;
                if (typeof cap.registerPlugin === 'function') {
                    const plugin = cap.registerPlugin('ThermalPrinter');
                    if (plugin) return plugin;
                }
            } catch (e) { /* bukan APK / plugin tidak tersedia */ }
            return null;
        },

        printerIsNative() {
            try {
                const cap = window.Capacitor;
                return !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
            } catch (e) {
                return false;
            }
        },

        printerAlertShow(title, message, opts = {}) {
            const msg = message || 'Printer belum terhubung. Pastikan printer menyala dan sudah terpasang di perangkat ini.';
            this.printerStatus = msg;
            this.printerAlert = {
                open: true,
                title: title || 'Printer Belum Terhubung',
                message: msg,
                showSettings: opts.showSettings !== undefined
                    ? !!opts.showSettings
                    : (this.currentUserRole === 'admin' && this.activeTab !== 'settings')
            };
        },

        printerAlertClose() {
            this.printerAlert.open = false;
        },

        printerAlertOpenSettings() {
            this.printerAlert.open = false;
            this.go('settings');
            this.$nextTick(() => {
                const el = document.getElementById('printerCard');
                if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        },

        async printerCheckConnection(mode, plugin) {
            const fail = (title, message) => ({ ok: false, title, message });
            if (mode === 'bluetooth') {
                if (!this.printer.bluetoothAddress) {
                    return fail('Printer Bluetooth Belum Terhubung', 'Belum ada printer Bluetooth yang dipilih.\n\nBuka Pengaturan → Printer Struk, cari printer, lalu pilih dan simpan printer terlebih dahulu.');
                }
                try {
                    const res = await plugin.listBluetoothDevices();
                    if (res && res.enabled === false) {
                        return fail('Printer Bluetooth Belum Terhubung', 'Bluetooth sedang tidak aktif.\n\nNyalakan Bluetooth, lalu pastikan printer thermal sudah menyala dan terpasang di Pengaturan Bluetooth Android.');
                    }
                    const list = (res && Array.isArray(res.devices)) ? res.devices : (Array.isArray(res) ? res : []);
                    const addr = String(this.printer.bluetoothAddress || '').toUpperCase();
                    const found = list.find(d => String((d && d.address) || '').toUpperCase() === addr);
                    if (!found) {
                        return fail('Printer Bluetooth Belum Terhubung', 'Printer ' + (this.printer.bluetoothName || addr) + ' belum terhubung atau belum dipasangkan.\n\nPastikan printer menyala dan sudah dipasangkan di Pengaturan Bluetooth Android, lalu coba lagi.');
                    }
                    if (found.name) this.printer.bluetoothName = String(found.name);
                    return { ok: true, plugin };
                } catch (e) {
                    const msg = (e && e.message) ? e.message : 'pemeriksaan Bluetooth gagal';
                    return fail('Printer Bluetooth Belum Terhubung', 'Printer Bluetooth belum terhubung atau izin Bluetooth belum diberikan.\n\n' + msg);
                }
            }
            if (mode === 'usb') {
                if (!this.printer.usbDeviceId) {
                    return fail('Printer USB Belum Terhubung', 'Belum ada printer USB yang dipilih.\n\nBuka Pengaturan → Printer Struk, sambungkan printer lewat USB OTG, lalu pilih dan simpan printer terlebih dahulu.');
                }
                try {
                    const res = await plugin.listUsbDevices();
                    const list = (res && Array.isArray(res.devices)) ? res.devices : (Array.isArray(res) ? res : []);
                    const found = list.find(d => String((d && d.deviceId) || '') === String(this.printer.usbDeviceId));
                    if (!found) {
                        return fail('Printer USB Belum Terhubung', 'Printer USB ' + (this.printer.usbName || ('ID ' + this.printer.usbDeviceId)) + ' tidak terdeteksi.\n\nPeriksa kabel USB OTG, pastikan printer menyala, lalu sambungkan kembali.');
                    }
                    if (found.name) this.printer.usbName = String(found.name);
                    return { ok: true, plugin };
                } catch (e) {
                    const msg = (e && e.message) ? e.message : 'pemeriksaan USB gagal';
                    return fail('Printer USB Belum Terhubung', 'Printer USB belum terhubung atau gagal diperiksa.\n\n' + msg);
                }
            }
            return { ok: true, plugin };
        },

        async printerRefreshDevices() {
            if (this.printerBusy) return;
            const plugin = this.printerPlugin();
            if (!plugin) {
                this.printerStatus = 'Deteksi printer Bluetooth/USB langsung hanya tersedia di APK Android. Di browser/PC gunakan Dialog Cetak Sistem.';
                return;
            }
            this.printerBusy = true;
            this.printerStatus = 'Mencari printer...';
            try {
                if (this.printer.mode === 'bluetooth') {
                    const res = await plugin.listBluetoothDevices();
                    const list = (res && Array.isArray(res.devices)) ? res.devices : (Array.isArray(res) ? res : []);
                    this.printerDevices.bluetooth = list.map(d => ({ name: String(d.name || 'Printer Bluetooth'), address: String(d.address || '') })).filter(d => d.address);
                    if (this.printer.bluetoothAddress && !this.printerDevices.bluetooth.some(d => d.address === this.printer.bluetoothAddress)) {
                        this.printer.bluetoothAddress = '';
                    }
                    this.printerStatus = this.printerDevices.bluetooth.length
                        ? 'Pilih printer Bluetooth yang sudah dipasangkan dengan HP.'
                        : 'Belum ada printer Bluetooth yang dipasangkan. Pasangkan dulu di Pengaturan Bluetooth Android.';
                } else if (this.printer.mode === 'usb') {
                    const res = await plugin.listUsbDevices();
                    const list = (res && Array.isArray(res.devices)) ? res.devices : (Array.isArray(res) ? res : []);
                    this.printerDevices.usb = list.map(d => ({ deviceId: String(d.deviceId || ''), name: String(d.name || 'Printer USB') })).filter(d => d.deviceId);
                    if (this.printer.usbDeviceId && !this.printerDevices.usb.some(d => d.deviceId === this.printer.usbDeviceId)) {
                        this.printer.usbDeviceId = '';
                    }
                    this.printerStatus = this.printerDevices.usb.length
                        ? 'Printer USB terdeteksi. Tekan Tes Cetak untuk meminta izin akses USB.'
                        : 'Tidak ada printer USB terdeteksi. Pastikan kabel OTG dan printer terhubung.';
                } else {
                    this.printerStatus = 'Mode dialog sistem memakai layanan cetak bawaan perangkat.';
                }
            } catch (e) {
                this.printerStatus = 'Gagal mencari printer: ' + (e && e.message ? e.message : 'tidak diketahui');
            } finally {
                this.printerBusy = false;
            }
        },

        printerSave() {
            const mode = ['system', 'bluetooth', 'usb'].includes(this.printer.mode) ? this.printer.mode : 'system';
            this.printer.mode = mode;
            this.printer.paperWidth = Number(this.printer.paperWidth) === 80 ? 80 : 58;
            this.printer.autoPrint = !!this.printer.autoPrint;
            if (mode === 'bluetooth' && !this.printer.bluetoothAddress) {
                this.printerAlertShow('Printer Bluetooth Belum Terhubung', 'Pilih printer Bluetooth terlebih dahulu.\n\nTekan Cari Printer Bluetooth, pilih printer yang terdeteksi, lalu simpan.', { showSettings: false });
                return;
            }
            if (mode === 'usb' && !this.printer.usbDeviceId) {
                this.printerAlertShow('Printer USB Belum Terhubung', 'Pilih printer USB terlebih dahulu.\n\nSambungkan printer lewat USB OTG, tekan Cari Printer USB, pilih printer, lalu simpan.', { showSettings: false });
                return;
            }
            const bt = (this.printerDevices.bluetooth || []).find(d => d.address === this.printer.bluetoothAddress);
            if (bt) this.printer.bluetoothName = bt.name;
            const usb = (this.printerDevices.usb || []).find(d => String(d.deviceId) === String(this.printer.usbDeviceId));
            if (usb) this.printer.usbName = usb.name;
            this.printerPersist();
            this.notify('Pengaturan printer disimpan di perangkat ini');
        },

        receiptSnapshot(trx) {
            const src = trx || {};
            const snap = src.storeSnapshot || {};
            return {
                ...src,
                items: (src.items || []).map(it => ({ ...it })),
                storeSnapshot: {
                    storeName: snap.storeName != null ? snap.storeName : this.storeName,
                    storeAddress: snap.storeAddress != null ? snap.storeAddress : this.storeAddress,
                    storePhone: snap.storePhone != null ? snap.storePhone : this.storePhone,
                    storeFooter: snap.storeFooter != null ? snap.storeFooter : this.storeFooter
                }
            };
        },

        receiptStoreName(t) {
            const s = t && t.storeSnapshot;
            return (s && s.storeName != null) ? s.storeName : this.storeName;
        },

        receiptStoreAddress(t) {
            const s = t && t.storeSnapshot;
            return (s && s.storeAddress != null) ? s.storeAddress : this.storeAddress;
        },

        receiptStorePhone(t) {
            const s = t && t.storeSnapshot;
            return (s && s.storePhone != null) ? s.storePhone : this.storePhone;
        },

        receiptStoreFooter(t) {
            const s = t && t.storeSnapshot;
            return (s && s.storeFooter != null) ? s.storeFooter : this.storeFooter;
        },

        finishPrinting() {
            this._printing = false;
            document.body.removeAttribute('data-print');
            document.body.removeAttribute('data-paper');
            if (this._cloudPendingPull && this.cloudToken() && navigator.onLine) {
                this._cloudPendingPull = false;
                this.cloudSync(true);
            }
        },

        escposSanitize(text) {
            return String(text == null ? '' : text)
                .replace(/[×✕]/g, 'x')
                .replace(/[—–−]/g, '-')
                .replace(/[’‘]/g, "'")
                .replace(/[“”]/g, '"')
                .replace(/[^\x20-\x7E\n]/g, '');
        },

        escposWrap(text, cols) {
            const clean = this.escposSanitize(text).replace(/\s+/g, ' ').trim();
            if (!clean) return [''];
            const out = [];
            let line = '';
            clean.split(' ').forEach(word => {
                if (!word) return;
                if (!line) line = word;
                else if (line.length + 1 + word.length <= cols) line += ' ' + word;
                else { out.push(line); line = word; }
            });
            if (line) out.push(line);
            return out.length ? out : [''];
        },

        escposAlign(left, right, cols) {
            const l = String(left || '');
            const r = String(right || '');
            const space = Math.max(1, cols - l.length - r.length);
            return l + ' '.repeat(space) + r;
        },

        buildEscPosReceipt(trx) {
            const t = this.receiptSnapshot(trx);
            const width = Number(this.printer && this.printer.paperWidth) === 80 ? 80 : 58;
            const cols = width === 80 ? 48 : 32;
            const sep = '-'.repeat(cols);
            const bytes = [];
            const push = (arr) => { for (let i = 0; i < arr.length; i++) bytes.push(arr[i] & 0xFF); };
            const textBytes = (str) => {
                const s = this.escposSanitize(str);
                const arr = [];
                for (let i = 0; i < s.length; i++) arr.push(s.charCodeAt(i) & 0xFF);
                return arr;
            };
            const line = (str) => { push(textBytes(str + '\n')); };
            const center = (str) => { push([0x1B, 0x61, 1]); line(str); push([0x1B, 0x61, 0]); };
            const boldOn = () => push([0x1B, 0x45, 1]);
            const boldOff = () => push([0x1B, 0x45, 0]);
            const snap = t.storeSnapshot;
            push([0x1B, 0x40]); // init
            center(snap.storeName || 'TokoCetak');
            boldOff();
            (this.escposWrap(snap.storeAddress || '', cols)).forEach(line);
            (this.escposWrap(snap.storePhone || '', cols)).forEach(line);
            line(sep);
            line(this.escposAlign('Tgl', t.waktu || '', cols));
            line(this.escposAlign('Kasir', t.kasir || '', cols));
            line(this.escposAlign('No', t.id || '', cols));
            line(sep);
            (t.items || []).forEach(it => {
                this.escposWrap(it.nama || '', cols).forEach(line);
                const left = (Number(it.qty) || 0) + ' ' + (it.satuan || 'pcs') + ' x ' + this.formatRupiah(it.harga);
                const right = 'Rp ' + this.formatRupiah((Number(it.qty) || 0) * (Number(it.harga) || 0));
                line(this.escposAlign(left, right, cols));
            });
            line(sep);
            if (Number(t.diskon) > 0) {
                line(this.escposAlign('SUBTOTAL', 'Rp ' + this.formatRupiah(t.subtotal), cols));
                line(this.escposAlign('POTONGAN' + this.diskonTrxLabel(t), '- Rp ' + this.formatRupiah(t.diskon), cols));
            }
            boldOn();
            line(this.escposAlign('TOTAL', 'Rp ' + this.formatRupiah(t.total), cols));
            boldOff();
            line(this.escposAlign('BAYAR', 'Rp ' + this.formatRupiah(t.bayar), cols));
            line(this.escposAlign('KEMBALI', 'Rp ' + this.formatRupiah(t.kembalian), cols));
            line(sep);
            this.escposWrap(snap.storeFooter || '', cols).forEach(line);
            center('Terima kasih');
            push([0x1B, 0x64, 3]); // feed
            push([0x1D, 0x56, 0x42, 0x00]); // partial cut (diabaikan printer tanpa cutter)
            return new Uint8Array(bytes);
        },

        bytesToBase64(bytes) {
            let binary = '';
            const chunk = 0x8000;
            for (let i = 0; i < bytes.length; i += chunk) {
                binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
            }
            return btoa(binary);
        },

        buildTestReceipt() {
            const now = new Date();
            return {
                id: 'TEST-' + now.getTime(),
                ts: now.getTime(),
                waktu: now.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
                kasir: this.currentUserName || 'Admin',
                items: [
                    { nama: 'Tes Cetak Struk', harga: 1000, qty: 1, satuan: 'pcs' },
                    { nama: 'Fotocopy 1 Muka', harga: Number(this.tarifs.fc1) || 250, qty: 2, satuan: 'lbr' }
                ],
                subtotal: 1000 + (Number(this.tarifs.fc1) || 250) * 2,
                diskon: 0,
                diskonTipe: null,
                diskonNilai: 0,
                total: 1000 + (Number(this.tarifs.fc1) || 250) * 2,
                bayar: 2000,
                kembalian: 2000 - (1000 + (Number(this.tarifs.fc1) || 250) * 2),
                storeSnapshot: {
                    storeName: this.storeName,
                    storeAddress: this.storeAddress,
                    storePhone: this.storePhone,
                    storeFooter: this.storeFooter
                }
            };
        },

        async printerTest() {
            if (this.printerBusy) return;
            const test = this.buildTestReceipt();
            await this.cetakStrukData(test, true);
        },

        async cetakStrukData(trx, isTest = false) {
            if (this.printerBusy) return;
            const snap = this.receiptSnapshot(trx);
            const mode = (this.printer && this.printer.mode) || 'system';
            const plugin = this.printerPlugin();
            if (mode === 'bluetooth' || mode === 'usb') {
                if (!plugin) {
                    if (this.printerIsNative()) {
                        this.printerAlertShow('Printer Belum Terhubung', 'Fitur printer thermal belum tersedia di APK ini. Perbarui APK TokoCetak terlebih dahulu.');
                        return;
                    }
                    // Di browser/PC: pakai dialog cetak sistem sebagai cadangan.
                    this.printTrx = snap;
                    this._printing = true;
                    document.body.setAttribute('data-print', 'receipt');
                    document.body.setAttribute('data-paper', String(this.printer && this.printer.paperWidth === 80 ? 80 : 58));
                    setTimeout(() => {
                        window.print();
                        setTimeout(() => { if (this._printing) this.finishPrinting(); }, 60000);
                    }, 120);
                    return;
                }
                this.printerBusy = true;
                this.printerStatus = 'Memeriksa koneksi printer...';
                let check;
                try {
                    check = await this.printerCheckConnection(mode, plugin);
                } catch (e) {
                    check = { ok: false, title: 'Printer Belum Terhubung', message: 'Gagal memeriksa koneksi printer: ' + ((e && e.message) ? e.message : 'tidak diketahui') };
                }
                if (!check || !check.ok) {
                    this.printerBusy = false;
                    this.printerAlertShow((check && check.title) || 'Printer Belum Terhubung', (check && check.message) || 'Printer belum terhubung. Pastikan printer menyala dan sudah terpasang.');
                    return;
                }
                this.printerStatus = isTest ? 'Mengirim tes cetak...' : 'Mengirim struk ke printer...';
                try {
                    const bytes = this.buildEscPosReceipt(snap);
                    const data = this.bytesToBase64(bytes);
                    let res;
                    if (mode === 'bluetooth') {
                        res = await plugin.printBluetooth({ address: this.printer.bluetoothAddress, data: data, paperWidth: this.printer.paperWidth });
                    } else {
                        res = await plugin.printUsb({ deviceId: String(this.printer.usbDeviceId), data: data, paperWidth: this.printer.paperWidth });
                    }
                    if (res && res.ok === false) throw new Error(res.message || 'Printer menolak perintah cetak');
                    this.printerStatus = isTest ? 'Tes cetak terkirim. Periksa kertas printer.' : 'Struk berhasil dikirim ke printer.';
                    this.notify(isTest ? 'Tes cetak dikirim ke printer' : 'Struk dikirim ke printer');
                } catch (e) {
                    const raw = (e && e.message) ? e.message : 'Gagal mencetak ke printer';
                    this.printerStatus = 'Gagal cetak: ' + raw;
                    this.printerAlertShow('Printer Belum Terhubung', 'Printer belum terhubung atau gagal mencetak.\n\nPastikan printer menyala, kertas terpasang, dan koneksi printer stabil.\n\nDetail: ' + raw);
                } finally {
                    this.printerBusy = false;
                }
                return;
            }

            // Dialog cetak sistem (browser / PC / APK bila printer punya driver).
            // Di aplikasi Windows, pastikan ada printer yang terpasang sebelum membuka dialog cetak.
            if (window.tokoDesktop && typeof window.tokoDesktop.listPrinters === 'function') {
                try {
                    const printers = await window.tokoDesktop.listPrinters();
                    if (Array.isArray(printers) && printers.length === 0) {
                        this.printerAlertShow('Printer Belum Terhubung', 'Tidak ada printer yang terpasang di komputer ini.\n\nInstal driver printer thermal terlebih dahulu, lalu coba cetak lagi.');
                        return;
                    }
                } catch (e) { /* lanjut ke dialog cetak sistem */ }
            }
            this.printTrx = snap;
            this._printing = true;
            document.body.setAttribute('data-print', 'receipt');
            document.body.setAttribute('data-paper', String(this.printer && this.printer.paperWidth === 80 ? 80 : 58));
            setTimeout(() => {
                window.print();
                setTimeout(() => { if (this._printing) this.finishPrinting(); }, 60000);
            }, 120);
        },

        cetakStruk(id) {
            let trx = null;
            if (id != null) {
                trx = (this.transaksiList || []).find(t => String(t.id) === String(id)) || null;
            } else {
                trx = this.lastTrx;
            }
            if (!trx || !trx.items || !trx.items.length) {
                if (!trx) this.notify('Belum ada transaksi untuk dicetak', 'error');
                else if (!trx.items.length) this.notify('Transaksi tidak memiliki item', 'error');
                return;
            }
            this.cetakStrukData(trx, false);
        },

        printLaporan() {
            this._printing = true;
            document.body.setAttribute('data-print', 'report');
            setTimeout(() => {
                window.print();
                setTimeout(() => { if (this._printing) this.finishPrinting(); }, 60000);
            }, 150);
        },

        /* =====================================================
           PROFIL & KELOLA PENGGUNA
           ===================================================== */
        persistUsers() {
            localStorage.setItem(HNF.users, JSON.stringify(this.users));
        },

        validPin(pin) {
            return /^\d{3,6}$/.test(String(pin || ''));
        },

        openProfileModal() {
            if (!this.currentUser) return;
            this.profileForm = { nama: this.currentUser.nama, pin: '', pin2: '' };
            this.showProfileModal = true;
            this.profileMenu = false;
            this.mobileProfileOpen = false;
        },

        saveProfile() {
            if (!this.currentUser) return;
            const nama = String(this.profileForm.nama || '').trim();
            const pin = String(this.profileForm.pin || '').trim();
            const pin2 = String(this.profileForm.pin2 || '').trim();

            if (!nama) {
                this.notify('Nama profil wajib diisi', 'error');
                return;
            }
            if (pin && !this.validPin(pin)) {
                this.notify('PIN harus 3–6 digit angka', 'error');
                return;
            }
            if (pin && pin !== pin2) {
                this.notify('Konfirmasi PIN belum sama', 'error');
                return;
            }

            const user = this.users.find(u => u.id === this.currentUserId);
            if (!user) {
                this.notify('Akun tidak ditemukan', 'error');
                return;
            }
            if (pin && this.users.some(u => u.id !== user.id && u.role === user.role && String(u.pin) === pin)) {
                this.notify('PIN sudah dipakai pengguna lain dengan role sama', 'error');
                return;
            }

            user.nama = nama;
            if (pin) user.pin = pin;
            user.updatedAt = Date.now();
            this.currentUser = this.toSessionUser(user);
            this.persistUsers();
            this.cloudQueueUser(user);
            this.showProfileModal = false;
            this.notify('Profil berhasil diperbarui');
        },

        openUserModal() {
            this.isEditUser = false;
            this.userForm = { id: null, nama: '', role: 'kasir', pin: '', aktif: true };
            this.showUserModal = true;
        },

        editUser(user) {
            this.isEditUser = true;
            this.userForm = {
                id: user.id,
                nama: user.nama,
                role: user.role,
                pin: '',
                aktif: user.aktif !== false
            };
            this.showUserModal = true;
        },

        saveUser() {
            const f = this.userForm;
            const nama = String(f.nama || '').trim();
            const pin = String(f.pin || '').trim();

            if (!nama) {
                this.notify('Nama pengguna wajib diisi', 'error');
                return;
            }
            if (!this.isEditUser && !pin) {
                this.notify('PIN wajib diisi untuk pengguna baru', 'error');
                return;
            }
            if (pin && !this.validPin(pin)) {
                this.notify('PIN harus 3–6 digit angka', 'error');
                return;
            }
            if (pin && this.users.some(u => u.id !== f.id && u.role === f.role && String(u.pin) === pin)) {
                this.notify('PIN sudah dipakai pengguna lain dengan role sama', 'error');
                return;
            }

            const nextActiveAdmins = this.users.filter(u => {
                if (u.id === f.id) return f.aktif && f.role === 'admin';
                return u.aktif && u.role === 'admin';
            }).length;
            if (nextActiveAdmins < 1) {
                this.notify('Minimal harus ada satu admin aktif', 'error');
                return;
            }

            if (f.id === this.currentUserId && !f.aktif) {
                this.notify('Anda tidak dapat menonaktifkan akun sendiri', 'error');
                return;
            }

            if (this.isEditUser) {
                const user = this.users.find(u => u.id === f.id);
                if (!user) {
                    this.notify('Pengguna tidak ditemukan', 'error');
                    return;
                }
                user.nama = nama;
                user.role = f.role === 'admin' ? 'admin' : 'kasir';
                user.aktif = !!f.aktif;
                if (pin) user.pin = pin;
                user.updatedAt = Date.now();

                if (user.id === this.currentUserId) {
                    this.currentUser = this.toSessionUser(user);
                    sessionStorage.setItem(HNF.session, JSON.stringify({ userId: user.id, role: user.role }));
                    if (this.activeTab === 'users' && user.role !== 'admin') {
                        this.go('dashboard');
                    }
                }
            } else {
                const user = {
                    id: this.newId('USR'),
                    nama: nama,
                    role: f.role === 'admin' ? 'admin' : 'kasir',
                    pin: pin,
                    aktif: f.aktif !== false,
                    createdAt: Date.now(),
                    updatedAt: Date.now()
                };
                this.users.push(user);
            }

            this.persistUsers();
            const savedUser = this.isEditUser ? this.users.find(u => String(u.id) === String(f.id)) : this.users[this.users.length - 1];
            if (savedUser) this.cloudQueueUser(savedUser);
            this.showUserModal = false;
            this.notify(this.isEditUser ? 'Pengguna berhasil diperbarui' : 'Pengguna baru ditambahkan');
        },

        hapusUser(id) {
            const user = this.users.find(u => u.id === id);
            if (!user) return;
            if (id === this.currentUserId) {
                this.notify('Anda tidak dapat menghapus akun sendiri', 'error');
                return;
            }
            if (user.role === 'admin' && user.aktif && this.adminCount <= 1) {
                this.notify('Minimal harus ada satu admin aktif', 'error');
                return;
            }

            this.askConfirm('Hapus pengguna?', '"' + user.nama + '" akan dihapus dan tidak bisa masuk lagi ke aplikasi.', () => {
                this.users = this.users.filter(u => u.id !== id);
                this.persistUsers();
                this.cloudQueueDelete('user', id, Date.now());
                this.notify('Pengguna dihapus', 'info');
            });
        },

        formatTanggal(ts) {
            if (!ts) return '-';
            return new Date(ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
        },

        /* =====================================================
           PENGATURAN & DATA
           ===================================================== */
        saveSettings() {
            if (this.cloudIsConnected() && this.cloudReadOnly) { this.notify('Langganan cloud habis. Aplikasi baca-saja.', 'error'); return; }
            this.settingsUpdatedAt = Date.now();
            this.persistSettings();
            this.cloudQueueSettings();
            this.persistCloudState();
            this.notify('Pengaturan toko disimpan');
        },

        persistSettings() {
            localStorage.setItem(HNF.settings, JSON.stringify({
                storeName: this.storeName,
                storeAddress: this.storeAddress,
                storePhone: this.storePhone,
                storeFooter: this.storeFooter,
                fiturDiskon: this.fiturDiskon,
                updatedAt: Number(this.settingsUpdatedAt) || 0
            }));
        },

        toggleFiturDiskon() {
            this.fiturDiskon = !this.fiturDiskon;
            if (!this.fiturDiskon) {
                this.diskonTipe = 'persen';
                this.diskonNilai = 0;
            }
            this.settingsUpdatedAt = Date.now();
            this.persistSettings();
            this.cloudQueueSettings();
            this.notify(
                this.fiturDiskon ? 'Fitur potongan harga diaktifkan' : 'Fitur potongan harga dinonaktifkan',
                'info'
            );
        },

        hapusDataDemo() {
            this.askConfirm('Hapus data contoh?', 'Transaksi dan pengeluaran contoh akan dihapus. Data asli Anda tidak tersentuh.', () => {
                const removedTrx = this.transaksiList.filter(t => t.demo);
                const removedExp = this.pengeluaranList.filter(e => e.demo);
                this.transaksiList = this.transaksiList.filter(t => !t.demo);
                this.pengeluaranList = this.pengeluaranList.filter(e => !e.demo);
                this.persistTrx();
                this.persistExp();
                removedTrx.forEach(t => this.cloudQueueDelete('transaction', t.id, Date.now()));
                removedExp.forEach(e => this.cloudQueueDelete('expense', e.id, Date.now()));
                this.notify('Data contoh dihapus', 'info');
                this.$nextTick(() => this.renderCharts());
            });
        },

        resetSemua() {
            this.askConfirm('Reset seluruh data?', 'Semua transaksi dan pengeluaran dihapus, stok dikembalikan ke daftar awal, dan pengaturan toko direset. Data contoh tidak akan dibuat ulang. Tindakan ini tidak bisa dibatalkan.', async () => {
                await this.resetSemuaNow(defaultBarang);
            });
        },

        async resetSemuaNow(defaultBarang) {
            const wasConnected = this.cloudIsConnected();
            const nowMs = Date.now();
            const oldTrx = (this.transaksiList || []).slice();
            const oldExp = (this.pengeluaranList || []).slice();
            const oldProducts = (this.barangList || []).slice();
            if (wasConnected) {
                oldTrx.forEach(t => this.cloudQueueDelete('transaction', t.id, nowMs));
                oldExp.forEach(e => this.cloudQueueDelete('expense', e.id, nowMs));
                oldProducts.forEach(b => this.cloudQueueDelete('product', b.id, nowMs));
            }

            this.transaksiList = [];
            this.pengeluaranList = [];
            this.barangList = (defaultBarang || []).map((b, i) => ({
                ...b,
                id: this.newId('BRG'),
                updatedAt: nowMs
            }));
            this.storeName = 'TokoCetak';
            this.storeAddress = 'Jl. Raya Pendidikan No. 12';
            this.storePhone = '0812-3456-7890';
            this.storeFooter = 'Terima Kasih, Selamat Belanja Kembali!';
            this.fiturDiskon = true;
            this.tarifs = { fc1: 250, fc2: 400, bw: 500, warna: 1500 };
            this.fotoTarifList = { '2x3': 1000, '3x4': 1500, '4x6': 2000, '2r': 3000, '3r': 5000, '4r': 7000, '5r': 10000, '10r': 25000 };
            this.settingsUpdatedAt = nowMs;

            this.persistBarang();
            this.persistTrx();
            this.persistExp();
            this.persistSettings();
            localStorage.setItem(HNF.tarifs, JSON.stringify(this.tarifs));
            localStorage.setItem(HNF.foto, JSON.stringify(this.fotoTarifList));
            localStorage.setItem(HNF.seeded, '1');

            if (wasConnected) {
                this.barangList.forEach(b => this.cloudQueueProduct(b));
                this.cloudQueueSettings();
                this.persistCloudState();
                try { await this.cloudPush(true); } catch (e) { /* outbox tetap tersimpan untuk dicoba lagi */ }
            }
            location.reload();
        },

        /* =====================================================
           MODE CLOUD (TokoCetak Cloud)
           ===================================================== */
        cloudStorageKey() { return 'toko_hnf_cloud'; },

        cloudLoadState() {
            try {
                const raw = localStorage.getItem(this.cloudStorageKey());
                if (!raw) return;
                const s = JSON.parse(raw);
                if (!s || typeof s !== 'object') return;
                this.cloudApiUrl = s.cloudApiUrl || this.cloudApiUrl;
                this.cloudAccountToken = s.cloudAccountToken || '';
                this.cloudAccountEmail = s.cloudAccountEmail || '';
                this.cloudAccountName = s.cloudAccountName || '';
                this.cloudDeviceToken = s.cloudDeviceToken || '';
                this.cloudDeviceId = s.cloudDeviceId || '';
                this.cloudStore = s.cloudStore || null;
                this.cloudLastSync = s.cloudLastSync || 0;
                this.cloudCursor = s.cloudCursor || 0;
                this.cloudLastPushAt = s.cloudLastPushAt || 0;
                this.cloudClockOffset = Number(s.cloudClockOffset) || 0;
                this.cloudAppliedMoves = Array.isArray(s.cloudAppliedMoves) ? s.cloudAppliedMoves.slice(-2000) : [];
                this.cloudSettingsDirty = (s.cloudSettingsDirty !== false);
                this.cloudReadOnly = !!s.cloudReadOnly;
                this.cloudSelectedPlan = s.cloudSelectedPlan === 'monthly' ? 'monthly' : 'yearly';
                this.cloudPayCode = String(s.cloudPayCode || '').replace(/\D/g, '').slice(0, 3);
                this.cloudPaymentSent = !!s.cloudPaymentSent;
                if (s.cloudForm && typeof s.cloudForm === 'object') {
                    this.cloudForm = { ...this.cloudForm, ...s.cloudForm };
                    // Jangan simpan kata sandi/PIN di localStorage; bersihkan data lama.
                    const hadSecret = !!(this.cloudForm.password || this.cloudForm.pin || this.cloudForm.adminPin || this.cloudForm.kasirPin);
                    this.cloudForm.password = '';
                    this.cloudForm.pin = '';
                    this.cloudForm.adminPin = '';
                    this.cloudForm.kasirPin = '';
                    if (hadSecret) this.persistCloudState();
                }
            } catch (e) { /* abaikan */ }
        },

        persistCloudState() {
            try {
                const f = this.cloudForm || {};
                localStorage.setItem(this.cloudStorageKey(), JSON.stringify({
                    cloudApiUrl: this.cloudApiUrl,
                    cloudAccountToken: this.cloudAccountToken,
                    cloudAccountEmail: this.cloudAccountEmail,
                    cloudAccountName: this.cloudAccountName,
                    cloudDeviceToken: this.cloudDeviceToken,
                    cloudDeviceId: this.cloudDeviceId,
                    cloudStore: this.cloudStore,
                    cloudLastSync: this.cloudLastSync,
                    cloudCursor: this.cloudCursor,
                    cloudLastPushAt: this.cloudLastPushAt,
                    cloudClockOffset: this.cloudClockOffset,
                    cloudAppliedMoves: (this.cloudAppliedMoves || []).slice(-2000),
                    cloudSettingsDirty: this.cloudSettingsDirty,
                    cloudReadOnly: this.cloudReadOnly,
                    cloudSelectedPlan: this.cloudSelectedPlan,
                    cloudPayCode: this.cloudPayCode,
                    cloudPaymentSent: this.cloudPaymentSent,
                    cloudForm: {
                        email: f.email || '',
                        nama: f.nama || '',
                        storeName: f.storeName || '',
                        address: f.address || '',
                        phone: f.phone || '',
                        kasirName: f.kasirName || 'Kasir Toko',
                        storeKey: f.storeKey || '',
                        userId: f.userId || 'user-admin'
                    }
                }));
            } catch (e) { /* abaikan */ }
        },

        cloudToken() {
            return this.cloudDeviceToken || this.cloudAccountToken || '';
        },

        cloudIsConnected() {
            return !!(this.cloudStore && this.cloudToken());
        },

        get syncIndicator() {
            const online = this.isOnline !== false;
            const connected = this.cloudIsConnected();
            const pending = this.outboxCount || 0;

            if (!online || !connected) {
                let detail = 'Mode offline/lokal. Data tersimpan di perangkat ini.';
                if (!online) {
                    detail = pending > 0
                        ? 'Tidak ada koneksi internet. ' + pending + ' perubahan menunggu diunggah.'
                        : 'Tidak ada koneksi internet. Data tetap tersimpan di perangkat.';
                } else if (pending > 0) {
                    detail = 'Mode offline/lokal. ' + pending + ' perubahan tersimpan di perangkat.';
                }
                return {
                    state: 'offline',
                    label: (!online && pending > 0) ? 'Offline · ' + pending : 'Offline',
                    icon: 'fa-wifi',
                    detail
                };
            }

            if (this._cloudSyncing || this.cloudBusy || pending > 0) {
                return {
                    state: 'syncing',
                    label: 'Menyinkronkan',
                    icon: 'fa-arrows-rotate fa-spin',
                    detail: pending > 0
                        ? 'Menyinkronkan ' + pending + ' perubahan dengan cloud...'
                        : 'Sedang menyinkronkan data dengan cloud...'
                };
            }

            return {
                state: 'synced',
                label: 'Tersinkron',
                icon: 'fa-circle-check',
                detail: this.cloudLastSync
                    ? 'Data sudah sinkron dengan cloud. Terakhir: ' + this.cloudLastSyncText
                    : 'Data sudah sinkron dengan cloud.'
            };
        },

        get cloudSubscription() {
            return this.cloudStore && this.cloudStore.subscription ? this.cloudStore.subscription : null;
        },

        get cloudPlanRaw() {
            const s = this.cloudSubscription;
            if (s && s.plan) return s.plan;
            if (this.cloudStore && this.cloudStore.plan) return this.cloudStore.plan;
            return 'trial';
        },

        get cloudPlanLabel() {
            if (!this.cloudStore) return 'Belum terhubung';
            const map = { trial: 'Trial', monthly: 'Bulanan', yearly: 'Tahunan' };
            const s = this.cloudSubscription;
            return (map[this.cloudPlanRaw] || this.cloudPlanRaw) + (s && s.days_left != null ? ' · ' + s.days_left + ' hari' : '');
        },

        get cloudStoreName() {
            return (this.cloudStore && this.cloudStore.name) ? String(this.cloudStore.name) : 'Toko Anda';
        },

        get cloudStoreKey() {
            return (this.cloudStore && this.cloudStore.store_key) ? String(this.cloudStore.store_key) : '-';
        },

        get cloudAccountTitle() {
            return this.cloudAccountName || this.cloudForm.nama || this.cloudStoreName;
        },

        get cloudInitial() {
            const source = String(this.cloudAccountTitle || this.cloudAccountEmail || 'T');
            return source.trim().charAt(0).toUpperCase() || 'T';
        },

        get cloudLastSyncText() {
            if (!this.cloudLastSync) return 'Belum pernah';
            try {
                return new Date(this.cloudLastSync).toLocaleString('id-ID', {
                    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                });
            } catch (e) { return '-'; }
        },

        get cloudDaysLeft() {
            const s = this.cloudSubscription;
            if (!s || s.days_left == null) return null;
            const n = Number(s.days_left);
            return Number.isFinite(n) ? n : null;
        },

        get cloudIsTrial() {
            return this.cloudPlanRaw === 'trial';
        },

        get cloudStatusClass() {
            const days = this.cloudDaysLeft;
            if (this.cloudReadOnly || (days !== null && days <= 0)) return 'is-expired';
            return this.cloudIsTrial ? 'is-trial' : 'is-active';
        },

        get cloudStatusTitle() {
            if (!this.cloudStore) return 'Belum terhubung';
            const days = this.cloudDaysLeft;
            if (this.cloudReadOnly || (days !== null && days <= 0)) return 'Langganan berakhir';
            if (this.cloudIsTrial) return 'Masa trial' + (days !== null ? ': sisa ' + days + ' hari' : '');
            return 'Langganan aktif' + (days !== null ? ': sisa ' + days + ' hari' : '');
        },

        get cloudStatusEndsText() {
            const ends = this.cloudSubscription && this.cloudSubscription.ends_at;
            return ends ? 'Berakhir ' + this.cloudFormatDate(ends) : '';
        },

        get cloudStatusPercent() {
            const days = this.cloudDaysLeft;
            if (days === null) return 0;
            const total = this.cloudPlanRaw === 'yearly' ? 365 : (this.cloudPlanRaw === 'monthly' ? 30 : 14);
            return Math.max(0, Math.min(100, Math.round((days / total) * 100)));
        },

        get cloudSelectedPlanName() {
            return this.cloudSelectedPlan === 'monthly' ? 'Paket Bulanan' : 'Paket Tahunan';
        },

        get cloudSelectedPlanDuration() {
            return this.cloudSelectedPlan === 'monthly' ? 'Masa aktif 30 hari' : 'Masa aktif 365 hari';
        },

        get cloudForgotLink() {
            const email = String(this.cloudForm.email || '').trim();
            const text = 'Halo admin TokoCetak Cloud, saya lupa kata sandi akun saya'
                + (email ? ' (' + email + ')' : '') + '. Mohon bantu reset kata sandi.';
            return 'https://wa.me/6287875041643?text=' + encodeURIComponent(text);
        },

        get cloudWaLink() {
            const p = this.cloudPaymentInfo();
            const planLabel = p.plan === 'yearly' ? 'Tahunan' : 'Bulanan';
            const lines = [
                'Halo admin TokoCetak Cloud, saya sudah transfer untuk aktivasi/perpanjangan.',
                'Toko: ' + this.cloudStoreName,
                'Email akun: ' + (this.cloudAccountEmail || '-'),
                'Paket: ' + planLabel,
                'Nominal transfer: ' + p.totalFormatted,
                'Berikut bukti transfer.'
            ];
            return 'https://wa.me/' + p.waIntl + '?text=' + encodeURIComponent(lines.join('\n'));
        },

        cloudFormatDate(value) {
            if (!value) return '-';
            const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
            const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
            if (m) {
                const mo = parseInt(m[2], 10) - 1;
                const d = parseInt(m[3], 10);
                if (mo >= 0 && mo < 12 && d >= 1) return d + ' ' + bulan[mo] + ' ' + m[1];
            }
            const dt = new Date(value);
            if (isNaN(dt.getTime())) return String(value);
            return dt.getDate() + ' ' + bulan[dt.getMonth()] + ' ' + dt.getFullYear();
        },

        async cloudFetch(action, method, body, token) {
            const t = (token === false) ? '' : (token || this.cloudToken());
            const base = String(this.cloudApiUrl).replace(/\/$/, '');
            const [path, query] = String(action).split('?');
            let url = base + '/index.php?action=' + encodeURIComponent(path);
            if (query) url += '&' + query;
            const opts = { method: method || 'GET', headers: {} };
            if (body !== null && body !== undefined) {
                opts.headers['Content-Type'] = 'application/json';
                opts.body = JSON.stringify(body);
            }
            if (t) opts.headers.Authorization = 'Bearer ' + t;
            const sentAt = Date.now();
            const res = await fetch(url, opts);
            const receivedAt = Date.now();
            try {
                const dateHeader = res.headers && res.headers.get ? res.headers.get('date') : '';
                if (dateHeader) {
                    const serverMs = Date.parse(dateHeader);
                    if (Number.isFinite(serverMs)) {
                        this.cloudClockOffset = Math.round(serverMs + (receivedAt - sentAt) / 2 - receivedAt);
                        this.persistCloudState();
                    }
                }
            } catch (e) { /* header Date tidak tersedia */ }
            let json = null;
            try { json = await res.json(); } catch (e) { json = { ok: false, error: { message: 'Respon server tidak valid' } }; }
            if (!res.ok || !json || json.ok !== true) {
                const err = (json && json.error && json.error.message) ? json.error.message : ('HTTP ' + res.status);
                const e = new Error(err);
                e.code = json && json.error ? json.error.code : '';
                e.data = json ? json.data : null;
                throw e;
            }
            try {
                if (json.data && json.data.server_time != null) {
                    const serverMs = typeof json.data.server_time === 'number' ? json.data.server_time : Date.parse(json.data.server_time);
                    if (Number.isFinite(serverMs)) {
                        this.cloudClockOffset = Math.round(serverMs - receivedAt);
                        this.persistCloudState();
                    }
                }
            } catch (e) { /* abaikan */ }
            return json.data;
        },

        cloudOpen() {
            this.showCloudModal = true;
            this.cloudError = '';
            this.cloudMessage = '';
            this.cloudCopied = '';
            if (!this.cloudForm.storeName) this.cloudForm.storeName = this.storeName;
            if (!this.cloudForm.address) this.cloudForm.address = this.storeAddress;
            if (!this.cloudForm.phone) this.cloudForm.phone = this.storePhone;
            if (this.cloudIsConnected()) {
                this.cloudLanggananView = 'plans';
                this.cloudShowTransferSteps = false;
                this.cloudTab = (this.cloudTab === 'langganan') ? 'langganan' : 'akun';
                this.cloudEnsurePayCode();
                this.persistCloudState();
            } else {
                this.cloudTab = 'akun';
                this.cloudAuthMode = 'masuk';
                this.cloudRegStep = 1;
                this.cloudShowPassword = false;
            }
        },

        cloudClose() {
            this.showCloudModal = false;
        },

        cloudScrollTop() {
            this.$nextTick(() => {
                const el = document.querySelector('.cloud-modal-body');
                if (el) el.scrollTop = 0;
            });
        },

        cloudSwitchAuth(mode) {
            const next = mode === 'daftar' ? 'daftar' : 'masuk';
            if (this.cloudAuthMode === next) return;
            this.cloudAuthMode = next;
            this.cloudError = '';
            this.cloudMessage = '';
            this.cloudShowPassword = false;
            if (next === 'daftar') this.cloudRegStep = 1;
            this.cloudScrollTop();
        },

        cloudSetTab(tab) {
            const next = tab === 'langganan' ? 'langganan' : 'akun';
            if (this.cloudTab === next) return;
            this.cloudTab = next;
            this.cloudError = '';
            this.cloudMessage = '';
            this.cloudCopied = '';
            if (next === 'langganan') {
                this.cloudLanggananView = 'plans';
                this.cloudShowTransferSteps = false;
            }
            this.cloudScrollTop();
        },

        cloudValidateRegStep(step) {
            const f = this.cloudForm;
            if (step === 1) {
                const email = String(f.email || '').trim();
                if (!email) return 'Email wajib diisi.';
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Format email belum benar.';
                const password = String(f.password || '');
                if (!password) return 'Kata sandi wajib diisi.';
                if (password.length < 8) return 'Kata sandi minimal 8 karakter.';
                return '';
            }
            if (step === 2) {
                if (!String(f.nama || '').trim()) return 'Nama pemilik wajib diisi.';
                if (!String(f.storeName || '').trim()) return 'Nama toko wajib diisi.';
                return '';
            }
            if (step === 3) {
                const adminPin = String(f.adminPin || '').replace(/\D/g, '');
                if (!adminPin) return 'PIN Admin wajib diisi.';
                if (!/^\d{3,6}$/.test(adminPin)) return 'PIN Admin harus 3 sampai 6 digit angka.';
                if (adminPin === '123' || adminPin === '1234') return 'Hindari PIN 123 atau 1234. Gunakan PIN lain.';
                const kasirPin = String(f.kasirPin || '').replace(/\D/g, '');
                if (kasirPin && !/^\d{3,6}$/.test(kasirPin)) return 'PIN Kasir harus 3 sampai 6 digit angka.';
                return '';
            }
            return '';
        },

        cloudRegNext() {
            this.cloudError = '';
            const msg = this.cloudValidateRegStep(this.cloudRegStep);
            if (msg) { this.cloudError = msg; return; }
            if (this.cloudRegStep < 3) {
                this.cloudRegStep += 1;
                this.cloudScrollTop();
            } else {
                this.cloudRegister();
            }
        },

        cloudRegBack() {
            if (this.cloudRegStep > 1) {
                this.cloudRegStep -= 1;
                this.cloudError = '';
                this.cloudScrollTop();
            }
        },

        cloudPinChar(key, index) {
            const pin = String((this.cloudForm && this.cloudForm[key]) || '').replace(/\D/g, '');
            return pin.charAt(index) || '';
        },

        cloudPinFocus(key, index) {
            const idx = Math.max(0, Math.min(5, Number(index) || 0));
            this.$nextTick(() => {
                const el = document.querySelector('[data-cloud-pin="' + key + '-' + idx + '"]');
                if (el) {
                    try { el.focus(); if (el.select) el.select(); } catch (e) { /* abaikan */ }
                }
            });
        },

        cloudPinInput(event, key, index) {
            const el = event.target;
            const pin = String((this.cloudForm && this.cloudForm[key]) || '').replace(/\D/g, '').slice(0, 6);
            const raw = String(el.value || '').replace(/\D/g, '');
            if (!raw) {
                if (index < pin.length) {
                    const next = pin.slice(0, index) + pin.slice(index + 1);
                    this.cloudForm[key] = next;
                    el.value = next.charAt(index) || '';
                    this.cloudPinFocus(key, Math.max(0, index - 1));
                } else if (pin.length) {
                    const next = pin.slice(0, -1);
                    this.cloudForm[key] = next;
                    el.value = '';
                    this.cloudPinFocus(key, Math.max(0, next.length - 1));
                } else {
                    el.value = '';
                }
                return;
            }
            let next;
            if (raw.length > 1) {
                next = index === 0 ? raw.slice(0, 6) : (pin.slice(0, index) + raw).slice(0, 6);
            } else if (index < pin.length) {
                next = pin.slice(0, index) + raw + pin.slice(index + 1);
            } else {
                next = (pin + raw).slice(0, 6);
            }
            this.cloudForm[key] = next;
            el.value = next.charAt(index) || '';
            if (index < 5) this.cloudPinFocus(key, index + 1);
        },

        cloudPinBackspace(event, key, index) {
            if (event.key !== 'Backspace') return;
            event.preventDefault();
            const pin = String((this.cloudForm && this.cloudForm[key]) || '').replace(/\D/g, '').slice(0, 6);
            if (!pin) return;
            if (index < pin.length) {
                const next = pin.slice(0, index) + pin.slice(index + 1);
                this.cloudForm[key] = next;
                this.cloudPinFocus(key, Math.max(0, index - 1));
            } else {
                const next = pin.slice(0, -1);
                this.cloudForm[key] = next;
                this.cloudPinFocus(key, Math.max(0, next.length - 1));
            }
        },

        cloudPinPaste(event, key, index) {
            event.preventDefault();
            const raw = String((event.clipboardData || window.clipboardData).getData('text') || '').replace(/\D/g, '');
            if (!raw) return;
            const pin = String((this.cloudForm && this.cloudForm[key]) || '').replace(/\D/g, '').slice(0, 6);
            let next;
            if (!index) next = raw.slice(0, 6);
            else if (index < pin.length) next = (pin.slice(0, index) + raw).slice(0, 6);
            else next = (pin + raw).slice(0, 6);
            this.cloudForm[key] = next;
            this.cloudPinFocus(key, Math.min(5, Math.max(0, next.length - 1)));
        },

        async cloudRegister() {
            if (this.cloudBusy) return;
            this.cloudError = ''; this.cloudMessage = '';
            for (let step = 1; step <= 3; step++) {
                const msg = this.cloudValidateRegStep(step);
                if (msg) {
                    this.cloudRegStep = step;
                    this.cloudError = msg;
                    this.cloudScrollTop();
                    return;
                }
            }
            const f = this.cloudForm;
            const adminPin = String(f.adminPin || '').replace(/\D/g, '');
            const kasirPin = String(f.kasirPin || '').replace(/\D/g, '');
            this.cloudBusy = true;
            try {
                const data = await this.cloudFetch('register', 'POST', {
                    email: String(f.email || '').trim(),
                    password: String(f.password || ''),
                    nama: String(f.nama || '').trim() || String(f.storeName || '').trim(),
                    store_name: String(f.storeName || '').trim(),
                    address: String(f.address || '').trim(),
                    phone: String(f.phone || '').trim(),
                    admin_pin: adminPin,
                    kasir_pin: kasirPin,
                    kasir_name: String(f.kasirName || '').trim() || 'Kasir Toko'
                }, false);
                this.cloudAccountToken = data.token;
                this.cloudAccountEmail = data.account.email;
                this.cloudAccountName = data.account.nama;
                this.cloudStore = data.store;
                this.cloudForm.storeKey = data.store.store_key;
                this.cloudReadOnly = false;
                this.cloudPaymentSent = false;
                this.cloudPayCode = '';
                this.cloudTab = 'akun';
                this.cloudLanggananView = 'plans';
                this.cloudAuthMode = 'masuk';
                this.cloudRegStep = 1;
                this.cloudForm.password = '';
                this.cloudForm.adminPin = '';
                this.cloudForm.kasirPin = '';
                this.cloudForm.pin = '';
                this.cloudInitDevice();
                this.outboxAdoptStore(data.store.store_key);
                this.cloudCursor = 0;
                this.cloudLastSync = 0;
                this.cloudLastPushAt = 0;
                this._cloudPullFull = false;
                this.cloudSeedAllLocal();
                this.persistCloudState();
                this.cloudStartAutoSync();
                this.cloudMessage = 'Akun cloud dibuat. Trial 14 hari aktif. Mengunggah data lokal...';
                await this.cloudPush();
                await this.cloudPull();
            } catch (e) {
                this.cloudError = e.message;
            } finally {
                this.cloudBusy = false;
            }
        },

        async cloudLogin() {
            if (this.cloudBusy) return;
            this.cloudError = ''; this.cloudMessage = '';
            const email = String(this.cloudForm.email || '').trim();
            const password = String(this.cloudForm.password || '');
            if (!email) { this.cloudError = 'Email wajib diisi.'; return; }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { this.cloudError = 'Format email belum benar.'; return; }
            if (!password) { this.cloudError = 'Kata sandi wajib diisi.'; return; }
            this.cloudBusy = true;
            try {
                const data = await this.cloudFetch('login', 'POST', { email, password }, false);
                this.cloudAccountToken = data.token;
                this.cloudAccountEmail = data.account.email;
                this.cloudAccountName = data.account.nama;
                this.cloudStore = data.store;
                this.cloudForm.storeKey = data.store.store_key;
                this.cloudReadOnly = false;
                this.cloudCursor = 0;
                this.cloudLastSync = 0;
                this.cloudLastPushAt = 0;
                this.cloudPaymentSent = false;
                this.cloudPayCode = '';
                this.cloudTab = 'akun';
                this.cloudLanggananView = 'plans';
                this.cloudAuthMode = 'masuk';
                this.cloudForm.password = '';
                this.cloudForm.pin = '';
                this.cloudInitDevice();
                this.outboxAdoptStore(data.store.store_key);
                this._cloudPullFull = true;
                this._cloudPullFullActive = false;
                this.persistCloudState();
                this.cloudStartAutoSync();
                this.cloudMessage = 'Berhasil masuk akun cloud. Menggabungkan data...';
                await this.cloudPull();
            } catch (e) {
                this.cloudError = e.message;
            } finally {
                this.cloudBusy = false;
            }
        },

        async cloudDeviceLogin() {
            this.cloudBusy = true; this.cloudError = ''; this.cloudMessage = '';
            try {
                const data = await this.cloudFetch('device_login', 'POST', {
                    store_key: this.cloudForm.storeKey.trim(),
                    user_id: this.cloudForm.userId.trim() || 'user-admin',
                    pin: this.cloudForm.pin.trim(),
                    device_name: (navigator.userAgent || 'Browser').slice(0, 80),
                    device_id: this.cloudDeviceId || undefined
                }, false);
                this.cloudDeviceToken = data.token;
                this.cloudInitDevice();
                this.cloudStore = data.store;
                this.cloudForm.storeKey = data.store.store_key || this.cloudForm.storeKey;
                this.cloudReadOnly = false;
                // Gabungkan daftar pengguna dari server tanpa menimpa PIN lokal
                if (Array.isArray(data.users)) {
                    data.users.forEach(u => {
                        const local = this.users.find(x => x.id === u.id);
                        if (local) {
                            local.nama = u.nama || local.nama;
                            local.role = u.role || local.role;
                            local.aktif = (u.aktif !== false);
                        } else {
                            this.users.push({ id: u.id, nama: u.nama, role: u.role, pin: '123', aktif: u.aktif !== false, createdAt: u.createdAt || Date.now() });
                            this.persistUsers();
                        }
                    });
                }
                this.outboxAdoptStore(data.store.store_key);
                this.cloudCursor = 0;
                this.cloudLastSync = 0;
                this.cloudLastPushAt = 0;
                this._cloudPullFull = true;
                this._cloudPullFullActive = false;
                this.persistCloudState();
                this.cloudStartAutoSync();
                this.cloudMessage = 'Perangkat terhubung ke toko cloud. Menggabungkan data...';
                await this.cloudPull();
            } catch (e) {
                this.cloudError = e.message;
            } finally {
                this.cloudBusy = false;
            }
        },

        async cloudLogout() {
            this.cloudBusy = true; this.cloudError = ''; this.cloudMessage = '';
            try {
                const t = this.cloudToken();
                if (t) {
                    try { await this.cloudFetch('logout', 'POST', {}, t); } catch (e) { /* abaikan */ }
                }
            } finally {
                this.cloudStopAutoSync();
                this.cloudAccountToken = '';
                this.cloudDeviceToken = '';
                this.cloudStore = null;
                this.cloudReadOnly = false;
                this.cloudLastSync = 0;
                this.cloudCursor = 0;
                this.cloudLastPushAt = 0;
                this._cloudPullFull = false;
                this._cloudPullFullActive = false;
                this._cloudSyncing = false;
                this._cloudSyncAgain = false;
                this.cloudAppliedMoves = [];
                this.cloudTab = 'akun';
                this.cloudAuthMode = 'masuk';
                this.cloudRegStep = 1;
                this.cloudLanggananView = 'plans';
                this.cloudPaymentSent = false;
                this.cloudShowTransferSteps = false;
                this.cloudPayCode = '';
                this.cloudCopied = '';
                this.cloudForm.password = '';
                this.cloudForm.pin = '';
                this.persistCloudState();
                this.cloudMessage = 'Keluar dari cloud.';
                this.cloudBusy = false;
            }
        },

        async cloudRefreshMe() {
            if (!this.cloudToken()) return;
            try {
                const data = await this.cloudFetch('me', 'GET');
                if (data.store) {
                    this.cloudStore = data.store;
                    this.cloudReadOnly = false;
                    const plan = (data.store.subscription && data.store.subscription.plan) || data.store.plan;
                    if (plan === 'monthly' || plan === 'yearly') this.cloudPaymentSent = false;
                    this.persistCloudState();
                }
            } catch (e) {
                if (e.code === 'subscription_ended') {
                    this.cloudReadOnly = true;
                    if (e.data && e.data.subscription) {
                        if (this.cloudStore) this.cloudStore.subscription = e.data.subscription;
                    }
                    this.persistCloudState();
                }
            }
        },

        cloudSetWaitingStatus() {
            const n = this.outboxCount;
            if (n > 0) this.cloudSyncStatus = 'Menunggu koneksi — ' + n + ' perubahan belum terkirim.';
            else this.cloudSyncStatus = 'Offline — menunggu koneksi.';
        },

        cloudSchedulePush(delay = 700) {
            if (!this.cloudIsConnected()) return;
            if (this._cloudPushTimer) clearTimeout(this._cloudPushTimer);
            this._cloudPushTimer = setTimeout(() => {
                this._cloudPushTimer = null;
                if (!this.cloudIsConnected()) return;
                if (navigator.onLine === false) { this.cloudSetWaitingStatus(); return; }
                this.cloudSync(true);
            }, Math.max(0, Number(delay) || 0));
        },

        cloudSeedAllLocal() {
            if (!this.cloudIsConnected()) return;
            if (!this.settingsUpdatedAt) this.settingsUpdatedAt = Date.now();
            (this.barangList || []).forEach(b => {
                if (!b || b.id == null) return;
                if (!b.updatedAt) b.updatedAt = this.settingsUpdatedAt;
                this.cloudQueueProduct(b);
            });
            (this.transaksiList || []).forEach(t => { if (t && !t.demo) this.cloudQueueTransaction(t); });
            (this.pengeluaranList || []).forEach(e => { if (e && !e.demo) this.cloudQueueExpense(e); });
            (this.users || []).forEach(u => {
                if (!u || u.id == null) return;
                if (!u.updatedAt) u.updatedAt = this.settingsUpdatedAt;
                this.cloudQueueUser(u);
            });
            this.persistSettings();
            this.cloudQueueSettings();
            this.persistCloudState();
        },

        cloudBuildPushPayload(batchOps) {
            const products = new Map();
            const transactions = new Map();
            const expenses = new Map();
            const users = new Map();
            const stockMoves = [];
            let settings = null;
            (batchOps || []).forEach(op => {
                const id = String(op.id || '');
                const p = op.payload || {};
                const isDelete = op.op === 'delete' || p.deleted === true;
                if (op.entity === 'product') {
                    products.set(id, isDelete ? { id, deleted: true, updatedAt: Number(p.updatedAt) || op.ts || Date.now() } : { ...p, deleted: false });
                } else if (op.entity === 'transaction') {
                    transactions.set(id, isDelete ? { id, deleted: true, updatedAt: Number(p.updatedAt) || op.ts || Date.now() } : { ...p, deleted: false });
                } else if (op.entity === 'expense') {
                    expenses.set(id, isDelete ? { id, deleted: true, updatedAt: Number(p.updatedAt) || op.ts || Date.now() } : { ...p, deleted: false });
                } else if (op.entity === 'user') {
                    users.set(id, isDelete ? { id, deleted: true, updatedAt: Number(p.updatedAt) || op.ts || Date.now() } : { ...p, deleted: false });
                } else if (op.entity === 'stock_move') {
                    stockMoves.push(p);
                } else if (op.entity === 'settings') {
                    settings = p;
                }
            });
            const payload = {
                users: Array.from(users.values()),
                products: Array.from(products.values()),
                stock_moves: stockMoves,
                transactions: Array.from(transactions.values()),
                expenses: Array.from(expenses.values())
            };
            if (settings) payload.settings = settings;
            return payload;
        },

        async cloudPush(silent = false) {
            if (!this.cloudToken() || !this.cloudStore) { if (!silent) this.cloudError = 'Belum terhubung ke cloud.'; return false; }
            const storeKey = (this.cloudStore && this.cloudStore.store_key) || '';
            const batchOps = (this.outbox || []).filter(op => !op.storeKey || op.storeKey === storeKey);
            if (!batchOps.length) {
                if (!silent) this.cloudSyncStatus = 'Tidak ada perubahan lokal untuk diunggah.';
                return true;
            }
            if (navigator.onLine === false) {
                this.cloudSetWaitingStatus();
                return false;
            }
            this.cloudBusy = true;
            if (!silent) { this.cloudError = ''; this.cloudSyncStatus = 'Mengunggah...'; }
            try {
                const payload = this.cloudBuildPushPayload(batchOps);
                const data = await this.cloudFetch('sync/push', 'POST', payload);
                const ackIds = new Set(batchOps.map(op => op.opId));
                // Hanya buang item yang benar-benar ikut batch dan sudah dikonfirmasi server.
                // Perubahan baru yang masuk selama request berjalan tetap di outbox.
                this.outbox = (this.outbox || []).filter(op => !ackIds.has(op.opId));
                this.outboxPersist();
                if (data && data.subscription) {
                    if (!this.cloudStore.subscription) this.cloudStore.subscription = {};
                    this.cloudStore.subscription = data.subscription;
                }
                this.cloudLastSync = Date.now();
                this.cloudLastPushAt = Date.now(); // informatif saja, bukan cursor/filter payload
                this.cloudSettingsDirty = (this.outbox || []).some(op => op.entity === 'settings' && (!op.storeKey || op.storeKey === storeKey));
                this.cloudReadOnly = false;
                this.persistCloudState();
                if (!silent) {
                    this.cloudSyncStatus = this.outboxCount > 0 ? 'Unggah sebagian selesai, masih ada ' + this.outboxCount + ' perubahan.' : 'Unggah selesai.';
                    this.cloudMessage = 'Data lokal berhasil diunggah ke cloud.';
                }
                if (this.outboxCount > 0) this.cloudSchedulePush(400);
                return true;
            } catch (e) {
                if (e.code === 'subscription_ended') {
                    this.cloudReadOnly = true;
                    if (e.data && e.data.subscription && this.cloudStore) this.cloudStore.subscription = e.data.subscription;
                    this.persistCloudState();
                    if (!silent) this.cloudSyncStatus = 'Langganan habis: baca-saja.';
                } else if (e.code === 'store_suspended') {
                    this.cloudReadOnly = true;
                    if (!silent) this.cloudSyncStatus = 'Toko ditangguhkan.';
                } else {
                    if (!silent) this.cloudError = e.message;
                    if (!silent) this.cloudSyncStatus = 'Gagal mengunggah. Perubahan tetap tersimpan di antrean.';
                    this.outboxPersist();
                }
                return false;
            } finally {
                this.cloudBusy = false;
            }
        },

        clouMergeProduct(p) {
            const id = String(p.id);
            const remoteTs = Number(p.updatedAt) || 0;
            const tomb = this.tombstoneGet('products', id);
            const localIdx = this.barangList.findIndex(b => String(b.id) === id);
            const local = localIdx >= 0 ? this.barangList[localIdx] : null;
            const pending = this.outboxHasPendingProduct(id);
            if (p.deleted) {
                if (remoteTs >= tomb) this.tombstoneSet('products', id, remoteTs || Date.now());
                if (local && !pending && remoteTs >= (Number(local.updatedAt) || 0)) {
                    this.barangList = this.barangList.filter(b => String(b.id) !== id);
                    this.persistBarang();
                }
                return false;
            }
            if (tomb && tomb > remoteTs) return false; // tombstone lokal lebih baru, jangan hidupkan lagi
            const obj = {
                id: local ? local.id : p.id,
                kode: p.kode || '',
                nama: p.nama || '',
                rak: p.rak || '-',
                stok: Number(p.stok) || 0,
                minStok: Number(p.minStok) || 0,
                isiPack: Number(p.isiPack) || 1,
                isiDus: Number(p.isiDus) || 0,
                hargaBeliPcs: Number(p.hargaBeliPcs) || 0,
                hargaJualPcs: Number(p.hargaJualPcs) || 0,
                hargaJualPack: Number(p.hargaJualPack) || 0,
                updatedAt: remoteTs
            };
            if (!local) {
                if (pending) return false;
                this.tombstoneRemove('products', id);
                this.barangList.push(obj);
                this.persistBarang();
                return true;
            }
            if (pending) return false; // jangan timpa perubahan lokal yang belum terkirim
            const localTs = Number(local.updatedAt) || 0;
            if (remoteTs >= localTs) {
                if (local.deleted) return false;
                this.barangList[localIdx] = { ...local, ...obj, id: local.id };
                this.persistBarang();
                return true;
            }
            if (this._cloudPullFullActive) {
                // Data lokal lebih baru dan belum ada di outbox (mis. upgrade dari versi lama).
                this.cloudQueueProduct(local);
            }
            return false;
        },

        cloudDetectStockConflict(remoteTrx) {
            if (!remoteTrx || !remoteTrx.id) return;
            const rid = String(remoteTrx.id);
            const rEff = Number(remoteTrx.effectiveTs) || Number(remoteTrx.ts) || 0;
            const rItems = (remoteTrx.items || []).filter(it => it && Number(it.qtyPcsPotong) > 0 && it.id != null);
            if (!rItems.length) return;
            const others = (this.transaksiList || []).filter(t =>
                t && String(t.id) !== rid && !t.demo && !this.transaksiVoided(t)
            );
            rItems.forEach(ri => {
                const rQty = (Number(ri.qty) || 0) * (Number(ri.qtyPcsPotong) || 1);
                if (!(rQty > 0)) return;
                others.forEach(lt => {
                    const li = (lt.items || []).find(it => it && String(it.id) === String(ri.id) && Number(it.qtyPcsPotong) > 0);
                    if (!li) return;
                    const lQty = (Number(li.qty) || 0) * (Number(li.qtyPcsPotong) || 1);
                    if (!(lQty > 0)) return;
                    const lEff = Number(lt.effectiveTs) || Number(lt.ts) || 0;
                    const lBefore = Number(li.stokSebelum);
                    const rBefore = Number(ri.stokSebelum);
                    let conflict = false;
                    if (Number.isFinite(lBefore) && Number.isFinite(rBefore) && (lBefore > 0 || rBefore > 0)) {
                        // Stok tersedia saat transaksi dibuat tidak cukup untuk kedua penjualan.
                        if (lQty + rQty > Math.max(lBefore, rBefore)) conflict = true;
                    } else if (Number(li.stokSesudah) < 0 || Number(ri.stokSesudah) < 0) {
                        conflict = true;
                    }
                    if (!conflict) return;
                    // Aturan stok-1: effectiveTs paling awal menang; yang kalah masuk konflik_stok.
                    let winner = lt, loser = remoteTrx;
                    if (rEff < lEff || (rEff === lEff && rid < String(lt.id))) {
                        winner = remoteTrx; loser = lt;
                    }
                    const loserItem = loser === remoteTrx ? ri : li;
                    const loserQty = loser === remoteTrx ? rQty : lQty;
                    this.konflikAdd({
                        trxId: loser.id,
                        productId: ri.id,
                        productName: loserItem.nama || ri.nama || '',
                        qty: loserQty,
                        reason: 'stok_1_konflik',
                        winnerTrxId: winner.id,
                        effectiveTs: Number(loser.effectiveTs) || Number(loser.ts) || 0,
                        deviceId: loser.deviceId || ''
                    });
                    const los = (this.transaksiList || []).find(x => String(x.id) === String(loser.id));
                    if (los && !los.konflikStok) {
                        los.konflikStok = true;
                        this.persistTrx();
                    }
                });
            });
        },

        cloudMergeTransaction(t) {
            const id = String(t.id);
            const remoteTs = Number(t.updatedAt) || Number(t.ts) || 0;
            const tomb = this.tombstoneGet('transactions', id);
            const idx = this.transaksiList.findIndex(x => String(x.id) === id);
            if (t.deleted) {
                if (remoteTs >= tomb) this.tombstoneSet('transactions', id, remoteTs || Date.now());
                if (idx >= 0 && !this.outboxHasPending('transaction', id)) {
                    this.transaksiList.splice(idx, 1);
                    this.persistTrx();
                }
                return false;
            }
            if (tomb && tomb > remoteTs) return false;
            if (idx >= 0) {
                // Transaksi append-only: jangan timpa data lama, tetapi status void dari perangkat lain boleh diterapkan.
                const localTrx = this.transaksiList[idx];
                if ((t.voided || t.void || t.status === 'void') && !this.transaksiVoided(localTrx)) {
                    const localTs = Number(localTrx.updatedAt) || Number(localTrx.ts) || 0;
                    if (remoteTs >= localTs) {
                        localTrx.voided = true;
                        localTrx.voidedAt = Number(t.voidedAt) || remoteTs || Date.now();
                        localTrx.voidedBy = t.voidedBy || '';
                        localTrx.updatedAt = remoteTs || Date.now();
                        this.persistTrx();
                        this.konflikResolveFor(id);
                        return true;
                    }
                }
                return false;
            }
            const merged = this.migrateTrx(t);
            this.transaksiList.push(merged);
            this.persistTrx();
            this.cloudDetectStockConflict(merged);
            if (Array.isArray(t.konflik_stok)) {
                t.konflik_stok.forEach(k => {
                    if (!k || typeof k !== 'object') return;
                    this.konflikAdd({ ...k, trxId: k.trxId || k.trx_id || merged.id });
                });
            }
            return true;
        },

        cloudMergeExpense(e) {
            const id = String(e.id);
            const remoteTs = Number(e.updatedAt) || Number(e.ts) || 0;
            const tomb = this.tombstoneGet('expenses', id);
            const idx = this.pengeluaranList.findIndex(x => String(x.id) === id);
            if (e.deleted) {
                if (remoteTs >= tomb) this.tombstoneSet('expenses', id, remoteTs || Date.now());
                if (idx >= 0 && !this.outboxHasPending('expense', id)) {
                    this.pengeluaranList.splice(idx, 1);
                    this.persistExp();
                }
                return false;
            }
            if (tomb && tomb > remoteTs) return false;
            if (idx >= 0) return false;
            this.pengeluaranList.push(this.migrateExp(e));
            this.persistExp();
            return true;
        },

        cloudMergeUser(u) {
            const id = String(u.id);
            const remoteTs = Number(u.updatedAt) || 0;
            const tomb = this.tombstoneGet('users', id);
            const idx = this.users.findIndex(x => String(x.id) === id);
            const local = idx >= 0 ? this.users[idx] : null;
            const pending = this.outboxHasPending('user', id);
            if (u.deleted) {
                if (remoteTs >= tomb) this.tombstoneSet('users', id, remoteTs || Date.now());
                if (local && !pending && remoteTs >= (Number(local.updatedAt) || 0)) {
                    this.users = this.users.filter(x => String(x.id) !== id);
                    this.persistUsers();
                }
                return false;
            }
            if (tomb && tomb > remoteTs) return false;
            if (!local) {
                if (pending) return false;
                this.tombstoneRemove('users', id);
                this.users.push({ id: u.id, nama: u.nama || 'Pengguna', role: u.role === 'admin' ? 'admin' : 'kasir', pin: '123', aktif: u.aktif !== false, createdAt: Number(u.createdAt) || Date.now(), updatedAt: remoteTs });
                this.persistUsers();
                return true;
            }
            if (pending) return false;
            const localTs = Number(local.updatedAt) || 0;
            if (remoteTs >= localTs) {
                local.nama = u.nama || local.nama;
                local.role = u.role === 'admin' ? 'admin' : 'kasir';
                local.aktif = (u.aktif !== false);
                local.updatedAt = remoteTs;
                this.persistUsers();
                return true;
            }
            if (this._cloudPullFullActive) this.cloudQueueUser(local);
            return false;
        },

        cloudMergeSettings(s) {
            if (!s || typeof s !== 'object') return false;
            const remoteTs = Number(s.updatedAt) || 0;
            const localTs = Number(this.settingsUpdatedAt) || 0;
            const pending = this.outboxHasPending('settings', 'settings');
            if (pending && localTs >= remoteTs) return false; // perubahan lokal belum terkirim dan tidak lebih lama
            if (remoteTs > localTs || (!localTs && !pending)) {
                this.storeName = s.storeName != null ? s.storeName : this.storeName;
                this.storeAddress = s.storeAddress != null ? s.storeAddress : this.storeAddress;
                this.storePhone = s.storePhone != null ? s.storePhone : this.storePhone;
                this.storeFooter = s.storeFooter != null ? s.storeFooter : this.storeFooter;
                this.fiturDiskon = (s.fiturDiskon !== false);
                if (s.tarifs) this.tarifs = { ...this.tarifs, ...s.tarifs };
                if (s.fotoTarifList) this.fotoTarifList = { ...this.fotoTarifList, ...s.fotoTarifList };
                localStorage.setItem(HNF.tarifs, JSON.stringify(this.tarifs));
                localStorage.setItem(HNF.foto, JSON.stringify(this.fotoTarifList));
                this.settingsUpdatedAt = remoteTs || this.settingsUpdatedAt;
                this.persistSettings();
                if (pending) {
                    // Remote lebih baru: buang antrean pengaturan lama agar tidak menimpa remote.
                    this.outbox = (this.outbox || []).filter(x => x.entity !== 'settings');
                    this.outboxPersist();
                    this.cloudSettingsDirty = false;
                }
                return true;
            }
            if (this._cloudPullFullActive && localTs > remoteTs && !pending) this.cloudQueueSettings();
            return false;
        },

        cloudApplyStockMoves(moves, pulledProductIds) {
            if (!Array.isArray(moves) || !moves.length) return false;
            if (!Array.isArray(this.cloudAppliedMoves)) this.cloudAppliedMoves = [];
            const applied = new Set(this.cloudAppliedMoves.map(String));
            let changed = false;
            moves.forEach(m => {
                const mid = String((m && m.id) || '');
                if (!mid || applied.has(mid)) return;
                applied.add(mid);
                this.cloudAppliedMoves.push(mid);
                const pid = String(m.product_id != null ? m.product_id : (m.productId != null ? m.productId : ''));
                if (!pid) return;
                if (pulledProductIds && pulledProductIds.has(pid)) return; // produk sudah membawa stok terbaru dari server
                if (this.outboxHasPendingProduct(pid)) return;
                const b = this.barangList.find(x => String(x.id) === pid);
                if (!b) return;
                const delta = Number(m.qty != null ? m.qty : (m.delta != null ? m.delta : 0)) || 0;
                if (!delta) return;
                b.stok = (Number(b.stok) || 0) + delta;
                changed = true;
            });
            if (this.cloudAppliedMoves.length > 2000) this.cloudAppliedMoves = this.cloudAppliedMoves.slice(-2000);
            if (changed) this.persistBarang();
            return changed;
        },

        cloudSeedMissingAfterFullPull(seen) {
            if (!seen || !this.cloudIsConnected()) return;
            (this.barangList || []).forEach(b => {
                const id = String(b.id);
                if (seen.products.has(id)) return;
                if (!(Number(b.updatedAt) > 0)) return; // lewati produk bawaan yang belum pernah diubah
                if (this.tombstoneGet('products', id)) return;
                this.cloudQueueProduct(b);
            });
            (this.transaksiList || []).forEach(t => {
                const id = String(t.id);
                if (seen.transactions.has(id) || t.demo) return;
                if (this.tombstoneGet('transactions', id)) return;
                this.cloudQueueTransaction(t);
            });
            (this.pengeluaranList || []).forEach(e => {
                const id = String(e.id);
                if (seen.expenses.has(id) || e.demo) return;
                if (this.tombstoneGet('expenses', id)) return;
                this.cloudQueueExpense(e);
            });
            (this.users || []).forEach(u => {
                const id = String(u.id);
                if (seen.users.has(id)) return;
                if (!(Number(u.updatedAt) > 0)) return;
                if (this.tombstoneGet('users', id)) return;
                this.cloudQueueUser(u);
            });
            if (!seen.settings && (Number(this.settingsUpdatedAt) > 0)) this.cloudQueueSettings();
        },

        async cloudPull(silent = false) {
            if (!this.cloudToken() || !this.cloudStore) { if (!silent) this.cloudError = 'Belum terhubung ke cloud.'; return false; }
            if (this._printing) {
                this._cloudPendingPull = true;
                if (!silent) this.cloudSyncStatus = 'Menunggu proses cetak selesai...';
                return false;
            }
            if (navigator.onLine === false) {
                this.cloudSetWaitingStatus();
                return false;
            }
            this.cloudBusy = true;
            if (!silent) { this.cloudError = ''; this.cloudSyncStatus = 'Mengunduh...'; }
            const fieldActive = !!this._cloudPullFull;
            this._cloudPullFull = false;
            this._cloudPullFullActive = fieldActive;
            const seen = { products: new Set(), transactions: new Set(), expenses: new Set(), users: new Set(), settings: false };
            let cursor = this.cloudCursor || 0;
            let hasMore = true;
            try {
                this.cloudReplaceOnPull = false;
                let page = 0;
                while (hasMore && page < 200) {
                    page++;
                    const data = await this.cloudFetch('sync/pull?since=' + cursor, 'GET');
                    const d = data.data || {};
                    const pageProductIds = new Set((d.products || []).map(p => String(p.id)));
                    if (Array.isArray(d.products)) {
                        d.products.forEach(p => {
                            if (!p || p.id == null) return;
                            seen.products.add(String(p.id));
                            this.clouMergeProduct(p);
                        });
                    }
                    if (Array.isArray(d.stock_moves) && d.stock_moves.length) {
                        this.cloudApplyStockMoves(d.stock_moves, pageProductIds);
                    }
                    if (Array.isArray(d.transactions)) {
                        d.transactions.forEach(t => {
                            if (!t || t.id == null) return;
                            seen.transactions.add(String(t.id));
                            this.cloudMergeTransaction(t);
                        });
                        this.transaksiList.sort((a, b) => (b.ts || 0) - (a.ts || 0));
                    }
                    if (Array.isArray(d.expenses)) {
                        d.expenses.forEach(e => {
                            if (!e || e.id == null) return;
                            seen.expenses.add(String(e.id));
                            this.cloudMergeExpense(e);
                        });
                        this.pengeluaranList.sort((a, b) => (b.ts || 0) - (a.ts || 0));
                    }
                    if (d.settings) {
                        seen.settings = true;
                        this.cloudMergeSettings(d.settings);
                    }
                    if (Array.isArray(d.users)) {
                        d.users.forEach(u => {
                            if (!u || u.id == null) return;
                            seen.users.add(String(u.id));
                            this.cloudMergeUser(u);
                        });
                    }
                    cursor = data.cursor != null ? data.cursor : cursor;
                    hasMore = !!data.has_more;
                    if (data.subscription) {
                        if (!this.cloudStore) this.cloudStore = {};
                        this.cloudStore.subscription = data.subscription;
                        if (data.subscription.plan === 'monthly' || data.subscription.plan === 'yearly') this.cloudPaymentSent = false;
                    }
                    this.cloudReadOnly = false;
                }
                // Cursor pull hanya boleh maju dari respons sync/pull, tidak pernah dari push.
                this.cloudCursor = cursor || this.cloudCursor;
                this.cloudLastSync = Date.now();
                if (fieldActive) this.cloudSeedMissingAfterFullPull(seen);
                this.persistCloudState();
                this.outboxPersist();
                if (this.outboxCount > 0 && !this._cloudSyncing) this.cloudSchedulePush(500);
                if (!silent) {
                    this.cloudSyncStatus = this.outboxCount > 0 ? 'Unduh selesai — ' + this.outboxCount + ' perubahan menunggu diunggah.' : 'Sinkron selesai.';
                    this.cloudMessage = 'Data cloud berhasil dimuat ke perangkat.';
                }
                this.$nextTick(() => this.renderCharts());
                return true;
            } catch (e) {
                if (e.code === 'subscription_ended') {
                    this.cloudReadOnly = true;
                    if (e.data && e.data.subscription && this.cloudStore) this.cloudStore.subscription = e.data.subscription;
                    this.persistCloudState();
                    if (!silent) this.cloudSyncStatus = 'Langganan habis: baca-saja.';
                } else {
                    if (!silent) this.cloudError = e.message;
                    if (!silent) this.cloudSyncStatus = 'Gagal mengunduh. Data lokal tetap aman.';
                }
                return false;
            } finally {
                this._cloudPullFullActive = false;
                this.cloudBusy = false;
            }
        },

        async cloudSync(silent = false) {
            if (!this.cloudToken() || !this.cloudStore) {
                if (!silent) this.cloudError = 'Belum terhubung ke cloud.';
                return;
            }
            if (this._cloudSyncing) { this._cloudSyncAgain = true; return; }
            if (navigator.onLine === false) {
                this.cloudSetWaitingStatus();
                if (!silent) this.notify('Tidak ada koneksi internet. Perubahan tetap tersimpan di antrean.', 'info');
                return;
            }
            this._cloudSyncing = true;
            try {
                const pushed = await this.cloudPush(silent);
                if (!this.cloudReadOnly) await this.cloudPull(silent);
                if (pushed && this.outboxCount > 0) this.cloudSchedulePush(400);
            } finally {
                this._cloudSyncing = false;
                if (this._cloudSyncAgain) {
                    this._cloudSyncAgain = false;
                    setTimeout(() => this.cloudSync(true), 100);
                }
            }
        },

        cloudStartAutoSync() {
            if (this._cloudAutoSyncTimer) return;
            this._cloudAutoSyncTimer = setInterval(() => {
                if (navigator.onLine === false) return;
                if (!this.cloudToken() || !this.cloudStore) return;
                if (this.cloudBusy || this._cloudSyncing) return;
                this.cloudSync(true);
            }, 15000);
        },

        cloudStopAutoSync() {
            if (this._cloudAutoSyncTimer) { clearInterval(this._cloudAutoSyncTimer); this._cloudAutoSyncTimer = null; }
            if (this._cloudPushTimer) { clearTimeout(this._cloudPushTimer); this._cloudPushTimer = null; }
        },

        cloudSelectPlan(plan) {
            const next = (plan === 'yearly') ? 'yearly' : 'monthly';
            if (next === this.cloudSelectedPlan) return;
            this.cloudSelectedPlan = next;
            this.cloudPaymentSent = false;
            this.cloudPayCode = '';
            this.cloudError = '';
            this.cloudMessage = '';
            this.persistCloudState();
        },

        get cloudPaymentStep() {
            if (this.cloudPaymentSent) return 2;
            const s = this.cloudSubscription;
            const plan = this.cloudPlanRaw;
            if (plan !== 'trial' && s && Number(s.days_left) > 0 && !this.cloudReadOnly) return 3;
            return 1;
        },

        cloudEnsurePayCode() {
            let code = String(this.cloudPayCode || '').replace(/\D/g, '');
            if (code.length === 3) return code;
            code = String(Math.floor(Math.random() * 900) + 100);
            this.cloudPayCode = code;
            return code;
        },

        cloudGoPayment() {
            if (!this.cloudIsConnected()) { this.cloudError = 'Belum terhubung ke cloud.'; return; }
            this.cloudError = '';
            this.cloudMessage = '';
            this.cloudSelectedPlan = (this.cloudSelectedPlan === 'monthly') ? 'monthly' : 'yearly';
            this.cloudEnsurePayCode();
            this.cloudLanggananView = 'payment';
            this.cloudShowTransferSteps = false;
            this.persistCloudState();
            this.cloudScrollTop();
        },

        cloudBackToPlans() {
            this.cloudLanggananView = 'plans';
            this.cloudShowTransferSteps = false;
            this.cloudError = '';
            this.cloudMessage = '';
            this.cloudScrollTop();
        },

        async cloudConfirmTransfer() {
            if (this.cloudBusy) return;
            const ok = await this.cloudNotifyPayment();
            if (ok) {
                this.cloudPaymentSent = true;
                this.cloudShowTransferSteps = false;
                this.persistCloudState();
            }
        },

        async cloudNotifyPayment() {
            if (!this.cloudIsConnected()) { this.cloudError = 'Belum terhubung ke cloud.'; return false; }
            this.cloudBusy = true; this.cloudError = ''; this.cloudMessage = '';
            try {
                const plan = (this.cloudSelectedPlan === 'yearly') ? 'yearly' : 'monthly';
                const amount = (plan === 'yearly') ? 250000 : 25000;
                const data = await this.cloudFetch('notify/payment', 'POST', {
                    plan: plan,
                    amount: amount
                });
                if (data && data.sent) {
                    this.cloudMessage = 'Notifikasi pembayaran terkirim ke admin. Tunggu aktivasi max 1x24 jam.';
                } else {
                    this.cloudMessage = 'Permintaan tercatat. Notifikasi Telegram belum aktif; admin akan cek manual.';
                }
                return true;
            } catch (e) {
                this.cloudError = e.message;
                return false;
            } finally {
                this.cloudBusy = false;
            }
        },

        cloudCopy(text, label) {
            const value = String(text == null ? '' : text);
            const done = () => {
                this.cloudCopied = label;
                if (this._cloudCopyTimer) clearTimeout(this._cloudCopyTimer);
                this._cloudCopyTimer = setTimeout(() => {
                    if (this.cloudCopied === label) this.cloudCopied = '';
                }, 1800);
            };
            const fallback = () => {
                try {
                    const ta = document.createElement('textarea');
                    ta.value = value;
                    ta.setAttribute('readonly', '');
                    ta.style.position = 'fixed';
                    ta.style.top = '-1000px';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    try { ta.setSelectionRange(0, value.length); } catch (e) { /* abaikan */ }
                    document.execCommand('copy');
                    document.body.removeChild(ta);
                    done();
                } catch (e) { /* abaikan */ }
            };
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(value).then(done).catch(fallback);
            } else {
                fallback();
            }
        },

        cloudCopyNominal() {
            this.cloudCopy(this.cloudPaymentInfo().total, 'nominal');
        },

        cloudCopyRekening() {
            this.cloudCopy(this.cloudPaymentInfo().rekening, 'rekening');
        },

        cloudPayment() {
            return this.cloudPaymentInfo();
        },

        cloudPaymentInfo() {
            const plan = (this.cloudSelectedPlan === 'yearly') ? 'yearly' : 'monthly';
            const amount = (plan === 'yearly') ? 250000 : 25000;
            const code = this.cloudEnsurePayCode();
            const total = amount + Number(code);
            return {
                plan: plan,
                bank: 'bluAccount',
                rekening: '003913400778',
                nama: 'CEPI ANANDA',
                amount: amount,
                code: code,
                total: total,
                base: this.formatRupiah(amount).slice(0, -3),
                totalFormatted: 'Rp' + this.formatRupiah(total),
                wa: '087875041643',
                waIntl: '6287875041643'
            };
        }
    };
}

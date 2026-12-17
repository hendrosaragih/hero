/* UI strings for the public site. Content (role, summary, modules) is localized inside the JSON files. */
window.I18N_LANGS = [
  ['en', 'English'], ['id', 'Bahasa Indonesia'], ['zh', '中文'], ['es', 'Español'],
  ['de', 'Deutsch'], ['fr', 'Français'], ['ja', '日本語']
];
window.I18N = {
  en: {
    nav_about: 'About', nav_experience: 'Experience', nav_stack: 'Tech Stack', nav_modules: 'Module Ecosystem',
    export_json: 'Export JSON', print_pdf: 'Print / PDF', toggle_theme: 'Toggle light/dark theme', open_menu: 'Open menu', language: 'Language',
    loading: 'Loading profile',
    error_title: 'Profile failed to load', error_body: 'The profile.json file could not be fetched. Check your connection or try again shortly.', retry: 'Try again',
    stat_companies: 'Companies', stat_roles: 'Roles', stat_publications: 'Publications & Projects', stat_awards: 'Awards & Certifications',
    competencies: 'Core competencies', connect: 'Connect',
    exp_kicker: '# Experience & Education', exp_title: 'Career journey',
    card_experience: 'Work experience', card_education: 'Education', card_certifications: 'Certifications', card_languages: 'Languages', card_publications: 'Publications & patents', card_awards: 'Honors & awards',
    current: 'current',
    stack_kicker: '# Tech Stack', stack_title: 'Technical skills',
    mod_kicker: '# Module Ecosystem', mod_title: 'The platform in progress',
    mod_desc: 'One domain, many modules — each module is an independent microservice behind a single gateway. Click a card to preview it.',
    mod_empty: 'The module list is not available yet.', preview: 'Preview',
    status_live: 'Live', status_soon: 'Coming Soon', status_planned: 'Planned', status_idea: 'Idea', phase: 'Phase {n}',
    close: 'Close', features: 'Planned features', mock: 'Mock UI — preview only, not functional yet.', viewing: 'You are looking at this module right now.',
    chat_q: 'What is his main experience in GenAI?', chat_a: 'He currently works as {role} at {company}, focusing on end-to-end Generative AI and Agentic AI platforms.',
    chat_ph: 'Ask about the resume…', chat_src: 'source: profile.json · RAG',
    msg_name: 'Name', msg_name_ph: 'Your name', msg_body: 'Message', msg_body_ph: 'Write a message for {name}…', msg_via: 'Send via', msg_when: 'Schedule', msg_now: 'Now', msg_send: 'Leave message',
    st_code: 'Ticker', st_trend: 'Trend', st_pl: 'P/L', st_note: 'Tickers and figures are illustrative, not investment advice.',
    footer_swarm: 'Served by nginx on Docker Swarm · deployed via Jenkins & GHCR', footer_pages: 'Hosted on GitHub Pages · deployed via GitHub Actions'
  },
  id: {
    nav_about: 'Tentang', nav_experience: 'Pengalaman', nav_stack: 'Tech Stack', nav_modules: 'Ekosistem Modul',
    export_json: 'Export JSON', print_pdf: 'Cetak / PDF', toggle_theme: 'Ganti tema terang/gelap', open_menu: 'Buka menu', language: 'Bahasa',
    loading: 'Memuat profil',
    error_title: 'Profil gagal dimuat', error_body: 'File profile.json tidak bisa diambil. Periksa koneksi atau coba beberapa saat lagi.', retry: 'Coba lagi',
    stat_companies: 'Perusahaan', stat_roles: 'Peran', stat_publications: 'Publikasi & Proyek', stat_awards: 'Penghargaan & Sertifikasi',
    competencies: 'Kompetensi inti', connect: 'Terhubung',
    exp_kicker: '# Pengalaman & Pendidikan', exp_title: 'Perjalanan karier',
    card_experience: 'Pengalaman kerja', card_education: 'Pendidikan', card_certifications: 'Sertifikasi', card_languages: 'Bahasa', card_publications: 'Publikasi & paten', card_awards: 'Penghargaan',
    current: 'saat ini',
    stack_kicker: '# Tech Stack', stack_title: 'Keahlian teknis',
    mod_kicker: '# Ekosistem Modul', mod_title: 'Platform yang sedang dibangun',
    mod_desc: 'Satu domain, banyak modul — tiap modul adalah microservice independen di belakang satu gateway. Klik kartu untuk melihat preview.',
    mod_empty: 'Daftar modul belum tersedia.', preview: 'Preview',
    status_live: 'Live', status_soon: 'Segera Hadir', status_planned: 'Direncanakan', status_idea: 'Ide', phase: 'Fase {n}',
    close: 'Tutup', features: 'Rencana fitur', mock: 'Mock UI — hanya preview, belum fungsional.', viewing: 'Modul ini sedang Anda lihat.',
    chat_q: 'Apa pengalaman utamanya di bidang GenAI?', chat_a: 'Saat ini ia bekerja sebagai {role} di {company}, fokus pada platform Generative AI & Agentic AI end-to-end.',
    chat_ph: 'Tanya tentang resume…', chat_src: 'sumber: profile.json · RAG',
    msg_name: 'Nama', msg_name_ph: 'Nama Anda', msg_body: 'Pesan', msg_body_ph: 'Tulis pesan untuk {name}…', msg_via: 'Kirim via', msg_when: 'Jadwal', msg_now: 'Sekarang', msg_send: 'Titip pesan',
    st_code: 'Kode', st_trend: 'Tren', st_pl: 'L/R', st_note: 'Kode & angka adalah data ilustrasi, bukan rekomendasi investasi.',
    footer_swarm: 'Disajikan nginx di Docker Swarm · deploy via Jenkins & GHCR', footer_pages: 'Di-hosting di GitHub Pages · deploy via GitHub Actions'
  },
  zh: {
    nav_about: '关于', nav_experience: '经历', nav_stack: '技术栈', nav_modules: '模块生态',
    export_json: '导出 JSON', print_pdf: '打印 / PDF', toggle_theme: '切换浅色/深色主题', open_menu: '打开菜单', language: '语言',
    loading: '正在加载个人资料',
    error_title: '个人资料加载失败', error_body: '无法获取 profile.json 文件。请检查网络连接或稍后重试。', retry: '重试',
    stat_companies: '公司', stat_roles: '职位', stat_publications: '论文与项目', stat_awards: '奖项与认证',
    competencies: '核心能力', connect: '联系方式',
    exp_kicker: '# 经历与教育', exp_title: '职业历程',
    card_experience: '工作经历', card_education: '教育背景', card_certifications: '认证', card_languages: '语言', card_publications: '论文与专利', card_awards: '荣誉与奖项',
    current: '在职',
    stack_kicker: '# 技术栈', stack_title: '技术能力',
    mod_kicker: '# 模块生态', mod_title: '正在构建的平台',
    mod_desc: '一个域名，多个模块——每个模块都是位于统一网关之后的独立微服务。点击卡片查看预览。',
    mod_empty: '模块列表暂不可用。', preview: '预览',
    status_live: '已上线', status_soon: '即将推出', status_planned: '规划中', status_idea: '构想', phase: '第 {n} 阶段',
    close: '关闭', features: '计划功能', mock: '界面示意——仅供预览，尚未可用。', viewing: '您正在浏览此模块。',
    chat_q: '他在生成式 AI 方面的主要经验是什么？', chat_a: '他目前在 {company} 担任 {role}，专注于端到端的生成式 AI 与智能体 AI 平台。',
    chat_ph: '询问有关简历的问题…', chat_src: '来源：profile.json · RAG',
    msg_name: '姓名', msg_name_ph: '您的姓名', msg_body: '留言', msg_body_ph: '给 {name} 写一条留言…', msg_via: '发送方式', msg_when: '发送时间', msg_now: '立即', msg_send: '提交留言',
    st_code: '代码', st_trend: '走势', st_pl: '盈亏', st_note: '代码与数据仅为示例，不构成投资建议。',
    footer_swarm: '由 Docker Swarm 上的 nginx 提供服务 · 通过 Jenkins 与 GHCR 部署', footer_pages: '托管于 GitHub Pages · 通过 GitHub Actions 部署'
  },
  es: {
    nav_about: 'Sobre mí', nav_experience: 'Experiencia', nav_stack: 'Tecnologías', nav_modules: 'Ecosistema de módulos',
    export_json: 'Exportar JSON', print_pdf: 'Imprimir / PDF', toggle_theme: 'Cambiar tema claro/oscuro', open_menu: 'Abrir menú', language: 'Idioma',
    loading: 'Cargando perfil',
    error_title: 'No se pudo cargar el perfil', error_body: 'No se pudo obtener el archivo profile.json. Revisa tu conexión o inténtalo de nuevo en unos momentos.', retry: 'Reintentar',
    stat_companies: 'Empresas', stat_roles: 'Puestos', stat_publications: 'Publicaciones y proyectos', stat_awards: 'Premios y certificaciones',
    competencies: 'Competencias clave', connect: 'Contacto',
    exp_kicker: '# Experiencia y formación', exp_title: 'Trayectoria profesional',
    card_experience: 'Experiencia laboral', card_education: 'Formación', card_certifications: 'Certificaciones', card_languages: 'Idiomas', card_publications: 'Publicaciones y patentes', card_awards: 'Reconocimientos',
    current: 'actual',
    stack_kicker: '# Tecnologías', stack_title: 'Habilidades técnicas',
    mod_kicker: '# Ecosistema de módulos', mod_title: 'La plataforma en construcción',
    mod_desc: 'Un dominio, muchos módulos: cada módulo es un microservicio independiente detrás de un único gateway. Haz clic en una tarjeta para ver la vista previa.',
    mod_empty: 'La lista de módulos aún no está disponible.', preview: 'Vista previa',
    status_live: 'Activo', status_soon: 'Próximamente', status_planned: 'Planificado', status_idea: 'Idea', phase: 'Fase {n}',
    close: 'Cerrar', features: 'Funciones previstas', mock: 'Maqueta de UI: solo vista previa, aún no funcional.', viewing: 'Estás viendo este módulo ahora mismo.',
    chat_q: '¿Cuál es su principal experiencia en IA generativa?', chat_a: 'Actualmente trabaja como {role} en {company}, centrado en plataformas de IA generativa e IA agéntica de extremo a extremo.',
    chat_ph: 'Pregunta sobre el currículum…', chat_src: 'fuente: profile.json · RAG',
    msg_name: 'Nombre', msg_name_ph: 'Tu nombre', msg_body: 'Mensaje', msg_body_ph: 'Escribe un mensaje para {name}…', msg_via: 'Enviar por', msg_when: 'Programar', msg_now: 'Ahora', msg_send: 'Dejar mensaje',
    st_code: 'Ticker', st_trend: 'Tendencia', st_pl: 'G/P', st_note: 'Los tickers y cifras son ilustrativos, no constituyen asesoramiento de inversión.',
    footer_swarm: 'Servido por nginx en Docker Swarm · desplegado con Jenkins y GHCR', footer_pages: 'Alojado en GitHub Pages · desplegado con GitHub Actions'
  },
  de: {
    nav_about: 'Über mich', nav_experience: 'Erfahrung', nav_stack: 'Tech-Stack', nav_modules: 'Modul-Ökosystem',
    export_json: 'JSON exportieren', print_pdf: 'Drucken / PDF', toggle_theme: 'Helles/dunkles Design umschalten', open_menu: 'Menü öffnen', language: 'Sprache',
    loading: 'Profil wird geladen',
    error_title: 'Profil konnte nicht geladen werden', error_body: 'Die Datei profile.json konnte nicht abgerufen werden. Prüfen Sie Ihre Verbindung oder versuchen Sie es gleich erneut.', retry: 'Erneut versuchen',
    stat_companies: 'Unternehmen', stat_roles: 'Positionen', stat_publications: 'Publikationen & Projekte', stat_awards: 'Auszeichnungen & Zertifikate',
    competencies: 'Kernkompetenzen', connect: 'Kontakt',
    exp_kicker: '# Erfahrung & Ausbildung', exp_title: 'Beruflicher Werdegang',
    card_experience: 'Berufserfahrung', card_education: 'Ausbildung', card_certifications: 'Zertifizierungen', card_languages: 'Sprachen', card_publications: 'Publikationen & Patente', card_awards: 'Auszeichnungen',
    current: 'aktuell',
    stack_kicker: '# Tech-Stack', stack_title: 'Technische Fähigkeiten',
    mod_kicker: '# Modul-Ökosystem', mod_title: 'Die Plattform im Aufbau',
    mod_desc: 'Eine Domain, viele Module – jedes Modul ist ein unabhängiger Microservice hinter einem gemeinsamen Gateway. Klicken Sie auf eine Karte für die Vorschau.',
    mod_empty: 'Die Modulliste ist noch nicht verfügbar.', preview: 'Vorschau',
    status_live: 'Live', status_soon: 'Demnächst', status_planned: 'Geplant', status_idea: 'Idee', phase: 'Phase {n}',
    close: 'Schließen', features: 'Geplante Funktionen', mock: 'UI-Entwurf – nur Vorschau, noch nicht funktionsfähig.', viewing: 'Sie sehen sich dieses Modul gerade an.',
    chat_q: 'Was ist seine wichtigste Erfahrung im Bereich GenAI?', chat_a: 'Er arbeitet derzeit als {role} bei {company} mit Fokus auf End-to-End-Plattformen für Generative und Agentic AI.',
    chat_ph: 'Fragen zum Lebenslauf…', chat_src: 'Quelle: profile.json · RAG',
    msg_name: 'Name', msg_name_ph: 'Ihr Name', msg_body: 'Nachricht', msg_body_ph: 'Schreiben Sie eine Nachricht an {name}…', msg_via: 'Senden per', msg_when: 'Zeitplan', msg_now: 'Sofort', msg_send: 'Nachricht hinterlassen',
    st_code: 'Kürzel', st_trend: 'Trend', st_pl: 'G/V', st_note: 'Kürzel und Zahlen sind beispielhaft und keine Anlageberatung.',
    footer_swarm: 'Bereitgestellt von nginx auf Docker Swarm · Deployment via Jenkins & GHCR', footer_pages: 'Gehostet auf GitHub Pages · Deployment via GitHub Actions'
  },
  fr: {
    nav_about: 'À propos', nav_experience: 'Expérience', nav_stack: 'Stack technique', nav_modules: 'Écosystème de modules',
    export_json: 'Exporter JSON', print_pdf: 'Imprimer / PDF', toggle_theme: 'Basculer thème clair/sombre', open_menu: 'Ouvrir le menu', language: 'Langue',
    loading: 'Chargement du profil',
    error_title: 'Échec du chargement du profil', error_body: 'Impossible de récupérer le fichier profile.json. Vérifiez votre connexion ou réessayez dans un instant.', retry: 'Réessayer',
    stat_companies: 'Entreprises', stat_roles: 'Postes', stat_publications: 'Publications et projets', stat_awards: 'Distinctions & certifications',
    competencies: 'Compétences clés', connect: 'Me contacter',
    exp_kicker: '# Expérience et formation', exp_title: 'Parcours professionnel',
    card_experience: 'Expérience professionnelle', card_education: 'Formation', card_certifications: 'Certifications', card_languages: 'Langues', card_publications: 'Publications et brevets', card_awards: 'Distinctions',
    current: 'actuel',
    stack_kicker: '# Stack technique', stack_title: 'Compétences techniques',
    mod_kicker: '# Écosystème de modules', mod_title: 'La plateforme en construction',
    mod_desc: 'Un domaine, plusieurs modules — chaque module est un microservice indépendant derrière une passerelle unique. Cliquez sur une carte pour l’aperçu.',
    mod_empty: 'La liste des modules n’est pas encore disponible.', preview: 'Aperçu',
    status_live: 'En ligne', status_soon: 'Bientôt', status_planned: 'Prévu', status_idea: 'Idée', phase: 'Phase {n}',
    close: 'Fermer', features: 'Fonctionnalités prévues', mock: 'Maquette d’interface — aperçu uniquement, pas encore fonctionnelle.', viewing: 'Vous consultez actuellement ce module.',
    chat_q: 'Quelle est sa principale expérience en IA générative ?', chat_a: 'Il travaille actuellement comme {role} chez {company}, avec un focus sur des plateformes d’IA générative et agentique de bout en bout.',
    chat_ph: 'Posez une question sur le CV…', chat_src: 'source : profile.json · RAG',
    msg_name: 'Nom', msg_name_ph: 'Votre nom', msg_body: 'Message', msg_body_ph: 'Écrivez un message pour {name}…', msg_via: 'Envoyer via', msg_when: 'Planifier', msg_now: 'Maintenant', msg_send: 'Laisser un message',
    st_code: 'Code', st_trend: 'Tendance', st_pl: 'P/P', st_note: 'Les codes et chiffres sont illustratifs et ne constituent pas un conseil en investissement.',
    footer_swarm: 'Servi par nginx sur Docker Swarm · déployé via Jenkins et GHCR', footer_pages: 'Hébergé sur GitHub Pages · déployé via GitHub Actions'
  },
  ja: {
    nav_about: '概要', nav_experience: '経歴', nav_stack: '技術スタック', nav_modules: 'モジュール構成',
    export_json: 'JSON をエクスポート', print_pdf: '印刷 / PDF', toggle_theme: 'ライト/ダークテーマ切替', open_menu: 'メニューを開く', language: '言語',
    loading: 'プロフィールを読み込み中',
    error_title: 'プロフィールを読み込めませんでした', error_body: 'profile.json を取得できませんでした。接続を確認するか、しばらくしてから再試行してください。', retry: '再試行',
    stat_companies: '企業', stat_roles: '役職', stat_publications: '論文・プロジェクト', stat_awards: '受賞・資格',
    competencies: 'コアコンピテンシー', connect: 'リンク',
    exp_kicker: '# 経歴・学歴', exp_title: 'キャリアの歩み',
    card_experience: '職歴', card_education: '学歴', card_certifications: '資格・認定', card_languages: '言語', card_publications: '論文・特許', card_awards: '受賞歴',
    current: '現職',
    stack_kicker: '# 技術スタック', stack_title: '技術スキル',
    mod_kicker: '# モジュール構成', mod_title: '構築中のプラットフォーム',
    mod_desc: 'ひとつのドメインに複数のモジュール。各モジュールは単一ゲートウェイの背後にある独立したマイクロサービスです。カードをクリックしてプレビューを表示します。',
    mod_empty: 'モジュール一覧はまだ利用できません。', preview: 'プレビュー',
    status_live: '公開中', status_soon: '近日公開', status_planned: '計画中', status_idea: 'アイデア', phase: 'フェーズ {n}',
    close: '閉じる', features: '予定機能', mock: 'UI モック — プレビューのみで、まだ動作しません。', viewing: '現在このモジュールを表示しています。',
    chat_q: '生成AI分野での主な経験は何ですか？', chat_a: '現在 {company} で {role} として勤務し、生成AI・エージェント型AIプラットフォームをエンドツーエンドで手がけています。',
    chat_ph: '履歴書について質問…', chat_src: '出典：profile.json · RAG',
    msg_name: '名前', msg_name_ph: 'お名前', msg_body: 'メッセージ', msg_body_ph: '{name} へのメッセージを入力…', msg_via: '送信方法', msg_when: '送信日時', msg_now: '今すぐ', msg_send: 'メッセージを残す',
    st_code: '銘柄', st_trend: '推移', st_pl: '損益', st_note: '銘柄・数値は説明用のサンプルであり、投資助言ではありません。',
    footer_swarm: 'Docker Swarm 上の nginx で配信 · Jenkins と GHCR でデプロイ', footer_pages: 'GitHub Pages でホスト · GitHub Actions でデプロイ'
  }
};

/* v0.9: Leave-a-message form + Kaleidoscope gallery */
(function () {
  var X = {
    en: { cta_learn: 'Open roadmap', cta_message: 'Leave a message', msg_intro: 'Your message goes straight to {name}’s inbox.', msg_email: 'Email', msg_email_ph: 'you@example.com',
      msg_deliver: 'Delivery', msg_deliver_now: 'Send now', msg_deliver_later: 'Schedule', msg_deliver_at: 'Deliver on',
      msg_consent: 'I agree that my name, email and message are stored to process this message.', msg_sending: 'Sending…',
      msg_ok_title: 'Message sent', msg_ok: 'Thank you! {name} will reply to your email.', msg_again: 'Send another message',
      msg_err: 'Sending failed. Please try again later.', msg_offline: 'Messaging is not connected yet — the form will start working once the backend is live.',
      v_required: 'This field is required.', v_email: 'Enter a valid email address.', v_min: 'At least {n} characters.', v_future: 'Pick a future date and time.',
      kal_photos: '{n} photos', kal_empty: 'No photos yet — check back soon.', kal_prev: 'Previous', kal_next: 'Next', kal_open: 'Open gallery' },
    id: { cta_learn: 'Buka roadmap', cta_message: 'Titip pesan', msg_intro: 'Pesan Anda langsung masuk ke inbox {name}.', msg_email: 'Email', msg_email_ph: 'anda@contoh.com',
      msg_deliver: 'Pengiriman', msg_deliver_now: 'Kirim sekarang', msg_deliver_later: 'Jadwalkan', msg_deliver_at: 'Kirim pada',
      msg_consent: 'Saya setuju nama, email, dan pesan saya disimpan untuk memproses pesan ini.', msg_sending: 'Mengirim…',
      msg_ok_title: 'Pesan terkirim', msg_ok: 'Terima kasih! {name} akan membalas ke email Anda.', msg_again: 'Kirim pesan lain',
      msg_err: 'Gagal mengirim. Silakan coba lagi nanti.', msg_offline: 'Fitur pesan belum terhubung — form akan berfungsi begitu backend aktif.',
      v_required: 'Wajib diisi.', v_email: 'Masukkan alamat email yang valid.', v_min: 'Minimal {n} karakter.', v_future: 'Pilih tanggal dan jam di masa depan.',
      kal_photos: '{n} foto', kal_empty: 'Belum ada foto — nantikan segera.', kal_prev: 'Sebelumnya', kal_next: 'Berikutnya', kal_open: 'Buka galeri' },
    zh: { cta_message: '给我留言', msg_intro: '您的留言将直接发送到 {name} 的邮箱。', msg_email: '邮箱', msg_email_ph: 'you@example.com',
      msg_deliver: '发送方式', msg_deliver_now: '立即发送', msg_deliver_later: '定时发送', msg_deliver_at: '发送时间',
      msg_consent: '我同意保存我的姓名、邮箱和留言以处理此消息。', msg_sending: '发送中…',
      msg_ok_title: '留言已发送', msg_ok: '谢谢！{name} 会回复到您的邮箱。', msg_again: '再发一条',
      msg_err: '发送失败，请稍后重试。', msg_offline: '留言功能尚未接通——后端上线后此表单即可使用。',
      v_required: '此项为必填。', v_email: '请输入有效的邮箱地址。', v_min: '至少 {n} 个字符。', v_future: '请选择将来的日期和时间。',
      kal_photos: '{n} 张照片', kal_empty: '暂无照片，敬请期待。', kal_prev: '上一张', kal_next: '下一张', kal_open: '打开相册' },
    es: { cta_message: 'Déjame un mensaje', msg_intro: 'Tu mensaje llega directamente a la bandeja de entrada de {name}.', msg_email: 'Correo', msg_email_ph: 'tu@ejemplo.com',
      msg_deliver: 'Entrega', msg_deliver_now: 'Enviar ahora', msg_deliver_later: 'Programar', msg_deliver_at: 'Entregar el',
      msg_consent: 'Acepto que se guarden mi nombre, correo y mensaje para procesar este mensaje.', msg_sending: 'Enviando…',
      msg_ok_title: 'Mensaje enviado', msg_ok: '¡Gracias! {name} te responderá por correo.', msg_again: 'Enviar otro mensaje',
      msg_err: 'No se pudo enviar. Inténtalo de nuevo más tarde.', msg_offline: 'La mensajería aún no está conectada: el formulario funcionará cuando el backend esté activo.',
      v_required: 'Este campo es obligatorio.', v_email: 'Introduce un correo válido.', v_min: 'Al menos {n} caracteres.', v_future: 'Elige una fecha y hora futuras.',
      kal_photos: '{n} fotos', kal_empty: 'Aún no hay fotos; vuelve pronto.', kal_prev: 'Anterior', kal_next: 'Siguiente', kal_open: 'Abrir galería' },
    de: { cta_message: 'Nachricht hinterlassen', msg_intro: 'Ihre Nachricht landet direkt im Posteingang von {name}.', msg_email: 'E-Mail', msg_email_ph: 'sie@beispiel.de',
      msg_deliver: 'Zustellung', msg_deliver_now: 'Sofort senden', msg_deliver_later: 'Planen', msg_deliver_at: 'Zustellen am',
      msg_consent: 'Ich stimme zu, dass mein Name, meine E-Mail und meine Nachricht zur Bearbeitung gespeichert werden.', msg_sending: 'Wird gesendet…',
      msg_ok_title: 'Nachricht gesendet', msg_ok: 'Danke! {name} antwortet Ihnen per E-Mail.', msg_again: 'Weitere Nachricht senden',
      msg_err: 'Senden fehlgeschlagen. Bitte später erneut versuchen.', msg_offline: 'Nachrichten sind noch nicht angebunden – das Formular funktioniert, sobald das Backend live ist.',
      v_required: 'Pflichtfeld.', v_email: 'Bitte eine gültige E-Mail-Adresse eingeben.', v_min: 'Mindestens {n} Zeichen.', v_future: 'Bitte Datum und Uhrzeit in der Zukunft wählen.',
      kal_photos: '{n} Fotos', kal_empty: 'Noch keine Fotos – bald mehr.', kal_prev: 'Zurück', kal_next: 'Weiter', kal_open: 'Galerie öffnen' },
    fr: { cta_message: 'Laisser un message', msg_intro: 'Votre message arrive directement dans la boîte de réception de {name}.', msg_email: 'E-mail', msg_email_ph: 'vous@exemple.fr',
      msg_deliver: 'Envoi', msg_deliver_now: 'Envoyer maintenant', msg_deliver_later: 'Programmer', msg_deliver_at: 'Envoyer le',
      msg_consent: 'J’accepte que mon nom, mon e-mail et mon message soient conservés pour traiter ce message.', msg_sending: 'Envoi…',
      msg_ok_title: 'Message envoyé', msg_ok: 'Merci ! {name} vous répondra par e-mail.', msg_again: 'Envoyer un autre message',
      msg_err: 'Échec de l’envoi. Réessayez plus tard.', msg_offline: 'La messagerie n’est pas encore connectée — le formulaire fonctionnera dès que le backend sera en ligne.',
      v_required: 'Champ obligatoire.', v_email: 'Saisissez une adresse e-mail valide.', v_min: 'Au moins {n} caractères.', v_future: 'Choisissez une date et une heure futures.',
      kal_photos: '{n} photos', kal_empty: 'Pas encore de photos — revenez bientôt.', kal_prev: 'Précédente', kal_next: 'Suivante', kal_open: 'Ouvrir la galerie' },
    ja: { cta_message: 'メッセージを残す', msg_intro: 'メッセージは {name} の受信箱に直接届きます。', msg_email: 'メールアドレス', msg_email_ph: 'you@example.com',
      msg_deliver: '配信', msg_deliver_now: '今すぐ送信', msg_deliver_later: '予約送信', msg_deliver_at: '配信日時',
      msg_consent: 'このメッセージの処理のため、名前・メールアドレス・メッセージが保存されることに同意します。', msg_sending: '送信中…',
      msg_ok_title: '送信しました', msg_ok: 'ありがとうございます！{name} からメールで返信します。', msg_again: '別のメッセージを送る',
      msg_err: '送信に失敗しました。しばらくしてから再試行してください。', msg_offline: 'メッセージ機能はまだ接続されていません。バックエンド公開後に利用できます。',
      v_required: '必須項目です。', v_email: '有効なメールアドレスを入力してください。', v_min: '{n} 文字以上入力してください。', v_future: '未来の日時を選択してください。',
      kal_photos: '{n} 枚の写真', kal_empty: 'まだ写真はありません。お楽しみに。', kal_prev: '前へ', kal_next: '次へ', kal_open: 'ギャラリーを開く' }
  };
  for (var l in X) { window.I18N[l] = window.I18N[l] || {}; for (var k in X[l]) window.I18N[l][k] = X[l][k]; }
})();

/* v0.9: projects & writing */
(function () {
  var X = {
    en: { card_projects: 'Selected projects', card_writing: 'Writing on Medium', view_repo: 'View repository' },
    id: { card_projects: 'Proyek pilihan', card_writing: 'Tulisan di Medium', view_repo: 'Lihat repositori' },
    zh: { card_projects: '精选项目', card_writing: 'Medium 文章', view_repo: '查看仓库' },
    es: { card_projects: 'Proyectos destacados', card_writing: 'Artículos en Medium', view_repo: 'Ver repositorio' },
    de: { card_projects: 'Ausgewählte Projekte', card_writing: 'Artikel auf Medium', view_repo: 'Repository ansehen' },
    fr: { card_projects: 'Projets choisis', card_writing: 'Articles sur Medium', view_repo: 'Voir le dépôt' },
    ja: { card_projects: '主なプロジェクト', card_writing: 'Medium の記事', view_repo: 'リポジトリを見る' }
  };
  for (var l in X) { window.I18N[l] = window.I18N[l] || {}; for (var k in X[l]) window.I18N[l][k] = X[l][k]; }
})();

/* v1.1: monthly releases */
(function () {
  var X = {
    en: { release_on: 'Release {d}', live_since: 'Live since {d}' },
    id: { release_on: 'Rilis {d}', live_since: 'Live sejak {d}' },
    zh: { release_on: '{d} 发布', live_since: '{d} 起上线' },
    es: { release_on: 'Lanzamiento {d}', live_since: 'Activo desde {d}' },
    de: { release_on: 'Release {d}', live_since: 'Live seit {d}' },
    fr: { release_on: 'Sortie {d}', live_since: 'En ligne depuis {d}' },
    ja: { release_on: '{d} リリース', live_since: '{d} から公開中' }
  };
  for (var l in X) { window.I18N[l] = window.I18N[l] || {}; for (var k in X[l]) window.I18N[l][k] = X[l][k]; }
})();

/* v1.5: footer social */
(function () {
  var X = { en: { follow: 'Follow' }, id: { follow: 'Ikuti' }, zh: { follow: '关注' }, es: { follow: 'Sígueme' }, de: { follow: 'Folgen' }, fr: { follow: 'Suivre' }, ja: { follow: 'フォロー' } };
  for (var l in X) { window.I18N[l] = window.I18N[l] || {}; for (var k in X[l]) window.I18N[l][k] = X[l][k]; }
})();

/* v1.6: CV download label */
(function () {
  var X = { en: 'CV / PDF', id: 'CV / PDF', zh: '简历 / PDF', es: 'CV / PDF', de: 'Lebenslauf / PDF', fr: 'CV / PDF', ja: '履歴書 / PDF' };
  for (var l in X) { window.I18N[l] = window.I18N[l] || {}; window.I18N[l].print_pdf = X[l]; }
})();

/* v1.8: live chatbot */
(function () {
  var X = {
    en: { chat_hello: "Hi! I'm Hero-AI. Ask me anything about {name}'s experience, skills or projects.", chat_thinking: 'Thinking…', chat_demo_note: 'Demo note: the AI engine (n8n + Ollama in Docker) is switched off when not demoing, to save resources.', chat_offline: 'The chatbot is offline right now (the AI server is not running). Please try again later or leave a message.', chat_slow: 'Too many questions in a short time — please wait a minute.', chat_empty: 'Sorry, I could not find an answer.', chat_note: 'Answers come from a free open-source LLM using the profile data and may contain mistakes. Conversations are logged anonymously to improve the assistant.' },
    id: { chat_hello: 'Halo! Saya Hero-AI. Tanyakan apa saja tentang pengalaman, keahlian, atau proyek {name}.', chat_thinking: 'Sedang berpikir…', chat_demo_note: 'Catatan demo: engine AI (n8n + Ollama di Docker) sengaja dimatikan saat tidak demo untuk menghemat resource.', chat_offline: 'Chatbot sedang offline (server AI tidak berjalan). Coba lagi nanti atau tinggalkan pesan.', chat_slow: 'Terlalu banyak pertanyaan dalam waktu singkat — tunggu sebentar ya.', chat_empty: 'Maaf, jawabannya tidak ditemukan.', chat_note: 'Jawaban dibuat oleh LLM open-source gratis dari data profil dan bisa saja keliru. Percakapan dicatat secara anonim untuk meningkatkan asisten.' }
  };
  ['zh', 'es', 'de', 'fr', 'ja'].forEach(function (l) { X[l] = X.en; });
  for (var l in X) { window.I18N[l] = window.I18N[l] || {}; for (var k in X[l]) if (!window.I18N[l][k] || l === 'en' || l === 'id') window.I18N[l][k] = X[l][k]; }
})();

/* v1.9: Ask AI Hero */
(function () {
  var X = { en: 'Hero-AI', id: 'Hero-AI', zh: 'Hero-AI', es: 'Hero-AI', de: 'Hero-AI', fr: 'Hero-AI', ja: 'Hero-AI' };
  for (var l in X) { window.I18N[l] = window.I18N[l] || {}; window.I18N[l].ask_ai = X[l]; }
})();

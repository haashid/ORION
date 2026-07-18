export type TranslationKey = keyof typeof en;

export const en = {
  // Navigation
  'nav.app_hub': 'App Hub',
  'nav.my_copilot': 'My Copilot',
  'nav.command_center': 'Command Center',
  'nav.hse_monitor': 'HSE Monitor',
  'nav.investigate': 'Investigate',
  'nav.mission_control': 'Mission Control',
  'nav.knowledge_vault': 'Knowledge Vault',
  'nav.enterprise_brain': 'Enterprise Brain',
  'nav.3d_asset_viewer': '3D Asset Viewer',
  'nav.admin_panel': 'Admin Panel',
  
  // Dashboard
  'dashboard.active_profile': 'Active Profile',
  'dashboard.data_access': 'Data Access',
  'dashboard.settings': 'Settings',
  'dashboard.dark_mode': 'Dark Mode',
  'dashboard.light_mode': 'Light Mode',
  'dashboard.logout': 'Log Out',
  'dashboard.loading': 'Loading...',
  
  // Global Header
  'header.search_placeholder': 'Search ORION (Cmd+K)...',
  'header.role_switch': 'Switch Role',
  
  // KPIs
  'kpi.oil_rate': 'P50 Oil Rate',
  'kpi.monte_carlo': 'Monte Carlo P90',
  'kpi.physics_checks': 'Physics Checks',
  'kpi.reservoir_pressure': 'Reservoir Pressure',
  'kpi.unit.bbl_day': 'bbl/day',
  'kpi.unit.psi': 'psi',
  'kpi.unit.percent': '%',
  
  // Chat
  'chat.placeholder': 'Ask an engineering question...',
  'chat.subtitle': 'POST /ask · RBAC-scoped · physics-validated',
  'chat.empty.title': 'Ask an engineering question',
  'chat.empty.body': 'Responses are role-scoped, then checked against deterministic physics before numbers are shown.',
  
  // Voice Copilot
  'voice.back_to_dashboard': 'Back to Dashboard',
  'voice.title': 'Voice Copilot',
  'voice.hands_free': 'Hands-Free Investigation',
  'voice.instructions': 'Click to start speaking, and click again to send. ORION will transcribe, translate if needed, and respond.',
  'voice.context': 'Context:',
  'voice.no_context': 'No Context (Global)',
  'voice.click_to_record': 'Click to Record',
  'voice.attach_image': 'Image',
  'voice.attach_document': 'Document',
  'voice.processing': 'Processing...',
  'voice.recording_click_to_send': 'Recording... Click to send',
  'voice.click_to_speak': 'Click to speak',
  'voice.first_boot': '(First boot may take up to 60s)',
  'voice.transcribed': 'TRANSCRIBED',
  'voice.answer': 'ANSWER',
  'voice.audio_response': 'Audio response:',
  'voice.stop_ai_voice': 'Stop AI Voice',
  'voice.swap_required': 'Language Switch Required',

  // Login
  'login.title': 'Sign In',
  'login.subtitle': 'Enter your engineering credentials to access your role-specific dashboard.',
  'login.username': 'Username',
  'login.password': 'Password',
  'login.authenticating': 'Authenticating…',
  'login.access_button': 'Access ORION →',
  'login.demo_creds': 'Demo Credentials',
  'login.demo_note': 'Click to prefill. All passwords are <username>_pass.',
  'login.back_home': '← Back to ORION overview',
  
  // General Roles
  'role.reservoir': 'Reservoir Engineer',
  'role.production': 'Production Engineer',
  'role.hse': 'HSE Officer',
  'role.admin': 'Admin',
  
  // Settings
  'settings.back': '← Back to Dashboard',
  'settings.title': 'Settings',
  'settings.appearance': 'Appearance',
  'settings.theme': 'Theme',
  'settings.dark_mode': 'Dark Mode',
  'settings.light_mode': 'Light Mode',
  'settings.admin_controls': 'Administrator Controls',
  
  // Partial Dashboard
  'dashboard.partial.tag': '⚙ PARTIAL — Chat & Vault Active · Investigation Coming Online',
  'dashboard.partial.tab_chat': '💬 Engineering Chat',
  'dashboard.partial.tab_vault': '🗄 Knowledge Vault',
  'dashboard.partial.tab_preview': '🔬 Investigation Mode',
  'dashboard.partial.soon': 'SOON',
  'dashboard.partial.live': '● LIVE',
  'dashboard.partial.chat_notice': 'Engineering Chat is fully wired for all 7 roles. Physics validation, RBAC-scoped data access, and multilingual support (English / Arabic) are active. Results are identical to the Reservoir dashboard\'s ask interface.',
  'dashboard.partial.inv_mode': 'Investigation Mode',
  'dashboard.partial.inv_reason': 'The full SSE-streamed Investigation Mode pipeline — including Arps decline analysis, Monte Carlo simulation, and real-time step trace — is being extended to this engineering role. It is fully operational for Reservoir and Production Engineers today.',
  'dashboard.partial.voice_reason': 'Push-to-talk Voice Copilot with Whisper.cpp transcription and Piper TTS response is fully live for Reservoir and Production Engineers. Role-specific language model tuning for this discipline is in progress.',
  'dashboard.partial.inv_step1': '✔ Investigation Started',
  'dashboard.partial.inv_step2': '✔ Identifying Engineering Domain',
  'dashboard.partial.inv_step3': '◌ Running domain-specific analysis…',
  'dashboard.partial.inv_step4': '○ Validating engineering assumptions',
  'dashboard.partial.inv_step5': '○ Recommendation Ready',
  'dashboard.partial.live_title': 'What\'s live for this role right now',
  'dashboard.partial.cap_chat_title': 'Engineering Chat',
  'dashboard.partial.cap_chat_desc': 'Full /ask endpoint with physics validation and RBAC-scoped retrieval',
  'dashboard.partial.cap_phys_title': 'Physics Validation',
  'dashboard.partial.cap_phys_desc': 'Every numeric claim validated against Arps + Monte Carlo P10/P50/P90',
  'dashboard.partial.cap_vault_title': 'Knowledge Vault',
  'dashboard.partial.cap_vault_desc': 'Browse, search, and upload documents — AI-suggested filing, version control',
  'dashboard.partial.cap_lang_title': 'Multilingual',
  'dashboard.partial.cap_lang_desc': 'Arabic queries automatically route to Aya 8B. No manual language selection.',
  
  // Reservoir Dashboard
  'dashboard.loading_map': 'Loading map…',
  'dashboard.reservoir.subtitle': 'Arps decline · Monte Carlo P10/P50/P90 · Physics-validated intelligence',
  'dashboard.well_report': 'Well Report',
  'dashboard.launch_inv': 'Launch Investigation',
  'dashboard.launch_desc': 'Physics-validated multi-step reasoning · SSE streaming · Lessons Learned write-back',
  'dashboard.loading_wells': 'Loading wells…',
  'dashboard.ask_placeholder': 'Ask a complex engineering question to investigate…',
  'dashboard.investigate_btn': 'Investigate →',
  'dashboard.recent_inv': 'Recent Investigations',
  'dashboard.view_all': 'View all',
  'dashboard.no_inv': 'No investigations yet',
  'dashboard.no_inv_desc': 'Physics-validated analysis will appear here after your first investigation',
  'dashboard.try_sample': 'Try a sample question →',
  
  // Other Dashboard
  'dashboard.other.start': 'Start →',
  'dashboard.other.tab_ai': 'AI Assistant',
  'dashboard.other.tab_vault': 'Knowledge Vault',
  'dashboard.other.voice_desc': 'Push-to-talk voice queries with Whisper STT transcription. Attach an image or document for multimodal analysis.',
  
  // Landing Page
  'landing.login': 'Log In →',
  'landing.badge': 'Engineering Decision Intelligence',
  'landing.tagline': 'Operational Reasoning Intelligence for Oil & Gas Networks',
  'landing.desc': 'Seven role-specific engineering AI agents. Every quantitative claim validated against Arps decline curves, material balance equations, and Monte Carlo P10/P50/P90 uncertainty bands — before any recommendation reaches your engineers. Physics overrides the LLM. Always.',
  'landing.cta_primary': 'Access ORION →',
  'landing.cta_secondary': 'How physics validation works ↓',
  'landing.panel_title': 'Investigation Mode · Live',
  'landing.physics_badge': 'The Core Differentiator',
  'landing.physics_title': 'Physics validates the LLM. Not the other way around.',
  'landing.physics_desc': 'Every other engineering AI copilot trusts the language model\'s answer and passes it to the engineer. ORION doesn\'t.',
  'landing.agents_badge': 'Role-Based Engineering Intelligence',
  'landing.agents_title': 'Seven agents. One shared model pair. Zero cross-department data leakage.',
  'landing.agents_desc': 'Each agent is a configuration profile (accessible data, tools, response style) layered over Meta Llama 3 8B Instruct (English) and Aya 8B (Arabic). Model choice is determined by query language, not by department.',
  'landing.cap_title': 'Every interaction mode. One unified pipeline.',
  'landing.ready_title': 'Ready to investigate?',
  'landing.ready_desc': 'Log in with your engineering role credentials. ORION routes you to your role-specific dashboard automatically.',
  'landing.ready_btn': 'Access ORION Platform →',
};

export const ar: Record<TranslationKey, string> = {
  // Navigation
  'nav.app_hub': 'مركز التطبيقات',
  'nav.my_copilot': 'مساعدي الشخصي',
  'nav.command_center': 'مركز القيادة',
  'nav.hse_monitor': 'مراقبة الصحة والسلامة',
  'nav.investigate': 'تحقيق',
  'nav.mission_control': 'التحكم في المهام',
  'nav.knowledge_vault': 'قبو المعرفة',
  'nav.enterprise_brain': 'العقل المؤسسي',
  'nav.3d_asset_viewer': 'عارض الأصول ثلاثية الأبعاد',
  'nav.admin_panel': 'لوحة الإدارة',
  
  // Dashboard
  'dashboard.active_profile': 'الملف الشخصي النشط',
  'dashboard.data_access': 'الوصول إلى البيانات',
  'dashboard.settings': 'الإعدادات',
  'dashboard.dark_mode': 'الوضع الداكن',
  'dashboard.light_mode': 'الوضع الفاتح',
  'dashboard.logout': 'تسجيل الخروج',
  'dashboard.loading': 'جاري التحميل...',
  
  // Global Header
  'header.search_placeholder': 'ابحث في ORION (Cmd+K)...',
  'header.role_switch': 'تغيير الدور',
  
  // KPIs
  'kpi.oil_rate': 'معدل النفط P50',
  'kpi.monte_carlo': 'مونت كارلو P90',
  'kpi.physics_checks': 'فحوصات الفيزياء',
  'kpi.reservoir_pressure': 'ضغط المكمن',
  'kpi.unit.bbl_day': 'برميل/يوم',
  'kpi.unit.psi': 'رطل/بوصة مربعة',
  'kpi.unit.percent': '%',

  // Chat
  'chat.placeholder': 'اطرح سؤالاً هندسياً...',
  'chat.subtitle': 'POST /ask · تم تحديد RBAC · تم التحقق من الفيزياء',
  'chat.empty.title': 'اطرح سؤالاً هندسياً',
  'chat.empty.body': 'يتم تحديد الاستجابات حسب الدور، ثم يتم التحقق منها مقابل الفيزياء الحتمية قبل عرض الأرقام.',

  // Voice Copilot
  'voice.back_to_dashboard': 'العودة إلى لوحة القيادة',
  'voice.title': 'المساعد الصوتي',
  'voice.hands_free': 'تحقيق بدون استخدام اليدين',
  'voice.instructions': 'انقر لبدء التحدث، وانقر مرة أخرى للإرسال. سيقوم ORION بنسخ الكلام وترجمته إذا لزم الأمر والرد.',
  'voice.context': 'السياق:',
  'voice.no_context': 'بدون سياق (عالمي)',
  'voice.click_to_record': 'انقر للتسجيل',
  'voice.attach_image': 'صورة',
  'voice.attach_document': 'مستند',
  'voice.processing': 'جاري المعالجة...',
  'voice.recording_click_to_send': 'جاري التسجيل... انقر للإرسال',
  'voice.click_to_speak': 'انقر للتحدث',
  'voice.first_boot': '(قد يستغرق التشغيل الأول حتى 60 ثانية)',
  'voice.transcribed': 'تم النسخ',
  'voice.answer': 'الإجابة',
  'voice.audio_response': 'الرد الصوتي:',
  'voice.stop_ai_voice': 'إيقاف الصوت الذكي',
  'voice.swap_required': 'مطلوب تبديل اللغة',
  
  // Login
  'login.title': 'تسجيل الدخول',
  'login.subtitle': 'أدخل بيانات الاعتماد الهندسية الخاصة بك للوصول إلى لوحة التحكم الخاصة بدورك.',
  'login.username': 'اسم المستخدم',
  'login.password': 'كلمة المرور',
  'login.authenticating': 'جاري المصادقة...',
  'login.access_button': '← الدخول إلى ORION',
  'login.demo_creds': 'بيانات الاعتماد التجريبية',
  'login.demo_note': 'انقر للتعبئة المسبقة. جميع كلمات المرور هي <username>_pass.',
  'login.back_home': 'العودة إلى نظرة عامة على ORION →',
  
  // General Roles
  'role.reservoir': 'مهندس مكامن',
  'role.production': 'مهندس إنتاج',
  'role.hse': 'مسؤول الصحة والسلامة والبيئة',
  'role.admin': 'مسؤول النظام',

  // Settings
  'settings.back': '← العودة إلى لوحة القيادة',
  'settings.title': 'الإعدادات',
  'settings.appearance': 'المظهر',
  'settings.theme': 'السمة',
  'settings.dark_mode': 'الوضع الداكن',
  'settings.light_mode': 'الوضع الفاتح',
  'settings.admin_controls': 'عناصر تحكم المسؤول',

  // Partial Dashboard
  'dashboard.partial.tag': '⚙ جزئي — الدردشة والقبو نشطان · التحقيق قادم',
  'dashboard.partial.tab_chat': '💬 الدردشة الهندسية',
  'dashboard.partial.tab_vault': '🗄 قبو المعرفة',
  'dashboard.partial.tab_preview': '🔬 وضع التحقيق',
  'dashboard.partial.soon': 'قريباً',
  'dashboard.partial.live': '● مباشر',
  'dashboard.partial.chat_notice': 'تم توصيل الدردشة الهندسية بالكامل للأدوار السبعة. التحقق من الفيزياء، والوصول إلى البيانات المحدد بـ RBAC، والدعم متعدد اللغات (الإنجليزية / العربية) نشط. النتائج متطابقة مع واجهة الدردشة في لوحة قيادة مهندس المكامن.',
  'dashboard.partial.inv_mode': 'وضع التحقيق',
  'dashboard.partial.inv_reason': 'يتم تمديد خط أنابيب وضع التحقيق المتدفق بالكامل — بما في ذلك تحليل الانخفاض Arps ومحاكاة مونت كارلو وتتبع الخطوات في الوقت الفعلي — إلى هذا الدور الهندسي. إنه يعمل بالكامل لمهندسي المكامن والإنتاج اليوم.',
  'dashboard.partial.voice_reason': 'الدردشة الصوتية مع النسخ عبر Whisper.cpp والاستجابة عبر Piper TTS نشطة بالكامل لمهندسي المكامن والإنتاج. جاري ضبط نموذج لغة محدد الدور لهذا التخصص.',
  'dashboard.partial.inv_step1': '✔ بدأ التحقيق',
  'dashboard.partial.inv_step2': '✔ تحديد المجال الهندسي',
  'dashboard.partial.inv_step3': '◌ تشغيل تحليل خاص بالمجال…',
  'dashboard.partial.inv_step4': '○ التحقق من الافتراضات الهندسية',
  'dashboard.partial.inv_step5': '○ التوصية جاهزة',
  'dashboard.partial.live_title': 'ما هو متاح لهذا الدور الآن',
  'dashboard.partial.cap_chat_title': 'الدردشة الهندسية',
  'dashboard.partial.cap_chat_desc': 'نقطة نهاية كاملة /ask مع التحقق من الفيزياء واسترجاع محدد بـ RBAC',
  'dashboard.partial.cap_phys_title': 'التحقق من الفيزياء',
  'dashboard.partial.cap_phys_desc': 'يتم التحقق من كل ادعاء رقمي مقابل Arps ومونت كارلو P10/P50/P90',
  'dashboard.partial.cap_vault_title': 'قبو المعرفة',
  'dashboard.partial.cap_vault_desc': 'تصفح والبحث وتحميل المستندات - تصنيف مقترح من الذكاء الاصطناعي، والتحكم في الإصدار',
  'dashboard.partial.cap_lang_title': 'متعدد اللغات',
  'dashboard.partial.cap_lang_desc': 'تتجه الاستعلامات العربية تلقائيًا إلى Aya 8B. لا يوجد اختيار لغة يدوي.',
  
  // Reservoir Dashboard
  'dashboard.loading_map': 'جاري تحميل الخريطة...',
  'dashboard.reservoir.subtitle': 'انخفاض Arps · مونت كارلو P10/P50/P90 · ذكاء تم التحقق منه فيزيائياً',
  'dashboard.well_report': 'تقرير البئر',
  'dashboard.launch_inv': 'بدء التحقيق',
  'dashboard.launch_desc': 'استدلال متعدد الخطوات تم التحقق منه فيزيائياً · بث SSE · استرداد الدروس المستفادة',
  'dashboard.loading_wells': 'جاري تحميل الآبار...',
  'dashboard.ask_placeholder': 'اطرح سؤالاً هندسياً معقداً للتحقيق...',
  'dashboard.investigate_btn': 'تحقيق ←',
  'dashboard.recent_inv': 'التحقيقات الأخيرة',
  'dashboard.view_all': 'عرض الكل',
  'dashboard.no_inv': 'لا توجد تحقيقات حتى الآن',
  'dashboard.no_inv_desc': 'سيظهر التحليل الذي تم التحقق منه فيزيائياً هنا بعد تحقيقك الأول',
  'dashboard.try_sample': 'جرب سؤال عينة ←',
  
  // Other Dashboard
  'dashboard.other.start': 'ابدأ ←',
  'dashboard.other.tab_ai': 'المساعد الذكي',
  'dashboard.other.tab_vault': 'قبو المعرفة',
  'dashboard.other.voice_desc': 'استعلامات صوتية بالضغط والتحدث مع النسخ الصوتي Whisper STT. قم بإرفاق صورة أو مستند للتحليل متعدد الوسائط.',
  
  // Landing Page
  'landing.login': 'تسجيل الدخول ←',
  'landing.badge': 'ذكاء القرارات الهندسية',
  'landing.tagline': 'ذكاء الاستدلال التشغيلي لشبكات النفط والغاز',
  'landing.desc': 'سبعة وكلاء ذكاء اصطناعي هندسي خاصين بالأدوار. يتم التحقق من كل ادعاء كمي مقابل منحنيات انخفاض Arps ومعادلات توازن المواد ونطاقات عدم اليقين P10 / P50 / P90 في مونت كارلو - قبل أن تصل أي توصية إلى مهندسيك. تتجاوز الفيزياء نموذج اللغة. دائماً.',
  'landing.cta_primary': '← الدخول إلى ORION',
  'landing.cta_secondary': 'كيف يعمل التحقق من الفيزياء ↓',
  'landing.panel_title': 'وضع التحقيق · مباشر',
  'landing.physics_badge': 'الفارق الأساسي',
  'landing.physics_title': 'الفيزياء تتحقق من نموذج اللغة. ليس العكس.',
  'landing.physics_desc': 'كل مساعد هندسي للذكاء الاصطناعي الآخر يثق بإجابة نموذج اللغة ويمررها إلى المهندس. ORION لا يفعل ذلك.',
  'landing.agents_badge': 'ذكاء هندسي قائم على الأدوار',
  'landing.agents_title': 'سبعة وكلاء. زوج نماذج مشترك. لا يوجد تسريب للبيانات بين الأقسام.',
  'landing.agents_desc': 'كل وكيل هو ملف تعريف تكوين (البيانات التي يمكن الوصول إليها ، والأدوات ، ونمط الاستجابة) يوضع فوق Meta Llama 3 8B Instruct (الإنجليزية) و Aya 8B (العربية). يتم تحديد اختيار النموذج حسب لغة الاستعلام ، وليس بواسطة القسم.',
  'landing.cap_title': 'كل وضع تفاعل. خط أنابيب موحد واحد.',
  'landing.ready_title': 'جاهز للتحقيق؟',
  'landing.ready_desc': 'قم بتسجيل الدخول باستخدام بيانات الاعتماد الخاصة بدورك الهندسي. يوجهك ORION إلى لوحة القيادة الخاصة بدورك تلقائيًا.',
  'landing.ready_btn': '← الوصول إلى منصة ORION',
};

export function useTranslation(lang: 'en' | 'ar') {
  return function t(key: TranslationKey): string {
    if (lang === 'ar') {
      return ar[key] || en[key] || key;
    }
    return en[key] || key;
  };
}

export const maxSeconds = 6 * 60 * 60
export const standaloneBreakKey = 'timero:standalone-break'
export const focusHiddenKey = 'timero:focus-hidden'
export const focusModes = {
  pomodoro: { work: 25, rest: 5 },
  deep: { work: 50, rest: 10 },
}

export function readTimerSetting(key) {
  if (!key) return null
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

export function writeTimerSetting(key, value) {
  if (!key) return
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // The current timer can still run when browser storage is unavailable.
  }
}

export function clockTime(ms, round = Math.ceil) {
  const seconds = round(Math.max(0, ms) / 1000)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60
  const remainder = seconds % 60
  const parts = hours ? [hours, minutes, remainder] : [minutes, remainder]
  return parts.map(part => String(part).padStart(2, '0')).join(':')
}

export const copy = {
  en: {
    organization: 'GDG KAU', university: 'King Abdulaziz University',
    title: 'Focus time', description: 'Set a timer and give one thing your full attention.',
    language: 'العربية', dark: 'Use dark theme', light: 'Use light theme',
    setup: 'Set up your session', mode: 'Timer mode', timer: 'Timer', pomodoro: 'Pomodoro',
    deep: 'Deep focus', leaderboard: 'Leaderboard', navigation: 'Study navigation',
    leaderboardDescription: 'See how much the GDG KAU community has studied, ranked by focus time.',
    periods: { daily: 'Today', weekly: 'This week', monthly: 'This month', overall: 'All time' },
    rankingPeriod: 'Ranking period', rankingType: 'Ranking type', people: 'Members', departments: 'Departments',
    rank: 'Rank', member: 'Member', department: 'Department', studyTime: 'Focus time', you: 'You',
    noRankings: 'No study sessions have been saved for this period.',
    studyPoints: 'Study points', yourPoints: 'Your study points', pts: 'pts',
    pointsRule: 'Earn 1 point for every 25 minutes in a saved session.',
    shortHour: 'h', shortMinute: 'm', seconds: 'Seconds',
    enterFullscreen: 'Enter full screen', exitFullscreen: 'Exit full screen',
    hideFocus: 'Minimize focus', showFocus: 'Back to focus', activeSession: 'Current session',
    worlds: 'Worlds', worldsDescription: 'Your own campus, built from your study time.',
    worldsPreview: 'Personal World preview', worldsComingSoon: 'Coming soon in Version 2',
    worldsEarnPoints: 'Earn points to improve your world.',
    duration: 'Study duration', min: 'min', custom: 'Custom',
    minutes: 'Minutes', hours: 'Hours', maxHoursLimit: hours => `Max ${hours} hours`,
    focusBlock: 'Focus', breakBlock: 'Break', start: 'Start focus', ready: 'Ready to focus',
    working: 'Focus session', paused: 'Focus paused', pause: 'Pause', resume: 'Resume',
    end: 'End session', complete: 'Focus complete', ended: 'Session ended',
    review: 'Save this study time or discard the session.', save: 'Save session', discard: 'Discard',
    rest: 'Break time', restPaused: 'Break paused', endBreak: 'End break', readyToContinue: 'Ready to continue',
    startBreak: 'Start break', readyForBreak: 'Ready for a break', breakDuration: 'Break duration',
    shortBreak: 'Short break', longBreak: 'Long break', breakComplete: 'Break complete', backToTimer: 'Back to timer',
    takeBreak: minutes => `Take a ${minutes}-minute break`, continueCycle: 'Continue',
    hourOfFocus: 'One hour of focus', hourlyBreakTitle: 'Nice work!',
    hourlyBreakPrompt: 'Take five minutes to recharge, or keep going if you’re ready.',
    continueFocus: 'Continue focus', pausingForBreak: 'Pausing for your hourly break reminder…',
    saved: 'Study session saved.', discarded: 'Session discarded.',
    connecting: 'Connecting to Timero…', retry: 'Try again', signIn: 'Sign in',
    authError: 'Sign in with your GDG KAU account to start a session.',
    restricted: 'Your account does not have access to Timero.',
    connectionError: 'Timero couldn’t connect. Try again in a moment.',
    actionError: 'Timero couldn’t update the session. Try the action again.',
    settling: 'Finishing your session…', remaining: 'Time remaining', timeStudied: 'Time studied',
  },
  ar: {
    organization: 'GDG KAU', university: 'جامعة الملك عبدالعزيز',
    title: 'وقت التركيز', description: 'اضبط المؤقّت وركّز على مهمة واحدة.',
    language: 'English', dark: 'تفعيل الوضع الداكن', light: 'تفعيل الوضع الفاتح',
    setup: 'إعداد الجلسة', mode: 'وضع المؤقّت', timer: 'مؤقّت', pomodoro: 'بومودورو',
    deep: 'تركيز عميق', leaderboard: 'لوحة الترتيب', navigation: 'التنقل في مساحة الدراسة',
    leaderboardDescription: 'تابع ترتيب مجتمع GDG KAU حسب وقت المذاكرة.',
    periods: { daily: 'اليوم', weekly: 'هذا الأسبوع', monthly: 'هذا الشهر', overall: 'كل الوقت' },
    rankingPeriod: 'الفترة', rankingType: 'نوع الترتيب', people: 'الأعضاء', departments: 'الأقسام',
    rank: 'الترتيب', member: 'العضو', department: 'القسم', studyTime: 'وقت التركيز', you: 'أنت',
    noRankings: 'لا توجد جلسات مذاكرة محفوظة في هذه الفترة.',
    studyPoints: 'نقاط المذاكرة', yourPoints: 'نقاطك', pts: 'نقطة',
    pointsRule: 'تكسب نقطة لكل ٢٥ دقيقة في الجلسة المحفوظة.',
    shortHour: 'س', shortMinute: 'د', seconds: 'ثوانٍ',
    enterFullscreen: 'ملء الشاشة', exitFullscreen: 'الخروج من ملء الشاشة',
    hideFocus: 'تصغير وضع التركيز', showFocus: 'العودة للتركيز', activeSession: 'الجلسة الحالية',
    worlds: 'العوالم', worldsDescription: 'حرمك الجامعي الخاص، يُبنى من وقت مذاكرتك.',
    worldsPreview: 'معاينة العالم الشخصي', worldsComingSoon: 'قريبًا في الإصدار الثاني',
    worldsEarnPoints: 'اجمع النقاط لتطوير عالمك.',
    duration: 'مدة المذاكرة', min: 'د', custom: 'مخصّص',
    minutes: 'دقائق', hours: 'ساعات', maxHoursLimit: hours => `الحد الأقصى ${hours.toLocaleString('ar')} ساعات`,
    focusBlock: 'تركيز', breakBlock: 'راحة', start: 'ابدأ التركيز', ready: 'جاهز للتركيز',
    working: 'جلسة تركيز', paused: 'التركيز متوقف مؤقتًا', pause: 'إيقاف مؤقت', resume: 'استئناف',
    end: 'إنهاء الجلسة', complete: 'اكتملت جلسة التركيز', ended: 'انتهت الجلسة',
    review: 'احفظ وقت المذاكرة أو تجاهل الجلسة.', save: 'حفظ الجلسة', discard: 'تجاهل',
    rest: 'وقت الراحة', restPaused: 'الراحة متوقفة مؤقتًا', endBreak: 'إنهاء الراحة', readyToContinue: 'جاهز للمتابعة',
    startBreak: 'ابدأ الراحة', readyForBreak: 'جاهز للراحة', breakDuration: 'مدة الراحة',
    shortBreak: 'راحة قصيرة', longBreak: 'راحة طويلة', breakComplete: 'انتهت الراحة', backToTimer: 'العودة للمؤقّت',
    takeBreak: minutes => `خذ راحة ${minutes.toLocaleString('ar')} دقائق`, continueCycle: 'متابعة',
    hourOfFocus: 'أكملت ساعة من التركيز', hourlyBreakTitle: 'يعطيك العافية!',
    hourlyBreakPrompt: 'خذ لك خمس دقايق راحة، أو كمّل تركيزك إذا أنت جاهز.',
    continueFocus: 'متابعة التركيز', pausingForBreak: 'جارٍ إيقاف المؤقّت لتذكير الراحة…',
    saved: 'تم حفظ جلسة المذاكرة.', discarded: 'تم تجاهل الجلسة.',
    connecting: 'جارٍ الاتصال بـ Timero…', retry: 'إعادة المحاولة', signIn: 'تسجيل الدخول',
    authError: 'سجّل الدخول بحساب GDG KAU لبدء جلسة.',
    restricted: 'حسابك غير مخوّل لاستخدام Timero.',
    connectionError: 'تعذّر الاتصال بـ Timero. حاول مرة أخرى.',
    actionError: 'تعذّر تحديث الجلسة. أعد المحاولة.',
    settling: 'جارٍ إنهاء الجلسة…', remaining: 'الوقت المتبقي', timeStudied: 'وقت المذاكرة',
  },
}

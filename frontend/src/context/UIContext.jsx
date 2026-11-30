import { createContext, useEffect, useMemo, useState } from "react";

export const UIContext = createContext(null);

const STORAGE_KEYS = {
  theme: "nail-health-theme",
  language: "nail-health-language",
};

const copy = {
  en: {
    nav: {
      home: "Home",
      login: "Login",
      register: "Register",
      language: "AR",
      theme: "Theme",
      logout: "Logout",
    },
    brand: {
      name: "NailAI Health",
      tagline: "AI-powered nail care",
    },
    landing: {
      chip: "AI Convenience",
      titleTop: "AI-Powered",
      titleAccent: "Early Disease",
      titleBottom: "Detection",
      primaryCta: "Start Analysis",
      metrics: {
        accuracyRate: "Accuracy Rate",
        serviceAccess: "Service Access",
        usersAssisted: "Users Assisted",
      },
      metricsSuffix: {
        serviceAccess: "Clinics",
        usersAssisted: "Patients",
      },
      portalsTitle: "Select Your Portal",
      portalPatient: "Patient Portal",
      portalDoctor: "Doctor Login",
      portalAdmin: "Admin Login",
      knowledgeChip: "Healthy Knowledge",
      knowledgeTitle: "Did you know?",
      knowledgeLink: "Learn More About Nail Health",
      latestPosts: "Latest posts",
      videos: "Videos",
      noPosts: "No public posts are available yet.",
      noVideos: "No public videos are available yet.",
      loadingError: "Unable to load public content",
    },
    auth: {
      secureAccess: "Secure Access",
      signIn: "Sign in",
      signInDesc: "Choose your role and continue to your workspace.",
      createAccount: "Create Account",
      register: "Register",
      registerDesc: "Patient and doctor accounts only.",
      role: "Role",
      accountType: "Account type",
      email: "Email",
      password: "Password",
      name: "Name",
      phone: "Phone",
      specialization: "Specialization",
      experienceYears: "Experience Years",
      needAccount: "Need an account?",
      alreadyRegistered: "Already registered?",
      signInLink: "Sign in",
      registerLink: "Register",
      placeholders: {
        email: "name@example.com",
        password: "Enter your password",
        fullName: "Your full name",
        shortPassword: "At least 6 characters",
        doctorPhone: "Doctor phone",
        specialization: "Dermatology, nail care, etc.",
      },
    },
  },
  ar: {
    nav: {
      home: "الرئيسية",
      login: "تسجيل الدخول",
      register: "إنشاء حساب",
      language: "EN",
      theme: "الوضع",
      logout: "خروج",
    },
    brand: {
      name: "NailAI Health",
      tagline: "رعاية أظافر مدعومة بالذكاء الاصطناعي",
    },
    landing: {
      chip: "راحة مدعومة بالذكاء الاصطناعي",
      titleTop: "اكتشاف",
      titleAccent: "مبكر للأمراض",
      titleBottom: "بدقة أعلى",
      primaryCta: "ابدأ التحليل",
      metrics: {
        accuracyRate: "معدل الدقة",
        serviceAccess: "الوصول للخدمة",
        usersAssisted: "المستخدمون المخدومون",
      },
      metricsSuffix: {
        serviceAccess: "عيادات",
        usersAssisted: "مريض",
      },
      portalsTitle: "اختر البوابة المناسبة",
      portalPatient: "بوابة المريض",
      portalDoctor: "دخول الطبيب",
      portalAdmin: "دخول الأدمن",
      knowledgeChip: "معلومة صحية",
      knowledgeTitle: "هل تعلم؟",
      knowledgeLink: "اعرف المزيد عن صحة الأظافر",
      latestPosts: "أحدث المنشورات",
      videos: "الفيديوهات",
      noPosts: "لا توجد منشورات عامة حاليا.",
      noVideos: "لا توجد فيديوهات عامة حاليا.",
      loadingError: "تعذر تحميل المحتوى العام",
    },
    auth: {
      secureAccess: "دخول آمن",
      signIn: "تسجيل الدخول",
      signInDesc: "اختر نوع الحساب ثم تابع إلى مساحتك.",
      createAccount: "إنشاء حساب",
      register: "إنشاء حساب",
      registerDesc: "التسجيل متاح للمريض والطبيب فقط.",
      role: "نوع الحساب",
      accountType: "نوع الحساب",
      email: "البريد الإلكتروني",
      password: "كلمة المرور",
      name: "الاسم",
      phone: "الهاتف",
      specialization: "التخصص",
      experienceYears: "سنوات الخبرة",
      needAccount: "ليس لديك حساب؟",
      alreadyRegistered: "لديك حساب بالفعل؟",
      signInLink: "سجل الدخول",
      registerLink: "أنشئ حسابا",
      placeholders: {
        email: "name@example.com",
        password: "اكتب كلمة المرور",
        fullName: "اكتب اسمك الكامل",
        shortPassword: "6 أحرف على الأقل",
        doctorPhone: "رقم هاتف الطبيب",
        specialization: "الأمراض الجلدية أو العناية بالأظافر",
      },
    },
  },
};

function getInitialTheme() {
  const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
  if (savedTheme === "dark" || savedTheme === "light") return savedTheme;

  if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }

  return "light";
}

function getInitialLanguage() {
  const savedLanguage = localStorage.getItem(STORAGE_KEYS.language);
  if (savedLanguage === "ar" || savedLanguage === "en") return savedLanguage;
  return "en";
}

export function UIProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);
  const [language, setLanguage] = useState(getInitialLanguage);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("dark");
    if (theme === "dark") {
      root.classList.add("dark");
    }
    root.lang = language;
    root.dir = language === "ar" ? "rtl" : "ltr";
    localStorage.setItem(STORAGE_KEYS.theme, theme);
    localStorage.setItem(STORAGE_KEYS.language, language);
  }, [theme, language]);

  const value = useMemo(
    () => ({
      theme,
      language,
      toggleTheme: () => setTheme((current) => (current === "dark" ? "light" : "dark")),
      toggleLanguage: () => setLanguage((current) => (current === "en" ? "ar" : "en")),
      t: copy[language],
    }),
    [theme, language]
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

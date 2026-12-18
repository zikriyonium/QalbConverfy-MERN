import { useEffect, useState } from 'react'

const translations = {
  en: { signIn: 'Sign in', signUp: 'Create account', forgot: 'Forgot password?', empty: 'No content yet' },
  hi: { signIn: 'साइन इन', signUp: 'खाता बनाएं', forgot: 'पासवर्ड भूल गए?', empty: 'अभी कोई सामग्री नहीं है' },
  ur: { signIn: 'سائن ان', signUp: 'اکاؤنٹ بنائیں', forgot: 'پاسورڈ بھول گئے؟', empty: 'ابھی کوئی مواد نہیں ہے' },
}

export function useLanguage() {
  const [language, setLanguage] = useState('en')
  useEffect(() => {
    const saved = localStorage.getItem('qalb-language')
    const initial = saved && translations[saved] ? saved : 'en'
    setLanguage(initial)
    document.documentElement.lang = initial === 'ur' ? 'ur' : initial
    document.documentElement.dir = initial === 'ur' ? 'rtl' : 'ltr'
  }, [])
  const changeLanguage = (value) => {
    localStorage.setItem('qalb-language', value)
    setLanguage(value)
    document.documentElement.lang = value === 'ur' ? 'ur' : value
    document.documentElement.dir = value === 'ur' ? 'rtl' : 'ltr'
  }
  return { language, setLanguage: changeLanguage, text: translations[language] }
}

export default function LanguageToggle() {
  const { language, setLanguage } = useLanguage()
  return (
    <label className="sr-only">
      Interface language
      <select
        aria-label="Interface language"
        value={language}
        onChange={(event) => setLanguage(event.target.value)}
        className="sr-only"
      >
        <option value="en">English</option>
        <option value="hi">Hindi</option>
        <option value="ur">Urdu</option>
      </select>
    </label>
  )
}

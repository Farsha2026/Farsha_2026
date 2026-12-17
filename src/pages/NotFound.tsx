import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

export default function NotFound() {
  const { t } = useTranslation()
  return <main className="internal-page not-found"><span>404</span><h1>{t('هذه الصفحة غير موجودة')}</h1><p>{t('ربما تغيّر الرابط، لكن مجموعة فرشة ما زالت بانتظارك.')}</p><Link className="primary-button" to="/"><ArrowRight size={18} />{t('العودة للرئيسية')}</Link></main>
}

import { useState } from 'react'
import { usePatientStore } from '@/store'
import toast from 'react-hot-toast'
import { Loader2 } from 'lucide-react'
import { getErrorMessage } from '@/utils/error'

interface PatientModalProps {
    onClose: () => void
    onSuccess?: () => void
}

export interface PatientFormData {
    name: string
    phone: string
    email: string
    notes: string
}

const inputStyle: React.CSSProperties = {
    width: '100%', padding: '10px 14px', borderRadius: 8,
    border: '1px solid var(--cb-border)', fontSize: 14, outline: 'none',
    boxSizing: 'border-box', fontFamily: 'inherit',
    color: 'var(--cb-text)', background: 'var(--cb-bg-input)',
    transition: 'border-color 0.15s',
}
const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: 13, fontWeight: 500,
    color: 'var(--cb-text-muted)', marginBottom: 6,
}

export default function PatientModal({ onClose, onSuccess }: PatientModalProps) {
    const { createPatient } = usePatientStore()
    const [form, setForm] = useState<PatientFormData>({ name: '', phone: '', email: '', notes: '' })
    const [isSubmitting, setIsSubmitting] = useState(false)

    const splitName = (fullName: string) => {
        const parts = fullName.trim().split(' ')
        const firstName = parts[0] || ''
        const lastName = parts.slice(1).join(' ') || ''
        return { firstName, lastName }
    }

    const handleSubmit = async () => {
        if (!form.name.trim() || !form.phone.trim()) {
            toast.error('Lütfen isim ve telefon bilgilerini doldurun.')
            return
        }

        setIsSubmitting(true)
        try {
            const { firstName, lastName } = splitName(form.name)
            await createPatient({
                firstName,
                lastName,
                phone: form.phone,
                email: form.email || undefined,
                notes: form.notes || undefined
            })
            
            toast.success('Hasta başarıyla kaydedildi.')
            if (onSuccess) onSuccess()
            onClose()
        } catch (err: any) {
            toast.error(getErrorMessage(err))
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'var(--cb-overlay)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={onClose}>
            <div style={{ background: 'var(--cb-bg-card)', borderRadius: 20, padding: 28, width: 400, boxShadow: 'var(--cb-shadow-lg)', border: '1px solid var(--cb-border)' }} onClick={e => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                    <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Yeni Hasta Ekle</h3>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--cb-text-faint)' }}>×</button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div>
                        <label style={labelStyle}>Ad Soyad *</label>
                        <input style={inputStyle} value={form.name} onChange={e => setForm({...form, name: e.target.value})} autoFocus />
                    </div>
                    <div>
                        <label style={labelStyle}>Telefon *</label>
                        <input style={inputStyle} type="tel" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
                    </div>
                    <div>
                        <label style={labelStyle}>E-posta</label>
                        <input style={inputStyle} type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
                    </div>
                    <div>
                        <label style={labelStyle}>Notlar</label>
                        <textarea style={{ ...inputStyle, minHeight: 60 }} value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} />
                    </div>
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
                    <button onClick={onClose} style={{ flex: 1, padding: 10, borderRadius: 10, border: '1px solid var(--cb-border)', background: 'transparent', cursor: 'pointer' }}>İptal</button>
                    <button onClick={handleSubmit} disabled={isSubmitting} style={{ flex: 2, padding: 10, borderRadius: 10, border: 'none', background: 'var(--cb-primary)', color: '#fff', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                        {isSubmitting && <Loader2 size={16} className="animate-spin" />}
                        Hasta Ekle
                    </button>
                </div>
            </div>
        </div>
    )
}

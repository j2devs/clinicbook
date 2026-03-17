import { useState, useEffect } from 'react'
import { useAppointmentStore, usePatientStore } from '@/store'
import toast from 'react-hot-toast'
import { Loader2 } from 'lucide-react'
import { getErrorMessage } from '@/utils/error'

interface ConflictInfo {
    patientName: string
    startTime: string
    endTime: string
}

interface AppointmentModalProps {
    onClose: () => void
    onSuccess?: () => void
    initialDate?: string
    initialTime?: string
}

export interface AppointmentFormData {
    patientId: string
    guestName: string
    date: string
    time: string
    duration: string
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

function todayStr() { return new Date().toISOString().slice(0, 10) }
function currentHourStr() {
    const h = Math.min(Math.max(new Date().getHours() + 1, 8), 18)
    return `${String(h).padStart(2, '0')}:00`
}

export default function AppointmentModal({ onClose, onSuccess, initialDate, initialTime }: AppointmentModalProps) {
    const { appointments, createAppointment } = useAppointmentStore()
    const { patients, fetchPatients } = usePatientStore()

    const [form, setForm] = useState<AppointmentFormData>({
        patientId: '', 
        guestName: '', 
        date: initialDate || todayStr(), 
        time: initialTime || currentHourStr(), 
        duration: '45', 
        notes: '',
    })
    const [conflict, setConflict] = useState<ConflictInfo | null>(null)
    const [confirming, setConfirming] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    useEffect(() => {
        fetchPatients()
    }, [fetchPatients])

    const set = (k: keyof AppointmentFormData, v: string) => {
        setForm(p => ({ ...p, [k]: v }))
        setConflict(null)
        setConfirming(false)
    }

    useEffect(() => {
        if (!form.date || !form.time || !form.duration) return
        const newStart = new Date(`${form.date}T${form.time}`)
        const newEnd = new Date(newStart.getTime() + parseInt(form.duration) * 60000)
        
        const found = appointments.find(a => {
            if (a.status === 'cancelled') return false
            const aStart = new Date(a.startTime)
            const aEnd = new Date(a.endTime)
            return newStart < aEnd && newEnd > aStart
        })

        if (found) {
            setConflict({
                patientName: found.patient ? `${found.patient.firstName} ${found.patient.lastName}` : found.guestName || 'Bilinmeyen',
                startTime: new Date(found.startTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
                endTime: new Date(found.endTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
            })
        } else {
            setConflict(null)
        }
    }, [form.date, form.time, form.duration, appointments])

    const handleSubmit = async () => {
        if ((!form.patientId && !form.guestName.trim()) || !form.date || !form.time) {
            toast.error('Lütfen zorunlu alanları doldurun.')
            return
        }
        if (conflict && !confirming) { setConfirming(true); return }

        setIsSubmitting(true)
        try {
            const start = new Date(`${form.date}T${form.time}`)
            const end = new Date(start.getTime() + parseInt(form.duration) * 60000)

            await createAppointment({
                patientId: form.patientId || undefined,
                guestName: form.patientId ? undefined : form.guestName,
                startTime: start.toISOString(),
                endTime: end.toISOString(),
                notes: form.notes,
                recurrence: 'none',
                status: 'confirmed'
            })

            toast.success('Randevu başarıyla oluşturuldu.')
            if (onSuccess) onSuccess()
            onClose()
        } catch (err: any) {
            toast.error(getErrorMessage(err))
        } finally {
            setIsSubmitting(false)
        }
    }

    const hasRequired = (form.patientId || form.guestName.trim()) && form.date && form.time

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'var(--cb-overlay)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={onClose}>
            <div style={{ background: 'var(--cb-bg-card)', borderRadius: 20, padding: 28, width: 420, boxShadow: 'var(--cb-shadow-lg)', border: '1px solid var(--cb-border)' }} onClick={e => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                    <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Yeni Randevu</h3>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--cb-text-faint)' }}>×</button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div>
                        <label style={labelStyle}>Hasta Seçin</label>
                        <select style={inputStyle} value={form.patientId} onChange={e => set('patientId', e.target.value)}>
                            <option value="">-- Kayıtlı Hasta Seçin --</option>
                            {patients.map(p => (
                                <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>
                            ))}
                        </select>
                    </div>

                    {!form.patientId && (
                        <div>
                            <label style={labelStyle}>Veya Guest İsim *</label>
                            <input style={inputStyle} placeholder="Ad Soyad" value={form.guestName} onChange={e => set('guestName', e.target.value)} />
                        </div>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div>
                            <label style={labelStyle}>Tarih *</label>
                            <input style={inputStyle} type="date" value={form.date} onChange={e => set('date', e.target.value)} />
                        </div>
                        <div>
                            <label style={labelStyle}>Saat *</label>
                            <input style={inputStyle} type="time" value={form.time} onChange={e => set('time', e.target.value)} />
                        </div>
                    </div>

                    <div>
                        <label style={labelStyle}>Süre (Dakika)</label>
                        <select style={inputStyle} value={form.duration} onChange={e => set('duration', e.target.value)}>
                            <option value="30">30 dk</option>
                            <option value="45">45 dk</option>
                            <option value="60">60 dk</option>
                            <option value="90">90 dk</option>
                        </select>
                    </div>

                    <div>
                        <label style={labelStyle}>Notlar</label>
                        <textarea style={{ ...inputStyle, minHeight: 60, resize: 'vertical' }} value={form.notes} onChange={e => set('notes', e.target.value)} />
                    </div>
                </div>

                {conflict && (
                    <div style={{ marginTop: 16, padding: 12, borderRadius: 10, background: confirming ? 'rgba(245,158,11,0.1)' : 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
                        <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: confirming ? '#D97706' : '#EF4444' }}>
                            {confirming ? '⚠️ Çakışmaya rağmen devam edilsin mi?' : '🚫 Bu saatte başka bir randevu var:'}
                        </p>
                        <p style={{ margin: '4px 0 0', fontSize: 12 }}>{conflict.patientName} ({conflict.startTime}-{conflict.endTime})</p>
                    </div>
                )}

                <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
                    <button onClick={onClose} style={{ flex: 1, padding: 10, borderRadius: 10, border: '1px solid var(--cb-border)', background: 'transparent', cursor: 'pointer' }}>İptal</button>
                    <button onClick={handleSubmit} disabled={isSubmitting || !hasRequired} style={{ flex: 2, padding: 10, borderRadius: 10, border: 'none', background: 'var(--cb-primary)', color: '#fff', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                        {isSubmitting && <Loader2 size={16} className="animate-spin" />}
                        {confirming ? 'Yine de Oluştur' : 'Randevu Oluştur'}
                    </button>
                </div>
            </div>
        </div>
    )
}

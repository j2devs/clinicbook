import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore, useAppointmentStore } from '@/store'
import { Calendar, Users, TrendingUp, AlertCircle, Clock, CheckCircle, XCircle, UserX, Plus } from 'lucide-react'
import AppointmentModal from '@/components/shared/AppointmentModal'
import PatientModal from '@/components/shared/PatientModal'
import { clinicService, type ClinicStats } from '@/services/clinic.service'
import { isToday, startOfWeek, endOfWeek, isWithinInterval } from 'date-fns'

const statusConfig = {
    confirmed: { label: 'Onaylı', color: '#10B981', bg: 'rgba(16,185,129,0.1)', icon: CheckCircle },
    pending:   { label: 'Bekliyor', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', icon: Clock },
    cancelled: { label: 'İptal', color: '#EF4444', bg: 'rgba(239,68,68,0.1)', icon: XCircle },
    no_show:   { label: 'Gelmedi', color: 'var(--cb-text-faint)', bg: 'rgba(148,163,184,0.1)', icon: UserX },
}

export default function DashboardPage() {
    const { user } = useAuthStore()
    const { appointments = [], fetchAppointments } = useAppointmentStore()
    const navigate = useNavigate()
    const [showAppointment, setShowAppointment] = useState(false)
    const [showPatient, setShowPatient] = useState(false)
    const [stats, setStats] = useState<ClinicStats | null>(null)
    const [loading, setLoading] = useState(true)

    const [now, setNow] = useState(new Date())

    useEffect(() => {
        const fetchData = async () => {
            try {
                const data = await clinicService.getStats()
                setStats(data)
                await fetchAppointments()
            } catch (error) {
                console.error('Stats error:', error)
            } finally {
                setLoading(false)
            }
        }
        fetchData()

        const id = setInterval(() => setNow(new Date()), 30_000)
        return () => clearInterval(id)
    }, [])

    const timeStr = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
    const dateStr = now.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    const bookingUrl = `${window.location.origin}/booking/${user?.slug ?? 'klinisyen'}`

    const summary = stats?.summary || {
        totalAppointments: 0,
        totalPatients: 0,
        completedCount: 0,
        noShowCount: 0,
        completionRate: 0,
        avgSurveyScore: 0
    }

    // Bugünün randevularını hesapla
    const todayApts = useMemo(() => {
        return (appointments || [])
            .filter(apt => apt && apt.startTime && isToday(new Date(apt.startTime)))
            .map(apt => ({
                id: apt.id,
                time: new Date(apt.startTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
                patient: apt.patient ? `${apt.patient.firstName} ${apt.patient.lastName}` : apt.guestName || 'Bilinmeyen Hasta',
                duration: '45 dk',
                status: apt.status || 'pending'
            }))
            .sort((a, b) => a.time.localeCompare(b.time))
    }, [appointments])

    // Bu haftanın verilerini hesapla
    const weekStats = useMemo(() => {
        const start = startOfWeek(new Date(), { weekStartsOn: 1 })
        const end = endOfWeek(new Date(), { weekStartsOn: 1 })
        const weekApts = (appointments || []).filter(apt => 
            apt && apt.startTime && isWithinInterval(new Date(apt.startTime), { start, end })
        )
        
        const completed = weekApts.filter(a => a.status === 'completed' || a.status === 'confirmed').length
        const pending = weekApts.filter(a => a.status === 'pending').length
        const cancelled = weekApts.filter(a => a.status === 'cancelled' || a.status === 'no_show').length
        
        return {
            total: weekApts.length || 1,
            completed,
            pending,
            cancelled
        }
    }, [appointments])

    const statCards = [
        { label: 'Bugünkü Randevu', value: todayApts.length.toString(), sub: `${todayApts.filter(a => a.status === 'pending').length} bekliyor`, icon: Calendar, color: '#6366F1', bg: 'rgba(99,102,241,0.1)' },
        { label: 'Bu Hafta Toplam', value: weekStats.total.toString(), sub: 'Planlanan seanslar', icon: TrendingUp, color: '#10B981', bg: 'rgba(16,185,129,0.1)' },
        { label: 'Aktif Hasta', value: summary.totalPatients.toString(), sub: 'Kayıtlı portföy', icon: Users, color: '#F59E0B', bg: 'rgba(245,158,11,0.1)' },
        { label: 'Memnuniyet', value: summary.avgSurveyScore.toFixed(1), sub: 'Anket ortalaması', icon: AlertCircle, color: '#EC4899', bg: 'rgba(236,72,153,0.1)' },
    ]

    const quickActions = [
        { label: '+ Yeni Randevu', color: '#6366F1', bg: 'rgba(99,102,241,0.08)', action: () => setShowAppointment(true) },
        { label: '+ Yeni Hasta',   color: '#10B981', bg: 'rgba(16,185,129,0.08)', action: () => setShowPatient(true) },
        { label: '📋 Takvimi Görüntüle', color: '#F59E0B', bg: 'rgba(245,158,11,0.08)', action: () => navigate('/calendar') },
        { label: '🔗 Booking Linkini Kopyala', color: '#8B5CF6', bg: 'rgba(139,92,246,0.08)', action: () => navigator.clipboard.writeText(bookingUrl).then(() => alert('Link kopyalandı!')).catch(() => alert(bookingUrl)) },
    ]

    if (loading) return <div style={{ padding: 32, color: 'var(--cb-text)', fontFamily: "'Outfit', sans-serif" }}>Yükleniyor...</div>

    return (
        <div style={{ padding: 32, fontFamily: "'Outfit', sans-serif", minHeight: '100vh', background: 'var(--cb-bg)' }}>
            <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet" />

            {/* Header */}
            <div style={{ marginBottom: 32, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: 'var(--cb-text)' }}>Hoş geldin, {user?.firstName ?? 'Doktor'} 👋</h1>
                    <p style={{ margin: '6px 0 0', color: 'var(--cb-text-muted)', fontSize: 14, textTransform: 'capitalize' }}>{dateStr}</p>
                </div>
                <div style={{ background: 'var(--cb-bg-card)', borderRadius: 12, padding: '12px 20px', border: '1px solid var(--cb-border)', textAlign: 'center', boxShadow: 'var(--cb-shadow-sm)' }}>
                    <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--cb-text)', letterSpacing: '-0.5px' }}>{timeStr}</div>
                    <div style={{ fontSize: 11, color: 'var(--cb-text-faint)', marginTop: 2 }}>Şu anki saat</div>
                </div>
            </div>

            {/* Stat Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
                {statCards.map((card) => {
                    const Icon = card.icon
                    return (
                        <div key={card.label} style={{ background: 'var(--cb-bg-card)', borderRadius: 16, padding: '20px 24px', border: '1px solid var(--cb-border)', boxShadow: 'var(--cb-shadow-sm)', transition: 'transform 0.15s, box-shadow 0.15s' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)'; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 24px rgba(0,0,0,0.08)' }}
                            onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)'; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 1px 4px rgba(0,0,0,0.04)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div>
                                    <p style={{ margin: 0, fontSize: 13, color: 'var(--cb-text-muted)', fontWeight: 500 }}>{card.label}</p>
                                    <p style={{ margin: '8px 0 4px', fontSize: 28, fontWeight: 700, color: 'var(--cb-text)', letterSpacing: '-0.5px' }}>{card.value}</p>
                                    <p style={{ margin: 0, fontSize: 12, color: card.color, fontWeight: 500 }}>{card.sub}</p>
                                </div>
                                <div style={{ width: 44, height: 44, borderRadius: 12, background: card.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Icon size={20} color={card.color} />
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>

            {/* Content Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24 }}>

                {/* Today's Appointments */}
                <div style={{ background: 'var(--cb-bg-card)', borderRadius: 16, border: '1px solid var(--cb-border)', boxShadow: 'var(--cb-shadow-sm)' }}>
                    <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--cb-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--cb-text)' }}>Bugünkü Randevular</h2>
                            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--cb-text-faint)' }}>{todayApts.length} randevu planlandı</p>
                        </div>
                        <button onClick={() => setShowAppointment(true)} style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Plus size={14} /> Randevu Ekle
                        </button>
                    </div>
                    <div style={{ padding: '8px 0', minHeight: 100 }}>
                        {todayApts.length === 0 ? (
                            <div style={{ padding: 40, textAlign: 'center', color: 'var(--cb-text-faint)' }}>
                                <Calendar size={32} style={{ marginBottom: 12, opacity: 0.5 }} />
                                <p style={{ margin: 0, fontSize: 14 }}>Bugün için planlanmış randevu bulunmuyor.</p>
                            </div>
                        ) : todayApts.map((apt) => {
                            const s = (statusConfig as any)[apt.status] || statusConfig.pending
                            const StatusIcon = s.icon
                            return (
                                <div key={apt.id} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 24px', cursor: 'pointer', transition: 'background 0.1s', borderBottom: '1px solid var(--cb-border)' }}
                                    onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.background = 'var(--cb-bg-subtle)'}
                                    onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.background = 'transparent'}>
                                    <div style={{ width: 52, flexShrink: 0 }}>
                                        <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--cb-text)' }}>{apt.time}</span>
                                    </div>
                                    <div style={{ width: 3, height: 36, borderRadius: 2, background: s.color, flexShrink: 0 }} />
                                    <div style={{ flex: 1 }}>
                                        <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--cb-text)' }}>{apt.patient}</p>
                                        <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--cb-text-faint)' }}>{apt.duration}</p>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: s.bg, borderRadius: 20, padding: '4px 12px' }}>
                                        <StatusIcon size={12} color={s.color} />
                                        <span style={{ fontSize: 12, fontWeight: 600, color: s.color }}>{s.label}</span>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>

                {/* Sağ Kolon */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div style={{ background: 'var(--cb-bg-card)', borderRadius: 16, padding: 24, border: '1px solid var(--cb-border)', boxShadow: 'var(--cb-shadow-sm)' }}>
                        <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: 'var(--cb-text)' }}>Hızlı İşlemler</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {quickActions.map(action => (
                                <button key={action.label} onClick={action.action} style={{ width: '100%', padding: '11px 16px', borderRadius: 10, border: `1px solid ${action.color}30`, background: action.bg, color: action.color, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', transition: 'opacity 0.15s' }}
                                    onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.opacity = '0.75'}
                                    onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.opacity = '1'}>
                                    {action.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', borderRadius: 16, padding: 24, boxShadow: '0 4px 16px rgba(99,102,241,0.3)' }}>
                        <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: '#fff' }}>Bu Haftanın Özeti</h3>
                        {[
                            { label: 'Tamamlanan', value: weekStats.completed.toString(), total: weekStats.total },
                            { label: 'Bekleyen', value: weekStats.pending.toString(), total: weekStats.total },
                            { label: 'İptal', value: weekStats.cancelled.toString(), total: weekStats.total },
                        ].map(item => (
                            <div key={item.label} style={{ marginBottom: 12 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                                    <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)' }}>{item.label}</span>
                                    <span style={{ fontSize: 12, fontWeight: 700, color: '#fff' }}>{item.value}</span>
                                </div>
                                <div style={{ height: 4, background: 'rgba(255,255,255,0.2)', borderRadius: 2 }}>
                                    <div style={{ height: '100%', borderRadius: 2, background: 'var(--cb-bg-card)', width: `${(parseInt(item.value) / item.total) * 100}%`, transition: 'width 0.5s ease' }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Shared Modals */}
            {showAppointment && <AppointmentModal onClose={() => setShowAppointment(false)} />}
            {showPatient && <PatientModal onClose={() => setShowPatient(false)} />}
        </div>
    )
}

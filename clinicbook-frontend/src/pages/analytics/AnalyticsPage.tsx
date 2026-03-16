import { useState, useEffect, useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts'
import { clinicService, type ClinicStats } from '@/services/clinic.service'
import { useAppointmentStore } from '@/store'
import { startOfWeek, addDays, isSameDay, getHours } from 'date-fns'

const PERIODS = ['Son 7 Gün', 'Bu Ay', 'Son 3 Ay', 'Bu Yıl']

export default function AnalyticsPage() {
    const [period, setPeriod] = useState('Bu Ay')
    const [stats, setStats] = useState<ClinicStats | null>(null)
    const [loading, setLoading] = useState(true)
    const { appointments, fetchAppointments } = useAppointmentStore()

    useEffect(() => {
        const fetchStats = async () => {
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
        fetchStats()
    }, [])

    const summary = stats?.summary || {
        totalAppointments: 0,
        totalPatients: 0,
        completedCount: 0,
        noShowCount: 0,
        completionRate: 0,
        avgSurveyScore: 0
    }

    const statCards = useMemo(() => [
        { label: 'Toplam Randevu', value: summary.totalAppointments.toString(), change: '+12%', positive: true, icon: '📅' },
        { label: 'Tamamlanma Oranı', value: `%${summary.completionRate}`, change: '+3%', positive: true, icon: '✅' },
        { label: 'İptal Oranı', value: `%${((summary.noShowCount / (summary.totalAppointments || 1)) * 100).toFixed(1)}`, change: '-4%', positive: true, icon: '❌' },
        { label: 'Aktif Hasta', value: summary.totalPatients.toString(), change: '+5', positive: true, icon: '👥' },
        { label: 'Memnuniyet', value: summary.avgSurveyScore.toFixed(1), change: '+0.2', positive: true, icon: '⭐' },
        { label: 'No-Show Sayısı', value: summary.noShowCount.toString(), change: '+1', positive: false, icon: '⚠️' },
    ], [summary])

    const statusData = useMemo(() => [
        { name: 'Tamamlandı', value: summary.completedCount, color: '#10B981' },
        { name: 'İptal / No-Show', value: summary.noShowCount, color: '#EF4444' },
        { name: 'Diğer', value: Math.max(0, summary.totalAppointments - summary.completedCount - summary.noShowCount), color: '#6366F1' },
    ], [summary])

    const monthlyLineData = useMemo(() => {
        return (stats?.monthlyData || []).map(d => ({
            ay: d.month.slice(0, 3),
            randevu: d.count
        }))
    }, [stats])

    const weeklyData = useMemo(() => {
        const start = startOfWeek(new Date(), { weekStartsOn: 1 })
        const days = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']
        
        return days.map((gun, i) => {
            const date = addDays(start, i)
            const dayApts = appointments.filter(a => isSameDay(new Date(a.startTime), date))
            
            return {
                gun,
                randevu: dayApts.length,
                tamamlanan: dayApts.filter(a => a.status === 'completed' || a.status === 'confirmed').length,
                iptal: dayApts.filter(a => a.status === 'cancelled' || a.status === 'no_show').length
            }
        })
    }, [appointments])

    const hourData = useMemo(() => {
        const hours = Array.from({ length: 11 }, (_, i) => i + 8) // 08:00 - 18:00
        
        return hours.map(saat => {
            const count = appointments.filter(a => getHours(new Date(a.startTime)) === saat).length
            return {
                saat: String(saat).padStart(2, '0'),
                randevu: count
            }
        })
    }, [appointments])

    if (loading) return <div style={{ padding: 32, color: 'var(--cb-text)', fontFamily: "'Outfit', sans-serif" }}>Yükleniyor...</div>

    return (
        <div style={{ padding: 32, fontFamily: "'Outfit', sans-serif", minHeight: '100vh', background: 'var(--cb-bg)' }}>
            <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet" />

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
                <div>
                    <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: 'var(--cb-text)' }}>Analitik</h1>
                    <p style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--cb-text-muted)' }}>Klinik performans özeti</p>
                </div>
                <div style={{ display: 'flex', background: 'var(--cb-bg-card)', borderRadius: 10, padding: 4, gap: 2, border: '1px solid #E2E8F0' }}>
                    {PERIODS.map(p => (
                        <button key={p} onClick={() => setPeriod(p)} style={{
                            padding: '7px 14px', borderRadius: 8, border: 'none', cursor: 'pointer',
                            fontSize: 13, fontWeight: 500, fontFamily: 'inherit',
                            background: period === p ? 'linear-gradient(135deg, #6366F1, #8B5CF6)' : 'transparent',
                            color: period === p ? '#fff' : 'var(--cb-text-muted)',
                            transition: 'all 0.15s'
                        }}>{p}</button>
                    ))}
                </div>
            </div>

            {/* Stat Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 14, marginBottom: 24 }}>
                {statCards.map(card => (
                    <div key={card.label} style={{
                        background: 'var(--cb-bg-card)', borderRadius: 14, padding: '18px 16px',
                        border: '1px solid #E2E8F0', boxShadow: '0 1px 4px rgba(0,0,0,0.04)'
                    }}>
                        <div style={{ fontSize: 22, marginBottom: 8 }}>{card.icon}</div>
                        <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--cb-text)', letterSpacing: '-0.5px' }}>{card.value}</div>
                        <div style={{ fontSize: 12, color: 'var(--cb-text-muted)', margin: '4px 0 8px', fontWeight: 500 }}>{card.label}</div>
                        <div style={{
                            fontSize: 11, fontWeight: 600,
                            color: card.positive ? '#10B981' : '#EF4444',
                            background: card.positive ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                            borderRadius: 20, padding: '2px 8px', display: 'inline-block'
                        }}>
                            {card.change}
                        </div>
                    </div>
                ))}
            </div>

            {/* Charts Row 1 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, marginBottom: 20 }}>

                {/* Haftalık Bar Chart */}
                <div style={{ background: 'var(--cb-bg-card)', borderRadius: 16, padding: 24, border: '1px solid #E2E8F0', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                    <h3 style={{ margin: '0 0 20px', fontSize: 15, fontWeight: 700, color: 'var(--cb-text)' }}>Haftalık Randevu Dağılımı</h3>
                    <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={weeklyData} barGap={4}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                            <XAxis dataKey="gun" tick={{ fontSize: 12, fill: 'var(--cb-text-faint)' }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fontSize: 12, fill: 'var(--cb-text-faint)' }} axisLine={false} tickLine={false} />
                            <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 13 }} />
                            <Bar dataKey="tamamlanan" name="Tamamlanan" fill="#6366F1" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="iptal" name="İptal" fill="#FCA5A5" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Pie Chart */}
                <div style={{ background: 'var(--cb-bg-card)', borderRadius: 16, padding: 24, border: '1px solid #E2E8F0', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                    <h3 style={{ margin: '0 0 20px', fontSize: 15, fontWeight: 700, color: 'var(--cb-text)' }}>Randevu Durumları</h3>
                    <ResponsiveContainer width="100%" height={160}>
                        <PieChart>
                            <Pie data={statusData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value">
                                {statusData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                            </Pie>
                            <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 13 }} />
                        </PieChart>
                    </ResponsiveContainer>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                        {statusData.map(s => (
                            <div key={s.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: s.color }} />
                                    <span style={{ fontSize: 13, color: 'var(--cb-text-muted)' }}>{s.name}</span>
                                </div>
                                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--cb-text)' }}>{s.value}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Charts Row 2 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

                {/* Aylık Trend */}
                <div style={{ background: 'var(--cb-bg-card)', borderRadius: 16, padding: 24, border: '1px solid #E2E8F0', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                    <h3 style={{ margin: '0 0 20px', fontSize: 15, fontWeight: 700, color: 'var(--cb-text)' }}>Aylık Randevu Trendi</h3>
                    <ResponsiveContainer width="100%" height={200}>
                        <LineChart data={monthlyLineData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                            <XAxis dataKey="ay" tick={{ fontSize: 12, fill: 'var(--cb-text-faint)' }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fontSize: 12, fill: 'var(--cb-text-faint)' }} axisLine={false} tickLine={false} />
                            <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 13 }} />
                            <Line type="monotone" dataKey="randevu" name="Randevu" stroke="#6366F1" strokeWidth={2.5} dot={{ fill: '#6366F1', r: 4 }} activeDot={{ r: 6 }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* En Yoğun Saatler */}
                <div style={{ background: 'var(--cb-bg-card)', borderRadius: 16, padding: 24, border: '1px solid #E2E8F0', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                    <h3 style={{ margin: '0 0 20px', fontSize: 15, fontWeight: 700, color: 'var(--cb-text)' }}>En Yoğun Saatler</h3>
                    <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={hourData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                            <XAxis dataKey="saat" tick={{ fontSize: 12, fill: 'var(--cb-text-faint)' }} axisLine={false} tickLine={false} tickFormatter={v => `${v}:00`} />
                            <YAxis tick={{ fontSize: 12, fill: 'var(--cb-text-faint)' }} axisLine={false} tickLine={false} />
                            <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 13 }} labelFormatter={v => `${v}:00`} />
                            <Bar dataKey="randevu" name="Randevu" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    )
}

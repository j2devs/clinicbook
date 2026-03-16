import { useState, useRef, useEffect, useMemo } from 'react'
import AppointmentModal from '@/components/shared/AppointmentModal'
import { useAppointmentStore, useAuthStore } from '@/store'
import { format, startOfWeek, addDays, isSameDay, addHours, differenceInHours, startOfDay } from 'date-fns'
import { tr } from 'date-fns/locale'

const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']
const HOURS = Array.from({ length: 13 }, (_, i) => i + 8) // 08:00 - 20:00
const CELL_HEIGHT = 56

const COLORS = [
    { bg: 'var(--cb-primary-bg)', border: '#6366F1', text: '#4338CA' },
    { bg: 'var(--cb-green-bg)', border: '#10B981', text: '#065F46' },
    { bg: '#FFF7ED', border: '#F59E0B', text: '#92400E' },
    { bg: '#FDF2F8', border: '#EC4899', text: '#9D174D' },
    { bg: 'var(--cb-primary-bg)', border: '#0EA5E9', text: '#0C4A6E' },
    { bg: 'var(--cb-primary-bg)', border: '#8B5CF6', text: '#5B21B6' },
]

const STATUS_CONFIG = {
    confirmed: { label: 'Onaylı', color: '#10B981' },
    pending: { label: 'Bekliyor', color: '#F59E0B' },
    cancelled: { label: 'İptal', color: '#EF4444' },
    completed: { label: 'Tamamlandı', color: '#6366F1' },
    no_show: { label: 'Gelmedi', color: 'var(--cb-text-faint)' },
}

type Status = keyof typeof STATUS_CONFIG
type ViewType = 'week' | 'day'

interface UIAppointment {
    id: string
    day: number
    hour: number
    patient: string
    duration: number
    status: Status
    colorIdx: number
    phone?: string
    notes?: string
    original: any // Backend objesi
}

export default function CalendarPage() {
    const { appointments, fetchAppointments, updateStatus, updateAppointment, deleteAppointment } = useAppointmentStore()
    const [view, setView] = useState<ViewType>('week')
    const [selectedDay, setSelectedDay] = useState(0)
    const [modal, setModal] = useState<UIAppointment | null>(null)
    const [showAppointmentModal, setShowAppointmentModal] = useState(false)
    const [hoveredCell, setHoveredCell] = useState<{ day: number; hour: number } | null>(null)
    const [weekOffset, setWeekOffset] = useState(0)
    const [editMode, setEditMode] = useState(false)
    const [editForm, setEditForm] = useState({ patient: '', phone: '', notes: '' })
    const [dragOver, setDragOver] = useState<{ day: number; hour: number } | null>(null)
    const [dragging, setDragging] = useState<string | null>(null)

    const dragId = useRef<string | null>(null)
    const resizeId = useRef<string | null>(null)
    const resizeStartY = useRef<number>(0)
    const resizeStartDuration = useRef<number>(1)

    const today = startOfDay(new Date())
    const currentStartOfWeek = useMemo(() => {
        const d = startOfWeek(new Date(), { weekStartsOn: 1 })
        return addDays(d, weekOffset * 7)
    }, [weekOffset])

    const weekDates = DAYS.map((_, i) => addDays(currentStartOfWeek, i))
    
    const isDateToday = (date: Date) => isSameDay(date, new Date())
    const displayIndices = view === 'week' ? DAYS.map((_, i) => i) : [selectedDay]

    // Backend -> UI Mapping
    const uiAppointments = useMemo(() => {
        return appointments.map((apt, idx) => {
            const start = new Date(apt.startTime)
            const end = new Date(apt.endTime)
            const dayIdx = weekDates.findIndex(d => isSameDay(d, start))
            
            return {
                id: apt.id,
                day: dayIdx,
                hour: start.getHours(),
                duration: Math.max(1, differenceInHours(end, start)),
                patient: apt.patient ? `${apt.patient.firstName} ${apt.patient.lastName}` : apt.guestName || 'Bilinmeyen',
                status: apt.status as Status,
                colorIdx: idx % COLORS.length,
                phone: apt.patient?.phone || apt.guestPhone,
                notes: apt.notes,
                original: apt
            }
        }).filter(a => a.day !== -1) // Sadece bu haftadakiler
    }, [appointments, weekDates])

    useEffect(() => {
        const start = currentStartOfWeek.toISOString()
        const end = addDays(currentStartOfWeek, 7).toISOString()
        fetchAppointments(start, end)
    }, [currentStartOfWeek])

    const getApp = (day: number, hour: number) =>
        uiAppointments.find(a => a.day === day && a.hour === hour)

    const hasConflict = (day: number, hour: number, duration: number, excludeId: string) =>
        uiAppointments.some(a =>
            a.id !== excludeId &&
            a.day === day &&
            a.hour < hour + duration &&
            a.hour + a.duration > hour
        )

    const handleCellClick = (day: number, hour: number) => {
        if (dragging) return
        const app = getApp(day, hour)
        if (app) { setModal(app); setEditMode(false); return }
        const occupied = uiAppointments.some(a => a.day === day && a.hour <= hour && a.hour + a.duration > hour)
        if (!occupied) {
            setShowAppointmentModal(true)
        }
    }

    const onUpdateStatus = async (id: string, status: Status) => {
        await updateStatus(id, status)
        setModal(prev => prev ? { ...prev, status } : null)
    }

    const onDelete = async (id: string) => {
        if (window.confirm('Randevuyu silmek istediğinize emin misiniz?')) {
            await deleteAppointment(id)
            setModal(null)
        }
    }

    const saveEdit = async () => {
        if (!modal) return
        await updateAppointment(modal.id, { notes: editForm.notes })
        setModal(prev => prev ? { ...prev, ...editForm } : null)
        setEditMode(false)
    }

    const repeatNextWeek = async (apt: UIAppointment) => {
        // Yeni randevu oluşturma mantığı (appointmentStore.create tetiklenebilir)
        alert('Bu özellik için yeni randevu oluşturma servisi çağrılmalı.')
    }

    // persist UI changes to backend
    const persistTimeChange = async (id: string, day: number, hour: number, duration: number) => {
        const date = weekDates[day]
        const startTime = addHours(startOfDay(date), hour).toISOString()
        const endTime = addHours(startOfDay(date), hour + duration).toISOString()
        await updateAppointment(id, { startTime, endTime })
    }

    // DRAG & DROP
    const handleDragStart = (e: React.DragEvent, apt: UIAppointment) => {
        dragId.current = apt.id
        setDragging(apt.id)
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('appointmentId', apt.id)
    }

    const handleDragOver = (e: React.DragEvent, day: number, hour: number) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        setDragOver({ day, hour })
    }

    const handleDrop = async (e: React.DragEvent, day: number, hour: number) => {
        e.preventDefault()
        e.stopPropagation()

        const id = e.dataTransfer.getData('appointmentId')
        if (!id) return

        const apt = uiAppointments.find(a => a.id === id)
        if (!apt) return

        const conflict = uiAppointments.some(a =>
            a.id !== id &&
            a.day === day &&
            a.hour < hour + apt.duration &&
            a.hour + a.duration > hour
        )

        if (!conflict && hour + apt.duration <= 21) {
            await persistTimeChange(id, day, hour, apt.duration)
        }

        dragId.current = null
        setDragging(null)
        setDragOver(null)
    }

    const handleDragEnd = () => {
        dragId.current = null
        setDragging(null)
        setDragOver(null)
    }

    // RESIZE
    const handleResizeStart = (e: React.MouseEvent, apt: UIAppointment) => {
        e.stopPropagation()
        e.preventDefault()
        resizeId.current = apt.id
        resizeStartY.current = e.clientY
        resizeStartDuration.current = apt.duration

        let lastDuration = apt.duration

        const onMove = (ev: MouseEvent) => {
            if (resizeId.current === null) return
            const diff = ev.clientY - resizeStartY.current
            const hourDiff = Math.round(diff / CELL_HEIGHT)
            const newDuration = Math.max(1, resizeStartDuration.current + hourDiff)
            
            const current = uiAppointments.find(a => a.id === resizeId.current)
            if (!current) return
            if (current.hour + newDuration > 21) return
            if (hasConflict(current.day, current.hour, newDuration, current.id)) return
            
            lastDuration = newDuration
            // Local state update is handled by the move visually if we had a local shadow, 
            // but here we rely on the fact that we'll persist on mouseUp to keep it simple.
        }

        const onUp = async () => {
            if (resizeId.current && lastDuration !== resizeStartDuration.current) {
                const current = uiAppointments.find(a => a.id === resizeId.current)
                if(current) await persistTimeChange(current.id, current.day, current.hour, lastDuration)
            }
            resizeId.current = null
            window.removeEventListener('mousemove', onMove)
            window.removeEventListener('mouseup', onUp)
        }

        window.addEventListener('mousemove', onMove)
        window.addEventListener('mouseup', onUp)
    }

    const iconBtnStyle: React.CSSProperties = {
        background: 'var(--cb-border)', border: '1px solid #CBD5E1', borderRadius: 8,
        width: 32, height: 32, cursor: 'pointer', display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        fontSize: 18, color: 'var(--cb-text-muted)', fontFamily: 'inherit', lineHeight: 1,
    }

    const closeBtn = (onClick: () => void) => (
        <button onClick={onClick} style={iconBtnStyle}>✕</button>
    )

    return (
        <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', fontFamily: "'Outfit', sans-serif", background: 'var(--cb-bg)' }}>
            <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet" />

            {/* Top Bar */}
            <div style={{ background: 'var(--cb-bg-card)', borderBottom: '1px solid #E2E8F0', padding: '14px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--cb-text)' }}>Takvim</h1>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button onClick={() => setWeekOffset(w => w - 1)} style={iconBtnStyle}>‹</button>
                        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--cb-text)', minWidth: 180, textAlign: 'center' }}>
                            {weekDates[0].toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} –{' '}
                            {weekDates[6].toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </span>
                        <button onClick={() => setWeekOffset(w => w + 1)} style={iconBtnStyle}>›</button>
                        <button onClick={() => setWeekOffset(0)} style={{ ...iconBtnStyle, width: 'auto', padding: '0 12px', fontSize: 13, fontWeight: 600 }}>Bugün</button>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <div style={{ display: 'flex', background: 'var(--cb-bg-hover)', borderRadius: 8, padding: 3, gap: 2 }}>
                        {(['week', 'day'] as ViewType[]).map(v => (
                            <button key={v} onClick={() => setView(v)} style={{
                                padding: '6px 14px', borderRadius: 6, border: 'none', cursor: 'pointer',
                                fontSize: 13, fontWeight: 500, fontFamily: 'inherit',
                                background: view === v ? 'var(--cb-bg-card)' : 'transparent',
                                color: view === v ? 'var(--cb-text)' : 'var(--cb-text-muted)',
                                boxShadow: view === v ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                            }}>{v === 'week' ? 'Hafta' : 'Gün'}</button>
                        ))}
                    </div>
                    <button onClick={() => setShowAppointmentModal(true)} style={{
                        background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', color: 'var(--cb-bg-card)', border: 'none',
                        borderRadius: 8, padding: '8px 16px', cursor: 'pointer', fontSize: 13,
                        fontWeight: 600, fontFamily: 'inherit'
                    }}>+ Randevu</button>
                </div>
            </div>

            {/* Day selector */}
            {view === 'day' && (
                <div style={{ background: 'var(--cb-bg-card)', borderBottom: '1px solid #E2E8F0', padding: '8px 28px', display: 'flex', gap: 8 }}>
                    {DAYS.map((day, i) => (
                        <button key={day} onClick={() => setSelectedDay(i)} style={{
                            padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer',
                            fontSize: 13, fontWeight: 500, fontFamily: 'inherit',
                            background: selectedDay === i ? '#6366F1' : 'var(--cb-bg-hover)',
                            color: selectedDay === i ? 'var(--cb-bg-card)' : 'var(--cb-text-muted)',
                        }}>{day.slice(0, 3)} {weekDates[i].getDate()}</button>
                    ))}
                </div>
            )}

            {/* Calendar Grid */}
            <div style={{ flex: 1, overflow: 'auto', padding: '16px 28px 28px' }}>
                <div style={{ background: 'var(--cb-bg-card)', borderRadius: 16, border: '1px solid #E2E8F0', overflow: 'hidden', boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>

                    {/* Day Headers */}
                    <div style={{ display: 'grid', gridTemplateColumns: `64px repeat(${displayIndices.length}, 1fr)`, borderBottom: '1px solid #E2E8F0', position: 'sticky', top: 0, zIndex: 10, background: 'var(--cb-bg-card)' }}>
                        <div style={{ background: 'var(--cb-bg-subtle)' }} />
                        {displayIndices.map((di) => (
                            <div key={di} style={{ padding: '12px 8px', textAlign: 'center', background: isDateToday(weekDates[di]) ? 'var(--cb-primary-bg)' : 'var(--cb-bg-subtle)', borderLeft: '1px solid #E2E8F0' }}>
                                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--cb-text-faint)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{DAYS[di].slice(0, 3)}</div>
                                <div style={{ fontSize: 20, fontWeight: 700, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', margin: '4px auto 0', background: isDateToday(weekDates[di]) ? '#6366F1' : 'transparent', color: isDateToday(weekDates[di]) ? 'var(--cb-bg-card)' : 'var(--cb-text)' }}>
                                    {weekDates[di].getDate()}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Time Rows */}
                    {HOURS.map((hour) => (
                        <div key={hour} style={{ display: 'grid', gridTemplateColumns: `64px repeat(${displayIndices.length}, 1fr)`, borderBottom: hour < 20 ? '1px solid #F1F5F9' : 'none' }}>
                            <div style={{ padding: '8px 12px 8px 16px', fontSize: 11, fontWeight: 500, color: 'var(--cb-text-faint)', textAlign: 'right', paddingTop: 12, background: 'var(--cb-bg-subtle)' }}>
                                {String(hour).padStart(2, '0')}:00
                            </div>
                            {displayIndices.map((di) => {
                                const startingApps = uiAppointments.filter(a => a.day === di && a.hour === hour)
                                const isHov = hoveredCell?.day === di && hoveredCell?.hour === hour
                                const isDragTarget = dragOver?.day === di && dragOver?.hour === hour
                                const occupied = uiAppointments.some(a => a.day === di && a.hour < hour && a.hour + a.duration > hour)

                                return (
                                    <div key={di}
                                        onClick={() => handleCellClick(di, hour)}
                                        onMouseEnter={() => setHoveredCell({ day: di, hour })}
                                        onMouseLeave={() => setHoveredCell(null)}
                                        onDragOver={(e) => handleDragOver(e, di, hour)}
                                        onDrop={(e) => handleDrop(e, di, hour)}
                                        onDragLeave={() => setDragOver(null)}
                                        style={{
                                            borderLeft: '1px solid #E2E8F0',
                                            height: CELL_HEIGHT,
                                            padding: 3,
                                            cursor: 'pointer',
                                            position: 'relative',
                                            background: isDragTarget
                                                ? 'rgba(99,102,241,0.08)'
                                                : isDateToday(weekDates[di])
                                                    ? '#FAFBFF'
                                                    : (isHov && !occupied && startingApps.length === 0 ? 'var(--cb-bg-subtle)' : 'var(--cb-bg-card)'),
                                            transition: 'background 0.1s',
                                            boxSizing: 'border-box',
                                            outline: isDragTarget ? '2px dashed #6366F1' : 'none',
                                            outlineOffset: '-2px',
                                        }}
                                    >
                                        {startingApps.map(apt => {
                                            const c = COLORS[apt.colorIdx]
                                            const statusC = STATUS_CONFIG[apt.status] || STATUS_CONFIG.pending
                                            const isDraggingThis = dragging === apt.id

                                            return (
                                                <div
                                                    key={apt.id}
                                                    draggable
                                                    onDragStart={(e) => handleDragStart(e, apt)}
                                                    onDragEnd={handleDragEnd}
                                                    onClick={(e) => { e.stopPropagation(); if (!isDraggingThis) { setModal(apt); setEditMode(false) } }}
                                                    style={{
                                                        position: 'absolute',
                                                        top: 3, left: 3, right: 3,
                                                        height: apt.duration * CELL_HEIGHT - 6,
                                                        background: c.bg,
                                                        borderLeft: `3px solid ${c.border}`,
                                                        borderRadius: 6,
                                                        padding: '6px 8px 12px',
                                                        opacity: isDraggingThis ? 0.3 : (apt.status === 'cancelled' ? 0.5 : 1),
                                                        cursor: isDraggingThis ? 'grabbing' : 'grab',
                                                        zIndex: 2,
                                                        boxSizing: 'border-box',
                                                        boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
                                                        overflow: 'hidden',
                                                    }}
                                                >
                                                    <div style={{ fontSize: 12, fontWeight: 600, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                        {apt.patient}
                                                    </div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                                                        <div style={{ width: 6, height: 6, borderRadius: '50%', background: statusC.color, flexShrink: 0 }} />
                                                        <span style={{ fontSize: 10, color: statusC.color, fontWeight: 500 }}>
                                                            {statusC.label} · {apt.duration}s
                                                        </span>
                                                    </div>

                                                    <div
                                                        onMouseDown={(e) => handleResizeStart(e, apt)}
                                                        onClick={e => e.stopPropagation()}
                                                        style={{
                                                            position: 'absolute', bottom: 0, left: 0, right: 0, height: 12,
                                                            cursor: 'ns-resize', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        }}
                                                    >
                                                        <div style={{ width: 24, height: 3, borderRadius: 2, background: c.border, opacity: 0.6 }} />
                                                    </div>
                                                </div>
                                            )
                                        })}

                                        {!occupied && startingApps.length === 0 && isHov && !dragging && (
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--cb-border)', fontSize: 20, pointerEvents: 'none' }}>+</div>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    ))}
                </div>
            </div>

            {/* Detail Modal */}
            {modal && (
                <div style={{ position: 'fixed', inset: 0, background: 'var(--cb-overlay)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}
                    onClick={() => { setModal(null); setEditMode(false) }}>
                    <div style={{ background: 'var(--cb-bg-card)', borderRadius: 20, padding: 28, width: 400, boxShadow: 'var(--cb-shadow-lg)', maxHeight: '90vh', overflowY: 'auto' }}
                        onClick={e => e.stopPropagation()}>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                            <div>
                                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--cb-text)' }}>{modal.patient}</h3>
                                <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--cb-text-muted)' }}>
                                    {DAYS[modal.day]}, {String(modal.hour).padStart(2, '0')}:00 – {String(modal.hour + modal.duration).padStart(2, '0')}:00
                                </p>
                                {modal.phone && <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--cb-text-muted)' }}>📞 {modal.phone}</p>}
                                {modal.notes && <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--cb-text-muted)' }}>📝 {modal.notes}</p>}
                            </div>
                            {closeBtn(() => { setModal(null); setEditMode(false) })}
                        </div>

                        <div style={{ marginBottom: 20 }}>
                            <p style={{ margin: '0 0 10px', fontSize: 12, fontWeight: 600, color: 'var(--cb-text-faint)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Durum</p>
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                {(Object.keys(STATUS_CONFIG) as Status[]).map(s => {
                                    const sc = STATUS_CONFIG[s]
                                    const isActive = modal.status === s
                                    return (
                                        <button key={s} onClick={() => onUpdateStatus(modal.id, s)} style={{
                                            padding: '6px 12px', borderRadius: 20, border: 'none', cursor: 'pointer',
                                            fontSize: 12, fontWeight: 600, fontFamily: 'inherit',
                                            background: isActive ? sc.color : 'var(--cb-bg-hover)',
                                            color: isActive ? 'var(--cb-bg-card)' : 'var(--cb-text-muted)',
                                        }}>{sc.label}</button>
                                    )
                                })}
                            </div>
                        </div>

                        {editMode && (
                            <div style={{ marginBottom: 20, padding: 16, background: 'var(--cb-bg-subtle)', borderRadius: 12 }}>
                                <p style={{ margin: '0 0 12px', fontSize: 12, fontWeight: 600, color: 'var(--cb-text-faint)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Düzenleme</p>
                                {[
                                    { key: 'notes', label: 'Notlar', type: 'text' },
                                ].map(field => (
                                    <div key={field.key} style={{ marginBottom: 10 }}>
                                        <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--cb-text-muted)', marginBottom: 4 }}>{field.label}</label>
                                        <input type={field.type} value={(editForm as any)[field.key]}
                                            onChange={e => setEditForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                                            style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 13, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', color: 'var(--cb-text)' }}
                                            onFocus={e => e.target.style.borderColor = '#6366F1'}
                                            onBlur={e => e.target.style.borderColor = 'var(--cb-border)'}
                                        />
                                    </div>
                                ))}
                                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                                    <button onClick={() => setEditMode(false)} style={{ flex: 1, padding: '8px', borderRadius: 8, border: '1px solid #E2E8F0', background: 'var(--cb-bg-card)', color: 'var(--cb-text-muted)', cursor: 'pointer', fontSize: 12, fontWeight: 600, fontFamily: 'inherit' }}>Vazgeç</button>
                                    <button onClick={saveEdit} style={{ flex: 2, padding: '8px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', color: 'var(--cb-bg-card)', cursor: 'pointer', fontSize: 12, fontWeight: 600, fontFamily: 'inherit' }}>Kaydet</button>
                                </div>
                            </div>
                        )}

                        <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                            <button onClick={() => onDelete(modal.id)} style={{ flex: 1, padding: '10px', borderRadius: 10, border: '1px solid #FEE2E2', background: '#FFF5F5', color: '#EF4444', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit' }}>Sil</button>
                            <button onClick={() => { setEditMode(true); setEditForm({ patient: modal.patient, phone: modal.phone ?? '', notes: modal.notes ?? '' }) }} style={{ flex: 2, padding: '10px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', color: 'var(--cb-bg-card)', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit' }}>Düzenle</button>
                        </div>

                        <button onClick={() => repeatNextWeek(modal)} style={{ width: '100%', padding: '10px', borderRadius: 10, border: '1px solid #E2E8F0', background: 'var(--cb-bg-subtle)', color: '#6366F1', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                            🔁 Haftaya Aynı Saatte Tekrarla
                        </button>
                    </div>
                </div>
            )}

            {showAppointmentModal && <AppointmentModal onClose={() => setShowAppointmentModal(false)} />}
        </div>
    )
}

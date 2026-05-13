import { useState, useEffect, useMemo } from 'react'
import AppointmentModal from '@/components/shared/AppointmentModal'
import { useAppointmentStore } from '@/store'
import { startOfWeek, addDays, isSameDay, differenceInMinutes, startOfDay, addMinutes } from 'date-fns'
import toast from 'react-hot-toast'

type ViewType = 'week' | 'day'
type Status = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'no_show'

interface UIAppointment {
    id: string
    patient: string
    phone?: string
    notes?: string
    day: number
    hour: number       // başlangıç saati (slot için)
    minuteOffset: number // saat içinde kaç dakika sonra başlıyor
    durationMin: number  // dakika cinsi süre
    status: Status
    colorIdx: number
    original: any
}

const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']
const HOURS = Array.from({ length: 13 }, (_, i) => i + 8) // 08:00 - 20:00
const COLORS = [
    { bg: 'rgba(99,102,241,0.12)', border: '#6366F1', text: '#4338CA' },
    { bg: 'rgba(16,185,129,0.12)', border: '#10B981', text: '#065F46' },
    { bg: 'rgba(245,158,11,0.12)', border: '#F59E0B', text: '#92400E' },
    { bg: 'rgba(236,72,153,0.12)', border: '#EC4899', text: '#9D174D' },
    { bg: 'rgba(14,165,233,0.12)', border: '#0EA5E9', text: '#075985' },
    { bg: 'rgba(139,92,246,0.12)', border: '#8B5CF6', text: '#5B21B6' },
]

const STATUS_CONFIG: Record<Status, { label: string, color: string }> = {
    pending: { label: 'Bekliyor', color: '#F59E0B' },
    confirmed: { label: 'Onaylandı', color: '#10B981' },
    cancelled: { label: 'İptal', color: '#EF4444' },
    completed: { label: 'Tamamlandı', color: '#6366F1' },
    no_show: { label: 'Gelmedi', color: '#64748B' },
}

const CELL_HEIGHT = 80

export default function CalendarPage() {
    const { appointments, fetchAppointments, updateStatus, updateAppointment, deleteAppointment, createAppointment } = useAppointmentStore()
    const [view, setView] = useState<ViewType>('week')
    const [weekOffset, setWeekOffset] = useState(0)
    const [selectedDay, setSelectedDay] = useState(new Date().getDay() === 0 ? 6 : new Date().getDay() - 1)
    const [modal, setModal] = useState<UIAppointment | null>(null)
    const [editMode, setEditMode] = useState(false)
    const [editForm, setEditForm] = useState({ patient: '', phone: '', notes: '' })
    const [dragging, setDragging] = useState<string | null>(null)
    const [dragOver, setDragOver] = useState<{ day: number, hour: number } | null>(null)
    const [resizing, setResizing] = useState<string | null>(null)
    const [resizeDelta, setResizeDelta] = useState(0)

    const [showAppointmentModal, setShowAppointmentModal] = useState(false)
    const [appointmentModalData, setAppointmentModalData] = useState<{ date: string; time: string } | null>(null)
    const [hoveredCell, setHoveredCell] = useState<{ day: number; hour: number } | null>(null)

    const start = useMemo(() => startOfWeek(addDays(new Date(), weekOffset * 7), { weekStartsOn: 1 }), [weekOffset])
    const weekDates = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(start, i)), [start])

    useEffect(() => {
        fetchAppointments(weekDates[0].toISOString(), weekDates[6].toISOString())
    }, [weekDates, fetchAppointments])

    const uiAppointments = useMemo(() => {
        return appointments.map(apt => {
            const aptDate = new Date(apt.startTime)
            const aptEnd = new Date(apt.endTime)
            const dayIdx = weekDates.findIndex(d => isSameDay(d, aptDate))
            if (dayIdx === -1) return null

            const durationMin = Math.max(15, differenceInMinutes(aptEnd, aptDate))

            return {
                id: apt.id,
                patient: apt.patient ? `${apt.patient.firstName} ${apt.patient.lastName}` : apt.guestName || 'Bilinmeyen',
                phone: apt.patient?.phone || apt.guestPhone,
                notes: apt.notes,
                day: dayIdx,
                hour: aptDate.getHours(),
                minuteOffset: aptDate.getMinutes(),
                durationMin,
                status: apt.status as Status,
                colorIdx: Math.abs(apt.id.split('').reduce((a, b) => a + b.charCodeAt(0), 0)) % COLORS.length,
                original: apt
            }
        }).filter(Boolean) as UIAppointment[]
    }, [appointments, weekDates])

    const cellMinutes = (hour: number) => hour * 60
    const aptStartMin = (a: UIAppointment) => a.hour * 60 + a.minuteOffset
    const isOccupied = (day: number, hour: number) =>
        uiAppointments.some(a =>
            a.day === day &&
            aptStartMin(a) <= cellMinutes(hour) &&
            aptStartMin(a) + a.durationMin > cellMinutes(hour)
        )

    const handleCellClick = (day: number, hour: number) => {
        if (dragging) return
        const startingHere = uiAppointments.find(a => a.day === day && a.hour === hour)
        if (startingHere) { setModal(startingHere); setEditMode(false); return }
        if (!isOccupied(day, hour)) {
            const date = weekDates[day].toISOString().slice(0, 10)
            const time = `${String(hour).padStart(2, '0')}:00`
            setAppointmentModalData({ date, time })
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
        setModal(null)
        setEditMode(false)
    }

    const repeatNextWeek = async (apt: UIAppointment) => {
        try {
            const start = addDays(new Date(apt.original.startTime), 7)
            const end = addDays(new Date(apt.original.endTime), 7)

            await createAppointment({
                patientId: apt.original.patientId || undefined,
                guestName: apt.original.patientId ? undefined : apt.original.guestName,
                startTime: start.toISOString(),
                endTime: end.toISOString(),
                notes: apt.original.notes,
                recurrence: 'none',
                status: 'confirmed'
            } as any)

            toast.success('Randevu haftaya aynı saate tekrarlandı.')
            setModal(null)
            setWeekOffset(w => w + 1)
        } catch (err) {
            toast.error('Randevu tekrarlanırken bir hata oluştu.')
        }
    }

    const handleDragStart = (e: React.DragEvent, apt: UIAppointment) => {
        setDragging(apt.id)
        e.dataTransfer.setData('text/plain', apt.id)
        e.dataTransfer.effectAllowed = 'move'
    }

    const handleDragOver = (e: React.DragEvent, day: number, hour: number) => {
        e.preventDefault()
        setDragOver({ day, hour })
    }

    const handleDrop = async (e: React.DragEvent, day: number, hour: number) => {
        e.preventDefault()
        const id = e.dataTransfer.getData('text/plain')
        const apt = uiAppointments.find(a => a.id === id)
        if (!apt || (apt.day === day && apt.hour === hour && apt.minuteOffset === 0)) return

        // Saat slotuna sürükle, dakika başlangıcını koru
        const newStart = addMinutes(startOfDay(weekDates[day]), hour * 60 + apt.minuteOffset)
        const newEnd = addMinutes(newStart, apt.durationMin)

        await updateAppointment(id, {
            startTime: newStart.toISOString(),
            endTime: newEnd.toISOString()
        })
        setDragging(null)
        setDragOver(null)
    }

    const handleDragEnd = () => {
        setDragging(null)
        setDragOver(null)
    }

    const handleResizeStart = (e: React.MouseEvent, apt: UIAppointment) => {
        e.stopPropagation()
        e.preventDefault()

        setResizing(apt.id)
        setResizeDelta(0)

        const SNAP_MIN = 15 // 15 dakika snap

        const handleMouseMove = (moveEvent: MouseEvent) => {
            const deltaY = moveEvent.clientY - e.clientY
            const deltaMin = Math.round((deltaY / CELL_HEIGHT) * 60 / SNAP_MIN) * SNAP_MIN
            setResizeDelta(deltaMin)
        }

        const handleMouseUp = async (upEvent: MouseEvent) => {
            const deltaY = upEvent.clientY - e.clientY
            const deltaMin = Math.round((deltaY / CELL_HEIGHT) * 60 / SNAP_MIN) * SNAP_MIN
            const newDuration = Math.max(15, apt.durationMin + deltaMin)

            if (newDuration !== apt.durationMin) {
                const newStart = new Date(apt.original.startTime)
                const newEnd = addMinutes(newStart, newDuration)
                await updateAppointment(apt.id, {
                    endTime: newEnd.toISOString()
                })
            }
            setResizing(null)
            setResizeDelta(0)
            window.removeEventListener('mousemove', handleMouseMove)
            window.removeEventListener('mouseup', handleMouseUp)
        }

        window.addEventListener('mousemove', handleMouseMove)
        window.addEventListener('mouseup', handleMouseUp)
    }

    const isDateToday = (d: Date) => isSameDay(d, new Date())

    const closeBtn = (onClick: () => void) => (
        <button onClick={onClick} style={{ background: 'var(--cb-bg-subtle)', border: 'none', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cb-text-muted)' }}>✕</button>
    )

    const displayIndices = view === 'week' ? [0, 1, 2, 3, 4, 5, 6] : [selectedDay]

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--cb-bg)', fontFamily: "'Outfit', sans-serif" }}>
            <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet" />

            {/* Header */}
            <div style={{ background: 'var(--cb-bg-card)', borderBottom: '1px solid #E2E8F0', padding: '16px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--cb-bg-subtle)', padding: '4px', borderRadius: 10 }}>
                        <button onClick={() => setView('week')} style={{ padding: '6px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit', background: view === 'week' ? 'var(--cb-bg-card)' : 'transparent', color: view === 'week' ? '#6366F1' : 'var(--cb-text-muted)', boxShadow: view === 'week' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none' }}>Hafta</button>
                        <button onClick={() => setView('day')} style={{ padding: '6px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit', background: view === 'day' ? 'var(--cb-bg-card)' : 'transparent', color: view === 'day' ? '#6366F1' : 'var(--cb-text-muted)', boxShadow: view === 'day' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none' }}>Gün</button>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <button onClick={() => setWeekOffset(0)} style={{ background: 'none', border: '1px solid #E2E8F0', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 13, fontWeight: 500, fontFamily: 'inherit', color: 'var(--cb-text)' }}>Bugün</button>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <button onClick={() => setWeekOffset(w => w - 1)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--cb-text-muted)' }}>‹</button>
                            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--cb-text)', minWidth: 140, textAlign: 'center' }}>
                                {view === 'week' ? `${formatDate(weekDates[0].toISOString())} – ${formatDate(weekDates[6].toISOString())}` : formatDate(weekDates[selectedDay].toISOString())}
                            </span>
                            <button onClick={() => setWeekOffset(w => w + 1)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--cb-text-muted)' }}>›</button>
                        </div>
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <button onClick={() => { setAppointmentModalData(null); setShowAppointmentModal(true); }} style={{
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
                                const occupied = uiAppointments.some(a =>
                                    a.day === di &&
                                    aptStartMin(a) < cellMinutes(hour) &&
                                    aptStartMin(a) + a.durationMin > cellMinutes(hour)
                                )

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
                                            const isResizingThis = resizing === apt.id
                                            const displayDurationMin = isResizingThis ? Math.max(15, apt.durationMin + resizeDelta) : apt.durationMin
                                            const topOffset = (apt.minuteOffset / 60) * CELL_HEIGHT
                                            const blockHeight = (displayDurationMin / 60) * CELL_HEIGHT - 6
                                            const durationLabel = displayDurationMin >= 60
                                                ? `${Math.floor(displayDurationMin / 60)}s ${displayDurationMin % 60 ? `${displayDurationMin % 60}dk` : ''}`.trim()
                                                : `${displayDurationMin}dk`

                                            return (
                                                <div
                                                    key={apt.id}
                                                    draggable={!isResizingThis}
                                                    onDragStart={(e) => handleDragStart(e, apt)}
                                                    onDragEnd={handleDragEnd}
                                                    onClick={(e) => { e.stopPropagation(); if (!isDraggingThis && !isResizingThis) { setModal(apt); setEditMode(false) } }}
                                                    style={{
                                                        position: 'absolute',
                                                        top: 3 + topOffset, left: 3, right: 3,
                                                        height: blockHeight,
                                                        background: c.bg,
                                                        borderLeft: `3px solid ${c.border}`,
                                                        borderRadius: 6,
                                                        padding: '6px 8px 12px',
                                                        opacity: isDraggingThis ? 0.3 : (apt.status === 'cancelled' ? 0.5 : 1),
                                                        cursor: isDraggingThis ? 'grabbing' : (isResizingThis ? 'ns-resize' : 'grab'),
                                                        zIndex: isResizingThis ? 10 : 2,
                                                        boxSizing: 'border-box',
                                                        boxShadow: isResizingThis ? '0 4px 12px rgba(0,0,0,0.15)' : '0 1px 4px rgba(0,0,0,0.08)',
                                                        overflow: 'hidden',
                                                        transition: isResizingThis ? 'none' : 'all 0.2s',
                                                    }}
                                                >
                                                    <div style={{ fontSize: 12, fontWeight: 600, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                        {apt.patient}
                                                    </div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                                                        <div style={{ width: 6, height: 6, borderRadius: '50%', background: statusC.color, flexShrink: 0 }} />
                                                        <span style={{ fontSize: 10, color: statusC.color, fontWeight: 500 }}>
                                                            {statusC.label} · {durationLabel}
                                                        </span>
                                                    </div>

                                                    <div
                                                        onMouseDown={(e) => handleResizeStart(e, apt)}
                                                        onClick={e => e.stopPropagation()}
                                                        style={{
                                                            position: 'absolute', bottom: 0, left: 0, right: 0, height: 12,
                                                            cursor: 'ns-resize', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                            zIndex: 10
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
                                    {(() => {
                                        const startMin = modal.hour * 60 + modal.minuteOffset
                                        const endMin = startMin + modal.durationMin
                                        const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
                                        return `${DAYS[modal.day]}, ${fmt(startMin)} – ${fmt(endMin)}`
                                    })()}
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

            {showAppointmentModal && (
                <AppointmentModal 
                    onClose={() => { setShowAppointmentModal(false); setAppointmentModalData(null); }} 
                    initialDate={appointmentModalData?.date}
                    initialTime={appointmentModalData?.time}
                />
            )}
        </div>
    )
}

function formatDate(d: string) {
    return new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
}

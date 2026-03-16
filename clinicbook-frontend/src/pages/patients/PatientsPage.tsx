import { useState, useEffect, useMemo } from 'react'
import { usePatientStore } from '@/store'
import { Search, Plus, Filter, MoreVertical, Phone, Mail, Calendar, Trash2, Edit2, Loader2 } from 'lucide-react'

interface UIForm {
    name: string
    phone: string
    email: string
    notes: string
}

const iconBtnStyle: React.CSSProperties = {
    background: 'var(--cb-border)', border: '1px solid #CBD5E1', borderRadius: 8,
    width: 32, height: 32, cursor: 'pointer', display: 'flex',
    alignItems: 'center', justifyContent: 'center',
    fontSize: 16, color: '#475569', fontFamily: 'inherit', lineHeight: 1,
}

export default function PatientsPage() {
    const { patients, isLoading, fetchPatients, createPatient, updatePatient, deletePatient } = usePatientStore()
    const [search, setSearch] = useState('')
    const [modal, setModal] = useState<any | null>(null)
    const [addModal, setAddModal] = useState(false)
    const [newForm, setNewForm] = useState<UIForm>({ name: '', phone: '', email: '', notes: '' })
    const [editMode, setEditMode] = useState(false)
    const [editForm, setEditForm] = useState<UIForm>({ name: '', phone: '', email: '', notes: '' })
    const [sortBy, setSortBy] = useState<'name' | 'lastVisit' | 'appointmentCount'>('name')

    useEffect(() => {
        fetchPatients(search)
    }, [search])

    const processedPatients = useMemo(() => {
        return patients.map(p => ({
            ...p,
            name: `${p.firstName} ${p.lastName || ''}`.trim(),
            // Backend'den bu veriler gelmiyor ise default veya hesaplanmış değerler
            appointmentCount: p._count?.appointments || 0,
            lastVisit: p.appointments?.[0]?.startTime || null
        })).sort((a, b) => {
            if (sortBy === 'name') return a.name.localeCompare(b.name)
            if (sortBy === 'appointmentCount') return b.appointmentCount - a.appointmentCount
            if (sortBy === 'lastVisit') return (b.lastVisit || '').localeCompare(a.lastVisit || '')
            return 0
        })
    }, [patients, sortBy])

    const splitName = (fullName: string) => {
        const parts = fullName.trim().split(' ')
        const firstName = parts[0] || ''
        const lastName = parts.slice(1).join(' ') || ''
        return { firstName, lastName }
    }

    const handleAddPatient = async () => {
        if (!newForm.name.trim() || !newForm.phone.trim()) return
        const { firstName, lastName } = splitName(newForm.name)
        await createPatient({
            firstName,
            lastName,
            phone: newForm.phone,
            email: newForm.email || undefined,
            notes: newForm.notes || undefined
        })
        setAddModal(false)
        setNewForm({ name: '', phone: '', email: '', notes: '' })
    }

    const saveEdit = async () => {
        if (!modal) return
        const { firstName, lastName } = splitName(editForm.name)
        await updatePatient(modal.id, {
            firstName,
            lastName,
            phone: editForm.phone,
            email: editForm.email || undefined,
            notes: editForm.notes || undefined
        })
        setModal(null)
        setEditMode(false)
    }

    const handleDelete = async (id: string) => {
        if (window.confirm('Bu hastayı silmek istediğinize emin misiniz?')) {
            await deletePatient(id)
            setModal(null)
        }
    }

    const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

    const AVATAR_COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EC4899', '#0EA5E9', '#8B5CF6']
    const getAvatarColor = (id: any) => {
        const strId = String(id)
        let hash = 0
        for (let i = 0; i < strId.length; i++) hash = strId.charCodeAt(i) + ((hash << 5) - hash)
        return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
    }

    const formatDate = (d?: string) => d ? new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'

    const closeBtn = (onClick: () => void) => (
        <button onClick={onClick} style={iconBtnStyle}>✕</button>
    )

    const inputStyle: React.CSSProperties = {
        width: '100%', padding: '10px 14px', borderRadius: 8,
        border: '1px solid #E2E8F0', fontSize: 14, outline: 'none',
        boxSizing: 'border-box', fontFamily: 'inherit', color: 'var(--cb-text)',
    }

    return (
        <div style={{ padding: 32, fontFamily: "'Outfit', sans-serif", minHeight: '100vh', background: 'var(--cb-bg)' }}>
            <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet" />

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
                <div>
                    <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: 'var(--cb-text)' }}>Hastalar</h1>
                    <p style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--cb-text-muted)' }}>{processedPatients.length} kayıtlı hasta</p>
                </div>
                <button onClick={() => { setAddModal(true); setNewForm({ name: '', phone: '', email: '', notes: '' }) }} style={{
                    background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', color: 'var(--cb-bg-card)',
                    border: 'none', borderRadius: 10, padding: '10px 20px',
                    fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit'
                }}>
                    + Yeni Hasta
                </button>
            </div>

            {/* Toolbar */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
                <div style={{ flex: 1, position: 'relative' }}>
                    <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 16, color: 'var(--cb-text-faint)' }}>🔍</span>
                    <input
                        placeholder="İsim veya telefon ile ara..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        style={{ ...inputStyle, paddingLeft: 40 }}
                        onFocus={e => e.target.style.borderColor = '#6366F1'}
                        onBlur={e => e.target.style.borderColor = 'var(--cb-border)'}
                    />
                </div>
                <select
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value as typeof sortBy)}
                    style={{ ...inputStyle, width: 'auto', cursor: 'pointer', paddingRight: 32 }}
                >
                    <option value="name">Ada göre</option>
                    <option value="lastVisit">Son ziyarete göre</option>
                    <option value="appointmentCount">Randevu sayısına göre</option>
                </select>
            </div>

            {/* Patient Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
                {processedPatients.map(p => (
                    <div key={p.id}
                        onClick={() => { setModal(p); setEditMode(false) }}
                        style={{
                            background: 'var(--cb-bg-card)', borderRadius: 16, padding: 20,
                            border: '1px solid #E2E8F0', cursor: 'pointer',
                            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                            transition: 'transform 0.15s, box-shadow 0.15s',
                        }}
                        onMouseEnter={e => {
                            (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)'
                                ; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 24px rgba(0,0,0,0.08)'
                        }}
                        onMouseLeave={e => {
                            (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)'
                                ; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 1px 4px rgba(0,0,0,0.04)'
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                            <div style={{
                                width: 48, height: 48, borderRadius: '50%', flexShrink: 0,
                                background: getAvatarColor(p.id),
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: 16, fontWeight: 700, color: 'var(--cb-bg-card)'
                            }}>
                                {getInitials(p.name)}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--cb-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {p.name}
                                </div>
                                <div style={{ fontSize: 13, color: 'var(--cb-text-muted)', marginTop: 2 }}>{p.phone}</div>
                            </div>
                            <div style={{
                                background: '#EEF2FF', borderRadius: 20, padding: '4px 10px',
                                fontSize: 12, fontWeight: 600, color: '#6366F1', flexShrink: 0
                            }}>
                                {p.appointmentCount} randevu
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {p.email && (
                                <div style={{ fontSize: 12, color: 'var(--cb-text-faint)', display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <span>✉️</span> {p.email}
                                </div>
                            )}
                            {p.notes && (
                                <div style={{ fontSize: 12, color: 'var(--cb-text-faint)', display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    <span>📝</span> {p.notes}
                                </div>
                            )}
                            <div style={{ fontSize: 12, color: 'var(--cb-text-faint)', display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span>🕐</span> Son ziyaret: {formatDate(p.lastVisit)}
                            </div>
                        </div>
                    </div>
                ))}

                {!isLoading && processedPatients.length === 0 && (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px 0', color: 'var(--cb-text-faint)' }}>
                        <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
                        <p style={{ fontSize: 16, fontWeight: 500, margin: 0 }}>Hasta bulunamadı</p>
                        <p style={{ fontSize: 14, margin: '4px 0 0' }}>Arama kriterlerini değiştirin</p>
                    </div>
                )}

                {isLoading && (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px 0' }}>
                        <Loader2 className="animate-spin" style={{ margin: '0 auto', color: 'var(--cb-primary)' }} />
                    </div>
                )}
            </div>

            {/* Patient Detail Modal */}
            {modal && (
                <div style={{ position: 'fixed', inset: 0, background: 'var(--cb-overlay)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}
                    onClick={() => { setModal(null); setEditMode(false) }}>
                    <div style={{ background: 'var(--cb-bg-card)', borderRadius: 20, padding: 28, width: 420, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', maxHeight: '90vh', overflowY: 'auto' }}
                        onClick={e => e.stopPropagation()}>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                <div style={{
                                    width: 56, height: 56, borderRadius: '50%',
                                    background: getAvatarColor(modal.id),
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: 20, fontWeight: 700, color: 'var(--cb-bg-card)'
                                }}>
                                    {getInitials(modal.name)}
                                </div>
                                <div>
                                    <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--cb-text)' }}>{modal.name}</h3>
                                    <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--cb-text-muted)' }}>Hasta #{modal.id.slice(0, 8)}</p>
                                </div>
                            </div>
                            {closeBtn(() => { setModal(null); setEditMode(false) })}
                        </div>

                        {/* Info */}
                        {!editMode && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
                                {[
                                    { icon: '📞', label: 'Telefon', value: modal.phone },
                                    { icon: '✉️', label: 'E-posta', value: modal.email ?? '—' },
                                    { icon: '📝', label: 'Not', value: modal.notes ?? '—' },
                                    { icon: '📅', label: 'Son Ziyaret', value: formatDate(modal.lastVisit) },
                                    { icon: '🗓️', label: 'Kayıt Tarihi', value: formatDate(modal.createdAt) },
                                    { icon: '🔢', label: 'Toplam Randevu', value: `${modal.appointmentCount} randevu` },
                                ].map(item => (
                                    <div key={item.label} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                                        <span style={{ fontSize: 16, flexShrink: 0, marginTop: 1 }}>{item.icon}</span>
                                        <div>
                                            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--cb-text-faint)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{item.label}</div>
                                            <div style={{ fontSize: 14, color: 'var(--cb-text)', marginTop: 2 }}>{item.value}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Edit Form */}
                        {editMode && (
                            <div style={{ marginBottom: 24 }}>
                                {[
                                    { key: 'name', label: 'Ad Soyad', type: 'text' },
                                    { key: 'phone', label: 'Telefon', type: 'tel' },
                                    { key: 'email', label: 'E-posta', type: 'email' },
                                    { key: 'notes', label: 'Not', type: 'text' },
                                ].map(field => (
                                    <div key={field.key} style={{ marginBottom: 14 }}>
                                        <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>{field.label}</label>
                                        <input type={field.type}
                                            value={(editForm as any)[field.key]}
                                            onChange={e => setEditForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                                            style={inputStyle}
                                            onFocus={e => e.target.style.borderColor = '#6366F1'}
                                            onBlur={e => e.target.style.borderColor = 'var(--cb-border)'}
                                        />
                                    </div>
                                ))}
                                <div style={{ display: 'flex', gap: 8 }}>
                                    <button onClick={() => setEditMode(false)} style={{ flex: 1, padding: '10px', borderRadius: 10, border: '1px solid #E2E8F0', background: 'var(--cb-bg-card)', color: 'var(--cb-text-muted)', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit' }}>Vazgeç</button>
                                    <button onClick={saveEdit} style={{ flex: 2, padding: '10px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', color: 'var(--cb-bg-card)', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit' }}>Kaydet</button>
                                </div>
                            </div>
                        )}

                        {!editMode && (
                            <div style={{ display: 'flex', gap: 10 }}>
                                <button onClick={() => handleDelete(modal.id)} style={{ flex: 1, padding: '10px', borderRadius: 10, border: '1px solid #FEE2E2', background: '#FFF5F5', color: '#EF4444', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit' }}>Sil</button>
                                <button onClick={() => { setEditMode(true); setEditForm({ name: modal.name, phone: modal.phone, email: modal.email ?? '', notes: modal.notes ?? '' }) }} style={{ flex: 2, padding: '10px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', color: 'var(--cb-bg-card)', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit' }}>Düzenle</button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Add Patient Modal */}
            {addModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'var(--cb-overlay)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}
                    onClick={() => setAddModal(false)}>
                    <div style={{ background: 'var(--cb-bg-card)', borderRadius: 20, padding: 28, width: 400, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}
                        onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--cb-text)' }}>Yeni Hasta Ekle</h3>
                            {closeBtn(() => setAddModal(false))}
                        </div>
                        {[
                            { key: 'name', label: 'Ad Soyad *', placeholder: 'Ahmet Yılmaz', type: 'text' },
                            { key: 'phone', label: 'Telefon *', placeholder: '0532 000 0000', type: 'tel' },
                            { key: 'email', label: 'E-posta', placeholder: 'hasta@email.com', type: 'email' },
                            { key: 'notes', label: 'Not', placeholder: 'Tanı, şikayet...', type: 'text' },
                        ].map(field => (
                            <div key={field.key} style={{ marginBottom: 14 }}>
                                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>{field.label}</label>
                                <input type={field.type} placeholder={field.placeholder}
                                    value={(newForm as any)[field.key]}
                                    onChange={e => setNewForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                                    style={inputStyle}
                                    onFocus={e => e.target.style.borderColor = '#6366F1'}
                                    onBlur={e => e.target.style.borderColor = 'var(--cb-border)'}
                                />
                            </div>
                        ))}
                        <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                            <button onClick={() => setAddModal(false)} style={{ flex: 1, padding: '10px', borderRadius: 10, border: '1px solid #E2E8F0', background: 'var(--cb-bg-card)', color: 'var(--cb-text-muted)', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit' }}>İptal</button>
                            <button onClick={handleAddPatient} style={{ flex: 2, padding: '10px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', color: 'var(--cb-bg-card)', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit' }}>Hasta Ekle</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

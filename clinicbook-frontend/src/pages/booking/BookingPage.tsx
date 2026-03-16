import { useState } from 'react'
import { useParams } from 'react-router-dom'

const MOCK_CLINICIAN = {
  firstName: 'Ahmet',
  lastName: 'Kaya',
  profession: 'Fizyoterapist',
  address: 'Kadıköy, İstanbul',
  slug: 'ahmet-kaya',
  about: 'Sporcu rehabilitasyonu ve manuel terapi alanlarında uzman fizyoterapist. 10 yılı aşkın deneyim.',
}

const DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']

const MOCK_AVAILABILITY: Record<string, string[]> = {
  '2026-03-10': ['09:00', '10:00', '11:00', '14:00', '15:00'],
  '2026-03-11': ['09:00', '10:30', '13:00', '16:00'],
  '2026-03-12': ['11:00', '14:00', '15:30'],
  '2026-03-13': ['09:00', '10:00', '11:00', '14:00'],
  '2026-03-14': ['10:00', '11:00', '15:00', '16:00'],
  '2026-03-17': ['09:00', '10:00', '14:00'],
  '2026-03-18': ['09:00', '11:00', '13:00', '15:00'],
  '2026-03-19': ['10:00', '11:00', '14:00', '16:00'],
  '2026-03-20': ['09:00', '10:00', '11:00'],
  '2026-03-21': ['10:00', '14:00', '15:00'],
}

type Step = 1 | 2 | 3 | 4

export default function BookingPage() {
  const { slug: _slug } = useParams()
  const [step, setStep] = useState<Step>(1)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [weekOffset, setWeekOffset] = useState(0)
  const [form, setForm] = useState({ name: '', phone: '', email: '', notes: '' })

  const today = new Date()
  const startOfWeek = new Date(today)
  startOfWeek.setDate(today.getDate() - today.getDay() + 1 + weekOffset * 7)

  const weekDates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek)
    d.setDate(startOfWeek.getDate() + i)
    return d
  })

  const formatDateKey = (d: Date) => d.toISOString().slice(0, 10)
  const availableSlots = selectedDate ? (MOCK_AVAILABILITY[selectedDate] ?? []) : []

  const handleDateSelect = (dateKey: string) => {
    if (!MOCK_AVAILABILITY[dateKey]) return
    setSelectedDate(dateKey)
    setSelectedTime(null)
    setStep(2)
  }

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time)
    setStep(3)
  }

  const handleSubmit = () => {
    if (!form.name.trim() || !form.phone.trim()) return
    setStep(4)
  }

  const formatDisplayDate = (dateStr: string) =>
      new Date(dateStr).toLocaleDateString('tr-TR', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      })

  // BookingPage dışarıya açık bir sayfa — kendi CSS variable'larını inline olarak tanımlaması gerekiyor
  // çünkü AppLayout dışında render ediliyor (data-theme document.documentElement'ten geliyor, o çalışır)
  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '12px 16px', borderRadius: 10,
    border: '1px solid var(--cb-border)', fontSize: 14, outline: 'none',
    boxSizing: 'border-box', fontFamily: 'inherit',
    color: 'var(--cb-text)', background: 'var(--cb-bg-input)',
    transition: 'border-color 0.2s',
  }

  const card: React.CSSProperties = {
    background: 'var(--cb-bg-card)', borderRadius: 20, padding: 28,
    border: '1px solid var(--cb-border)', boxShadow: 'var(--cb-shadow-sm)',
  }

  return (
      <div style={{ minHeight: '100vh', background: 'var(--cb-bg)', fontFamily: "'Outfit', sans-serif", transition: 'background 0.2s' }}>
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet" />

        {/* Header */}
        <div style={{ background: 'var(--cb-bg-card)', borderBottom: '1px solid var(--cb-border)', padding: '16px 0' }}>
          <div style={{ maxWidth: 680, margin: '0 auto', padding: '0 24px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, var(--cb-primary), var(--cb-primary-end))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 16 }}>C</span>
            </div>
            <span style={{ fontWeight: 700, fontSize: 18, color: 'var(--cb-text)' }}>ClinicBook</span>
          </div>
        </div>

        <div style={{ maxWidth: 680, margin: '0 auto', padding: '32px 24px' }}>

          {/* Clinician Card */}
          <div style={{ ...card, marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'linear-gradient(135deg, var(--cb-primary), var(--cb-primary-end))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                {MOCK_CLINICIAN.firstName[0]}{MOCK_CLINICIAN.lastName[0]}
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: 'var(--cb-text)' }}>
                  {MOCK_CLINICIAN.firstName} {MOCK_CLINICIAN.lastName}
                </h1>
                <p style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--cb-primary)', fontWeight: 600 }}>{MOCK_CLINICIAN.profession}</p>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--cb-text-faint)' }}>📍 {MOCK_CLINICIAN.address}</p>
              </div>
            </div>
            {MOCK_CLINICIAN.about && (
                <p style={{ margin: '16px 0 0', fontSize: 14, color: 'var(--cb-text-muted)', lineHeight: 1.6, paddingTop: 16, borderTop: '1px solid var(--cb-border)' }}>
                  {MOCK_CLINICIAN.about}
                </p>
            )}
          </div>

          {/* Step Indicator */}
          {step < 4 && (
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 24 }}>
                {[{ n: 1, label: 'Tarih' }, { n: 2, label: 'Saat' }, { n: 3, label: 'Bilgiler' }].map((s, i) => (
                    <div key={s.n} style={{ display: 'flex', alignItems: 'center', flex: i < 2 ? 1 : 'none' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: '50%', display: 'flex',
                          alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700,
                          background: step >= s.n ? 'linear-gradient(135deg, var(--cb-primary), var(--cb-primary-end))' : 'var(--cb-border)',
                          color: step >= s.n ? '#fff' : 'var(--cb-text-faint)',
                          cursor: step > s.n ? 'pointer' : 'default', transition: 'all 0.2s',
                        }} onClick={() => step > s.n && setStep(s.n as Step)}>
                          {step > s.n ? '✓' : s.n}
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 600, color: step >= s.n ? 'var(--cb-text)' : 'var(--cb-text-faint)' }}>{s.label}</span>
                      </div>
                      {i < 2 && <div style={{ flex: 1, height: 2, background: step > s.n ? 'var(--cb-primary)' : 'var(--cb-border)', margin: '0 12px', transition: 'background 0.2s' }} />}
                    </div>
                ))}
              </div>
          )}

          {/* STEP 1 — Tarih Seçimi */}
          {step === 1 && (
              <div style={card}>
                <h2 style={{ margin: '0 0 20px', fontSize: 17, fontWeight: 700, color: 'var(--cb-text)' }}>Tarih Seçin</h2>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <button onClick={() => setWeekOffset(w => Math.max(0, w - 1))} disabled={weekOffset === 0} style={{
                    background: 'var(--cb-bg-hover)', border: 'none', borderRadius: 8, width: 36, height: 36,
                    cursor: weekOffset === 0 ? 'not-allowed' : 'pointer', fontSize: 18,
                    color: weekOffset === 0 ? 'var(--cb-border)' : 'var(--cb-text-muted)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: weekOffset === 0 ? 0.5 : 1,
                  }}>‹</button>
                  <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--cb-text)' }}>
                {weekDates[0].toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} –{' '}
                    {weekDates[6].toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}
              </span>
                  <button onClick={() => setWeekOffset(w => w + 1)} style={{
                    background: 'var(--cb-bg-hover)', border: 'none', borderRadius: 8, width: 36, height: 36,
                    cursor: 'pointer', fontSize: 18, color: 'var(--cb-text-muted)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>›</button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
                  {weekDates.map((date, i) => {
                    const key = formatDateKey(date)
                    const hasSlots = !!MOCK_AVAILABILITY[key]
                    const isSelected = selectedDate === key
                    const isPast = date < today && formatDateKey(date) !== formatDateKey(today)
                    return (
                        <div key={key} onClick={() => !isPast && handleDateSelect(key)} style={{
                          textAlign: 'center', padding: '12px 4px', borderRadius: 12,
                          cursor: hasSlots && !isPast ? 'pointer' : 'default',
                          background: isSelected
                              ? 'linear-gradient(135deg, var(--cb-primary), var(--cb-primary-end))'
                              : hasSlots && !isPast ? 'var(--cb-primary-bg)' : 'var(--cb-bg-subtle)',
                          border: `1px solid ${isSelected ? 'var(--cb-primary)' : hasSlots && !isPast ? 'var(--cb-border-focus)' : 'var(--cb-border)'}`,
                          opacity: isPast ? 0.4 : 1, transition: 'all 0.15s',
                        }}>
                          <div style={{ fontSize: 11, fontWeight: 600, color: isSelected ? 'rgba(255,255,255,0.8)' : 'var(--cb-text-faint)', textTransform: 'uppercase', marginBottom: 6 }}>
                            {DAYS[i]}
                          </div>
                          <div style={{ fontSize: 18, fontWeight: 700, color: isSelected ? '#fff' : isPast ? 'var(--cb-border)' : 'var(--cb-text)' }}>
                            {date.getDate()}
                          </div>
                          {hasSlots && !isPast && !isSelected && (
                              <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--cb-primary)', margin: '6px auto 0' }} />
                          )}
                          {isSelected && (
                              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.9)', marginTop: 4, fontWeight: 500 }}>Seçildi</div>
                          )}
                        </div>
                    )
                  })}
                </div>
                <p style={{ margin: '16px 0 0', fontSize: 12, color: 'var(--cb-text-faint)', textAlign: 'center' }}>• Müsait günleri göstermektedir</p>
              </div>
          )}

          {/* STEP 2 — Saat Seçimi */}
          {step === 2 && selectedDate && (
              <div style={card}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                  <button onClick={() => setStep(1)} style={{ background: 'var(--cb-bg-hover)', border: 'none', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', fontSize: 18, color: 'var(--cb-text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>‹</button>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: 'var(--cb-text)' }}>Saat Seçin</h2>
                    <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--cb-text-muted)', textTransform: 'capitalize' }}>{formatDisplayDate(selectedDate)}</p>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                  {availableSlots.map(time => (
                      <button key={time} onClick={() => handleTimeSelect(time)} style={{
                        padding: '14px 8px', borderRadius: 12,
                        border: `1px solid ${selectedTime === time ? 'var(--cb-primary)' : 'var(--cb-border)'}`,
                        background: selectedTime === time
                            ? 'linear-gradient(135deg, var(--cb-primary), var(--cb-primary-end))'
                            : 'var(--cb-bg-card)',
                        color: selectedTime === time ? '#fff' : 'var(--cb-text)',
                        cursor: 'pointer', fontSize: 15, fontWeight: 700, fontFamily: 'inherit', transition: 'all 0.15s',
                      }}>
                        {time}
                      </button>
                  ))}
                </div>
              </div>
          )}

          {/* STEP 3 — Hasta Bilgileri */}
          {step === 3 && (
              <div style={card}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                  <button onClick={() => setStep(2)} style={{ background: 'var(--cb-bg-hover)', border: 'none', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', fontSize: 18, color: 'var(--cb-text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>‹</button>
                  <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: 'var(--cb-text)' }}>Bilgilerinizi Girin</h2>
                </div>

                {/* Seçim Özeti */}
                <div style={{ background: 'var(--cb-primary-bg)', borderRadius: 12, padding: '14px 18px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12, border: '1px solid var(--cb-border-focus)' }}>
                  <span style={{ fontSize: 20 }}>📅</span>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--cb-primary)', textTransform: 'capitalize' }}>
                      {selectedDate && formatDisplayDate(selectedDate)}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--cb-primary)', fontWeight: 600, opacity: 0.8 }}>Saat: {selectedTime}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {[
                    { key: 'name',  label: 'Ad Soyad *',      placeholder: 'Ahmet Yılmaz',        type: 'text'  },
                    { key: 'phone', label: 'Telefon *',        placeholder: '0532 000 0000',        type: 'tel'   },
                    { key: 'email', label: 'E-posta',          placeholder: 'email@örnek.com',      type: 'email' },
                    { key: 'notes', label: 'Not (opsiyonel)',  placeholder: 'Şikayetiniz veya notunuz...', type: 'text' },
                  ].map(field => (
                      <div key={field.key}>
                        <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--cb-text-muted)', marginBottom: 6 }}>{field.label}</label>
                        <input type={field.type} placeholder={field.placeholder}
                               value={form[field.key as keyof typeof form]}
                               onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                               style={inputStyle}
                               onFocus={e => e.target.style.borderColor = 'var(--cb-border-focus)'}
                               onBlur={e => e.target.style.borderColor = 'var(--cb-border)'}
                        />
                      </div>
                  ))}
                </div>

                <p style={{ margin: '20px 0', fontSize: 12, color: 'var(--cb-text-faint)', lineHeight: 1.6 }}>
                  Randevu oluşturarak kişisel verilerinizin KVKK kapsamında işlenmesini kabul etmiş olursunuz.
                </p>

                <button onClick={handleSubmit} disabled={!form.name.trim() || !form.phone.trim()} style={{
                  width: '100%', padding: '14px', borderRadius: 12, border: 'none',
                  background: form.name.trim() && form.phone.trim()
                      ? 'linear-gradient(135deg, var(--cb-primary), var(--cb-primary-end))'
                      : 'var(--cb-border)',
                  color: form.name.trim() && form.phone.trim() ? '#fff' : 'var(--cb-text-faint)',
                  cursor: form.name.trim() && form.phone.trim() ? 'pointer' : 'not-allowed',
                  fontSize: 15, fontWeight: 700, fontFamily: 'inherit', transition: 'all 0.2s',
                }}>
                  Randevuyu Onayla
                </button>
              </div>
          )}

          {/* STEP 4 — Onay */}
          {step === 4 && (
              <div style={{ ...card, textAlign: 'center', padding: 40 }}>
                <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'linear-gradient(135deg, var(--cb-primary), var(--cb-primary-end))', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', fontSize: 36 }}>
                  ✅
                </div>
                <h2 style={{ margin: '0 0 12px', fontSize: 22, fontWeight: 700, color: 'var(--cb-text)' }}>Randevunuz Alındı!</h2>
                <p style={{ margin: '0 0 24px', fontSize: 15, color: 'var(--cb-text-muted)', lineHeight: 1.6 }}>
                  Onay bilgileri <strong>{form.email || form.phone}</strong> adresinize gönderildi.
                </p>

                <div style={{ background: 'var(--cb-bg-subtle)', borderRadius: 16, padding: 24, marginBottom: 28, textAlign: 'left', border: '1px solid var(--cb-border)' }}>
                  {[
                    { icon: '👨‍⚕️', label: 'Uzman',   value: `${MOCK_CLINICIAN.firstName} ${MOCK_CLINICIAN.lastName}` },
                    { icon: '📅',    label: 'Tarih',   value: selectedDate ? formatDisplayDate(selectedDate) : '' },
                    { icon: '🕐',    label: 'Saat',    value: selectedTime ?? '' },
                    { icon: '👤',    label: 'Hasta',   value: form.name },
                    { icon: '📞',    label: 'Telefon', value: form.phone },
                  ].map(item => (
                      <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--cb-border)' }}>
                        <span style={{ fontSize: 18, flexShrink: 0 }}>{item.icon}</span>
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--cb-text-faint)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{item.label}</div>
                          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--cb-text)', marginTop: 2, textTransform: 'capitalize' }}>{item.value}</div>
                        </div>
                      </div>
                  ))}
                </div>

                <button onClick={() => { setStep(1); setSelectedDate(null); setSelectedTime(null); setForm({ name: '', phone: '', email: '', notes: '' }) }}
                        style={{ padding: '12px 32px', borderRadius: 10, border: '1px solid var(--cb-border)', background: 'var(--cb-bg-card)', color: 'var(--cb-primary)', cursor: 'pointer', fontSize: 14, fontWeight: 600, fontFamily: 'inherit' }}>
                  Yeni Randevu Al
                </button>
              </div>
          )}
        </div>
      </div>
  )
}
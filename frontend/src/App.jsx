import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { Activity, UserCheck, Stethoscope, LineChart as ChartIcon } from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'

export default function App() {
  const [activeTab, setActiveTab] = useState('screening')

  // Multimodal prediction state
  const [imageFile, setImageFile] = useState(null)
  const [audioFile, setAudioFile] = useState(null)
  const [patientId, setPatientId] = useState('')
  const [loadingPredict, setLoadingPredict] = useState(false)
  const [prediction, setPrediction] = useState(null)
  const [predictError, setPredictError] = useState('')

  // Auth & patient portal state
  const [authMode, setAuthMode] = useState('login')
  const [role, setRole] = useState('patient')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [age, setAge] = useState('')
  const [gender, setGender] = useState('Male')
  const [password, setPassword] = useState('')
  const [authMsg, setAuthMsg] = useState('')
  const [authError, setAuthError] = useState('')
  const [currentUser, setCurrentUser] = useState(null)

  // Clinical records & history
  const [patients, setPatients] = useState([])
  const [tests, setTests] = useState([])

  const fetchPatients = async () => {
    try {
      const res = await axios.get('/api/patients')
      setPatients(Array.isArray(res.data) ? res.data : [])
    } catch {
      setPatients([])
    }
  }

  const fetchTests = async (pid) => {
    if (!pid) return
    try {
      const res = await axios.get(`/api/tests/${encodeURIComponent(pid)}`)
      setTests(Array.isArray(res.data) ? res.data : [])
    } catch {
      setTests([])
    }
  }

  useEffect(() => {
    fetchPatients()
  }, [])

  const handlePredict = async (e) => {
    e.preventDefault()
    setPredictError('')
    setPrediction(null)

    if (!imageFile || !audioFile) {
      setPredictError('Please select both a handwriting image and a voice audio file.')
      return
    }

    const formData = new FormData()
    formData.append('image', imageFile)
    formData.append('audio', audioFile)
    if (patientId.trim()) {
      formData.append('patient_id', patientId.trim())
    }

    setLoadingPredict(true)
    try {
      const res = await axios.post('/predict', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setPrediction(res.data)
      if (patientId.trim()) {
        fetchTests(patientId.trim())
      }
    } catch (err) {
      setPredictError(err.response?.data?.detail || 'Prediction request failed.')
    } finally {
      setLoadingPredict(false)
    }
  }

  const handleAuth = async (e) => {
    e.preventDefault()
    setAuthError('')
    setAuthMsg('')

    try {
      if (authMode === 'register') {
        const res = await axios.post('/api/register', {
          name,
          email,
          age: Number(age),
          gender,
          password,
        })
        setAuthMsg(res.data.message || 'Registered successfully.')
        setPatientId(res.data.patient_id || email)
        fetchPatients()
      } else {
        const res = await axios.post('/api/login', {
          email,
          password,
          role,
        })
        setCurrentUser(res.data)
        setAuthMsg(`Signed in as ${res.data.name} (${res.data.role})`)
        if (res.data.role === 'patient') {
          setPatientId(res.data.id)
          fetchTests(res.data.id)
        } else {
          fetchPatients()
        }
      }
    } catch (err) {
      setAuthError(err.response?.data?.detail || 'Authentication failed.')
    }
  }

  const chartData = prediction
    ? [
        { modality: 'Voice', score: Number(prediction.voice_score ?? 0) },
        { modality: 'Handwriting', score: Number(prediction.handwriting_score ?? 0) },
        { modality: 'Fused', score: Number(prediction.confidence ?? 0) },
      ]
    : []

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <Activity size={28} color="#38bdf8" />
          <div>
            <h1>Multimodal Parkinson&apos;s Detection</h1>
            <p>Voice Biomarkers + Handwriting CNN + Weighted Fusion</p>
          </div>
        </div>

        <nav className="nav-tabs">
          <button
            className={`tab-btn ${activeTab === 'screening' ? 'active' : ''}`}
            onClick={() => setActiveTab('screening')}
          >
            <Activity size={16} /> Screening
          </button>
          <button
            className={`tab-btn ${activeTab === 'portal' ? 'active' : ''}`}
            onClick={() => setActiveTab('portal')}
          >
            <UserCheck size={16} /> Patient / Doctor Portal
          </button>
          <button
            className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('history')
              fetchPatients()
              if (patientId) fetchTests(patientId)
            }}
          >
            <ChartIcon size={16} /> Records &amp; History
          </button>
        </nav>
      </header>

      {activeTab === 'screening' && (
        <div className="grid-2">
          <section className="card">
            <h2><Stethoscope size={18} /> Multimodal Screening Input</h2>
            <form onSubmit={handlePredict}>
              <div className="field">
                <label>Patient ID / Email (Optional for saving history)</label>
                <input
                  type="text"
                  placeholder="e.g. patient@example.com"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                />
              </div>

              <div className="field">
                <label>Handwriting Drawing Image (Spiral / Wave)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                />
              </div>

              <div className="field">
                <label>Voice Sample (.wav)</label>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                />
              </div>

              <button className="primary-btn" type="submit" disabled={loadingPredict}>
                {loadingPredict ? 'Analyzing Multimodal Inputs...' : 'Run Fusion Prediction'}
              </button>
            </form>

            {predictError && <div className="msg-error">{predictError}</div>}

            {prediction && (
              <div className="result-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>Screening Result</strong>
                  <span className={prediction.result === 'Parkinson' ? 'badge-risk' : 'badge-healthy'}>
                    {prediction.result}
                  </span>
                </div>
                <p style={{ marginTop: 10, fontSize: '0.92rem' }}>
                  Confidence: <strong>{prediction.confidence}</strong> | Voice Score:{' '}
                  <strong>{prediction.voice_score}</strong> | Handwriting Score:{' '}
                  <strong>{prediction.handwriting_score}</strong>
                </p>
              </div>
            )}
          </section>

          <section className="card">
            <h2><ChartIcon size={18} /> Modality Score Breakdown</h2>
            {chartData.length > 0 ? (
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                    <XAxis dataKey="modality" stroke="#94a3b8" />
                    <YAxis domain={[0, 1]} stroke="#94a3b8" />
                    <Tooltip />
                    <Bar dataKey="score" fill="#38bdf8" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
                Submit a handwriting image and voice sample to visualize modality scores.
              </p>
            )}
          </section>
        </div>
      )}

      {activeTab === 'portal' && (
        <div className="grid-2">
          <section className="card">
            <h2>{authMode === 'login' ? 'Sign In' : 'Register Patient'}</h2>
            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              <button
                type="button"
                className={`tab-btn ${authMode === 'login' ? 'active' : ''}`}
                onClick={() => setAuthMode('login')}
              >
                Login
              </button>
              <button
                type="button"
                className={`tab-btn ${authMode === 'register' ? 'active' : ''}`}
                onClick={() => setAuthMode('register')}
              >
                Register
              </button>
            </div>

            <form onSubmit={handleAuth}>
              {authMode === 'register' && (
                <>
                  <div className="field">
                    <label>Full Name</label>
                    <input type="text" required value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div className="field">
                    <label>Age</label>
                    <input type="number" required min="1" value={age} onChange={(e) => setAge(e.target.value)} />
                  </div>
                  <div className="field">
                    <label>Gender</label>
                    <select value={gender} onChange={(e) => setGender(e.target.value)}>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </>
              )}

              {authMode === 'login' && (
                <div className="field">
                  <label>Role</label>
                  <select value={role} onChange={(e) => setRole(e.target.value)}>
                    <option value="patient">Patient</option>
                    <option value="doctor">Doctor</option>
                  </select>
                </div>
              )}

              <div className="field">
                <label>Email</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>

              <div className="field">
                <label>Password (8+ chars, 1 uppercase, 1 special char for registration)</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button className="primary-btn" type="submit">
                {authMode === 'login' ? 'Login' : 'Create Patient Account'}
              </button>
            </form>

            {authError && <div className="msg-error">{authError}</div>}
            {authMsg && <div className="msg-ok">{authMsg}</div>}
          </section>

          <section className="card">
            <h2>Active Session</h2>
            {currentUser ? (
              <div className="result-box">
                <p><strong>Name:</strong> {currentUser.name}</p>
                <p style={{ marginTop: 6 }}><strong>Role:</strong> {currentUser.role}</p>
                <p style={{ marginTop: 6 }}><strong>ID:</strong> {currentUser.id}</p>
              </div>
            ) : (
              <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
                Not logged in yet. You can also test API endpoints directly in FastAPI Swagger UI at{' '}
                <code>http://127.0.0.1:8000/docs</code>.
              </p>
            )}
          </section>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="grid-2">
          <section className="card">
            <h2>Registered Patients</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Age</th>
                    <th>Gender</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.length > 0 ? (
                    patients.map((p, idx) => (
                      <tr
                        key={p.id || idx}
                        style={{ cursor: 'pointer' }}
                        onClick={() => {
                          setPatientId(p.id || p.email)
                          fetchTests(p.id || p.email)
                        }}
                      >
                        <td>{p.name}</td>
                        <td>{p.email}</td>
                        <td>{p.age}</td>
                        <td>{p.gender}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" style={{ color: '#94a3b8' }}>No patient records loaded.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <h2>Screening History ({patientId || 'Select a Patient'})</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Result</th>
                    <th>Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {tests.length > 0 ? (
                    tests.map((t, idx) => (
                      <tr key={idx}>
                        <td>{t.date}</td>
                        <td>{t.result}</td>
                        <td>{t.confidence}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="3" style={{ color: '#94a3b8' }}>No test entries for this patient.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

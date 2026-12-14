
import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  Award,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCircle2,
  Plus,
  Target,
  Trash2,
  TrendingUp,
  GraduationCap,
  Lightbulb,
  RotateCcw,
  X,
} from 'lucide-react'

const STORAGE_KEY = 'campusloop-what-if-data'
const TODAY = new Date().toISOString().slice(0, 10)

const initialData = {
  studyPlans: [],
  careerGoals: [],
  subjects: [],
  attendanceRecords: [],
  gradingProfiles: [{ id: 'default-100', name: 'Percentage (100 point)', mode: 'marks', maxMarks: 100, passPercent: 40, requiredAttendance: 75, grades: [{ min: 90, label: 'O', point: 10 }, { min: 80, label: 'A+', point: 9 }, { min: 70, label: 'A', point: 8 }, { min: 60, label: 'B+', point: 7 }, { min: 50, label: 'B', point: 6 }, { min: 40, label: 'C', point: 5 }, { min: 0, label: 'F', point: 0 }] }],
  collegeSettings: {},
}

const normalizeData = (data) => ({ ...initialData, ...data, studyPlans: data.studyPlans || [], careerGoals: data.careerGoals || [], subjects: data.subjects || [], attendanceRecords: data.attendanceRecords || [], gradingProfiles: data.gradingProfiles?.length ? data.gradingProfiles : initialData.gradingProfiles })
const attendancePercent = (subject) => Number(subject.totalClasses) > 0 ? Number(subject.attendedClasses || 0) / Number(subject.totalClasses) * 100 : 0
const getSubjectResult = (subject, profile) => {
  const obtained = Number(subject.obtainedMarks || 0)
  const maximum = Number(subject.maxMarks || profile?.maxMarks || 100)
  const percent = maximum > 0 ? obtained / maximum * 100 : 0
  const grade = [...(profile?.grades || [])].sort((a, b) => b.min - a.min).find((item) => percent >= Number(item.min))
  return { obtained, maximum, percent, grade, passed: obtained >= Number(subject.passMarks ?? maximum * (Number(profile?.passPercent ?? 40) / 100)) }
}
const getWeightedGpa = (subjects, profile) => {
  const rows = subjects.map((subject) => ({ subject, result: getSubjectResult(subject, profile) })).filter(({ subject }) => Number(subject.credits) > 0)
  const credits = rows.reduce((sum, row) => sum + Number(row.subject.credits), 0)
  return { credits, value: credits ? rows.reduce((sum, row) => sum + Number(row.subject.credits) * Number(row.subject.gradePoint ?? row.result.grade?.point ?? 0), 0) / credits : null }
}

const createId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

const loadSavedData = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? normalizeData(JSON.parse(saved)) : initialData
  } catch {
    return initialData
  }
}

function NumberInput({ label, value, onChange, min = 0, max, suffix }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-600">
        {label}
      </span>
      <div className="relative">
        <input
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
        />
        {suffix && (
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-400">
            {suffix}
          </span>
        )}
      </div>
    </label>
  )
}

function ProgressBar({ value, color = 'bg-indigo-600' }) {
  const safeValue = Math.min(100, Math.max(0, Number(value) || 0))

  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${safeValue}%` }}
      />
    </div>
  )
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white px-6 py-10 text-center">
      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
        <Icon size={26} />
      </div>
      <h3 className="font-bold text-slate-800">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
        {description}
      </p>
    </div>
  )
}

export default function WhatIfSimulator() {
  const [activeTab, setActiveTab] = useState('study')

  // Attendance simulator
  const [attended, setAttended] = useState('35')
  const [conducted, setConducted] = useState('45')
  const [futureAttend, setFutureAttend] = useState('10')
  const [futureMiss, setFutureMiss] = useState('0')
  const [attendanceTarget, setAttendanceTarget] = useState('85')

  // Grade simulator
  const [internalMarks, setInternalMarks] = useState('32')
  const [examMarks, setExamMarks] = useState('45')
  const [gradeTarget, setGradeTarget] = useState('80')

  // Saved plans
  const [savedData, setSavedData] = useState(loadSavedData)

  // New study plan form
  const [showStudyForm, setShowStudyForm] = useState(false)
  const [studyForm, setStudyForm] = useState({
    title: '',
    subject: '',
    goal: '',
    hoursPerDay: '2',
    daysPerWeek: '5',
    startDate: '',
    endDate: '',
  })

  // New career goal form
  const [showCareerForm, setShowCareerForm] = useState(false)
  const [careerForm, setCareerForm] = useState({
    role: '',
    targetDate: '',
    description: '',
    skills: '',
  })

  const [taskDrafts, setTaskDrafts] = useState({})
  const [skillDrafts, setSkillDrafts] = useState({})
  const [subjectForm, setSubjectForm] = useState({ name: '', code: '', semester: '1', credits: '3', maxMarks: '100', obtainedMarks: '', totalClasses: '0', attendedClasses: '0', requiredAttendance: '75' })
  const [recordForm, setRecordForm] = useState({ subjectId: '', date: TODAY, status: 'present', remarks: '' })
  const [profileForm, setProfileForm] = useState({ name: '', maxMarks: '100', passPercent: '40', requiredAttendance: '75' })
  const [collegeForm, setCollegeForm] = useState(() => ({ college: '', university: '', course: '', branch: '', semester: '1', internalMax: '40', externalMax: '60', ...loadSavedData().collegeSettings }))

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedData))
    } catch (error) {
      console.error('Unable to save CampusLoop plans:', error)
    }
  }, [savedData])

  const updateSavedData = (key, value) => {
    setSavedData((previous) => ({
      ...previous,
      [key]: value,
    }))
  }

  const selectedProfile = savedData.gradingProfiles.find((profile) => profile.id === (savedData.activeProfileId || savedData.gradingProfiles[0]?.id)) || savedData.gradingProfiles[0]
  const subjectResults = savedData.subjects.map((subject) => ({ subject, result: getSubjectResult(subject, selectedProfile) }))
  const totalObtained = subjectResults.reduce((sum, row) => sum + row.result.obtained, 0)
  const totalMaximum = subjectResults.reduce((sum, row) => sum + row.result.maximum, 0)
  const overallMarksPercent = totalMaximum ? totalObtained / totalMaximum * 100 : null
  const totalAttended = savedData.subjects.reduce((sum, subject) => sum + Number(subject.attendedClasses || 0), 0)
  const totalConducted = savedData.subjects.reduce((sum, subject) => sum + Number(subject.totalClasses || 0), 0)
  const overallAttendance = totalConducted ? totalAttended / totalConducted * 100 : null
  const currentSemesterSubjects = savedData.subjects.filter((subject) => String(subject.semester) === String(collegeForm.semester || '1'))
  const currentSgpa = getWeightedGpa(currentSemesterSubjects, selectedProfile)
  const cumulativeGpa = getWeightedGpa(savedData.subjects, selectedProfile)

  const addSubject = (event) => {
    event.preventDefault()
    if (!subjectForm.name.trim()) return
    const row = { ...subjectForm, id: createId(), name: subjectForm.name.trim(), maxMarks: Number(subjectForm.maxMarks), obtainedMarks: Number(subjectForm.obtainedMarks || 0), credits: Number(subjectForm.credits || 0), totalClasses: Number(subjectForm.totalClasses || 0), attendedClasses: Number(subjectForm.attendedClasses || 0), semester: subjectForm.semester || '1', requiredAttendance: Number(subjectForm.requiredAttendance || selectedProfile.requiredAttendance || 75), passMarks: undefined }
    if (row.maxMarks <= 0 || row.obtainedMarks < 0 || row.obtainedMarks > row.maxMarks || row.attendedClasses > row.totalClasses) return
    updateSavedData('subjects', [...savedData.subjects, row])
    setSubjectForm({ ...subjectForm, name: '', code: '', obtainedMarks: '' })
  }

  const updateSubject = (id, changes) => updateSavedData('subjects', savedData.subjects.map((subject) => subject.id === id ? { ...subject, ...changes } : subject))
  const deleteSubject = (id) => {
    updateSavedData('subjects', savedData.subjects.filter((subject) => subject.id !== id))
    updateSavedData('attendanceRecords', savedData.attendanceRecords.filter((record) => record.subjectId !== id))
  }

  const saveProfile = (event) => {
    event.preventDefault()
    const name = profileForm.name.trim()
    const maxMarks = Number(profileForm.maxMarks)
    const passPercent = Number(profileForm.passPercent)
    const requiredAttendance = Number(profileForm.requiredAttendance)
    if (!name || maxMarks <= 0 || passPercent < 0 || passPercent > 100 || requiredAttendance < 0 || requiredAttendance > 100) return
    const profile = { ...initialData.gradingProfiles[0], id: createId(), name, maxMarks, passPercent, requiredAttendance, grades: initialData.gradingProfiles[0].grades }
    updateSavedData('gradingProfiles', [...savedData.gradingProfiles, profile])
    updateSavedData('activeProfileId', profile.id)
    setProfileForm({ name: '', maxMarks: '100', passPercent: '40', requiredAttendance: '75' })
  }

  const saveCollegeSettings = (event) => {
    event.preventDefault()
    updateSavedData('collegeSettings', collegeForm)
  }

  const addAttendanceRecord = (event) => {
    event.preventDefault()
    if (!recordForm.subjectId || !recordForm.date) return
    const duplicate = savedData.attendanceRecords.some((record) => record.subjectId === recordForm.subjectId && record.date === recordForm.date)
    if (duplicate) return
    const record = { ...recordForm, id: createId() }
    const records = [...savedData.attendanceRecords, record]
    updateSavedData('attendanceRecords', records)
    const subject = savedData.subjects.find((item) => item.id === recordForm.subjectId)
    if (subject) {
      const matching = records.filter((item) => item.subjectId === subject.id)
      updateSubject(subject.id, { totalClasses: matching.length, attendedClasses: matching.filter((item) => item.status === 'present').length })
    }
  }

  const exportCsv = (name, rows) => {
    const quote = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
    const csv = rows.map((row) => row.map(quote).join(',')).join('\r\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    link.download = name
    link.click()
    URL.revokeObjectURL(link.href)
  }

  // Attendance calculations
  const attendanceResult = useMemo(() => {
    const a = Math.max(0, Number(attended) || 0)
    const c = Math.max(0, Number(conducted) || 0)
    const attendNext = Math.max(0, Number(futureAttend) || 0)
    const missNext = Math.max(0, Number(futureMiss) || 0)
    const target = Math.min(100, Math.max(0, Number(attendanceTarget) || 0))

    if (c < a) return null

    const totalClasses = c + attendNext + missNext
    const totalAttended = a + attendNext
    const current = c > 0 ? (a / c) * 100 : 0
    const projected =
      totalClasses > 0 ? (totalAttended / totalClasses) * 100 : 0

    let requiredClasses = 0

    if (current < target && target < 100) {
      requiredClasses = Math.max(
        0,
        Math.ceil((target * c - 100 * a) / (100 - target))
      )
    }

    return {
      current,
      projected,
      requiredClasses,
      target,
      isOnTrack: projected >= target,
    }
  }, [
    attended,
    conducted,
    futureAttend,
    futureMiss,
    attendanceTarget,
  ])

  // Grade calculations
  const gradeResult = useMemo(() => {
    const internalMax = Number(savedData.collegeSettings?.internalMax) || 40
    const examMax = Number(savedData.collegeSettings?.externalMax) || 60
    const internal = Math.min(internalMax, Math.max(0, Number(internalMarks) || 0))
    const exam = Math.min(examMax, Math.max(0, Number(examMarks) || 0))
    const totalMax = internalMax + examMax
    const target = Math.min(totalMax, Math.max(0, Number(gradeTarget) || 0))
    const total = internal + exam
    const requiredExam = target - internal

    return {
      total,
      totalMax,
      examMax,
      target,
      requiredExam,
      possible: requiredExam <= examMax,
      achieved: total >= target,
    }
  }, [internalMarks, examMarks, gradeTarget, savedData.collegeSettings])

  // Study planner calculations
  const totalStudyHours = (plan) => {
    const hours = Math.max(0, Number(plan.hoursPerDay) || 0)
    const days = Math.max(0, Number(plan.daysPerWeek) || 0)
    return hours * days
  }

  const getStudyProgress = (plan) => {
    if (!plan.tasks?.length) return 0
    const completed = plan.tasks.filter((task) => task.done).length
    return Math.round((completed / plan.tasks.length) * 100)
  }

  const addStudyPlan = (e) => {
    e.preventDefault()

    if (!studyForm.title.trim() || !studyForm.subject.trim()) return

    const newPlan = {
      id: createId(),
      ...studyForm,
      tasks: [],
      createdAt: new Date().toISOString(),
    }

    updateSavedData('studyPlans', [
      newPlan,
      ...savedData.studyPlans,
    ])

    setStudyForm({
      title: '',
      subject: '',
      goal: '',
      hoursPerDay: '2',
      daysPerWeek: '5',
      startDate: '',
      endDate: '',
    })
    setShowStudyForm(false)
  }

  const deleteStudyPlan = (id) => {
    updateSavedData(
      'studyPlans',
      savedData.studyPlans.filter((plan) => plan.id !== id)
    )
  }

  const addStudyTask = (planId) => {
    const title = (taskDrafts[planId] || '').trim()
    if (!title) return

    updateSavedData(
      'studyPlans',
      savedData.studyPlans.map((plan) =>
        plan.id === planId
          ? {
              ...plan,
              tasks: [
                ...(plan.tasks || []),
                { id: createId(), title, done: false },
              ],
            }
          : plan
      )
    )

    setTaskDrafts((previous) => ({
      ...previous,
      [planId]: '',
    }))
  }

  const toggleStudyTask = (planId, taskId) => {
    updateSavedData(
      'studyPlans',
      savedData.studyPlans.map((plan) =>
        plan.id === planId
          ? {
              ...plan,
              tasks: plan.tasks.map((task) =>
                task.id === taskId
                  ? { ...task, done: !task.done }
                  : task
              ),
            }
          : plan
      )
    )
  }

  const deleteStudyTask = (planId, taskId) => {
    updateSavedData(
      'studyPlans',
      savedData.studyPlans.map((plan) =>
        plan.id === planId
          ? {
              ...plan,
              tasks: plan.tasks.filter((task) => task.id !== taskId),
            }
          : plan
      )
    )
  }

  // Career readiness calculations
  const getCareerProgress = (goal) => {
    if (!goal.skills?.length) return 0
    const completed = goal.skills.filter((skill) => skill.done).length
    return Math.round((completed / goal.skills.length) * 100)
  }

  const addCareerGoal = (e) => {
    e.preventDefault()

    if (!careerForm.role.trim()) return

    const skills = careerForm.skills
      .split(',')
      .map((skill) => skill.trim())
      .filter(Boolean)
      .map((name) => ({
        id: createId(),
        name,
        done: false,
      }))

    const newGoal = {
      id: createId(),
      role: careerForm.role.trim(),
      targetDate: careerForm.targetDate,
      description: careerForm.description.trim(),
      skills,
      createdAt: new Date().toISOString(),
    }

    updateSavedData('careerGoals', [
      newGoal,
      ...savedData.careerGoals,
    ])

    setCareerForm({
      role: '',
      targetDate: '',
      description: '',
      skills: '',
    })
    setShowCareerForm(false)
  }

  const deleteCareerGoal = (id) => {
    updateSavedData(
      'careerGoals',
      savedData.careerGoals.filter((goal) => goal.id !== id)
    )
  }

  const toggleCareerSkill = (goalId, skillId) => {
    updateSavedData(
      'careerGoals',
      savedData.careerGoals.map((goal) =>
        goal.id === goalId
          ? {
              ...goal,
              skills: goal.skills.map((skill) =>
                skill.id === skillId
                  ? { ...skill, done: !skill.done }
                  : skill
              ),
            }
          : goal
      )
    )
  }

  const addCareerSkill = (goalId) => {
    const name = (skillDrafts[goalId] || '').trim()
    if (!name) return

    updateSavedData(
      'careerGoals',
      savedData.careerGoals.map((goal) =>
        goal.id === goalId
          ? {
              ...goal,
              skills: [
                ...goal.skills,
                { id: createId(), name, done: false },
              ],
            }
          : goal
      )
    )

    setSkillDrafts((previous) => ({
      ...previous,
      [goalId]: '',
    }))
  }

  const deleteCareerSkill = (goalId, skillId) => {
    updateSavedData(
      'careerGoals',
      savedData.careerGoals.map((goal) =>
        goal.id === goalId
          ? {
              ...goal,
              skills: goal.skills.filter((skill) => skill.id !== skillId),
            }
          : goal
      )
    )
  }

  const resetSimulators = () => {
    setAttended('35')
    setConducted('45')
    setFutureAttend('10')
    setFutureMiss('0')
    setAttendanceTarget('85')
    setInternalMarks('32')
    setExamMarks('45')
    setGradeTarget('80')
  }

  const tabs = [
    { id: 'study', label: 'Study Planner', icon: BookOpen },
    { id: 'career', label: 'Career Readiness', icon: BriefcaseBusiness },
    { id: 'attendance', label: 'Attendance', icon: CalendarDays },
    { id: 'grades', label: 'Grade Simulator', icon: GraduationCap },
  ]

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-violet-700 to-purple-800 p-6 text-white shadow-xl sm:p-9">
          <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-24 right-1/3 h-56 w-56 rounded-full bg-purple-300/10 blur-2xl" />

          <div className="relative z-10 max-w-3xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold">
              <Lightbulb size={14} />
              CAMPUSLOOP SMART SIMULATOR
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              What If? Simulator
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-indigo-100 sm:text-base">
              Plan your studies, prepare for your dream career and understand
              how your academic decisions can shape your future.
            </p>

            <div className="mt-6 flex flex-wrap gap-3 text-sm">
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3">
                <p className="text-indigo-200">Study plans</p>
                <p className="mt-1 text-2xl font-bold">
                  {savedData.studyPlans.length}
                </p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3">
                <p className="text-indigo-200">Career goals</p>
                <p className="mt-1 text-2xl font-bold">
                  {savedData.careerGoals.length}
                </p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3">
                <p className="text-indigo-200">Overall attendance</p>
                <p className="mt-1 text-2xl font-bold">{overallAttendance === null ? '—' : `${overallAttendance.toFixed(1)}%`}</p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3">
                <p className="text-indigo-200">Academic performance</p>
                <p className="mt-1 text-2xl font-bold">{overallMarksPercent === null ? '—' : `${overallMarksPercent.toFixed(1)}%`}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Navigation */}
        <div className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <Icon size={17} />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* STUDY PLANNER */}
        {activeTab === 'study' && (
          <section className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  My Study Plans
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Create your own study schedules and track every task.
                </p>
              </div>

              <button
                onClick={() => setShowStudyForm(!showStudyForm)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700"
              >
                {showStudyForm ? <X size={18} /> : <Plus size={18} />}
                {showStudyForm ? 'Close Form' : 'Create Study Plan'}
              </button>
            </div>

            {showStudyForm && (
              <form
                onSubmit={addStudyPlan}
                className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-7"
              >
                <h3 className="mb-5 text-lg font-bold text-slate-900">
                  Create a New Study Plan
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-600">
                      Plan name *
                    </span>
                    <input
                      required
                      value={studyForm.title}
                      onChange={(e) =>
                        setStudyForm({ ...studyForm, title: e.target.value })
                      }
                      placeholder="Example: Semester 5 Preparation"
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-600">
                      Subject *
                    </span>
                    <input
                      required
                      value={studyForm.subject}
                      onChange={(e) =>
                        setStudyForm({ ...studyForm, subject: e.target.value })
                      }
                      placeholder="Example: Data Structures"
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                    />
                  </label>

                  <label className="block sm:col-span-2">
                    <span className="mb-2 block text-sm font-medium text-slate-600">
                      What do you want to achieve?
                    </span>
                    <textarea
                      rows={2}
                      value={studyForm.goal}
                      onChange={(e) =>
                        setStudyForm({ ...studyForm, goal: e.target.value })
                      }
                      placeholder="Example: Complete all five units before the internal exam."
                      className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                    />
                  </label>

                  <NumberInput
                    label="Study hours per day"
                    value={studyForm.hoursPerDay}
                    onChange={(value) =>
                      setStudyForm({ ...studyForm, hoursPerDay: value })
                    }
                    min={0}
                    max={24}
                    suffix="hrs"
                  />

                  <NumberInput
                    label="Study days per week"
                    value={studyForm.daysPerWeek}
                    onChange={(value) =>
                      setStudyForm({ ...studyForm, daysPerWeek: value })
                    }
                    min={0}
                    max={7}
                    suffix="days"
                  />

                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-600">
                      Start date
                    </span>
                    <input
                      type="date"
                      value={studyForm.startDate}
                      onChange={(e) =>
                        setStudyForm({ ...studyForm, startDate: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-600">
                      Target completion date
                    </span>
                    <input
                      type="date"
                      min={studyForm.startDate || undefined}
                      value={studyForm.endDate}
                      onChange={(e) =>
                        setStudyForm({ ...studyForm, endDate: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus size={18} />
                  Save Study Plan
                </button>
              </form>
            )}

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div><h3 className="text-lg font-bold text-slate-900">My subjects</h3><p className="text-sm text-slate-500">Shared subject list for attendance and marks. Each subject has its own maximum and credits.</p></div>
                {savedData.subjects.length > 0 && <button onClick={() => exportCsv('campusloop-subjects.csv', [['Subject', 'Code', 'Semester', 'Credits', 'Marks', 'Maximum', 'Attendance'], ...savedData.subjects.map((subject) => [subject.name, subject.code, subject.semester, subject.credits, subject.obtainedMarks, subject.maxMarks, `${attendancePercent(subject).toFixed(1)}%`])])} className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600">Export subjects CSV</button>}
              </div>
              <form onSubmit={addSubject} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input required placeholder="Subject name" value={subjectForm.name} onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5" />
                <input placeholder="Subject code" value={subjectForm.code} onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5" />
                <input aria-label="Semester" type="number" min="1" placeholder="Semester" value={subjectForm.semester} onChange={(e) => setSubjectForm({ ...subjectForm, semester: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5" />
                <input aria-label="Credits" type="number" min="0" step="0.5" placeholder="Credits" value={subjectForm.credits} onChange={(e) => setSubjectForm({ ...subjectForm, credits: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5" />
                <input aria-label="Maximum marks" type="number" min="1" step="any" placeholder="Maximum marks" value={subjectForm.maxMarks} onChange={(e) => setSubjectForm({ ...subjectForm, maxMarks: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5" />
                <input aria-label="Obtained marks" type="number" min="0" step="any" placeholder="Obtained marks" value={subjectForm.obtainedMarks} onChange={(e) => setSubjectForm({ ...subjectForm, obtainedMarks: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5" />
                <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 font-semibold text-white"><Plus size={16} />Add subject</button>
              </form>
              {savedData.subjects.length === 0 ? <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Add a subject to start tracking marks, credits and attendance. Your existing study plans remain unchanged.</p> : <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{subjectResults.map(({ subject, result }) => <article key={subject.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4"><div className="flex items-start justify-between gap-2"><div><h4 className="font-bold text-slate-800">{subject.name}</h4><p className="text-xs text-slate-500">{subject.code || 'No code'} · Semester {subject.semester} · {subject.credits} credits</p></div><button type="button" onClick={() => deleteSubject(subject.id)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${subject.name}`}><Trash2 size={16} /></button></div><div className="mt-3 grid grid-cols-2 gap-2"><label className="text-xs text-slate-500">Marks<input type="number" min="0" max={subject.maxMarks} step="any" value={subject.obtainedMarks} onChange={(e) => updateSubject(subject.id, { obtainedMarks: e.target.value === '' ? '' : Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-800" /></label><label className="text-xs text-slate-500">Maximum<input type="number" min="1" step="any" value={subject.maxMarks} onChange={(e) => updateSubject(subject.id, { maxMarks: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-800" /></label></div><div className="mt-3 flex justify-between text-sm"><span className="text-slate-500">{result.percent.toFixed(1)}% · {result.grade?.label || '—'}</span><span className={result.passed ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>{result.passed ? 'Pass' : 'Fail'}</span></div><ProgressBar value={result.percent} /></article>)}</div>}
              {overallMarksPercent !== null && <div className="mt-4 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-indigo-50 p-3"><span className="text-xs text-slate-500">Weighted overall marks</span><p className="text-xl font-bold text-indigo-700">{totalObtained.toFixed(1)} / {totalMaximum.toFixed(1)} · {overallMarksPercent.toFixed(1)}%</p></div><div className="rounded-xl bg-violet-50 p-3"><span className="text-xs text-slate-500">Semester {collegeForm.semester} SGPA</span><p className="text-xl font-bold text-violet-700">{currentSgpa.value === null ? '—' : currentSgpa.value.toFixed(2)}</p></div><div className="rounded-xl bg-purple-50 p-3"><span className="text-xs text-slate-500">Credit weighted CGPA estimate</span><p className="text-xl font-bold text-purple-700">{cumulativeGpa.value === null ? '—' : cumulativeGpa.value.toFixed(2)}</p></div></div>}
            </section>

            {savedData.studyPlans.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="You haven't created a study plan yet"
                description="Create your first plan, add subjects and tasks, and track your study progress here."
              />
            ) : (
              <div className="grid gap-5 lg:grid-cols-2">
                {savedData.studyPlans.map((plan) => {
                  const progress = getStudyProgress(plan)
                  const completedTasks = (plan.tasks || []).filter(
                    (task) => task.done
                  ).length

                  return (
                    <article
                      key={plan.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                            <BookOpen size={23} />
                          </div>
                          <div className="min-w-0">
                            <h3 className="break-words text-lg font-bold text-slate-900">
                              {plan.title}
                            </h3>
                            <p className="text-sm text-indigo-600">
                              {plan.subject}
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => deleteStudyPlan(plan.id)}
                          title="Delete study plan"
                          className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>

                      {plan.goal && (
                        <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-600">
                          {plan.goal}
                        </p>
                      )}

                      <div className="mt-5 grid grid-cols-2 gap-3">
                        <div className="rounded-xl bg-indigo-50 p-3">
                          <p className="text-xs text-slate-500">Daily study</p>
                          <p className="mt-1 text-lg font-bold text-indigo-700">
                            {plan.hoursPerDay || 0} hours
                          </p>
                        </div>
                        <div className="rounded-xl bg-violet-50 p-3">
                          <p className="text-xs text-slate-500">Weekly target</p>
                          <p className="mt-1 text-lg font-bold text-violet-700">
                            {totalStudyHours(plan)} hours
                          </p>
                        </div>
                      </div>

                      {(plan.startDate || plan.endDate) && (
                        <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500">
                          {plan.startDate && (
                            <span>Starts: {plan.startDate}</span>
                          )}
                          {plan.endDate && (
                            <span>Target: {plan.endDate}</span>
                          )}
                        </div>
                      )}

                      <div className="mt-5">
                        <div className="mb-2 flex justify-between text-sm">
                          <span className="font-semibold text-slate-700">
                            Task progress
                          </span>
                          <span className="font-bold text-indigo-600">
                            {progress}%
                          </span>
                        </div>
                        <ProgressBar value={progress} />
                        <p className="mt-2 text-xs text-slate-500">
                          {completedTasks} of {(plan.tasks || []).length} tasks completed
                        </p>
                      </div>

                      <div className="mt-5 border-t border-slate-100 pt-4">
                        <h4 className="mb-3 text-sm font-bold text-slate-800">
                          My Tasks
                        </h4>

                        <div className="space-y-2">
                          {(plan.tasks || []).map((task) => (
                            <div
                              key={task.id}
                              className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2"
                            >
                              <button
                                onClick={() =>
                                  toggleStudyTask(plan.id, task.id)
                                }
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                  task.done
                                    ? 'border-green-500 bg-green-500 text-white'
                                    : 'border-slate-300 bg-white text-transparent'
                                }`}
                                title="Mark task complete"
                              >
                                <Check size={13} />
                              </button>

                              <span
                                className={`min-w-0 flex-1 break-words text-sm ${
                                  task.done
                                    ? 'text-slate-400 line-through'
                                    : 'text-slate-700'
                                }`}
                              >
                                {task.title}
                              </span>

                              <button
                                onClick={() =>
                                  deleteStudyTask(plan.id, task.id)
                                }
                                className="shrink-0 text-slate-400 hover:text-red-500"
                                title="Delete task"
                              >
                                <X size={16} />
                              </button>
                            </div>
                          ))}

                          {(!plan.tasks || plan.tasks.length === 0) && (
                            <p className="py-2 text-xs text-slate-400">
                              No tasks added yet. Add your first task below.
                            </p>
                          )}
                        </div>

                        <div className="mt-3 flex gap-2">
                          <input
                            value={taskDrafts[plan.id] || ''}
                            onChange={(e) =>
                              setTaskDrafts((previous) => ({
                                ...previous,
                                [plan.id]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                addStudyTask(plan.id)
                              }
                            }}
                            placeholder="Add a task..."
                            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                          />
                          <button
                            onClick={() => addStudyTask(plan.id)}
                            className="rounded-xl bg-indigo-600 px-3 text-white hover:bg-indigo-700"
                            title="Add task"
                          >
                            <Plus size={18} />
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* CAREER READINESS */}
        {activeTab === 'career' && (
          <section className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  My Career Goals
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Choose your dream role and build your own skill roadmap.
                </p>
              </div>

              <button
                onClick={() => setShowCareerForm(!showCareerForm)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700"
              >
                {showCareerForm ? <X size={18} /> : <Plus size={18} />}
                {showCareerForm ? 'Close Form' : 'Add Career Goal'}
              </button>
            </div>

            {showCareerForm && (
              <form
                onSubmit={addCareerGoal}
                className="rounded-2xl border border-violet-100 bg-white p-5 shadow-sm sm:p-7"
              >
                <h3 className="mb-5 text-lg font-bold text-slate-900">
                  Create Your Career Roadmap
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-600">
                      Dream job / career role *
                    </span>
                    <input
                      required
                      value={careerForm.role}
                      onChange={(e) =>
                        setCareerForm({ ...careerForm, role: e.target.value })
                      }
                      placeholder="Example: Full Stack Developer"
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-600">
                      Target date
                    </span>
                    <input
                      type="date"
                      value={careerForm.targetDate}
                      onChange={(e) =>
                        setCareerForm({
                          ...careerForm,
                          targetDate: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500"
                    />
                  </label>

                  <label className="block sm:col-span-2">
                    <span className="mb-2 block text-sm font-medium text-slate-600">
                      Career description
                    </span>
                    <textarea
                      rows={2}
                      value={careerForm.description}
                      onChange={(e) =>
                        setCareerForm({
                          ...careerForm,
                          description: e.target.value,
                        })
                      }
                      placeholder="Why do you want this role? What do you want to achieve?"
                      className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500"
                    />
                  </label>

                  <label className="block sm:col-span-2">
                    <span className="mb-2 block text-sm font-medium text-slate-600">
                      Skills to learn
                    </span>
                    <textarea
                      rows={3}
                      value={careerForm.skills}
                      onChange={(e) =>
                        setCareerForm({
                          ...careerForm,
                          skills: e.target.value,
                        })
                      }
                      placeholder="Example: HTML, CSS, JavaScript, React, Node.js, MongoDB"
                      className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500"
                    />
                    <span className="mt-1 block text-xs text-slate-400">
                      Separate each skill with a comma. You can add more skills later.
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white hover:bg-violet-700"
                >
                  <Target size={18} />
                  Save Career Goal
                </button>
              </form>
            )}

            {savedData.careerGoals.length === 0 ? (
              <EmptyState
                icon={BriefcaseBusiness}
                title="Your career roadmap starts here"
                description="Add a dream job, choose the skills you need, and track how prepared you are for that career."
              />
            ) : (
              <div className="grid gap-5 lg:grid-cols-2">
                {savedData.careerGoals.map((goal) => {
                  const progress = getCareerProgress(goal)
                  const completed = goal.skills.filter(
                    (skill) => skill.done
                  ).length

                  return (
                    <article
                      key={goal.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                            <BriefcaseBusiness size={23} />
                          </div>
                          <div className="min-w-0">
                            <h3 className="break-words text-lg font-bold text-slate-900">
                              {goal.role}
                            </h3>
                            {goal.targetDate && (
                              <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                                <CalendarDays size={13} />
                                Target: {goal.targetDate}
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          onClick={() => deleteCareerGoal(goal.id)}
                          title="Delete career goal"
                          className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>

                      {goal.description && (
                        <p className="mt-4 text-sm leading-6 text-slate-600">
                          {goal.description}
                        </p>
                      )}

                      <div className="mt-5 rounded-xl bg-violet-50 p-4">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-700">
                            Career readiness
                          </span>
                          <span className="text-lg font-extrabold text-violet-700">
                            {progress}%
                          </span>
                        </div>
                        <ProgressBar
                          value={progress}
                          color="bg-violet-600"
                        />
                        <p className="mt-2 text-xs text-slate-500">
                          {completed} of {goal.skills.length} skills completed
                        </p>
                      </div>

                      <div className="mt-5">
                        <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
                          <Award size={17} className="text-violet-600" />
                          Skills Checklist
                        </h4>

                        <div className="space-y-2">
                          {goal.skills.map((skill) => (
                            <div
                              key={skill.id}
                              className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2.5"
                            >
                              <button
                                onClick={() =>
                                  toggleCareerSkill(goal.id, skill.id)
                                }
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                  skill.done
                                    ? 'border-green-500 bg-green-500 text-white'
                                    : 'border-slate-300 bg-white text-transparent'
                                }`}
                                title="Mark skill as learned"
                              >
                                <Check size={13} />
                              </button>

                              <span
                                className={`min-w-0 flex-1 break-words text-sm ${
                                  skill.done
                                    ? 'text-slate-400 line-through'
                                    : 'text-slate-700'
                                }`}
                              >
                                {skill.name}
                              </span>

                              <button
                                onClick={() =>
                                  deleteCareerSkill(goal.id, skill.id)
                                }
                                title="Remove skill"
                                className="shrink-0 text-slate-400 hover:text-red-500"
                              >
                                <X size={16} />
                              </button>
                            </div>
                          ))}

                          {goal.skills.length === 0 && (
                            <p className="py-2 text-xs text-slate-400">
                              No skills added yet. Add the skills needed for this role.
                            </p>
                          )}
                        </div>

                        <div className="mt-3 flex gap-2">
                          <input
                            value={skillDrafts[goal.id] || ''}
                            onChange={(e) =>
                              setSkillDrafts((previous) => ({
                                ...previous,
                                [goal.id]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                addCareerSkill(goal.id)
                              }
                            }}
                            placeholder="Add another skill..."
                            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-500"
                          />
                          <button
                            onClick={() => addCareerSkill(goal.id)}
                            className="rounded-xl bg-violet-600 px-3 text-white hover:bg-violet-700"
                            title="Add skill"
                          >
                            <Plus size={18} />
                          </button>
                        </div>
                      </div>

                      {goal.skills.length > 0 && progress === 100 && (
                        <div className="mt-4 flex items-center gap-2 rounded-xl bg-green-50 p-3 text-sm font-medium text-green-700">
                          <CheckCircle2 size={18} />
                          Great work! You have completed this skill checklist.
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* ATTENDANCE SIMULATOR */}
        {activeTab === 'attendance' && (
          <section className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold text-slate-900">Subject attendance</h2><p className="text-sm text-slate-500">Attendance is tracked independently per subject using your own attendance target.</p></div>{savedData.subjects.length > 0 && <button onClick={() => exportCsv('campusloop-attendance.csv', [['Subject', 'Code', 'Attended', 'Conducted', 'Attendance', 'Required'], ...savedData.subjects.map((s) => [s.name, s.code, s.attendedClasses, s.totalClasses, `${attendancePercent(s).toFixed(1)}%`, `${s.requiredAttendance}%`])])} className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600">Export attendance CSV</button>}</div>
              {savedData.subjects.length === 0 ? <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">Add subjects from the Study Planner tab to track attendance.</p> : <div className="grid gap-3 md:grid-cols-2">{savedData.subjects.map((subject) => { const pct = attendancePercent(subject); const target = Number(subject.requiredAttendance ?? selectedProfile.requiredAttendance ?? 75); const need = pct >= target ? 0 : target < 100 ? Math.ceil((target * Number(subject.totalClasses) - 100 * Number(subject.attendedClasses)) / (100 - target)) : null; const safeMisses = target > 0 && Number(subject.attendedClasses) >= target / 100 * Number(subject.totalClasses) ? Math.max(0, Math.floor(100 * Number(subject.attendedClasses) / target - Number(subject.totalClasses))) : 0; return <article key={subject.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4"><div className="flex justify-between gap-2"><div><h3 className="font-bold text-slate-800">{subject.name}</h3><p className="text-xs text-slate-500">{subject.attendedClasses}/{subject.totalClasses} classes · target {target}%</p></div><strong className={pct >= target ? 'text-emerald-700' : 'text-amber-700'}>{pct.toFixed(1)}%</strong></div><div className="my-3"><ProgressBar value={pct} /></div><p className="text-xs text-slate-500">{need === 0 ? 'Target reached' : need === null ? '100% requires attending every future class' : `Attend ${need} consecutive classes to reach target`} · {safeMisses} safe absences remaining</p><div className="mt-3 grid grid-cols-3 gap-2"><label className="text-xs text-slate-500">Attended<input type="number" min="0" max={subject.totalClasses} value={subject.attendedClasses} onChange={(e) => updateSubject(subject.id, { attendedClasses: Math.min(Number(subject.totalClasses || 0), Math.max(0, Number(e.target.value))) })} className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2 text-sm text-slate-800" /></label><label className="text-xs text-slate-500">Conducted<input type="number" min={subject.attendedClasses} value={subject.totalClasses} onChange={(e) => updateSubject(subject.id, { totalClasses: Math.max(Number(subject.attendedClasses || 0), Number(e.target.value)) })} className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2 text-sm text-slate-800" /></label><label className="text-xs text-slate-500">Target %<input type="number" min="0" max="100" value={target} onChange={(e) => updateSubject(subject.id, { requiredAttendance: Math.min(100, Math.max(0, Number(e.target.value))) })} className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2 text-sm text-slate-800" /></label></div></article> })}</div>}
              {overallAttendance !== null && <div className="mt-4 rounded-xl bg-indigo-50 p-4"><div className="flex justify-between text-sm"><span className="font-semibold text-slate-700">Overall attendance</span><strong className="text-indigo-700">{totalAttended}/{totalConducted} · {overallAttendance.toFixed(1)}%</strong></div><div className="mt-2"><ProgressBar value={overallAttendance} /></div><p className="mt-1 text-xs text-slate-500">{totalConducted - totalAttended} classes missed across tracked subjects</p></div>}
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><h3 className="text-lg font-bold text-slate-900">Attendance history</h3><p className="mb-4 text-sm text-slate-500">One record per subject per date; duplicate records are prevented.</p>{savedData.subjects.length > 0 && <form onSubmit={addAttendanceRecord} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"><select required value={recordForm.subjectId} onChange={(e) => setRecordForm({ ...recordForm, subjectId: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5"><option value="">Choose subject</option>{savedData.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select><input type="date" required value={recordForm.date} onChange={(e) => setRecordForm({ ...recordForm, date: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5" /><select value={recordForm.status} onChange={(e) => setRecordForm({ ...recordForm, status: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5"><option value="present">Present</option><option value="absent">Absent</option></select><input placeholder="Optional remarks" value={recordForm.remarks} onChange={(e) => setRecordForm({ ...recordForm, remarks: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5" /><button className="rounded-xl bg-indigo-600 px-4 py-2.5 font-semibold text-white">Record class</button></form>}<div className="mt-4 space-y-2">{[...savedData.attendanceRecords].sort((a, b) => b.date.localeCompare(a.date)).map((record) => <div key={record.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm"><span className="font-semibold text-slate-800">{savedData.subjects.find((s) => s.id === record.subjectId)?.name || 'Removed subject'} · {record.date}</span><span className={record.status === 'present' ? 'text-emerald-700' : 'text-rose-700'}>{record.status}{record.remarks ? ` · ${record.remarks}` : ''}</span><div className="flex gap-2"><button onClick={() => { const status = record.status === 'present' ? 'absent' : 'present'; const records = savedData.attendanceRecords.map((item) => item.id === record.id ? { ...item, status } : item); updateSavedData('attendanceRecords', records); const items = records.filter((item) => item.subjectId === record.subjectId); updateSubject(record.subjectId, { totalClasses: items.length, attendedClasses: items.filter((item) => item.status === 'present').length }) }} className="text-xs font-semibold text-indigo-600">Correct</button><button onClick={() => { const records = savedData.attendanceRecords.filter((item) => item.id !== record.id); updateSavedData('attendanceRecords', records); const items = records.filter((item) => item.subjectId === record.subjectId); updateSubject(record.subjectId, { totalClasses: items.length, attendedClasses: items.filter((item) => item.status === 'present').length }) }} className="text-xs font-semibold text-rose-600">Delete</button></div></div>)}{savedData.attendanceRecords.length === 0 && <p className="text-sm text-slate-400">No dated attendance records yet.</p>}</div></div>
            <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <h2 className="text-xl font-bold text-slate-900">
                Attendance What If?
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                See how future classes may affect your attendance percentage.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <NumberInput
                  label="Classes attended"
                  value={attended}
                  onChange={setAttended}
                />
                <NumberInput
                  label="Total classes conducted"
                  value={conducted}
                  onChange={setConducted}
                />
                <NumberInput
                  label="Future classes you will attend"
                  value={futureAttend}
                  onChange={setFutureAttend}
                />
                <NumberInput
                  label="Future classes you may miss"
                  value={futureMiss}
                  onChange={setFutureMiss}
                />
                <div className="sm:col-span-2">
                  <NumberInput
                    label="Your target attendance"
                    value={attendanceTarget}
                    onChange={setAttendanceTarget}
                    max={100}
                    suffix="%"
                  />
                </div>
              </div>

              {attendanceResult === null && (
                <p className="mt-4 text-sm text-red-600">
                  Classes attended cannot be greater than total classes conducted.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <h3 className="text-lg font-bold text-slate-900">
                Your Attendance Projection
              </h3>

              {attendanceResult && (
                <div className="mt-6 space-y-6">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs text-slate-500">Current</p>
                      <p className="mt-1 text-2xl font-extrabold text-slate-900">
                        {attendanceResult.current.toFixed(1)}%
                      </p>
                    </div>
                    <div className="rounded-xl bg-indigo-50 p-4">
                      <p className="text-xs text-slate-500">After projection</p>
                      <p className="mt-1 text-2xl font-extrabold text-indigo-700">
                        {attendanceResult.projected.toFixed(1)}%
                      </p>
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="font-medium text-slate-600">
                        Projected attendance
                      </span>
                      <span className="font-bold text-indigo-600">
                        Target {attendanceResult.target}%
                      </span>
                    </div>
                    <ProgressBar value={attendanceResult.projected} />
                  </div>

                  <div
                    className={`rounded-xl p-4 ${
                      attendanceResult.isOnTrack
                        ? 'bg-green-50 text-green-700'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold">
                      {attendanceResult.isOnTrack ? (
                        <CheckCircle2 size={19} />
                      ) : (
                        <Activity size={19} />
                      )}
                      {attendanceResult.isOnTrack
                        ? 'You are on track!'
                        : 'You are below your target'}
                    </div>

                    {!attendanceResult.isOnTrack &&
                      attendanceResult.target < 100 && (
                        <p className="mt-2 text-sm leading-6">
                          If you attend every upcoming class, you need
                          approximately{' '}
                          <strong>
                            {attendanceResult.requiredClasses} more classes
                          </strong>{' '}
                          to reach your target.
                        </p>
                      )}

                    {!attendanceResult.isOnTrack &&
                      attendanceResult.target === 100 && (
                        <p className="mt-2 text-sm">
                          A 100% target requires attending every future class.
                        </p>
                      )}
                  </div>
                </div>
              )}
            </div>
            </div>
          </section>
        )}

        {/* GRADE SIMULATOR */}
        {activeTab === 'grades' && (
          <section className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <h2 className="text-xl font-bold text-slate-900">
                Grade What If?
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Estimate your final score based on internal and exam marks.
              </p>

              <div className="mt-6 space-y-5">
                <NumberInput
                  label={`Internal marks (out of ${Number(savedData.collegeSettings?.internalMax) || 40})`}
                  value={internalMarks}
                  onChange={setInternalMarks}
                  max={Number(savedData.collegeSettings?.internalMax) || 40}
                />
                <NumberInput
                  label={`Exam marks (out of ${gradeResult.examMax})`}
                  value={examMarks}
                  onChange={setExamMarks}
                  max={gradeResult.examMax}
                />
                <NumberInput
                  label="Your target total"
                  value={gradeTarget}
                  onChange={setGradeTarget}
                  max={gradeResult.totalMax}
                  suffix={`/ ${gradeResult.totalMax}`}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <h3 className="text-lg font-bold text-slate-900">
                Your Grade Projection
              </h3>

              <div className="mt-6 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-700 p-6 text-white">
                <p className="text-sm text-indigo-100">Estimated total</p>
                <p className="mt-2 text-5xl font-extrabold">
                  {gradeResult.total}
                  <span className="text-2xl text-indigo-200">/{gradeResult.totalMax}</span>
                </p>
                <div className="mt-5">
                  <ProgressBar
                    value={gradeResult.total}
                    color="bg-white"
                  />
                </div>
              </div>

              <div className="mt-5 rounded-xl bg-slate-50 p-4">
                <p className="text-sm text-slate-500">
                  Exam marks needed to reach your target
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {gradeResult.requiredExam <= 0
                    ? 'Target already reached'
                    : `${gradeResult.requiredExam} / ${gradeResult.examMax}`}
                </p>
                {!gradeResult.possible && (
                  <p className="mt-2 text-sm text-red-600">
                    Your selected target cannot be reached with the current internal marks.
                  </p>
                )}
              </div>

              <div
                className={`mt-4 flex items-center gap-2 rounded-xl p-4 text-sm font-semibold ${
                  gradeResult.achieved
                    ? 'bg-green-50 text-green-700'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                {gradeResult.achieved ? (
                  <CheckCircle2 size={18} />
                ) : (
                  <TrendingUp size={18} />
                )}
                {gradeResult.achieved
                  ? 'You have reached your target!'
                  : 'Keep working towards your target.'}
              </div>
            </div>
            </div>
            <section className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><h2 className="text-xl font-bold text-slate-900">College evaluation settings</h2><p className="mb-4 text-sm text-slate-500">Store your college context and create grading profiles for different evaluation schemes.</p><form onSubmit={saveCollegeSettings} className="grid gap-3 sm:grid-cols-2">{[['college', 'College name'], ['university', 'University name'], ['course', 'Course'], ['branch', 'Branch'], ['semester', 'Current semester']].map(([key, label]) => <label key={key} className="text-xs font-medium text-slate-500">{label}<input type={key === 'semester' ? 'number' : 'text'} min={key === 'semester' ? 1 : undefined} value={collegeForm[key]} onChange={(e) => setCollegeForm({ ...collegeForm, [key]: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800" /></label>)}<button className="rounded-xl bg-indigo-600 px-4 py-2.5 font-semibold text-white sm:col-span-2">Save college settings</button></form><form onSubmit={saveProfile} className="mt-5 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2"><h3 className="font-bold text-slate-800 sm:col-span-2">Add grading profile</h3><input required placeholder="Profile name" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5" /><input required aria-label="Profile maximum marks" type="number" min="1" step="any" placeholder="Maximum marks" value={profileForm.maxMarks} onChange={(e) => setProfileForm({ ...profileForm, maxMarks: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5" /><input required aria-label="Passing percent" type="number" min="0" max="100" placeholder="Passing %" value={profileForm.passPercent} onChange={(e) => setProfileForm({ ...profileForm, passPercent: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5" /><input required aria-label="Required attendance" type="number" min="0" max="100" placeholder="Required attendance %" value={profileForm.requiredAttendance} onChange={(e) => setProfileForm({ ...profileForm, requiredAttendance: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5" /><button className="rounded-xl bg-violet-600 px-4 py-2.5 font-semibold text-white sm:col-span-2">Save grading profile</button></form></div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><h3 className="text-lg font-bold text-slate-900">Saved grading profiles</h3><p className="mb-4 text-sm text-slate-500">Each subject retains its own maximum marks and credits.</p><div className="space-y-3">{savedData.gradingProfiles.map((profile) => <div key={profile.id} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4"><input type="radio" name="activeProfile" checked={selectedProfile?.id === profile.id} onChange={() => updateSavedData('activeProfileId', profile.id)} /><span className="flex-1"><strong className="block text-sm text-slate-800">{profile.name}</strong><small className="text-slate-500">Default max {profile.maxMarks} · pass {profile.passPercent}% · attendance {profile.requiredAttendance}%</small></span>{profile.id !== 'default-100' && <button type="button" onClick={() => { const remaining = savedData.gradingProfiles.filter((item) => item.id !== profile.id); updateSavedData('gradingProfiles', remaining); if (selectedProfile?.id === profile.id) updateSavedData('activeProfileId', remaining[0]?.id) }} className="text-slate-400 hover:text-rose-600" aria-label={`Delete ${profile.name}`}><Trash2 size={16} /></button>}</div>)}</div><div className="mt-5 rounded-xl bg-violet-50 p-4 text-sm text-violet-900"><strong>Academic summary</strong><p className="mt-1">Marks: {overallMarksPercent === null ? 'Add subject marks to calculate.' : `${overallMarksPercent.toFixed(1)}% weighted across subjects.`}</p><p>Credits: {cumulativeGpa.credits.toFixed(1)} · SGPA estimate: {currentSgpa.value?.toFixed(2) ?? '—'} · CGPA estimate: {cumulativeGpa.value?.toFixed(2) ?? '—'}</p></div>{savedData.subjects.length > 0 && <button onClick={() => exportCsv('campusloop-marks-report.csv', [['Subject', 'Code', 'Semester', 'Credits', 'Obtained', 'Maximum', 'Percentage', 'Grade', 'Result'], ...subjectResults.map(({ subject, result }) => [subject.name, subject.code, subject.semester, subject.credits, result.obtained, result.maximum, result.percent.toFixed(2), result.grade?.label, result.passed ? 'Pass' : 'Fail'])])} className="mt-4 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Export marks report CSV</button>}</div>
            </section>
          </section>
        )}

        {/* Footer */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
              <Lightbulb size={19} />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-800">Your academic workspace saves automatically</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Study plans, career goals, subjects, attendance, and grading settings are stored in this browser and are not synced with your CampusLoop account.
              </p>
            </div>
          </div>

          <button
            onClick={resetSimulators}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            <RotateCcw size={15} />
            Reset calculators
          </button>
        </div>
      </div>
    </div>
  )
}


import { useState } from 'react'
import toast from 'react-hot-toast'
import {
  MapPin,
  Mail,
  Phone,
  GraduationCap,
  Pencil,
  Plus,
  X,
  Check,
  Code2,
  Globe,
  Sparkles,
  BookOpen,
  Share2,
  ChevronRight,
  ExternalLink,
  ArrowUpRight,
  Trophy,
  Star,
  Heart,
} from 'lucide-react'

import { useProfile } from '../context/ProfileContext'

const EMPTY_PROFILE = {
  name: '',
  headline: '',
  email: '',
  phone: '',
  location: '',
  course: '',
  department: '',
  year: '',
  college: '',
  bio: '',
  skills: [],
  interests: [],
  github: '',
  linkedin: '',
  website: '',
  avatar: '',
}

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-500">
            {eyebrow}
          </p>
        )}

        <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
          {title}
        </h2>

        {description && (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        )}
      </div>

      {action}
    </div>
  )
}

function Profile() {
  const {
    profile,
    saveProfile: saveProfileToDatabase,
    profileLoading,
    profileError,
  } = useProfile()

  const [formData, setFormData] = useState(EMPTY_PROFILE)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)

  const [activeTab, setActiveTab] = useState('Overview')
  const [newSkill, setNewSkill] = useState('')
  const [newInterest, setNewInterest] = useState('')

  const safeProfile = {
    ...EMPTY_PROFILE,
    ...profile,
    skills: Array.isArray(profile?.skills) ? profile.skills : [],
    interests: Array.isArray(profile?.interests)
      ? profile.interests
      : [],
  }

  const profileFields = [
    safeProfile.name,
    safeProfile.headline,
    safeProfile.email,
    safeProfile.location,
    safeProfile.course,
    safeProfile.department,
    safeProfile.bio,
  ]

  const completion = Math.round(
    (profileFields.filter(
      (value) => typeof value === 'string' && value.trim().length > 0
    ).length /
      7) *
      100
  )

  const stats = [
    {
      label: 'Skills',
      value: safeProfile.skills.length,
      icon: Code2,
      color: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: 'Interests',
      value: safeProfile.interests.length,
      icon: Sparkles,
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Academic details',
      value: [safeProfile.college, safeProfile.course, safeProfile.department, safeProfile.year].filter(Boolean).length,
      icon: GraduationCap,
      color: 'text-amber-600 bg-amber-50',
    },
    {
      label: 'Professional links',
      value: [safeProfile.github, safeProfile.linkedin, safeProfile.website].filter(Boolean).length,
      icon: Globe,
      color: 'text-violet-600 bg-violet-50',
    },
  ]

  function openEditor() {
    setFormData({
      ...EMPTY_PROFILE,
      ...safeProfile,
      skills: [...safeProfile.skills],
      interests: [...safeProfile.interests],
    })

    setNewSkill('')
    setNewInterest('')
    setEditing(true)
  }

  function handleChange(event) {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  function addTag(type) {
    const isSkill = type === 'skills'
    const value = (isSkill ? newSkill : newInterest).trim()

    if (!value) return

    if (
      formData[type].some(
        (item) => item.toLowerCase() === value.toLowerCase()
      )
    ) {
      toast.error('This item has already been added.')
      return
    }

    setFormData((previous) => ({
      ...previous,
      [type]: [...previous[type], value],
    }))

    if (isSkill) setNewSkill('')
    else setNewInterest('')
  }

  function removeTag(type, value) {
    setFormData((previous) => ({
      ...previous,
      [type]: previous[type].filter((item) => item !== value),
    }))
  }

  async function saveProfile(event) {
    event.preventDefault()

    if (!formData.name.trim() || !formData.email.trim()) {
      toast.error('Please enter your name and email.')
      return
    }

    const updatedProfile = {
      ...formData,
      name: formData.name.trim(),
      email: formData.email.trim(),
      headline: formData.headline.trim(),
      bio: formData.bio.trim(),
      skills: [...formData.skills],
      interests: [...formData.interests],
    }

    try {
      setSaving(true)

      await saveProfileToDatabase(updatedProfile)

      setEditing(false)
      toast.success('Your profile has been saved!')
    } catch (error) {
      console.error('Profile save error:', error)

      toast.error(
        error.response?.data?.message ||
          error.message ||
          'Unable to save your profile.'
      )
    } finally {
      setSaving(false)
    }
  }

  function cancelEditing() {
    setFormData({
      ...EMPTY_PROFILE,
      ...safeProfile,
      skills: [...safeProfile.skills],
      interests: [...safeProfile.interests],
    })

    setEditing(false)
  }

  async function shareProfile() {
    const profileUrl = window.location.href

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(profileUrl)
        toast.success('Profile link copied!')
      } else {
        window.prompt('Copy your profile link:', profileUrl)
      }
    } catch {
      toast.error('Could not copy the profile link.')
    }
  }

  function downloadResume() {
    const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
    const printWindow = window.open('', '_blank', 'width=900,height=700')
    if (!printWindow) {
      toast.error('Allow pop-ups to prepare your resume.')
      return
    }
    const links = [safeProfile.linkedin, safeProfile.github, safeProfile.website].filter(Boolean)
    printWindow.document.write(`<!doctype html><html><head><title>${escapeHtml(safeProfile.name || 'Student')} — Resume</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:15px Arial,sans-serif;color:#1e293b;max-width:800px;margin:48px auto;padding:0 28px;line-height:1.55}h1{font-size:30px;margin:0;color:#111827}h2{font-size:16px;color:#4338ca;border-bottom:1px solid #e2e8f0;padding-bottom:7px;margin-top:28px}.sub{color:#4f46e5;font-weight:bold;margin:6px 0}.meta{color:#64748b;font-size:13px}.links{margin-top:12px;font-size:13px}.links a{color:#4338ca;margin-right:12px}.skills span{display:inline-block;background:#eef2ff;color:#4338ca;border-radius:20px;padding:5px 10px;margin:3px;font-size:12px}@media print{body{margin:0 auto;padding:0}}</style></head><body><h1>${escapeHtml(safeProfile.name || 'Student')}</h1><p class="sub">${escapeHtml(safeProfile.headline)}</p><p class="meta">${[safeProfile.course, safeProfile.department, safeProfile.year, safeProfile.college, safeProfile.location, safeProfile.email, safeProfile.phone].filter(Boolean).map(escapeHtml).join(' · ')}</p>${safeProfile.bio ? `<h2>About</h2><p>${escapeHtml(safeProfile.bio)}</p>` : ''}${safeProfile.college || safeProfile.course || safeProfile.department ? `<h2>Education</h2><p><strong>${escapeHtml(safeProfile.college)}</strong><br>${[safeProfile.course, safeProfile.department, safeProfile.year].filter(Boolean).map(escapeHtml).join(' · ')}</p>` : ''}${safeProfile.skills.length ? `<h2>Skills</h2><div class="skills">${safeProfile.skills.map((skill) => `<span>${escapeHtml(skill)}</span>`).join('')}</div>` : ''}${safeProfile.interests.length ? `<h2>Interests</h2><p>${safeProfile.interests.map(escapeHtml).join(' · ')}</p>` : ''}${links.length ? `<h2>Professional links</h2><p class="links">${links.map((link) => `<a href="${escapeHtml(link)}">${escapeHtml(link)}</a>`).join('')}</p>` : ''}<script>window.onload=()=>window.print()</script></body></html>`)
    printWindow.document.close()
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50'

  // Loading state while fetching the MongoDB profile.
  if (profileLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
          <p className="mt-4 text-sm text-slate-500">
            Loading your profile...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen space-y-6 pb-10">
      <style>{`
        @keyframes profileFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-12px); }
        }

        @keyframes profileGlow {
          0%, 100% { opacity: .35; transform: scale(1); }
          50% { opacity: .7; transform: scale(1.08); }
        }

        @keyframes profileReveal {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .profile-float {
          animation: profileFloat 5s ease-in-out infinite;
        }

        .profile-glow {
          animation: profileGlow 5s ease-in-out infinite;
        }

        .profile-reveal {
          animation: profileReveal .6s ease-out both;
        }

        .profile-card {
          transition: transform .25s ease, box-shadow .25s ease;
        }

        .profile-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 16px 36px -24px rgba(49,46,129,.4);
        }

        @media (prefers-reduced-motion: reduce) {
          .profile-float,
          .profile-glow,
          .profile-reveal {
            animation: none !important;
          }

          .profile-card {
            transition: none !important;
          }

          .profile-card:hover {
            transform: none !important;
          }
        }
      `}</style>

      {/* Page heading */}
      <header className="profile-reveal flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">
              Your professional identity
            </p>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            My Profile<span className="ml-2 text-indigo-600">.</span>
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Showcase your journey, connect with students, and grow together.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={downloadResume}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:text-indigo-600"
          >
            <BookOpen size={16} /> Download resume
          </button>
          <button
            type="button"
            onClick={shareProfile}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:text-indigo-600"
          >
            <Share2 size={16} /> Share
          </button>

          <button
            type="button"
            onClick={openEditor}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700"
          >
            <Pencil size={16} /> Edit Profile
          </button>
        </div>
      </header>

      {/* Profile loading error */}
      {profileError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {profileError}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="ml-2 font-bold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Profile identity card */}
      <section className="profile-reveal overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="relative h-44 overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-800 sm:h-60">
          <div className="profile-glow absolute -right-12 -top-24 h-72 w-72 rounded-full bg-indigo-400/30 blur-3xl" />
          <div className="profile-glow absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-fuchsia-500/20 blur-3xl" />

          <div className="profile-float absolute right-[12%] top-8 hidden h-24 w-24 items-center justify-center rounded-3xl border border-white/20 bg-white/10 backdrop-blur-md sm:flex">
            <Code2 size={34} className="text-white/80" />
          </div>

          <div className="absolute left-6 top-6 sm:left-8 sm:top-8">
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white/90">
              CampusLoop / Profile
            </span>
          </div>

          <div className="absolute bottom-5 left-6 max-w-[80%] sm:bottom-8 sm:left-8">
            <p className="text-xs font-medium text-indigo-200">
              YOUR JOURNEY STARTS HERE
            </p>
            <p className="mt-2 text-xl font-black text-white sm:text-3xl">
              Make your next move count.
            </p>
          </div>

          <div className="absolute right-6 top-6 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white">
            <Sparkles size={20} />
          </div>
        </div>

        <div className="px-5 pb-6 sm:px-8 sm:pb-8">
          <div className="-mt-14 flex flex-wrap items-end justify-between gap-4 sm:-mt-[68px]">
            <div className="relative flex h-28 w-28 items-center justify-center rounded-[28px] border-[5px] border-white bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-3xl font-black text-white shadow-xl sm:h-36 sm:w-36 sm:text-4xl">
              {safeProfile.avatar ? (
                <img
                  src={safeProfile.avatar}
                  alt={safeProfile.name || 'Profile'}
                  className="h-full w-full rounded-[23px] object-cover"
                />
              ) : (
                getInitials(safeProfile.name) || 'ST'
              )}

              <span className="absolute bottom-2 right-2 h-4 w-4 rounded-full border-[3px] border-white bg-emerald-500" />
            </div>

            <div className="flex flex-wrap gap-2 pb-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700">
                <GraduationCap size={15} /> Student
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-100 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700">
                <Star size={14} /> Campus Member
              </span>
            </div>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_260px] lg:items-start">
            <div>
              <h2 className="text-2xl font-black text-slate-900 sm:text-3xl">
                {safeProfile.name || 'Your Name'}
              </h2>

              <p className="mt-2 min-h-7 text-sm font-semibold text-indigo-600 sm:text-base">
                {safeProfile.headline || 'Add a professional headline'}
              </p>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                {safeProfile.course || 'Course not added'} ·{' '}
                {safeProfile.department || 'Department not added'} ·{' '}
                {safeProfile.year || 'Year not added'}
              </p>

              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500 sm:text-sm">
                <span className="flex items-center gap-1.5">
                  <MapPin size={15} className="text-indigo-500" />
                  {safeProfile.location || 'Location not added'}
                </span>

                <span className="flex items-center gap-1.5">
                  <Mail size={15} className="text-indigo-500" />
                  {safeProfile.email || 'Email not added'}
                </span>

                {safeProfile.phone && (
                  <span className="flex items-center gap-1.5">
                    <Phone size={15} className="text-indigo-500" />
                    {safeProfile.phone}
                  </span>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                {safeProfile.github && (
                  <a
                    href={safeProfile.github}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="GitHub profile"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600"
                  >
                    <Code2 size={18} />
                  </a>
                )}

                {safeProfile.linkedin && (
                  <a
                    href={safeProfile.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="LinkedIn profile"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600"
                  >
                    <ExternalLink size={18} />
                  </a>
                )}

                {safeProfile.website && (
                  <a
                    href={safeProfile.website}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Personal website"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600"
                  >
                    <Globe size={18} />
                  </a>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm">
                  <GraduationCap size={22} />
                </div>

                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                    Education
                  </p>

                  <p className="mt-1 font-bold text-slate-900">
                    {safeProfile.college || 'College not added'}
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {safeProfile.course} · {safeProfile.department}
                  </p>

                  <p className="mt-2 inline-flex rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-indigo-600">
                    {safeProfile.year || 'Year not added'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-7 flex gap-6 overflow-x-auto border-b border-slate-100">
            {['Overview', 'Skills', 'Education'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`relative shrink-0 pb-3 text-sm font-semibold ${
                  activeTab === tab
                    ? 'text-indigo-600'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                {tab}

                {activeTab === tab && (
                  <span className="absolute bottom-0 left-0 h-0.5 w-full rounded-full bg-indigo-600" />
                )}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="profile-reveal grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <div
              key={stat.label}
              className="profile-card rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.color}`}>
                  <Icon size={20} />
                </div>
                <ArrowUpRight size={17} className="text-slate-300" />
              </div>

              <p className="mt-4 text-2xl font-black text-slate-900">
                {stat.value}
              </p>

              <p className="mt-1 text-xs font-medium text-slate-500">
                {stat.label}
              </p>
            </div>
          )
        })}
      </section>

      {/* Main content */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          {/* About */}
          {(activeTab === 'Overview' || activeTab === 'Education') && (
            <section className="profile-card rounded-3xl border border-slate-200 bg-white p-5 sm:p-7">
              <SectionHeading
                eyebrow="Get to know me"
                title="About"
                description="A little more about my journey and what I enjoy."
                action={
                  <button
                    type="button"
                    onClick={openEditor}
                    aria-label="Edit about section"
                    className="rounded-xl p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                  >
                    <Pencil size={17} />
                  </button>
                }
              />

              <p className="whitespace-pre-line text-sm leading-7 text-slate-600">
                {safeProfile.bio || 'Add an introduction to tell your story.'}
              </p>

            </section>
          )}

          {/* Skills and interests */}
          {(activeTab === 'Overview' || activeTab === 'Skills') && (
            <section className="profile-card rounded-3xl border border-slate-200 bg-white p-5 sm:p-7">
              <SectionHeading
                eyebrow="What I bring"
                title="Skills & Expertise"
                description="Technologies and skills I'm exploring."
                action={
                  <button
                    type="button"
                    onClick={openEditor}
                    aria-label="Edit skills"
                    className="rounded-xl p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                  >
                    <Pencil size={17} />
                  </button>
                }
              />

              <div className="flex flex-wrap gap-2.5">
                {safeProfile.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50 px-3.5 py-2.5 text-xs font-semibold text-indigo-700"
                  >
                    <Code2 size={14} /> {skill}
                  </span>
                ))}

                {safeProfile.skills.length === 0 && (
                  <p className="text-sm text-slate-400">
                    Add your first skill using Edit Profile.
                  </p>
                )}
              </div>

              <div className="my-6 border-t border-slate-100" />

              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                Interests
              </h3>

              <div className="flex flex-wrap gap-2">
                {safeProfile.interests.map((interest) => (
                  <span
                    key={interest}
                    className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700"
                  >
                    {interest}
                  </span>
                ))}

                {safeProfile.interests.length === 0 && (
                  <p className="text-sm text-slate-400">
                    Add interests using Edit Profile.
                  </p>
                )}
              </div>
            </section>
          )}

          {/* Education */}
          {(activeTab === 'Overview' || activeTab === 'Education') && (
            <section className="profile-card rounded-3xl border border-slate-200 bg-white p-5 sm:p-7">
              <SectionHeading
                eyebrow="My academic journey"
                title="Education"
                description="Where I am learning and growing."
                action={
                  <button
                    type="button"
                    onClick={openEditor}
                    aria-label="Edit education"
                    className="rounded-xl p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                  >
                    <Pencil size={17} />
                  </button>
                }
              />

              <div className="flex gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-100">
                  <GraduationCap size={27} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-slate-900">
                    {safeProfile.college || 'College not added'}
                  </h3>

                  <p className="mt-1 text-sm text-slate-600">
                    {safeProfile.course}, {safeProfile.department}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {safeProfile.year}
                  </p>

                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700">
                    <BookOpen size={14} /> Academic journey in progress
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Right sidebar */}
        <aside className="space-y-6">
          {/* Profile completion */}
          <section className="profile-card rounded-3xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-500">
                  Profile strength
                </p>

                <h2 className="mt-2 text-lg font-bold text-slate-900">
                  Keep growing!
                </h2>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  A complete profile helps others learn about you.
                </p>
              </div>

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Trophy size={23} />
              </div>
            </div>

            <div className="mt-5 flex items-end justify-between">
              <span className="text-sm font-semibold text-slate-600">
                Completion
              </span>

              <span className="text-2xl font-black text-indigo-600">
                {completion}%
              </span>
            </div>

            <div
              className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-label="Profile completion"
              aria-valuenow={completion}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 transition-all duration-700"
                style={{ width: `${completion}%` }}
              />
            </div>

            <button
              type="button"
              onClick={openEditor}
              className="mt-5 flex w-full items-center justify-between rounded-xl bg-indigo-50 px-4 py-3 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
            >
              Improve your profile <ChevronRight size={16} />
            </button>
          </section>

          {/* Interests */}
          <section className="profile-card rounded-3xl border border-slate-200 bg-white p-5">
            <SectionHeading
              title="Interests"
              description="Topics on my radar."
            />

            <div className="flex flex-wrap gap-2">
              {safeProfile.interests.map((interest) => (
                <span
                  key={interest}
                  className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {interest}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={openEditor}
              className="mt-4 flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800"
            >
              Customize interests <ArrowUpRight size={14} />
            </button>
          </section>

          {/* CampusLoop banner */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-800 to-violet-900 p-5 text-white">
            <div className="profile-glow absolute -right-10 -top-10 h-32 w-32 rounded-full bg-fuchsia-400/20 blur-2xl" />

            <div className="relative">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10">
                <GraduationCap size={23} />
              </div>

              <h3 className="mt-4 text-lg font-black">
                Your campus.
                <br />
                Your community.
              </h3>

              <p className="mt-2 text-xs leading-5 text-indigo-100">
                Learn together, share resources, and build your future with CampusLoop.
              </p>

              <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-white/80">
                <Heart size={14} /> Made for student connections
              </div>
            </div>
          </section>
        </aside>
      </div>

      {/* Edit profile modal */}
      {editing && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              cancelEditing()
            }
          }}
        >
          <div className="my-auto w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="relative overflow-hidden bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-700 px-5 py-6 text-white sm:px-8">
              <div className="profile-glow absolute -right-10 -top-16 h-40 w-40 rounded-full bg-white/20 blur-2xl" />

              <div className="relative flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-200">
                    Personalize your presence
                  </p>

                  <h2 className="mt-2 text-2xl font-black">
                    Edit Profile
                  </h2>

                  <p className="mt-1 text-sm text-indigo-100">
                    Tell your campus community more about you.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={saving}
                  aria-label="Close editor"
                  className="rounded-xl bg-white/10 p-2 hover:bg-white/20 disabled:opacity-50"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <form onSubmit={saveProfile}>
              <div className="max-h-[60vh] space-y-5 overflow-y-auto p-5 sm:p-8">
                <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-slate-50 p-4">
                  <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-indigo-100 text-xl font-bold text-indigo-700">
                    {formData.avatar ? <img src={formData.avatar} alt="Profile preview" className="h-full w-full object-cover" /> : getInitials(formData.name) || 'ST'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <label htmlFor="profile-avatar" className="text-sm font-bold text-slate-800">Profile photo</label>
                    <p className="mt-1 text-xs text-slate-500">Choose a JPEG, PNG, or WebP image up to 1 MB.</p>
                    <input id="profile-avatar" type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:font-semibold file:text-indigo-700" onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (!file) return
                      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 1024 * 1024) {
                        toast.error('Choose a JPEG, PNG, or WebP image up to 1 MB.')
                        event.target.value = ''
                        return
                      }
                      const reader = new FileReader()
                      reader.onload = () => setFormData((current) => ({ ...current, avatar: String(reader.result || '') }))
                      reader.readAsDataURL(file)
                    }} />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="profile-name"
                      className="mb-2 block text-xs font-bold text-slate-700"
                    >
                      Full name *
                    </label>

                    <input
                      id="profile-name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-email"
                      className="mb-2 block text-xs font-bold text-slate-700"
                    >
                      Email address *
                    </label>

                    <input
                      id="profile-email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="profile-headline"
                      className="mb-2 block text-xs font-bold text-slate-700"
                    >
                      Professional headline
                    </label>

                    <input
                      id="profile-headline"
                      name="headline"
                      value={formData.headline}
                      onChange={handleChange}
                      placeholder="Student | Web Developer | Designer"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-phone"
                      className="mb-2 block text-xs font-bold text-slate-700"
                    >
                      Phone number
                    </label>

                    <input
                      id="profile-phone"
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="Your phone number"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-location"
                      className="mb-2 block text-xs font-bold text-slate-700"
                    >
                      Location
                    </label>

                    <input
                      id="profile-location"
                      name="location"
                      value={formData.location}
                      onChange={handleChange}
                      placeholder="City or campus"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-course"
                      className="mb-2 block text-xs font-bold text-slate-700"
                    >
                      Degree / Course
                    </label>

                    <input
                      id="profile-course"
                      name="course"
                      value={formData.course}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-year"
                      className="mb-2 block text-xs font-bold text-slate-700"
                    >
                      Year of study
                    </label>

                    <select
                      id="profile-year"
                      name="year"
                      value={formData.year}
                      onChange={handleChange}
                      className={`${inputClass} bg-white`}
                    >
                      <option value="">Select year</option>
                      <option>1st Year</option>
                      <option>2nd Year</option>
                      <option>3rd Year</option>
                      <option>4th Year</option>
                      <option>Postgraduate</option>
                      <option>Other</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="profile-department"
                      className="mb-2 block text-xs font-bold text-slate-700"
                    >
                      Department
                    </label>

                    <input
                      id="profile-department"
                      name="department"
                      value={formData.department}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="profile-college"
                      className="mb-2 block text-xs font-bold text-slate-700"
                    >
                      College / University
                    </label>

                    <input
                      id="profile-college"
                      name="college"
                      value={formData.college}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="profile-bio"
                      className="mb-2 block text-xs font-bold text-slate-700"
                    >
                      About me
                    </label>

                    <textarea
                      id="profile-bio"
                      name="bio"
                      value={formData.bio}
                      onChange={handleChange}
                      rows={4}
                      maxLength={600}
                      placeholder="Tell your story..."
                      className={`${inputClass} resize-y leading-6`}
                    />

                    <p className="mt-1 text-right text-[10px] text-slate-400">
                      {formData.bio.length}/600 characters
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="profile-github"
                      className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700"
                    >
                      <Code2 size={15} /> GitHub URL
                    </label>

                    <input
                      id="profile-github"
                      name="github"
                      type="url"
                      value={formData.github}
                      onChange={handleChange}
                      placeholder="https://github.com/username"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-linkedin"
                      className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700"
                    >
                      <ExternalLink size={15} /> LinkedIn URL
                    </label>

                    <input
                      id="profile-linkedin"
                      name="linkedin"
                      type="url"
                      value={formData.linkedin}
                      onChange={handleChange}
                      placeholder="https://linkedin.com/in/username"
                      className={inputClass}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="profile-website"
                      className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700"
                    >
                      <Globe size={15} /> Personal website
                    </label>

                    <input
                      id="profile-website"
                      name="website"
                      type="url"
                      value={formData.website}
                      onChange={handleChange}
                      placeholder="https://yourwebsite.com"
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Skills editor */}
                <div className="border-t border-slate-100 pt-5">
                  <label
                    htmlFor="profile-new-skill"
                    className="mb-2 block text-xs font-bold text-slate-700"
                  >
                    Skills
                  </label>

                  <div className="flex gap-2">
                    <input
                      id="profile-new-skill"
                      value={newSkill}
                      onChange={(event) => setNewSkill(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          addTag('skills')
                        }
                      }}
                      placeholder="Add a skill..."
                      className={`min-w-0 flex-1 ${inputClass}`}
                    />

                    <button
                      type="button"
                      onClick={() => addTag('skills')}
                      className="flex items-center gap-1 rounded-xl bg-indigo-50 px-3 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                    >
                      <Plus size={15} /> Add
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {formData.skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700"
                      >
                        {skill}

                        <button
                          type="button"
                          onClick={() => removeTag('skills', skill)}
                          aria-label={`Remove ${skill}`}
                        >
                          <X size={13} />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Interests editor */}
                <div>
                  <label
                    htmlFor="profile-new-interest"
                    className="mb-2 block text-xs font-bold text-slate-700"
                  >
                    Interests
                  </label>

                  <div className="flex gap-2">
                    <input
                      id="profile-new-interest"
                      value={newInterest}
                      onChange={(event) => setNewInterest(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          addTag('interests')
                        }
                      }}
                      placeholder="Add an interest..."
                      className={`min-w-0 flex-1 ${inputClass}`}
                    />

                    <button
                      type="button"
                      onClick={() => addTag('interests')}
                      className="flex items-center gap-1 rounded-xl bg-emerald-50 px-3 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                    >
                      <Plus size={15} /> Add
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {formData.interests.map((interest) => (
                      <span
                        key={interest}
                        className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"
                      >
                        {interest}

                        <button
                          type="button"
                          onClick={() => removeTag('interests', interest)}
                          aria-label={`Remove ${interest}`}
                        >
                          <X size={13} />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Modal buttons */}
              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 p-5 sm:flex-row sm:justify-end sm:px-8">
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Check size={17} />
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Profile

'use client'

import { useState, useEffect } from 'react'
import { planConfig, statusConfig } from '@/lib/supabase'
import RequestCard from '@/components/RequestCard'
import PlanModal from '@/components/PlanModal'

export default function AdminClientDashboard({ client, onBack, onRefresh }) {
  const [activeFilter, setActiveFilter] = useState('active')
  const [showNewRequest, setShowNewRequest] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showPlanModal, setShowPlanModal] = useState(false)
  const [newRequest, setNewRequest] = useState({ title: '', description: '' })
  const [passwordInput, setPasswordInput] = useState('')
  const [passwordEnabled, setPasswordEnabled] = useState(client.password_enabled)
  const [submitting, setSubmitting] = useState(false)

  const currentPlan = client.custom_price 
    ? {
        ...planConfig[client.plan],
        price: `$${parseInt(client.custom_price).toLocaleString()}`,
        maxActive: parseInt(client.custom_max_active) || planConfig[client.plan].defaultMaxActive,
        designers: client.custom_designers || planConfig[client.plan].defaultDesigners
      }
    : {
        ...planConfig[client.plan],
        price: `$${planConfig[client.plan].defaultPrice.toLocaleString()}`,
        maxActive: planConfig[client.plan].defaultMaxActive,
        designers: planConfig[client.plan].defaultDesigners
      }

  const requests = client.requests || []
  
  const getFilteredRequests = () => {
    switch (activeFilter) {
      case 'active':
        return requests.filter(r => r.status === 'in-progress' || r.status === 'in-review')
      case 'in-queue':
        return requests.filter(r => r.status === 'in-queue').sort((a, b) => a.priority - b.priority)
      case 'completed':
        return requests.filter(r => r.status === 'completed')
      default:
        return requests
    }
  }

  const activeCount = requests.filter(r => r.status === 'in-progress' || r.status === 'in-review').length
  const queuedCount = requests.filter(r => r.status === 'in-queue').length
  const completedCount = requests.filter(r => r.status === 'completed').length

  const tabs = [
    { id: 'active', label: 'Active', count: activeCount },
    { id: 'in-queue', label: 'In Queue', count: queuedCount },
    { id: 'completed', label: 'Completed', count: completedCount },
    { id: 'all', label: 'All', count: requests.length }
  ]

  const handleSubmitRequest = async () => {
    if (!newRequest.title) return
    
    setSubmitting(true)
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: client.id,
          title: newRequest.title,
          description: newRequest.description
        })
      })
      
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      
      setNewRequest({ title: '', description: '' })
      setShowNewRequest(false)
      onRefresh()
    } catch (err) {
      alert('Error creating request: ' + err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleSavePassword = async () => {
    try {
      const res = await fetch(`/api/clients/${client.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: passwordInput || undefined,
          passwordEnabled: passwordEnabled && !!passwordInput
        })
      })
      
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      
      alert('Password settings saved')
      setPasswordInput('')
      onRefresh()
    } catch (err) {
      alert('Error saving password: ' + err.message)
    }
  }

  const handlePlanUpdate = async (planType, customConfig) => {
    try {
      const res = await fetch(`/api/clients/${client.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan: planType,
          customPlan: customConfig
        })
      })
      
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      
      setShowPlanModal(false)
      onRefresh()
    } catch (err) {
      alert('Error updating plan: ' + err.message)
    }
  }

  const copyClientLink = () => {
    const url = `${window.location.origin}/portal/${client.access_token}`
    navigator.clipboard.writeText(url)
    alert(`Client link copied!\n\n${url}`)
  }

  const filteredRequests = getFilteredRequests()

  return (
    <div className="min-h-screen bg-[#F5F0EB]">
      <div className="h-1.5 bg-[#8B7355]" />

      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-10 py-5">
        <div className="flex items-center justify-between max-w-6xl mx-auto">
          <div className="flex items-center gap-4">
            <button onClick={onBack} className="text-xl hover:bg-gray-100 p-2 rounded">
              ←
            </button>
            <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center text-xl">
              {client.logo}
            </div>
            <div>
              <h1 className="font-serif text-xl text-gray-900">{client.name}</h1>
              <span className="text-xs text-gray-500">
                symphony.interlude.studio/{client.slug}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={copyClientLink} className="btn-accent text-sm">
              🔗 Copy Client Link
            </button>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className={`px-4 py-2 rounded-lg text-sm ${showSettings ? 'bg-gray-100' : 'bg-transparent border border-gray-200'}`}
            >
              ⚙️ Settings
            </button>
          </div>
        </div>
      </header>

      {/* Settings Panel */}
      {showSettings && (
        <div className="bg-white border-b border-gray-200 px-10 py-6">
          <div className="max-w-6xl mx-auto grid grid-cols-3 gap-8">
            <div>
              <label className="label">Plan</label>
              <select
                value={client.plan}
                onChange={() => setShowPlanModal(true)}
                className="input"
              >
                <option value="launch">Launch</option>
                <option value="growth">Growth</option>
                <option value="scale">Scale</option>
              </select>
              <button
                onClick={() => setShowPlanModal(true)}
                className="mt-2 text-sm text-[#8B7355] hover:underline"
              >
                Edit Plan Configuration
              </button>
            </div>
            <div>
              <label className="label">Access Password</label>
              <input
                type="text"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter new password"
                className="input"
              />
            </div>
            <div className="flex items-end gap-4">
              <label className="flex items-center gap-2 cursor-pointer pb-3">
                <input
                  type="checkbox"
                  checked={passwordEnabled}
                  onChange={(e) => setPasswordEnabled(e.target.checked)}
                  className="w-4 h-4"
                />
                <span className="text-sm text-gray-600">Require password</span>
              </label>
              <button onClick={handleSavePassword} className="btn-accent text-sm">
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-10 py-10 grid grid-cols-[1fr_340px] gap-10">
        <div>
          {/* New Request */}
          <div className="mb-8">
            {showNewRequest ? (
              <div className="card">
                <h2 className="font-serif text-xl mb-5">New Request</h2>
                <div className="mb-4">
                  <label className="label">Title</label>
                  <input
                    type="text"
                    value={newRequest.title}
                    onChange={(e) => setNewRequest({ ...newRequest, title: e.target.value })}
                    placeholder="e.g., Landing page redesign"
                    className="input"
                  />
                </div>
                <div className="mb-5">
                  <label className="label">Description</label>
                  <textarea
                    value={newRequest.description}
                    onChange={(e) => setNewRequest({ ...newRequest, description: e.target.value })}
                    placeholder="Describe what you need in detail..."
                    rows={4}
                    className="input resize-y"
                  />
                </div>
                <div className="flex gap-3">
                  <button onClick={handleSubmitRequest} disabled={submitting} className="btn-primary">
                    {submitting ? 'Submitting...' : 'Submit Request'}
                  </button>
                  <button onClick={() => setShowNewRequest(false)} className="btn-secondary">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowNewRequest(true)}
                className="w-full py-5 bg-white border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-gray-400 hover:text-gray-600 transition-colors"
              >
                <span className="text-xl mr-2">+</span>
                Submit New Request
              </button>
            )}
          </div>

          {/* Requests */}
          <div>
            <h2 className="font-serif text-xl mb-5">Requests</h2>
            
            {/* Tabs */}
            <div className="flex gap-2 mb-5 bg-white p-1.5 rounded-lg shadow-sm">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveFilter(tab.id)}
                  className={`flex-1 py-3 px-4 rounded-md text-sm font-medium transition-colors ${
                    activeFilter === tab.id
                      ? 'bg-gray-900 text-white'
                      : 'text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  {tab.label}
                  <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                    activeFilter === tab.id ? 'bg-white/20' : 'bg-gray-100'
                  }`}>
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Capacity Indicator */}
            {activeFilter === 'active' && (
              <div className="card flex items-center gap-4 mb-4">
                <div className="flex-1">
                  <div className="text-sm text-gray-500 mb-2">Active Capacity</div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all ${
                        activeCount >= currentPlan.maxActive ? 'bg-[#8B7355]' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${(activeCount / currentPlan.maxActive) * 100}%` }}
                    />
                  </div>
                </div>
                <div className="text-2xl font-semibold text-gray-900">
                  {activeCount}/{currentPlan.maxActive}
                </div>
              </div>
            )}

            {/* Queue Info */}
            {activeFilter === 'in-queue' && queuedCount > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4 flex items-center gap-3">
                <span className="text-xl">💡</span>
                <span className="text-sm text-amber-800">
                  Use the arrows to reorder priority. The #1 item will automatically start when capacity opens up.
                </span>
              </div>
            )}

            {/* Request List */}
            <div className="space-y-4">
              {filteredRequests.map((request, index) => (
                <RequestCard
                  key={request.id}
                  request={request}
                  isAdmin={true}
                  showPriorityControls={activeFilter === 'in-queue'}
                  queuePosition={activeFilter === 'in-queue' ? index + 1 : null}
                  totalQueued={queuedCount}
                  clientId={client.id}
                  onRefresh={onRefresh}
                />
              ))}

              {filteredRequests.length === 0 && (
                <div className="card text-center py-12">
                  <div className="text-5xl mb-4 opacity-50">
                    {activeFilter === 'completed' ? '✓' : activeFilter === 'in-queue' ? '📋' : '🎯'}
                  </div>
                  <p className="text-gray-500">
                    {activeFilter === 'active' && 'No active requests'}
                    {activeFilter === 'in-queue' && 'Queue is empty'}
                    {activeFilter === 'completed' && 'No completed requests yet'}
                    {activeFilter === 'all' && 'No requests yet'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div>
          {/* Plan Card */}
          <div className="bg-white rounded-lg overflow-hidden shadow-sm">
            <div className="bg-[#8B7355] p-5 text-white">
              <div className="text-xs uppercase tracking-wider opacity-70 mb-1">
                {planConfig[client.plan]?.tier}
              </div>
              <div className="font-serif text-3xl">{planConfig[client.plan]?.name}</div>
              <div className="text-2xl mt-2">
                {currentPlan.price}
                <span className="text-sm opacity-80">/month</span>
              </div>
            </div>
            <div className="p-5">
              <ul className="space-y-3">
                <li className="flex items-center gap-2 text-sm text-gray-600">
                  <span className="text-[#8B7355]">✓</span>
                  {currentPlan.maxActive} active request{currentPlan.maxActive > 1 ? 's' : ''}
                </li>
                <li className="flex items-center gap-2 text-sm text-gray-600">
                  <span className="text-[#8B7355]">✓</span>
                  {currentPlan.designers} dedicated designer{currentPlan.designers !== '1' ? 's' : ''}
                </li>
                <li className="flex items-center gap-2 text-sm text-gray-600">
                  <span className="text-[#8B7355]">✓</span>
                  Custom Notion Project Board
                </li>
                <li className="flex items-center gap-2 text-sm text-gray-600">
                  <span className="text-[#8B7355]">✓</span>
                  Slack Channel
                </li>
                <li className="flex items-center gap-2 text-sm text-gray-600">
                  <span className="text-[#8B7355]">✓</span>
                  Avg. {currentPlan.turnaround || '24-48hr'} turnaround
                </li>
              </ul>
            </div>
          </div>

          {/* Stats */}
          <div className="card mt-5">
            <h3 className="font-serif text-lg mb-4">This Month</h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <div className="text-2xl font-semibold text-gray-900">{activeCount}</div>
                <div className="text-xs text-gray-500">Active</div>
              </div>
              <div>
                <div className="text-2xl font-semibold text-gray-900">{queuedCount}</div>
                <div className="text-xs text-gray-500">Queued</div>
              </div>
              <div>
                <div className="text-2xl font-semibold text-gray-900">{completedCount}</div>
                <div className="text-xs text-gray-500">Done</div>
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="bg-gray-900 rounded-lg p-5 mt-5">
            <h3 className="font-serif text-lg text-white mb-3">Need help?</h3>
            <p className="text-sm text-gray-400 mb-4">Reach out via email or schedule a call.</p>
            <a
              href={`mailto:hello@interlude.studio?subject=Symphony Support - ${client.name}`}
              className="block w-full py-3 bg-white text-gray-900 text-center rounded-lg text-sm font-medium"
            >
              Contact Us
            </a>
          </div>
        </div>
      </div>

      {/* Plan Modal */}
      {showPlanModal && (
        <PlanModal
          currentPlan={client.plan}
          customConfig={{
            price: client.custom_price?.toString() || '',
            maxActive: client.custom_max_active?.toString() || '',
            designers: client.custom_designers || ''
          }}
          clientName={client.name}
          onSave={handlePlanUpdate}
          onClose={() => setShowPlanModal(false)}
        />
      )}
    </div>
  )
}

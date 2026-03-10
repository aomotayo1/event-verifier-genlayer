import { useState, useEffect, useCallback } from 'react'
import { createClient, createAccount } from 'genlayer-js'

// ── Defaults ─────────────────────────────────────────
const DEFAULT_CONTRACT = '0x7aB33E730816d7883a1ee5Ca609BfC6A30f7Af32'
const DEFAULT_RPC = 'https://studio.genlayer.com/api'

const LOADING_STEPS = [
  { key: 'connect', label: 'Connecting to GenLayer network...' },
  { key: 'submit', label: 'Submitting claim to contract...' },
  { key: 'consensus', label: 'Waiting for validator consensus...' },
  { key: 'finalize', label: 'Finalizing result...' },
]

// ── Helpers ──────────────────────────────────────────
function loadSettings() {
  try {
    const saved = localStorage.getItem('ev_settings')
    if (saved) return JSON.parse(saved)
  } catch (_) { /* ignore */ }
  return { contract: DEFAULT_CONTRACT, rpc: DEFAULT_RPC }
}

function saveSettings(settings) {
  localStorage.setItem('ev_settings', JSON.stringify(settings))
}

function classifyVerdict(raw) {
  if (!raw) return 'uncertain'
  const v = String(raw).toUpperCase().trim()
  if (v.includes('TRUE') && !v.includes('FALSE')) return 'true'
  if (v.includes('FALSE')) return 'false'
  return 'uncertain'
}

function verdictLabel(cls) {
  if (cls === 'true') return 'Verified True'
  if (cls === 'false') return 'Verified False'
  return 'Uncertain'
}

function verdictIcon(cls) {
  if (cls === 'true') return '✓'
  if (cls === 'false') return '✗'
  return '?'
}

function timeAgo(ts) {
  const diff = Math.floor((Date.now() - ts) / 1000)
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  return `${Math.floor(diff / 3600)}h ago`
}

// ── App ──────────────────────────────────────────────
function App() {
  const [settings, setSettings] = useState(loadSettings)
  const [showSettings, setShowSettings] = useState(false)
  const [tempSettings, setTempSettings] = useState(settings)

  const [claim, setClaim] = useState('')
  const [loading, setLoading] = useState(false)
  const [activeStep, setActiveStep] = useState(-1)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [history, setHistory] = useState([])
  const [copied, setCopied] = useState(false)

  // Save settings
  const handleSaveSettings = () => {
    const trimmed = {
      contract: tempSettings.contract.trim() || DEFAULT_CONTRACT,
      rpc: tempSettings.rpc.trim() || DEFAULT_RPC,
    }
    setSettings(trimmed)
    saveSettings(trimmed)
    setShowSettings(false)
  }

  const handleResetSettings = () => {
    const defaults = { contract: DEFAULT_CONTRACT, rpc: DEFAULT_RPC }
    setTempSettings(defaults)
    setSettings(defaults)
    saveSettings(defaults)
  }

  // Copy tx hash
  const copyToClipboard = useCallback(async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (_) { /* ignore */ }
  }, [])

  // ── Verify Claim ──────────────────────────────────
  const verifyClaim = async () => {
    const trimmed = claim.trim()
    if (!trimmed) {
      setError('Please enter a claim to verify.')
      return
    }

    setError('')
    setResult(null)
    setLoading(true)
    setActiveStep(0)

    let client = null

    try {
      // Step 0: Connect
      const account = createAccount()

      const chainConfig = {
        id: 61_999,
        name: 'GenLayer Simulator',
        nativeCurrency: { decimals: 18, name: 'GEN', symbol: 'GEN' },
        rpcUrls: { default: { http: [settings.rpc] } },
      }

      client = createClient({
        chain: chainConfig,
        account: account,
      })

      setActiveStep(1)

      // Step 1: Submit transaction
      const txHash = await client.writeContract({
        address: settings.contract,
        functionName: 'verify_claim',
        args: [trimmed],
      })

      setActiveStep(2)

      // Step 2: Wait for consensus — this is the critical fix!
      let verdict = 'UNCERTAIN'
      let reasoning = ''

      try {
        const receipt = await client.waitForTransactionReceipt({
          hash: txHash,
          status: 'FINALIZED',
        })

        // Extract the verdict from the transaction receipt
        if (receipt && receipt.result !== undefined && receipt.result !== null) {
          verdict = String(receipt.result).toUpperCase().trim()
        } else if (receipt && receipt.data && receipt.data.result !== undefined) {
          verdict = String(receipt.data.result).toUpperCase().trim()
        }

        reasoning = `Claim verified through GenLayer validator consensus. Transaction: ${txHash}`
      } catch (receiptErr) {
        // If waitForTransactionReceipt fails, we still have the tx hash
        console.warn('Could not get receipt, using tx hash:', receiptErr)
        verdict = 'UNCERTAIN'
        reasoning = `Transaction submitted (${txHash}) but receipt could not be confirmed. The claim may still be processing.`
      }

      setActiveStep(3)

      // Short delay for polish
      await new Promise(r => setTimeout(r, 400))

      const resultObj = {
        claim: trimmed,
        verdict,
        verdictClass: classifyVerdict(verdict),
        reasoning,
        txHash: txHash || '',
        timestamp: Date.now(),
      }

      setResult(resultObj)
      setHistory(prev => [resultObj, ...prev].slice(0, 20))

    } catch (err) {
      console.error('Verification error:', err)

      let msg = err.message || 'Unknown error'
      if (msg.includes('fetch')) {
        msg = 'Cannot connect to GenLayer network. Make sure GenLayer Studio is running and the RPC URL is correct.'
      } else if (msg.includes('contract') || msg.includes('address')) {
        msg = 'Invalid contract address. Please check your settings.'
      }
      setError(msg)

    } finally {
      setLoading(false)
      setActiveStep(-1)
    }
  }


  // ── Render ────────────────────────────────────────
  return (
    <>
      {/* Background effects */}
      <div className="app-bg" />
      <div className="grid-overlay" />

      <div className="app-container">
        {/* Header */}
        <header className="header">
          <div className="logo">
            <div className="logo-icon">⚡</div>
            <div className="logo-text">
              Gen<span>Layer</span>
            </div>
          </div>
          <div
            className="network-badge"
            onClick={() => {
              setShowSettings(!showSettings)
              setTempSettings(settings)
            }}
            title="Click to configure"
          >
            <span className="network-dot connected"></span>
            <span>Studio Net</span>
          </div>
        </header>

        {/* Hero */}
        <div className="hero">
          <h1>Event Verifier</h1>
          <div className="hero-subtitle">
            <span>AI-Powered Fact Checking</span>
            <span className="chain-tag">⛓ On-Chain</span>
          </div>
        </div>

        {/* Settings */}
        {showSettings && (
          <div className="settings-panel">
            <div className="settings-header">
              <h3>⚙ Configuration</h3>
              <button
                className="settings-close"
                onClick={() => setShowSettings(false)}
              >
                ✕
              </button>
            </div>

            <div className="settings-field">
              <label className="settings-label">Contract Address</label>
              <input
                className="settings-input"
                type="text"
                value={tempSettings.contract}
                onChange={e =>
                  setTempSettings(s => ({ ...s, contract: e.target.value }))
                }
                placeholder="0x..."
                spellCheck={false}
              />
            </div>

            <div className="settings-field">
              <label className="settings-label">RPC Endpoint</label>
              <input
                className="settings-input"
                type="text"
                value={tempSettings.rpc}
                onChange={e =>
                  setTempSettings(s => ({ ...s, rpc: e.target.value }))
                }
                placeholder="https://..."
                spellCheck={false}
              />
            </div>

            <div className="settings-actions">
              <button className="btn-save" onClick={handleSaveSettings}>
                Save Configuration
              </button>
              <button className="btn-reset" onClick={handleResetSettings}>
                Reset
              </button>
            </div>
          </div>
        )}

        {/* Main Card */}
        <div className="verify-card">
          <div className="contract-bar">
            <span className="contract-label">Contract</span>
            <span className="contract-addr">{settings.contract}</span>
          </div>

          <label className="input-section-label">Enter Claim to Verify</label>
          <textarea
            className="claim-textarea"
            value={claim}
            onChange={e => setClaim(e.target.value)}
            placeholder="e.g., Bitcoin exceeded $100,000 USD in December 2024"
            disabled={loading}
            onKeyDown={e => {
              if (e.key === 'Enter' && e.ctrlKey) verifyClaim()
            }}
          />

          <button
            className="btn-verify"
            onClick={verifyClaim}
            disabled={loading}
          >
            {loading ? '⏳ Verifying...' : '⚡ Verify Claim'}
          </button>

          {/* Loading Steps */}
          {loading && (
            <div className="loading-container">
              {LOADING_STEPS.map((step, i) => {
                let status = 'pending'
                if (i < activeStep) status = 'done'
                else if (i === activeStep) status = 'active'

                return (
                  <div key={step.key} className="loading-step">
                    <div className={`step-icon ${status}`}>
                      {status === 'done' ? '✓' : status === 'active' ? '◉' : '○'}
                    </div>
                    <span className={`step-text ${status}`}>
                      {step.label}
                    </span>
                  </div>
                )
              })}
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="error-box">
              <span className="error-icon">⚠</span>
              <span className="error-msg">{error}</span>
            </div>
          )}
        </div>

        {/* Result */}
        {result && (
          <div className={`result-card verdict-${result.verdictClass}`}>
            <div className="result-header">
              <div className={`result-icon-wrap ${result.verdictClass}`}>
                {verdictIcon(result.verdictClass)}
              </div>
              <div className="result-meta">
                <div className={`result-status-label ${result.verdictClass}`}>
                  {verdictLabel(result.verdictClass)}
                </div>
                <div className="result-claim-text">{result.claim}</div>
              </div>
            </div>

            <div className="verdict-display">
              <div className={`verdict-text ${result.verdictClass}`}>
                {result.verdict}
              </div>
              {result.txHash && (
                <div
                  className="tx-hash"
                  onClick={() => copyToClipboard(result.txHash)}
                  title="Click to copy"
                >
                  <span>
                    tx: {result.txHash.substring(0, 10)}...
                    {result.txHash.substring(result.txHash.length - 8)}
                  </span>
                  <span className="copy-hint">
                    {copied ? '✓ copied' : 'click to copy'}
                  </span>
                </div>
              )}
            </div>

            <div className="reasoning-block">
              <h4>⚡ Consensus Result</h4>
              <p>{result.reasoning}</p>
            </div>
          </div>
        )}

        {/* Verification History */}
        {history.length > 0 && (
          <div className="history-section">
            <div className="history-header">
              <h3>
                <span>📋 Verification History</span>
                <span className="history-count">{history.length}</span>
              </h3>
            </div>
            <div className="history-list">
              {history.map((item, i) => (
                <div key={i} className="history-item">
                  <div className={`history-dot ${item.verdictClass}`} />
                  <div className="history-claim">{item.claim}</div>
                  <span className={`history-verdict ${item.verdictClass}`}>
                    {item.verdict}
                  </span>
                  <span className="history-time">
                    {timeAgo(item.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="footer">
          <p>
            Powered by{' '}
            <a href="https://genlayer.com" target="_blank" rel="noopener">
              GenLayer
            </a>{' '}
            Intelligent Contracts
          </p>
          <div className="footer-links">
            <a href="https://docs.genlayer.com" target="_blank" rel="noopener">
              Docs
            </a>
            <a href="https://studio.genlayer.com" target="_blank" rel="noopener">
              Studio
            </a>
            <a
              href="https://github.com/yeagerai/genlayer-js"
              target="_blank"
              rel="noopener"
            >
              GitHub
            </a>
          </div>
        </footer>
      </div>
    </>
  )
}

export default App

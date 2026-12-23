import { useState } from 'react'

/** First visit on a new device: its code has to be added before it can read the private lists. */
export function Setup({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  const copy = () => navigator.clipboard.writeText(code).then(() => setCopied(true), () => {})
  return (
    <main className="setup">
      <p className="name">Concert tracker</p>
      <h1>Add this device</h1>
      <p className="lede">Your shows and artists are locked. Send this code to Claude in your Concert tracker chat to open them here. The code is safe to share.</p>
      <code>{code}</code>
      <div className="actions">
        <button className="btn" onClick={copy}>{copied ? 'Copied' : 'Copy code'}</button>
        <button className="btn quiet" onClick={() => location.reload()}>Check again</button>
      </div>
      <p>On an iPhone, add the app to your Home Screen first and copy the code from there. Safari and the Home Screen app count as two devices.</p>
    </main>
  )
}

export function Offline() {
  return (
    <main className="setup">
      <p className="name">Concert tracker</p>
      <h1>Can’t load your shows</h1>
      <p className="lede">Check your connection and try again.</p>
      <div className="actions"><button className="btn" onClick={() => location.reload()}>Try again</button></div>
    </main>
  )
}

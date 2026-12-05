import { API_BASE_URL } from './config/env'

function App() {
  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <div className="rounded-xl border border-border bg-surface p-8 text-center">
        <h1 className="text-3xl font-bold">
          Car<span className="text-accent">Hut</span>
        </h1>
        <p className="mt-2 text-muted">TypeScript + Tailwind scaffold</p>
        <p className="mt-1 text-xs text-muted">API: {API_BASE_URL}</p>
        <button className="mt-6 rounded-lg bg-accent px-4 py-2 font-semibold text-accent-on">
          Get started
        </button>
      </div>
    </main>
  )
}

export default App

/**
 * Multi-step transaction dialog. Pages describe the steps in plain language; the dialog shows
 * what the user must do right now (confirm in wallet, wait for the network) and handles errors and retries.
 */
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { Check, X } from 'lucide-react'
import type { Hash } from 'viem'
import { Button, Callout, Dialog, Spinner } from '../design'
import { config } from '../config'
import { errorMessage, type TxStage } from './tx'
import { useT } from '../i18n/context'

export type TxTask = {
  label: string
  /** Runs the step. Call `stage` from `send()` so the dialog can say “confirm in wallet” / “waiting”. */
  run: (stage: (s: TxStage, hash?: Hash) => void) => Promise<unknown>
}

type TaskState = { status: 'pending' | 'active' | 'done' | 'error'; stage?: TxStage | 'preparing'; hash?: Hash }

type Flow = {
  title: string
  tasks: TxTask[]
  states: TaskState[]
  error?: string
  success?: { title: string; body?: ReactNode }
}

type Ctx = { run: (title: string, tasks: TxTask[], success?: { title: string; body?: ReactNode }) => Promise<boolean> }
const TxCtx = createContext<Ctx | null>(null)

export function TxFlowProvider({ children }: { children: ReactNode }) {
  const t = useT()
  const [flow, setFlow] = useState<Flow>()
  const resolver = useRef<(ok: boolean) => void>(undefined)
  const successRef = useRef<Flow['success']>(undefined)

  const execute = useCallback(async (f: Flow, from: number) => {
    const states = [...f.states]
    const update = (i: number, s: TaskState, error?: string) => {
      states[i] = s
      setFlow((cur) => (cur ? { ...cur, states: [...states], error } : cur))
    }
    for (let i = from; i < f.tasks.length; i++) {
      update(i, { status: 'active', stage: 'preparing' })
      try {
        await f.tasks[i].run((stage, hash) => update(i, { status: 'active', stage, hash }))
        update(i, { status: 'done', hash: states[i].hash })
      } catch (e) {
        update(i, { status: 'error' }, errorMessage(e))
        return false
      }
    }
    return true
  }, [])

  const run = useCallback<Ctx['run']>(
    (title, tasks, success) =>
      new Promise<boolean>((resolve) => {
        const f: Flow = { title, tasks, states: tasks.map(() => ({ status: 'pending' })) }
        setFlow(f)
        resolver.current = resolve
        successRef.current = success
        execute(f, 0).then((ok) => ok && finish())
      }),
    [execute],
  )

  const finish = () => {
    const success = successRef.current
    if (success) setFlow((cur) => (cur ? { ...cur, success } : cur))
    else {
      setFlow(undefined)
      resolver.current?.(true)
    }
  }

  const close = (ok: boolean) => {
    setFlow(undefined)
    resolver.current?.(ok)
  }

  const retry = () => {
    if (!flow) return
    const from = flow.states.findIndex((s) => s.status === 'error')
    execute(flow, from).then((ok) => ok && finish())
  }

  const busy = flow?.states.some((s) => s.status === 'active')

  return (
    <TxCtx.Provider value={{ run }}>
      {children}
      <Dialog
        open={!!flow}
        title={flow?.success ? flow.success.title : flow?.title}
        onClose={busy ? undefined : () => close(!!flow?.success)}
        footer={
          flow?.success ? (
            <Button onClick={() => close(true)}>{t.txflow.done}</Button>
          ) : flow?.error ? (
            <>
              <Button variant="secondary" onClick={() => close(false)}>
                {t.txflow.cancel}
              </Button>
              <Button onClick={retry}>{t.txflow.tryAgain}</Button>
            </>
          ) : undefined
        }
      >
        {flow?.success ? (
          <div className="stack gap-4">
            <div className="ds-empty__icon" style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}>
              <Check size={24} />
            </div>
            {flow.success.body && <div className="t-muted">{flow.success.body}</div>}
          </div>
        ) : (
          flow && (
            <>
              <ol className="ds-tasks">
                {flow.tasks.map((task, i) => {
                  const s = flow.states[i]
                  const cls = s.status === 'active' ? 'ds-task--active' : s.status === 'done' ? 'ds-task--done' : s.status === 'error' ? 'ds-task--error' : 'ds-task--pending'
                  return (
                    <li key={task.label} className={`ds-task ${cls}`}>
                      <span className="ds-task__icon">
                        {s.status === 'done' ? <Check size={12} strokeWidth={3} /> : s.status === 'error' ? <X size={12} strokeWidth={3} /> : s.status === 'active' ? <Spinner /> : i + 1}
                      </span>
                      <div className="stack">
                        <span className="ds-task__title">{task.label}</span>
                        {s.status === 'active' && (
                          <span className="ds-task__hint">
                            {s.stage === 'wallet' ? t.txflow.confirmInWallet : s.stage === 'confirming' ? t.txflow.waitingForNetwork : t.txflow.preparing}
                          </span>
                        )}
                        {s.hash && (s.status === 'done' || s.stage === 'confirming') && (
                          <a className="ds-task__hint" href={`${config.explorer}/tx/${s.hash}`} target="_blank" rel="noreferrer">
                            {t.txflow.viewTransaction}
                          </a>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ol>
              {flow.error && <Callout tone="danger">{flow.error}</Callout>}
              {!flow.error && flow.tasks.length > 1 && <p className="t-caption">{t.txflow.keepOpen}</p>}
            </>
          )
        )}
      </Dialog>
    </TxCtx.Provider>
  )
}

export function useTxFlow() {
  const v = useContext(TxCtx)
  if (!v) throw new Error('useTxFlow outside TxFlowProvider')
  return v
}

import { ExperimentSection, Panel } from '@stackassay/lab-kit'
import { agentHarnesses } from '@stackassay/tracks'
import { HARNESS, HARNESS_ORDER, pct, secs, type HarnessId } from '../lib/format'
import { CONTROL_PROBES } from '../traces'

const exp = agentHarnesses.experiments.find((e) => e.id === 'control')!

/** What each harness documents for headless control (from its --help and docs, Nov 2026). */
const SURFACES: Record<HarnessId, { headless: string; stream: string; resume: string; protocol: string }> = {
  hermes: { headless: 'hermes chat -q … --oneshot (or -z)', stream: '--format stream-json', resume: '--resume <session>', protocol: 'ACP (hermes acp), OpenAI-compatible proxy' },
  ori: { headless: 'ori code -p …', stream: '--output jsonl', resume: '--resume <session>', protocol: 'ACP adapters for Claude, Codex, Pi' },
  'claude-code': { headless: 'claude -p …', stream: '--output-format stream-json', resume: '--resume <session>', protocol: 'Agent SDK (TS / Python)' },
  'mini-swe-agent': { headless: 'mini -t … -y --exit-immediately', stream: 'trajectory file (JSON) at the end', resume: 'none', protocol: 'Python library' },
}

export function Control() {
  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          A product drives a harness from code, so the control surface matters as much as the loop: does it stream machine-readable events, fail with a clear exit code, stop when asked, and pick a session back up in a new process? Each probe runs in the same sandbox as the other experiments.
        </>
      }
    >
      <Panel className="overflow-x-auto p-4">
        <h3 className="font-semibold text-ink">Documented surfaces</h3>
        <table className="mt-2 w-full min-w-[44rem] text-sm">
          <thead>
            <tr className="text-left text-xs text-ink-3">
              <th className="py-1 font-medium">Harness</th>
              <th className="py-1 font-medium">One headless turn</th>
              <th className="py-1 font-medium">Event stream</th>
              <th className="py-1 font-medium">Resume</th>
              <th className="py-1 font-medium">Other ways in</th>
            </tr>
          </thead>
          <tbody className="text-xs text-ink-2">
            {HARNESS_ORDER.map((h) => (
              <tr key={h} className="border-t border-line">
                <td className="py-1.5 text-ink">{HARNESS[h].label}</td>
                <td className="font-mono">{SURFACES[h].headless}</td>
                <td className="font-mono">{SURFACES[h].stream}</td>
                <td className="font-mono">{SURFACES[h].resume}</td>
                <td>{SURFACES[h].protocol}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      {!CONTROL_PROBES.length ? (
        <Panel className="mt-4 p-4 text-sm text-ink-3">Not measured yet. Run <code>pnpm --filter harness-lab record:probes -- --only control</code>.</Panel>
      ) : (
        <Panel className="mt-4 overflow-x-auto p-4">
          <h3 className="font-semibold text-ink">Measured</h3>
          <table className="mt-2 w-full min-w-[44rem] text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-3">
                <th className="py-1 font-medium">Harness</th>
                <th className="py-1 text-right font-medium">First output</th>
                <th className="py-1 text-right font-medium">One-word reply</th>
                <th className="py-1 text-right font-medium">Output lines that are JSON</th>
                <th className="py-1 text-right font-medium">Exit code, unknown model</th>
                <th className="py-1 text-right font-medium">Stop → exit</th>
                <th className="py-1 text-right font-medium">Resumed in a new container</th>
              </tr>
            </thead>
            <tbody className="font-mono text-xs tabular-nums text-ink-2">
              {HARNESS_ORDER.map((h) => {
                const p = CONTROL_PROBES.find((x) => x.harness === h)
                if (!p) return null
                return (
                  <tr key={h} className="border-t border-line">
                    <td className="py-1.5 font-sans text-ink">{HARNESS[h].label}</td>
                    <td className="text-right">{secs(p.ok.firstOutputMs)}</td>
                    <td className="text-right">{secs(p.ok.wallMs)}</td>
                    <td className="text-right">{pct(p.ok.jsonLines)}</td>
                    <td className={`text-right ${p.badModel.exitCode === 0 ? 'font-semibold text-warn' : ''}`}>
                      {p.badModel.exitCode ?? '–'} <span className="text-ink-3">({secs(p.badModel.wallMs)})</span>
                    </td>
                    <td className="text-right">{secs(p.stop.stopToExitMs)}</td>
                    <td className="text-right">{!p.resume.supported ? 'not offered' : p.resume.recalled === null ? 'no session id' : p.resume.recalled ? 'yes' : 'no'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-ink-3">
            “Stop → exit” is the time from <code>docker stop</code> (SIGTERM, then SIGKILL after 10 s) to the container exiting. Exit code 0 for an unknown model means a script cannot tell the run failed.
          </p>
        </Panel>
      )}
    </ExperimentSection>
  )
}

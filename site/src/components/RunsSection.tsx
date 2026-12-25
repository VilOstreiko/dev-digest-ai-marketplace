import type { ReactNode } from 'react';
import type { MachineRun, Runs } from '../lib/catalog';
import { TYPE_LABELS } from '../lib/labels';
import { toRepositoryFile } from '../lib/site';
import { CommandBlock } from './CommandBlock';
import styles from './detail.module.css';
import { ToolList } from './ToolList';

const NETWORK_LABELS = {
  mcp: 'MCP server',
  'http-hook': 'HTTP hook',
  declared: 'Declared host',
} as const;

function describeRun({ kind, label, matcher, action, owner }: MachineRun): [string, string] {
  switch (kind) {
    case 'hook':
      return [
        owner ? `Hook in ${owner}` : 'Hook',
        `${matcher && matcher !== '*' ? `${label} · ${matcher}` : label}${action === 'Command' ? '' : ` · ${action}`}`,
      ];
    case 'inline':
      return ['Command in instructions', label];
    case 'monitor':
      return [action, matcher && matcher !== 'always' ? `${label} · ${matcher}` : label];
    default:
      return [action, label];
  }
}

function SourceLink({ path, sourceUrl }: { path: string; sourceUrl: string }) {
  return (
    <a className={styles.source} href={sourceUrl}>
      {path.split('/').slice(2).join('/')} ↗
    </a>
  );
}

function Group({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section className={styles.group}>
      <h3>{title}</h3>
      <p className={styles.hint}>{hint}</p>
      {children}
    </section>
  );
}

export function RunsSection({ runs }: { runs: Runs }) {
  const { machine, network, preapproved, agentTools } = runs;
  const scripts = machine.filter(({ kind }) => kind === 'script');
  const commands = machine.filter(({ kind }) => kind !== 'script');

  return (
    <section className={styles.section} aria-labelledby="runs">
      <h2 id="runs">What it runs</h2>
      <div className={styles.panel}>
        <Group
          title="Runs on your machine"
          hint="With your user permissions, outside the Claude Code sandbox and permission rules."
        >
          {machine.length === 0 && (
            <p className={styles.nothing}>No hooks, servers or scripts found</p>
          )}
          {commands.length > 0 && (
            <ul className={styles.runs}>
              {commands.map((run, index) => {
                const [kind, label] = describeRun(run);
                return (
                  <li key={index}>
                    <div className={styles.runTop}>
                      <span className={styles.runKind}>{kind}</span>
                      <span className={styles.runLabel}>{label}</span>
                      <SourceLink {...run} />
                    </div>
                    {run.command && <CommandBlock command={run.command} copy={false} />}
                  </li>
                );
              })}
            </ul>
          )}
          {scripts.length > 0 && (
            <div className={styles.runTop}>
              <span className={styles.runKind}>Script files</span>
              {scripts.map((run) => (
                <SourceLink key={run.path} {...run} />
              ))}
            </div>
          )}
        </Group>
        {network.length > 0 && (
          <Group title="Connects to" hint="Services outside your machine.">
            <ul className={styles.runs}>
              {network.map((run, index) => (
                <li key={index} className={styles.runTop}>
                  <span className={styles.runKind}>{NETWORK_LABELS[run.kind]}</span>
                  <code className={styles.target}>{run.target}</code>
                  <SourceLink {...run} />
                </li>
              ))}
            </ul>
          </Group>
        )}
        {preapproved.length > 0 && (
          <Group title="Pre-approved tools" hint="Claude can use these without asking you.">
            <ul className={styles.runs}>
              {preapproved.map((run, index) => (
                <li key={index} className={styles.runTop}>
                  <span className={styles.runKind}>{TYPE_LABELS[run.type].one}</span>
                  <span className={styles.runLabel}>{run.name}</span>
                  <SourceLink {...run} />
                  <ToolList tools={run.tools} />
                </li>
              ))}
            </ul>
          </Group>
        )}
        {agentTools.length > 0 && (
          <Group title="Agent tools" hint="Tools that each agent is limited to or can't use.">
            <ul className={styles.runs}>
              {agentTools.map((run, index) => (
                <li key={index} className={styles.runTop}>
                  <span className={styles.runKind}>Agent</span>
                  <span className={styles.runLabel}>{run.name}</span>
                  <SourceLink {...run} />
                  {run.tools.length > 0 && <ToolList tools={run.tools} />}
                  {run.disallowed.length > 0 && (
                    <div className={styles.disallowed}>
                      <span>Not allowed:</span>
                      <ToolList tools={run.disallowed} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Group>
        )}
        <p className={styles.reminder}>
          This is an automatic overview. The code is still worth reading before you install. See{' '}
          <a href={toRepositoryFile('docs/SECURITY.md')}>Security</a>.
        </p>
      </div>
    </section>
  );
}
